'use client';

import { useEffect, useRef, useState } from 'react';
import { ITEM_STATUS } from '@/lib/analysis/constants';
import type { HydratedItem, HydratedSource } from '@/lib/brief-view';
import { buildSourceSlices, resolveNodeSourceOffset } from './source-slices';

interface SourcePaneProps {
  source: HydratedSource;
  items: readonly HydratedItem[];
  missingItems: readonly HydratedItem[];
  itemNumberMap: ReadonlyMap<string, number>;
  activeItemId: string | null;
  onHoverItem: (itemId: string | null) => void;
  onSelectItem: (itemId: string) => void;
  onAddSelection: (payload: {
    sourceId: string;
    quoteStart: number;
    quoteEnd: number;
    quoteText: string;
    label: string;
  }) => Promise<boolean>;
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
}

export function SourcePane({
  source,
  items,
  missingItems,
  itemNumberMap,
  activeItemId,
  onHoverItem,
  onSelectItem,
  onAddSelection,
  onPromoteMissing,
}: SourcePaneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const markRefs = useRef<Map<string, HTMLElement>>(new Map());
  const [selection, setSelection] = useState<{
    start: number;
    end: number;
    quoteText: string;
  } | null>(null);
  const [targetId, setTargetId] = useState<string>('new');
  const [customLabel, setCustomLabel] = useState('');
  const [adding, setAdding] = useState(false);

  const slices = buildSourceSlices(source.text, items);

  useEffect(() => {
    if (!activeItemId) return;
    const el = markRefs.current.get(activeItemId);
    if (!el) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'center' });
  }, [activeItemId]);

  function handleSelectionCapture() {
    const container = containerRef.current;
    const sel = window.getSelection();
    if (!container || !sel || sel.isCollapsed || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0);
    if (!container.contains(range.startContainer) || !container.contains(range.endContainer)) {
      return;
    }

    const rawStart = resolveNodeSourceOffset(range.startContainer, range.startOffset, container);
    const rawEnd = resolveNodeSourceOffset(range.endContainer, range.endOffset, container);
    if (rawStart === null || rawEnd === null) return;

    let start = Math.min(rawStart, rawEnd);
    let end = Math.max(rawStart, rawEnd);
    while (start < end && /\s/.test(source.text[start] ?? '')) start += 1;
    while (end > start && /\s/.test(source.text[end - 1] ?? '')) end -= 1;

    if (start >= end) return;
    const quoteText = source.text.slice(start, end);
    if (!quoteText.trim()) return;

    setSelection({ start, end, quoteText });
    setTargetId('new');
    setCustomLabel(quoteText);
  }

  function handleTargetChange(nextTarget: string) {
    setTargetId(nextTarget);
    if (!selection) return;
    if (nextTarget === 'new') {
      setCustomLabel(selection.quoteText);
    } else {
      const slot = missingItems.find((m) => m.id === nextTarget);
      setCustomLabel(slot ? `${slot.label}: ${selection.quoteText}` : selection.quoteText);
    }
  }

  async function handleSaveSelection() {
    if (!selection || !customLabel.trim() || adding) return;
    setAdding(true);
    const payload = {
      sourceId: source.id,
      quoteStart: selection.start,
      quoteEnd: selection.end,
      quoteText: selection.quoteText,
      label: customLabel.trim(),
    };
    const ok =
      targetId === 'new'
        ? await onAddSelection(payload)
        : await onPromoteMissing(targetId, payload);
    setAdding(false);
    if (ok) {
      setSelection(null);
      setTargetId('new');
      setCustomLabel('');
      window.getSelection()?.removeAllRanges();
    }
  }

  return (
    <section aria-labelledby="source-heading" className="space-y-3">
      <div className="border border-rule bg-sheet">
        <div className="flex items-center justify-between gap-2 border-b border-rule px-4 py-2.5">
          <h2
            id="source-heading"
            className="text-[13px] font-semibold uppercase tracking-wide text-ink-2"
          >
            Original client request
          </h2>
          <span className="text-[13px] tabular-nums text-ink-2">
            {source.text.length.toLocaleString()} chars
          </span>
        </div>

        <div
          ref={containerRef}
          onMouseUp={handleSelectionCapture}
          onKeyUp={handleSelectionCapture}
          className="whitespace-pre-wrap border-l-2 border-rule p-5 font-serif text-[17px] leading-[1.8] text-ink sm:p-6"
        >
          {slices.map((slice) => {
            if (!slice.item) {
              return (
                <span key={`${slice.start}-${slice.end}`} data-source-offset={slice.start}>
                  {slice.text}
                </span>
              );
            }

            const item = slice.item;
            const num = itemNumberMap.get(item.id);
            const colorClass =
              item.status === ITEM_STATUS.CONFIRMED
                ? 'bg-confirmed-tint text-confirmed-ink border-b border-confirmed-ink'
                : 'bg-unclear-tint text-unclear-ink border-b border-unclear-ink';
            const ringClass = activeItemId === item.id ? 'ring-2 ring-ink' : '';

            return (
              <mark
                key={item.id}
                ref={(node) => {
                  if (node) markRefs.current.set(item.id, node);
                  else markRefs.current.delete(item.id);
                }}
                tabIndex={0}
                onMouseEnter={() => onHoverItem(item.id)}
                onMouseLeave={() => onHoverItem(null)}
                onFocus={() => onHoverItem(item.id)}
                onBlur={() => onHoverItem(null)}
                onClick={() => onSelectItem(item.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectItem(item.id);
                  }
                }}
                className={`cursor-pointer px-0.5 py-0.5 transition-colors duration-120 ${colorClass} ${ringClass}`}
              >
                <span data-source-offset={slice.start}>{slice.text}</span>
                {num !== undefined ? (
                  <sup
                    aria-hidden="true"
                    className="ml-0.5 select-none font-mono text-[11px] font-semibold text-ink-2"
                  >
                    {num}
                  </sup>
                ) : null}
              </mark>
            );
          })}
        </div>

        <div className="border-t border-rule bg-paper px-4 py-2 text-[13px] text-ink-2">
          Highlight any phrase above to add a requirement or resolve a missing decision.
        </div>
      </div>

      {selection ? (
        <div className="space-y-3 border border-ink bg-sheet p-4">
          <div className="flex items-center justify-between gap-2 text-[13px]">
            <span className="font-semibold text-ink">Attach selected span</span>
            <span className="font-mono text-ink-2">
              {selection.start}–{selection.end}
            </span>
          </div>
          <p className="border-l-2 border-confirmed-ink pl-3 font-serif text-[15px] italic text-ink-2">
            “{selection.quoteText}”
          </p>

          {missingItems.length > 0 ? (
            <div className="space-y-1">
              <label
                htmlFor="selection-target-select"
                className="text-[12px] font-medium text-ink-2"
              >
                Action
              </label>
              <select
                id="selection-target-select"
                value={targetId}
                onChange={(e) => handleTargetChange(e.target.value)}
                className="w-full rounded-sm border border-rule bg-paper px-2.5 py-1.5 text-[14px] text-ink"
              >
                <option value="new">Add as new confirmed requirement</option>
                {missingItems.map((slot) => (
                  <option key={slot.id} value={slot.id}>
                    Resolve missing slot: {slot.label}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="selection-label-input" className="sr-only">
              Requirement label
            </label>
            <input
              id="selection-label-input"
              type="text"
              value={customLabel}
              onChange={(e) => setCustomLabel(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleSaveSelection();
                }
              }}
              className="min-w-[180px] flex-1 rounded-sm border border-rule bg-paper px-2.5 py-1.5 text-[14px] text-ink"
            />
            <button
              type="button"
              disabled={adding || !customLabel.trim()}
              onClick={() => void handleSaveSelection()}
              className="rounded-sm border border-ink bg-ink px-3.5 py-1.5 text-[13px] font-medium text-sheet transition-colors duration-120 hover:bg-ink-2 disabled:opacity-50"
            >
              {adding
                ? 'Saving…'
                : targetId === 'new'
                  ? 'Add as requirement'
                  : 'Resolve missing slot'}
            </button>
            <button
              type="button"
              onClick={() => setSelection(null)}
              className="rounded-sm border border-rule bg-paper px-3 py-1.5 text-[13px] text-ink-2 transition-colors duration-120 hover:border-ink hover:text-ink"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
