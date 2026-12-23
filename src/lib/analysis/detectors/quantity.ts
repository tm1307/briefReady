import { DETECTOR_ID, ITEM_CATEGORY, ITEM_STATUS } from '../constants';
import { NUMBER_WORDS, QUANTITY_UNITS } from '../data/lexicons';
import type { Candidate, Segment } from '../types';
import { escapeRegExp, overlaps } from './shared';

const NUMBER_WORD_ALT = Object.keys(NUMBER_WORDS).map(escapeRegExp).join('|');
const UNIT_ALT = Object.keys(QUANTITY_UNITS)
  .sort((a, b) => b.length - a.length)
  .map(escapeRegExp)
  .join('|');
const DIRECT_QUANTITY_REGEX = new RegExp(
  `\\b(\\d+|${NUMBER_WORD_ALT})(?:\\s+|-)(${UNIT_ALT})\\b`,
  'gi',
);
const MODIFIED_QUANTITY_REGEX = new RegExp(
  `\\b(\\d+|${NUMBER_WORD_ALT})\\s+(?:[a-z]+(?:-[a-z]+)?\\s+){1,2}(${UNIT_ALT})\\b`,
  'gi',
);

function parseAmount(raw: string): number | null {
  const lower = raw.toLowerCase();
  const wordVal = NUMBER_WORDS[lower];
  if (wordVal !== undefined) return wordVal;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function detectQuantities(text: string, _segments: Segment[]): Candidate[] {
  const candidates: Candidate[] = [];
  const usedRanges: Array<{ start: number; end: number }> = [];

  for (const baseRegex of [DIRECT_QUANTITY_REGEX, MODIFIED_QUANTITY_REGEX]) {
    const regex = new RegExp(baseRegex.source, 'gi');
    let match = regex.exec(text);
    while (match !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const rawNum = match[1] ?? '';
      const rawUnit = match[2] ?? '';
      const amount = parseAmount(rawNum);
      const unitSpec = QUANTITY_UNITS[rawUnit.toLowerCase()];
      if (amount !== null && unitSpec && !overlaps(usedRanges, start, end)) {
        usedRanges.push({ start, end });
        const plural = amount === 1 ? unitSpec.singular : `${unitSpec.singular}s`;
        candidates.push({
          detectorId: DETECTOR_ID.QUANTITY,
          category: ITEM_CATEGORY.QUANTITY,
          status: ITEM_STATUS.CONFIRMED,
          dimension: unitSpec.dimension,
          label: `${amount} ${plural}`,
          quoteStart: start,
          quoteEnd: end,
          quoteText: text.slice(start, end),
          normalised: { amount, unit: unitSpec.singular },
        });
      }
      match = regex.exec(text);
    }
  }

  return candidates.sort((a, b) => a.quoteStart - b.quoteStart);
}
