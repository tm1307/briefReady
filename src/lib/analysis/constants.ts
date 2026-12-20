export const ITEM_STATUS = {
  CONFIRMED: 'confirmed',
  UNCLEAR: 'unclear',
  MISSING: 'missing',
} as const;

export type ItemStatus = (typeof ITEM_STATUS)[keyof typeof ITEM_STATUS];

export const ITEM_CATEGORY = {
  DELIVERABLE: 'deliverable',
  FEATURE: 'feature',
  QUANTITY: 'quantity',
  DEADLINE: 'deadline',
  BUDGET: 'budget',
  RESPONSIBILITY: 'responsibility',
  VAGUE: 'vague',
  REFERENCE: 'reference',
  HEDGING: 'hedging',
  SLOT: 'slot',
} as const;

export type ItemCategory = (typeof ITEM_CATEGORY)[keyof typeof ITEM_CATEGORY];

export const DIMENSION = {
  DELIVERABLE: 'deliverable',
  SCOPE: 'scope',
  FEATURES: 'features',
  CONTENT: 'content',
  TIMELINE: 'timeline',
  BUDGET: 'budget',
  AUDIENCE: 'audience',
  STYLE: 'style',
  REVISIONS: 'revisions',
  APPROVAL: 'approval',
  DONE: 'done',
  QUALITY: 'quality',
  PLATFORM: 'platform',
  OTHER: 'other',
} as const;

export type Dimension = (typeof DIMENSION)[keyof typeof DIMENSION];

export const PRIORITY = {
  START: 1,
  ESTIMATE: 2,
  CLARIFY: 3,
} as const;

export type Priority = (typeof PRIORITY)[keyof typeof PRIORITY];

export const ITEM_ORIGIN = {
  RULE: 'rule',
  USER: 'user',
} as const;

export type ItemOrigin = (typeof ITEM_ORIGIN)[keyof typeof ITEM_ORIGIN];

export const SOURCE_KIND = {
  REQUEST: 'request',
  REPLY: 'reply',
} as const;

export type SourceKind = (typeof SOURCE_KIND)[keyof typeof SOURCE_KIND];

export const DETECTOR_ID = {
  DELIVERABLE: 'detector:deliverable',
  FEATURE: 'detector:feature',
  QUANTITY: 'detector:quantity',
  DEADLINE: 'detector:deadline',
  BUDGET: 'detector:budget',
  RESPONSIBILITY: 'detector:responsibility',
  VAGUE: 'detector:vague',
  REFERENCE: 'detector:reference',
  HEDGING: 'detector:hedging',
  USER_SELECTION: 'user:selection',
} as const;

export type DetectorId = (typeof DETECTOR_ID)[keyof typeof DETECTOR_ID];

export const REGISTERED_DETECTOR_IDS = new Set<string>(Object.values(DETECTOR_ID));

export const MAX_REQUEST_CHARS = 6000;
