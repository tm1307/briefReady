import {
  DETECTOR_ID,
  ITEM_CATEGORY,
  ITEM_STATUS,
  type Dimension,
  type ItemCategory,
  type ItemOrigin,
  type ItemStatus,
  type Priority,
} from '@/lib/analysis/constants';
import { verifyCandidates } from '@/lib/analysis/verify';
import type { BriefEntry, ChecklistItem } from '@/lib/analysis/types';

export interface HydratedSource {
  id: string;
  seq: number;
  kind: 'request' | 'reply';
  text: string;
  createdAt: string;
}

export interface HydratedItem {
  id: string;
  sourceId: string | null;
  category: ItemCategory;
  status: ItemStatus;
  dimension: Dimension;
  label: string;
  quoteStart: number | null;
  quoteEnd: number | null;
  quoteText: string | null;
  slotId: string | null;
  normalised: Record<string, string | number | boolean | null> | null;
  origin: ItemOrigin;
  dismissed: boolean;
  position: number;
  verification: {
    verified: boolean;
    reason: string;
  };
}

export interface HydratedQuestion {
  id: string;
  itemId: string | null;
  dimension: Dimension;
  priority: Priority;
  text: string;
  asked: boolean;
}

export interface HydratedBrief {
  id: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
  versionCount: number;
  sources: HydratedSource[];
  items: HydratedItem[];
  questions: HydratedQuestion[];
  compiled: {
    deliverables: BriefEntry[];
    requirements: BriefEntry[];
    constraints: BriefEntry[];
    responsibilities: BriefEntry[];
    toBeConfirmed: BriefEntry[];
    checklist: ChecklistItem[];
  };
}

export function verifyPersistedItem(
  item: {
    status: ItemStatus;
    category: ItemCategory;
    dimension: Dimension;
    label: string;
    origin: ItemOrigin;
    quoteStart: number | null;
    quoteEnd: number | null;
    quoteText: string | null;
    sourceId: string | null;
  },
  sourceTextById: ReadonlyMap<string, string>,
): { verified: boolean; reason: string } {
  if (item.status === ITEM_STATUS.MISSING) {
    return {
      verified: true,
      reason: 'missing slot (no source quote)',
    };
  }
  const sourceText = item.sourceId ? sourceTextById.get(item.sourceId) : undefined;
  if (
    sourceText === undefined ||
    item.quoteStart === null ||
    item.quoteEnd === null ||
    item.quoteText === null
  ) {
    return {
      verified: false,
      reason: 'missing source reference or span offsets',
    };
  }

  const detectorId =
    item.origin === 'user' ? DETECTOR_ID.USER_SELECTION : (`detector:${item.category}` as string);
  const check = verifyCandidates(sourceText, [
    {
      detectorId: detectorId === 'detector:slot' ? DETECTOR_ID.USER_SELECTION : detectorId,
      category: item.category,
      status: item.status,
      dimension: item.dimension,
      label: item.label,
      quoteStart: item.quoteStart,
      quoteEnd: item.quoteEnd,
      quoteText: item.quoteText,
    },
  ]);

  const firstVerified = check.verified[0];
  if (firstVerified) {
    return { verified: true, reason: firstVerified.verifiedReason };
  }
  const firstRejected = check.rejected[0];
  return {
    verified: false,
    reason: firstRejected?.reason ?? 'span verification failed',
  };
}

export function compileHydratedBrief(items: readonly HydratedItem[]): HydratedBrief['compiled'] {
  const active = items.filter((i) => !i.dismissed);

  const deliverables: BriefEntry[] = [];
  const requirements: BriefEntry[] = [];
  const constraints: BriefEntry[] = [];
  const responsibilities: BriefEntry[] = [];
  const toBeConfirmed: BriefEntry[] = [];

  for (const item of active) {
    if (item.status === ITEM_STATUS.CONFIRMED && item.verification.verified) {
      const entry: BriefEntry = {
        text: item.label,
        quoteText: item.quoteText ?? undefined,
        quoteStart: item.quoteStart ?? undefined,
        quoteEnd: item.quoteEnd ?? undefined,
        status: ITEM_STATUS.CONFIRMED,
        dimension: item.dimension,
      };
      switch (item.category) {
        case ITEM_CATEGORY.DELIVERABLE:
          deliverables.push(entry);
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
    } else if (item.status === ITEM_STATUS.UNCLEAR) {
      toBeConfirmed.push({
        text: `${item.label} — To be confirmed`,
        quoteText: item.quoteText ?? undefined,
        quoteStart: item.quoteStart ?? undefined,
        quoteEnd: item.quoteEnd ?? undefined,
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

  return {
    deliverables,
    requirements,
    constraints,
    responsibilities,
    toBeConfirmed,
    checklist,
  };
}

export function formatBriefMarkdown(brief: HydratedBrief): string {
  const { deliverables, requirements, constraints, responsibilities, toBeConfirmed } =
    brief.compiled;
  const lines: string[] = ['# Project Brief', ''];

  const renderSection = (title: string, entries: readonly BriefEntry[], emptyText: string) => {
    lines.push(`## ${title}`);
    if (entries.length === 0) {
      lines.push(`- ${emptyText}`);
    } else {
      for (const entry of entries) {
        const quote = entry.quoteText ? ` ("${entry.quoteText}")` : '';
        lines.push(`- ${entry.text}${quote}`);
      }
    }
    lines.push('');
  };

  renderSection('Deliverables', deliverables, 'To be confirmed');
  renderSection('Requirements', requirements, 'To be confirmed');
  renderSection('Constraints', constraints, 'To be confirmed');
  renderSection('Responsibilities', responsibilities, 'To be confirmed');
  renderSection('To be confirmed', toBeConfirmed, 'None');

  return lines.join('\n').trimEnd() + '\n';
}

export function formatChecklistText(brief: HydratedBrief): string {
  const lines = ['# Deliverables & Requirements Checklist', ''];
  for (const row of brief.compiled.checklist) {
    const box = row.status === 'confirmed' ? '[x]' : '[ ]';
    const quote = row.quoteText ? ` ("${row.quoteText}")` : '';
    lines.push(`- ${box} ${row.label}${quote}`);
  }
  return lines.join('\n').trimEnd() + '\n';
}

export function formatQuestionsMessage(questions: readonly HydratedQuestion[]): string {
  const open = questions.filter((q) => !q.asked);
  const target = open.length > 0 ? open : questions;
  const lines = [
    'Hi, thanks for sharing the details. Before we lock scope and timeline, could you clarify a few quick points?',
    '',
  ];
  target.forEach((q, idx) => {
    lines.push(`${idx + 1}. ${q.text}`);
  });
  return lines.join('\n');
}
