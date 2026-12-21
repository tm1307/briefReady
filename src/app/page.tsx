import Link from 'next/link';
import { HomeForm } from '@/components/HomeForm';
import { StatusGlyph } from '@/components/StatusGlyph';
import { ITEM_STATUS } from '@/lib/analysis/constants';

export default function HomePage() {
  return (
    <>
      <header className="border-b border-rule bg-paper">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-baseline gap-3">
            <Link href="/" className="font-serif text-[22px] font-semibold tracking-tight text-ink">
              BriefReady
            </Link>
            <span className="hidden text-[13px] text-ink-2 sm:inline">
              Client Request Proofreader
            </span>
          </div>
          <Link
            href="/accuracy"
            className="rounded-sm border border-rule bg-sheet px-3 py-1 text-[13px] text-ink-2 transition-colors duration-120 hover:border-ink hover:text-ink"
          >
            Eval report
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="space-y-8">
          <div className="max-w-3xl space-y-2">
            <h1 className="font-serif text-[28px] font-medium leading-[1.2] text-ink">
              Turn a vague client message into a quote-verified project brief.
            </h1>
            <p className="text-[15px] leading-relaxed text-ink-2">
              Every confirmed requirement and unclear phrase links to an exact character span in the
              client’s words. Anything unstated stays marked To be confirmed.
            </p>
          </div>

          <HomeForm />

          <section
            aria-label="Status legend"
            className="grid divide-y divide-rule border border-rule bg-sheet sm:grid-cols-3 sm:divide-x sm:divide-y-0"
          >
            <div className="space-y-1.5 border-l-2 border-confirmed-ink p-4">
              <StatusGlyph status={ITEM_STATUS.CONFIRMED} />
              <p className="text-[14px] leading-snug text-ink-2">
                Stated explicitly by the client and anchored to an exact quote span.
              </p>
            </div>
            <div className="space-y-1.5 border-l-2 border-unclear-ink p-4 sm:border-l-0">
              <StatusGlyph status={ITEM_STATUS.UNCLEAR} />
              <p className="text-[14px] leading-snug text-ink-2">
                Mentioned in the request, but vague, hedged, or open to interpretation.
              </p>
            </div>
            <div className="space-y-1.5 border-l-2 border-missing-ink p-4 sm:border-l-0">
              <StatusGlyph status={ITEM_STATUS.MISSING} />
              <p className="text-[14px] leading-snug text-ink-2">
                Never stated in the message; carries no quote and generates a client question.
              </p>
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-rule bg-paper">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-[13px] text-ink-2 sm:px-6">
          <span>Anyone with this link can open this draft.</span>
          <span>No sign-in required · Drafts can be deleted anytime</span>
        </div>
      </footer>
    </>
  );
}
