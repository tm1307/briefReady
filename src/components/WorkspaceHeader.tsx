'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ITEM_STATUS } from '@/lib/analysis/constants';
import { BrandMark } from './BrandMark';
import { StatusGlyph } from './StatusGlyph';

interface WorkspaceHeaderProps {
  sourceText: string;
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
  sourceText,
  counts,
  versionCount,
  saveState,
  deleting,
  onDelete,
}: WorkspaceHeaderProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const duplicateHref = sourceText ? `/?text=${encodeURIComponent(sourceText)}` : '/';

  return (
    <header className="border-b border-ink bg-ink text-sheet">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            <BrandMark inverted />
            <Link
              href="/"
              className="font-serif text-[22px] font-semibold tracking-tight text-sheet"
            >
              BriefReady
            </Link>
          </div>

          <span className="hidden h-4 w-px bg-ink-2 sm:inline-block" aria-hidden="true" />

          <div className="flex flex-wrap items-center gap-2 text-[13px] tabular-nums">
            <span className="inline-flex items-center gap-1 rounded-sm bg-confirmed-tint px-1.5 py-0.5 font-medium text-confirmed-ink">
              <StatusGlyph status={ITEM_STATUS.CONFIRMED} showLabel={false} />
              {counts.confirmed} confirmed
            </span>
            <span className="inline-flex items-center gap-1 rounded-sm bg-unclear-tint px-1.5 py-0.5 font-medium text-unclear-ink">
              <StatusGlyph status={ITEM_STATUS.UNCLEAR} showLabel={false} />
              {counts.unclear} unclear
            </span>
            <span className="inline-flex items-center gap-1 rounded-sm bg-missing-tint px-1.5 py-0.5 font-medium text-missing-ink">
              <StatusGlyph status={ITEM_STATUS.MISSING} showLabel={false} />
              {counts.missing} missing
            </span>
          </div>

          <span
            role="status"
            aria-live="polite"
            className={`border-l border-ink-2 pl-3 text-[13px] tabular-nums ${
              saveState === 'error' ? 'font-medium text-missing-tint' : 'text-rule'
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
            href={duplicateHref}
            className="rounded-sm border border-ink-2 bg-ink px-3 py-1.5 text-[13px] text-sheet transition-colors duration-120 hover:border-sheet"
          >
            Edit & re-run
          </Link>
          <Link
            href="/accuracy"
            className="rounded-sm border border-ink-2 bg-ink px-3 py-1.5 text-[13px] text-rule transition-colors duration-120 hover:border-sheet hover:text-sheet"
          >
            Eval report
          </Link>
          <Link
            href="/"
            className="rounded-sm border border-sheet bg-sheet px-3 py-1.5 text-[13px] font-medium text-ink transition-colors duration-120 hover:bg-paper"
          >
            New request
          </Link>

          {confirmingDelete ? (
            <div className="flex items-center gap-2 rounded-sm border border-missing-tint bg-missing-tint px-2.5 py-1 text-[13px]">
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
              className="rounded-sm border border-ink-2 bg-ink px-3 py-1.5 text-[13px] text-missing-tint transition-colors duration-120 hover:border-missing-tint"
            >
              Delete draft
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
