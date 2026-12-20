import { ITEM_CATEGORY } from './constants';
import { runAllDetectors } from './detectors';
import { segmentText } from './segment';
import { evaluateSlots } from './slots';
import type { AnalysisOutput, Candidate } from './types';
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

export function analyzeText(text: string): AnalysisOutput {
  const segments = segmentText(text);
  const rawCandidates = resolveDeliverableFeatureDuplicates(runAllDetectors(text, segments));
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
