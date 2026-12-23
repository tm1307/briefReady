import { DETECTOR_ID, DIMENSION, ITEM_CATEGORY, ITEM_STATUS, type Dimension } from '../constants';
import { ASSET_DIMENSION_MAP } from '../data/lexicons';
import type { Candidate, Segment } from '../types';
import { escapeRegExp, overlaps } from './shared';

const ASSET_KEYS = Object.keys(ASSET_DIMENSION_MAP).sort((a, b) => b.length - a.length);
const ASSET_ALT = ASSET_KEYS.map(escapeRegExp).join('|');

const CLIENT_ACTORS =
  '(?:i|we|our\\s+(?:team|marketing\\s+team|designer|printer)|my\\s+(?:partner|co-?founder|designer)|the\\s+client|client|founder|owner)';
const PROVIDER_ACTORS = '(?:you|your\\s+team|agency|developer|designer|vendor)';
const VERBS =
  "(?:\\s*(?:'ll|\\s+(?:will|can|shall))?\\s*(?:send|provide|supply|share|deliver|handle|manage|take\\s+care\\s+of|own|do|set\\s+up|setup|deploy|host|write|give|approve|review))";

const DIRECT_RESPONSIBILITY_REGEX = new RegExp(
  `\\b(${CLIENT_ACTORS}|${PROVIDER_ACTORS})${VERBS}\\s+(?:the\\s+|all\\s+|our\\s+)?(${ASSET_ALT})\\b`,
  'gi',
);

const MODIFIED_RESPONSIBILITY_REGEX = new RegExp(
  `\\b(${CLIENT_ACTORS}|${PROVIDER_ACTORS})${VERBS}\\s+(?:the\\s+|all\\s+|our\\s+)?(?:(?:[a-z0-9&-]+)\\s+){1,2}(${ASSET_ALT})\\b`,
  'gi',
);

const READY_REGEX = new RegExp(
  `\\b(?:i|we|client)\\s+(?:already\\s+)?have\\s+(?:the\\s+|all\\s+|our\\s+)?(${ASSET_ALT})(?:\\s+ready)?\\b`,
  'gi',
);

const APPROVAL_REGEX =
  /\b(?!and\b|or\b|but\b|then\b|so\b)([a-z]+(?:\s+(?!and\b|or\b|but\b|will\b)[a-z]+)?)\s+(?:will|'ll)\s+(?:approve|sign\s+off(?:\s+on)?)\b/gi;

function resolveAsset(rawAsset: string): { asset: string; dimension: Dimension } {
  const mapped = ASSET_DIMENSION_MAP[rawAsset.toLowerCase()];
  if (mapped) return mapped;
  return { asset: rawAsset.toLowerCase(), dimension: DIMENSION.OTHER };
}

function classifyOwner(actor: string): 'client' | 'provider' {
  const lower = actor.toLowerCase();
  if (/^(you|your\s+team|agency|developer|designer|vendor)$/.test(lower)) {
    return 'provider';
  }
  return 'client';
}

export function detectResponsibilities(text: string, _segments: Segment[]): Candidate[] {
  const candidates: Candidate[] = [];
  const usedRanges: Array<{ start: number; end: number }> = [];

  for (const baseRegex of [DIRECT_RESPONSIBILITY_REGEX, MODIFIED_RESPONSIBILITY_REGEX]) {
    const mainRegex = new RegExp(baseRegex.source, 'gi');
    let match = mainRegex.exec(text);
    while (match !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const actor = match[1] ?? '';
      const rawAsset = match[2] ?? '';
      if (!overlaps(usedRanges, start, end)) {
        usedRanges.push({ start, end });
        const owner = classifyOwner(actor);
        const resolved = resolveAsset(rawAsset);
        const ownerLabel = owner === 'client' ? 'Client' : 'Provider';
        candidates.push({
          detectorId: DETECTOR_ID.RESPONSIBILITY,
          category: ITEM_CATEGORY.RESPONSIBILITY,
          status: ITEM_STATUS.CONFIRMED,
          dimension: resolved.dimension,
          label: `${ownerLabel} handles ${resolved.asset}`,
          quoteStart: start,
          quoteEnd: end,
          quoteText: text.slice(start, end),
          normalised: { owner, asset: resolved.asset },
        });
      }
      match = mainRegex.exec(text);
    }
  }

  const readyRegex = new RegExp(READY_REGEX.source, 'gi');
  let readyMatch = readyRegex.exec(text);
  while (readyMatch !== null) {
    const start = readyMatch.index;
    const end = start + readyMatch[0].length;
    const rawAsset = readyMatch[1] ?? '';
    if (!overlaps(usedRanges, start, end)) {
      usedRanges.push({ start, end });
      const resolved = resolveAsset(rawAsset);
      candidates.push({
        detectorId: DETECTOR_ID.RESPONSIBILITY,
        category: ITEM_CATEGORY.RESPONSIBILITY,
        status: ITEM_STATUS.CONFIRMED,
        dimension: resolved.dimension,
        label: `Client provides ${resolved.asset}`,
        quoteStart: start,
        quoteEnd: end,
        quoteText: text.slice(start, end),
        normalised: { owner: 'client', asset: resolved.asset },
      });
    }
    readyMatch = readyRegex.exec(text);
  }

  const approvalRegex = new RegExp(APPROVAL_REGEX.source, 'gi');
  let appMatch = approvalRegex.exec(text);
  while (appMatch !== null) {
    const start = appMatch.index;
    const end = start + appMatch[0].length;
    const actor = (appMatch[1] ?? '').trim();
    if (actor && !overlaps(usedRanges, start, end)) {
      usedRanges.push({ start, end });
      const owner = classifyOwner(actor);
      candidates.push({
        detectorId: DETECTOR_ID.RESPONSIBILITY,
        category: ITEM_CATEGORY.RESPONSIBILITY,
        status: ITEM_STATUS.CONFIRMED,
        dimension: DIMENSION.APPROVAL,
        label: `Approver: ${actor}`,
        quoteStart: start,
        quoteEnd: end,
        quoteText: text.slice(start, end),
        normalised: { owner, asset: 'approval', approver: actor },
      });
    }
    appMatch = approvalRegex.exec(text);
  }

  return candidates.sort((a, b) => a.quoteStart - b.quoteStart);
}
