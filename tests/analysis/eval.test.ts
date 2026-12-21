import { describe, expect, it } from 'vitest';
import gold from '../../eval/gold.json';
import { evaluateGoldSet, type GoldCase } from '../../eval/evaluate';

describe('Gold evaluation invariants', () => {
  it('produces zero Confirmed items whose quote is missing from the source text', () => {
    const report = evaluateGoldSet(gold as GoldCase[]);
    expect(report.caseCount).toBeGreaterThanOrEqual(15);
    expect(report.mismatchedQuoteCount).toBe(0);
    expect(report.confirmedPrecision).toBeGreaterThan(0.9);
  });
});
