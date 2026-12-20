'use client';

import { useEffect, useState } from 'react';
import { PRIORITY, type Priority } from '@/lib/analysis/constants';
import { formatQuestionsMessage, type HydratedQuestion } from '@/lib/brief-view';

interface QuestionsTabProps {
  questions: readonly HydratedQuestion[];
  onUpdateQuestion: (
    questionId: string,
    patch: { text?: string; asked?: boolean },
  ) => Promise<void>;
}

const PRIORITY_GROUPS: ReadonlyArray<{ priority: Priority; heading: string }> = [
  { priority: PRIORITY.START, heading: 'P1 — Needed before work starts' },
  { priority: PRIORITY.ESTIMATE, heading: 'P2 — Needed to estimate' },
  { priority: PRIORITY.CLARIFY, heading: 'P3 — Worth asking' },
];

function QuestionRow({
  question,
  onUpdateQuestion,
}: {
  question: HydratedQuestion;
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
    <li className="border border-rule bg-sheet p-3">
      <div className="flex items-start gap-3">
        <input
          id={`q-asked-${question.id}`}
          type="checkbox"
          checked={question.asked}
          onChange={(e) => void onUpdateQuestion(question.id, { asked: e.target.checked })}
          className="mt-1 h-4 w-4 accent-ink"
        />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`q-asked-${question.id}`}
              className="text-[12px] uppercase tracking-wide text-ink-2"
            >
              {question.dimension} {question.asked ? '· asked' : ''}
            </label>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="text-[13px] text-ink-2 underline decoration-rule underline-offset-2 hover:text-ink"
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
              className="w-full rounded-sm border border-ink bg-paper px-2 py-1 text-[15px] text-ink"
            />
          ) : (
            <p className={`text-[15px] ${question.asked ? 'text-ink-2 line-through' : 'text-ink'}`}>
              {question.text}
            </p>
          )}
        </div>
      </div>
    </li>
  );
}

export function QuestionsTab({ questions, onUpdateQuestion }: QuestionsTabProps) {
  const [copiedKey, setCopiedKey] = useState<'message' | 'all' | null>(null);

  async function copy(key: 'message' | 'all', content: string) {
    await navigator.clipboard.writeText(content);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  }

  const allPlain = questions.map((q, idx) => `${idx + 1}. [P${q.priority}] ${q.text}`).join('\n');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void copy('message', formatQuestionsMessage(questions))}
          className="rounded-sm border border-ink bg-ink px-3 py-1.5 text-[14px] font-medium text-sheet transition-colors duration-120 hover:bg-ink-2"
        >
          {copiedKey === 'message' ? 'Copied message' : 'Copy as message'}
        </button>
        <button
          type="button"
          onClick={() => void copy('all', allPlain)}
          className="rounded-sm border border-rule bg-sheet px-3 py-1.5 text-[14px] text-ink transition-colors duration-120 hover:border-ink"
        >
          {copiedKey === 'all' ? 'Copied all' : 'Copy all'}
        </button>
      </div>

      {PRIORITY_GROUPS.map((group) => {
        const groupQuestions = questions.filter((q) => q.priority === group.priority);
        if (groupQuestions.length === 0) return null;

        return (
          <section key={group.priority} className="space-y-2">
            <h3 className="border-b border-rule pb-1 text-[15px] font-semibold text-ink">
              {group.heading}
            </h3>
            <ul className="space-y-2">
              {groupQuestions.map((q) => (
                <QuestionRow key={q.id} question={q} onUpdateQuestion={onUpdateQuestion} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
