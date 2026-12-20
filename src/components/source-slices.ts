import { ITEM_STATUS } from '@/lib/analysis/constants';
import type { HydratedItem } from '@/lib/brief-view';

export interface TextSlice {
  start: number;
  end: number;
  text: string;
  item: HydratedItem | null;
}

export function buildSourceSlices(sourceText: string, items: readonly HydratedItem[]): TextSlice[] {
  const spanItems = items
    .filter(
      (i) =>
        !i.dismissed &&
        i.status !== ITEM_STATUS.MISSING &&
        i.quoteStart !== null &&
        i.quoteEnd !== null &&
        i.quoteStart < i.quoteEnd,
    )
    .sort((a, b) => (a.quoteStart ?? 0) - (b.quoteStart ?? 0));

  const slices: TextSlice[] = [];
  let cursor = 0;

  for (const item of spanItems) {
    const start = item.quoteStart ?? 0;
    const end = item.quoteEnd ?? 0;
    if (start < cursor || end > sourceText.length) continue;

    if (start > cursor) {
      slices.push({
        start: cursor,
        end: start,
        text: sourceText.slice(cursor, start),
        item: null,
      });
    }
    slices.push({
      start,
      end,
      text: sourceText.slice(start, end),
      item,
    });
    cursor = end;
  }

  if (cursor < sourceText.length) {
    slices.push({
      start: cursor,
      end: sourceText.length,
      text: sourceText.slice(cursor),
      item: null,
    });
  }

  return slices;
}

export function resolveNodeSourceOffset(
  node: Node,
  localOffset: number,
  container: HTMLElement,
): number | null {
  let current: Node | null = node;
  while (current && current !== container) {
    if (current instanceof HTMLElement && current.dataset.sourceOffset !== undefined) {
      const base = Number.parseInt(current.dataset.sourceOffset, 10);
      if (Number.isFinite(base)) {
        return base + localOffset;
      }
    }
    current = current.parentNode;
  }
  return null;
}
