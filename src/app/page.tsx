import Link from 'next/link';
import { HomeForm } from '@/components/HomeForm';
import { StatusGlyph } from '@/components/StatusGlyph';
import { ITEM_STATUS } from '@/lib/analysis/constants';

export default function HomePage() {
  return (
    <>
      <header className="border-b border-rule bg-paper">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="font-serif text-[22px] font-semibold tracking-tight text-ink">
            BriefReady
          </Link>
          <Link
            href="/accuracy"
            className="text-[13px] text-ink-2 underline decoration-rule underline-offset-4 transition-colors duration-120 hover:text-ink"
          >
            Eval report
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="space-y-6">
          <div>
            <h1 className="font-serif text-[28px] font-medium leading-tight text-ink">
              Turn a vague client message into a verified project brief.
            </h1>
            <p className="mt-2 text-[15px] text-ink-2">
              Every confirmed requirement and unclear phrase is anchored to an exact quote from the
              original request; unresolved gaps stay marked To be confirmed.
            </p>
          </div>

          <HomeForm />

          <section
            aria-label="Status legend"
            className="space-y-2 border-t border-rule pt-5 text-[14px] text-ink-2"
          >
            <div className="flex items-start gap-3">
              <StatusGlyph status={ITEM_STATUS.CONFIRMED} />
              <span>Said explicitly by the client, anchored to an exact quote span.</span>
            </div>
            <div className="flex items-start gap-3">
              <StatusGlyph status={ITEM_STATUS.UNCLEAR} />
              <span>Said in the request, but vague, hedged, or open to more than one reading.</span>
            </div>
            <div className="flex items-start gap-3">
              <StatusGlyph status={ITEM_STATUS.MISSING} />
              <span>
                Never stated in the request, so it carries no quote and needs a client answer.
              </span>
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-rule bg-paper">
        <div className="mx-auto max-w-4xl px-4 py-4 text-[13px] text-ink-2 sm:px-6">
          Anyone with this link can open this draft.
        </div>
      </footer>
    </>
  );
}
