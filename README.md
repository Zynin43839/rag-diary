# RAG-Diary

**A private diary that you can search by meaning, ask questions of, and watch paint itself.**

Write an entry, and the app embeds it into a vector, renders an illustration from the mood
you picked, and later answers questions using only your own writing. Every claim below was
measured against the deployed system, not written in advance.

- **Live app (gateway + diary):** https://rag-diary-app.vercel.app
- **Portfolio (the whole story on one page: film, numbers, limits, all 25 documents):** https://oranut-blueprint.vercel.app/
- **Demo account (sample data):** `demo@rag-diary.app` / `StarSpace-demo-2026`
  The account holds six synthetic entries and nothing else. It is public on purpose, every
  visitor sees the same text, and `POST /demo/reset` puts it back.

## What it does

| | |
|---|---|
| **Semantic search** | Finds entries by meaning rather than exact words. 1536-dimension vectors in pgvector with an HNSW index and `ef_search = 100`, blended with keyword scores when a query needs both. |
| **Memory chat** | Answers a question from the entries themselves, with the retrieved rows as context. Nothing leaves the app until the consent dialog is accepted. |
| **Mood paintings** | Eight emotion groups at three intensities, blendable in pairs. The illustration is painted on the server from the mood values with skia-canvas, so the entry text is never sent anywhere to make a picture. |
| **One origin** | The browser only talks to the Next.js origin; `/api/*` is rewritten to the API, so the session cookie stays first-party. |

## Security

The product holds private writing, so the design question is where a user's text can escape
and what stops it. `.qa/SECURITY.md` holds the full register and the 27 November audit, with
12 probes run against production and two live accounts.

- **One account cannot reach another's rows.** Row Level Security on every table with
  policies scoped `to authenticated`, plus an explicit `user_id` filter. List, update, delete
  and render all answer 404 or return nothing for the other account.
- **The browser never holds a token.** The session lives in `HttpOnly; Secure;
  SameSite=Lax` cookies. The client cannot read it, and no token is kept in storage.
- **Text leaves only after consent.** Embeddings, chat and summaries run only when the user
  has accepted the consent dialog. The illustration route reads mood values from the
  database and never sends the entry.
- **Errors and logs carry no content.** Error bodies are a code plus a generic sentence,
  validation logs keep the field and the reason but not the value, and provider messages are
  truncated to 160 characters.
- **Rate limits are real.** Per-user and per-IP quotas live in the database. A burst of
  sign-ins is refused with 429, and the demo reset is limited to five calls per IP per hour.
- **Headers.** `nosniff`, `frame-ancestors 'none'`, HSTS, a strict referrer policy, and a CSP
  in Report-Only. Enforcing it with a nonce would break the prerendered pages, so the
  decision is recorded rather than forced (`.qa/SECURITY.md` §7).
- **The demo account is contained.** It is a normal account reached with its own published
  password. The reset signs in as that user and works on the anon key with the user's token,
  so RLS stays in force and a bug there cannot reach another row.

## Architecture

```
┌────────────────────┐     ┌────────────────────────┐     ┌───────────────────────────┐
│  Next.js 16        │ ──► │  Elysia API            │ ──► │  Supabase PostgreSQL 15   │
│  React 19 + TS     │     │  Node runtime (Vercel) │     │  + pgvector (HNSW index)  │
│  Tailwind 4        │ ◄── │  Eden Treaty           │ ◄── │  match_diary_entries()    │
└────────────────────┘     └───────────┬────────────┘     └───────────────────────────┘
                                       │
                    Gemini: gemini-3.5-flash, gemini-embedding-001, gemini-3.1-flash-image
                    Illustrations: skia-canvas, on the server, from mood values only
```

### RAG pipeline

```
1. Write an entry      → text, tag, mood and intensity stored in PostgreSQL
2. Embed               → gemini-embedding-001 → vector(1536)
3. Retrieve            → pgvector HNSW cosine similarity (top-k)
                         + keyword scores when hybrid ranking is on
4. Generate            → retrieved rows injected as context → gemini-3.5-flash
5. Answer              → grounded reply, returned to the chat UI
```

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16.4, React 19, TypeScript, Tailwind CSS 4, TanStack Query, lucide icons |
| API | Elysia on the Node runtime (Bun is used for local development only), Eden Treaty |
| Database | Supabase PostgreSQL 15, pgvector with an HNSW index, RLS on every table |
| AI | Gemini `gemini-3.5-flash` for chat and summaries, `gemini-embedding-001` at 1536 dimensions, `gemini-3.1-flash-image` for the optional AI illustration |
| Illustrations | skia-canvas, rendered per request, paper texture embedded in the bundle |
| Deploy | Vercel, two projects in `fra1`, frontend rewrites `/api/*` to the API |

## Data model

```sql
create extension if not exists vector;

create table diary_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  content text not null,
  tag text,
  mood text,
  mood_intensity smallint,
  mood_mix jsonb,
  embedding vector(1536),
  created_at timestamptz not null default now()
);

create index diary_entries_embedding_idx
  on diary_entries using hnsw (embedding vector_cosine_ops);

-- RLS: every policy is scoped to the caller, so the filter is enforced by the
-- database even when the application code forgets it.
alter table diary_entries enable row level security;
```

## API

| Route | Purpose |
|---|---|
| `POST /search/semantic` | Vector (optionally hybrid) search over the caller's entries |
| `POST /chat` | Answer a question from the caller's entries |
| `GET POST PATCH DELETE /notes` | The diary entries themselves |
| `POST /notes/:id/image` | Render one entry's painting, `image/jpeg`, ETag aware |
| `POST /ai/index`, `/ai/summarize`, `/ai/imagine` | Embed a backlog, summarise a selection, paint an AI image from a prompt |
| `POST /demo/reset` | Restore the demo account; requires `x-demo-key` |

## Getting started

```bash
# Backend
cd server && bun install
cp .env.example .env          # SUPABASE_URL, SUPABASE_ANON_KEY, GEMINI_API_KEY,
                              # SUPABASE_DB_URL for migrations, FRONTEND_ORIGIN for CORS
bun run apply:schema          # base schema: diary_entries and the search functions
bun run migrate --dry-run     # which migrations are still pending
bun run migrate --apply-all --yes   # fresh database only; on an existing one, see below
bun run dev

# Frontend
cd frontend && npm install
npm run dev
```

On a database that already exists, record its history once with
`bun run migrate --baseline --yes`, then apply each new file by name with
`bun run migrate --apply <file>`. `bun run migrate --verify` exits non-zero while any
file is unapplied, so it can gate a release.

The demo reset is off unless all three of `DEMO_EMAIL`, `DEMO_PASSWORD` and
`DEMO_RESET_SECRET` are set; without them the route answers 503.

## Tests and checks

| Command | What it proves |
|---|---|
| `python ~/.config/opencode/skills/qa-checklist/scripts/checklist.py --config .qa/checklist.json` | 257 checks: types, lint, audits, unit tests, document content, palette parity, renderer parity |
| `cd frontend && npx playwright test` | 108 browser checks against production across 7 engines |
| `cd server && bun run check:rls` | 13 RLS checks with two accounts, including search and rate limits |
| `python scripts/check_ai_models.py` | The three AI models answer with the configured key (chat and embedding; add `--image` for one image call) |
| `cd server && bun run load-concurrency` | p95 for painting an entry at concurrency 5 (5.5 s) |

## Deploy and rollback

Both parts deploy to Vercel: `frontend/` as a Next.js project and `server/` as a Node
function. The server is an ES module (`"type": "module"`), so relative imports carry `.js`.
A push to `main` deploys both; the quality gate runs first and fails the build rather than
the visitor.

**Health:** `GET /health` returns `{ ok, uptimeSeconds, missing }`; add `?deep=1` for a
database round trip. The scheduled `Uptime` workflow probes the deep form every 15 minutes.

**Schema before the code.** The database is not deployed by Vercel. Apply the pending
migrations first (`cd server && bun run migrate --verify`, then `bun run migrate --apply <file>`),
because the server reads `ai_consent_events`, `diary_entries.is_sample` and the search
functions that take `match_sample_only`. Deploying the server against a database without
them answers 500 on every AI route, and the first failure is a consent read, not the AI call.

**Rollback:** open Deployments in the Vercel project and promote the previous one. That is
safe here because migrations are additive and idempotent and no rendered image is stored
server-side, so there is no state to reconcile.

Full detail: `.qa/DEPLOYMENT.md`.

## Documentation

- `ARCHITECTURE.md` — the full architecture with Mermaid diagrams
- `docs/` — SRS, API contract, design, decisions, test evidence, delivery guide
- `RAG-DIARY-COURSE.md`, `HANDS_ON_TUTORIAL.md` — walkthrough material
- https://oranut-blueprint.vercel.app — the business analyst case study behind the build

## Known limits

- The CSP is Report-Only. Enforcing it with a nonce would cost the prerendered pages.
- There is no APM yet; failures are read from function logs and the uptime probe.
- The free AI tier makes some questions slow or unanswered. The UI says so and offers to
  save the entry instead of pretending the request succeeded.
- Browser coverage is measured on Chromium, Firefox and WebKit plus four emulated devices,
  not on real hardware.

## Status

A personal learning project, built to understand RAG end to end rather than to ship a
product. The demo account exists so a reader does not have to sign up to see it working.

---

*Built by Oranut Suphatamat (Dao) · github.com/Zynin43839*
