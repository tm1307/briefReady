'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { ITEM_STATUS, type Dimension, type ItemStatus } from '@/lib/analysis/constants';
import type { HydratedBrief } from '@/lib/brief-view';
import { removeRecentDraft, saveRecentDraft } from '@/lib/recent-drafts';
import { BriefTab } from './BriefTab';
import { QuestionsTab } from './QuestionsTab';
import { ReviewTab } from './ReviewTab';
import { SourcePane } from './SourcePane';
import { WorkspaceHeader } from './WorkspaceHeader';

interface BriefWorkspaceProps {
  initialBrief: HydratedBrief;
}

type RightTab = 'review' | 'brief' | 'questions';
type MobilePane = 'source' | RightTab;

export function BriefWorkspace({ initialBrief }: BriefWorkspaceProps) {
  const router = useRouter();
  const [brief, setBrief] = useState<HydratedBrief>(initialBrief);
  const [rightTab, setRightTab] = useState<RightTab>('review');
  const [mobilePane, setMobilePane] = useState<MobilePane>('review');
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null);
  const [focusedItemId, setFocusedItemId] = useState<string | null>(null);
  const [focusedDimension, setFocusedDimension] = useState<Dimension | null>(null);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved');
  const [errorBanner, setErrorBanner] = useState<{
    message: string;
    retry: () => void;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const primarySource = brief.sources[0];

  useEffect(() => {
    if (primarySource?.text) {
      saveRecentDraft(brief.slug, primarySource.text);
    }
  }, [brief.slug, primarySource?.text]);

  const counts = useMemo(() => {
    const active = brief.items.filter((i) => !i.dismissed);
    return {
      confirmed: active.filter((i) => i.status === ITEM_STATUS.CONFIRMED).length,
      unclear: active.filter((i) => i.status === ITEM_STATUS.UNCLEAR).length,
      missing: active.filter((i) => i.status === ITEM_STATUS.MISSING).length,
    };
  }, [brief.items]);

  const missingItems = useMemo(
    () => brief.items.filter((i) => !i.dismissed && i.status === ITEM_STATUS.MISSING),
    [brief.items],
  );

  const itemNumberMap = useMemo(() => {
    const map = new Map<string, number>();
    let n = 1;
    const spanItems = brief.items
      .filter(
        (i) =>
          !i.dismissed &&
          i.status !== ITEM_STATUS.MISSING &&
          i.quoteStart !== null &&
          i.quoteEnd !== null,
      )
      .sort((a, b) => (a.quoteStart ?? 0) - (b.quoteStart ?? 0));

    for (const item of spanItems) {
      map.set(item.id, n);
      n += 1;
    }
    return map;
  }, [brief.items]);

  async function mutateBrief(
    url: string,
    method: 'PATCH' | 'POST',
    body: unknown,
  ): Promise<boolean> {
    setSaveState('saving');
    setErrorBanner(null);

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const payload = (await res.json()) as {
        brief?: HydratedBrief;
        error?: { message?: string };
      };
      if (!res.ok || !payload.brief) {
        setSaveState('error');
        setErrorBanner({
          message: payload.error?.message ?? 'Could not save change.',
          retry: () => void mutateBrief(url, method, body),
        });
        return false;
      }

      setBrief(payload.brief);
      setSaveState('saved');
      return true;
    } catch {
      setSaveState('error');
      setErrorBanner({
        message: 'Network error while saving. Retry when back online.',
        retry: () => void mutateBrief(url, method, body),
      });
      return false;
    }
  }

  async function handleUpdateItem(
    itemId: string,
    patch: { status?: ItemStatus; label?: string; dismissed?: boolean },
  ) {
    await mutateBrief(`/api/briefs/${brief.slug}/items/${itemId}`, 'PATCH', patch);
  }

  async function handleAddSelection(payload: {
    sourceId: string;
    quoteStart: number;
    quoteEnd: number;
    quoteText: string;
    label: string;
  }): Promise<boolean> {
    return mutateBrief(`/api/briefs/${brief.slug}/items`, 'POST', payload);
  }

  async function handlePromoteMissing(
    itemId: string,
    payload: {
      sourceId: string;
      quoteStart: number;
      quoteEnd: number;
      quoteText: string;
      label: string;
    },
  ): Promise<boolean> {
    return mutateBrief(`/api/briefs/${brief.slug}/items/${itemId}`, 'PATCH', {
      status: ITEM_STATUS.CONFIRMED,
      ...payload,
    });
  }

  async function handleUpdateQuestion(
    questionId: string,
    patch: { text?: string; asked?: boolean },
  ) {
    await mutateBrief(`/api/briefs/${brief.slug}/questions/${questionId}`, 'PATCH', patch);
  }

  async function handleDelete() {
    if (deleting) return;
    setDeleting(true);
    setErrorBanner(null);

    try {
      const res = await fetch(`/api/briefs/${brief.slug}`, { method: 'DELETE' });
      if (!res.ok) {
        const payload = (await res.json()) as { error?: { message?: string } };
        setErrorBanner({
          message: payload.error?.message ?? 'Failed to delete draft.',
          retry: () => void handleDelete(),
        });
        setDeleting(false);
        return;
      }
      removeRecentDraft(brief.slug);
      router.push('/');
    } catch {
      setErrorBanner({
        message: 'Network error while deleting draft.',
        retry: () => void handleDelete(),
      });
      setDeleting(false);
    }
  }

  function handleSelectFromSource(itemId: string) {
    setFocusedItemId(itemId);
    setHoveredItemId(itemId);
    setRightTab('review');
    setMobilePane('review');
  }

  function handleJumpToQuestion(dimension: Dimension) {
    setFocusedDimension(dimension);
    setRightTab('questions');
    setMobilePane('questions');
  }

  const activeRightTab = mobilePane === 'source' ? rightTab : mobilePane;
  const activeItemCount = counts.confirmed + counts.unclear + counts.missing;

  return (
    <>
      <WorkspaceHeader
        sourceText={primarySource?.text ?? ''}
        counts={counts}
        versionCount={brief.versionCount}
        saveState={saveState}
        deleting={deleting}
        onDelete={handleDelete}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {errorBanner ? (
          <div
            role="alert"
            className="mb-4 flex flex-wrap items-center justify-between gap-2 border border-missing-ink bg-missing-tint px-3 py-2 text-[14px] text-missing-ink"
          >
            <span>{errorBanner.message}</span>
            <button
              type="button"
              onClick={errorBanner.retry}
              className="rounded-sm border border-missing-ink bg-sheet px-2.5 py-1 text-[13px] font-medium"
            >
              Retry
            </button>
          </div>
        ) : null}

        <div
          className="no-print mb-5 flex border-b border-rule lg:hidden"
          role="tablist"
          aria-label="Workspace sections"
        >
          {(
            [
              { id: 'source', label: 'Source' },
              { id: 'review', label: `Review (${activeItemCount})` },
              { id: 'brief', label: 'Brief' },
              { id: 'questions', label: `Questions (${brief.questions.length})` },
            ] as const
          ).map((tab) => {
            const selected = mobilePane === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setMobilePane(tab.id);
                  if (tab.id !== 'source') setRightTab(tab.id);
                }}
                className={`border-b-2 px-3 py-2.5 text-[14px] font-medium transition-colors duration-120 ${
                  selected ? 'border-ink text-ink' : 'border-transparent text-ink-2 hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="lg:grid lg:grid-cols-12 lg:items-start lg:gap-8">
          <div
            className={`no-print lg:col-span-5 lg:sticky lg:top-6 ${
              mobilePane === 'source' ? 'block' : 'hidden lg:block'
            }`}
          >
            {primarySource ? (
              <SourcePane
                source={primarySource}
                items={brief.items}
                missingItems={missingItems}
                itemNumberMap={itemNumberMap}
                activeItemId={hoveredItemId}
                onHoverItem={setHoveredItemId}
                onSelectItem={handleSelectFromSource}
                onAddSelection={handleAddSelection}
                onPromoteMissing={handlePromoteMissing}
              />
            ) : null}
          </div>

          <div className={`lg:col-span-7 ${mobilePane === 'source' ? 'hidden lg:block' : 'block'}`}>
            <div
              className="no-print mb-5 hidden border-b border-rule lg:flex"
              role="tablist"
              aria-label="Draft views"
            >
              {(
                [
                  { id: 'review', label: `Review (${activeItemCount})` },
                  { id: 'brief', label: 'Brief' },
                  { id: 'questions', label: `Questions (${brief.questions.length})` },
                ] as const
              ).map((tab) => {
                const selected = activeRightTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => {
                      setRightTab(tab.id);
                      setMobilePane(tab.id);
                    }}
                    className={`border-b-2 px-4 py-2.5 text-[15px] font-medium transition-colors duration-120 ${
                      selected
                        ? 'border-ink text-ink'
                        : 'border-transparent text-ink-2 hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {activeRightTab === 'review' ? (
              <ReviewTab
                sourceId={primarySource?.id ?? null}
                sourceText={primarySource?.text ?? ''}
                items={brief.items}
                itemNumberMap={itemNumberMap}
                activeItemId={hoveredItemId}
                focusedItemId={focusedItemId}
                onHoverItem={setHoveredItemId}
                onUpdateItem={handleUpdateItem}
                onPromoteMissing={handlePromoteMissing}
                onJumpToQuestion={handleJumpToQuestion}
              />
            ) : activeRightTab === 'brief' ? (
              <BriefTab
                brief={brief}
                sourceText={primarySource?.text ?? ''}
                onUpdateItem={handleUpdateItem}
              />
            ) : (
              <QuestionsTab
                questions={brief.questions}
                focusedDimension={focusedDimension}
                onUpdateQuestion={handleUpdateQuestion}
              />
            )}
          </div>
        </div>
      </main>
    </>
  );
}
