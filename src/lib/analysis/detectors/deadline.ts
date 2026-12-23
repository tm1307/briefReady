import { DETECTOR_ID, DIMENSION, ITEM_CATEGORY, ITEM_STATUS } from '../constants';
import type { Candidate, Segment } from '../types';
import { overlaps } from './shared';

const MONTHS =
  'january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sep|sept|october|oct|november|nov|december|dec';
const WEEKDAYS = 'monday|tuesday|wednesday|thursday|friday|saturday|sunday';

const DEADLINE_PATTERNS: ReadonlyArray<{ regex: RegExp; kind: 'date' | 'relative' }> = [
  {
    regex: new RegExp(
      `\\b(?:by|before|on|until)?\\s*(?:\\d{4}-\\d{2}-\\d{2}|\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?)\\b`,
      'gi',
    ),
    kind: 'date',
  },
  {
    regex: new RegExp(
      `\\b(?:by|before|on|until)?\\s*(?:${MONTHS})\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s*\\d{4})?\\b`,
      'gi',
    ),
    kind: 'date',
  },
  {
    regex: new RegExp(
      `\\b(?:by|before|on|until)?\\s*\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:${MONTHS})(?:,?\\s*\\d{4})?\\b`,
      'gi',
    ),
    kind: 'date',
  },
  {
    regex: new RegExp(
      `\\b(?:by|before|on|until|this|next)\\s+(?:this\\s+|next\\s+)?(?:${WEEKDAYS})\\b`,
      'gi',
    ),
    kind: 'relative',
  },
  {
    regex:
      /\b(?:within|in|by)\s+(?:a|an|\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:day|days|week|weeks|month|months)\b/gi,
    kind: 'relative',
  },
  {
    regex:
      /\b(?:by\s+tomorrow|end\s+of\s+(?:the\s+)?(?:day|week|month|year)|next\s+(?:week|month(?:\s+end)?)|this\s+weekend)\b/gi,
    kind: 'relative',
  },
];

export function detectDeadlines(text: string, _segments: Segment[]): Candidate[] {
  const candidates: Candidate[] = [];
  const usedRanges: Array<{ start: number; end: number }> = [];

  for (const entry of DEADLINE_PATTERNS) {
    const regex = new RegExp(entry.regex.source, entry.regex.flags);
    let match = regex.exec(text);
    while (match !== null) {
      let start = match.index;
      let end = start + match[0].length;
      while (start < end && /\s/.test(text[start] ?? '')) start += 1;
      while (end > start && /\s/.test(text[end - 1] ?? '')) end -= 1;

      if (start < end && !overlaps(usedRanges, start, end)) {
        const quoteText = text.slice(start, end);
        usedRanges.push({ start, end });
        candidates.push({
          detectorId: DETECTOR_ID.DEADLINE,
          category: ITEM_CATEGORY.DEADLINE,
          status: ITEM_STATUS.CONFIRMED,
          dimension: DIMENSION.TIMELINE,
          label: `Deadline: ${quoteText}`,
          quoteStart: start,
          quoteEnd: end,
          quoteText,
          normalised: { raw: quoteText, kind: entry.kind },
        });
      }
      match = regex.exec(text);
    }
  }

  return candidates.sort((a, b) => a.quoteStart - b.quoteStart);
}
