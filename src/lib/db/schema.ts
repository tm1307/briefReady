import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

export const briefs = pgTable('briefs', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const sources = pgTable(
  'sources',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    briefId: uuid('brief_id')
      .notNull()
      .references(() => briefs.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    kind: text('kind').notNull(),
    text: text('text').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [check('sources_kind_check', sql`${table.kind} IN ('request', 'reply')`)],
);

export const items = pgTable(
  'items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    briefId: uuid('brief_id')
      .notNull()
      .references(() => briefs.id, { onDelete: 'cascade' }),
    sourceId: uuid('source_id').references(() => sources.id, { onDelete: 'cascade' }),
    category: text('category').notNull(),
    status: text('status').notNull(),
    dimension: text('dimension').notNull(),
    label: text('label').notNull(),
    quoteStart: integer('quote_start'),
    quoteEnd: integer('quote_end'),
    quoteText: text('quote_text'),
    slotId: text('slot_id'),
    normalised: jsonb('normalised').$type<Record<
      string,
      string | number | boolean | null
    > | null>(),
    origin: text('origin').notNull(),
    dismissed: boolean('dismissed').default(false).notNull(),
    position: integer('position').notNull(),
  },
  (table) => [
    check('items_status_check', sql`${table.status} IN ('confirmed', 'unclear', 'missing')`),
    check('items_origin_check', sql`${table.origin} IN ('rule', 'user')`),
    check(
      'items_span_slot_check',
      sql`(
        (${table.status} IN ('confirmed', 'unclear') AND ${table.sourceId} IS NOT NULL AND ${table.quoteStart} IS NOT NULL AND ${table.quoteEnd} IS NOT NULL AND ${table.quoteText} IS NOT NULL AND ${table.slotId} IS NULL)
        OR
        (${table.status} = 'missing' AND ${table.sourceId} IS NULL AND ${table.quoteStart} IS NULL AND ${table.quoteEnd} IS NULL AND ${table.quoteText} IS NULL AND ${table.slotId} IS NOT NULL)
      )`,
    ),
  ],
);

export const questions = pgTable(
  'questions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    briefId: uuid('brief_id')
      .notNull()
      .references(() => briefs.id, { onDelete: 'cascade' }),
    itemId: uuid('item_id').references(() => items.id, { onDelete: 'set null' }),
    dimension: text('dimension').notNull(),
    priority: integer('priority').notNull(),
    text: text('text').notNull(),
    asked: boolean('asked').default(false).notNull(),
  },
  (table) => [
    check('questions_priority_check', sql`${table.priority} >= 1 AND ${table.priority} <= 3`),
  ],
);

export const versions = pgTable('versions', {
  id: uuid('id').defaultRandom().primaryKey(),
  briefId: uuid('brief_id')
    .notNull()
    .references(() => briefs.id, { onDelete: 'cascade' }),
  seq: integer('seq').notNull(),
  snapshot: jsonb('snapshot').$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export type BriefRow = typeof briefs.$inferSelect;
export type SourceRow = typeof sources.$inferSelect;
export type ItemRow = typeof items.$inferSelect;
export type QuestionRow = typeof questions.$inferSelect;
export type VersionRow = typeof versions.$inferSelect;
