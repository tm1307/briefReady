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

  useEffect(() => {
    if (!focusedItemId) return;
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

  const confirmed = activeItems.filter((i) => i.status === ITEM_STATUS.CONFIRMED);
  const unclear = activeItems.filter((i) => i.status === ITEM_STATUS.UNCLEAR);
  const missing = activeItems.filter((i) => i.status === ITEM_STATUS.MISSING);

  const renderGroup = (
    status: ItemStatus,
    title: string,
    groupItems: readonly HydratedItem[],
    emptyText: string,
  ) => (
    <section className="border border-rule bg-sheet">
      <div className="flex items-center justify-between border-b border-rule bg-paper px-4 py-2.5">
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

  return (
    <div className="space-y-5">
      {confirmed.length === 0 && unclear.length === 0 ? (
        <div className="border border-rule bg-sheet p-4 text-[14px] text-ink-2">
          Nothing specific was detected in this message. Review the missing decisions below or
          highlight text in the request to add a requirement.
        </div>
      ) : null}

      {renderGroup(
        ITEM_STATUS.CONFIRMED,
        'Said by the client',
        confirmed,
        'No confirmed requirements detected yet.',
      )}
      {renderGroup(
        ITEM_STATUS.UNCLEAR,
        'Said, but open to more than one reading',
        unclear,
        'No ambiguous wording flagged.',
      )}
      {renderGroup(
        ITEM_STATUS.MISSING,
        'Not in the request',
        missing,
        'All standard decision slots have confirmed items.',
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
