import { DETECTOR_ID, DIMENSION, ITEM_CATEGORY, ITEM_STATUS } from '../constants';
import type { Candidate, Segment } from '../types';
import { overlaps } from './shared';

const CURRENCY_SYMBOL_REGEX =
  /(?:₹|rs\.?|inr|usd|eur|gbp|\$|€|£)\s*(\d+(?:,\d{2,3})*(?:\.\d+)?)(?:\s*(k|lakh|lakhs|cr|crore|m))?\b/gi;
const SUFFIX_CURRENCY_REGEX =
  /\b(\d+(?:,\d{2,3})*(?:\.\d+)?)\s*(k|lakh|lakhs|cr|crore|m)?\s*(?:inr|usd|eur|gbp|rupees|dollars|euros|pounds)\b/gi;
const INDIAN_MAGNITUDE_REGEX = /\b(\d+(?:,\d{2,3})*(?:\.\d+)?)\s*(lakh|lakhs|crore|cr)\b/gi;
const BUDGET_KEYWORD_REGEX =
  /\bbudget\s+(?:(?:is|of|around|under|about|between|roughly|max|up\s+to)\s+)*(\d+(?:,\d{2,3})*(?:\.\d+)?)(?:\s*(k|lakh|lakhs))?\b/gi;

function computeAmount(rawNumber: string, suffix?: string): number {
  const base = Number.parseFloat(rawNumber.replace(/,/g, ''));
  if (!Number.isFinite(base)) return 0;
  const s = (suffix ?? '').toLowerCase();
  if (s === 'k') return Math.round(base * 1000);
  if (s === 'lakh' || s === 'lakhs') return Math.round(base * 100000);
  if (s === 'cr' || s === 'crore') return Math.round(base * 10000000);
  if (s === 'm') return Math.round(base * 1000000);
  return Math.round(base);
}

function inferCurrency(raw: string): string {
  const lower = raw.toLowerCase();
  if (
    lower.includes('₹') ||
    lower.includes('rs') ||
    lower.includes('inr') ||
    lower.includes('rupee') ||
    lower.includes('lakh') ||
    lower.includes('crore')
  ) {
    return 'INR';
  }
  if (lower.includes('€') || lower.includes('eur')) return 'EUR';
  if (lower.includes('£') || lower.includes('gbp') || lower.includes('pound')) return 'GBP';
  if (lower.includes('$') || lower.includes('usd') || lower.includes('dollar')) return 'USD';
  return 'UNSPECIFIED';
}

export function detectBudgets(text: string, _segments: Segment[]): Candidate[] {
  const candidates: Candidate[] = [];
  const usedRanges: Array<{ start: number; end: number }> = [];

  const patterns = [
    CURRENCY_SYMBOL_REGEX,
    SUFFIX_CURRENCY_REGEX,
    INDIAN_MAGNITUDE_REGEX,
    BUDGET_KEYWORD_REGEX,
  ];

  for (const baseRegex of patterns) {
    const regex = new RegExp(baseRegex.source, baseRegex.flags);
    let match = regex.exec(text);
    while (match !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (!overlaps(usedRanges, start, end)) {
        const quoteText = text.slice(start, end);
        const amount = computeAmount(match[1] ?? '', match[2]);
        if (amount > 0) {
          usedRanges.push({ start, end });
          const currency = inferCurrency(quoteText);
          candidates.push({
            detectorId: DETECTOR_ID.BUDGET,
            category: ITEM_CATEGORY.BUDGET,
            status: ITEM_STATUS.CONFIRMED,
            dimension: DIMENSION.BUDGET,
            label: `Budget: ${quoteText}`,
            quoteStart: start,
            quoteEnd: end,
            quoteText,
            normalised: { currency, amount, raw: quoteText },
          });
        }
      }
      match = regex.exec(text);
    }
  }

  return candidates.sort((a, b) => a.quoteStart - b.quoteStart);
}
