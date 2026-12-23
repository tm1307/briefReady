'use client';

import { useEffect, useState } from 'react';
import { ITEM_CATEGORY, ITEM_STATUS, PRIORITY } from '@/lib/analysis/constants';
import { extractExplicitExclusions } from '@/lib/brief-risks';
import {
  formatBriefMarkdown,
  formatChecklistText,
  formatClientBridgeReply,
  type HydratedBrief,
  type HydratedItem,
} from '@/lib/brief-view';
import { StatusGlyph } from './StatusGlyph';

interface BriefTabProps {
  brief: HydratedBrief;
  sourceText: string;
  onUpdateItem: (itemId: string, patch: { label: string }) => Promise<void>;
}

const PRESET_EXCLUSIONS = [
  'Copywriting & photography not included',
  'Domain, hosting, and paid third-party fees billed separately',
  'Post-launch maintenance billed separately',
] as const;

function EditableConfirmedRow({
  item,
  onSave,
}: {
  item: HydratedItem;
  onSave: (itemId: string, label: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(item.label);

  function commit() {
    const trimmed = value.trim();
    setEditing(false);
    if (trimmed && trimmed !== item.label) {
      void onSave(item.id, trimmed);
    } else {
      setValue(item.label);
    }
  }

  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2">
      <div className="flex min-w-0 flex-1 items-baseline gap-2.5">
        <StatusGlyph status={ITEM_STATUS.CONFIRMED} showLabel={false} />
        {editing ? (
          <input
            type="text"
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit();
              if (e.key === 'Escape') {
                setValue(item.label);
                setEditing(false);
              }
            }}
            aria-label={`Edit ${item.label}`}
            className="w-full rounded-sm border border-ink bg-paper px-2 py-0.5 text-[15px] text-ink"
          />
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            title="Click to edit"
            className="text-left text-[15px] font-medium text-ink underline-offset-4 hover:underline"
          >
            {item.label}
          </button>
        )}
      </div>
      {item.quoteText ? (
        <span className="font-serif text-[14px] italic text-ink-2">“{item.quoteText}”</span>
      ) : null}
    </li>
  );
}

export function BriefTab({ brief, sourceText, onUpdateItem }: BriefTabProps) {
  const [copiedKey, setCopiedKey] = useState<'brief' | 'checklist' | 'reply' | null>(null);
  const [showReplyPreview, setShowReplyPreview] = useState(false);
  const [projectTitle, setProjectTitle] = useState('Project Brief');
  const [clientName, setClientName] = useState('');
  const [exclusions, setExclusions] = useState<string[]>([]);
  const [customExclusion, setCustomExclusion] = useState('');

  useEffect(() => {
    const autoExclusions = extractExplicitExclusions(sourceText);
    try {
      const saved = window.localStorage.getItem(`briefready:meta:${brief.slug}`);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          projectTitle?: string;
          clientName?: string;
          exclusions?: string[];
        };
        if (parsed.projectTitle) setProjectTitle(parsed.projectTitle);
        if (parsed.clientName) setClientName(parsed.clientName);
        if (Array.isArray(parsed.exclusions)) {
          setExclusions(parsed.exclusions);
          return;
        }
      }
    } catch {
      // Ignore storage error
    }
    setExclusions(autoExclusions);
  }, [brief.slug, sourceText]);

  function persistMeta(next: {
    projectTitle?: string;
    clientName?: string;
    exclusions?: string[];
  }) {
    try {
      window.localStorage.setItem(
        `briefready:meta:${brief.slug}`,
        JSON.stringify({
          projectTitle: next.projectTitle ?? projectTitle,
          clientName: next.clientName ?? clientName,
          exclusions: next.exclusions ?? exclusions,
        }),
      );
    } catch {
      // Ignore storage error
    }
  }

  function addExclusion(value: string) {
    const clean = value.trim();
    if (!clean || exclusions.includes(clean)) return;
    const next = [...exclusions, clean];
    setExclusions(next);
    persistMeta({ exclusions: next });
  }

  function removeExclusion(value: string) {
    const next = exclusions.filter((e) => e !== value);
    setExclusions(next);
    persistMeta({ exclusions: next });
  }

  const active = brief.items.filter((i) => !i.dismissed);
  const confirmed = active.filter(
    (i) => i.status === ITEM_STATUS.CONFIRMED && i.verification.verified,
  );

  const deliverables = confirmed.filter((i) => i.category === ITEM_CATEGORY.DELIVERABLE);
  const constraints = confirmed.filter(
    (i) => i.category === ITEM_CATEGORY.DEADLINE || i.category === ITEM_CATEGORY.BUDGET,
  );
  const responsibilities = confirmed.filter((i) => i.category === ITEM_CATEGORY.RESPONSIBILITY);
  const requirements = confirmed.filter(
    (i) =>
      i.category !== ITEM_CATEGORY.DELIVERABLE &&
      i.category !== ITEM_CATEGORY.DEADLINE &&
      i.category !== ITEM_CATEGORY.BUDGET &&
      i.category !== ITEM_CATEGORY.RESPONSIBILITY,
  );

  const p1Open = brief.questions.filter((q) => q.priority === PRIORITY.START && !q.asked);

  function buildFullBriefMarkdown(): string {
    const base = formatBriefMarkdown(brief).replace(
      /^# Project Brief/,
      `# ${projectTitle.trim() || 'Project Brief'}${clientName.trim() ? `\nClient: ${clientName.trim()}` : ''}`,
    );
    if (exclusions.length === 0) return base;
    return `${base.trimEnd()}\n\n## Out of scope / Exclusions\n${exclusions.map((e) => `- ${e}`).join('\n')}\n`;
  }

  function buildClientReply(): string {
    const base = formatClientBridgeReply(brief);
    if (exclusions.length === 0) return base;
    return `${base}\n\nExplicitly out of scope unless added:\n${exclusions.map((e) => `- ${e}`).join('\n')}`;
  }

  async function copyText(key: 'brief' | 'checklist' | 'reply', content: string) {
    await navigator.clipboard.writeText(content);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  }

  function downloadMarkdown() {
    const md = buildFullBriefMarkdown();
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `brief-${brief.slug.slice(0, 8)}.md`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const renderSection = (title: string, sectionItems: readonly HydratedItem[]) => (
    <section className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <h4 className="text-[12px] font-semibold uppercase tracking-wider text-ink-2">{title}</h4>
        <span className="text-[12px] tabular-nums text-ink-2">{sectionItems.length}</span>
      </div>
      {sectionItems.length === 0 ? (
        <p className="border border-dashed border-rule bg-paper px-3 py-2 text-[14px] text-ink-2">
          To be confirmed
        </p>
      ) : (
        <ul className="divide-y divide-rule border-t border-rule">
          {sectionItems.map((item) => (
            <EditableConfirmedRow
              key={item.id}
              item={item}
              onSave={(id, label) => onUpdateItem(id, { label })}
            />
          ))}
        </ul>
      )}
    </section>
  );

  const confirmedChecklistCount = brief.compiled.checklist.filter(
    (r) => r.status === 'confirmed',
  ).length;
  const bridgeReply = buildClientReply();

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void copyText('brief', buildFullBriefMarkdown())}
            className="rounded-sm border border-ink bg-ink px-3.5 py-1.5 text-[14px] font-medium text-sheet transition-colors duration-120 hover:bg-ink-2"
          >
            {copiedKey === 'brief' ? 'Copied brief' : 'Copy brief'}
          </button>
          <button
            type="button"
            onClick={() => void copyText('reply', bridgeReply)}
            className="rounded-sm border border-rule bg-sheet px-3.5 py-1.5 text-[14px] font-medium text-ink transition-colors duration-120 hover:border-ink"
          >
            {copiedKey === 'reply' ? 'Copied client reply' : 'Copy client reply'}
          </button>
          <button
            type="button"
            onClick={() => void copyText('checklist', formatChecklistText(brief))}
            className="rounded-sm border border-rule bg-sheet px-3.5 py-1.5 text-[14px] text-ink transition-colors duration-120 hover:border-ink"
          >
            {copiedKey === 'checklist' ? 'Copied checklist' : 'Copy checklist'}
          </button>
          <button
            type="button"
            onClick={downloadMarkdown}
            className="rounded-sm border border-rule bg-sheet px-3.5 py-1.5 text-[14px] text-ink-2 transition-colors duration-120 hover:border-ink hover:text-ink"
          >
            Download .md
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-sm border border-rule bg-sheet px-3.5 py-1.5 text-[14px] text-ink-2 transition-colors duration-120 hover:border-ink hover:text-ink"
          >
            Print / PDF
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowReplyPreview((prev) => !prev)}
          className="text-[13px] text-ink-2 underline decoration-rule underline-offset-2 hover:text-ink"
        >
          {showReplyPreview ? 'Hide reply preview' : 'Preview client reply'}
        </button>
      </div>

      {showReplyPreview ? (
        <section className="no-print border border-rule bg-sheet">
          <div className="flex items-center justify-between border-b border-rule px-4 py-2.5">
            <h4 className="text-[13px] font-semibold uppercase tracking-wide text-ink-2">
              Ready-to-send client reply
            </h4>
            <button
              type="button"
              onClick={() => void copyText('reply', bridgeReply)}
              className="text-[13px] font-medium text-confirmed-ink hover:underline"
            >
              {copiedKey === 'reply' ? 'Copied' : 'Copy message'}
            </button>
          </div>
          <pre className="whitespace-pre-wrap p-4 font-sans text-[14px] leading-relaxed text-ink">
            {bridgeReply}
          </pre>
        </section>
      ) : null}

      {p1Open.length > 0 ? (
        <div className="no-print border border-rule border-l-2 border-l-missing-ink bg-sheet px-4 py-3 text-[14px]">
          <span className="font-semibold text-missing-ink">
            {p1Open.length} P1 blocker{p1Open.length === 1 ? '' : 's'} before work starts:
          </span>{' '}
          <span className="text-ink-2">{p1Open.map((q) => q.dimension).join(', ')}</span>
        </div>
      ) : null}

      <article className="border border-rule bg-sheet">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule px-5 py-4">
          <div className="min-w-0 flex-1 space-y-1">
            <label htmlFor="brief-project-title" className="sr-only">
              Project title
            </label>
            <input
              id="brief-project-title"
              type="text"
              value={projectTitle}
              onChange={(e) => {
                setProjectTitle(e.target.value);
                persistMeta({ projectTitle: e.target.value });
              }}
              className="w-full border-0 bg-transparent font-serif text-[22px] font-medium text-ink focus:outline-none"
            />
            <div className="flex items-center gap-2 text-[13px] text-ink-2">
              <label htmlFor="brief-client-name">Client:</label>
              <input
                id="brief-client-name"
                type="text"
                value={clientName}
                placeholder="Add client or company name"
                onChange={(e) => {
                  setClientName(e.target.value);
                  persistMeta({ clientName: e.target.value });
                }}
                className="min-w-[180px] border-b border-rule bg-transparent py-0.5 text-[13px] text-ink placeholder:text-ink-2 focus:border-ink focus:outline-none"
              />
            </div>
          </div>
          <span className="text-[13px] tabular-nums text-ink-2">
            Verified statements only · v{brief.versionCount}
          </span>
        </div>

        <div className="space-y-5 p-5">
          {renderSection('Deliverables', deliverables)}
          {renderSection('Requirements', requirements)}
          {renderSection('Constraints', constraints)}
          {renderSection('Responsibilities', responsibilities)}

          <section className="space-y-2 border-t border-rule pt-4">
            <div className="flex items-baseline justify-between">
              <h4 className="text-[12px] font-semibold uppercase tracking-wider text-ink-2">
                Out of scope / Exclusions
              </h4>
              <span className="text-[12px] tabular-nums text-ink-2">{exclusions.length}</span>
            </div>
            {exclusions.length > 0 ? (
              <ul className="divide-y divide-rule border border-rule bg-paper px-3">
                {exclusions.map((item) => (
                  <li
                    key={item}
                    className="flex items-center justify-between gap-2 py-1.5 text-[14px] text-ink"
                  >
                    <span>{item}</span>
                    <button
                      type="button"
                      onClick={() => removeExclusion(item)}
                      className="no-print text-[12px] text-ink-2 hover:text-missing-ink"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-ink-2">
                No exclusions added yet. Add clear boundaries below to prevent scope creep.
              </p>
            )}
            <div className="no-print flex flex-wrap items-center gap-1.5 pt-1">
              {PRESET_EXCLUSIONS.filter((p) => !exclusions.includes(p)).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => addExclusion(preset)}
                  className="rounded-sm border border-rule bg-paper px-2 py-1 text-[12px] text-ink-2 transition-colors duration-120 hover:border-ink hover:text-ink"
                >
                  + {preset}
                </button>
              ))}
            </div>
            <div className="no-print flex items-center gap-2 pt-1">
              <label htmlFor="custom-exclusion-input" className="sr-only">
                Add custom exclusion
              </label>
              <input
                id="custom-exclusion-input"
                type="text"
                value={customExclusion}
                onChange={(e) => setCustomExclusion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addExclusion(customExclusion);
                    setCustomExclusion('');
                  }
                }}
                placeholder="Add custom out-of-scope boundary…"
                className="flex-1 rounded-sm border border-rule bg-paper px-2.5 py-1 text-[13px] text-ink placeholder:text-ink-2"
              />
              <button
                type="button"
                disabled={!customExclusion.trim()}
                onClick={() => {
                  addExclusion(customExclusion);
                  setCustomExclusion('');
                }}
                className="rounded-sm border border-rule bg-sheet px-3 py-1 text-[13px] text-ink hover:border-ink disabled:opacity-50"
              >
                Add
              </button>
            </div>
          </section>
        </div>

        <div className="border-t border-rule bg-paper p-5">
          <div className="mb-2.5 flex items-baseline justify-between gap-2">
            <h4 className="text-[12px] font-semibold uppercase tracking-wider text-missing-ink">
              To be confirmed
            </h4>
            <span className="text-[12px] tabular-nums text-ink-2">
              {brief.compiled.toBeConfirmed.length} open
            </span>
          </div>
          {brief.compiled.toBeConfirmed.length === 0 ? (
            <p className="text-[14px] text-ink-2">No unresolved items.</p>
          ) : (
            <ul className="divide-y divide-rule border border-dashed border-rule bg-sheet px-4">
              {brief.compiled.toBeConfirmed.map((entry, index) => {
                const cleanTitle = entry.text.replace(/\s*—\s*To be confirmed$/, '');
                const badgeClass =
                  entry.status === ITEM_STATUS.UNCLEAR
                    ? 'bg-unclear-tint text-unclear-ink'
                    : 'bg-missing-tint text-missing-ink';

                return (
                  <li
                    key={`${entry.dimension}-${index}`}
                    className="flex flex-wrap items-center justify-between gap-2 py-2 text-[14px]"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-sm px-1.5 py-0.5 text-[12px] font-medium ${badgeClass}`}
                      >
                        To be confirmed
                      </span>
                      <span className="text-ink">{cleanTitle}</span>
                    </div>
                    {entry.quoteText ? (
                      <span className="font-serif italic text-ink-2">“{entry.quoteText}”</span>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </article>

      <section className="border border-rule bg-sheet">
        <div className="flex items-center justify-between border-b border-rule px-5 py-2.5">
          <h4 className="text-[13px] font-semibold uppercase tracking-wide text-ink">
            Deliverables & requirements checklist
          </h4>
          <span className="text-[13px] tabular-nums text-ink-2">
            {confirmedChecklistCount} / {brief.compiled.checklist.length} confirmed
          </span>
        </div>
        <ul className="divide-y divide-rule px-5 text-[14px]">
          {brief.compiled.checklist.map((row, idx) => (
            <li
              key={`${row.label}-${idx}`}
              className="flex items-baseline justify-between gap-3 py-2"
            >
              <div className="flex items-center gap-2.5">
                <StatusGlyph
                  status={row.status === 'confirmed' ? ITEM_STATUS.CONFIRMED : ITEM_STATUS.MISSING}
                  showLabel={false}
                />
                <span
                  className={row.status === 'confirmed' ? 'font-medium text-ink' : 'text-ink-2'}
                >
                  {row.label}
                </span>
              </div>
              {row.quoteText ? (
                <span className="font-serif italic text-ink-2">“{row.quoteText}”</span>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
