import { describe, expect, it } from 'vitest';
import gold from '../../eval/gold.json';
import { evaluateGoldSet, type GoldCase } from '../../eval/evaluate';

describe('Gold evaluation invariants', () => {
  it('produces zero unsupported Confirmed items across the 16-case gold set', () => {
    const report = evaluateGoldSet(gold as GoldCase[]);
    expect(report.caseCount).toBeGreaterThanOrEqual(15);
    expect(report.unsupportedConfirmedCount).toBe(0);
    expect(report.confirmedPrecision).toBeGreaterThan(0.9);
    expect(report.missingRecall).toBe(1);
  });
});
