'use client';

import { useEffect, useState } from 'react';
import { PRIORITY, type Priority } from '@/lib/analysis/constants';
import { formatQuestionsMessage, type HydratedQuestion } from '@/lib/brief-view';

interface QuestionsTabProps {
  questions: readonly HydratedQuestion[];
  focusedDimension?: string | null;
  onUpdateQuestion: (
    questionId: string,
    patch: { text?: string; asked?: boolean },
  ) => Promise<void>;
}

const PRIORITY_GROUPS: ReadonlyArray<{
  priority: Priority;
  badge: string;
  heading: string;
  accentClass: string;
}> = [
  {
    priority: PRIORITY.START,
    badge: 'P1',
    heading: 'Needed before work starts',
    accentClass: 'border-l-2 border-missing-ink',
  },
  {
    priority: PRIORITY.ESTIMATE,
    badge: 'P2',
    heading: 'Needed to estimate',
    accentClass: 'border-l-2 border-unclear-ink',
  },
  {
    priority: PRIORITY.CLARIFY,
    badge: 'P3',
    heading: 'Worth asking',
    accentClass: 'border-l-2 border-rule',
  },
];

function QuestionRow({
  question,
  accentClass,
  highlighted,
  onUpdateQuestion,
}: {
  question: HydratedQuestion;
  accentClass: string;
  highlighted: boolean;
  onUpdateQuestion: QuestionsTabProps['onUpdateQuestion'];
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(question.text);

  useEffect(() => {
    setDraft(question.text);
  }, [question.text]);

  function commit() {
    const trimmed = draft.trim();
    setEditing(false);
    if (trimmed && trimmed !== question.text) {
      void onUpdateQuestion(question.id, { text: trimmed });
    } else {
      setDraft(question.text);
    }
  }

  return (
    <li className={`${accentClass} ${highlighted ? 'bg-unclear-tint' : 'bg-sheet'} px-4 py-3.5`}>
      <div className="flex items-start gap-3">
        <input
          id={`q-asked-${question.id}`}
          type="checkbox"
          checked={question.asked}
          onChange={(e) => void onUpdateQuestion(question.id, { asked: e.target.checked })}
          className="mt-1 h-4 w-4 accent-ink"
        />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`q-asked-${question.id}`}
              className="flex items-center gap-2 text-[12px] text-ink-2"
            >
              <span className="rounded-sm border border-rule bg-paper px-1.5 py-0.5 uppercase tracking-wide">
                {question.dimension}
              </span>
              {question.asked ? (
                <span className="font-medium text-confirmed-ink">Asked</span>
              ) : null}
            </label>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="rounded-sm border border-rule bg-paper px-2 py-0.5 text-[13px] text-ink-2 transition-colors duration-120 hover:border-ink hover:text-ink"
            >
              Edit
            </button>
          </div>

          {editing ? (
            <textarea
              autoFocus
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commit}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  commit();
                }
                if (e.key === 'Escape') {
                  setDraft(question.text);
                  setEditing(false);
                }
              }}
              aria-label="Edit client question"
              className="w-full rounded-sm border border-ink bg-paper px-2.5 py-1.5 text-[15px] text-ink"
            />
          ) : (
            <p
              className={`text-[15px] leading-relaxed ${
                question.asked ? 'text-ink-2 line-through' : 'text-ink'
              }`}
            >
              {question.text}
            </p>
          )}
        </div>
      </div>
    </li>
  );
}

export function QuestionsTab({ questions, focusedDimension, onUpdateQuestion }: QuestionsTabProps) {
  const [copiedKey, setCopiedKey] = useState<'message' | 'all' | null>(null);

  async function copy(key: 'message' | 'all', content: string) {
    await navigator.clipboard.writeText(content);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  }

  const allPlain = questions.map((q, idx) => `${idx + 1}. [P${q.priority}] ${q.text}`).join('\n');
  const openCount = questions.filter((q) => !q.asked).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void copy('message', formatQuestionsMessage(questions))}
            className="rounded-sm border border-ink bg-ink px-3.5 py-1.5 text-[14px] font-medium text-sheet transition-colors duration-120 hover:bg-ink-2"
          >
            {copiedKey === 'message' ? 'Copied message' : 'Copy as message'}
          </button>
          <button
            type="button"
            onClick={() => void copy('all', allPlain)}
            className="rounded-sm border border-rule bg-sheet px-3.5 py-1.5 text-[14px] text-ink transition-colors duration-120 hover:border-ink"
          >
            {copiedKey === 'all' ? 'Copied all' : 'Copy all'}
          </button>
        </div>
        <span className="text-[13px] text-ink-2">{openCount} unanswered · deduplicated</span>
      </div>

      {PRIORITY_GROUPS.map((group) => {
        const groupQuestions = questions.filter((q) => q.priority === group.priority);
        if (groupQuestions.length === 0) return null;

        return (
          <section key={group.priority} className="border border-rule bg-sheet">
            <div className="flex items-center justify-between border-b border-rule px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="rounded-sm border border-rule bg-paper px-1.5 py-0.5 text-[12px] font-semibold tabular-nums text-ink">
                  {group.badge}
                </span>
                <h3 className="text-[13px] font-semibold uppercase tracking-wide text-ink">
                  {group.heading}
                </h3>
              </div>
              <span className="text-[13px] tabular-nums text-ink-2">{groupQuestions.length}</span>
            </div>
            <ul className="divide-y divide-rule">
              {groupQuestions.map((q) => (
                <QuestionRow
                  key={q.id}
                  question={q}
                  accentClass={group.accentClass}
                  highlighted={focusedDimension === q.dimension}
                  onUpdateQuestion={onUpdateQuestion}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
