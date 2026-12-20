import { randomBytes } from 'node:crypto';
import { asc, desc, eq, sql } from 'drizzle-orm';
import {
  DETECTOR_ID,
  ITEM_CATEGORY,
  ITEM_ORIGIN,
  ITEM_STATUS,
  SOURCE_KIND,
  type Dimension,
  type ItemCategory,
  type ItemOrigin,
  type ItemStatus,
  type Priority,
} from '@/lib/analysis/constants';
import type { AnalysisOutput } from '@/lib/analysis/types';
import { verifyCandidates } from '@/lib/analysis/verify';
import {
  compileHydratedBrief,
  verifyPersistedItem,
  type HydratedBrief,
  type HydratedItem,
  type HydratedQuestion,
  type HydratedSource,
} from '@/lib/brief-view';
import { getDb } from './index';
import {
  briefs,
  items,
  questions,
  sources,
  versions,
  type ItemRow,
  type QuestionRow,
} from './schema';

export class BriefNotFoundError extends Error {
  constructor(slug: string) {
    super(`Brief not found: ${slug}`);
  }
}

export class DomainRuleError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

function generateSlug(): string {
  return randomBytes(16).toString('base64url');
}

function buildSnapshot(
  itemRows: readonly ItemRow[],
  questionRows: readonly QuestionRow[],
): Record<string, unknown> {
  return {
    items: itemRows.map((i) => ({
      id: i.id,
      status: i.status,
      label: i.label,
      dismissed: i.dismissed,
      quoteStart: i.quoteStart,
      quoteEnd: i.quoteEnd,
      slotId: i.slotId,
    })),
    questions: questionRows.map((q) => ({
      id: q.id,
      priority: q.priority,
      text: q.text,
      asked: q.asked,
    })),
  };
}

export async function pingDb(): Promise<boolean> {
  if (!process.env.DATABASE_URL) return false;
  const db = getDb();
  await db.execute(sql`SELECT 1`);
  return true;
}

export async function createBriefFromAnalysis(
  text: string,
  analysis: AnalysisOutput,
): Promise<HydratedBrief> {
  const db = getDb();
  const slug = generateSlug();

  const [createdBrief] = await db.insert(briefs).values({ slug }).returning();
  if (!createdBrief) {
    throw new Error('Failed to create brief record');
  }

  try {
    const [createdSource] = await db
      .insert(sources)
      .values({
        briefId: createdBrief.id,
        seq: 1,
        kind: SOURCE_KIND.REQUEST,
        text,
      })
      .returning();

    if (!createdSource) {
      throw new Error('Failed to create source record');
    }

    const insertedItems: ItemRow[] =
      analysis.items.length > 0
        ? await db
            .insert(items)
            .values(
              analysis.items.map((item) => {
                if (item.status === ITEM_STATUS.MISSING) {
                  return {
                    briefId: createdBrief.id,
                    sourceId: null,
                    category: item.category,
                    status: item.status,
                    dimension: item.dimension,
                    label: item.label,
                    quoteStart: null,
                    quoteEnd: null,
                    quoteText: null,
                    slotId: item.slotId,
                    normalised: null,
                    origin: item.origin,
                    dismissed: false,
                    position: item.position,
                  };
                }
                return {
                  briefId: createdBrief.id,
                  sourceId: createdSource.id,
                  category: item.category,
                  status: item.status,
                  dimension: item.dimension,
                  label: item.label,
                  quoteStart: item.quoteStart,
                  quoteEnd: item.quoteEnd,
                  quoteText: item.quoteText,
                  slotId: null,
                  normalised: item.normalised ?? null,
                  origin: item.origin,
                  dismissed: false,
                  position: item.position,
                };
              }),
            )
            .returning()
        : [];

    const itemIdByPosition = new Map<number, string>(
      insertedItems.map((row) => [row.position, row.id]),
    );

    const insertedQuestions: QuestionRow[] =
      analysis.brief.questions.length > 0
        ? await db
            .insert(questions)
            .values(
              analysis.brief.questions.map((q) => ({
                briefId: createdBrief.id,
                itemId:
                  q.sourceItemPosition !== null
                    ? (itemIdByPosition.get(q.sourceItemPosition) ?? null)
                    : null,
                dimension: q.dimension,
                priority: q.priority,
                text: q.text,
                asked: false,
              })),
            )
            .returning()
        : [];

    await db.insert(versions).values({
      briefId: createdBrief.id,
      seq: 1,
      snapshot: buildSnapshot(insertedItems, insertedQuestions),
    });

    const hydrated = await getBriefBySlug(createdBrief.slug);
    if (!hydrated) {
      throw new Error('Failed to load created brief');
    }
    return hydrated;
  } catch (err) {
    await db.delete(briefs).where(eq(briefs.id, createdBrief.id));
    throw err;
  }
}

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

async function appendVersion(briefId: string): Promise<void> {
  const db = getDb();
  const [latest] = await db
    .select({ seq: versions.seq })
    .from(versions)
    .where(eq(versions.briefId, briefId))
    .orderBy(desc(versions.seq))
    .limit(1);

  const [itemRows, questionRows] = await Promise.all([
    db.select().from(items).where(eq(items.briefId, briefId)).orderBy(asc(items.position)),
    db.select().from(questions).where(eq(questions.briefId, briefId)),
  ]);

  await Promise.all([
    db.insert(versions).values({
      briefId,
      seq: (latest?.seq ?? 0) + 1,
      snapshot: buildSnapshot(itemRows, questionRows),
    }),
    db.update(briefs).set({ updatedAt: new Date() }).where(eq(briefs.id, briefId)),
  ]);
}

export interface UpdateItemInput {
  status?: ItemStatus;
  label?: string;
  dismissed?: boolean;
  sourceId?: string;
  quoteStart?: number;
  quoteEnd?: number;
  quoteText?: string;
}

export async function updateBriefItem(
  slug: string,
  itemId: string,
  input: UpdateItemInput,
): Promise<HydratedBrief> {
  const db = getDb();
  const [brief] = await db.select().from(briefs).where(eq(briefs.slug, slug)).limit(1);
  if (!brief) throw new BriefNotFoundError(slug);

  const [target] = await db.select().from(items).where(eq(items.id, itemId)).limit(1);
  if (!target || target.briefId !== brief.id) {
    throw new DomainRuleError('ITEM_NOT_FOUND', 'Item not found in this brief');
  }

  const nextStatus = input.status ?? (target.status as ItemStatus);
  const nextLabel = input.label !== undefined ? input.label : target.label;
  const nextDismissed = input.dismissed !== undefined ? input.dismissed : target.dismissed;

  let nextSourceId = target.sourceId;
  let nextQuoteStart = target.quoteStart;
  let nextQuoteEnd = target.quoteEnd;
  let nextQuoteText = target.quoteText;
  let nextSlotId = target.slotId;

  if (target.status === ITEM_STATUS.MISSING && nextStatus !== ITEM_STATUS.MISSING) {
    if (
      input.sourceId === undefined ||
      input.quoteStart === undefined ||
      input.quoteEnd === undefined ||
      input.quoteText === undefined
    ) {
      throw new DomainRuleError(
        'SPAN_REQUIRED',
        'A Missing item can only be promoted by attaching a verified source quote span.',
      );
    }

    const [source] = await db.select().from(sources).where(eq(sources.id, input.sourceId)).limit(1);
    if (!source || source.briefId !== brief.id) {
      throw new DomainRuleError('SOURCE_NOT_FOUND', 'Source text not found in this brief');
    }

    const check = verifyCandidates(source.text, [
      {
        detectorId: DETECTOR_ID.USER_SELECTION,
        category: target.category as ItemCategory,
        status: nextStatus,
        dimension: target.dimension as Dimension,
        label: nextLabel,
        quoteStart: input.quoteStart,
        quoteEnd: input.quoteEnd,
        quoteText: input.quoteText,
      },
    ]);

    if (check.verified.length === 0) {
      throw new DomainRuleError(
        'SPAN_VERIFICATION_FAILED',
        check.rejected[0]?.reason ?? 'Span verification failed',
      );
    }

    nextSourceId = source.id;
    nextQuoteStart = input.quoteStart;
    nextQuoteEnd = input.quoteEnd;
    nextQuoteText = input.quoteText;
    nextSlotId = null;
  } else if (target.status !== ITEM_STATUS.MISSING && nextStatus === ITEM_STATUS.MISSING) {
    throw new DomainRuleError(
      'INVALID_STATUS_TRANSITION',
      'Items with a source span cannot be changed back to Missing; dismiss the item instead.',
    );
  }

  await db
    .update(items)
    .set({
      status: nextStatus,
      label: nextLabel,
      dismissed: nextDismissed,
      sourceId: nextSourceId,
      quoteStart: nextQuoteStart,
      quoteEnd: nextQuoteEnd,
      quoteText: nextQuoteText,
      slotId: nextSlotId,
      origin: ITEM_ORIGIN.USER,
    })
    .where(eq(items.id, target.id));

  await appendVersion(brief.id);

  const updated = await getBriefBySlug(slug);
  if (!updated) throw new BriefNotFoundError(slug);
  return updated;
}

export interface AddUserSpanInput {
  sourceId: string;
  quoteStart: number;
  quoteEnd: number;
  quoteText: string;
  label: string;
  category?: ItemCategory;
  dimension?: Dimension;
}

export async function addUserSpanItem(
  slug: string,
  input: AddUserSpanInput,
): Promise<HydratedBrief> {
  const db = getDb();
  const [brief] = await db.select().from(briefs).where(eq(briefs.slug, slug)).limit(1);
  if (!brief) throw new BriefNotFoundError(slug);

  const [source] = await db.select().from(sources).where(eq(sources.id, input.sourceId)).limit(1);
  if (!source || source.briefId !== brief.id) {
    throw new DomainRuleError('SOURCE_NOT_FOUND', 'Source text not found in this brief');
  }

  const category = input.category ?? ITEM_CATEGORY.FEATURE;
  const dimension = input.dimension ?? 'features';

  const check = verifyCandidates(source.text, [
    {
      detectorId: DETECTOR_ID.USER_SELECTION,
      category,
      status: ITEM_STATUS.CONFIRMED,
      dimension,
      label: input.label,
      quoteStart: input.quoteStart,
      quoteEnd: input.quoteEnd,
      quoteText: input.quoteText,
    },
  ]);

  if (check.verified.length === 0) {
    throw new DomainRuleError(
      'SPAN_VERIFICATION_FAILED',
      check.rejected[0]?.reason ?? 'Span verification failed',
    );
  }

  const [lastItem] = await db
    .select({ position: items.position })
    .from(items)
    .where(eq(items.briefId, brief.id))
    .orderBy(desc(items.position))
    .limit(1);

  await db.insert(items).values({
    briefId: brief.id,
    sourceId: source.id,
    category,
    status: ITEM_STATUS.CONFIRMED,
    dimension,
    label: input.label,
    quoteStart: input.quoteStart,
    quoteEnd: input.quoteEnd,
    quoteText: input.quoteText,
    slotId: null,
    normalised: null,
    origin: ITEM_ORIGIN.USER,
    dismissed: false,
    position: (lastItem?.position ?? -1) + 1,
  });

  await appendVersion(brief.id);

  const updated = await getBriefBySlug(slug);
  if (!updated) throw new BriefNotFoundError(slug);
  return updated;
}

export async function updateBriefQuestion(
  slug: string,
  questionId: string,
  input: { text?: string; asked?: boolean },
): Promise<HydratedBrief> {
  const db = getDb();
  const [brief] = await db.select().from(briefs).where(eq(briefs.slug, slug)).limit(1);
  if (!brief) throw new BriefNotFoundError(slug);

  const [target] = await db.select().from(questions).where(eq(questions.id, questionId)).limit(1);
  if (!target || target.briefId !== brief.id) {
    throw new DomainRuleError('QUESTION_NOT_FOUND', 'Question not found in this brief');
  }

  await db
    .update(questions)
    .set({
      text: input.text !== undefined ? input.text : target.text,
      asked: input.asked !== undefined ? input.asked : target.asked,
    })
    .where(eq(questions.id, target.id));

  await appendVersion(brief.id);

  const updated = await getBriefBySlug(slug);
  if (!updated) throw new BriefNotFoundError(slug);
  return updated;
}

export async function deleteBriefBySlug(slug: string): Promise<boolean> {
  const db = getDb();
  const deleted = await db.delete(briefs).where(eq(briefs.slug, slug)).returning({ id: briefs.id });
  return deleted.length > 0;
}
