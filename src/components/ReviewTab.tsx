'use client';

import { useEffect, useRef, useState } from 'react';
import { ITEM_STATUS, type ItemStatus } from '@/lib/analysis/constants';
import type { HydratedItem } from '@/lib/brief-view';
import { ReviewItemRow } from './ReviewItemRow';
import { StatusGlyph } from './StatusGlyph';

interface ReviewTabProps {
  items: readonly HydratedItem[];
  itemNumberMap: ReadonlyMap<string, number>;
  activeItemId: string | null;
  focusedItemId: string | null;
  onHoverItem: (itemId: string | null) => void;
  onUpdateItem: (
    itemId: string,
    patch: { status?: ItemStatus; label?: string; dismissed?: boolean },
  ) => Promise<void>;
}

type StatusFilter = 'all' | ItemStatus;

export function ReviewTab({
  items,
  itemNumberMap,
  activeItemId,
  focusedItemId,
  onHoverItem,
  onUpdateItem,
}: ReviewTabProps) {
  const rowRefs = useRef<Map<string, HTMLLIElement>>(new Map());
  const [showDismissed, setShowDismissed] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!focusedItemId) return;
    setStatusFilter('all');
    setSearchQuery('');
    const el = rowRefs.current.get(focusedItemId);
    if (!el) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'center' });
  }, [focusedItemId]);

  const registerRowRef = (id: string, el: HTMLLIElement | null) => {
    if (el) rowRefs.current.set(id, el);
    else rowRefs.current.delete(id);
  };

  const activeItems = items.filter((i) => !i.dismissed);
  const dismissedItems = items.filter((i) => i.dismissed);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredItems = activeItems.filter((item) => {
    if (!normalizedQuery) return true;
    return (
      item.label.toLowerCase().includes(normalizedQuery) ||
      item.dimension.toLowerCase().includes(normalizedQuery) ||
      (item.quoteText?.toLowerCase().includes(normalizedQuery) ?? false)
    );
  });

  const confirmed = filteredItems.filter((i) => i.status === ITEM_STATUS.CONFIRMED);
  const unclear = filteredItems.filter((i) => i.status === ITEM_STATUS.UNCLEAR);
  const missing = filteredItems.filter((i) => i.status === ITEM_STATUS.MISSING);

  const rawCounts = {
    all: activeItems.length,
    confirmed: activeItems.filter((i) => i.status === ITEM_STATUS.CONFIRMED).length,
    unclear: activeItems.filter((i) => i.status === ITEM_STATUS.UNCLEAR).length,
    missing: activeItems.filter((i) => i.status === ITEM_STATUS.MISSING).length,
  };

  const renderGroup = (
    status: ItemStatus,
    title: string,
    groupItems: readonly HydratedItem[],
    emptyText: string,
  ) => {
    if (statusFilter !== 'all' && statusFilter !== status) return null;
    return (
      <section className="border border-rule bg-sheet">
        <div className="flex items-center justify-between border-b border-rule px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <StatusGlyph status={status} />
            <h3 className="text-[13px] font-semibold uppercase tracking-wide text-ink">{title}</h3>
          </div>
          <span className="text-[13px] tabular-nums text-ink-2">{groupItems.length}</span>
        </div>
        {groupItems.length === 0 ? (
          <p className="px-4 py-3 text-[14px] text-ink-2">{emptyText}</p>
        ) : (
          <ul className="divide-y divide-rule">
            {groupItems.map((item) => (
              <ReviewItemRow
                key={item.id}
                item={item}
                number={itemNumberMap.get(item.id)}
                isActive={activeItemId === item.id || focusedItemId === item.id}
                registerRowRef={registerRowRef}
                onHoverItem={onHoverItem}
                onUpdateItem={onUpdateItem}
              />
            ))}
          </ul>
        )}
      </section>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border border-rule bg-sheet p-2.5">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter by status"
        >
          {(
            [
              { id: 'all', label: `All (${rawCounts.all})` },
              { id: ITEM_STATUS.CONFIRMED, label: `Confirmed (${rawCounts.confirmed})` },
              { id: ITEM_STATUS.UNCLEAR, label: `Unclear (${rawCounts.unclear})` },
              { id: ITEM_STATUS.MISSING, label: `Missing (${rawCounts.missing})` },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStatusFilter(opt.id)}
              className={`rounded-sm border px-2.5 py-1 text-[13px] tabular-nums transition-colors duration-120 ${
                statusFilter === opt.id
                  ? 'border-ink bg-ink font-medium text-sheet'
                  : 'border-rule bg-paper text-ink-2 hover:border-ink hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <label htmlFor="review-filter-input" className="sr-only">
          Filter findings
        </label>
        <input
          id="review-filter-input"
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter findings…"
          className="w-full rounded-sm border border-rule bg-paper px-2.5 py-1 text-[13px] text-ink placeholder:text-ink-2 sm:w-48"
        />
      </div>

      {rawCounts.confirmed === 0 && rawCounts.unclear === 0 ? (
        <div className="border border-rule bg-sheet p-4 text-[14px] text-ink-2">
          Nothing specific was detected in this message. Review the missing decisions below or
          highlight text in the request to add a requirement.
        </div>
      ) : null}

      {renderGroup(
        ITEM_STATUS.CONFIRMED,
        'Said by the client',
        confirmed,
        normalizedQuery
          ? 'No matching confirmed items.'
          : 'No confirmed requirements detected yet.',
      )}
      {renderGroup(
        ITEM_STATUS.UNCLEAR,
        'Said, but open to more than one reading',
        unclear,
        normalizedQuery ? 'No matching unclear items.' : 'No ambiguous wording flagged.',
      )}
      {renderGroup(
        ITEM_STATUS.MISSING,
        'Not in the request',
        missing,
        normalizedQuery ? 'No matching missing slots.' : 'All standard decision slots are covered.',
      )}

      {dismissedItems.length > 0 ? (
        <div className="border-t border-rule pt-3">
          <button
            type="button"
            onClick={() => setShowDismissed((prev) => !prev)}
            className="text-[13px] text-ink-2 underline decoration-rule underline-offset-2 hover:text-ink"
          >
            {showDismissed ? 'Hide removed items' : `Show removed items (${dismissedItems.length})`}
          </button>
          {showDismissed ? (
            <ul className="mt-2 divide-y divide-rule border border-rule bg-sheet">
              {dismissedItems.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 px-4 py-2.5 text-[14px] text-ink-2"
                >
                  <span>{item.label}</span>
                  <button
                    type="button"
                    onClick={() => void onUpdateItem(item.id, { dismissed: false })}
                    className="rounded-sm border border-rule bg-paper px-2.5 py-1 text-[13px] text-ink hover:border-ink"
                  >
                    Restore
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
