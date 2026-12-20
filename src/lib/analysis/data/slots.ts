import { DIMENSION, ITEM_CATEGORY, PRIORITY } from '../constants';
import type { SlotDefinition } from '../types';

export const GENERIC_SLOTS: readonly SlotDefinition[] = [
  {
    id: 'slot:deliverable_type',
    label: 'Deliverable type',
    dimension: DIMENSION.DELIVERABLE,
    priority: PRIORITY.START,
    satisfiedBy: { categories: [ITEM_CATEGORY.DELIVERABLE] },
    question:
      'What exact deliverable should be produced (for example, website, mobile app, logo, or video)?',
  },
  {
    id: 'slot:scope_size',
    label: 'Scope size',
    dimension: DIMENSION.SCOPE,
    priority: PRIORITY.ESTIMATE,
    satisfiedBy: { categories: [ITEM_CATEGORY.QUANTITY], dimensions: [DIMENSION.SCOPE] },
    question: 'How large is the scope (number of pages, screens, concepts, or deliverables)?',
  },
  {
    id: 'slot:key_features',
    label: 'Key features',
    dimension: DIMENSION.FEATURES,
    priority: PRIORITY.START,
    satisfiedBy: { categories: [ITEM_CATEGORY.FEATURE] },
    question: 'Which core features or user actions are required in the first version?',
  },
  {
    id: 'slot:content_owner',
    label: 'Content owner',
    dimension: DIMENSION.CONTENT,
    priority: PRIORITY.START,
    satisfiedBy: { dimensions: [DIMENSION.CONTENT] },
    question:
      'Who is supplying the final copy, imagery, and account/hosting logins, and when will they be ready?',
  },
  {
    id: 'slot:deadline',
    label: 'Target deadline',
    dimension: DIMENSION.TIMELINE,
    priority: PRIORITY.START,
    satisfiedBy: { categories: [ITEM_CATEGORY.DEADLINE] },
    question: 'What is the target delivery date or milestone schedule?',
  },
  {
    id: 'slot:budget',
    label: 'Budget range',
    dimension: DIMENSION.BUDGET,
    priority: PRIORITY.ESTIMATE,
    satisfiedBy: { categories: [ITEM_CATEGORY.BUDGET] },
    question: 'What budget range is allocated for this project?',
  },
  {
    id: 'slot:target_audience',
    label: 'Target audience',
    dimension: DIMENSION.AUDIENCE,
    priority: PRIORITY.ESTIMATE,
    satisfiedBy: { dimensions: [DIMENSION.AUDIENCE] },
    question: 'Who is the primary audience or end user, and what should they do with it?',
  },
  {
    id: 'slot:brand_style',
    label: 'Brand or style inputs',
    dimension: DIMENSION.STYLE,
    priority: PRIORITY.ESTIMATE,
    satisfiedBy: { dimensions: [DIMENSION.STYLE] },
    question:
      'Do you have existing brand guidelines, colors, fonts, or concrete visual examples to follow?',
  },
  {
    id: 'slot:revisions',
    label: 'Number of revisions',
    dimension: DIMENSION.REVISIONS,
    priority: PRIORITY.CLARIFY,
    satisfiedBy: { dimensions: [DIMENSION.REVISIONS] },
    question: 'How many rounds of revisions should be included (for example, 2 rounds)?',
  },
  {
    id: 'slot:approver',
    label: 'Who approves',
    dimension: DIMENSION.APPROVAL,
    priority: PRIORITY.CLARIFY,
    satisfiedBy: { dimensions: [DIMENSION.APPROVAL] },
    question: 'Who is the single decision-maker with final sign-off authority?',
  },
  {
    id: 'slot:definition_of_done',
    label: 'Definition of done',
    dimension: DIMENSION.DONE,
    priority: PRIORITY.CLARIFY,
    satisfiedBy: { dimensions: [DIMENSION.DONE] },
    question:
      'What does a finished handoff look like (live deployment, source files, or exported assets)?',
  },
] as const;
