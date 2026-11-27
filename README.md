# RAG Diary

> A retrieval-augmented diary application — write entries, embed them, and then **semantically search** or **chat with your own memory**.

RAG Diary demonstrates a complete, working **Retrieval-Augmented Generation (RAG)** pipeline: it embeds every diary entry into a vector database, retrieves the most relevant memories for a query, and uses an LLM to answer with grounded context.

---

## Features

- **Semantic search** — find memories by meaning, not just keywords, ranked by similarity score.
- **Memory chat** — ask questions about your past entries and get answers grounded in your own data (gpt-4o).
- **Hybrid search** — combines keyword matching with vector similarity (tunable weight) for higher retrieval quality than pure vector search.
- **Type-safe client/server** — Eden Treaty gives end-to-end type safety between the Bun/Elysia API and the Next.js client.
- **Image generation** — optional dall-e-3 illustrations for entries.

## Security

The product holds private writing, so the design question is where a user's text can
escape and what stops it. The controls below are verified against the deployed API, not
just written down; `.qa/SECURITY.md` holds the full register and the 27 November audit.

- **One account cannot reach another's rows.** Row Level Security on every table with
  policies scoped `to authenticated`, plus an explicit `user_id` filter. Probes with two
  live accounts: list, update, delete and render all answer 404 or return nothing.
- **The browser never holds a token.** The session lives in `HttpOnly; Secure;
  SameSite=Lax` cookies, and the API is reached through the Next.js origin so the cookie
  stays first-party.
- **Text leaves only after consent.** Embeddings, chat and summaries run only when the
  user has accepted the consent dialog; the illustration route paints from mood values
  and never sends the entry.
- **Errors and logs carry no content.** Error bodies are a code plus a generic sentence,
  validation logs keep the field and reason (not the value), and provider messages are
  truncated to 160 characters.
- **Rate limits are real.** Per-user and per-IP quotas live in the database; a burst of
  sign-ins is refused with 429 after ten attempts.
- **Headers.** `nosniff`, `frame-ancestors 'none'`, HSTS, a strict referrer policy, and a
  CSP in Report-Only (enforcing it needs a decision about rendering; measured in
  `.qa/SECURITY.md` §7).


---

## Architecture

```
┌────────────────┐     ┌──────────────────────┐     ┌──────────────────────────┐
│  Next.js 16    │ ──► │  Elysia API (Bun)    │ ──► │  Supabase PostgreSQL 15   │
│  React 19 + TS │     │  Eden Treaty         │     │  + pgvector (HNSW index)  │
│  Tailwind 4    │ ◄── │  OpenAI SDK          │ ◄── │  match_diary_entries()    │
└────────────────┘     └──────────┬───────────┘     └──────────────────────────┘
                                 │
                    text-embedding-3-small · gpt-4o · dall-e-3
```

### RAG pipeline

```
1. Write entry            → store text in PostgreSQL
2. Embed                  → text-embedding-3-small → vector(1536)
3. Retrieve               → pgvector HNSW cosine similarity (top-k)
                            + keyword scores (hybrid ranking)
4. Generate               → inject retrieved memories as context → gpt-4o
5. Answer                 → grounded response returned to the chat UI
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4, TanStack Query |
| Backend | Elysia (Bun), Eden Treaty (type-safe RPC) |
| Database | Supabase PostgreSQL 15, **pgvector** with **HNSW** index |
| AI | OpenAI text-embedding-3-small, gpt-4o, dall-e-3 |

---

## Data Model

```sql
create extension if not exists vector;

create table diary_entries (
  id uuid primary key default gen_random_uuid(),
  content text not null,
  created_at timestamp with time zone default now(),
  embedding vector(1536)
);

create index diary_entries_embedding_idx
  on diary_entries
  using hnsw (embedding vector_cosine_ops);

create or replace function match_diary_entries(
  query_embedding vector(1536),
  match_threshold float,
  match_count int
) returns table (id uuid, content text, created_at timestamptz, similarity float);
```

---

## API

### Semantic search
```
POST /search/semantic
Body: { query: string, threshold?: number, limit?: number }
```

### Chat with entries
```
POST /chat
Body: { query: string }
```

---

## Getting Started

```bash
# Install dependencies
bun install

# Configure environment (create server/.env — see server/.env.example)
#   SUPABASE_URL / SUPABASE_ANON_KEY  ·  GEMINI_API_KEY
#   SUPABASE_DB_URL (only for migrations) · FRONTEND_ORIGIN (CORS)

# Run backend
cd server && bun run dev

# Run frontend
cd frontend && bun run dev
```

---

## Deploy and rollback

Both parts deploy to Vercel: `frontend/` as a Next.js project, `server/` on the
Node runtime (Bun is used only for local development). The server is an ES module
(`"type": "module"`), so relative imports carry `.js`. The browser only talks to the
frontend origin; `/api/*` is rewritten to the API, so the session cookie stays
first-party.

**Health:** `GET /health` returns `{ ok, uptimeSeconds, missing }`. Add `?deep=1`
for a database round-trip. The scheduled `Uptime` workflow probes the deep form
every 15 minutes and fails loudly if it stops answering.

**Rollback:** in the Vercel project, open Deployments and promote the previous
one. That is safe here because migrations are additive and idempotent, and no
rendered image is stored server-side, so there is no data to reconcile.

Full detail, including the environment list and the observability gaps:
`.qa/DEPLOYMENT.md`.

---

## Documentation

- `ARCHITECTURE.md` — full architecture with Mermaid diagrams
- `RAG-DIARY-COURSE.md` / `HANDS_ON_TUTORIAL.md` — walkthrough material

---

## Status & Notes

- A personal learning project used to master RAG end to end.
- **Authentication is implemented**: email + password sign-up / sign-in (Supabase Auth), a protected dashboard, and per-user diary data isolated with Row Level Security (`auth.uid() = user_id`).
- Sessions are stateless: the client stores the access token and sends it as `Authorization: Bearer` on every request.
- For an existing database, run `server/src/lib/migration_001_auth.sql` in the Supabase SQL Editor before use.

---

*Built by Oranut Suphantamat (Dao) · github.com/Zynin43839*
