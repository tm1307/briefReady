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
