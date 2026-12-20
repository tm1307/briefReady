import { describe, expect, it } from 'vitest';
import {
  analyzeText,
  compileBrief,
  DETECTOR_ID,
  DIMENSION,
  evaluateSlots,
  ITEM_CATEGORY,
  ITEM_STATUS,
  verifyCandidates,
} from '@/lib/analysis';

describe('Assumption Firewall (verifyCandidates)', () => {
  it('accepts valid spans and rejects forged, out-of-bounds, empty, and unregistered candidates', () => {
    const source = 'Build a 5 page website.';
    const { verified, rejected } = verifyCandidates(source, [
      {
        detectorId: DETECTOR_ID.DELIVERABLE,
        category: ITEM_CATEGORY.DELIVERABLE,
        status: ITEM_STATUS.CONFIRMED,
        dimension: DIMENSION.DELIVERABLE,
        label: 'Website',
        quoteStart: 15,
        quoteEnd: 22,
        quoteText: 'website',
      },
      {
        detectorId: DETECTOR_ID.DELIVERABLE,
        category: ITEM_CATEGORY.DELIVERABLE,
        status: ITEM_STATUS.CONFIRMED,
        dimension: DIMENSION.DELIVERABLE,
        label: 'Forged mobile app',
        quoteStart: 0,
        quoteEnd: 5,
        quoteText: 'mobile app',
      },
      {
        detectorId: DETECTOR_ID.BUDGET,
        category: ITEM_CATEGORY.BUDGET,
        status: ITEM_STATUS.CONFIRMED,
        dimension: DIMENSION.BUDGET,
        label: 'Out of bounds',
        quoteStart: 0,
        quoteEnd: 99,
        quoteText: 'Build',
      },
      {
        detectorId: DETECTOR_ID.VAGUE,
        category: ITEM_CATEGORY.VAGUE,
        status: ITEM_STATUS.UNCLEAR,
        dimension: DIMENSION.STYLE,
        label: 'Empty quote',
        quoteStart: 5,
        quoteEnd: 5,
        quoteText: '',
      },
      {
        detectorId: 'detector:invented',
        category: ITEM_CATEGORY.FEATURE,
        status: ITEM_STATUS.CONFIRMED,
        dimension: DIMENSION.FEATURES,
        label: 'Unregistered',
        quoteStart: 0,
        quoteEnd: 5,
        quoteText: 'Build',
      },
    ]);

    expect(verified).toHaveLength(1);
    expect(verified[0]?.quoteText).toBe('website');
    expect(rejected).toHaveLength(4);
    expect(rejected[0]?.reason).toContain('Span mismatch');
    expect(rejected[1]?.reason).toContain('exceeds source length');
    expect(rejected[2]?.reason).toContain('Invalid span order');
    expect(rejected[3]?.reason).toContain('Unregistered detectorId');
  });

  it('never leaks Missing items into confirmed deliverables or requirements', () => {
    const result = analyzeText('make me an app');
    expect(result.brief.deliverables.every((d) => d.status === 'confirmed')).toBe(true);
    expect(result.brief.requirements.every((r) => r.status === 'confirmed')).toBe(true);
    expect(result.brief.toBeConfirmed.length).toBeGreaterThan(5);
    expect(result.brief.questions.length).toBeGreaterThanOrEqual(5);

    const dimensions = result.brief.questions.map((q) => q.dimension);
    expect(new Set(dimensions).size).toBe(dimensions.length);

    for (let i = 1; i < result.brief.questions.length; i += 1) {
      const prev = result.brief.questions[i - 1];
      const curr = result.brief.questions[i];
      if (prev && curr) {
        expect(prev.priority).toBeLessThanOrEqual(curr.priority);
      }
    }
  });

  it('deduplicates questions across unclear items and missing slots by dimension', () => {
    const source = 'Need a modern site quickly.';
    const { verified } = verifyCandidates(source, [
      {
        detectorId: DETECTOR_ID.VAGUE,
        category: ITEM_CATEGORY.VAGUE,
        status: ITEM_STATUS.UNCLEAR,
        dimension: DIMENSION.TIMELINE,
        label: 'Unclear timeline: "quickly"',
        quoteStart: 19,
        quoteEnd: 26,
        quoteText: 'quickly',
      },
    ]);
    const missing = evaluateSlots(verified);
    const { brief } = compileBrief(verified, missing);
    const timelineQs = brief.questions.filter((q) => q.dimension === DIMENSION.TIMELINE);
    expect(timelineQs).toHaveLength(1);
    expect(timelineQs[0]?.text).toContain('quickly');
  });

  it('handles gibberish input honestly with all slots Missing', () => {
    const result = analyzeText('asdf qwerty zxcv');
    expect(result.verified).toHaveLength(0);
    expect(result.missing.length).toBe(11);
    expect(result.brief.deliverables).toHaveLength(0);
    expect(result.brief.toBeConfirmed.length).toBe(11);
  });

  it('property test: every verified item matches text.slice(quoteStart, quoteEnd)', () => {
    const fragments = [
      'Build a website',
      'with user login',
      'and 5 pages',
      'by Friday',
      'budget ₹50k',
      'I will send the content',
      'maybe a blog',
      'similar to Airbnb',
      'modern and clean',
      'ASAP',
      '   leading spaces',
      '\n\nmulti-line request!',
    ];

    for (let seed = 0; seed < 60; seed += 1) {
      const picked: string[] = [];
      for (let i = 0; i < 4; i += 1) {
        const idx = (seed * 7 + i * 3) % fragments.length;
        const frag = fragments[idx];
        if (frag) picked.push(frag);
      }
      const text = picked.join(seed % 2 === 0 ? ', ' : '. ');
      const output = analyzeText(text);

      expect(output.rejected).toHaveLength(0);
      for (const item of output.verified) {
        expect(item.quoteText.length).toBeGreaterThan(0);
        expect(item.quoteStart).toBeGreaterThanOrEqual(0);
        expect(item.quoteEnd).toBeLessThanOrEqual(text.length);
        expect(text.slice(item.quoteStart, item.quoteEnd)).toBe(item.quoteText);
      }
    }
  });
});
