import { DETECTOR_ID, DIMENSION, ITEM_CATEGORY, ITEM_STATUS } from '../constants';
import type { Candidate, Segment } from '../types';
import { overlaps } from './shared';

const BRAND_TOKEN = '[a-z0-9][a-z0-9&-]*';
const EXPLICIT_REF_REGEX = new RegExp(
  `\\b(?:similar\\s+to|inspired\\s+by|same\\s+(?:style|vibe|feel|look)\\s+as|along\\s+the\\s+lines\\s+of|in\\s+the\\s+style\\s+of|something\\s+like)\\s+(${BRAND_TOKEN}(?:\\.${BRAND_TOKEN})*(?:\\s+(?!and\\b|or\\b|but\\b|with\\b|for\\b|to\\b|in\\b|on\\b|as\\b|if\\b|that\\b|which\\b)${BRAND_TOKEN}(?:\\.${BRAND_TOKEN})*)?)`,
  'gi',
);

const LIKE_PROPER_REGEX =
  /(?<!\b(?:would|should|could|will|might|things|stuff|something|looks?)\s)\b[Ll]ike\s+([A-Z][A-Za-z0-9&-]+(?:\.[A-Za-z0-9&-]+)*(?:\s+[A-Z][A-Za-z0-9&-]+(?:\.[A-Za-z0-9&-]+)*)?)\b/g;

const IGNORED_TARGETS = new Set([
  'that',
  'this',
  'it',
  'you',
  'me',
  'us',
  'them',
  'what',
  'to',
  'a',
  'an',
  'the',
]);

export function detectReferences(text: string, _segments: Segment[]): Candidate[] {
  const candidates: Candidate[] = [];
  const usedRanges: Array<{ start: number; end: number }> = [];

  for (const baseRegex of [EXPLICIT_REF_REGEX, LIKE_PROPER_REGEX]) {
    const regex = new RegExp(baseRegex.source, baseRegex.flags);
    let match = regex.exec(text);
    while (match !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const target = (match[1] ?? '').trim();
      if (
        target &&
        !IGNORED_TARGETS.has(target.toLowerCase()) &&
        !overlaps(usedRanges, start, end)
      ) {
        usedRanges.push({ start, end });
        const quoteText = text.slice(start, end);
        candidates.push({
          detectorId: DETECTOR_ID.REFERENCE,
          category: ITEM_CATEGORY.REFERENCE,
          status: ITEM_STATUS.UNCLEAR,
          dimension: DIMENSION.STYLE,
          label: `Unclear reference: "${quoteText}"`,
          quoteStart: start,
          quoteEnd: end,
          quoteText,
          normalised: { target },
        });
      }
      match = regex.exec(text);
    }
  }

  return candidates.sort((a, b) => a.quoteStart - b.quoteStart);
}
