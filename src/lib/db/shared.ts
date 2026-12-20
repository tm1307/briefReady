import { asc, desc, eq, sql } from 'drizzle-orm';
import { getDb } from './index';
import { briefs, items, questions, versions, type ItemRow, type QuestionRow } from './schema';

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

export function buildSnapshot(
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

export async function appendVersion(briefId: string): Promise<void> {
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
