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
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="border border-rule bg-sheet">
        <div className="flex items-center justify-between border-b border-rule bg-paper px-4 py-2.5">
          <label
            htmlFor="client-request-input"
            className="text-[13px] font-medium uppercase tracking-wide text-ink-2"
          >
            Client message
          </label>
          <span
            id="request-counter"
            className={`font-mono text-[13px] ${tooLong ? 'font-medium text-missing-ink' : 'text-ink-2'}`}
          >
            {charCount.toLocaleString()} / {MAX_REQUEST_CHARS.toLocaleString()}
          </span>
        </div>

        <div className="p-4 sm:p-5">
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

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule bg-paper px-4 py-3">
          <span id="request-hint" className="text-[13px] text-ink-2">
            {tooLong
              ? `Shorten the request by ${charCount - MAX_REQUEST_CHARS} characters to continue.`
              : trimmedEmpty
                ? 'Paste a message above or select an example below.'
                : 'Ctrl/Cmd + Enter to review'}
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
        <div className="flex items-baseline justify-between">
          <h2
            id="examples-heading"
            className="text-[13px] font-medium uppercase tracking-wide text-ink-2"
          >
            Example requests (sample text, analysed live)
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {EXAMPLE_REQUESTS.map((example, index) => (
            <button
              key={example.id}
              type="button"
              disabled={submitting}
              onClick={() => handleExampleClick(example.text)}
              className="group flex flex-col justify-between rounded-sm border border-rule bg-sheet p-4 text-left transition-colors duration-120 hover:border-ink disabled:opacity-60"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-semibold text-ink">{example.title}</span>
                  <span className="font-mono text-[12px] text-ink-2">0{index + 1}</span>
                </div>
                <p className="mt-2 line-clamp-3 font-serif text-[14px] leading-relaxed text-ink-2">
                  “{example.text}”
                </p>
              </div>
              <span className="mt-3 text-[13px] font-medium text-confirmed-ink group-hover:underline">
                Analyse example →
              </span>
            </button>
          ))}
        </div>
      </section>
    </form>
  );
}
