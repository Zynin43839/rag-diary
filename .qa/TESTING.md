# Testing register — RAG-Diary

Inventoried and run 24 November 2026 on the working copy. Every count below comes
from a command that was actually executed, not from reading a script name.

---

## 1. What exists and runs

| Suite | Files | Tests | Runs in CI | Time |
| --- | --- | --- | --- | --- |
| Server unit + integration (`server/tests`) | 8 | **53 pass, 0 fail** | yes | ~1.5 s |
| Frontend unit (`frontend/tests`, e2e excluded) | 3 | **17 pass, 0 fail** | yes | ~0.1 s |
| Image invariants (`server/scripts/image-harness.ts`) | 1 script | T1-T3, T21-T25 | yes (added this pass) | ~20 s at 3 seeds |
| E2E smoke + a11y (`frontend/tests/e2e`) | 2 | Playwright | yes, against the deployed URL | ~1 min || Full QA checklist (`.qa/checklist.json`) | 1 config | **119 checks** | no, local only | ~2 min |

Total unit tests: **70** (53 + 17).

**Current values, 10 December 2026.** The table above is the 24 November snapshot and
stays as history. Today the server suite is **78 tests**, the frontend suite **19**, so
**97** unit and integration tests; the QA checklist is **259 checks**; and Playwright
is **138 tests** across seven projects (`.qa/COMPATIBILITY.md`).

## 2. What each layer protects

| Area | Guard |
| --- | --- |
| Embedding consent | `image-mix.test.ts` covers the mix rules; the consent flag itself is covered by the checklist text check on `note.ts` |
| IP rate limit | `rate-limit.test.ts`: stable, spreads, fixed width, does not leak the address |
| Image proportion | `image-harness.ts`: area share, cycle spread, largest form, library size, colour separation |
| Mood card | `frontend/tests/mood-card.test.ts` |
| Auth errors, origin checks, validation messages | `ai-config`, `image-errors`, `origin`, `validation-message` |
| Sign-in and language switch still work after a deploy | `e2e/smoke.spec.ts` |
| Accessibility basics in the browser | `e2e/a11y.spec.ts` |

## 3. Findings and fixes

| # | Severity | Finding | Fix | Status |
| --- | --- | --- | --- | --- |
| **T1** | Major | The image invariants (proportion, cap, colour separation) were a **script only**; CI never ran them, so a broken renderer import could ship with all unit tests green. | Added an "Image invariants" step to the server job in `.github/workflows/ci.yml` | **Fixed** |
| **T2** | Minor | The IP-limit bucket hash had no test. | Exported `hashIp` and added `rate-limit.test.ts` (5 tests) | **Fixed** |
| **T3** | Minor | No coverage number anywhere. | Not added: coverage tooling is a decision, and the counts above are the working substitute | Open |
| **T4** | Info | E2E ran against the deployed app, not the commit under test, so a PR could be green while production was the previous release. On 25 Nov that is exactly what happened: the deployed app returned 404 for four pages that exist in the repository. | **Closed 25 Nov**: the e2e job builds this commit and serves it on :3010, so the suite tests the code under review. The trade-off is one extra build (~40 s) per run | Closed |
| **T5** | Major | **`/chat` answers `200` with an empty body when the provider fails.** The route returns a stream, so the status is committed before the first token; the AI SDK then retries three times and throws, and the client receives nothing. A user sees a blank reply and no error | Not yet fixed. The fix is to send a typed error event (or to pre-flight the provider) and let the client show it; propose it separately because the provider quota is exhausted until the next day, so a fix could not be verified today | **Open** |
| **T6** | Minor | `PATCH /notes/:id` requires `content`; a mood-only update is rejected `400 invalid value`. The editor always sends `content`, so no user sees this, but an API client that sends only a mood fails | Documented here and in the run notes; either relax the schema or state the contract in the docs. Not a user-facing defect | Open (by design, undocumented) |

**Production functional run, 26 Nov (the run behind T5/T6).** Two suites, both against
`rag-diary-app.vercel.app` / `rag-diary-api.vercel.app`, every assertion a status code, a
field value, a byte count, an image dimension or a hash:

- **API and database, 21 checks, 20 pass.** Guest refused (401), two accounts, cookie
  flags (`httpOnly`, `Secure`, `SameSite`, `Path=/`), blended entry stored and returned
  byte for byte, unknown mood rejected (400), four feelings rejected (400), second
  account sees 0 entries and cannot patch the first account's entry (404), mood change
  flattens the blend (`mood_mix: null` in the database), image `200 image/jpeg`
  70-95 KB with `ETag` and a `304` on revalidation, same seed deterministic
  (`4a7a9317…` twice), reroll different (`34a4be23…`), render **2,355-2,464 ms** over
  three calls, entry with consent gets a 1536-dim vector, semantic search returns 1 hit,
  a login burst returns `429,429` after ten attempts. The one failure is T5.
- **Browser, 16 checks, 16 pass.** Sign-in through the form, composer keeps the text,
  entry saved (201), both feelings stored, both badges rendered, illustration
  `960x540`, 87-94 KB, **2,435-2,933 ms**, JPEG magic bytes `255,216,255`, reroll
  returns a different SHA-256, mood edit accepted (200), one badge after the edit, no
  console errors and no failed API calls once the pre-login 401 checks are excluded.
- **Database cross-check.** The entry the browser created
  (`a94bd71b-55b8-4a83-ba47-fc8881361c8f`) reads back `mood=trust`,
  `mood_intensity=2`, `mood_mix=null`, no embedding, exactly matching what the UI left.
  Schema: `mood_mix` is `jsonb`, RLS enabled with 4 policies all for `authenticated`,
  HNSW + GIN indexes present, both rate-limit functions in `public` with the expected
  signatures. 26 test accounts were removed afterwards; entries returned to the 15 that
  belong to other accounts.

## 4. CI shape (`.github/workflows/ci.yml`)

| Job | Steps |
| --- | --- |
| `frontend` | checkout, bun, node 26, install, lint, audit (critical only), typecheck, unit tests, build. It deliberately does **not** install the server packages any more (D8) |
| `server` | checkout, bun, install, audit (critical only), typecheck, unit tests, **image invariants** |
| `e2e` | checkout, bun, install, **build this commit**, start the API with stub env, start the app on :3010, Playwright across seven projects: Chromium / Firefox / WebKit, iPad, iPhone (WebKit), Pixel (Chromium), desktop. **138 tests today** (108 when the timing below was measured); 2m19s-2m31s at 108 |

**The frontend job used to install the server packages.** `frontend/tsconfig.json`
included `../server/src/index.ts`, so the typecheck resolved the server's imports. CI
supplied them with `cd ../server && bun install`, which is exactly why the Vercel build
failed while CI stayed green (D8). Both the include and the step are gone; the job now
fails the way the host does.

**First green run:** `45424231687` - server 11 s, frontend 30 s, e2e 2m24s, all
three green. The only annotations are warnings: `actions/checkout@v4` and
`actions/setup-node@v4` target Node 20, which GitHub now forces onto Node 24, and
the existing `<img>` lint warning.

The full QA checklist is deliberately **not** in CI: it verifies the BA/SA docs,
which are gitignored, so a clean checkout does not contain them.

## 5. Not covered

| Gap | Why it matters | What would close it |
| --- | --- | --- |
| No API integration test | ~~The routes are only exercised by hand~~ | **Closed 25 Nov**: `server/tests/*.test.ts` boots the real Elysia app with a stubbed client and asserts the unauthenticated surface (eight routes 401, `no-store`, origin refusal, request id) |
| No database test | RLS and the migrations run on a throwaway Postgres by hand | A CI job with `postgres:17` + a small SQL fixture. The fixture now exists: `design-notes/local_rls_check.py` runs the real policies and asserts nine behaviours, and `--mutate` proves it can fail. What is missing is wiring it into a job, which needs its own push to verify |
| No coverage report | Cannot see which branch is untested | **Measured 27 Nov**: `bun test --coverage` reports **69.85% lines / 72.18% functions**. What is still missing is a threshold the gate enforces, not the number itself |
| No load test | Rate limits and the render endpoint under concurrency are unmeasured | **Measured 27 Nov**: 25 render requests across 5 accounts at concurrency 5, all 200, p50 3.2 s, p95 5.5 s, max 6.2 s, 0 errors. A k6 run against the whole API is still missing |

**Running the matrix against production from this machine: use two batches.** The full
suite is **138 tests** across seven engines today (108 when the timings below were
taken). One run with all seven at once takes 8-9 minutes and loses a few tests to
timeouts (measured 26 Nov: 4 failures, every one a `page.goto` or poll timeout, on a
different test each time). Split into the Chromium family (**63**: desktop-chromium 16,
matrix-chromium 14, phone-android 33) and the rest (**75**: matrix-firefox 14,
matrix-webkit 14, tablet-ipad 14, phone-iphone 33). At the 26 Nov size of 108 the same
build passed 108/108 in about 7 minutes; the 138-test split has not been run here yet.
The cause is this laptop: four cores running seven browser engines, while the API
answers in about half a second per request. CI runs all seven in one job because a
runner has more headroom; if a test fails in one run and passes alone, suspect the host
before the product.

## 6. Verification

| Date | Command | Result |
| --- | --- | --- |
| 2026-11-24 | `cd server && bun test` | 43 pass, 0 fail (5 `hashIp` tests added) |
| 2026-11-25 | `cd server && bun test` | **53 pass, 0 fail** — 10 of them the new unauthenticated-surface integration test |
| 2026-11-25 | integration test scope | `/health` shape, `x-request-id` on every response, eight personal-data routes answering 401, `no-store` on a 401 JSON, foreign Origin refused with 403, allowed Origin still 401, unknown route 404, malformed body 4xx not 5xx |
| 2026-11-25 | `bun run test:e2e` against a local production build | **8 pass**: 4 public pages through axe + the English sign-in page + 3 smoke |
| 2026-11-26 | `bun run test:e2e` with the mobile projects | **30 pass**: desktop 8, iPhone 13 on WebKit 11, Pixel 7 on Chromium 11 — axe on every public page plus the layout checks |
| 2026-11-26 | phone layout, both engines | horizontal overflow 0px on `/`, `/diary`, `/search`, `/login`, `/register`, `/forgot-password`, `/privacy`; controls on `/login` ≥36px |
| 2026-11-26 | flake found and fixed | the first full run failed one WebKit axe test at the 30s default; WebKit is ~3x slower (16.7s vs 4.5s for the same scan), so the iPhone project now has a 60s timeout |
| 2026-11-26 | `bun run test:e2e` **against production** (`E2E_BASE_URL=https://rag-diary-app.vercel.app`) | **108 pass** in 2.3 min across all seven projects |
| 2026-11-26 | same run against the **first Git-built deployment** (`cad7057`) | **108 pass** in 2.6 min. The build that the repository now produces is the build that was tested |
| 2026-11-26 | six API checks against a protected **preview** of the Node runtime (`aed6475`) | 6/6: health, deep health (468 ms), register with cookie, session accepted, note created, `POST /notes/:id/image` 200 `image/jpeg` 93,134 bytes |
| 2026-11-26 | the same six checks against **production** after the runtime switch | 6/6: image 89,490 bytes, deep health 142 ms. This is the check that had been reported passing while it was hitting localhost |
| 2026-11-26 | one production API request, measured 5x | `/health` 0.44-0.57 s, `GET /notes` without a session 0.46-0.50 s from this machine. Cold starts dominate; the work itself is milliseconds |
| 2026-11-26 | full production matrix in **one** run (7 engines at once) | 104 pass, **4 fail**, 8.7 min. Every failure was a timeout (two `page.goto`, one 45 s test timeout, one redirect poll), not a wrong response |
| 2026-11-26 | the same matrix in **two batches** (Chromium family: 58; Firefox + WebKit + iPhone: 50) | **108 pass**, 3.2 min + 3.7 min. Same tests, same build, half the concurrent engines |
| 2026-11-26 | production API + database suite, 21 measured checks | **20 pass**, 1 fail: `/chat` returned `200` with **0 bytes** after 19.6 s (T5, provider quota) |
| 2026-11-26 | production browser suite, 16 measured checks | **16 pass**: badges `ดีใจ · ปานกลาง / ไว้วางใจ · ปานกลาง`, image 87-94 KB at 960x540 in 2.4-2.9 s, reroll changed the SHA-256, mood edit left one badge, no console errors |
| 2026-11-26 | database read-back of the browser-created entry | `mood=trust`, `mood_intensity=2`, `mood_mix=null`, no embedding: matches the UI exactly |
| 2026-11-26 | renderer RNG isolation (`server/tests/image-rng.test.ts`) | **before**: two parallel seeded sequences differed from their sequential results; **after**: identical. The test now runs in the suite (55 tests) |
| 2026-11-26 | API latency before and after moving the functions to `fra1` | medians `/health` 574 → 489 ms, `/health?deep=1` 626 → 396 ms (83 ms warm), authenticated `GET /notes` **1,113 → 420 ms** |
| 2026-11-26 | production build install command | `bun install v1.3.14` (same as this machine), 12 s, after removing the competing `package-lock.json` |
| 2026-11-26 | paper texture reaches the function | warning line proved it was missing; after embedding it, no warning in the production log and the illustration payload is 96,676 bytes (was ~70 KB flat) |
| 2026-11-27 | `/chat` with an invalid provider key on a preview | **503** `{"code":"ai_unavailable"}` in **769 ms**. Before the fix the same route returned 200 with 0 bytes |
| 2026-11-27 | `/chat` on production with a live quota | **200** `text/plain`, 257 bytes in 5.7 s. The failure shapes seen while testing (`Embedding provider failed (400)`, `AbortError` after 60 s, `AI_NoOutputGeneratedError`) are pinned in `server/tests/ai-errors.test.ts` |
| 2026-11-27 | frontend error mapping | `friendlyError('…"code":"ai_unavailable"')` → `errors.aiUnavailable`, which renders "the assistant is unavailable, please try again later" (`frontend/tests/errors.test.ts`) |
| 2026-11-27 | palette contrast before and after | `design-notes/measure_palette_concerns.py`: pools with no colour 25 L* from the cream paper **10 → 0**; joy went from 1.4 L* to 26.0 on its palette, with three of its five shades now 32 L* from the paper |
| 2026-11-27 | first palette attempt rejected by the harness | darkening every shade moved families onto the same lightness: T23b 8.4 dE (needs 15), T23 14.2 (needs 20). Shipped version keeps colours[0..1] and deepens the rest: harness **14/14** |
| 2026-11-27 | palette 17 before and after | disgust hue 78 → 84 (mean), chroma 0.28 → 0.25, four of five shades desaturated by 28% and moved +8 degrees; separation from fear 207 → 198 degrees |
| 2026-11-27 | the two mixtures rendered, before and after | `palette-light-{before,after2}.jpg` and `palette-harsh-{before,after2}.jpg` at 960x540, seed 4242: the pale mixture now has visible forms and the purple/green pair is quieter |
| 2026-11-27 | server coverage (`bun test --coverage`) | **69.85% lines, 72.18% functions**, 59 tests across 10 files |
| 2026-11-27 | illustration under load, production | 25 requests across 5 accounts at concurrency 5: all **200**, p50 **3,217 ms**, p95 **5,549 ms**, max 6,212 ms, 0 errors. The route allows 5 images per user per minute, so the load is spread over accounts rather than bypassing the limiter |
| 2026-11-27 | mood vocabulary is generated for both sides | `emit_moods.py --check` passes; server validation and frontend labels come from `design-notes/moods.json` |
| 2026-11-27 | error codes on production | 401 `unauthorized`, 404 `not_found`, 400 `invalid_value`, 400 `empty_update`, 429 `rate_limited` |
| 2026-11-27 | mood-only edit and empty patch, production | `PATCH` with only a mood → **200**; `PATCH {}` → **400 `empty_update`** |
| 2026-11-27 | summarize by ids, production | `{noteIds:[…]}` → **200** with a Thai summary; `{notes:[…]}` → **400 `invalid_value`** |
| 2026-11-27 | dialog focus trap, production | **7/7**: focus starts inside, 6 Tabs and 4 Shift+Tabs stay inside, Escape closes, focus returns to the delete button |
| 2026-11-27 | error copy, in a browser | 12 messages rewritten to state what happened, that the words are safe, and the next action. Verified by rendering them: the diary list with the API blocked shows "โหลดบันทึกไม่สำเร็จ: เชื่อมต่ออินเทอร์เน็ตไม่ได้ ข้อความที่เขียนไว้ยังอยู่ ตรวจสัญญาณแล้วกดลองอีกครั้ง" |
| 2026-11-26 | `tsc --listFiles` on the frontend project | 0 server files compiled (was 446). This is the check that would have caught D8 before Vercel did |
| 2026-11-26 | the new QA guard, fed the old tsconfig | the `\.\./server` rule fires on the old content and stays quiet on the current file, so the guard is proven rather than assumed |
| 2026-11-25 | full product run, one throwaway account (Playwright, real API) | **29/29**: 13 routes render, sign up, session, write, read, mood round trip, semantic search, chat, summarise, **image render (80 KB JPEG)**, export, delete, 4 signed-in pages |
| 2026-11-24 | `bun test frontend/tests --path-ignore-patterns "**/e2e/**"` | 17 pass, 0 fail |
| 2026-11-24 | `bun run test:e2e` against a local production build on :3010 | 5 pass, 0 fail (4 smoke + 1 a11y file's 2 tests) |
| 2026-11-24 | click-through of all 14 routes in Chrome, production build | every route rendered; unknown route 404; no page error |
| 2026-11-24 | `bun run lint` | exit 0 (1 pre-existing `<img>` warning) |
| 2026-11-24 | RLS policy logic on PostgreSQL 17 (local cluster) | 9/9 assertions pass; `--mutate` (RLS off) fails with "B can see A rows" |
| 2026-11-24 | GitHub Actions run `45424231687` | server 11 s, frontend 30 s, e2e 2m24s - all green |
| 2026-11-24 | `python .../checklist.py --config .qa/checklist.json` | PASS 180/180 |

### 6.1 Every commit verified on its own

A branch where only the last commit is green hides a broken commit. Each of the
six commits was checked out and tested in isolation, with `bun install` re-run so
the dependency versions matched that commit.

| Commit | What it is | Checks at that commit |
| --- | --- | --- |
| `ea00c33` | image pipeline | server `tsc` 0, **32 pass**; frontend `tsc` 0 |
| `afca79d` | API security | server `tsc` 0, **43 pass**; frontend `tsc` 0, 17 pass |
| `69e071b` | dependency upgrade | server `tsc` 0, 43 pass; frontend `tsc` 0, 17 pass, lint 0, audit critical 0, **build 0** |
| `542891d` | frontend privacy/recovery | frontend `tsc` 0, lint 0, **build 0** |
| `0f4c0af` | QA registers and gates | **gate PASS 177/177** |
| `a31d345` | local RLS execution | **RLS PASS**, gate **PASS 180/180** |

### 6.2 Two traps that produce a false result

| Trap | Symptom | What to do |
| --- | --- | --- |
| Stale `.next` after checking out an older commit | `tsc` reports "Cannot find module '../../app/(auth)/forgot-password/page.js'" for a page that does not exist at that commit | Delete `frontend/.next` before typechecking a different commit. The generated route types are build output, not source |
| Orphaned `next start` holding the port | Every static chunk returns 500 and the page never hydrates, so an e2e test fails as if the code were broken | Kill the listener on the port before rebuilding; `bun run start` spawns a child that outlives the wrapper |

| 2026-11-24 | `yaml.safe_load(ci.yml)` | 3 jobs, 7/6/5 steps |
