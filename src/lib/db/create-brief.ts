import { randomBytes } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { ITEM_STATUS, SOURCE_KIND } from '@/lib/analysis/constants';
import type { AnalysisOutput } from '@/lib/analysis/types';
import type { HydratedBrief } from '@/lib/brief-view';
import { getDb } from './index';
import { getBriefBySlug } from './read-brief';
import {
  briefs,
  items,
  questions,
  sources,
  versions,
  type ItemRow,
  type QuestionRow,
} from './schema';
import { buildSnapshot } from './shared';

export async function createBriefFromAnalysis(
  text: string,
  analysis: AnalysisOutput,
): Promise<HydratedBrief> {
  const db = getDb();
  const slug = randomBytes(16).toString('base64url');

  const [createdBrief] = await db.insert(briefs).values({ slug }).returning();
  if (!createdBrief) {
    throw new Error('Failed to create brief record');
  }

  try {
    const [createdSource] = await db
      .insert(sources)
      .values({ briefId: createdBrief.id, seq: 1, kind: SOURCE_KIND.REQUEST, text })
      .returning();

    if (!createdSource) {
      throw new Error('Failed to create source record');
    }

    const insertedItems: ItemRow[] =
      analysis.items.length > 0
        ? await db
            .insert(items)
            .values(
              analysis.items.map((item) =>
                item.status === ITEM_STATUS.MISSING
                  ? {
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
                    }
                  : {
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
                    },
              ),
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
