'use client';

import { useState } from 'react';
import { ITEM_CATEGORY, ITEM_STATUS } from '@/lib/analysis/constants';
import {
  formatBriefMarkdown,
  formatChecklistText,
  type HydratedBrief,
  type HydratedItem,
} from '@/lib/brief-view';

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
      <div className="min-w-0 flex-1">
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
  const [copiedKey, setCopiedKey] = useState<'brief' | 'checklist' | null>(null);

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

  async function copyText(key: 'brief' | 'checklist', content: string) {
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
      <h4 className="text-[12px] font-semibold uppercase tracking-wider text-ink-2">{title}</h4>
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
        <span className="text-[13px] text-ink-2">Click any confirmed line to edit</span>
      </div>

      <article className="border border-rule bg-sheet">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule bg-paper px-5 py-3.5">
          <h3 className="font-serif text-[22px] font-medium text-ink">Project Brief</h3>
          <span className="text-[13px] text-ink-2">
            Verified statements only · v{brief.versionCount}
          </span>
        </div>

        <div className="grid divide-y divide-rule border-b border-rule sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="p-5">{renderSection('Deliverables', deliverables)}</div>
          <div className="p-5">{renderSection('Constraints', constraints)}</div>
        </div>

        <div className="grid divide-y divide-rule border-b border-rule sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="p-5">{renderSection('Requirements', requirements)}</div>
          <div className="p-5">{renderSection('Responsibilities', responsibilities)}</div>
        </div>

        <div className="bg-paper p-5">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <h4 className="text-[12px] font-semibold uppercase tracking-wider text-missing-ink">
              To be confirmed
            </h4>
            <span className="font-mono text-[12px] text-ink-2">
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
        <div className="flex items-center justify-between border-b border-rule bg-paper px-5 py-2.5">
          <h4 className="text-[13px] font-semibold uppercase tracking-wide text-ink">
            Deliverables & requirements checklist
          </h4>
          <span className="font-mono text-[13px] text-ink-2">
            {brief.compiled.checklist.filter((r) => r.status === 'confirmed').length} /{' '}
            {brief.compiled.checklist.length} confirmed
          </span>
        </div>
        <ul className="divide-y divide-rule px-5 text-[14px]">
          {brief.compiled.checklist.map((row, idx) => (
            <li
              key={`${row.label}-${idx}`}
              className="flex items-baseline justify-between gap-3 py-2"
            >
              <div className="flex items-baseline gap-2.5">
                <span
                  className={`font-mono text-[13px] ${
                    row.status === 'confirmed' ? 'font-medium text-confirmed-ink' : 'text-ink-2'
                  }`}
                >
                  {row.status === 'confirmed' ? '[x]' : '[ ]'}
                </span>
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
