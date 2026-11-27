# Status — one page for "what is wrong, what is done, what is next"

Updated 27 November 2026. This file does not replace the registers; it answers the
question "where do we stand" without reading seven of them. Every row names the register
that owns the detail and the evidence.

## 1. Where the product stands

| Fact | Value |
| --- | --- |
| Production commit | `bcc7dda` on both Vercel projects, deployed from `main` by push |
| Database | Supabase `eu-central-1`, 8 tables, RLS with 4 `authenticated` policies, 1 HNSW index, both rate-limit functions live |
| Tests | 55 server tests, 17 frontend unit tests, 108 Playwright tests (7 engines), 234 QA checks |
| Last measured p50 (from Bangkok) | `/health` 489 ms, `/health?deep=1` 396 ms (83 ms warm), authenticated `GET /notes` 420 ms |
| What works end to end | sign up, sign in, reset password, write, read, search, export, delete, two-feeling mood, illustration with reroll, rate limits, health, chat (answers text, or 503 with a "try again later" message) |
| What does not | no metrics/APM; cold start and p95 unmeasured; palette concerns 16/17 open |

## 2. Open problems, in the order worth fixing them

| # | ID | Severity | Problem | How to fix it | Effort |
| --- | --- | --- | --- | --- | --- |
| 1 | **S1** (checklist) | Material | The eight moods live twice: `server/.../note.ts` for validation and `frontend/src/lib/moods.ts` for labels; the palette adds a third place | Generate both from one source (the existing pattern: `design-notes/emit_render_modules.py` already generates the palette). One JSON list → a server module and a client module, with a gate check that they match | ~3 h |
| 3 | **S5** (checklist) | Material | Errors are prose (`{"error":"Note not found"}`), so the client cannot branch on a case | Add `code` beside every `error` and switch the client's `friendlyError` to map codes; keep the prose for humans | ~3 h |
| 4 | ~~**PEER 16, 17**~~ | ~~Major (design)~~ | ~~A pale mixture on cream paper reads as stains; fear purple next to disgust green reads as poison~~ | **Closed 27 Nov**: the five pale pools moved darker (0 pools below 25 L* from the paper, was 10) and disgust lost 28% chroma, verified by rendering both mixtures before and after and looking at them | done |
| 5 | **PEER 1** | Major (evidence) | Cold start and p95 under concurrency are still unmeasured for the renderer | `k6` or `artillery` against `POST /notes/:id/image` on production: 50 requests at 5 concurrency, report p50/p95/cold. Record in `PEER_REVIEW` | ~2 h |
| 6 | **S7** | Minor | `/ai/summarize` trusts `body.notes`, so a caller can spend the app's quota on arbitrary text | Send note ids instead of text and read the rows server-side with RLS; the payload cap stays as a second line | ~2 h |
| 7 | **T6** | Minor | `PATCH /notes/:id` requires `content`, so a mood-only update is `400` | Either make `content` optional while rejecting an empty body, or document the contract in `README` and the API section | ~1 h |
| 8 | **P5** | Minor | 816 KB of web fonts, the largest asset class | Drop one or two families (a design decision); measure with the build's First Load JS table | ~1 h + decision |
| 9 | **A4, A5** | Minor | `--pa-faint` is contrast-safe only for borders; the dialog focus trap is not proven | Keep the token rule documented (done), and run one keyboard pass through the delete dialog with a recorded trace | ~1 h |
| 10 | **S6** | Minor | Stored embeddings can be partially inverted | Accepted: the vector is never returned, and only consenting entries have one. Record the residual risk as a product decision, not a bug | — |
| 11 | **Infra** | — | No metrics or APM (D1 is pluggable but unpointed), no coverage number (T3), no database job in CI, no real devices | Pick a vendor or use Vercel's own analytics for latency/error rate; `bun test --coverage` once a threshold is agreed; wire `design-notes/local_rls_check.py` into a CI job; a device farm closes compatibility | each needs its own decision |

## 3. Closed this week (so nobody re-opens them)

| Theme | IDs | Evidence |
| --- | --- | --- |
| Data leaving without consent | S1 (security), S8, S10, S11 | `allowAi` default false; `no-store`; generic auth errors; payload cap |
| Rate limits existed only in code | S9, S15, S17 | migrations applied; `check:rls` 11/11 including `check_ip_rate_limit` |
| Security headers, indexing, recovery | S2, S5 (security), S13, S14 | headers + CSP report-only, `remotePatterns: []`, forgot/reset, robots + noindex |
| The image pipeline never rendered | S18, S19, PEER 22, 24 | moods write and read back; `set_config` tuning; production renders |
| The deployed build was not the repository | D6, D8 | Git connected, root directories set, 446 server files out of the frontend typecheck |
| Deploy-time crashes | D7, D9, D11 | lazy native import, Node runtime, embedded paper texture |
| Trust in the test itself | T4, and the localhost mistake | e2e builds the commit; every browser check takes `BASE` and prints it |
| Performance of the API | V7, V11 | one lockfile (`bun install v1.3.14`), region `fra1`: `GET /notes` 1,113 → 420 ms |
| Renderer correctness | V10 | RNG moved into `AsyncLocalStorage`; parallel sequences equal sequential ones |
| A dead assistant answered with an empty 200 | D10 | answer buffered; 503 `ai_unavailable` (or 502 `ai_empty`), retries off, 60 s cap; provider recognised by SDK error type and status chain; UI says "try again later" |
| Pale mixtures read as stains; fear+disgust read as poison | PEER 16, 17 | palette v5: the pale pools keep their two lightest shades and deepen the other three (0 pools below 25 L* from the paper, was 10), disgust loses 28% chroma on four of five shades; harness 14/14, verified by rendering both mixtures before and after |
| No usage measurement at all | P5 (partly) | Vercel Web Analytics enabled and mounted; Speed Insights needs an interactive paid-tier upgrade, so CWV is still unmeasured |
| Unused weight | V16 | 9 runtime dependencies, none unused |

## 4. Registers and what each owns

| File | Owns |
| --- | --- |
| `.qa/SECURITY.md` | where a user's text can go, S-findings, dependency audit |
| `.qa/DEPLOYMENT.md` | hosts, environment, rollback, D-findings, how a release works, provenance method |
| `.qa/TESTING.md` | what runs, CI shape, T-findings, every verification number |
| `.qa/PERFORMANCE.md` | bundle, fonts, query defaults, P-findings |
| `.qa/ACCESSIBILITY.md` | A-findings, contrast rules |
| `.qa/COMPATIBILITY.md` | the 7-engine matrix and what it cannot cover |
| `.qa/VERCEL-CHECKLIST.md` | V/S rows: platform limits and structure, each with a source |
| `.qa/PEER_REVIEW.md` | what a reviewer would challenge, numbered |

## 5. Re-check in one minute

```
bun test                          # server, 55 tests
bun run --cwd frontend lint       # eslint
python design-notes/vercel_scan.py
python ~/.config/opencode/skills/qa-checklist/scripts/checklist.py --config .qa/checklist.json
```

Production: `curl -s https://rag-diary-api.vercel.app/health?deep=1`.
