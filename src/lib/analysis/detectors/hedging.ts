import { DETECTOR_ID, ITEM_CATEGORY, ITEM_STATUS } from '../constants';
import { HEDGING_PHRASES } from '../data/lexicons';
import type { Candidate, Segment } from '../types';
import { buildPhraseRegex, inferDimensionFromContext, overlaps } from './shared';

const SORTED_PHRASES = [...HEDGING_PHRASES].sort((a, b) => b.length - a.length);
const OR_ALTERNATIVE_REGEX = /\b([a-z0-9-]+)\s+or\s+([a-z0-9-]+)\b/gi;
const IGNORED_OR_PAIRS = new Set([
  'more or less',
  'sooner or later',
  'yes or no',
  'on or off',
  'up or down',
  'desktop or mobile',
  'ios or android',
]);

function findSegmentContext(
  segments: Segment[],
  start: number,
  end: number,
  fullText: string,
): string {
  const seg = segments.find((s) => start >= s.start && end <= s.end);
  return seg
    ? seg.text
    : fullText.slice(Math.max(0, start - 30), Math.min(fullText.length, end + 30));
}

export function detectHedging(text: string, segments: Segment[]): Candidate[] {
  const candidates: Candidate[] = [];
  const usedRanges: Array<{ start: number; end: number }> = [];

  for (const phrase of SORTED_PHRASES) {
    const regex = buildPhraseRegex(phrase);
    let match = regex.exec(text);
    while (match !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (!overlaps(usedRanges, start, end)) {
        usedRanges.push({ start, end });
        const quoteText = text.slice(start, end);
        const context = findSegmentContext(segments, start, end, text);
        candidates.push({
          detectorId: DETECTOR_ID.HEDGING,
          category: ITEM_CATEGORY.HEDGING,
          status: ITEM_STATUS.UNCLEAR,
          dimension: inferDimensionFromContext(context),
          label: `Tentative wording: "${quoteText}"`,
          quoteStart: start,
          quoteEnd: end,
          quoteText,
          normalised: { hedge: phrase },
        });
      }
      match = regex.exec(text);
    }
  }

  const orRegex = new RegExp(OR_ALTERNATIVE_REGEX.source, 'gi');
  let match = orRegex.exec(text);
  while (match !== null) {
    const start = match.index;
    const end = start + match[0].length;
    const quoteText = text.slice(start, end);
    const lower = quoteText.toLowerCase();
    const left = (match[1] ?? '').toLowerCase();
    const right = (match[2] ?? '').toLowerCase();
    const skipShortStop =
      left === 'a' ||
      left === 'the' ||
      right === 'so' ||
      right === 'not' ||
      right === 'definitely' ||
      right === 'probably' ||
      right === 'hopefully' ||
      right === 'later' ||
      right === 'more';
    if (!skipShortStop && !IGNORED_OR_PAIRS.has(lower) && !overlaps(usedRanges, start, end)) {
      usedRanges.push({ start, end });
      const context = findSegmentContext(segments, start, end, text);
      candidates.push({
        detectorId: DETECTOR_ID.HEDGING,
        category: ITEM_CATEGORY.HEDGING,
        status: ITEM_STATUS.UNCLEAR,
        dimension: inferDimensionFromContext(context),
        label: `Unresolved alternative: "${quoteText}"`,
        quoteStart: start,
        quoteEnd: end,
        quoteText,
        normalised: { alternatives: quoteText },
      });
    }
    match = orRegex.exec(text);
  }

  return candidates.sort((a, b) => a.quoteStart - b.quoteStart);
}
