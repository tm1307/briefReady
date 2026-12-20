import { DETECTOR_ID, ITEM_CATEGORY, ITEM_STATUS } from '../constants';
import { VAGUE_TERMS } from '../data/lexicons';
import type { Candidate, Segment } from '../types';
import { buildPhraseRegex, overlaps } from './shared';

const SORTED_TERMS = [...VAGUE_TERMS].sort((a, b) => b.phrase.length - a.phrase.length);

export function detectVagueTerms(text: string, _segments: Segment[]): Candidate[] {
  const candidates: Candidate[] = [];
  const usedRanges: Array<{ start: number; end: number }> = [];

  for (const entry of SORTED_TERMS) {
    const regex = buildPhraseRegex(entry.phrase);
    let match = regex.exec(text);
    while (match !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (!overlaps(usedRanges, start, end)) {
        usedRanges.push({ start, end });
        const quoteText = text.slice(start, end);
        candidates.push({
          detectorId: DETECTOR_ID.VAGUE,
          category: ITEM_CATEGORY.VAGUE,
          status: ITEM_STATUS.UNCLEAR,
          dimension: entry.dimension,
          label: `${entry.labelPrefix}: "${quoteText}"`,
          quoteStart: start,
          quoteEnd: end,
          quoteText,
          normalised: { term: entry.phrase },
        });
      }
      match = regex.exec(text);
    }
  }

  return candidates.sort((a, b) => a.quoteStart - b.quoteStart);
}
