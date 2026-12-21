'use client';

import { useEffect, useState } from 'react';
import { ITEM_STATUS, type ItemStatus } from '@/lib/analysis/constants';
import type { HydratedItem } from '@/lib/brief-view';
import { StatusGlyph } from './StatusGlyph';

interface ReviewItemRowProps {
  item: HydratedItem;
  number: number | undefined;
  isActive: boolean;
  registerRowRef: (id: string, el: HTMLLIElement | null) => void;
  onHoverItem: (itemId: string | null) => void;
  onUpdateItem: (
    itemId: string,
    patch: { status?: ItemStatus; label?: string; dismissed?: boolean },
  ) => Promise<void>;
}

const ACCENT_BY_STATUS: Readonly<Record<ItemStatus, string>> = {
  [ITEM_STATUS.CONFIRMED]: 'border-l-2 border-confirmed-ink',
  [ITEM_STATUS.UNCLEAR]: 'border-l-2 border-unclear-ink',
  [ITEM_STATUS.MISSING]: 'border-l-2 border-dashed border-missing-ink',
};

export function ReviewItemRow({
  item,
  number,
  isActive,
  registerRowRef,
  onHoverItem,
  onUpdateItem,
}: ReviewItemRowProps) {
  const [editing, setEditing] = useState(false);
  const [draftLabel, setDraftLabel] = useState(item.label);

  useEffect(() => {
    setDraftLabel(item.label);
  }, [item.label]);

  function commitLabel() {
    const trimmed = draftLabel.trim();
    setEditing(false);
    if (trimmed && trimmed !== item.label) {
      void onUpdateItem(item.id, { label: trimmed });
    } else {
      setDraftLabel(item.label);
    }
  }

  const isMissing = item.status === ITEM_STATUS.MISSING;
  const activeBg = isActive ? 'bg-paper' : 'bg-sheet';

  return (
    <li
      ref={(el) => registerRowRef(item.id, el)}
      onMouseEnter={() => {
        if (!isMissing) onHoverItem(item.id);
      }}
      onMouseLeave={() => {
        if (!isMissing) onHoverItem(null);
      }}
      className={`${ACCENT_BY_STATUS[item.status]} ${activeBg} px-4 py-3.5 transition-colors duration-120`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {number !== undefined ? (
              <span className="rounded-sm border border-rule bg-paper px-1.5 py-0.5 font-mono text-[12px] font-medium text-ink">
                #{number}
              </span>
            ) : null}
            <StatusGlyph status={item.status} />
            <span className="rounded-sm border border-rule bg-paper px-1.5 py-0.5 text-[12px] text-ink-2">
              {item.dimension}
            </span>
          </div>

          {editing ? (
            <div className="flex items-center gap-2">
              <label htmlFor={`edit-label-${item.id}`} className="sr-only">
                Item label
              </label>
              <input
                id={`edit-label-${item.id}`}
                type="text"
                autoFocus
                value={draftLabel}
                onChange={(e) => setDraftLabel(e.target.value)}
                onBlur={commitLabel}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitLabel();
                  if (e.key === 'Escape') {
                    setDraftLabel(item.label);
                    setEditing(false);
                  }
                }}
                className="w-full rounded-sm border border-ink bg-paper px-2.5 py-1 text-[15px] text-ink"
              />
            </div>
          ) : (
            <div className="text-[15px] font-medium leading-snug text-ink">{item.label}</div>
          )}

          {item.quoteText !== null && item.quoteStart !== null && item.quoteEnd !== null ? (
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-l-2 border-rule pl-2.5">
              <span className="font-serif text-[15px] italic text-ink-2">“{item.quoteText}”</span>
              <span className="font-mono text-[12px] text-ink-2">
                {item.quoteStart}–{item.quoteEnd}
              </span>
            </div>
          ) : (
            <p className="text-[13px] text-ink-2">
              No quote in request — highlight text on the left to confirm.
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5 text-[13px]">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="rounded-sm border border-rule bg-paper px-2 py-1 text-ink-2 transition-colors duration-120 hover:border-ink hover:text-ink"
          >
            Edit
          </button>
          {!isMissing ? (
            <button
              type="button"
              onClick={() =>
                void onUpdateItem(item.id, {
                  status:
                    item.status === ITEM_STATUS.CONFIRMED
                      ? ITEM_STATUS.UNCLEAR
                      : ITEM_STATUS.CONFIRMED,
                })
              }
              className="rounded-sm border border-rule bg-paper px-2 py-1 text-ink-2 transition-colors duration-120 hover:border-ink hover:text-ink"
            >
              {item.status === ITEM_STATUS.CONFIRMED ? 'Mark unclear' : 'Mark confirmed'}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => void onUpdateItem(item.id, { dismissed: true })}
            className="rounded-sm border border-rule bg-paper px-2 py-1 text-ink-2 transition-colors duration-120 hover:border-missing-ink hover:text-missing-ink"
          >
            Remove
          </button>
        </div>
      </div>

      <details className="mt-2.5 text-[13px] text-ink-2">
        <summary className="cursor-pointer select-none hover:text-ink">Verifier details</summary>
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-rule pt-1.5">
          <span className="font-mono text-[12px]">
            {item.verification.verified
              ? item.verification.reason
              : `rejected: ${item.verification.reason}`}
          </span>
          <span className="text-[12px]">
            {item.category} · {item.origin}
          </span>
        </div>
      </details>
    </li>
  );
}
