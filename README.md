# BriefReady

BriefReady turns a vague client message into a structured draft brief. It separates **Confirmed** details (anchored to exact quotes from the client's message) from **Unclear** wording and **Missing** decisions, and compiles a brief, a deliverables checklist, and prioritised client questions without inventing requirements.

Live app: _(deploy `main` to Vercel and replace with production URL)_

## Run locally

```bash
npm install
cp .env.example .env.local   # set DATABASE_URL and DATABASE_URL_UNPOOLED
npm run db:migrate
npm run dev
```

Run tests and evaluation (no database required):

```bash
npm test
npm run eval
```

## Architecture

The pure rule-based analysis engine lives in `src/lib/analysis/` with no imports from Next.js, React, or PostgreSQL. Raw client text is masked only for non-content boilerplate (WhatsApp timestamps, email sign-offs, legal disclaimers) while preserving original indices, segmented into clauses with character offsets, passed through nine independent detectors whose lexicons and slots live in `src/lib/analysis/data/`, checked by the span verifier, evaluated against generic missing-decision slots, and compiled into a brief, checklist, and dimension-deduplicated questions. Next.js App Router handlers in `src/app/api/` validate inputs with `zod` and persist briefs, sources, items, questions, and edit versions to Neon PostgreSQL via Drizzle ORM.

## How the Assumption Firewall works

Every Confirmed or Unclear candidate produced by a detector or user text selection must pass `verifyCandidates` in `src/lib/analysis/verify.ts` before entering persistence or the brief compiler:

1. `detectorId` must be a registered detector or `user:selection`.
2. `quoteStart` and `quoteEnd` must be non-negative integers within bounds (`0 <= quoteStart < quoteEnd <= source.length`).
3. `quoteText` must be non-empty and strictly equal to `source.slice(quoteStart, quoteEnd)`.

Any candidate failing these checks is dropped and returned in `rejected[]`. Missing slots carry no source quote and appear in the brief strictly under **To be confirmed**. Note that this guarantees **0 Confirmed items with a quote that isn't in the text**—it does not guarantee label accuracy, which is tracked separately via Confirmed precision below.

## Evaluation

Run the evaluation against the 18 team-written requests in `eval/gold.json`:

```bash
npm run eval
```

Note: `eval/gold.json` contains hand-labelled requests written by the team for Round 2 testing (not collected from external users), including three failing cases (`g04`, `g17`, `g18`). The latest run output is saved to `eval/latest-report.json` and rendered at `/accuracy`:

- **Confirmed precision**: 98.5% (67/68), with **0** Confirmed items with a quote that isn't in the text
- **Confirmed recall**: 97.1% (67/69)
- **Unclear recall**: 93.9% (31/33)
- **Missing precision**: 98.6% (145/147) — measures how often a slot is marked Missing when the client actually stated it
- **Missing recall**: 100.0% (145/145)

## Known limitations

- **English-only lexicons**: Hinglish or non-English phrasing (for example, `"jaldi"`, `"professional lagna chahiye"`) is not matched beyond English keywords (`g17`).
- **Colloquial amounts & abbreviations**: written-out colloquial sums like `"fifteen grand"` or shorthand deadlines like `"EOD"` are missed and reported as Missing (`g18`).
- **Keyword overlap in multi-clause sentences**: domain nouns like `"analytics"` inside `"for our analytics tool"` can be flagged as features, and hedging dimension inference inspects clause keywords (`g04`).
- **Simple negation window**: negation checks cover standard clause prefixes (`"no login required"`, `"without search"`) rather than arbitrary long-distance negations.
- **Rate limiter**: API rate limiting (`src/lib/api/rate-limit.ts`) uses an in-memory per-IP counter, so limits are approximate across serverless instances.
- **Shareable links**: drafts have 22-character random slugs (`128` bits of entropy) and no login; anyone with a draft link can view, edit, or delete it.
