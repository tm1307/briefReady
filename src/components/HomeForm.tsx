'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { EXAMPLE_REQUESTS } from '@/content/examples';
import { MAX_REQUEST_CHARS } from '@/lib/analysis/constants';

export function HomeForm() {
  const router = useRouter();
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const charCount = text.length;
  const trimmedEmpty = text.trim().length === 0;
  const tooLong = charCount > MAX_REQUEST_CHARS;
  const disabled = submitting || trimmedEmpty || tooLong;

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

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="border border-rule bg-sheet p-4 sm:p-5">
        <label htmlFor="client-request-input" className="sr-only">
          Client request text
        </label>
        <textarea
          id="client-request-input"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (errorMessage) setErrorMessage(null);
          }}
          onKeyDown={handleKeyDown}
          rows={8}
          placeholder="Paste the message exactly as the client sent it."
          aria-describedby="request-counter request-hint"
          className="w-full resize-y border-0 bg-transparent font-serif text-[17px] leading-[1.65] text-ink placeholder:text-ink-2 focus:outline-none"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-3">
          <div className="flex flex-wrap items-center gap-3 text-[13px]">
            <span
              id="request-counter"
              className={`font-mono ${tooLong ? 'font-medium text-missing-ink' : 'text-ink-2'}`}
            >
              {charCount.toLocaleString()} / {MAX_REQUEST_CHARS.toLocaleString()} chars
            </span>
            <span id="request-hint" className="text-ink-2">
              {tooLong
                ? `Shorten the request by ${charCount - MAX_REQUEST_CHARS} characters to continue.`
                : trimmedEmpty
                  ? 'Paste a message or pick an example below.'
                  : 'Press Ctrl/Cmd + Enter to review.'}
            </span>
          </div>

          <button
            type="submit"
            disabled={disabled}
            className="rounded-sm border border-ink bg-ink px-4 py-2 text-[15px] font-medium text-sheet transition-colors duration-120 hover:bg-ink-2 disabled:cursor-not-allowed disabled:border-rule disabled:bg-paper disabled:text-ink-2"
          >
            {submitting ? 'Reviewing…' : 'Review request'}
          </button>
        </div>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 border border-missing-ink bg-missing-tint px-3 py-2 text-[14px] text-missing-ink"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => void submitText(text)}
            className="rounded-sm border border-missing-ink px-2.5 py-1 text-[13px] font-medium transition-colors duration-120 hover:bg-sheet"
          >
            Retry
          </button>
        </div>
      ) : null}

      <section aria-labelledby="examples-heading" className="space-y-2 pt-2">
        <h2 id="examples-heading" className="text-[13px] font-medium text-ink-2">
          Example requests (sample text, analysed live)
        </h2>
        <div className="grid gap-2 sm:grid-cols-3">
          {EXAMPLE_REQUESTS.map((example) => (
            <button
              key={example.id}
              type="button"
              disabled={submitting}
              onClick={() => handleExampleClick(example.text)}
              className="rounded-sm border border-rule bg-sheet p-3 text-left transition-colors duration-120 hover:border-ink disabled:opacity-60"
            >
              <div className="text-[14px] font-medium text-ink">{example.title}</div>
              <p className="mt-1 line-clamp-3 font-serif text-[14px] leading-snug text-ink-2">
                {example.text}
              </p>
            </button>
          ))}
        </div>
      </section>
    </form>
  );
}
