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
    <li className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule py-1.5 last:border-b-0">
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
            className="text-left text-[15px] text-ink hover:underline"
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

  const renderConfirmedSection = (title: string, sectionItems: readonly HydratedItem[]) => (
    <section className="space-y-1.5">
      <h3 className="text-[13px] font-semibold uppercase tracking-wide text-ink-2">{title}</h3>
      {sectionItems.length === 0 ? (
        <p className="border border-dashed border-rule bg-paper px-3 py-2 text-[14px] text-ink-2">
          To be confirmed
        </p>
      ) : (
        <ul className="border border-rule bg-sheet px-3 py-1">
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void copyText('brief', formatBriefMarkdown(brief))}
          className="rounded-sm border border-ink bg-ink px-3 py-1.5 text-[14px] font-medium text-sheet transition-colors duration-120 hover:bg-ink-2"
        >
          {copiedKey === 'brief' ? 'Copied brief' : 'Copy brief'}
        </button>
        <button
          type="button"
          onClick={() => void copyText('checklist', formatChecklistText(brief))}
          className="rounded-sm border border-rule bg-sheet px-3 py-1.5 text-[14px] text-ink transition-colors duration-120 hover:border-ink"
        >
          {copiedKey === 'checklist' ? 'Copied checklist' : 'Copy checklist'}
        </button>
        <button
          type="button"
          onClick={downloadMarkdown}
          className="rounded-sm border border-rule bg-sheet px-3 py-1.5 text-[14px] text-ink-2 transition-colors duration-120 hover:border-ink hover:text-ink"
        >
          Download .md
        </button>
      </div>

      {renderConfirmedSection('Deliverables', deliverables)}
      {renderConfirmedSection('Requirements', requirements)}
      {renderConfirmedSection('Constraints', constraints)}
      {renderConfirmedSection('Responsibilities', responsibilities)}

      <section className="space-y-1.5">
        <h3 className="text-[13px] font-semibold uppercase tracking-wide text-ink-2">
          To be confirmed
        </h3>
        {brief.compiled.toBeConfirmed.length === 0 ? (
          <p className="text-[14px] text-ink-2">No unresolved items.</p>
        ) : (
          <ul className="border border-dashed border-rule bg-sheet px-3 py-1">
            {brief.compiled.toBeConfirmed.map((entry, index) => (
              <li
                key={`${entry.dimension}-${index}`}
                className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule py-1.5 text-[14px] last:border-b-0"
              >
                <span className="text-ink">{entry.text}</span>
                {entry.quoteText ? (
                  <span className="font-serif italic text-ink-2">“{entry.quoteText}”</span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-1.5">
        <h3 className="text-[13px] font-semibold uppercase tracking-wide text-ink-2">
          Deliverables & requirements checklist
        </h3>
        <ul className="border border-rule bg-sheet px-3 py-2 text-[14px]">
          {brief.compiled.checklist.map((row, idx) => (
            <li key={`${row.label}-${idx}`} className="flex items-baseline gap-2 py-1">
              <span className="font-mono text-[13px] text-ink-2">
                {row.status === 'confirmed' ? '[x]' : '[ ]'}
              </span>
              <span className={row.status === 'confirmed' ? 'text-ink' : 'text-ink-2'}>
                {row.label}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
