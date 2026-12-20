import { asc, eq } from 'drizzle-orm';
import type {
  Dimension,
  ItemCategory,
  ItemOrigin,
  ItemStatus,
  Priority,
} from '@/lib/analysis/constants';
import {
  compileHydratedBrief,
  verifyPersistedItem,
  type HydratedBrief,
  type HydratedItem,
  type HydratedQuestion,
  type HydratedSource,
} from '@/lib/brief-view';
import { getDb } from './index';
import { briefs, items, questions, sources, versions } from './schema';

export async function getBriefBySlug(slug: string): Promise<HydratedBrief | null> {
  const db = getDb();
  const [brief] = await db.select().from(briefs).where(eq(briefs.slug, slug)).limit(1);
  if (!brief) return null;

  const [sourceRows, itemRows, questionRows, versionRows] = await Promise.all([
    db.select().from(sources).where(eq(sources.briefId, brief.id)).orderBy(asc(sources.seq)),
    db.select().from(items).where(eq(items.briefId, brief.id)).orderBy(asc(items.position)),
    db
      .select()
      .from(questions)
      .where(eq(questions.briefId, brief.id))
      .orderBy(asc(questions.priority), asc(questions.dimension)),
    db.select({ seq: versions.seq }).from(versions).where(eq(versions.briefId, brief.id)),
  ]);

  const hydratedSources: HydratedSource[] = sourceRows.map((s) => ({
    id: s.id,
    seq: s.seq,
    kind: s.kind as 'request' | 'reply',
    text: s.text,
    createdAt: s.createdAt.toISOString(),
  }));

  const sourceTextById = new Map<string, string>(hydratedSources.map((s) => [s.id, s.text]));

  const hydratedItems: HydratedItem[] = itemRows.map((row) => {
    const status = row.status as ItemStatus;
    const category = row.category as ItemCategory;
    const dimension = row.dimension as Dimension;
    const origin = row.origin as ItemOrigin;
    return {
      id: row.id,
      sourceId: row.sourceId,
      category,
      status,
      dimension,
      label: row.label,
      quoteStart: row.quoteStart,
      quoteEnd: row.quoteEnd,
      quoteText: row.quoteText,
      slotId: row.slotId,
      normalised: row.normalised,
      origin,
      dismissed: row.dismissed,
      position: row.position,
      verification: verifyPersistedItem(
        {
          status,
          category,
          dimension,
          label: row.label,
          origin,
          quoteStart: row.quoteStart,
          quoteEnd: row.quoteEnd,
          quoteText: row.quoteText,
          sourceId: row.sourceId,
        },
        sourceTextById,
      ),
    };
  });

  const hydratedQuestions: HydratedQuestion[] = questionRows.map((q) => ({
    id: q.id,
    itemId: q.itemId,
    dimension: q.dimension as Dimension,
    priority: q.priority as Priority,
    text: q.text,
    asked: q.asked,
  }));

  return {
    id: brief.id,
    slug: brief.slug,
    createdAt: brief.createdAt.toISOString(),
    updatedAt: brief.updatedAt.toISOString(),
    versionCount: versionRows.length,
    sources: hydratedSources,
    items: hydratedItems,
    questions: hydratedQuestions,
    compiled: compileHydratedBrief(hydratedItems),
  };
}
