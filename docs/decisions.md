# Architecture and Design Decisions

- Use `@neondatabase/serverless` HTTP driver (`drizzle-orm/neon-http`) for zero-cold-start serverless queries, with sequential operations or batching where needed.
- Enforce `items` status/quote/slot invariants in PostgreSQL with CHECK constraints; promoting a Missing item to Confirmed via span attachment clears `slot_id` and sets `source_id` and quote offsets.
- Validate `DATABASE_URL` lazily via `zod` on first DB access so pure analysis tests and `eval` run without a live database.
- Keep analysis lexicons, slots, and question templates in `src/lib/analysis/data/` TypeScript modules (`as const`) for strict typing without JSON import friction.
- Use an in-memory per-IP token bucket for API rate limiting; it is approximate across serverless instances and documented as best-effort.
- Brightened paper (`#FAF7F2`) and sheet (`#FFFFFF`) tokens slightly within the same warm editorial palette to avoid muddy slate rendering while keeping >= 4.5:1 contrast.
- Removed the draft-link footer text per user preference while preserving unguessable 22-char slugs and explicit draft deletion.
