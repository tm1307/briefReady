import { ITEM_CATEGORY, ITEM_STATUS, PRIORITY, type Dimension, type Priority } from './constants';
import { GENERIC_SLOTS } from './data/slots';
import { QUESTION_TEMPLATES } from './data/templates';
import type {
  AnalysisItem,
  BriefEntry,
  ChecklistItem,
  CompiledBrief,
  CompiledQuestion,
  MissingItem,
  SlotDefinition,
  VerifiedCandidate,
} from './types';

function toConfirmedEntry(item: VerifiedCandidate): BriefEntry {
  return {
    text: item.label,
    quoteText: item.quoteText,
    quoteStart: item.quoteStart,
    quoteEnd: item.quoteEnd,
    status: ITEM_STATUS.CONFIRMED,
    dimension: item.dimension,
  };
}

function buildQuestionForUnclear(item: VerifiedCandidate): {
  priority: Priority;
  text: string;
} {
  const template = QUESTION_TEMPLATES[item.dimension];
  return {
    priority: template.priority,
    text: template.unclearTemplate(item.quoteText),
  };
}

export function compileBrief(
  verifiedItems: readonly VerifiedCandidate[],
  missingItems: readonly MissingItem[],
  slots: readonly SlotDefinition[] = GENERIC_SLOTS,
): { items: AnalysisItem[]; brief: CompiledBrief } {
  const items: AnalysisItem[] = [];
  let position = 0;

  for (const item of verifiedItems) {
    items.push({ ...item, position, slotId: null });
    position += 1;
  }
  for (const item of missingItems) {
    items.push({
      ...item,
      position,
      quoteStart: null,
      quoteEnd: null,
      quoteText: null,
      normalised: null,
    });
    position += 1;
  }

  const confirmedOnly = items.filter(
    (item): item is VerifiedCandidate & { position: number; slotId?: null } =>
      item.status === ITEM_STATUS.CONFIRMED,
  );

  const deliverables: BriefEntry[] = [];
  const requirements: BriefEntry[] = [];
  const constraints: BriefEntry[] = [];
  const responsibilities: BriefEntry[] = [];

  for (const item of confirmedOnly) {
    const entry = toConfirmedEntry(item);
    switch (item.category) {
      case ITEM_CATEGORY.DELIVERABLE:
        deliverables.push(entry);
        break;
      case ITEM_CATEGORY.FEATURE:
      case ITEM_CATEGORY.QUANTITY:
        requirements.push(entry);
        break;
      case ITEM_CATEGORY.DEADLINE:
      case ITEM_CATEGORY.BUDGET:
        constraints.push(entry);
        break;
      case ITEM_CATEGORY.RESPONSIBILITY:
        responsibilities.push(entry);
        break;
      default:
        requirements.push(entry);
        break;
    }
  }

  const toBeConfirmed: BriefEntry[] = [];
  for (const item of items) {
    if (item.status === ITEM_STATUS.UNCLEAR) {
      toBeConfirmed.push({
        text: `${item.label} — To be confirmed`,
        quoteText: item.quoteText,
        quoteStart: item.quoteStart,
        quoteEnd: item.quoteEnd,
        status: ITEM_STATUS.UNCLEAR,
        dimension: item.dimension,
      });
    } else if (item.status === ITEM_STATUS.MISSING) {
      toBeConfirmed.push({
        text: `${item.label} — To be confirmed`,
        status: ITEM_STATUS.MISSING,
        dimension: item.dimension,
      });
    }
  }

  const checklist: ChecklistItem[] = [
    ...deliverables.map((entry) => ({
      label: entry.text,
      status: 'confirmed' as const,
      quoteText: entry.quoteText,
    })),
    ...requirements.map((entry) => ({
      label: entry.text,
      status: 'confirmed' as const,
      quoteText: entry.quoteText,
    })),
    ...toBeConfirmed.map((entry) => ({
      label: entry.text,
      status: 'to_be_confirmed' as const,
      quoteText: entry.quoteText,
    })),
  ];

  const slotMap = new Map<string, SlotDefinition>(slots.map((s) => [s.id, s]));
  const questionByDimension = new Map<Dimension, CompiledQuestion>();

  for (const item of items) {
    if (item.status === ITEM_STATUS.UNCLEAR) {
      const built = buildQuestionForUnclear(item);
      const existing = questionByDimension.get(item.dimension);
      if (!existing) {
        questionByDimension.set(item.dimension, {
          id: `q:${item.dimension}`,
          dimension: item.dimension,
          priority: built.priority,
          text: built.text,
          sourceItemPosition: item.position,
          asked: false,
        });
      }
    }
  }

  for (const item of items) {
    if (item.status === ITEM_STATUS.MISSING) {
      const slot = slotMap.get(item.slotId);
      const priority = slot?.priority ?? item.priority ?? PRIORITY.CLARIFY;
      const text = slot?.question ?? `Please clarify ${item.label.toLowerCase()}.`;
      const existing = questionByDimension.get(item.dimension);
      if (!existing) {
        questionByDimension.set(item.dimension, {
          id: `q:${item.dimension}`,
          dimension: item.dimension,
          priority,
          text,
          sourceItemPosition: item.position,
          asked: false,
        });
      } else if (priority < existing.priority) {
        questionByDimension.set(item.dimension, {
          ...existing,
          priority,
        });
      }
    }
  }

  const questions = Array.from(questionByDimension.values()).sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return a.dimension.localeCompare(b.dimension);
  });

  return {
    items,
    brief: {
      deliverables,
      requirements,
      constraints,
      responsibilities,
      toBeConfirmed,
      checklist,
      questions,
    },
  };
}
