import Link from 'next/link';
import { BrandMark } from '@/components/BrandMark';
import { HomeForm } from '@/components/HomeForm';
import { StatusGlyph } from '@/components/StatusGlyph';
import { ITEM_STATUS } from '@/lib/analysis/constants';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ text?: string }>;
}) {
  const params = await searchParams;
  const initialText = typeof params.text === 'string' ? params.text : '';

  return (
    <>
      <header className="border-b border-ink bg-ink text-sheet">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandMark inverted />
            <Link
              href="/"
              className="font-serif text-[22px] font-semibold tracking-tight text-sheet"
            >
              BriefReady
            </Link>
            <span className="hidden border-l border-ink-2 pl-3 text-[13px] text-rule sm:inline">
              Quote-verified brief builder
            </span>
          </div>
          <Link
            href="/accuracy"
            className="rounded-sm border border-ink-2 bg-ink px-3 py-1.5 text-[13px] font-medium text-sheet transition-colors duration-120 hover:border-sheet"
          >
            Eval report
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="space-y-7">
          <div className="space-y-4">
            <div className="max-w-3xl space-y-2">
              <h1 className="font-serif text-[28px] font-medium leading-[1.18] tracking-tight text-ink">
                Turn a vague client message into a quote-verified brief.
              </h1>
              <p className="text-[15px] leading-relaxed text-ink-2">
                Separate confirmed requirements from vague wording, exclusions, and missing
                decisions. Every confirmed item points to an exact span in the client’s message.
              </p>
            </div>

            <section
              aria-label="Status legend"
              className="grid divide-y divide-rule border border-rule bg-sheet sm:grid-cols-3 sm:divide-x sm:divide-y-0"
            >
              <div className="flex items-start gap-3 p-3.5">
                <StatusGlyph status={ITEM_STATUS.CONFIRMED} />
                <p className="text-[13px] leading-snug text-ink-2">
                  Stated explicitly, linked to an exact character span.
                </p>
              </div>
              <div className="flex items-start gap-3 p-3.5">
                <StatusGlyph status={ITEM_STATUS.UNCLEAR} />
                <p className="text-[13px] leading-snug text-ink-2">
                  Vague, hedged, or open to more than one reading.
                </p>
              </div>
              <div className="flex items-start gap-3 p-3.5">
                <StatusGlyph status={ITEM_STATUS.MISSING} />
                <p className="text-[13px] leading-snug text-ink-2">
                  Never stated; generates a prioritised client question.
                </p>
              </div>
            </section>
          </div>

          <HomeForm initialText={initialText} />
        </div>
      </main>
    </>
  );
}
