import { DIMENSION, PRIORITY, type Dimension, type Priority } from '../constants';

export interface QuestionTemplate {
  dimension: Dimension;
  priority: Priority;
  unclearTemplate: (quote: string) => string;
}

export const QUESTION_TEMPLATES: Readonly<Record<Dimension, QuestionTemplate>> = {
  [DIMENSION.DELIVERABLE]: {
    dimension: DIMENSION.DELIVERABLE,
    priority: PRIORITY.START,
    unclearTemplate: (quote) =>
      `You mentioned "${quote}" — which exact deliverable should we build first?`,
  },
  [DIMENSION.SCOPE]: {
    dimension: DIMENSION.SCOPE,
    priority: PRIORITY.ESTIMATE,
    unclearTemplate: (quote) =>
      `You wrote "${quote}" — can you list the exact items, pages, or screens included in scope?`,
  },
  [DIMENSION.FEATURES]: {
    dimension: DIMENSION.FEATURES,
    priority: PRIORITY.START,
    unclearTemplate: (quote) =>
      `Regarding "${quote}", which specific features are required for launch versus optional later?`,
  },
  [DIMENSION.CONTENT]: {
    dimension: DIMENSION.CONTENT,
    priority: PRIORITY.START,
    unclearTemplate: (quote) =>
      `About "${quote}" — who will supply the final copy and media, and when will it be ready?`,
  },
  [DIMENSION.TIMELINE]: {
    dimension: DIMENSION.TIMELINE,
    priority: PRIORITY.START,
    unclearTemplate: (quote) =>
      `You asked for "${quote}" — what exact calendar date do you need this live or delivered?`,
  },
  [DIMENSION.BUDGET]: {
    dimension: DIMENSION.BUDGET,
    priority: PRIORITY.ESTIMATE,
    unclearTemplate: (quote) =>
      `You noted "${quote}" — what specific budget range are you working within?`,
  },
  [DIMENSION.AUDIENCE]: {
    dimension: DIMENSION.AUDIENCE,
    priority: PRIORITY.ESTIMATE,
    unclearTemplate: (quote) =>
      `Clarifying "${quote}" — who is the target audience and what primary action should they take?`,
  },
  [DIMENSION.STYLE]: {
    dimension: DIMENSION.STYLE,
    priority: PRIORITY.ESTIMATE,
    unclearTemplate: (quote) =>
      `You wrote "${quote}" — which specific visual qualities, layout aspects, or brand guidelines should we follow?`,
  },
  [DIMENSION.REVISIONS]: {
    dimension: DIMENSION.REVISIONS,
    priority: PRIORITY.CLARIFY,
    unclearTemplate: (quote) =>
      `Regarding "${quote}" — can we agree on a specific cap (for example, 2 rounds of revisions)?`,
  },
  [DIMENSION.APPROVAL]: {
    dimension: DIMENSION.APPROVAL,
    priority: PRIORITY.CLARIFY,
    unclearTemplate: (quote) => `Regarding "${quote}" — who will review and give final sign-off?`,
  },
  [DIMENSION.DONE]: {
    dimension: DIMENSION.DONE,
    priority: PRIORITY.CLARIFY,
    unclearTemplate: (quote) =>
      `Regarding "${quote}" — what exact files, deployment, or handoff criteria count as done?`,
  },
  [DIMENSION.QUALITY]: {
    dimension: DIMENSION.QUALITY,
    priority: PRIORITY.CLARIFY,
    unclearTemplate: (quote) =>
      `You mentioned "${quote}" — how should we measure or test that quality expectation?`,
  },
  [DIMENSION.PLATFORM]: {
    dimension: DIMENSION.PLATFORM,
    priority: PRIORITY.ESTIMATE,
    unclearTemplate: (quote) =>
      `Regarding "${quote}" — which hosting, platform, or devices must be supported?`,
  },
  [DIMENSION.OTHER]: {
    dimension: DIMENSION.OTHER,
    priority: PRIORITY.CLARIFY,
    unclearTemplate: (quote) =>
      `Could you clarify what you mean by "${quote}" so we can confirm the requirement?`,
  },
};
