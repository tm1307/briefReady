import type { BriefEntry } from '@/lib/analysis/types';
import type { HydratedBrief, HydratedQuestion } from './brief-view';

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

export function formatClientBridgeReply(brief: HydratedBrief): string {
  const { deliverables, requirements, constraints, responsibilities } = brief.compiled;
  const confirmed = [...deliverables, ...requirements, ...constraints, ...responsibilities];
  const openQuestions = brief.questions.filter((q) => !q.asked);
  const questionsToSend = openQuestions.length > 0 ? openQuestions : brief.questions;

  const lines: string[] = [
    'Hi! Thanks for sharing the project details. To make sure we quote accurately and avoid surprises, here is what I have confirmed from your message:',
    '',
  ];

  if (confirmed.length === 0) {
    lines.push('- Scope and deliverables are currently open (nothing locked yet).');
  } else {
    for (const item of confirmed) {
      const quote = item.quoteText ? ` ("${item.quoteText}")` : '';
      lines.push(`- ${item.text}${quote}`);
    }
  }

  if (questionsToSend.length > 0) {
    lines.push('');
    lines.push('Before I share a fixed estimate and timeline, could you confirm:');
    questionsToSend.forEach((q, idx) => {
      lines.push(`${idx + 1}. ${q.text}`);
    });
  }

  lines.push('');
  lines.push('Anything not listed as confirmed above stays "To be confirmed" until you sign off.');

  return lines.join('\n');
}
