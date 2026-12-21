import { DIMENSION, type Dimension } from '../constants';

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function buildPhraseRegex(phrase: string): RegExp {
  const escaped = escapeRegExp(phrase);
  const startsWord = /^[a-z0-9]/i.test(phrase);
  const endsWord = /[a-z0-9]$/i.test(phrase);
  const prefix = startsWord ? '(?<![a-z0-9._/@-])' : '';
  const suffix = endsWord ? '(?![a-z0-9_-])' : '(?![a-z0-9])';
  return new RegExp(`${prefix}${escaped}${suffix}`, 'gi');
}

export function overlaps(
  ranges: ReadonlyArray<{ start: number; end: number }>,
  start: number,
  end: number,
): boolean {
  return ranges.some((r) => start < r.end && end > r.start);
}

export function isNegatedAt(text: string, start: number): boolean {
  const before = text.slice(Math.max(0, start - 36), start);
  const clauseTail = before.split(/[.!?;,\r\n]/).pop() ?? '';
  return /\b(?:no|not|without|skip|remove|exclude|never|don't\s+need|do\s+not\s+need|no\s+need\s+for)\s+(?:a\s+|an\s+|the\s+|any\s+)?$/i.test(
    clauseTail,
  );
}

export function inferDimensionFromContext(text: string): Dimension {
  const lower = text.toLowerCase();
  if (/\b(budget|cost|price|inr|usd|rupees|dollars|\$|₹|lakh)\b/.test(lower)) {
    return DIMENSION.BUDGET;
  }
  if (
    /\b(week|weeks|day|days|month|months|friday|monday|deadline|launch|date|soon|timeline)\b/.test(
      lower,
    )
  ) {
    return DIMENSION.TIMELINE;
  }
  if (
    /\b(colors?|colours?|style|theme|fonts?|look|feel|design|brand|minimal|modern)\b/.test(lower)
  ) {
    return DIMENSION.STYLE;
  }
  if (
    /\b(page|pages|screen|screens|app|website|site|logo|video|feature|login|payment|blog|search)\b/.test(
      lower,
    )
  ) {
    return DIMENSION.SCOPE;
  }
  return DIMENSION.SCOPE;
}
