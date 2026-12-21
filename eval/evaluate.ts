import { analyzeText, ITEM_STATUS } from '@/lib/analysis';

export interface GoldConfirmedExpectation {
  quoteText: string;
  category?: string;
}

export interface GoldUnclearExpectation {
  quoteText: string;
  dimension?: string;
}

export interface GoldCase {
  id: string;
  title: string;
  text: string;
  expectedConfirmed: GoldConfirmedExpectation[];
  expectedUnclear: GoldUnclearExpectation[];
  expectedMissingSlots: string[];
}

export interface CaseEvalSummary {
  id: string;
  title: string;
  confirmedMatched: number;
  confirmedExpected: number;
  confirmedPredicted: number;
  unclearMatched: number;
  unclearExpected: number;
  missingMatched: number;
  missingPredicted: number;
  missingExpected: number;
  mismatchedQuoteCount: number;
  missedConfirmed: string[];
  extraConfirmed: string[];
  missedUnclear: string[];
  missedMissingSlots: string[];
  extraMissingSlots: string[];
}

export interface EvalReport {
  generatedAt: string;
  datasetNote: string;
  caseCount: number;
  confirmedPrecision: number;
  confirmedRecall: number;
  unclearRecall: number;
  missingPrecision: number;
  missingRecall: number;
  mismatchedQuoteCount: number;
  totals: {
    confirmedMatched: number;
    confirmedPredicted: number;
    confirmedExpected: number;
    unclearMatched: number;
    unclearExpected: number;
    missingMatched: number;
    missingPredicted: number;
    missingExpected: number;
  };
  cases: CaseEvalSummary[];
}

function norm(value: string): string {
  return value.trim().toLowerCase();
}

export function evaluateGoldSet(goldCases: readonly GoldCase[]): EvalReport {
  let confirmedMatched = 0;
  let confirmedPredicted = 0;
  let confirmedExpected = 0;
  let unclearMatched = 0;
  let unclearExpected = 0;
  let missingMatched = 0;
  let missingPredicted = 0;
  let missingExpected = 0;
  let mismatchedQuoteCount = 0;

  const cases: CaseEvalSummary[] = [];

  for (const testCase of goldCases) {
    const out = analyzeText(testCase.text);
    const predConfirmed = out.verified.filter((v) => v.status === ITEM_STATUS.CONFIRMED);
    const predUnclear = out.verified.filter((v) => v.status === ITEM_STATUS.UNCLEAR);
    const predMissingSlots = new Set(out.missing.map((m) => m.slotId));
    const expectedMissingSet = new Set(testCase.expectedMissingSlots);

    let caseMismatchedQuotes = 0;
    for (const item of predConfirmed) {
      if (
        item.quoteText.length === 0 ||
        testCase.text.slice(item.quoteStart, item.quoteEnd) !== item.quoteText
      ) {
        caseMismatchedQuotes += 1;
      }
    }
    mismatchedQuoteCount += caseMismatchedQuotes;

    const matchedPredIdx = new Set<number>();
    const missedConfirmed: string[] = [];
    let caseConfirmedMatched = 0;

    for (const exp of testCase.expectedConfirmed) {
      const foundIdx = predConfirmed.findIndex(
        (p, idx) =>
          !matchedPredIdx.has(idx) &&
          norm(p.quoteText) === norm(exp.quoteText) &&
          (!exp.category || p.category === exp.category),
      );
      if (foundIdx >= 0) {
        matchedPredIdx.add(foundIdx);
        caseConfirmedMatched += 1;
      } else {
        missedConfirmed.push(exp.quoteText);
      }
    }

    const extraConfirmed = predConfirmed
      .filter((_, idx) => !matchedPredIdx.has(idx))
      .map((p) => p.quoteText);

    const missedUnclear: string[] = [];
    let caseUnclearMatched = 0;
    for (const exp of testCase.expectedUnclear) {
      const found = predUnclear.some(
        (p) =>
          norm(p.quoteText) === norm(exp.quoteText) &&
          (!exp.dimension || p.dimension === exp.dimension),
      );
      if (found) {
        caseUnclearMatched += 1;
      } else {
        missedUnclear.push(exp.quoteText);
      }
    }

    const missedMissingSlots: string[] = [];
    let caseMissingMatched = 0;
    for (const slotId of testCase.expectedMissingSlots) {
      if (predMissingSlots.has(slotId)) {
        caseMissingMatched += 1;
      } else {
        missedMissingSlots.push(slotId);
      }
    }

    const extraMissingSlots: string[] = [];
    for (const slotId of predMissingSlots) {
      if (!expectedMissingSet.has(slotId)) {
        extraMissingSlots.push(slotId);
      }
    }

    confirmedMatched += caseConfirmedMatched;
    confirmedPredicted += predConfirmed.length;
    confirmedExpected += testCase.expectedConfirmed.length;
    unclearMatched += caseUnclearMatched;
    unclearExpected += testCase.expectedUnclear.length;
    missingMatched += caseMissingMatched;
    missingPredicted += predMissingSlots.size;
    missingExpected += testCase.expectedMissingSlots.length;

    cases.push({
      id: testCase.id,
      title: testCase.title,
      confirmedMatched: caseConfirmedMatched,
      confirmedExpected: testCase.expectedConfirmed.length,
      confirmedPredicted: predConfirmed.length,
      unclearMatched: caseUnclearMatched,
      unclearExpected: testCase.expectedUnclear.length,
      missingMatched: caseMissingMatched,
      missingPredicted: predMissingSlots.size,
      missingExpected: testCase.expectedMissingSlots.length,
      mismatchedQuoteCount: caseMismatchedQuotes,
      missedConfirmed,
      extraConfirmed,
      missedUnclear,
      missedMissingSlots,
      extraMissingSlots,
    });
  }

  return {
    generatedAt: new Date().toISOString(),
    datasetNote:
      '18 hand-labelled requests written by the team for Round 2 evaluation (not collected from live users). Includes known failure cases.',
    caseCount: goldCases.length,
    confirmedPrecision: confirmedPredicted > 0 ? confirmedMatched / confirmedPredicted : 1,
    confirmedRecall: confirmedExpected > 0 ? confirmedMatched / confirmedExpected : 1,
    unclearRecall: unclearExpected > 0 ? unclearMatched / unclearExpected : 1,
    missingPrecision: missingPredicted > 0 ? missingMatched / missingPredicted : 1,
    missingRecall: missingExpected > 0 ? missingMatched / missingExpected : 1,
    mismatchedQuoteCount,
    totals: {
      confirmedMatched,
      confirmedPredicted,
      confirmedExpected,
      unclearMatched,
      unclearExpected,
      missingMatched,
      missingPredicted,
      missingExpected,
    },
    cases,
  };
}
