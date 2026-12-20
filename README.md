# BriefReady

BriefReady turns a vague client message into a structured draft brief. It separates **Confirmed** details (anchored to exact quotes from the client's message) from **Unclear** wording and **Missing** decisions, and compiles a brief, a deliverables checklist, and prioritised client questions without inventing requirements.

Live app: _(set production URL after Vercel deploy)_

## Run locally

```bash
npm install
cp .env.example .env.local   # set DATABASE_URL to your PostgreSQL connection string
npm run db:migrate
npm run dev
```

Run tests and evaluation (no database required):

```bash
npm test
npm run eval
```

## Architecture

The pure rule-based analysis engine lives in `src/lib/analysis/` with no imports from Next.js, React, or PostgreSQL. Raw client text is segmented into clauses with character offsets, passed through nine independent detectors whose lexicons and slots live in `src/lib/analysis/data/`, checked by the span verifier, evaluated against generic missing-decision slots, and compiled into a brief, checklist, and dimension-deduplicated questions. Next.js App Router handlers in `src/app/api/` validate inputs with `zod` and persist briefs, sources, items, questions, and edit versions to Neon PostgreSQL via Drizzle ORM.

## How the Assumption Firewall works

Every Confirmed or Unclear candidate produced by a detector or user text selection must pass `verifyCandidates` in `src/lib/analysis/verify.ts` before entering persistence or the brief compiler:

1. `detectorId` must be a registered detector or `user:selection`.
2. `quoteStart` and `quoteEnd` must be non-negative integers within bounds (`0 <= quoteStart < quoteEnd <= source.length`).
3. `quoteText` must be non-empty and strictly equal to `source.slice(quoteStart, quoteEnd)`.

Any candidate failing these checks is dropped and returned in `rejected[]`. Missing slots carry no source quote and appear in the brief strictly under **To be confirmed**.

## Evaluation

Run the evaluation against the 16 team-written requests in `eval/gold.json`:

```bash
npm run eval
```

Note: `eval/gold.json` contains hand-labelled requests written by the team for Round 2 testing (not collected from external users). The latest run output is saved to `eval/latest-report.json` and rendered at `/accuracy`:

- **Confirmed precision**: 98.4% (63/64)
- **Confirmed recall**: 100.0% (63/63)
- **Unclear recall**: 96.8% (30/31)
- **Missing recall**: 100.0% (129/129)
- **Unsupported Confirmed items**: 0

## Known limitations

- **Rule-based English coverage**: detectors rely on curated English patterns and lexicons; phrasing outside those patterns must be added manually by selecting text in the Source pane.
- **Keyword overlap in multi-clause sentences**: words like "analytics" inside domain descriptions (e.g., "for our analytics tool") can be flagged as features, and hedging dimension inference inspects clause keywords (`"maybe dark mode"` in a clause mentioning `"colors"` inherits `style`).
- **Rate limiter**: API rate limiting (`src/lib/api/rate-limit.ts`) uses an in-memory per-IP counter, so limits are approximate across serverless instances.
- **Shareable links**: drafts have 22-character random slugs (`128` bits of entropy) and no login; anyone with a draft link can view, edit, or delete it.
