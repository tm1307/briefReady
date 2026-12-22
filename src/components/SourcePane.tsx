'use client';

import { useEffect, useRef, useState } from 'react';
import { ITEM_STATUS } from '@/lib/analysis/constants';
import type { HydratedItem, HydratedSource } from '@/lib/brief-view';
import { buildSourceSlices, resolveNodeSourceOffset } from './source-slices';

interface SourcePaneProps {
  source: HydratedSource;
  items: readonly HydratedItem[];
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
}

export function SourcePane({
  source,
  items,
  itemNumberMap,
  activeItemId,
  onHoverItem,
  onSelectItem,
  onAddSelection,
}: SourcePaneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const markRefs = useRef<Map<string, HTMLElement>>(new Map());
  const [selection, setSelection] = useState<{
    start: number;
    end: number;
    quoteText: string;
  } | null>(null);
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
    setCustomLabel(quoteText);
  }

  async function handleAddRequirement() {
    if (!selection || !customLabel.trim() || adding) return;
    setAdding(true);
    const ok = await onAddSelection({
      sourceId: source.id,
      quoteStart: selection.start,
      quoteEnd: selection.end,
      quoteText: selection.quoteText,
      label: customLabel.trim(),
    });
    setAdding(false);
    if (ok) {
      setSelection(null);
      setCustomLabel('');
      window.getSelection()?.removeAllRanges();
    }
  }

  return (
    <section aria-labelledby="source-heading" className="space-y-3">
      <div className="border border-rule bg-sheet">
        <div className="flex items-center justify-between gap-2 border-b border-rule bg-paper px-4 py-2.5">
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
          Highlight any phrase above to add it as a confirmed requirement.
        </div>
      </div>

      {selection ? (
        <div className="space-y-2.5 border border-ink bg-sheet p-4">
          <div className="flex items-center justify-between gap-2 text-[13px]">
            <span className="font-semibold text-ink">Add selected span as requirement</span>
            <span className="font-mono text-ink-2">
              {selection.start}–{selection.end}
            </span>
          </div>
          <p className="border-l-2 border-confirmed-ink pl-3 font-serif text-[15px] italic text-ink-2">
            “{selection.quoteText}”
          </p>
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
                  void handleAddRequirement();
                }
              }}
              className="min-w-[180px] flex-1 rounded-sm border border-rule bg-paper px-2.5 py-1.5 text-[14px] text-ink"
            />
            <button
              type="button"
              disabled={adding || !customLabel.trim()}
              onClick={() => void handleAddRequirement()}
              className="rounded-sm border border-ink bg-ink px-3.5 py-1.5 text-[13px] font-medium text-sheet transition-colors duration-120 hover:bg-ink-2 disabled:opacity-50"
            >
              {adding ? 'Adding…' : 'Add as requirement'}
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
