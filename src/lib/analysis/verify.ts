import {
  DETECTOR_ID,
  ITEM_ORIGIN,
  ITEM_STATUS,
  REGISTERED_DETECTOR_IDS,
  type DetectorId,
} from './constants';
import type { Candidate, RejectedCandidate, VerificationResult, VerifiedCandidate } from './types';

function isValidOffset(value: number): boolean {
  return Number.isInteger(value) && value >= 0;
}

export function verifyCandidates(
  sourceText: string,
  candidates: readonly Candidate[],
): VerificationResult {
  const verified: VerifiedCandidate[] = [];
  const rejected: RejectedCandidate[] = [];

  for (const candidate of candidates) {
    if (!REGISTERED_DETECTOR_IDS.has(candidate.detectorId)) {
      rejected.push({
        candidate,
        reason: `Unregistered detectorId: ${candidate.detectorId}`,
      });
      continue;
    }

    if (candidate.status !== ITEM_STATUS.CONFIRMED && candidate.status !== ITEM_STATUS.UNCLEAR) {
      rejected.push({
        candidate,
        reason: `Invalid candidate status for span verification: ${String(candidate.status)}`,
      });
      continue;
    }

    if (!isValidOffset(candidate.quoteStart) || !isValidOffset(candidate.quoteEnd)) {
      rejected.push({
        candidate,
        reason: 'Offsets must be non-negative integers',
      });
      continue;
    }

    if (candidate.quoteStart >= candidate.quoteEnd) {
      rejected.push({
        candidate,
        reason: `Invalid span order: ${candidate.quoteStart} >= ${candidate.quoteEnd}`,
      });
      continue;
    }

    if (candidate.quoteEnd > sourceText.length) {
      rejected.push({
        candidate,
        reason: `Span end ${candidate.quoteEnd} exceeds source length ${sourceText.length}`,
      });
      continue;
    }

    if (candidate.quoteText.length === 0) {
      rejected.push({
        candidate,
        reason: 'Quote text must be non-empty',
      });
      continue;
    }

    const actualSlice = sourceText.slice(candidate.quoteStart, candidate.quoteEnd);
    if (actualSlice !== candidate.quoteText) {
      rejected.push({
        candidate,
        reason: `Span mismatch: expected "${candidate.quoteText}" at ${candidate.quoteStart}-${candidate.quoteEnd}, found "${actualSlice}"`,
      });
      continue;
    }

    const origin =
      candidate.detectorId === DETECTOR_ID.USER_SELECTION ? ITEM_ORIGIN.USER : ITEM_ORIGIN.RULE;

    verified.push({
      ...candidate,
      detectorId: candidate.detectorId as DetectorId,
      origin,
      verifiedReason: `verified: text matches ${candidate.quoteStart}–${candidate.quoteEnd}`,
    });
  }

  return { verified, rejected };
}
