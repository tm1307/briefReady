'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ITEM_STATUS } from '@/lib/analysis/constants';
import { BrandMark } from './BrandMark';
import { StatusGlyph } from './StatusGlyph';

interface WorkspaceHeaderProps {
  counts: {
    confirmed: number;
    unclear: number;
    missing: number;
  };
  versionCount: number;
  saveState: 'saved' | 'saving' | 'error';
  deleting: boolean;
  onDelete: () => Promise<void>;
}

export function WorkspaceHeader({
  counts,
  versionCount,
  saveState,
  deleting,
  onDelete,
}: WorkspaceHeaderProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  return (
    <header className="border-b border-rule bg-sheet">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            <BrandMark />
            <Link href="/" className="font-serif text-[22px] font-semibold tracking-tight text-ink">
              BriefReady
            </Link>
          </div>

          <span className="hidden h-4 w-px bg-rule sm:inline-block" aria-hidden="true" />

          <div className="flex flex-wrap items-center gap-2 text-[13px] tabular-nums">
            <span className="inline-flex items-center gap-1">
              <StatusGlyph status={ITEM_STATUS.CONFIRMED} showLabel={false} />
              <span className="font-medium text-ink">{counts.confirmed}</span>
              <span className="text-ink-2">confirmed</span>
            </span>
            <span className="text-rule">·</span>
            <span className="inline-flex items-center gap-1">
              <StatusGlyph status={ITEM_STATUS.UNCLEAR} showLabel={false} />
              <span className="font-medium text-ink">{counts.unclear}</span>
              <span className="text-ink-2">unclear</span>
            </span>
            <span className="text-rule">·</span>
            <span className="inline-flex items-center gap-1">
              <StatusGlyph status={ITEM_STATUS.MISSING} showLabel={false} />
              <span className="font-medium text-ink">{counts.missing}</span>
              <span className="text-ink-2">missing</span>
            </span>
          </div>

          <span
            role="status"
            aria-live="polite"
            className={`border-l border-rule pl-3 text-[13px] tabular-nums ${
              saveState === 'error' ? 'font-medium text-missing-ink' : 'text-ink-2'
            }`}
          >
            {saveState === 'saving'
              ? 'Saving…'
              : saveState === 'error'
                ? 'Save failed'
                : `Saved · v${versionCount}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/accuracy"
            className="rounded-sm border border-rule bg-paper px-3 py-1.5 text-[13px] text-ink-2 transition-colors duration-120 hover:border-ink hover:text-ink"
          >
            Eval report
          </Link>
          <Link
            href="/"
            className="rounded-sm border border-rule bg-paper px-3 py-1.5 text-[13px] font-medium text-ink transition-colors duration-120 hover:border-ink"
          >
            New request
          </Link>

          {confirmingDelete ? (
            <div className="flex items-center gap-2 rounded-sm border border-missing-ink bg-missing-tint px-2.5 py-1 text-[13px]">
              <span className="font-medium text-missing-ink">Delete permanently?</span>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void onDelete()}
                className="rounded-sm border border-missing-ink bg-missing-ink px-2 py-0.5 font-medium text-sheet disabled:opacity-60"
              >
                {deleting ? 'Deleting…' : 'Confirm'}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmingDelete(false)}
                className="rounded-sm border border-rule bg-sheet px-2 py-0.5 text-ink"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="rounded-sm border border-rule bg-paper px-3 py-1.5 text-[13px] text-missing-ink transition-colors duration-120 hover:border-missing-ink"
            >
              Delete this draft
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
