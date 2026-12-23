'use client';

import { useEffect, useState } from 'react';
import { ITEM_STATUS, type Dimension, type ItemStatus } from '@/lib/analysis/constants';
import type { Segment } from '@/lib/analysis/types';
import type { HydratedItem } from '@/lib/brief-view';
import { StatusGlyph } from './StatusGlyph';

interface ReviewItemRowProps {
  item: HydratedItem;
  number: number | undefined;
  isActive: boolean;
  sourceId: string | null;
  segments: readonly Segment[];
  registerRowRef: (id: string, el: HTMLLIElement | null) => void;
  onHoverItem: (itemId: string | null) => void;
  onUpdateItem: (
    itemId: string,
    patch: { status?: ItemStatus; label?: string; dismissed?: boolean },
  ) => Promise<void>;
  onPromoteMissing: (
    itemId: string,
    payload: {
      sourceId: string;
      quoteStart: number;
      quoteEnd: number;
      quoteText: string;
      label: string;
    },
  ) => Promise<boolean>;
  onJumpToQuestion: (dimension: Dimension) => void;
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
  sourceId,
  segments,
  registerRowRef,
  onHoverItem,
  onUpdateItem,
  onPromoteMissing,
  onJumpToQuestion,
}: ReviewItemRowProps) {
  const [editing, setEditing] = useState(false);
  const [draftLabel, setDraftLabel] = useState(item.label);
  const [pickingSpan, setPickingSpan] = useState(false);
  const [selectedSegIdx, setSelectedSegIdx] = useState<number | null>(null);
  const [resolving, setResolving] = useState(false);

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

  async function handleResolveFromSegment() {
    if (selectedSegIdx === null || !sourceId || resolving) return;
    const seg = segments[selectedSegIdx];
    if (!seg) return;
    setResolving(true);
    const ok = await onPromoteMissing(item.id, {
      sourceId,
      quoteStart: seg.start,
      quoteEnd: seg.end,
      quoteText: seg.text,
      label: `${item.label}: ${seg.text}`,
    });
    setResolving(false);
    if (ok) {
      setPickingSpan(false);
      setSelectedSegIdx(null);
    }
  }

  const isMissing = item.status === ITEM_STATUS.MISSING;
  const isUnclear = item.status === ITEM_STATUS.UNCLEAR;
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
      className={`${ACCENT_BY_STATUS[item.status]} ${activeBg} px-4 py-3 transition-colors duration-120`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-2">
          {number !== undefined ? (
            <span className="font-mono text-[12px] font-medium text-ink-2">#{number}</span>
          ) : null}
          <StatusGlyph status={item.status} showLabel={false} />

          {editing ? (
            <div className="min-w-[200px] flex-1">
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
                className="w-full rounded-sm border border-ink bg-paper px-2 py-0.5 text-[15px] text-ink"
              />
            </div>
          ) : (
            <span className="text-[15px] font-medium text-ink">{item.label}</span>
          )}

          <span className="text-[13px] text-ink-2">· {item.dimension}</span>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3 text-[13px]">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="text-ink-2 underline-offset-2 transition-colors duration-120 hover:text-ink hover:underline"
          >
            Edit
          </button>
          {isMissing && sourceId && segments.length > 0 ? (
            <button
              type="button"
              onClick={() => setPickingSpan((prev) => !prev)}
              className="font-medium text-confirmed-ink underline-offset-2 hover:underline"
            >
              {pickingSpan ? 'Close picker' : 'Link quote'}
            </button>
          ) : null}
          {isUnclear ? (
            <button
              type="button"
              onClick={() => onJumpToQuestion(item.dimension)}
              className="font-medium text-unclear-ink underline-offset-2 hover:underline"
            >
              View question
            </button>
          ) : null}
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
              className="text-ink-2 underline-offset-2 transition-colors duration-120 hover:text-ink hover:underline"
            >
              {item.status === ITEM_STATUS.CONFIRMED ? 'Mark unclear' : 'Mark confirmed'}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => void onUpdateItem(item.id, { dismissed: true })}
            className="text-ink-2 underline-offset-2 transition-colors duration-120 hover:text-missing-ink hover:underline"
          >
            Remove
          </button>
        </div>
      </div>

      <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 pl-5">
        {item.quoteText !== null && item.quoteStart !== null && item.quoteEnd !== null ? (
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="font-serif text-[15px] italic text-ink-2">“{item.quoteText}”</span>
            <span className="font-mono text-[12px] text-ink-2">
              {item.quoteStart}–{item.quoteEnd}
            </span>
          </div>
        ) : (
          <span className="text-[13px] text-ink-2">
            No quote in request — highlight text or click Link quote to attach evidence.
          </span>
        )}

        <details className="text-[13px] text-ink-2">
          <summary className="cursor-pointer select-none hover:text-ink">Details</summary>
          <div className="mt-1.5 border-t border-rule pt-1 text-[12px]">
            <span className="font-mono">
              {item.verification.verified
                ? item.verification.reason
                : `rejected: ${item.verification.reason}`}
            </span>{' '}
            · {item.category} ({item.origin})
          </div>
        </details>
      </div>

      {pickingSpan ? (
        <div className="mt-3 space-y-2 border border-rule bg-paper p-3">
          <div className="text-[12px] font-semibold uppercase tracking-wide text-ink-2">
            Pick a clause from the request to resolve {item.label}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {segments.map((seg, idx) => (
              <button
                key={`${seg.start}-${seg.end}`}
                type="button"
                onClick={() => setSelectedSegIdx(idx)}
                className={`rounded-sm border px-2 py-1 text-left font-serif text-[13px] transition-colors duration-120 ${
                  selectedSegIdx === idx
                    ? 'border-ink bg-ink text-sheet'
                    : 'border-rule bg-sheet text-ink hover:border-ink'
                }`}
              >
                “{seg.text}”
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={selectedSegIdx === null || resolving}
              onClick={() => void handleResolveFromSegment()}
              className="rounded-sm border border-ink bg-ink px-3 py-1 text-[13px] font-medium text-sheet disabled:opacity-50"
            >
              {resolving ? 'Saving…' : 'Confirm with this quote'}
            </button>
            <button
              type="button"
              onClick={() => {
                setPickingSpan(false);
                setSelectedSegIdx(null);
              }}
              className="rounded-sm border border-rule bg-sheet px-2.5 py-1 text-[13px] text-ink-2"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </li>
  );
}
