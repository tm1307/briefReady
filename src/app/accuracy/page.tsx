import Link from 'next/link';
import { BrandMark } from '@/components/BrandMark';
import latestReport from '../../../eval/latest-report.json';
import type { EvalReport } from '../../../eval/evaluate';

function formatPct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export default function AccuracyPage() {
  const report = latestReport as EvalReport;

  return (
    <>
      <header className="border-b border-ink bg-ink text-sheet">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <BrandMark inverted />
            <Link
              href="/"
              className="font-serif text-[22px] font-semibold tracking-tight text-sheet"
            >
              BriefReady
            </Link>
          </div>
          <Link
            href="/"
            className="rounded-sm border border-sheet bg-sheet px-3 py-1.5 text-[13px] font-medium text-ink transition-colors duration-120 hover:bg-paper"
          >
            New request
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        <div className="space-y-1.5">
          <h1 className="font-serif text-[28px] font-medium text-ink">Evaluation report</h1>
          <p className="text-[15px] text-ink-2">{report.datasetNote}</p>
          <p className="text-[13px] tabular-nums text-ink-2">Generated: {report.generatedAt}</p>
        </div>

        <section aria-label="Summary metrics" className="border border-rule bg-sheet">
          <div className="grid grid-cols-2 divide-x divide-y divide-rule lg:grid-cols-4 lg:divide-y-0">
            <div className="p-4">
              <div className="text-[13px] text-ink-2">Confirmed precision</div>
              <div className="mt-1 text-[22px] font-semibold tabular-nums text-ink">
                {formatPct(report.confirmedPrecision)}
              </div>
              <div className="text-[13px] tabular-nums text-ink-2">
                {report.totals.confirmedMatched} / {report.totals.confirmedPredicted}
              </div>
            </div>

            <div className="p-4">
              <div className="text-[13px] text-ink-2">Unclear recall</div>
              <div className="mt-1 text-[22px] font-semibold tabular-nums text-ink">
                {formatPct(report.unclearRecall)}
              </div>
              <div className="text-[13px] tabular-nums text-ink-2">
                {report.totals.unclearMatched} / {report.totals.unclearExpected}
              </div>
            </div>

            <div className="p-4">
              <div className="text-[13px] text-ink-2">Missing precision</div>
              <div className="mt-1 text-[22px] font-semibold tabular-nums text-ink">
                {formatPct(report.missingPrecision)}
              </div>
              <div className="text-[13px] tabular-nums text-ink-2">
                {report.totals.missingMatched} / {report.totals.missingPredicted}
              </div>
            </div>

            <div className="p-4">
              <div className="text-[13px] text-ink-2">Missing recall</div>
              <div className="mt-1 text-[22px] font-semibold tabular-nums text-ink">
                {formatPct(report.missingRecall)}
              </div>
              <div className="text-[13px] tabular-nums text-ink-2">
                {report.totals.missingMatched} / {report.totals.missingExpected}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rule bg-paper px-4 py-2.5 text-[14px]">
            <span className="text-ink-2">
              Confirmed items with a quote that is not in the source text:
            </span>
            <span className="rounded-sm bg-confirmed-tint px-2 py-0.5 font-semibold tabular-nums text-confirmed-ink">
              {report.mismatchedQuoteCount} (guaranteed by span verifier)
            </span>
          </div>
        </section>

        <section className="border border-rule bg-sheet">
          <div className="flex items-center justify-between border-b border-rule bg-paper px-4 py-2.5">
            <h2 className="text-[15px] font-semibold text-ink">Per-request breakdown</h2>
            <span className="text-[13px] tabular-nums text-ink-2">{report.caseCount} cases</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[14px]">
              <thead>
                <tr className="border-b border-rule bg-paper text-[13px] text-ink-2">
                  <th className="px-4 py-2.5 font-medium">Case</th>
                  <th className="whitespace-nowrap px-4 py-2.5 font-medium">Confirmed</th>
                  <th className="whitespace-nowrap px-4 py-2.5 font-medium">Unclear</th>
                  <th className="whitespace-nowrap px-4 py-2.5 font-medium">Missing</th>
                  <th className="px-4 py-2.5 font-medium">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {report.cases.map((c) => {
                  const notes: string[] = [];
                  if (c.missedConfirmed.length > 0) {
                    notes.push(`Missed confirmed: ${c.missedConfirmed.join(', ')}`);
                  }
                  if (c.extraConfirmed.length > 0) {
                    notes.push(`Extra confirmed: ${c.extraConfirmed.join(', ')}`);
                  }
                  if (c.missedUnclear.length > 0) {
                    notes.push(`Missed unclear: ${c.missedUnclear.join(', ')}`);
                  }
                  if (c.extraMissingSlots.length > 0) {
                    notes.push(`False-missing: ${c.extraMissingSlots.join(', ')}`);
                  }
                  if (c.missedMissingSlots.length > 0) {
                    notes.push(`Missed slots: ${c.missedMissingSlots.join(', ')}`);
                  }

                  return (
                    <tr key={c.id}>
                      <td className="px-4 py-2.5 font-medium text-ink">
                        <span className="mr-1.5 text-[13px] tabular-nums text-ink-2">{c.id}</span>
                        {c.title}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-[13px] tabular-nums">
                        {c.confirmedMatched}/{c.confirmedExpected}
                        {c.confirmedPredicted !== c.confirmedExpected
                          ? ` (${c.confirmedPredicted} pred)`
                          : ''}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-[13px] tabular-nums">
                        {c.unclearMatched}/{c.unclearExpected}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-[13px] tabular-nums">
                        {c.missingMatched}/{c.missingExpected}
                        {c.missingPredicted !== c.missingExpected
                          ? ` (${c.missingPredicted} pred)`
                          : ''}
                      </td>
                      <td className="px-4 py-2.5 text-[13px]">
                        {notes.length === 0 ? (
                          <span className="inline-block whitespace-nowrap rounded-sm bg-confirmed-tint px-2 py-0.5 font-medium text-confirmed-ink">
                            Exact match
                          </span>
                        ) : (
                          <span className="inline-block rounded-sm bg-unclear-tint px-2 py-0.5 text-unclear-ink">
                            {notes.join(' · ')}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </>
  );
}
