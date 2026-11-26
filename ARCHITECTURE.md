# RAG-Diary Architecture

> Auto-generated from code analysis (graphify + manual review) — 2026-06-08

---

## Stack Overview

```
Frontend     Next.js 16 (App Router) + React 19 + TypeScript 5 + Tailwind 4
State        TanStack React Query v5
Client API   Elysia Eden Treaty (type-safe HTTP client)
Server       Elysia v1 + TypeScript — Bun locally, Node runtime on Vercel (D9);
             124-line entry, routes live in modules/
Database     Supabase (PostgreSQL 17 + pgvector 0.8.2)
AI/ML        Gemini (Google AI Studio): gemini-embedding-001 at 1536 dims,
             gemini-3.5-flash for chat, gemini-3.1-flash-image for /ai/imagine
             — ids in server/src/lib/ai-config.ts
Auth         Supabase Auth (email/password) + httpOnly session cookies + RLS per user
```

**The server runs on two runtimes, so write code that works on both.** Bun locally,
Node on Vercel. Three rules follow from that, each learned from a production failure:

- Relative imports carry `.js` (Node ESM does not guess; Bun maps it to the `.ts`).
- No Bun-only interop: `import.meta.dir` is `undefined` on Node, so the directory is
  derived from `import.meta.url` (see `modules/image/image.ts`).
- A native package (skia-canvas) needs the Node runtime, because the Bun runtime on
  Vercel bundles the code and ships no `node_modules`.

---

## Directory Layout

```
RAG-Diary/
├── server/                              # Elysia backend (Bun locally, Node on Vercel)
│   ├── package.json
│   ├── .env                             # SUPABASE_URL, SUPABASE_ANON_KEY, GEMINI_API_KEY, FRONTEND_ORIGIN
│   ├── migrations/                      # 12 ordered .sql files + README with the run order
│   ├── scripts/                         # check-supabase, check:rls, check:health, image harness
│   ├── tests/                           # 53 unit + integration tests (bun test)
│   └── src/
│       ├── index.ts                     # 124 lines: CORS, origin check, request id, error handler, / and /health
│       ├── lib/
│       │   ├── db.ts                    # anon-key clients only (userClient, freshAuthClient) — RLS stays on
│       │   ├── auth.ts                  # authGuard: session cookie → user
│       │   ├── cookies.ts               # httpOnly session cookies (access + refresh)
│       │   ├── rate-limit.ts            # per-user and per-IP fixed windows via check_rate_limit RPC
│       │   ├── ai-config.ts             # Gemini model ids + the 1536 embedding dimension
│       │   ├── ai-errors.ts             # provider errors → short messages, never payloads
│       │   ├── origin.ts                # allowed-origin check for non-GET requests
│       │   ├── error.ts / report-error.ts / request-id.ts
│       │   ├── env-check.ts             # names the missing variables once, at boot
│       │   ├── validation-message.ts
│       │   ├── schema.sql               # diary_entries, rate_limits, search functions
│       │   └── image/                   # engine, render, palette, shapes, mix, colour (skia-canvas)
│       └── modules/
│           ├── user/auth.ts             # 7 routes: register, login, refresh, logout, me, forgot, reset
│           ├── notes/note.ts            # 4 routes: list, create, update, delete
│           ├── ai/ai.ts + rag.ts        # 5 routes: index, search/semantic, chat, summarize, imagine
│           ├── data/data.ts             # 2 routes: export, delete-all
│           └── image/image.ts           # 1 route: POST /notes/:id/image
│
├── frontend/                            # Next.js client
│   ├── next.config.ts                   # security headers, CSP (Report-Only), /api/* rewrite
│   ├── app/
│   │   ├── layout.tsx                   # fonts, Providers, robots: noindex
│   │   ├── globals.css
│   │   ├── robots.ts                    # Disallow: /
│   │   ├── error.tsx / global-error.tsx / not-found.tsx
│   │   ├── privacy/page.tsx             # public privacy notice
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   ├── forgot-password/page.tsx
│   │   │   └── reset-password/page.tsx
│   │   └── (dashboard)/
│   │       ├── layout.tsx               # sidebar + top bar + <main id="main">
│   │       ├── page.tsx                 # home: DiaryForm + recent pages
│   │       ├── diary/page.tsx           # memory studio (filters + summary)
│   │       ├── search/page.tsx          # SemanticSearch + DiaryChat
│   │       ├── historyBoard/page.tsx
│   │       ├── favorite/page.tsx / setting/page.tsx / user/page.tsx
│   │       └── loading.tsx
│   └── src/
│       ├── lib/
│       │   ├── api.ts                   # Eden treaty client + plain-text chat + image fetch
│       │   ├── auth.ts                  # fetchMe / fetchLogin / fetchLogout
│       │   ├── session.ts               # refresh once, then retry
│       │   ├── consent.ts               # AI consent flag in localStorage
│       │   ├── mood-card.ts             # offline card, no AI call
│       │   ├── errors.ts / config.ts
│       │   ├── hooks/useDiary.ts        # TanStack Query: entries, search, chat
│       │   └── i18n/index.tsx + th.ts + en.ts   # 226 keys, the two files kept in sync
│       ├── types/diary.ts
│       ├── utils/auth-context.tsx / providers.tsx / utils.ts
│       └── components/
│           ├── diary/diaryForm.tsx, diaryList.tsx, SemanticSearch.tsx, DiaryChat.tsx, recentPages.tsx
│           ├── aiGenerator/AIGenerator.tsx
│           ├── layout/top-bar.tsx, locale-toggle.tsx
│           ├── sidebar/app-sidebar.tsx, mobile-nav.tsx
│           └── ui/button.tsx, input.tsx, toast.tsx, confirm.tsx, ai-consent.tsx
│
├── .qa/                                 # SECURITY, PERFORMANCE, ACCESSIBILITY, TESTING,
│                                        # DEPLOYMENT, PEER_REVIEW registers + checklist.json
│
└── docs/                                # BA/SA set: 25 documents, 19 diagrams, TH + EN
                                         # (not under version control yet)
```

---

## Data Flow

```mermaid
flowchart TD
    subgraph Browser["🌐 Browser"]
        NextApp["Next.js App<br/><i>localhost:3000</i>"]
    end

    subgraph Frontend["🧩 Frontend Layer"]
        Pages["Pages<br/>(dashboard/diary/search/history)"]
        Components["Components<br/>DiaryForm / DiaryList /<br/>SemanticSearch / DiaryChat /<br/>AIGenerator"]
        Hooks["useDiary()<br/><i>TanStack Query</i>"]
        Api["api.ts<br/><i>Eden Treaty Client</i>"]
    end

    subgraph Server["🦊 Elysia Server<br/><i>localhost:3001</i>"]
        Routes["Routes"]
        RAG["rag.ts<br/>generateEmbedding()<br/>findSimilarEntries()<br/>formatContext()"]
    end

    subgraph AI["🤖 Gemini (Google AI Studio)"]
        Gemini["generativelanguage API"]
        Embedding["gemini-embedding-001 · 1536"]
        GPT["gemini-3.5-flash"]
        Dalle["gemini-3.1-flash-image"]
    end

    subgraph DB["🗄️ Supabase"]
        PG["PostgreSQL + pgvector"]
        DiaryTable["diary_entries<br/>(content, tag, embedding, created_at)"]
        MatchFn["match_diary_entries()<br/><i>cosine similarity search</i>"]
        SearchFn["search_diary_entries()<br/><i>hybrid keyword + semantic</i>"]
    end

    Browser --> NextApp
    NextApp --> Pages
    Pages --> Components
    Components --> Hooks
    Hooks --> Api
    Api -->|"HTTP POST/GET/DELETE/PATCH"| Routes
    Routes --> RAG
    RAG --> Embedding
    RAG --> GPT
    Routes -->|"POST /ai/imagine"| Dalle
    RAG -->|"db.rpc('match_diary_entries')"| MatchFn
    Routes -->|"db.from('diary_entries')"| DiaryTable
    MatchFn --> PG
    SearchFn --> PG
    DiaryTable --> PG
```

---

## API Routes

```mermaid
flowchart LR
    subgraph Client["Frontend (Eden Treaty + fetch)"]
        api["api.notes.*<br/>api.auth.*<br/>api.data"]
        ragApi["ragApi.search.semantic()"]
        fetch["fetch: /chat, /ai/summarize,<br/>/ai/imagine, /notes/:id/image, /ai/index"]
    end

    subgraph Server["Elysia — 21 routes in 6 groups"]
        subgraph AuthG["7 · modules/user/auth.ts"]
            A1["POST /auth/register"]
            A2["POST /auth/login"]
            A3["POST /auth/refresh"]
            A4["POST /auth/logout"]
            A5["GET /auth/me"]
            A6["POST /auth/forgot"]
            A7["POST /auth/reset"]
        end
        subgraph NotesG["4 · modules/notes/note.ts"]
            N1["GET /notes"]
            N2["POST /notes"]
            N3["PATCH /notes/:id"]
            N4["DELETE /notes/:id"]
        end
        subgraph AIG["5 · modules/ai/ai.ts"]
            I1["POST /ai/index"]
            I2["POST /search/semantic"]
            I3["POST /chat"]
            I4["POST /ai/summarize"]
            I5["POST /ai/imagine"]
        end
        subgraph DataG["2 · modules/data/data.ts"]
            D1["GET /export"]
            D2["DELETE /data"]
        end
        subgraph ImageG["1 · modules/image/image.ts"]
            G1["POST /notes/:id/image"]
        end
        subgraph HealthG["2 · server/src/index.ts"]
            H1["GET /"]
            H2["GET /health?deep=1"]
        end
    end

    subgraph DB["Supabase"]
        SELECT["SELECT diary_entries (RLS)"]
        INSERT["INSERT + embedding"]
        UPDATE["UPDATE + embedding"]
        DELETE_R["DELETE"]
        RPC["RPC match_diary_entries<br/>RPC search_diary_entries"]
    end

    api --> N1 --> SELECT
    api --> N2 --> INSERT
    api --> N3 --> UPDATE
    api --> N4 --> DELETE_R
    ragApi --> I2 --> RPC
    fetch --> I1
    fetch --> I3
    fetch --> I4
    fetch --> I5
    fetch --> G1

    I1 -.->|"backfill, 10 rows per call"| RPC
    I3 -.->|"findSimilarEntries, threshold 0.6"| RPC
    I5 -.->|"gemini-3.1-flash-image"| AI
    G1 -.->|"local skia-canvas render, no AI call"| IMG["lib/image"]
```

---

## RAG Pipeline (End-to-End)

```mermaid
sequenceDiagram
    actor User
    participant Frontend as Next.js
    participant Server as Elysia
    participant Gemini as Gemini API
    participant DB as Supabase/pgvector

    Note over User,DB: 📝 Write Diary Entry (embedding is opt-in)
    User->>Frontend: content + tag + mood (and an optional second feeling) + consent flag
    Frontend->>Server: POST /notes { content, tag, mood, moodIntensity, moodMix, allowAi }
    alt allowAi = true
        Server->>Gemini: gemini-embedding-001 (content)
        Gemini-->>Server: vector[1536]
    else no consent
        Note over Server: embedding stays null — the text is stored locally only
    end
    Server->>DB: INSERT diary_entries(content, tag, mood, mood_intensity, embedding)
    DB-->>Server: row
    Server-->>Frontend: 201 { id, mood, ... }
    Frontend-->>User: ✅ saved

    Note over User,DB: 🔍 Semantic Search
    User->>Frontend: "What did I write about vacation?"
    Frontend->>Server: POST /search/semantic { query, threshold?, limit? }
    Server->>Gemini: embed the query
    Gemini-->>Server: query_vector[1536]
    Server->>DB: db.rpc('search_diary_entries', { threshold 0.6, limit 5 })
    DB-->>Server: hybrid rows (keyword + cosine)
    Server-->>Frontend: results[]
    Frontend-->>User: 📄 related entries

    Note over User,DB: 💬 RAG Chat
    User->>Frontend: "Summarize my feelings about work"
    Frontend->>Server: POST /chat { query }
    Server->>Gemini: embed the query
    Gemini-->>Server: query_vector
    Server->>DB: findSimilarEntries(query, 0.6, 5)
    DB-->>Server: top 5 matching entries
    Server->>Gemini: gemini-3.5-flash (system: context + question)
    Gemini-->>Server: token stream
    Server-->>Frontend: text/plain stream
    Frontend-->>User: 💬 answer

    Note over User,DB: 🎨 Mood Illustration (no AI call)
    Frontend->>Server: POST /notes/:id/image { seed?, mix? }
    Server->>DB: read mood / mood_mix for the entry
    DB-->>Server: stored mood (one group, or up to three blended)
    Server->>Server: lib/image render with skia-canvas
    Server-->>Frontend: image/jpeg + ETag

    Note over User,DB: 🧩 Backfill after consent
    Frontend->>Server: POST /ai/index
    Server->>DB: 10 rows without embedding
    Server->>Gemini: embed each row
    Server-->>Frontend: { indexed, remaining }
```

---

## Database Schema

```sql
-- Table: diary_entries
CREATE TABLE diary_entries (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content    TEXT NOT NULL,
    tag        TEXT,                          -- 'General', 'Work', 'Idea', 'Feeling'
    created_at TIMESTAMPTZ DEFAULT now(),
    embedding  VECTOR(1536)                   -- gemini-embedding-001
);

-- Index: HNSW for fast approximate nearest-neighbor search
CREATE INDEX diary_entries_embedding_idx
    ON diary_entries
    USING hnsw (embedding vector_cosine_ops);

-- Function: match_diary_entries (pure vector similarity)
CREATE FUNCTION match_diary_entries(
    query_embedding VECTOR(1536),
    match_threshold FLOAT,
    match_count     INT
) RETURNS TABLE (
    id         UUID,
    content    TEXT,
    tag        TEXT,
    created_at TIMESTAMPTZ,
    similarity FLOAT
) LANGUAGE sql STABLE AS $$
    SELECT
        id, content, tag, created_at,
        1 - (embedding <=> query_embedding) AS similarity
    FROM diary_entries
    WHERE embedding <=> query_embedding < 1 - match_threshold
    ORDER BY embedding <=> query_embedding
    LIMIT match_count;
$$;

-- Function: search_diary_entries (hybrid keyword + vector)
CREATE FUNCTION search_diary_entries(
    query_text      TEXT,
    query_embedding VECTOR(1536),
    match_limit     INT,
    keyword_weight  FLOAT,
    semantic_weight FLOAT
) RETURNS TABLE (...) LANGUAGE sql STABLE AS $$
    SELECT ...
    ORDER BY (
        keyword_weight * ts_rank(to_tsvector('english', content), plainto_tsquery('english', query_text)) +
        semantic_weight * (1 - (embedding <=> query_embedding))
    ) DESC
    LIMIT match_limit;
$$;
```

---

## Page Routing Map

| Path | Component(s) | Status |
|------|-------------|--------|
| `/` (index) | DiaryForm + DiaryList + AIGenerator | ✅ ใช้งานได้ |
| `/diary` | DiaryForm + DiaryList + AIGenerator | ✅ (ซ้ำกับ `/`) |
| `/search` | SemanticSearch + DiaryChat | ✅ ใช้งานได้ |
| `/historyBoard` | DiaryList | ✅ ใช้งานได้ |
| `/favorite` | Placeholder | ⏳ ยังไม่ทำ |
| `/setting` | Placeholder | ⏳ ยังไม่ทำ |
| `/user` | Placeholder | ⏳ ยังไม่ทำ |
| `/login` | Placeholder | ⏳ ยังไม่ทำ |
| `/register` | Placeholder | ⏳ ยังไม่ทำ |

---

## Architectural Observations

### ✅ สิ่งที่ทำได้ดี
- **Eden Treaty** ให้ type safety ข้าม client-server โดยตรง
- **TanStack Query** จัดการ cache + refetch (staleTime 30s, ไม่ refetch ตอนสลับแท็บ)
- **pgvector HNSW index** + hybrid search function ที่รองรับทั้ง keyword และ semantic
- **แยก route เป็นโมดูลแล้ว**: `index.ts` เหลือ 124 บรรทัด (CORS, origin check, request id, error handler, `/` และ `/health`) ส่วน 21 route อยู่ใน `modules/{user,notes,ai,data,image}`
- **Auth ครบและไม่เก็บ session ใน localStorage**: 7 route, session อยู่ใน httpOnly cookie (`lib/cookies.ts`) และทุก query ผ่าน anon key + RLS
- **Rate limit สองชั้น**: ต่อ IP ก่อนล็อกอิน (กันเดารหัส) และต่อผู้ใช้ต่อ route หลังล็อกอิน
- **มีหลักฐานคุณภาพ ไม่ใช่แค่คำกล่าวอ้าง**: `.qa/` registers, gate ที่รันจริงทุกครั้ง, CI (lint + audit + build + e2e) และ mutation test ที่พิสูจน์ว่าเทสต์ล้มได้

### ⚠️ จุดที่ควรปรับปรุง
1. **CSP ยังเป็น Report-Only** — Next ฉีด inline script/style จึงต้องทำ nonce ก่อนบังคับใช้ ไม่งั้นหน้าเว็บพัง
2. **Integration test ครอบเฉพาะชั้นที่ยังไม่ล็อกอิน** (`server/tests/integration.test.ts`) — route ที่ต้องมี session ยังทดสอบด้วยมือและ e2e
3. **`/diary` ยังซ้ำกับ `/`** ในแง่ข้อมูล — หน้าแรกเป็นที่เขียน, `/diary` เป็น studio ที่กรอง/สรุป แต่ทั้งคู่ดึงชุดรายการเดียวกัน
4. **Renderer ภาพเป็น CPU-bound** (skia-canvas) ใน serverless function — ยังไม่วัด cold start และ p95 ต่อคำขอ
5. **Deployment ล้าหลัง repository** — หน้า `/privacy`, `/forgot-password`, `/robots.txt` ตอบ 404 บน production เพราะ Vercel ไม่ได้ deploy `main` (บันทึกเป็น D6 ใน `.qa/DEPLOYMENT.md`)
6. **ไม่มี metrics** — มีแค่ `/health` (shallow + `?deep=1`) ยังไม่มี latency/error rate ต่อ route

### 🧭 Suggested Next Steps
1. [x] Implement Supabase Auth + login/register pages (เพิ่ม forgot/reset แล้ว)
2. [x] Refactor `index.ts` → split into modules
3. [x] Add error middleware (Elysia `.onError()`)
4. [x] Add request validation with Elysia schema
5. [ ] บังคับ CSP (ต้องมี per-request nonce ก่อน)
6. [ ] เขียน integration test สำหรับ route ที่ต้องล็อกอิน
7. [ ] วัด cold start และ p95 ของ `/notes/:id/image`
8. [ ] ให้ Vercel deploy `main` แล้วตรวจซ้ำด้วย e2e
