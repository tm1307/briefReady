import fs from 'node:fs';
import path from 'node:path';
import { evaluateGoldSet, type GoldCase } from './evaluate';

function pct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function main() {
  const goldPath = path.resolve(process.cwd(), 'eval/gold.json');
  const reportPath = path.resolve(process.cwd(), 'eval/latest-report.json');
  const gold = JSON.parse(fs.readFileSync(goldPath, 'utf8')) as GoldCase[];
  const report = evaluateGoldSet(gold);

  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

  process.stdout.write(`BriefReady Eval (${report.caseCount} team-written cases)\n`);
  process.stdout.write(
    `Confirmed precision: ${pct(report.confirmedPrecision)} (${report.totals.confirmedMatched}/${report.totals.confirmedPredicted})\n`,
  );
  process.stdout.write(
    `Confirmed recall:    ${pct(report.confirmedRecall)} (${report.totals.confirmedMatched}/${report.totals.confirmedExpected})\n`,
  );
  process.stdout.write(
    `Unclear recall:      ${pct(report.unclearRecall)} (${report.totals.unclearMatched}/${report.totals.unclearExpected})\n`,
  );
  process.stdout.write(
    `Missing precision:   ${pct(report.missingPrecision)} (${report.totals.missingMatched}/${report.totals.missingPredicted})\n`,
  );
  process.stdout.write(
    `Missing recall:      ${pct(report.missingRecall)} (${report.totals.missingMatched}/${report.totals.missingExpected})\n`,
  );
  process.stdout.write(
    `Confirmed items with a quote not in the text: ${report.mismatchedQuoteCount}\n\n`,
  );

  for (const c of report.cases) {
    const issues: string[] = [];
    if (c.missedConfirmed.length > 0)
      issues.push(`missedConfirmed=[${c.missedConfirmed.join(', ')}]`);
    if (c.extraConfirmed.length > 0) issues.push(`extraConfirmed=[${c.extraConfirmed.join(', ')}]`);
    if (c.missedUnclear.length > 0) issues.push(`missedUnclear=[${c.missedUnclear.join(', ')}]`);
    if (c.missedMissingSlots.length > 0) {
      issues.push(`missedMissing=[${c.missedMissingSlots.join(', ')}]`);
    }
    if (c.extraMissingSlots.length > 0) {
      issues.push(`extraMissing=[${c.extraMissingSlots.join(', ')}]`);
    }
    const status = issues.length === 0 ? 'PASS' : `DIFF ${issues.join(' | ')}`;
    process.stdout.write(`${c.id} (${c.title}): ${status}\n`);
  }
}

main();
