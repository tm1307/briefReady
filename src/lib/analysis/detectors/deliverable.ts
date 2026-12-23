import { DETECTOR_ID, DIMENSION, ITEM_CATEGORY, ITEM_STATUS } from '../constants';
import { DELIVERABLE_PATTERNS } from '../data/deliverables';
import type { Candidate, Segment } from '../types';
import { buildPhraseRegex, isNegatedAt, overlaps } from './shared';

const SORTED_PATTERNS = [...DELIVERABLE_PATTERNS].sort((a, b) => b.phrase.length - a.phrase.length);

export function detectDeliverables(text: string, _segments: Segment[]): Candidate[] {
  const candidates: Candidate[] = [];
  const usedRanges: Array<{ start: number; end: number }> = [];

  for (const pattern of SORTED_PATTERNS) {
    const regex = buildPhraseRegex(pattern.phrase);
    let match = regex.exec(text);
    while (match !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (!overlaps(usedRanges, start, end) && !isNegatedAt(text, start)) {
        usedRanges.push({ start, end });
        candidates.push({
          detectorId: DETECTOR_ID.DELIVERABLE,
          category: ITEM_CATEGORY.DELIVERABLE,
          status: ITEM_STATUS.CONFIRMED,
          dimension: DIMENSION.DELIVERABLE,
          label: pattern.label,
          quoteStart: start,
          quoteEnd: end,
          quoteText: text.slice(start, end),
          normalised: { deliverableType: pattern.canonical },
        });
      }
      match = regex.exec(text);
    }
  }

  return candidates.sort((a, b) => a.quoteStart - b.quoteStart);
}
