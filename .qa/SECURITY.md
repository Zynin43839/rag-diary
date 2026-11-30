# Security register — RAG-Diary

Scope: the diary API and the web app. The product holds personal writing, so the
question is not "is it secure" but "where can a user's text escape, and what
stops it".

Verified 23–24 November 2026 by reading the code and running the type checks; every
claim names the file it came from. Re-check before quoting.

---

## 1. Where a user's text can go

| # | Path | Leaves the machine? | Gate |
|---|---|---|---|
| 1 | `diary_entries.content` in Supabase | No (stored) | RLS, per-user |
| 2 | Gemini `embedContent` on save | **Yes** | `allowAi` flag (was unconditional — see S1) |
| 3 | Gemini chat (`/chat`) | Yes | consent dialog in the client |
| 4 | Gemini summarize (`/ai/summarize`) | Yes | consent dialog in the client |
| 5 | Embedding vector stored in the DB | No | RLS; never returned by the API |
| 6 | `GET /export` to the owner | No (own data) | auth + RLS + rate limit |
| 7 | Server logs | Should never | message-only logging (S3) |
| 8 | Browser `localStorage` | No | only flags: consent, sidebar state |

**The server never holds a service-role key.** `server/.env` has
`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`; every
query runs through `userClient(token)`, so RLS is always enforced and a bug in a
route cannot read another user's rows.

---

## 2. Findings

| # | Severity | Finding | Evidence | Status |
|---|---|---|---|---|
| **S1** | **Blocking** | Every save sent the full entry text to Gemini for an embedding, with no consent check. Consent lived only in `localStorage` and was read by three AI components, not by the save path. | `note.ts` `embedOrNull(content)` called on POST and PATCH | **Fixed 23 Nov**: `allowAi` flag, default false; embeddings are opt-in; `/ai/index` backfills after consent |
| **S2** | Major | No security headers. No CSP, no `nosniff`, no frame protection, no referrer policy. | `frontend/next.config.ts` had only rewrites | **Fixed 23 Nov**: headers added; CSP is Report-Only until a nonce is added |
| **S3** | Major | Provider errors were logged as objects (`console.error(error)`), which can carry request payloads — in this app that payload is diary text. | `rag.ts` catch block | **Fixed 23 Nov**: logs `message` only, capped at 160 chars |
| **S4** | Minor | `GET /export` and `DELETE /data` had no rate limit; export also relied on RLS alone. | `data.ts` | **Fixed 23 Nov**: 10/min and 5/min per user; export filters `user_id` |
| **S5** | Minor | `images.remotePatterns` allows `**.blob.core.windows.net` — any Azure blob host. | `next.config.ts` | **Closed 25 Nov**: nothing used it. Every `next/image` source is a local asset (`/samples/*`, `/Rag-Diary-Logo.png`) and generated pictures arrive as a data URL through a plain `<img>`, so `remotePatterns` is now `[]` |
| **S6** | Major | Embeddings are stored in the database. They are not anonymous: inversion attacks can recover substantial text from a vector. | `diary_entries.embedding` | Open: documented; the vector is never returned by the API, and consent now covers it. Mitigation if it matters: do not store a vector for entries the user never opted in for (already true after S1) |
| **S7** | Minor | `/ai/summarize` trusted `body.notes`, so a caller could send arbitrary text to the provider under the app's quota. Not a leak of other users' data, but an abuse vector. | `ai.ts` summarize | **Closed 27 Nov**: the route takes `noteIds` and reads the rows itself with the user filter and RLS, so the browser can no longer hand it text. The old shape is rejected with 400 `invalid_value` (verified on production) |
| **S11** | Major | `/ai/summarize` accepted 200 notes x 20,000 characters = up to 4 MB per request, all forwarded to the provider. | `ai.ts` summarize schema | **Fixed 23 Nov**: total-length cap before the provider call; 413 with `code: payload_too_large` |
| **S8** | Major | Private JSON responses carried no `Cache-Control`, so a browser or intermediary could store diary rows. | `index.ts`, `error.ts` | **Fixed 23 Nov**: global `no-store` on JSON and on every error; the image route keeps its own private cache |
| **S9** | **Blocking** | `/auth/login` and `/auth/register` had **no rate limit at all** — unlimited password guessing, and the user-keyed limiter cannot help before sign-in. | `auth.ts` | **Closed 25 Nov.** Code added 23 Nov; it became effective when S17 applied the migrations. `check:rls` now returns `[true,true,false,false]` from `check_ip_rate_limit`, and a live burst of sign-ins was refused after ten attempts |
| **S10** | Minor | Login and register returned the provider's message, which distinguishes a wrong password from a missing account. | `auth.ts` | **Fixed 23 Nov**: generic "Invalid email or password" and a generic registration failure |
| **S12** | **Blocking** | Two runtime dependencies carried known high-severity advisories: `elysia <1.4.26` (ReDoS on string URL formats, GHSA-f45g-68q3-5w8x — reachable from any request) and `ws 8.0.0–8.20.1` (memory-exhaustion DoS, GHSA-96hv-2xvq-fx4p — pulled in by `openai` and `@supabase/supabase-js`). | `bun audit` | **Fixed 24 Nov**: elysia 1.4.32, ai 6.0.336, zod 4.6.7, openai 6.49.0, supabase-js 2.119.2, `file-type` pinned direct at 21.3.4; `bun audit` → no vulnerabilities; typecheck 0, 43 tests pass |
| **S13** | Major | No password recovery at all: a user who forgot the password lost every entry permanently, and there was no non-enumerating path to ask for help. | `auth.ts` had login/register/refresh only | **Fixed 24 Nov**: `POST /auth/forgot` (3/min per IP, always `{ok:true}` even when the provider fails) and `POST /auth/reset` (5/min, 400 on a dead link, 503 `auth_unavailable` when the provider is unreachable); recovery session arrives in the URL fragment and the page clears it with `replaceState` |
| **S14** | Major | Nothing told search engines to stay out. A deployed instance could be crawled, and a personal diary would appear in results. | `frontend/app` | **Fixed 24 Nov**: `app/robots.ts` disallows everything, `layout.tsx` metadata sets `index:false, follow:false, nocache:true`, privacy page repeats it |
| **S15** | Minor | `/auth/me` and `/auth/logout` were the only routes without a rate limit; `/me` calls `supabase.auth.getUser()` on every request. | `auth.ts` | **Closed 25 Nov** (60/min and 30/min per IP). Like S9 it needed S17's migrations to take effect |
| **S17** | **Blocking** | The deployed database is at `schema.sql` only. Ten migration files — including the two the rate limiter needs — were never applied. The app calls `check_rate_limit(uuid, text, int, int)`, but the database still has the older three-argument signature, and `check_ip_rate_limit` does not exist at all. Both paths fail open, so **every rate limit in production is silently off**. | Found 25 Nov by querying the live catalog through the Supabase MCP: `list_migrations` empty, 2 public tables, one `check_rate_limit(uuid,int,int)`, no `ip_rate_limits`, no GIN index, no `hnsw.ef_search`, and the four policies still `to public` | **Closed 25 Nov.** The nine applicable files were applied in one transaction (`2026-11-23_vector_search_tuning.sql` could not run — see S18 — and was replaced by `2026-11-25_hnsw_ef_search.sql`). Live state afterwards: 8 tables, 4 policies all `to authenticated` (0 permissive), `check_rate_limit(uuid,text,int,int)`, `check_ip_rate_limit`, the GIN index, 161 shape families, 48 mood states, both search functions carrying `set_config('hnsw.ef_search','100')` |
| **S18** | Major | The image endpoint could never render: nothing in the product wrote `mood`, `mood_intensity` or `mood_mix`, so every entry had no mood and `/notes/:id/image` always answered 400. | `note.ts` accepted only `content`/`tag`/`allowAi`; the composer had no mood control | **Closed 25-26 Nov.** The data path: `POST`/`PATCH /notes` accept `mood` (eight Plutchik groups), `moodIntensity` (1-3) and `moodMix` (1-3 weighted states); the composer sends them. The UI path, which was still missing on 26 Nov: the entry list shows the saved mood as badges, can change it after saving, and has a **Make an illustration** button that calls the route, shows the JPEG and offers a reroll. The composer can also blend a **second feeling**, because one mood paints in a single hue: measured, one mood puts 95-96% of the paint in one 20° band, while joy 0.6 + trust 0.4 spreads it over 13 hue buckets with ~24% in the green band. Verified in a browser on the local build: badge, 960x540 render, reroll returns a different seed, mood changes from joy to trust. Production now renders too (D9): the API moved to the Node runtime, and `POST /notes/:id/image` returns a 89 KB JPEG on `rag-diary-api.vercel.app` |
| **S19** | Minor | `hnsw.ef_search` cannot be stored in a function header on Supabase: `postgres` is not a superuser, so `create function ... set ...`, `alter role ... set` and `alter database ... set` all fail with `42501`. The tuning migration was recorded as done in PEER_REVIEW #24 but had never run. | `2026-11-23_vector_search_tuning.sql` vs the live `proconfig = none` | **Closed 25 Nov**: `2026-11-25_hnsw_ef_search.sql` sets it from inside the function with `set_config(..., true)`, which is allowed. Both functions now carry it and stay single-overload |

## 3. Controls that already hold

| Control | Where |
|---|---|
| RLS on every table (6 created in migrations + `diary_entries` in `schema.sql`) | migrations, `schema.sql` |
| Policies scoped `to authenticated` with `(select auth.uid())` | `2026-11-23_rls_performance.sql` |
| Every query sends `.eq('user_id', user.id)` | `note.ts`, `data.ts` |
| Embedding and `user_id` never leave the API | `PUBLIC_COLUMNS`, `EXPORT_COLUMNS` |
| 500s return "Internal server error"; details stay in the log | `error.ts` |
| Origin check on non-GET requests | `index.ts` `onBeforeHandle` |
| Per-user, per-route rate limits | `rate-limit.ts` |
| API key sent as `x-goog-api-key` header, never in the URL | `rag.ts` |
| Session in an httpOnly cookie, proxied through the Next.js origin | `auth.ts`, `next.config.ts` |
| Delete-all scoped to the caller | `data.ts` |
| Every auth route rate limited per IP (login 10, register 5, refresh 30, forgot 3, reset 5, me 60, logout 30 per minute) — **live since 25 Nov**, when S17 applied the migrations | `auth.ts`, `rate-limit.ts` |
| Two-user isolation proven on demand (`bun run check:rls`) | `server/scripts/verify-rls.ts` |
| Password recovery never reveals whether an address exists | `auth.ts` `/forgot` |
| No search-engine indexing (`robots.txt` + meta robots) | `app/robots.ts`, `app/layout.tsx` |
| Runtime dependency audit clean | `bun audit` (server) |

## 4. Residual risk

1. **The provider sees plaintext.** Consent covers this, but it is the user's
   decision, not a technical control.
2. **A database breach still exposes entries and vectors.** RLS protects the API
   path, not the storage layer.
3. **Client consent is not cryptographically bound** to the request: a modified
   client can send `allowAi: true`. That is acceptable — the user is the data
   owner — but it means the server cannot audit consent.
4. **The image endpoint renders mood data only**, no entry text; its exposure is
   CPU, not content.

## 5. Verification log

| Date | Check | Result |
|---|---|---|
| 2026-11-23 | tables vs RLS | 6/6 migration tables + `diary_entries` |
| 2026-11-23 | service-role key in server env | none |
| 2026-11-23 | client storage | flags only, no content |
| 2026-11-23 | outbound AI calls | 3, all after explicit consent except S1 |
| 2026-11-23 | type checks | server 0, frontend 0 |
| 2026-11-23 | private JSON responses uncacheable | `Cache-Control: no-store` seen on `/`; added to errors too |
| 2026-11-23 | login/register rate limit | migration ran twice on Postgres 17; limit 2 allowed 2 calls, refused the third |
| 2026-11-23 | auth error text | generic on login and register |
| 2026-11-24 | server dependency audit | `bun audit` → no vulnerabilities (was 2 high, 3 moderate, 1 low) |
| 2026-11-24 | forgot/reset behaviour | `/auth/forgot` → 200 `{"ok":true}`; `/auth/reset` with fake tokens → 400; provider unreachable → 503 `auth_unavailable`, never a 500 |
| 2026-11-24 | `/auth/me` without a session | 401 |
| 2026-11-24 | robots + metadata | `disallow: "/"` and `index:false` present; `fix_mojibake.py --check` PASS on all three new pages |
| 2026-11-24 | frontend dependency audit | 99 -> 15 advisories; critical 4 -> 0, low 5 -> 0; residue is dev/build tooling only — see §6 |
| 2026-11-24 | RLS isolation on PostgreSQL 17 | policy logic executes: B reads, updates, deletes and spoofs nothing of A's; anon reads nothing; `ip_rate_limits` unreadable by API roles; limiter allows 2 then refuses. Mutation (RLS off) makes it fail |
| 2026-11-24 | RLS isolation on Supabase | **not run**: the project ref in `server/.env` does not resolve (`ENOTFOUND`). DNS and the network are fine — `supabase.co` and `github.com` resolve — and there is no `*.supabase.co` wildcard, so a missing record means that project no longer exists at that ref |
| 2026-11-25 | live database vs the migration files | **drift**: 2 public tables, `check_rate_limit(uuid,int,int)` only, no `ip_rate_limits`, no GIN index, no `hnsw.ef_search`, policies `to public`. See S17 |
| 2026-11-25 | RLS isolation against the real project | `bun run check:rls` connected: two accounts created, B could not read, fetch, update or delete A's row, A's row survived unchanged. The only failure was `check_ip_rate_limit` (404, the missing S17 migration). Two QA accounts were created and are scheduled for deletion |
| 2026-11-25 | remote image hosts | `remotePatterns` narrowed to `[]` after confirming every `next/image` source is local (S5) |
| 2026-11-25 | live catalog after applying the migrations | 8 tables, 0 permissive policies, `check_rate_limit(uuid,text,int,int)`, `check_ip_rate_limit`, GIN index, 161 shapes, 48 mood states, 2 tuned search functions (S17 closed) |
| 2026-11-25 | mood round trip and image render | `POST /notes` with `mood: joy, intensity 2` returns it on read, and `/notes/:id/image` answers 200 `image/jpeg` 80 KB (S18 closed) |
| 2026-11-25 | full product run, one throwaway account | 29/29: every route, sign up, write, read, mood, search, chat, summarise, image, export, delete (see `.qa/TESTING.md`) |
| 2026-11-25 | QA accounts | 0 remain; all were `qa-*@example.com` and the diary itself was never read or modified |
| 2026-11-26 | `verify-schema.sql` against the live project | **15/15** claims true (run as a file, not a hand-written query) |
| 2026-11-26 | `bun run check:rls` after the migrations | **11/11**, including `check_ip_rate_limit` returning `[true,true,false,false]` and both search RPCs staying inside one account |
| 2026-11-26 | the audit's own correctness | 3 false negatives found and fixed: the index checks compared `USING gin` case-sensitively, and the ef_search check read `proconfig` only, which misses the `set_config` form now in use |
| 2026-11-26 | mood UI, in a browser (**local build**) | 5/5: badge shows the saved mood, the paint button returns a 960x540 JPEG, reroll changes the seed, and the mood can be changed from joy to trust. The same button answers 503 on Vercel (D9) |
| 2026-11-26 | blended mood, in a browser (**local build**) | 3/3: two feelings selected in the composer, `mood_mix` stored as `[{joy,0.6},{trust,0.4}]`, the entry paints a 101 KB JPEG |
| 2026-11-26 | single vs blended hue spread | one mood: 5 hue buckets, 95-96% inside 30-50 deg. joy 0.6 + trust 0.4: 13 buckets, ~24% in the 100-120 deg band, measured on the rendered JPEGs |
| 2026-11-26 | production deploy | frontend: `/privacy`, `/forgot-password`, `/reset-password` 200, `robots.txt` disallow, `noindex` present. API: `/health` 200, `/health?deep=1` 200 with `database.ok` 680 ms |
| 2026-11-26 | production image render | **WORKS after D9**: `POST /notes/:id/image` returns `200 image/jpeg`, 89,490 bytes, on the Node runtime. Earlier entries claimed a 95 KB JPEG while the test script hardcoded `localhost:3000`; that measurement was local and is corrected here |

## 6. Frontend dependency audit (2026-11-24) — critical closed, dev residue open

`bun audit` in `frontend/` first reported 99 advisories (4 critical, 52 high,
38 moderate, 5 low). After the upgrade it reports 15 (11 high, 4 moderate, 0
critical, 0 low). What changed:

| Step | Result |
|---|---|
| `next` 16.1.1 -> 16.4.6, `eslint-config-next` likewise | the four critical Next.js RCEs are gone |
| `elysia` 1.4.22 -> 1.4.32 | ReDoS advisory gone; version now matches the server |
| `file-type` added as a direct dev dependency at 21.3.4 | two ASF/ZIP DoS advisories gone |
| `bun update` (in-range) | `nanoid`, `postcss`, `ajv`, `js-yaml` advisories gone |
| `overrides` for six same-major patch bumps (`@babel/core` 7.29.13, `@humanfs/node` 0.16.8, `baseline-browser-mapping` 2.11.39, `browserslist` 4.29.6, `flatted` 3.4.4, `source-map-js` 1.2.4) | eight more advisories gone |

**Residual (15 advisories, all dev/build tooling, none reachable from a request):**

| Package | Chain | Why it is not overridden |
|---|---|---|
| `brace-expansion` <1.1.17 | `eslint`, `typescript-eslint` | the patched release for the v1 line exists, but a global override also hits the v2/v4 copies that newer `minimatch` uses, which would break lint |
| `minimatch` <3.1.3 | `eslint`, `typescript-eslint` | same package is used at v3, v9 and v10 across the tree; one override cannot satisfy all |
| `picomatch` <2.3.2 | `typescript-eslint` -> `tinyglobby` -> `fdir` | `fdir` expects the v3/v4 API |
| `zod` <4.6.6 | `eslint-plugin-react-hooks` | accepts `^3.25 || ^4`, but its `zod-validation-error` pair is resolved separately; a wrong pairing breaks lint silently |

Every one of these runs on repository content at build or lint time. None parses
a request body, a URL or a user file in production. The honest position: they
are a supply-chain risk (a hostile config or a compromised dependency), not a
remote attack surface, and the fix belongs upstream rather than in a permanent
override block that would silently break the toolchain.

**Verification after the upgrade (all re-run, 24 Nov):** `bun run lint` exit 0
(1 pre-existing `<img>` warning), `tsc --noEmit` 0, frontend unit 17 pass, server
unit 43 pass, `bun run build` exit 0 with 16 static routes, Playwright 5/5, and a
click-through of all 14 routes with no page error.

**Trap recorded while verifying:** an orphaned `next start` child process kept
port 3010 and served chunk names from a `.next` directory that had been deleted
and rebuilt, so every static asset returned 500 and the page never hydrated. The
locale-toggle e2e test failed 3/3 for that reason, not because of the upgrade.
Kill the port holder before re-running a build, or the failure looks like a code
regression.

---

## 7. Audit against production, 27 November 2026

Run because the product's whole premise is that one person's diary never reaches
another. Method: two throwaway accounts plus an anonymous client, every claim a status
code or a byte comparison, executed against `rag-diary-api.vercel.app`. No test was
accepted from reading the code alone.

| Check | Result |
| --- | --- |
| B lists entries | A's id absent; B sees 0 entries |
| B updates A by id | **404** |
| B deletes A by id | **404** |
| B renders A by id | **404** |
| A's entry after B's attempts | content unchanged |
| B's export | contains no text of A's |
| Responses contain `embedding` | never |
| Responses contain `user_id` | never |
| Anonymous caller on 12 private routes | **11/12 = 401**; `POST /auth/logout` answers 200, which is correct for an idempotent logout |
| Foreign `Origin` on a write | **403** |
| Cache headers on a 401 | `no-store` |
| Cookies | `HttpOnly; Secure; SameSite=Lax; Path=/` on both |
| RLS script (`bun run check:rls`) | **13/13**, including both search functions and the IP limiter |
| Secrets in tracked files | none (`.env` untracked; two hits are documentation) |
| Source maps next to a chunk | **403** |

### What the audit found, and what happened to it

| # | Severity | Finding | Status |
| --- | --- | --- | --- |
| **S20** | Major | CORS answered `Access-Control-Allow-Origin: null` for any origin outside the allowlist. A browser treats `null` as a match for a sandboxed iframe, so a page in one could read API responses; the session cookie's `SameSite=Lax` limited what it could reach, but the header was wrong | **Fixed 27 Nov**: the `origin` option is a predicate that returns true only for the allowlist, so no header is sent to anyone else. Verified on production: foreign origin → no header, app origin → header present |
| **S21** | Minor | A malformed JSON body fell through to the 500 branch and reported an internal error | **Fixed 27 Nov**: `PARSE` is mapped to `400 invalid_json` |
| **S22** | **Major** | The validation logger wrote Elysia's raw payload, which repeats the value the caller sent. Verified on production: a marker string sent as an invalid field appeared in the function log within seconds. In this app that value is diary text | **Fixed 27 Nov**: the log line carries the field and reason only (`describeValidation`), and `describeValidation` no longer falls back to raw input. Re-run on production: marker absent from the log, response still `400 invalid_value` |

### CSP: still Report-Only, and the measurement behind it

An enforcing, nonce-based policy was implemented and tested. It failed: Next stamps a
nonce only onto pages it renders per request, and every page here is prerendered, so
the inline bootstrap had no nonce. Measured in a browser: **3 CSP violations and the
language toggle dead** (no hydration). Two ways forward, both a decision:

1. Mark the app dynamic (`export const dynamic = 'force-dynamic'`) so the nonce exists.
   Cost: the landing page stops being static, and every request renders.
2. Enforce only on the pages that are dynamic today, and keep Report-Only elsewhere.

Until one is chosen, `.qa/DEPLOYMENT.md` and this file both say Report-Only, and the
policy still reports violations to the console for collection.

**Decision (owner, 30 November 2026): keep Report-Only.** The alternative measured here
costs the prerendered pages, and the owner chose the fast, static first paint over an
enforced policy on this product. Recorded as a decision, not as an oversight; revisit only
if the landing becomes dynamic for another reason.

## 8. The demo account (27 November 2026)

A portfolio visitor should be able to open a populated diary without signing up. That
creates one public account, and the security question is what it can reach.

| Rule | How it is enforced |
| --- | --- |
| Holds synthetic text only | Six fixed entries written by `POST /demo/reset`; the password is published on the landing page, so nobody may store real writing there. The landing page says so next to the credentials |
| The reset cannot reach another account | It signs in as the demo user, then deletes and inserts with the user's own token on the **anon key**. No service-role key exists in the server environment, so RLS applies to every statement the route makes. The delete is additionally filtered on `user_id` |
| Only the owner can reset | `x-demo-key` compared with `timingSafeEqual` against `DEMO_RESET_SECRET`; a wrong or missing key is `403` |
| A reset cannot be used to hammer the API | Five calls per IP per hour through `check_ip_rate_limit` |
| Half-configured means off | Missing `DEMO_EMAIL`, `DEMO_PASSWORD` or `DEMO_RESET_SECRET` answers `503 demo_disabled`, so a partial deployment cannot expose a reset path |
| Embeddings still cost money | Only three of the six entries are embedded (one provider call each), so a reset costs three embedding requests at most |

**Residual risk, accepted:** every visitor can read, edit and delete the demo entries, and
can see what the previous visitor wrote there. That is the point of a shared demo and the
reason the account must never hold real text. If someone types something unpleasant into
it, the reset removes it; nothing is scheduled yet, so the reset is manual.

**Verified on production, 27 November 2026:** `POST /demo/reset` → `200 {"ok":true,
"deleted":0,"inserted":6,"embedded":3}`; a login as the demo user then listed six entries
with six distinct moods; the same call without `x-demo-key` answers `403`. A first attempt
answered `500` because Supabase refuses a delete with no filter (S23, found and fixed the
same hour: the filter is the demo user id, which is also the correct boundary).

