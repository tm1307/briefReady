import { describe, expect, it } from 'vitest';
import { analyzeText, segmentText } from '@/lib/analysis';
import { detectBudgets } from '@/lib/analysis/detectors/budget';
import { detectDeadlines } from '@/lib/analysis/detectors/deadline';
import { detectDeliverables } from '@/lib/analysis/detectors/deliverable';
import { detectFeatures } from '@/lib/analysis/detectors/feature';
import { detectHedging } from '@/lib/analysis/detectors/hedging';
import { detectQuantities } from '@/lib/analysis/detectors/quantity';
import { detectReferences } from '@/lib/analysis/detectors/reference';
import { detectResponsibilities } from '@/lib/analysis/detectors/responsibility';
import { detectVagueTerms } from '@/lib/analysis/detectors/vague';

describe('segmentText', () => {
  it('splits sentences and verb-balanced conjunctions while preserving exact offsets', () => {
    const text = 'Build a clean and modern website and add login. Send content tomorrow.';
    const segments = segmentText(text);

    expect(segments.length).toBe(3);
    for (const seg of segments) {
      expect(text.slice(seg.start, seg.end)).toBe(seg.text);
    }
    expect(segments[0]?.text).toBe('Build a clean and modern website');
    expect(segments[1]?.text).toBe('add login');
    expect(segments[2]?.text).toBe('Send content tomorrow');
  });

  it('does not split non-verb conjunctions like clean and modern', () => {
    const text = 'Need a clean and modern logo';
    const segments = segmentText(text);
    expect(segments).toHaveLength(1);
    expect(segments[0]?.text).toBe('Need a clean and modern logo');
  });
});

describe('detectors', () => {
  it('detectDeliverables catches deliverables and skips inside URLs', () => {
    const text = 'Build a landing page and a mobile app, check https://mywebsite.com/app';
    const found = detectDeliverables(text, segmentText(text));
    expect(found.map((c) => c.quoteText)).toEqual(['landing page', 'mobile app']);
  });

  it('detectFeatures catches core features and ignores unrelated words', () => {
    const text = 'Include user login, Razorpay payments, and search. Keep it calm.';
    const found = detectFeatures(text, segmentText(text));
    expect(found.map((c) => c.normalised?.feature)).toEqual(['auth', 'payments', 'search']);
  });

  it('detectQuantities parses digits and number words with normalised units', () => {
    const text = 'We need five pages, 3 logos, and 2 revision rounds.';
    const found = detectQuantities(text, segmentText(text));
    expect(found.map((c) => c.normalised)).toEqual([
      { amount: 5, unit: 'page' },
      { amount: 3, unit: 'logo' },
      { amount: 2, unit: 'revision' },
    ]);
    const revText = 'Include 2 revisions and 4 screens.';
    const revFound = detectQuantities(revText, segmentText(revText));
    expect(revFound.map((c) => c.normalised)).toEqual([
      { amount: 2, unit: 'revision' },
      { amount: 4, unit: 'screen' },
    ]);
  });

  it('detectDeadlines distinguishes concrete deadlines from vague urgency', () => {
    const text = 'Deliver by Friday or before Jan 15, not just soon.';
    const found = detectDeadlines(text, segmentText(text));
    expect(found.map((c) => c.quoteText)).toEqual(['by Friday', 'before Jan 15']);
  });

  it('detectBudgets handles INR/USD formats and avoids 4k video false positives', () => {
    const text = 'Budget is ₹50k or $1,200 for a 4k video.';
    const found = detectBudgets(text, segmentText(text));
    expect(found).toHaveLength(2);
    expect(found[0]?.normalised).toMatchObject({ currency: 'INR', amount: 50000 });
    expect(found[1]?.normalised).toMatchObject({ currency: 'USD', amount: 1200 });
  });

  it('detectResponsibilities extracts client and provider ownership', () => {
    const text = 'I will send the content and you handle hosting. Priya will approve.';
    const found = detectResponsibilities(text, segmentText(text));
    expect(found).toHaveLength(3);
    expect(found[0]?.normalised).toMatchObject({ owner: 'client', asset: 'content' });
    expect(found[1]?.normalised).toMatchObject({ owner: 'provider', asset: 'hosting' });
    expect(found[2]?.normalised).toMatchObject({ owner: 'client', asset: 'approval' });
  });

  it('detectVagueTerms tags ambiguous terms with dimensions', () => {
    const text = 'Build a modern, user-friendly website quickly at a cheap price with a few pages.';
    const found = detectVagueTerms(text, segmentText(text));
    const dimensions = found.map((c) => `${c.quoteText}:${c.dimension}`);
    expect(dimensions).toContain('modern:style');
    expect(dimensions).toContain('user-friendly:quality');
    expect(dimensions).toContain('quickly:timeline');
    expect(dimensions).toContain('cheap:budget');
    expect(dimensions).toContain('a few:scope');
  });

  it('detectVagueTerms flags common freelancer red flags', () => {
    const text =
      'Redesign our website, make it pop, unlimited revisions, budget TBD, how fast can you start?';
    const found = detectVagueTerms(text, segmentText(text));
    const pairs = found.map((c) => `${c.quoteText.toLowerCase()}:${c.dimension}`);
    expect(pairs).toContain('redesign:scope');
    expect(pairs).toContain('make it pop:style');
    expect(pairs).toContain('unlimited revisions:revisions');
    expect(pairs).toContain('budget tbd:budget');
    expect(pairs).toContain('how fast:timeline');
  });

  it('detectReferences flags brand comparisons without flagging "would like"', () => {
    const text = 'I would like a site similar to Airbnb or like Stripe.';
    const found = detectReferences(text, segmentText(text));
    expect(found.map((c) => c.quoteText)).toEqual(['similar to Airbnb', 'like Stripe']);
  });

  it('detectHedging flags uncertainty and unresolved alternatives', () => {
    const text = 'Maybe add a blog or newsletter, not sure yet if possible.';
    const found = detectHedging(text, segmentText(text));
    expect(found.length).toBeGreaterThanOrEqual(3);
    expect(found.some((c) => c.quoteText.toLowerCase() === 'maybe')).toBe(true);
    expect(found.some((c) => c.quoteText.toLowerCase() === 'not sure yet')).toBe(true);
    expect(found.some((c) => c.quoteText.toLowerCase() === 'blog or newsletter')).toBe(true);
  });

  it('meets the sanity target for "Build a modern website quickly"', () => {
    const result = analyzeText('Build a modern website quickly');
    const confirmed = result.verified.filter((v) => v.status === 'confirmed');
    const unclear = result.verified.filter((v) => v.status === 'unclear');

    expect(confirmed.some((c) => c.category === 'deliverable' && c.quoteText === 'website')).toBe(
      true,
    );
    expect(unclear.some((u) => u.quoteText === 'modern' && u.dimension === 'style')).toBe(true);
    expect(unclear.some((u) => u.quoteText === 'quickly' && u.dimension === 'timeline')).toBe(true);
    expect(result.missing.some((m) => m.slotId === 'slot:scope_size')).toBe(true);
    expect(result.missing.some((m) => m.slotId === 'slot:budget')).toBe(true);
    expect(result.brief.questions.length).toBeGreaterThanOrEqual(5);

    const timelineQuestions = result.brief.questions.filter((q) => q.dimension === 'timeline');
    expect(timelineQuestions).toHaveLength(1);
  });
});
