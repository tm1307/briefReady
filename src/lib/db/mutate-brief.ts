import { desc, eq } from 'drizzle-orm';
import {
  DETECTOR_ID,
  ITEM_CATEGORY,
  ITEM_ORIGIN,
  ITEM_STATUS,
  type Dimension,
  type ItemCategory,
  type ItemStatus,
} from '@/lib/analysis/constants';
import { verifyCandidates } from '@/lib/analysis/verify';
import type { HydratedBrief } from '@/lib/brief-view';
import { getDb } from './index';
import { getBriefBySlug } from './read-brief';
import { briefs, items, questions, sources } from './schema';
import { appendVersion, BriefNotFoundError, DomainRuleError } from './shared';

export interface UpdateItemInput {
  status?: ItemStatus;
  label?: string;
  dismissed?: boolean;
  sourceId?: string;
  quoteStart?: number;
  quoteEnd?: number;
  quoteText?: string;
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
