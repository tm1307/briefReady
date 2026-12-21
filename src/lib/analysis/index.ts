import { ITEM_CATEGORY, ITEM_STATUS } from './constants';
import { runAllDetectors } from './detectors';
import { maskNonContentText } from './mask';
import { segmentText } from './segment';
import { evaluateSlots } from './slots';
import type { AnalysisOutput, Candidate, Segment } from './types';
import { compileBrief } from './compile';
import { verifyCandidates } from './verify';

function resolveDeliverableFeatureDuplicates(candidates: Candidate[]): Candidate[] {
  const deliverables = candidates.filter((c) => c.category === ITEM_CATEGORY.DELIVERABLE);
  const features = candidates.filter((c) => c.category === ITEM_CATEGORY.FEATURE);

  const overlappingDeliverableSpans = new Set<string>();
  const overlappingFeatureSpans = new Set<string>();

  for (const d of deliverables) {
    for (const f of features) {
      if (d.quoteStart === f.quoteStart && d.quoteEnd === f.quoteEnd) {
        const key = `${d.quoteStart}:${d.quoteEnd}`;
        const hasOtherDeliverable = deliverables.some(
          (other) => other.quoteStart !== d.quoteStart || other.quoteEnd !== d.quoteEnd,
        );
        if (hasOtherDeliverable) {
          overlappingDeliverableSpans.add(key);
        } else {
          overlappingFeatureSpans.add(key);
        }
      } else if (f.quoteStart >= d.quoteStart && f.quoteEnd <= d.quoteEnd) {
        overlappingFeatureSpans.add(`${f.quoteStart}:${f.quoteEnd}`);
      }
    }
  }

  return candidates.filter((c) => {
    const key = `${c.quoteStart}:${c.quoteEnd}`;
    if (c.category === ITEM_CATEGORY.DELIVERABLE && overlappingDeliverableSpans.has(key)) {
      return false;
    }
    if (c.category === ITEM_CATEGORY.FEATURE && overlappingFeatureSpans.has(key)) {
      return false;
    }
    return true;
  });
}

function downgradeHedgedDeliverables(
  text: string,
  candidates: Candidate[],
  segments: readonly Segment[],
): Candidate[] {
  const explicitHedges = candidates.filter(
    (c) => c.category === ITEM_CATEGORY.HEDGING && c.normalised?.hedge !== undefined,
  );
  if (explicitHedges.length === 0) return candidates;

  return candidates.map((c) => {
    if (c.category !== ITEM_CATEGORY.DELIVERABLE) return c;
    const cSeg = segments.find((s) => c.quoteStart >= s.start && c.quoteEnd <= s.end);
    const hedgedDirectly = explicitHedges.some((h) => {
      const hSeg = segments.find((s) => h.quoteStart >= s.start && h.quoteEnd <= s.end);
      if (cSeg && hSeg && cSeg.start !== hSeg.start) return false;
      if (h.quoteEnd <= c.quoteStart) {
        const between = text.slice(h.quoteEnd, c.quoteStart);
        return between.length <= 25 && !between.includes(',');
      }
      if (c.quoteEnd <= h.quoteStart) {
        const between = text.slice(c.quoteEnd, h.quoteStart);
        return between.length <= 20 && !between.includes(',');
      }
      return false;
    });
    if (!hedgedDirectly) return c;
    return {
      ...c,
      status: ITEM_STATUS.UNCLEAR,
      dimension: 'deliverable',
      label: `Uncertain deliverable: "${c.quoteText}"`,
    };
  });
}

export function analyzeText(text: string): AnalysisOutput {
  const masked = maskNonContentText(text);
  const segments = segmentText(masked);
  const rawCandidates = downgradeHedgedDeliverables(
    masked,
    resolveDeliverableFeatureDuplicates(runAllDetectors(masked, segments)),
    segments,
  );
  const { verified, rejected } = verifyCandidates(text, rawCandidates);
  const missing = evaluateSlots(verified);
  const { items, brief } = compileBrief(verified, missing);

  return {
    segments,
    verified,
    rejected,
    missing,
    items,
    brief,
  };
}

export * from './constants';
export * from './types';
export { segmentText } from './segment';
export { verifyCandidates } from './verify';
export { evaluateSlots } from './slots';
export { compileBrief } from './compile';
