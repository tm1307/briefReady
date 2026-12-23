import { DIMENSION, ITEM_STATUS } from '@/lib/analysis/constants';
import { DELIVERABLE_PATTERNS } from '@/lib/analysis/data/deliverables';
import { FEATURE_PATTERNS } from '@/lib/analysis/data/features';
import { buildPhraseRegex, isNegatedAt } from '@/lib/analysis/detectors/shared';
import type { HydratedItem } from './brief-view';

export interface ScopeRisk {
  id: string;
  severity: 'high' | 'medium';
  title: string;
  advice: string;
}

function extractNegatedClauseQuote(
  sourceText: string,
  matchStart: number,
  matchEnd: number,
): string {
  const windowStart = Math.max(0, matchStart - 48);
  const rawPrefix = sourceText.slice(windowStart, matchStart);
  const clausePrefix = rawPrefix.split(/[.!?;,\r\n]/).pop() ?? rawPrefix;
  const negMatch =
    /\b(?:no|not|without|skip|remove|exclude|never|don't\s+need|do\s+not\s+need|don't\s+want|do\s+not\s+want|no\s+need\s+for)\b[\s\S]*$/i.exec(
      clausePrefix,
    );
  const start = negMatch ? matchStart - (clausePrefix.length - negMatch.index) : matchStart;
  return sourceText.slice(start, matchEnd).trim();
}

export function extractExplicitExclusions(sourceText: string): string[] {
  const exclusions: string[] = [];
  const seen = new Set<string>();
  const sortedFeatures = [...FEATURE_PATTERNS].sort((a, b) => b.phrase.length - a.phrase.length);
  const sortedDeliverables = [...DELIVERABLE_PATTERNS].sort(
    (a, b) => b.phrase.length - a.phrase.length,
  );

  for (const pattern of [...sortedFeatures, ...sortedDeliverables]) {
    const regex = buildPhraseRegex(pattern.phrase);
    let match = regex.exec(sourceText);
    while (match !== null) {
      if (isNegatedAt(sourceText, match.index) && !seen.has(pattern.canonical)) {
        seen.add(pattern.canonical);
        const quote = extractNegatedClauseQuote(
          sourceText,
          match.index,
          match.index + match[0].length,
        );
        exclusions.push(`${pattern.label} excluded ("${quote}")`);
      }
      match = regex.exec(sourceText);
    }
  }
  return exclusions;
}

export function evaluateScopeRisks(items: readonly HydratedItem[]): ScopeRisk[] {
  const active = items.filter((i) => !i.dismissed);
  const risks: ScopeRisk[] = [];

  const hasUncappedRevisions = active.some(
    (i) =>
      i.status === ITEM_STATUS.UNCLEAR &&
      i.dimension === DIMENSION.REVISIONS &&
      /unlimited/i.test(i.quoteText ?? ''),
  );
  if (hasUncappedRevisions) {
    risks.push({
      id: 'risk:unlimited-revisions',
      severity: 'high',
      title: 'Uncapped revisions requested',
      advice: 'Set a fixed round cap (for example, 2 revision rounds) before quoting.',
    });
  }

  const missingBudget = active.some(
    (i) => i.status === ITEM_STATUS.MISSING && i.dimension === DIMENSION.BUDGET,
  );
  const vagueBudget = active.some(
    (i) => i.status === ITEM_STATUS.UNCLEAR && i.dimension === DIMENSION.BUDGET,
  );
  if (missingBudget && vagueBudget) {
    risks.push({
      id: 'risk:vague-budget',
      severity: 'high',
      title: 'Ambiguous budget with no range',
      advice: 'Confirm a concrete budget band before investing time in detailed scoping.',
    });
  }

  const missingDeadline = active.some(
    (i) => i.status === ITEM_STATUS.MISSING && i.dimension === DIMENSION.TIMELINE,
  );
  const vagueUrgency = active.some(
    (i) => i.status === ITEM_STATUS.UNCLEAR && i.dimension === DIMENSION.TIMELINE,
  );
  if (missingDeadline && vagueUrgency) {
    risks.push({
      id: 'risk:urgency-no-date',
      severity: 'medium',
      title: 'Urgency stated without a calendar date',
      advice: 'Ask for a concrete launch date and milestone dependencies.',
    });
  }

  const missingContent = active.some(
    (i) => i.status === ITEM_STATUS.MISSING && i.dimension === DIMENSION.CONTENT,
  );
  const missingApproval = active.some(
    (i) => i.status === ITEM_STATUS.MISSING && i.dimension === DIMENSION.APPROVAL,
  );
  if (missingContent && missingApproval) {
    risks.push({
      id: 'risk:ownership-gap',
      severity: 'medium',
      title: 'Missing content owner and final approver',
      advice: 'Confirm who supplies copy/assets and who holds final sign-off.',
    });
  }

  return risks;
}
