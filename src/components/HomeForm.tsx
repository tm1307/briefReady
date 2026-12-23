'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import { EXAMPLE_REQUESTS } from '@/content/examples';
import { analyzeText, ITEM_STATUS, MAX_REQUEST_CHARS } from '@/lib/analysis';
import {
  readRecentDrafts,
  removeRecentDraft,
  saveRecentDraft,
  type RecentDraft,
} from '@/lib/recent-drafts';

export function HomeForm({ initialText = '' }: { initialText?: string }) {
  const router = useRouter();
  const [text, setText] = useState(initialText);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [recentDrafts, setRecentDrafts] = useState<RecentDraft[]>([]);

  useEffect(() => {
    setRecentDrafts(readRecentDrafts());
  }, []);

  useEffect(() => {
    if (initialText) setText(initialText);
  }, [initialText]);

  const charCount = text.length;
  const trimmedEmpty = text.trim().length === 0;
  const tooLong = charCount > MAX_REQUEST_CHARS;
  const disabled = submitting || trimmedEmpty || tooLong;

  const livePreview = useMemo(() => {
    if (trimmedEmpty || tooLong) return null;
    const out = analyzeText(text);
    return {
      confirmed: out.verified.filter((i) => i.status === ITEM_STATUS.CONFIRMED).length,
      unclear: out.verified.filter((i) => i.status === ITEM_STATUS.UNCLEAR).length,
      missing: out.missing.length,
    };
  }, [text, trimmedEmpty, tooLong]);

  async function submitText(rawText: string) {
    if (submitting || rawText.trim().length === 0 || rawText.length > MAX_REQUEST_CHARS) {
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/briefs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: rawText }),
      });

      const payload = (await response.json()) as {
        brief?: { slug: string };
        error?: { message?: string };
      };

      if (!response.ok || !payload.brief?.slug) {
        setErrorMessage(payload.error?.message ?? 'Could not review this request. Please retry.');
        setSubmitting(false);
        return;
      }

      saveRecentDraft(payload.brief.slug, rawText);
      router.push(`/b/${payload.brief.slug}`);
    } catch {
      setErrorMessage('Network error while saving the draft. Your text is still here — retry.');
      setSubmitting(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitText(text);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      void submitText(text);
    }
  }

  function handleExampleClick(exampleText: string) {
    setText(exampleText);
    setErrorMessage(null);
    void submitText(exampleText);
  }

  function handleDismissRecent(slug: string) {
    removeRecentDraft(slug);
    setRecentDrafts(readRecentDrafts());
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-7">
      <div className="border border-ink bg-sheet">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule px-4 py-2.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-ink" aria-hidden="true" />
            <label
              htmlFor="client-request-input"
              className="text-[13px] font-semibold uppercase tracking-wide text-ink"
            >
              Client message
            </label>
          </div>
          <div className="flex items-center gap-3">
            {text.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setText('');
                  setErrorMessage(null);
                }}
                className="text-[13px] text-ink-2 underline decoration-rule underline-offset-2 hover:text-ink"
              >
                Clear
              </button>
            ) : null}
            <span
              id="request-counter"
              className={`text-[13px] tabular-nums ${
                tooLong ? 'font-medium text-missing-ink' : 'text-ink-2'
              }`}
            >
              {charCount.toLocaleString()} / {MAX_REQUEST_CHARS.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="p-4 sm:p-6">
          <textarea
            id="client-request-input"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
            onKeyDown={handleKeyDown}
            rows={7}
            placeholder="Paste the message exactly as the client sent it."
            aria-describedby="request-counter request-hint"
            className="min-h-[190px] w-full resize-y border-0 bg-transparent font-serif text-[17px] leading-[1.65] text-ink placeholder:text-ink-2 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule bg-paper px-4 py-3 sm:px-5">
          <span id="request-hint" className="text-[13px] text-ink-2">
            {tooLong ? (
              `Shorten the request by ${charCount - MAX_REQUEST_CHARS} characters to continue.`
            ) : livePreview ? (
              <span className="tabular-nums">
                Live scan:{' '}
                <strong className="text-confirmed-ink">{livePreview.confirmed} confirmed</strong> ·{' '}
                <strong className="text-unclear-ink">{livePreview.unclear} unclear</strong> ·{' '}
                <strong className="text-missing-ink">{livePreview.missing} missing</strong>
              </span>
            ) : (
              'Supports raw WhatsApp exports, emails, and multi-line briefs.'
            )}
          </span>

          <button
            type="submit"
            disabled={disabled}
            className="rounded-sm border border-ink bg-ink px-5 py-2 text-[15px] font-medium text-sheet transition-colors duration-120 hover:bg-ink-2 disabled:cursor-not-allowed disabled:border-rule disabled:bg-sheet disabled:text-ink-2"
          >
            {submitting ? 'Reviewing…' : 'Review request'}
          </button>
        </div>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 border border-missing-ink bg-missing-tint px-4 py-2.5 text-[14px] text-missing-ink"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => void submitText(text)}
            className="rounded-sm border border-missing-ink bg-sheet px-3 py-1 text-[13px] font-medium transition-colors duration-120 hover:bg-paper"
          >
            Retry
          </button>
        </div>
      ) : null}

      <section aria-labelledby="examples-heading" className="space-y-2.5">
        <h2
          id="examples-heading"
          className="text-[13px] font-medium uppercase tracking-wide text-ink-2"
        >
          Example requests (sample text, analysed live)
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {EXAMPLE_REQUESTS.map((example, index) => (
            <button
              key={example.id}
              type="button"
              disabled={submitting}
              onClick={() => handleExampleClick(example.text)}
              className="group flex flex-col justify-between rounded-sm border border-rule border-l-2 border-l-ink bg-sheet p-4 text-left transition-colors duration-120 hover:border-ink disabled:opacity-60"
            >
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[15px] font-semibold text-ink">{example.title}</span>
                  <span className="text-[12px] tabular-nums text-ink-2">0{index + 1}</span>
                </div>
                <p className="mt-2 line-clamp-3 font-serif text-[14px] leading-relaxed text-ink-2">
                  “{example.text}”
                </p>
              </div>
              <span className="mt-3 text-[13px] font-medium text-confirmed-ink group-hover:underline">
                Review live →
              </span>
            </button>
          ))}
        </div>
      </section>

      {recentDrafts.length > 0 ? (
        <section aria-labelledby="recent-drafts-heading" className="space-y-2.5">
          <h2
            id="recent-drafts-heading"
            className="text-[13px] font-medium uppercase tracking-wide text-ink-2"
          >
            Recent drafts on this browser
          </h2>
          <ul className="divide-y divide-rule border border-rule bg-sheet">
            {recentDrafts.map((draft) => (
              <li key={draft.slug} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <Link
                  href={`/b/${draft.slug}`}
                  className="min-w-0 flex-1 truncate font-serif text-[15px] text-ink hover:underline"
                >
                  “{draft.preview}”
                </Link>
                <div className="flex shrink-0 items-center gap-3 text-[13px]">
                  <Link
                    href={`/b/${draft.slug}`}
                    className="font-medium text-confirmed-ink hover:underline"
                  >
                    Open →
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDismissRecent(draft.slug)}
                    className="text-ink-2 hover:text-ink"
                  >
                    Dismiss
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </form>
  );
}
