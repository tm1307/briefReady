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
  const borderClass = isMissing ? 'border-dashed border-rule' : 'border-rule';
  const activeClass = isActive ? 'border-ink bg-paper' : 'bg-sheet';

  return (
    <li
      ref={(el) => registerRowRef(item.id, el)}
      onMouseEnter={() => {
        if (!isMissing) onHoverItem(item.id);
      }}
      onMouseLeave={() => {
        if (!isMissing) onHoverItem(null);
      }}
      className={`border ${borderClass} ${activeClass} p-3 transition-colors duration-120`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          {number !== undefined ? (
            <span className="font-mono text-[13px] font-medium text-ink-2">#{number}</span>
          ) : null}
          <StatusGlyph status={item.status} />
          <span className="text-[13px] text-ink-2">{item.dimension}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[13px]">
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
              className="rounded-sm border border-rule px-2 py-0.5 text-ink-2 transition-colors duration-120 hover:border-ink hover:text-ink"
            >
              {item.status === ITEM_STATUS.CONFIRMED ? 'Mark unclear' : 'Mark confirmed'}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => void onUpdateItem(item.id, { dismissed: true })}
            className="rounded-sm border border-rule px-2 py-0.5 text-ink-2 transition-colors duration-120 hover:border-missing-ink hover:text-missing-ink"
          >
            Remove
          </button>
        </div>
      </div>

      <div className="mt-2">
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
              className="w-full rounded-sm border border-ink bg-paper px-2 py-1 text-[15px] text-ink"
            />
          </div>
        ) : (
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[15px] font-medium text-ink">{item.label}</span>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="shrink-0 text-[13px] text-ink-2 underline decoration-rule underline-offset-2 hover:text-ink"
            >
              Edit
            </button>
          </div>
        )}
      </div>

      <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2 text-[14px]">
        {item.quoteText !== null && item.quoteStart !== null && item.quoteEnd !== null ? (
          <>
            <span className="font-serif italic text-ink-2">“{item.quoteText}”</span>
            <span className="font-mono text-[13px] text-ink-2">
              {item.quoteStart}–{item.quoteEnd}
            </span>
          </>
        ) : (
          <span className="text-[13px] text-ink-2">
            No quote in request — select text in source to confirm.
          </span>
        )}
      </div>

      <details className="mt-2 text-[13px] text-ink-2">
        <summary className="cursor-pointer select-none hover:text-ink">Details</summary>
        <div className="mt-1.5 space-y-0.5 border-t border-rule pt-1.5">
          <div>
            Verifier:{' '}
            <span className="font-mono">
              {item.verification.verified
                ? item.verification.reason
                : `rejected: ${item.verification.reason}`}
            </span>
          </div>
          <div>
            Category: {item.category} · Origin: {item.origin}
          </div>
        </div>
      </details>
    </li>
  );
}
