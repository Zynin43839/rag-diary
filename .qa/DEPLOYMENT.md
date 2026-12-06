# Deployment and observability register — RAG-Diary

Written 24 November 2026. Deployment targets are read from the repo's own config.
The live hosts were **not** contacted in that first pass; the checks dated 6 December
in section 8 did contact production, and those rows are measured rather than read.

---

## 1. What deploys where

| Part | Host | Config in repo |
| --- | --- | --- |
| Frontend (Next.js 16) | Vercel | `frontend/next.config.ts`; `/api/*` is rewritten to the API host |
| API (Elysia) | Vercel, **Node runtime** (Bun locally) | `server/vercel.json` (no `bunVersion`) + `"type": "module"` |
| Database | Supabase (Postgres + pgvector) | `server/src/lib/schema.sql` + `server/migrations/` |

The browser only talks to the Next.js origin; the API is reached through the
rewrite, which keeps the session cookie first-party.

## 2. Environment

Required in every environment (names only, never values):

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | project URL |
| `SUPABASE_ANON_KEY` | public key; RLS stays enforced |
| `GEMINI_API_KEY` | embeddings, chat, summaries, images |

Required on the host only:

| Variable | Purpose |
| --- | --- |
| `FRONTEND_ORIGIN` | CORS allow-list; locally the code falls back to `http://localhost:3000` |
| `SUPABASE_DB_URL` | only for `bun run migrate` and the one-off `bun run apply:schema`; never needed at runtime |

Optional:

| Variable | Purpose |
| --- | --- |
| `ERROR_WEBHOOK_URL` | receives the JSON error report; without it, errors go to the log only |

`.env.example` documents all of them. A missing variable is reported once at boot
by `server/src/lib/env-check.ts`, by name only.

## 3. Schema before the code

Vercel builds the two apps from a commit and never touches Postgres. The schema moves
separately, and the order matters because the server calls objects that a migration creates.

| Step | Command | Expected |
| --- | --- | --- |
| 1 | `cd server && bun run migrate --verify` | exits non-zero while a file is pending |
| 2 | `bun run migrate --baseline --yes` (once, on the hand-built database) | records the files already in place, executes nothing |
| 3 | `bun run migrate --apply 2026-12-03_ai_consent.sql` | applies, then the four probes pass |
| 4 | `bun run migrate --apply 2026-12-04_demo_sample.sql` | applies, then the four probes pass |
| 5 | deploy | the first AI request answers 403 `consent_required` before consent, not 500 |

Applied on 6 December 2026. Before that run the production database had none of the objects
the repository expects: `ai_consent_events`, `diary_entries.is_sample` and the
`match_sample_only` argument on both search functions were each counted as zero by SQL.
The run recorded 14 existing files as a baseline, then applied the two December files, and
`schema_migrations` now holds all 16 with a checksum each. The four probes pass, and both
functions still answer the old three-argument and five-argument calls, so the deployed server
kept working throughout.

One failure happened on the way, and it is worth keeping. `2026-12-04_demo_sample.sql` first
defined the two functions as `language sql ... set hnsw.ef_search = 100`, which Supabase refuses
with 42501 because the role is not a superuser and the extension has not registered that GUC when
the function is created. The project had already solved this on 25 November with a plpgsql body
that calls `set_config('hnsw.ef_search', '100', true)`. The December file had reintroduced the
broken form. It now follows the November pattern, and a checker fails if the header form returns.

The script records name, checksum and time in `schema_migrations`, one file per transaction.
It refuses `--apply-all` and `--baseline` without `--yes`, because a blind run is wrong on a
database that was built by hand. `bun run migrate --verify` is the gate: it fails while any
file is unapplied or its checksum moved after review.

## 4. Health

`GET /health` answers without touching the database:

```json
{ "ok": true, "uptimeSeconds": 4, "missing": [] }
```

`GET /health?deep=1` adds one database round-trip:

```json
{ "ok": false, "uptimeSeconds": 6, "missing": [],
  "database": { "ok": false, "ms": 43, "reason": "unreachable" } }
```

- `ok` is false when a required variable is missing or the deep probe fails, so a
  monitor can separate "up but misconfigured" from "down".
- `reason` is a short code (`unreachable`, `missing_table`, `unauthorized`,
  `query_failed`), never the provider's message.
- The response carries no secret and is `Cache-Control: no-store`.
- On this machine the deep probe reports `unreachable`: the working copy cannot
  reach the Supabase host. That is the probe working, not a bug.

## 5. Rollback

Vercel keeps every deployment, so the rollback path is "promote the previous
deployment" in the project's Deployments tab. Two things make it safe here:

- Migrations are additive and idempotent, so an older app can run against the
  newer schema. `2026-11-23_vector_search_tuning.sql` is the only file that
  requires an extension, and it only adds a function setting.
- No rendered image is stored server-side, so a rollback has no data to reconcile.

## 6. Observability

| Capability | Status |
| --- | --- |
| Request logs | Vercel function logs (console output) |
| Request ids | **Yes**: every response carries `x-request-id`, and the 500 body repeats it for the user |
| Structured logging | Errors are one JSON line (`code`, `message` ≤200 chars, `requestId`, `route`, `at`) |
| Error tracking | **Pluggable**: `reportError` posts the same JSON to `ERROR_WEBHOOK_URL` when set; the log is the fallback |
| Metrics (latency, error rate) | **None** |
| Alerting | **Yes**: `.github/workflows/uptime.yml` probes `/health?deep=1` every 15 minutes and fails the run |
| Health endpoint | Shallow and deep (`?deep=1`) |
| Log hygiene | Errors never carry payloads (see `.qa/SECURITY.md` S3) |

## 7. Gaps

| # | Gap | Why it matters | Status |
| --- | --- | --- | --- |
| **D1** | Error tracking | A 500 in production is only visible to whoever reads the logs | **Addressed**: `reportError` writes one JSON line and forwards it to `ERROR_WEBHOOK_URL` when set. Pointing it at Sentry still needs an account and a DSN |
| **D2** | No request id | Cannot follow one request across log lines | **Done**: `x-request-id` on every response; the 500 body repeats it |
| **D3** | `/health` is shallow | Says nothing about the database | **Done**: `?deep=1` runs a HEAD count and returns `{ ok, ms, reason }` |
| **D4** | No uptime monitor | Nobody is told when the host is down | **Done**: scheduled workflow every 15 minutes, fails on non-200 or `ok:false`. Set `HEALTH_URL` as a repo variable to point it elsewhere |
| **D5** | Rollback undocumented in the repo | The next person may redeploy instead of promoting | **Done**: README section "Deploy and rollback", detail here |
| **D6** | **The deployed build was behind the repository** | 25 Nov: `https://rag-diary-app.vercel.app` answered `/`, `/login` = 200 but `/privacy`, `/forgot-password`, `/reset-password`, `/robots.txt` = **404**, and the served HTML still carried the `fredoka` font class that was removed before these commits. `https://rag-diary-api.vercel.app/health` = **404**, so the API predated the health route too. **Cause, found 26 Nov**: both projects were created by `vercel deploy` from the CLI, which links only the local folder (`.vercel/project.json`); `project inspect` showed `Git Repository: Not connected`, so no push could ever have deployed | **Closed 26 Nov**: `vercel git connect` on both projects, then `rootDirectory` set to `frontend` / `server` through the Vercel API, because a Git build at the repo root has no `package.json` for either app. Proof: the push of `cad7057` produced `source=git` deployments for both projects, and the production domains carry that deployment (`alias` includes `rag-diary-app.vercel.app`, `-git-main-…` and the same for the API). API uptime reset to 103 s on the new build |
| **D7** | **The first API deploy returned 500 on every route** | The Vercel log said `ResolveMessage {} / Bun process exited with exit status: 1`: Bun failed to resolve a module at start-up. `server/src/lib/image/render.ts` imported `skia-canvas`, a native binary, at module scope, so the whole function died before serving `/health` | **Fixed 26 Nov**: the import is deferred to the first render, so a host without the binary loses the image route only. Verified on production: health 200, deep 200 with `database.ok`. The paint itself is D9 |
| **D9** | **The illustration route answered 503 on Vercel** | `POST /notes/:id/image` returned `{"code":"image_unavailable"}`; the function log said `Cannot find package 'skia-canvas' from /var/task/server/src/lib/image/render.js`, while every other route worked. The Bun preset bundles the server and ships no `node_modules`, so a native package cannot be loaded. `functions.includeFiles` cannot help: with this preset it fails the build (`The pattern "src/index.ts" defined in functions doesn't match any Serverless Functions inside the api directory`) | **Closed 26 Nov, option 1**: the API now runs on the **Node runtime**. `bunVersion` is gone from `vercel.json` and `package.json` has `"type": "module"` - Elysia documents both requirements, and the first attempt failed at invoke because the second was missing. Node functions are traced with npm's file tracer, which copies `node_modules` and the `@skia-canvas/linux-x64-glibc` binary. **Two real portability bugs surfaced and were fixed**: 45 relative imports had no extension (Node ESM does not guess), and `import.meta.dir` is a Bun extension that is `undefined` on Node, so `join()` threw at module load. Verified: preview 6/6, then production 6/6 with `POST /notes/:id/image` returning `200 image/jpeg`, 89,490 bytes |
| **D10** | **A provider failure reached the browser as an empty reply** | `/chat` streamed, so it committed `200` before the first token. When Gemini answered `429 RESOURCE_EXHAUSTED` and `503 UNAVAILABLE`, the SDK retried three times, threw, and the client got **200 with 0 bytes** after 7-22 s (three calls in a row: 0, 0, 0) | **Closed 27 Nov.** The answer is buffered: `200` with text, `503 {"code":"ai_unavailable"}` when the provider fails, `502 {"code":"ai_empty"}` when it returns nothing. Retries are off and the call is capped at 60 s, because the default retry chain turned a dead provider into a **297 s** request, one step from the platform's 300 s limit. The classifier reads the SDK error type (`AI_*`) and walks the `cause` chain for a `statusCode` before looking at the message, after three different failure shapes in one hour; a `TypeError` from our own code still returns a 500. Verified: invalid key on a preview → `503 ai_unavailable` in 769 ms; production with a live quota → `200 text/plain`, 257 bytes in 5.7 s; the UI maps the code to "the assistant is unavailable, please try again later" |
| **D11** | **Production painted on a flat sheet: the paper texture was never in the function** | The renderer built the texture path at run time (`import.meta.url` + join), so nothing traced the file into the bundle. The added warning fired on the first production render: `[image] paper texture missing, painting on a flat sheet: /var/task/server/src/lib/image/paper.jpg`. Nothing failed, no test caught it, and every entry since the runtime switch had been painted without grain | **Fixed 26 Nov**: the texture is generated into `paper.data.ts` by `design-notes/emit_paper.py` and decoded once per instance, so it is a module import the bundler cannot miss. Round trip verified (338,137 bytes, sha256 `5695d4e02d0e1cdf`); the production log no longer carries the warning and the payload grew from ~70 KB to ~96 KB. This removed the last filesystem read from the server |
| **D12** | **Schema migrations were not applied to production** | The server calls `ai_consent_events`, `diary_entries.is_sample` and the search functions with `match_sample_only`; the live database had none of them, so a deploy would have answered 500 on every AI route and on the consent screen | **Closed 6 Dec**: baseline of 14 files, then both December files applied through `server/scripts/migrate.ts`; 16 rows in `schema_migrations`, four probes pass, old call signatures still resolve |
| **D8** | **The first Git build of the frontend failed to typecheck** | `../server/src/modules/notes/note.ts(...): TS7031` on every handler and `Cannot find module 'elysia'`, ending in `Failed to type check`. `frontend/tsconfig.json` still listed `../server/src/index.ts` in `include`, a leftover from the Eden Treaty commit, so `next build` compiled **446 server files**. Nothing in the frontend imports `@server` any more; the client casts the treaty boundary once in `lib/api.ts`. CI had masked it since 14 Nov: the frontend job ran `cd ../server && bun install`, so the typecheck always found the server's packages | **Fixed 26 Nov**: the include entry, the unused `@server/*` path alias and `rootDir: ".."` are gone, and `tsc --listFiles` now shows **0** server files. That install step is removed from the frontend CI job, so CI fails the way the host does if this returns. The QA gate also fails on `../server` in that tsconfig, proven by feeding it the old content (the rule fires; it stays quiet on the current file). A CLI deploy could not have caught this either: it uploads one folder, so the parent path resolved to nothing |

**Still open after D1-D12:** metrics (latency and error rate per route) and a vendor
error tracker. D10, the streaming error path, closed on 27 Nov. Every push to `main` now builds both projects, so a push that breaks one
of them fails visibly in Vercel rather than silently leaving an old build in place.

**Which runtime, and why it matters.** Locally the server runs on Bun
(`bun run src/index.ts`). On Vercel it now runs on the **Node runtime**, because the Bun
runtime bundles the server and ships no `node_modules`, which makes any native package
unusable (D9). Two consequences worth remembering: relative imports must carry `.js`,
and `import.meta.dir` does not exist. Both are fixed in the code, and the preview
deployment is the cheapest place to catch the next one.

**Preview deployments need their own variables.** Vercel scopes variables per
environment, and the API refuses to boot without `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
`GEMINI_API_KEY` and `FRONTEND_ORIGIN`. The first three are copied into the Preview
scope; `FRONTEND_ORIGIN` is set to the production frontend origin there, which is enough
for API tests and wrong for a preview frontend's CORS - set it per preview if that is
ever needed. Previews are behind Vercel Authentication; the project has a protection
bypass secret, and a test sends it as `x-vercel-protection-bypass`.

**How a release works now.** Push to `main`; Vercel builds `frontend` and `server`
separately from the same commit and reassigns both production domains when the build
is green. Nothing needs to be run by hand, and a red build leaves the previous
deployment serving traffic. A manual `vercel deploy` no longer works from inside
`frontend/` or `server/`: with a Root Directory set, the CLI resolves a path *below*
the folder and fails (`~\...\server\server does not exist`), so a manual release is
`vercel deploy --prod` from the repository root, or a push.

**A test is only a test of where it pointed.** Two browser checks in this project were
reported against production while their script hardcoded `localhost:3000` and a local
server was running, which is how D9 reached a "verified" state that was false. A
browser check must print the origin it hit, and take it from `BASE`, not a literal.

**How "is production the same as my repository?" is answered.** Three things, in order,
because any one alone can be true while the others are false:

1. **The tree.** Every tracked file is hashed as a git blob and compared with the blob
   recorded in `HEAD`, plus `git diff --numstat HEAD`. 26 Nov: 302 files, 58,200 lines,
   220 byte-identical, 82 identical after CRLF -> LF, **0 different**, working tree clean.
2. **The deployment.** Both production deployments report the same commit as `HEAD`
   (`0deca93`), branch `main`, and their build logs say
   `Cloning github.com/Zynin43839/rag-diary (Branch: main, Commit: 0deca93)`.
3. **The served output.** Strings that exist only in the current source are looked for
   in the bytes the host actually sends. 26 Nov: the deployed chunk
   `/_next/static/immutable/chunks/3rgz1fr9wljdg.js` contains `เพิ่มอารมณ์ที่สอง` and
   `ภาพจะผสมสองอารมณ์เข้าด้วยกัน` from `frontend/src/lib/i18n/th.ts`, and `/` returns
   `สร้างภาพประกอบ`.

**What cannot be compared.** Vercel does not expose the built file tree
(`GET /v6/deployments/:id/files` answers `File tree not found`), so the deployed
artifacts cannot be diffed byte for byte from outside. A commit match plus served bytes
plus behaviour is the strongest available evidence, and it is what the entries above
record. If a byte-level artifact diff is ever required, it needs the build output
mirrored somewhere (for example `vercel build` in CI, uploaded as an artifact).

## 8. Verification

| Date | Check | Result |
| --- | --- | --- |
| 2026-11-24 | `bun run build` (frontend) | success, 39 s, 12 static routes |
| 2026-11-24 | `GET /health` on the local server | `200 {"ok":true,"uptimeSeconds":6,"missing":[]}` |
| 2026-11-24 | `GET /health?deep=1` | `{"ok":false,...,"database":{"ok":false,"ms":43,"reason":"unreachable"}}` — correct: this machine cannot reach Supabase |
| 2026-11-24 | `x-request-id` on a 401 | present (`eb373ae2-...`) |
| 2026-11-24 | missing-variable behaviour | `ok:false` with the missing name when a required variable is unset |
| 2026-11-24 | `ci.yml` parses | 3 jobs, 7 / 6 / 5 steps |
| 2026-11-24 | `uptime.yml` parses | 1 job, 1 step, cron `*/15 * * * *` |
| 2026-12-06 | production `GET /consent` without a session | **401**, so the route exists; it answered 404 before the deploy |
| 2026-12-06 | demo reset after the deploy | 6 deleted, 6 inserted, 3 embedded |
| 2026-12-06 | search before consent | **403 `consent_required`**, the check that proves the table and the guard are live |
| 2026-12-06 | grant, then search | 201 with policy `2026-12-04`, then 200 with a sample entry |
| 2026-12-06 | `POST /notes/:id/image` | 200 `image/jpeg`, 101,450 bytes, etag present |
| 2026-12-06 | `POST /chat` | 200 `text/plain; charset=utf-8`, 908 bytes |
| 2026-12-06 | `POST /ai/imagine` | 503 `image_unavailable`, the demo behaviour |
| 2026-12-06 | withdraw consent | 200, `granted: false` |
