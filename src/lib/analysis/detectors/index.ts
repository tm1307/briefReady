import type { Candidate, Segment } from '../types';
import { detectBudgets } from './budget';
import { detectDeadlines } from './deadline';
import { detectDeliverables } from './deliverable';
import { detectFeatures } from './feature';
import { detectHedging } from './hedging';
import { detectQuantities } from './quantity';
import { detectReferences } from './reference';
import { detectResponsibilities } from './responsibility';
import { detectVagueTerms } from './vague';

export type DetectorFn = (text: string, segments: Segment[]) => Candidate[];

export const DETECTORS: readonly DetectorFn[] = [
  detectDeliverables,
  detectFeatures,
  detectQuantities,
  detectDeadlines,
  detectBudgets,
  detectResponsibilities,
  detectVagueTerms,
  detectReferences,
  detectHedging,
];

export function runAllDetectors(text: string, segments: Segment[]): Candidate[] {
  const all: Candidate[] = [];
  for (const detector of DETECTORS) {
    all.push(...detector(text, segments));
  }
  return all;
}
