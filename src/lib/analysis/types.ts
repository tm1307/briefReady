import type {
  DetectorId,
  Dimension,
  ItemCategory,
  ItemOrigin,
  ItemStatus,
  Priority,
} from './constants';

export interface Segment {
  text: string;
  start: number;
  end: number;
  sentenceIndex: number;
}

export type NormalisedValue = Record<string, string | number | boolean | null>;

export interface Candidate {
  detectorId: DetectorId | string;
  category: ItemCategory;
  status:
    | typeof import('./constants').ITEM_STATUS.CONFIRMED
    | typeof import('./constants').ITEM_STATUS.UNCLEAR;
  dimension: Dimension;
  label: string;
  quoteStart: number;
  quoteEnd: number;
  quoteText: string;
  normalised?: NormalisedValue;
}

export interface VerifiedCandidate extends Candidate {
  detectorId: DetectorId;
  origin: ItemOrigin;
  verifiedReason: string;
}

export interface RejectedCandidate {
  candidate: Candidate;
  reason: string;
}

export interface VerificationResult {
  verified: VerifiedCandidate[];
  rejected: RejectedCandidate[];
}

export interface SlotDefinition {
  id: string;
  label: string;
  dimension: Dimension;
  priority: Priority;
  satisfiedBy: {
    categories?: readonly ItemCategory[];
    dimensions?: readonly Dimension[];
    normalisedKeys?: readonly string[];
  };
  question: string;
  appliesTo?: readonly string[];
}

export interface MissingItem {
  category: typeof import('./constants').ITEM_CATEGORY.SLOT;
  status: typeof import('./constants').ITEM_STATUS.MISSING;
  dimension: Dimension;
  label: string;
  slotId: string;
  priority: Priority;
  origin: ItemOrigin;
}

export type AnalysisItem =
  | (VerifiedCandidate & { position: number; slotId?: null })
  | (MissingItem & {
      position: number;
      quoteStart?: null;
      quoteEnd?: null;
      quoteText?: null;
      normalised?: null;
    });

export interface CompiledQuestion {
  id: string;
  dimension: Dimension;
  priority: Priority;
  text: string;
  sourceItemPosition: number | null;
  asked: boolean;
}

export interface BriefEntry {
  text: string;
  quoteText?: string;
  quoteStart?: number;
  quoteEnd?: number;
  status: ItemStatus;
  dimension: Dimension;
}

export interface ChecklistItem {
  label: string;
  status: 'confirmed' | 'to_be_confirmed';
  quoteText?: string;
}

export interface CompiledBrief {
  deliverables: BriefEntry[];
  requirements: BriefEntry[];
  constraints: BriefEntry[];
  responsibilities: BriefEntry[];
  toBeConfirmed: BriefEntry[];
  checklist: ChecklistItem[];
  questions: CompiledQuestion[];
}

export interface AnalysisOutput {
  segments: Segment[];
  verified: VerifiedCandidate[];
  rejected: RejectedCandidate[];
  missing: MissingItem[];
  items: AnalysisItem[];
  brief: CompiledBrief;
}
