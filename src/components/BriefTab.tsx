'use client';

import { useState } from 'react';
import { ITEM_CATEGORY, ITEM_STATUS, PRIORITY } from '@/lib/analysis/constants';
import {
  formatBriefMarkdown,
  formatChecklistText,
  formatClientBridgeReply,
  type HydratedBrief,
  type HydratedItem,
} from '@/lib/brief-view';
import { StatusGlyph } from './StatusGlyph';

interface BriefTabProps {
  brief: HydratedBrief;
  onUpdateItem: (itemId: string, patch: { label: string }) => Promise<void>;
}

function EditableConfirmedRow({
  item,
  onSave,
}: {
  item: HydratedItem;
  onSave: (itemId: string, label: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(item.label);

  function commit() {
    const trimmed = value.trim();
    setEditing(false);
    if (trimmed && trimmed !== item.label) {
      void onSave(item.id, trimmed);
    } else {
      setValue(item.label);
    }
  }

  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2">
      <div className="flex min-w-0 flex-1 items-baseline gap-2.5">
        <StatusGlyph status={ITEM_STATUS.CONFIRMED} showLabel={false} />
        {editing ? (
          <input
            type="text"
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit();
              if (e.key === 'Escape') {
                setValue(item.label);
                setEditing(false);
              }
            }}
            aria-label={`Edit ${item.label}`}
            className="w-full rounded-sm border border-ink bg-paper px-2 py-0.5 text-[15px] text-ink"
          />
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            title="Click to edit"
            className="text-left text-[15px] font-medium text-ink underline-offset-4 hover:underline"
          >
            {item.label}
          </button>
        )}
      </div>
      {item.quoteText ? (
        <span className="font-serif text-[14px] italic text-ink-2">“{item.quoteText}”</span>
      ) : null}
    </li>
  );
}

export function BriefTab({ brief, onUpdateItem }: BriefTabProps) {
  const [copiedKey, setCopiedKey] = useState<'brief' | 'checklist' | 'reply' | null>(null);
  const [showReplyPreview, setShowReplyPreview] = useState(false);

  const active = brief.items.filter((i) => !i.dismissed);
  const confirmed = active.filter(
    (i) => i.status === ITEM_STATUS.CONFIRMED && i.verification.verified,
  );

  const deliverables = confirmed.filter((i) => i.category === ITEM_CATEGORY.DELIVERABLE);
  const constraints = confirmed.filter(
    (i) => i.category === ITEM_CATEGORY.DEADLINE || i.category === ITEM_CATEGORY.BUDGET,
  );
  const responsibilities = confirmed.filter((i) => i.category === ITEM_CATEGORY.RESPONSIBILITY);
  const requirements = confirmed.filter(
    (i) =>
      i.category !== ITEM_CATEGORY.DELIVERABLE &&
      i.category !== ITEM_CATEGORY.DEADLINE &&
      i.category !== ITEM_CATEGORY.BUDGET &&
      i.category !== ITEM_CATEGORY.RESPONSIBILITY,
  );

  const p1Open = brief.questions.filter((q) => q.priority === PRIORITY.START && !q.asked);

  async function copyText(key: 'brief' | 'checklist' | 'reply', content: string) {
    await navigator.clipboard.writeText(content);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  }

  function downloadMarkdown() {
    const md = formatBriefMarkdown(brief);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `brief-${brief.slug.slice(0, 8)}.md`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const renderSection = (title: string, sectionItems: readonly HydratedItem[]) => (
    <section className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <h4 className="text-[12px] font-semibold uppercase tracking-wider text-ink-2">{title}</h4>
        <span className="text-[12px] tabular-nums text-ink-2">{sectionItems.length}</span>
      </div>
      {sectionItems.length === 0 ? (
        <p className="border border-dashed border-rule bg-paper px-3 py-2 text-[14px] text-ink-2">
          To be confirmed
        </p>
      ) : (
        <ul className="divide-y divide-rule border-t border-rule">
          {sectionItems.map((item) => (
            <EditableConfirmedRow
              key={item.id}
              item={item}
              onSave={(id, label) => onUpdateItem(id, { label })}
            />
          ))}
        </ul>
      )}
    </section>
  );

  const confirmedChecklistCount = brief.compiled.checklist.filter(
    (r) => r.status === 'confirmed',
  ).length;
  const bridgeReply = formatClientBridgeReply(brief);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void copyText('brief', formatBriefMarkdown(brief))}
            className="rounded-sm border border-ink bg-ink px-3.5 py-1.5 text-[14px] font-medium text-sheet transition-colors duration-120 hover:bg-ink-2"
          >
            {copiedKey === 'brief' ? 'Copied brief' : 'Copy brief'}
          </button>
          <button
            type="button"
            onClick={() => void copyText('reply', bridgeReply)}
            className="rounded-sm border border-rule bg-sheet px-3.5 py-1.5 text-[14px] font-medium text-ink transition-colors duration-120 hover:border-ink"
          >
            {copiedKey === 'reply' ? 'Copied client reply' : 'Copy client reply'}
          </button>
          <button
            type="button"
            onClick={() => void copyText('checklist', formatChecklistText(brief))}
            className="rounded-sm border border-rule bg-sheet px-3.5 py-1.5 text-[14px] text-ink transition-colors duration-120 hover:border-ink"
          >
            {copiedKey === 'checklist' ? 'Copied checklist' : 'Copy checklist'}
          </button>
          <button
            type="button"
            onClick={downloadMarkdown}
            className="rounded-sm border border-rule bg-sheet px-3.5 py-1.5 text-[14px] text-ink-2 transition-colors duration-120 hover:border-ink hover:text-ink"
          >
            Download .md
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowReplyPreview((prev) => !prev)}
          className="text-[13px] text-ink-2 underline decoration-rule underline-offset-2 hover:text-ink"
        >
          {showReplyPreview ? 'Hide reply preview' : 'Preview client reply'}
        </button>
      </div>

      {showReplyPreview ? (
        <section className="border border-rule bg-sheet">
          <div className="flex items-center justify-between border-b border-rule px-4 py-2.5">
            <h4 className="text-[13px] font-semibold uppercase tracking-wide text-ink-2">
              Ready-to-send client reply
            </h4>
            <button
              type="button"
              onClick={() => void copyText('reply', bridgeReply)}
              className="text-[13px] font-medium text-confirmed-ink hover:underline"
            >
              {copiedKey === 'reply' ? 'Copied' : 'Copy message'}
            </button>
          </div>
          <pre className="whitespace-pre-wrap p-4 font-sans text-[14px] leading-relaxed text-ink">
            {bridgeReply}
          </pre>
        </section>
      ) : null}

      {p1Open.length > 0 ? (
        <div className="border border-rule border-l-2 border-l-missing-ink bg-sheet px-4 py-3 text-[14px]">
          <span className="font-semibold text-missing-ink">
            {p1Open.length} P1 blocker{p1Open.length === 1 ? '' : 's'} before work starts:
          </span>{' '}
          <span className="text-ink-2">{p1Open.map((q) => q.dimension).join(', ')}</span>
        </div>
      ) : null}

      <article className="border border-rule bg-sheet">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule px-5 py-3.5">
          <h3 className="font-serif text-[22px] font-medium text-ink">Project Brief</h3>
          <span className="text-[13px] tabular-nums text-ink-2">
            Verified statements only · v{brief.versionCount}
          </span>
        </div>

        <div className="space-y-5 p-5">
          {renderSection('Deliverables', deliverables)}
          {renderSection('Requirements', requirements)}
          {renderSection('Constraints', constraints)}
          {renderSection('Responsibilities', responsibilities)}
        </div>

        <div className="border-t border-rule bg-paper p-5">
          <div className="mb-2.5 flex items-baseline justify-between gap-2">
            <h4 className="text-[12px] font-semibold uppercase tracking-wider text-missing-ink">
              To be confirmed
            </h4>
            <span className="text-[12px] tabular-nums text-ink-2">
              {brief.compiled.toBeConfirmed.length} open
            </span>
          </div>
          {brief.compiled.toBeConfirmed.length === 0 ? (
            <p className="text-[14px] text-ink-2">No unresolved items.</p>
          ) : (
            <ul className="divide-y divide-rule border border-dashed border-rule bg-sheet px-4">
              {brief.compiled.toBeConfirmed.map((entry, index) => {
                const cleanTitle = entry.text.replace(/\s*—\s*To be confirmed$/, '');
                const badgeClass =
                  entry.status === ITEM_STATUS.UNCLEAR
                    ? 'bg-unclear-tint text-unclear-ink'
                    : 'bg-missing-tint text-missing-ink';

                return (
                  <li
                    key={`${entry.dimension}-${index}`}
                    className="flex flex-wrap items-center justify-between gap-2 py-2 text-[14px]"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-sm px-1.5 py-0.5 text-[12px] font-medium ${badgeClass}`}
                      >
                        To be confirmed
                      </span>
                      <span className="text-ink">{cleanTitle}</span>
                    </div>
                    {entry.quoteText ? (
                      <span className="font-serif italic text-ink-2">“{entry.quoteText}”</span>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </article>

      <section className="border border-rule bg-sheet">
        <div className="flex items-center justify-between border-b border-rule px-5 py-2.5">
          <h4 className="text-[13px] font-semibold uppercase tracking-wide text-ink">
            Deliverables & requirements checklist
          </h4>
          <span className="text-[13px] tabular-nums text-ink-2">
            {confirmedChecklistCount} / {brief.compiled.checklist.length} confirmed
          </span>
        </div>
        <ul className="divide-y divide-rule px-5 text-[14px]">
          {brief.compiled.checklist.map((row, idx) => (
            <li
              key={`${row.label}-${idx}`}
              className="flex items-baseline justify-between gap-3 py-2"
            >
              <div className="flex items-center gap-2.5">
                <StatusGlyph
                  status={row.status === 'confirmed' ? ITEM_STATUS.CONFIRMED : ITEM_STATUS.MISSING}
                  showLabel={false}
                />
                <span
                  className={row.status === 'confirmed' ? 'font-medium text-ink' : 'text-ink-2'}
                >
                  {row.label}
                </span>
              </div>
              {row.quoteText ? (
                <span className="font-serif italic text-ink-2">“{row.quoteText}”</span>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
