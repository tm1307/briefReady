import type { Segment } from './types';

const VERB_LIKE_TOKENS = new Set([
  'add',
  'build',
  'create',
  'make',
  'design',
  'develop',
  'need',
  'want',
  'have',
  'has',
  'had',
  'will',
  'can',
  'should',
  'must',
  'include',
  'includes',
  'support',
  'supports',
  'handle',
  'handles',
  'send',
  'sends',
  'provide',
  'provides',
  'share',
  'shares',
  'launch',
  'deliver',
  'finish',
  'complete',
  'integrate',
  'connect',
  'setup',
  'set',
  'deploy',
  'host',
  'write',
  'upload',
  'pay',
  'use',
  'keep',
  'allow',
  'show',
  'display',
  'work',
  'works',
  'is',
  'are',
  'was',
  'were',
  'be',
  'do',
  'does',
  'get',
  'give',
  'run',
  'manage',
  'track',
  'accept',
  'approve',
  'review',
  'prefer',
  'expect',
  'looking',
  'requiring',
  'require',
  'requires',
]);

function hasVerbLikeToken(clause: string): boolean {
  const words = clause.toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g);
  if (!words) return false;
  return words.some((word) => {
    if (VERB_LIKE_TOKENS.has(word)) return true;
    if (word.endsWith("'ll") || word.endsWith("'re") || word.endsWith("'ve")) return true;
    return false;
  });
}

function trimSpan(
  text: string,
  rawStart: number,
  rawEnd: number,
): { start: number; end: number } | null {
  let start = rawStart;
  let end = rawEnd;
  while (start < end && /\s/.test(text[start] ?? '')) start += 1;
  while (end > start && /\s/.test(text[end - 1] ?? '')) end -= 1;
  if (start >= end) return null;
  return { start, end };
}

function splitByConjunctions(
  text: string,
  baseStart: number,
  baseEnd: number,
  sentenceIndex: number,
): Segment[] {
  const slice = text.slice(baseStart, baseEnd);
  const conjRegex = /\b(and|but)\b/gi;
  const splitPoints: Array<{ index: number; length: number }> = [];

  let match = conjRegex.exec(slice);
  while (match !== null) {
    splitPoints.push({ index: match.index, length: match[0].length });
    match = conjRegex.exec(slice);
  }

  if (splitPoints.length === 0) {
    const trimmed = trimSpan(text, baseStart, baseEnd);
    if (!trimmed) return [];
    return [
      {
        text: text.slice(trimmed.start, trimmed.end),
        start: trimmed.start,
        end: trimmed.end,
        sentenceIndex,
      },
    ];
  }

  const results: Segment[] = [];
  let cursor = 0;

  for (let i = 0; i < splitPoints.length; i += 1) {
    const point = splitPoints[i];
    if (!point) continue;
    const nextPoint = splitPoints[i + 1];
    const rightLimit = nextPoint ? nextPoint.index : slice.length;
    const leftText = slice.slice(cursor, point.index);
    const rightText = slice.slice(point.index + point.length, rightLimit);
    if (hasVerbLikeToken(leftText) && hasVerbLikeToken(rightText)) {
      const trimmed = trimSpan(text, baseStart + cursor, baseStart + point.index);
      if (trimmed) {
        results.push({
          text: text.slice(trimmed.start, trimmed.end),
          start: trimmed.start,
          end: trimmed.end,
          sentenceIndex,
        });
      }
      cursor = point.index + point.length;
    }
  }

  const tail = trimSpan(text, baseStart + cursor, baseEnd);
  if (tail) {
    results.push({
      text: text.slice(tail.start, tail.end),
      start: tail.start,
      end: tail.end,
      sentenceIndex,
    });
  }

  return results;
}

export function segmentText(text: string): Segment[] {
  if (!text) return [];

  const segments: Segment[] = [];
  const boundaryRegex = /[.!?;]+|\r?\n+/g;
  let sentenceIndex = 0;
  let cursor = 0;

  let match = boundaryRegex.exec(text);
  while (match !== null) {
    const rawEnd = match.index;
    const trimmed = trimSpan(text, cursor, rawEnd);
    if (trimmed) {
      const clauses = splitByConjunctions(text, trimmed.start, trimmed.end, sentenceIndex);
      segments.push(...clauses);
      sentenceIndex += 1;
    }
    cursor = match.index + match[0].length;
    match = boundaryRegex.exec(text);
  }

  if (cursor < text.length) {
    const trimmed = trimSpan(text, cursor, text.length);
    if (trimmed) {
      const clauses = splitByConjunctions(text, trimmed.start, trimmed.end, sentenceIndex);
      segments.push(...clauses);
    }
  }

  return segments;
}
