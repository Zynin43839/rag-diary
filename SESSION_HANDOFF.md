# Session Handoff

Last updated: 7 December 2026

This file is the continuity record for the RAG-Diary project. It states what is
verified, what is still open, and which actions need a human because an agent
cannot perform them.

**Start with `.qa/STATUS.md`.** It is one page: every open problem with its fix, what
was closed this week, and where each register lives. The sections below are the
detailed history behind it.

---

## 0.4 Session 7 December 2026 - page-level text pass, one document at a time

**Owner's instruction:** deploy every changed file, then read every document page by page from the
extracted PDF text, in both languages, check each claim against the code, the routes, the migrations
or a real run, fix in place and rebuild the PDF. The owner reviews the visual format afterwards.

**State at the time of this handoff**

| Item | Value |
| --- | --- |
| Content review | 25/25 documents read in both languages (`.qa/DOC-REVIEW.md`) |
| Page-level pass read line by line | **all 25 documents, D-00 to D-24, both languages** |
| Next document | none; the remaining work is UAT and the prose backlog |
| PDF text fidelity | 25 x 2 files, 0 missing blocks, 0 U+FFFD |
| Stated counts | 0 mismatches against the registers |
| References and links | 0 undefined identifiers, 0 broken relative links |
| PDF layout | 50 files, 0 orphan headings, 0 split figures |
| Gate | 259 checks PASS; facts checker 151 PASS |
| Live portfolio | `https://oranut-blueprint.vercel.app` serves the rebuilt PDFs (hash check in the gate) |

**Fixes in this session's page pass**

- D-00: version 1.1, 7 December 2026, status line; 25 documents, 22-slide deck, 30.000 s clip and
  26/26 traceability rows all verified.
- D-01: ADR 11 to 14, user stories 10 to 12, roadmap 3 to 4 releases, English "6 problems" to 5;
  all 26 English links repointed to `docs/en` and the "(TH)" markers removed.
- D-02: version and date; the business-risk codes BR-01..03 collided with Business Rules, renamed
  RB-01..03 and RB added to the glossary.
- D-03: Administrator cited FR-16, corrected to FR-17; the single figure renumbered from 4 to 1.
- D-04: version and date only; counts, figures and requirement references all matched.
- D-05: NFR-02 said every endpoint needs authentication; it now names the public routes. Thai section 3
  ended mid-word; 5.3 listed the owner twice; seven English criteria used a second capitalisation
  style; the document gained the document control block the rest of the set carries.
- D-06: US-01 criterion 3 promised "this email is already taken", which the generic register answer
  never says.
- D-07: the same duplicate-email claim in UC-01; figure renumbered; identifiers no longer split.
- D-08: BR-02 named demo reset as the only exception; the pre-session routes are now named, as NFR-02 does.
- D-09: the coverage table claimed no requirement lacks a screen while NFR-07 has none by design; a
  blockquote printed a stray pipe; Thai used "endpoint" where the set says "ปลายทาง".
- D-10, D-13, D-14: figure numbers started at 4 instead of 1.
- D-11: `authRoutes` omitted password recovery; two delete rate limits were missing; figure numbers.
- D-12: the demo migration was described as "not applied" after it was applied on 7 December; the
  search functions no longer pin `search_path`.
- D-15: colour tokens, fonts and line heights all matched; the document control block gained its date.
- D-16: every one of the 22 endpoints verified against the code; the consent flag is ignored, not refused.
- D-17: two sections were numbered 17.
- D-18: criteria and measurements matched; document control date added.
- D-19: no defect found.
- D-20: the plan said 108 browser tests; `playwright test --list` reports **138**.
- D-21: the subtitle covered UC-01 to UC-06 but eight scenarios exist, including consent and password recovery.
- D-22: the Must list omitted FR-18 and FR-19; milestone M1 now records the finished page pass.
- D-23: no content defect; a stale code comment about `allowAi` was corrected.
- D-24: the CI entry now says the whole Playwright suite runs, not only smoke and axe.

**Builder change in this session:** `scripts/build_docs_pdf.py` wraps every identifier (FR, NFR, UC,
TC, US, BR, SH, GAP, ADR, CR, PF, SEQ, UAT, R, D) in a nowrap span, in prose and in cells, so
"UC-02a" can no longer break after the hyphen. All 50 PDFs were rebuilt once for this.

**Tools added (all in the gate)**

| Script | What it proves |
| --- | --- |
| `scripts/qa_pdf_text.py --all` | every heading, paragraph, table cell and image caption reaches the PDF |
| `scripts/qa_doc_claims.py` | every stated count matches the register that owns it |
| `scripts/qa_doc_refs.py` | every FR/NFR/UC/TC/ADR/R/CR reference and relative link exists |
| `scripts/qa_pdf_layout.py` | no heading ends a page, no figure splits from its caption |
| `scripts/make_text_pass.py` | rebuilds `.qa/TEXT-PASS.md` from the PDFs and the review log |
| `scripts/sync_portfolio_pdfs.py` | copies the 50 PDFs into the portfolio and compares hashes |

**How to continue after a compact**

1. Read `.qa/TEXT-PASS.md`: one row per document, pages, blocks, missing count, how it was checked.
2. The document pass is finished; the open work is UAT (0 of 8, no outside tester), the test-plan exit
   criteria, and the prose backlog in `.qa/STATUS.md`.
3. If a document changes, rebuild it with `python scripts/build_docs_pdf.py <name>` (and `--en`), run
   `python scripts/sync_portfolio_pdfs.py`, then commit both repositories and push.
4. Run the gate before any deploy; it re-checks the whole set.

**Still open, not documents**

- UAT has 0 of 8 scenarios run and no outside tester; acceptance has not been granted.
- The test plan's exit criteria are unmet (7 passed, 7 partly, 13 not started).
- 197 prose flags remain (127 colons, 91 numbers without citation); em dashes are at zero.
- R-15 depends on a manual `bun run migrate --verify` until CI has `SUPABASE_DB_URL`.
- The 30-second clip exists but the portfolio publishes the 2:50 film only.

---

## 0.3 Session 1 December 2026 - the portfolio became the portfolio, the project page stopped being one

**Decision (owner):** dao-space is the main portfolio and carries the bio and the CV.
The blueprint page keeps only the project. The owner also asked for one address with no
fragment, for the writing to stop sounding machine made, and for the agent to collect a
complete brief before starting any task.

| What changed | Where | Verified how |
| --- | --- | --- |
| **dao-space is repositioned to business analyst / system analyst** (title, meta, hero kicker, hero paragraph, About, Skills order, three project cards, experience wording, contact) | `dao-space/src/data.js`, `src/pages/Home.jsx`, `index.html` | Deployed bundle read back: "Business Analyst / System Analyst" x1, "Elysia (Bun)" x0, "ShardCn" x0, "Generations Bootcamp" x0, stray U+0E3A x0 |
| **The site is usable on a phone.** The header hid all six links below 1024 px with no replacement, and the desktop bar overflowed by 78 px at 768 | `src/components/Header.jsx` (menu button and panel), breakpoint md to lg | 390 / 768 / 1024 / 1440: no horizontal overflow at any width; the menu opens with eight links below 1024 and the bar appears at 1024 |
| **One spacing rhythm**: 22.5 px on phones and 27 px from md up, matching the card padding; sections 54 / 63 px per side | `src/components/Section.jsx`, `src/index.css` | Measured on production: card gap 23/27, card padding 23/27, section gap 108/126, page 10,630 px on a phone |
| **Every visible line rewritten through the humanizer**: 24 em and en dashes removed, paired-dash lists, the "rather than ... merely" contrast and the closing slogan replaced; the terminal prompt read `Oranut_s Portfolio` and now reads `Oranut's Portfolio` | `src/data.js`, `src/pages/Terminal.jsx`, `src/components/ProjectChooser.jsx`, `src/pages/Home.jsx`, `index.html` | Deployed bundle: em dash 0, en dash 0, and 0 hits for a 29-phrase list of AI tells on `/` and `/terminal` |
| **The blueprint page lost its bio and its timeline**; menu 6 to 4, breadcrumb back to dao-space, title is the project's | `oranut-blueprint/index.html` + `en/index.html` | 390 and 1440: no overflow, every anchor lands 88 px below the sticky header, the mobile menu opens with four links, no broken images, 253 / 108 / 13-13 once each |
| **Two global rules added** to `~/.config/opencode/AGENTS.md`: a six-point brief checklist inside "Clarify Before Acting", and "Keep Small Work Small" (calibrate the instrument, meaning versus size, blast radius, no invented acceptance numbers) | global agent file, 776 lines | 6/6 points present, 0 dangling references, 0 encoding errors |

**What this session cost, and why:** a job that needed about 45 minutes of engineering took
many hours. The brief was never pinned, "one link" was read as one page instead of one
address, and five tool artefacts were each mistaken for a real bug. Both rules above exist
because of that, and the lesson is recorded in the global file rather than here.

---

## 0.2 Session 28 November 2026 — the story moved to the portfolio, the app became a door

**Decision (owner, reversing B1):** the long version of the project lives in the BA/SA
portfolio; the app's `/` is a door.

| What changed | Where | Verified how |
| --- | --- | --- |
| **One page, one scroll.** Origin, the film, the four-step walkthrough, five screenshots, the security table, five limits, the design diagrams, the layer table and all 25 documents sit on the single page at `/`, with `/en/` mirroring it | `oranut-blueprint/index.html` + `en/index.html` (the old `work/rag-diary.html` files are deleted) | Live: `/work/rag-diary` answers 308 to `/`, and `/rag-diary`, `/RAG-diary`, `/RAG-Diary`, `/work/RAG-diary` and `/project/rag-diary` all do the same; the menu scrolls to each section without writing `#section` into the address bar; every one of the 25 PDFs (TH + EN, 50 files) answers 200; an unknown path answers the branded 404 with two ways back; 0 console errors |
| A three-minute film, 2:50, 1080p, no narration, Thai on screen with an English caption track and a music bed | HyperFrames project at `Code-along/rag-diary-video`, rendered to `assets/media/rag-diary-demo.mp4` | `hyperframes check` on 0.9.104: 0 errors, 0 warnings; rendered 22.4 MB; audio at -22 dB mean |
| `/` is the product's landing page: a painted illustration the app rendered itself, the eight mood colours, three one-line capabilities, and two actions (log in, create an account) | `frontend/src/components/marketing/landing.tsx`, `frontend/public/showcase/hero-art-a.jpg` | Live: no demo box and no link back to the project, 0 console errors, stacked correctly at 390 px |
| The portfolio stopped repeating the story | `dao-space` (case study route deleted), `oranut-signal/index.html` + `en/` | dao-space keeps one card whose dialog opens the portfolio first, and `/case-study/rag-diary` answers 308 there; signal keeps the AI angle and links to the same page |

**Why the links changed direction:** the same story existed in four places and had already
drifted (dao-space still said "Elysia (Bun)" and "22 automated tests"; the project has 250
checks on the Node runtime). The rule now is one page owns the facts, everything else
links. Repository links live on that page only, which is why the app's door has none.

**Three moves in four days, all from the owner:** B1 (the app owns the one page) on 27 Nov,
then B2 (the portfolio owns it) on 28 Nov, then a single long page with the project inline,
and finally its own URL `/work/rag-diary` on 29 Nov. **On 30 Nov it went back to one page**
(`/`, with the project, the design half and the document library in one scroll, and the menu
scrolling without writing a `#section` into the address bar), because two links meant the same
three numbers and the same "25 documents" claim appeared twice, and the 25 PDFs already carry
the depth.

The lesson to keep: a fragment is fine when the page *is* the whole site, and it stops being
fine the moment the story moves to another file — then it needs a real URL. Whichever way it
goes, the old URL must answer 308 forever, because other repositories and the share history
point at it. Count what actually repeats before splitting or merging: on this site only three
numbers and one claim were duplicated, and the split cost a dead nav anchor, a paragraph that
promised a document list that had moved away, and two different ADR counts inside one file.

**Still open:** nothing technical that an agent can close. What remains needs people or
hardware: **UAT with three real testers** (`docs/05-quality/UAT.md` has the seven scenarios,
no one has run them), **a physical phone and a screen-reader session**, and the paid options
(Speed Insights, a device farm). The privacy notice and the two recovery screens became
bilingual on 30 Nov, so they are no longer on this list.

### Deploys: automatic again, with two exceptions (29-30 Nov 2026)

Between 28 and 29 Nov automatic deploys stopped: every project's newest deployment was
eight hours old while the repositories had newer commits. After the owner reconnected the
GitHub integration, pushes deploy again — verified on 30 Nov: `dao-space` deployed its PR
commit in under a minute, and `rag-diary-app` deployed an empty test commit in two minutes.

Two things worth keeping:

- **`rag-diary-app` and `rag-diary-api` cannot be deployed from the CLI.** Both Vercel
  projects set a Root Directory (`frontend/`, `server/`), so `vercel --prod` run inside the
  subfolder uploads that folder as the project root and Vercel then looks for
  `frontend/frontend`, failing with *The specified Root Directory does not exist*. Deploy
  those two by pushing to `main`.
- **`scripts/deploy.ps1`** remains for the three static sites (`blueprint`, `space`,
  `signal`) when a deploy must happen without a commit, and it refuses any folder that is
  not on `main` or that has tracked edits. It skips the app and the API with that
  explanation instead of failing.

Why the script exists at all: `vercel --prod` uploads the **working tree**, so it is not
bound to a commit or a branch. On 28 Nov a deploy ran while a feature branch was checked
out, and unfinished work sat on production for two minutes.

---

## 0.1 Session 27 November 2026 — the project got its own one page

> **Superseded on 28 November** by 0.2: the one page moved to the portfolio and `/` became
> a door. Kept for the record, because the demo account, the reset route and the
> no-probe rule below still stand.

**Decision (B1, confirmed by the owner):** `rag-diary-app.vercel.app` is the home of the
project. Its `/` is the full one page; `oranut-blueprint` (the BA/SA case study) and
`dao-space` (the portfolio) link to it instead of retelling it.

| What changed | Where | Verified how |
| --- | --- | --- |
| The one page: hero, problem, four features, three screenshots, how it works, security with numbers, measured results, honest limits, footer | `frontend/src/components/marketing/landing.tsx`, 40 `landing.*` keys in both dictionaries | Rendered on production in Thai and English at 1280 px and 390 px; 0 console errors |
| A demo account a visitor can open | `server/src/modules/demo/demo.ts`, `POST /demo/reset` | `200 {"ok":true,"deleted":0,"inserted":6,"embedded":3}`; six entries, six moods; `403` without `x-demo-key`; policy in `.qa/SECURITY.md` §8 |
| No session probe on pages that never use it | `frontend/src/lib/public-routes.ts`, `frontend/src/utils/auth-context.tsx` | The landing loaded with 2 console errors (two 401s) and now loads with 0; `loading` is derived, so a protected route still waits for its answer |
| A Thai/English switch on the page itself | `LocaleToggle` in the landing header | Toggled on production; the whole page swaps, `<html lang>` follows |
| README and LICENSE to match the deployed system | `README.md`, `LICENSE` (MIT) | Says Gemini, the Node runtime, httpOnly cookies and the demo account; the gate's rollback check still passes |

**Open at the end of this session:** link edits in `oranut-blueprint` and `dao-space` (a
different repository each, so they need a separate approval), a Vercel Cron entry for the
demo reset (currently manual), the privacy notice and the two recovery screens are still
Thai-only, and `docs/06-delivery/USER-GUIDE.md` screenshots 02/03 still show the previous
composer.

**One cache note for whoever screenshots next:** the landing is prerendered, so a new
deploy can sit behind a warm CDN copy for a minute. Verify with a cache-busting query
string before concluding a change did not ship.

---

## 0. Resume here (state captured before compaction, 14 Nov 2026 — historical)

**Active task:** the image generator is mid-build. Phase 0-1 is done; the rest of
the plan is below, in the order it blocks.

| Phase | Next step | Why it comes here | Status |
| --- | --- | --- | --- |
| 4 | Composition: min-distance anchors (D2) | Dead zones and unbalanced layouts are still visible; T6/T8 not implemented | **done 23 Nov** - T6a 11.3%, T6b 9.2%, T7 0%, T8 24.0% |
| 5 | 24 named groups + envelope fix | Colour separates 8 families but joy/anticipation/trust levels 1-2 differ by ΔE 4.8-8.2, below the 15 the plan requires | **done 23 Nov** - 24 named states, within-family ≥15, across-family ≥20 (L1 ≥15) |
| 6 | Acceptance: pixel measurement (E3) over 50 seeds | The harness measures geometric area only; visible area after overlap is still unproven (T4) | **done 23 Nov** - mask measurement, worst 20 pp, documented limit |
| 7 | `POST /notes/:id/image` | Needs 4-6 settled; also needs the cold-start and p95 numbers (PEER_REVIEW #1) | **done 23 Nov** - route + seed/mix tests; not yet run against a real database |

**What is left:**

- Run the database files on Supabase **in the order listed in
  `server/migrations/README.md`**: `schema.sql` first, then the eleven migration
  files, ending with `2026-11-23_vector_search_tuning.sql` (needs pgvector, so it
  only runs there). Two of them are new since the last handoff:
  `2026-11-23_ip_rate_limit.sql` and `2026-11-23_fts_index.sql`.
- Then exercise the endpoint against a real entry. Until that happens the route is
  wired but unproven.
- PEER_REVIEW #16 (pale mixtures) and #17 (purple + green) still need a decision.
- Cold start and p95 under concurrency are still unmeasured (#1).

**Applied from the reference library (23 Nov):**

| Source | Change |
| --- | --- |
| Supabase `row-level-security-performance.mdx` | policies now `to authenticated` + `(select auth.uid())`; verified on Postgres 17 |
| Supabase same guide | API sends `.eq('user_id', user.id)` on list/update/delete |
| `pgvector/README.md` | both search functions carry `set hnsw.ef_search = 100` |

**Security pass (23 Nov) — see `.qa/SECURITY.md` for the register:**

| # | Change | Contract for the next dev |
| --- | --- | --- |
| S1 | **Embedding is now opt-in.** `POST /notes` and `PATCH /notes/:id` accept `allowAi` (default false); without it no text is sent to Gemini and `embedding` stays null | The client must send `allowAi: hasAiConsent()`. `diaryForm.tsx` already does |
| S1b | `POST /ai/index` backfills embeddings for entries written without consent, 10 per call, 6 calls/min | The consent provider calls it after accept and on load when consent exists |
| S2 | Security headers + CSP in Report-Only | Switch to enforcing only after adding a nonce and clicking through every page |
| S3 | Provider errors log the message, not the object | Never `console.error(error)` where the error may carry payloads |
| S4 | `/export` 10/min and `/data` 5/min, export filters `user_id` | Keep new bulk routes rate-limited |

Open security items: S5 (wildcard Azure image host), S6 (stored embeddings are
invertible — never expose them; consent covers them), S7 (`/ai/summarize` trusts
client-supplied notes; the payload is capped but the trust is not removed).

**Web fundamentals pass (24 Nov) — one layer at a time:**

| Layer | Result |
| --- | --- |
| 1. HTTP semantics | `Cache-Control: no-store` on every JSON and every error; `POST /notes` answers 201. Cookies were already httpOnly + Lax + Secure |
| 2. Auth & sessions | Login/register had **no rate limit**: added `ip_rate_limits` + `check_ip_rate_limit` (hashed address, anon-granted), 10/min login, 5/min register, 30/min refresh. Auth errors are now generic, so they no longer reveal whether an account exists |
| 3. Input & output | No XSS sink (no `dangerouslySetInnerHTML`, no `innerHTML`, no `eval`); the mood-card SVG escapes XML entities; no LIKE or raw SQL. Added the total-payload cap on `/ai/summarize` |
| 4. Database | Added the missing GIN index for `to_tsvector` (verified with `EXPLAIN`), and `server/migrations/README.md` with the full run order (schema.sql + 11 files). Recorded the HNSW + RLS over-fetch limit |
| 5. Performance | Query cache defaults added (`staleTime 30s`, no refetch on focus); `GET /notes` bounded to 1000 rows with `offset`; client JS 814 KB, fonts 816 KB across 37 files after removing one unused family. Register: `.qa/PERFORMANCE.md` |
| 6. Accessibility | 10 unassociated labels fixed (9 `htmlFor` + 1 `aria-labelledby` group), global `:focus-visible` rule, skip link to `#main`, contrast computed for 12 tokens. Register: `.qa/ACCESSIBILITY.md` |
| 7. Testing & CI | Image invariants added to the CI server job; `hashIp` exported and covered by 5 new tests (server 37, frontend 17). Register: `.qa/TESTING.md` |
| 8. Deployment & observability | `GET /health` shallow + `?deep=1` (DB round-trip with a short reason code), `x-request-id` on every response, `reportError` JSON line plus optional `ERROR_WEBHOOK_URL`, scheduled `uptime.yml` every 15 min, rollback section in the README. Still open: metrics and a vendor tracker. Register: `.qa/DEPLOYMENT.md` |

**Hardening pass (24 Nov) — after the eight layers, four gaps closed:**

| # | Change | Contract for the next dev |
| --- | --- | --- |
| S12 | **Server dependencies are clean.** `elysia` 1.4.22 -> 1.4.32, `ai` 6.0.336, `zod` 4.6.7, `openai` 6.49.0, `@supabase/supabase-js` 2.119.2, `file-type` pinned as a direct dependency at 21.3.4 (an `overrides` entry alone did not apply, because elysia's peer range kept 21.3.0). `bun audit` -> no vulnerabilities; typecheck 0, 43 tests pass | Re-run `bun audit` in `server/` before every release; treat exit code 0 as the gate. Elysia 1.4.32 `onRequest` takes one handler argument - no `{ as: 'global' }` form |
| S13 | **Password recovery exists.** `POST /auth/forgot` (3/min per IP) always answers `{ok:true}`, even when the provider fails, so it cannot be used to test whether an address has an account. `POST /auth/reset` (5/min) sets the password from the recovery session and returns 400 for a dead link, 503 `auth_unavailable` when the provider is unreachable | The recovery link carries its session in the URL fragment; `reset-password/page.tsx` reads it once and clears it with `replaceState`. Never move those tokens to a query string or a server log |
| S14 | **No search-engine indexing.** `app/robots.ts` disallows `/`, `layout.tsx` metadata sets `index:false, follow:false, nocache:true` | Any new page inherits the layout setting; do not add a per-page `robots` override that re-enables indexing |
| S15 | **Privacy page** at `/privacy` (Thai, server component, linked from login): what is stored, where, what leaves for Gemini and only after consent, what is never stored, and the user's rights | Keep it in step with the code: if a new provider or a new stored field appears, the page changes in the same commit |
| S16 | **Last two unthrottled auth routes.** `/auth/me` 60/min and `/auth/logout` 30/min per IP | Every auth route now has an IP limit; a new one must add its own |

**Frontend dependencies (24 Nov):** `next` 16.1.1 -> 16.4.6 closed four critical
unauthenticated RCEs (including the Image Optimization API via AVIF and SVG), and
`elysia` -> 1.4.32 matches the server. Audit went 99 advisories (4 critical) -> 15
(0 critical), all of the residue being eslint/build tooling that never parses a
request. `bun run lint` was broken by the newer `eslint-config-next` and now
passes (two `set-state-in-effect` findings are deliberate hydration-safe reads,
disabled inline with the reason; three `any`s were typed). Full split, the reason
each override was and was not applied, and the verification run are in
`.qa/SECURITY.md` §6.

**Per-commit verification (24 Nov).** Each of the six commits was checked out on
its own, with `bun install` re-run so the dependency versions matched that commit:
server `tsc` 0 and 32 -> 43 tests, frontend `tsc` 0, 17 tests, lint 0, build 0, and
the gate PASS 177/177 at the QA commit and 180/180 at the RLS commit. Two traps
that fake a failure are recorded in `.qa/TESTING.md` §6.2: a stale `.next` makes
`tsc` look for route files that do not exist at that commit, and an orphaned
`next start` serves chunk names from a deleted build, which makes e2e fail as if
the code were broken.

**Dependency regression guard (24 Nov).** The upgrade fixes one instance; CI now
guards the class. `ci.yml` runs `bun run lint` and `bun audit --audit-level=critical`
for the frontend and the audit for the server, and the same two audit commands are
commands in `.qa/checklist.json`, so a local session catches it too. The gate was
mutation-tested: `--audit-level=high` exits 1 on the 11 known dev-only high
advisories, so a critical would fail the step as well.

**CI was red on main since 14 Nov and is green now (24 Nov).** The frontend job ran
`tsc --noEmit` with `frontend/tsconfig.json`, which includes `../server/src/index.ts`
so the Eden client is typed from the server's `App`. The job only installed
`frontend/`, so the server's imports (`@elysiajs/cors`, `openai`, `skia-canvas`, ...)
were unresolvable and CI failed with `Cannot find module 'elysia'` - the same error
in the 14 Nov runs. Cause proved by moving `server/node_modules` aside locally and
reproducing the three errors; fix is one step that installs the server dependencies
before typecheck. First green run: `45424231687`, all three jobs.

**Two more CI fixes on 25 Nov, both found by pushing rather than by reading:**

1. The e2e job targeted the deployed URL, so it could be green while production ran
   an older release — and that is what happened: the deployed app returns 404 for
   four pages that exist in the repository. It now builds the commit under test,
   serves it on :3010 and runs the same suite against it (T4 closed in
   `.qa/TESTING.md`).
2. That new build failed in 25 s with `Cannot find module 'elysia'`, the same
   cause as the frontend job: `tsconfig` includes `../server/src/index.ts`. Both
   jobs now install the server dependencies.

Final state after those: run `45643200476`, e2e 41 s, server 8 s, frontend 33 s,
all green.

**RLS is verified locally, end to end on the policy level (24 Nov).** Two things
exist now:

1. `design-notes/local_rls_check.py --port 5433` runs the real `schema.sql`,
   `2026-11-23_rls_performance.sql` and `2026-11-23_ip_rate_limit.sql` against a
   throwaway PostgreSQL 17 (start one with `initdb -A trust` + `postgres -p 5433`).
   Only the pgvector-only constructs are substituted - the extension line, the
   HNSW index, the two `<=>` search functions and the column type - and the script
   asserts that substitution, so it stops rather than quietly testing a different
   schema. `auth.uid()` is stubbed the way Supabase defines it. Nine assertions:
   A sees its own row; B sees none; B cannot update, delete or insert-for-A; A's
   row is unchanged afterwards; A can still edit and delete its own; an API role
   cannot read `ip_rate_limits`; anon sees nothing; `check_ip_rate_limit` allows
   exactly two calls then refuses. **RESULT: PASS**, and `--mutate` (RLS disabled
   first) fails with "B can see A rows", so the check is known to be able to fail.
2. `server/scripts/verify-rls.ts` (`bun run check:rls`) does the same over the
   Supabase HTTP API and also checks that both search RPCs stay inside one
   account. **It ran on 25 Nov against the live project** and the isolation held:
   B could not read, fetch, update or delete A's row, and A's row survived
   unchanged. The only failure was `check_ip_rate_limit` (404), because that
   migration was never applied - see S17 and the operator step above.

What that leaves open: applying the ten migrations, then re-running `check:rls`
and rendering one real entry. `server/SUPABASE-SETUP.md` §6 points at these
commands instead of the old script in `%TEMP%`, which was not a rebuild path.

**Build trap found 24 Nov (not a code bug):** `next/font/google` downloads Noto Sans
Thai during `next build`. When a previous download left a partial entry in
`.next/cache`, the build dies with `next/font/google queries have exactly one
entry` and exit 1; the same source then builds cleanly after `rm -rf .next`
(verified: failure, then exit 0 in 10.0 s).

**Font self-hosting was measured and rejected (24 Nov).** The build dependency on
Google was real, so the alternative was tried on paper and with real files:

| Route | Result |
|---|---|
| `next/font/local` + files from Google's legacy-UA CSS | 34 files, **1.52 MB** (Google expands each variable font into 9 static weights for an old UA), and `next/font/local` has no `unicode-range`, so the thai and latin subsets of one family collide |
| `@fontsource/*` + hand-written `@font-face` | one file per subset/weight, roughly today's 816 KB, but it replaces `next/font` entirely and loses its fallback-metric adjustment, so the hand-tuned typography would need re-verifying page by page |
| keep `next/font/google` | 7 lines, 816 KB, works on Vercel and CI; the only failure mode seen is a corrupt local cache with a one-command fix |

Decision: keep `next/font/google` and treat the cache failure as operational
knowledge (delete `.next`, rebuild). A migration would add binary files and a
hand-written font pipeline to fix a rare, self-healing build error.

**Verified against the production build (24 Nov):** `bun run build` exit 0, 16
static routes including `/privacy`, `/forgot-password`, `/reset-password`,
`/robots.txt`; `next start` answers `/login` 200, `/privacy` 200,
`/robots.txt` = `User-Agent: *` / `Disallow: /`, and `/login` carries
`<meta name="robots" content="noindex, nofollow, nocache"/>`.

**Supabase MCP and what it exposed (25 Nov).** The official remote MCP is now
configured read-only (`https://mcp.supabase.com/mcp?read_only=true`, OAuth, no
token). The OAuth grant is bound to the URL: changing the query string (for
example dropping `read_only`) invalidates it and needs `opencode mcp auth supabase`
again, which is why write work is handed over as a single SQL file instead of
flipping the connection back and forth.

What it showed, and it matters more than anything else in this file: **the deployed
database is at `schema.sql` only.** Two public tables, one `check_rate_limit(uuid,
int, int)` (the app calls the four-argument version), no `ip_rate_limits`, no GIN
index, no `hnsw.ef_search`, and the four policies still `to public` — the
performance advisor confirms with `auth_rls_initplan` ×4. Both rate limiters fail
open, so **every rate limit in production is silently off** (S17).

The RLS claim itself held in production: `bun run check:rls` created two accounts,
and the second could not read, fetch, update or delete the first one's row. The only
failure was `check_ip_rate_limit` (404). Two QA accounts remain
(`qa-rls-*@example.com`); the probe rows are gone.

**Applied on 25 Nov, and the product now works end to end.** Nine of the ten
migration files ran in one transaction through the write-capable MCP connection
(the bundle at `%TEMP%\opencode\APPLY_PENDING_2026-11-25.sql`; the whole thing
rolls back if any statement fails, which was proven when the first attempt hit an
error and left the two-table state untouched). `2026-11-23_vector_search_tuning.sql`
cannot run on Supabase at all and was replaced by `2026-11-25_hnsw_ef_search.sql`
(S19). Live state: 8 tables, 4 policies all `to authenticated`, the four-argument
limiter, `check_ip_rate_limit`, the GIN index, 161 shape families, 48 mood states.

**The bigger find: nothing wrote a mood.** `mixForEntry` threw "entry has no mood"
for every entry, because the notes API accepted only `content`, `tag` and `allowAi`,
and the composer had no mood control. The endpoint was therefore unreachable in
practice no matter what the database contained (S18). Fixed by accepting `mood`,
`moodIntensity` and `moodMix` on POST/PATCH and adding the eight-group selector to
the composer. A real entry saved with `mood: joy, intensity 2` now renders an 80 KB
JPEG.

**Full product check:** `29/29` in one run of a throwaway account - every route,
sign up, write, read, mood round trip, semantic search, chat, summarise, image,
export, delete. The script lives in `%TEMP%\opencode\verify-site.mjs` and is not
committed: it needs a live project, an AI key and network. Promote it into the repo
if it should run on demand.

Both QA accounts used by `check:rls` and every account the completeness run created
have been deleted; 0 remain. The diary's own 15 entries were never read or changed.


**The audit was wrong until it was run (26 Nov).** `verify-schema.sql` had never
been executed against the live project; it had only been exercised on a throwaway
cluster. The first real run reported three failures that were the check's fault,
not the database's: `pg_indexes.indexdef` returns `USING gin` in upper case, so a
lower-case `like '%using gin%'` never matched, and the ef_search check read
`proconfig` only, which is empty when the setting comes from `set_config` inside
the function. Both fixed; the file now returns 15/15 on the project.

**The mood feature was only half wired (corrected 26 Nov).** The API and the
composer were done on 25 Nov, and I reported the feature as working end to end on
that basis. It was not: nothing in the UI called `/notes/:id/image`, the entry list
never showed a mood, and an existing entry could not change one. The endpoint had
been verified with an API script, which is why the gap survived my own check.

Now closed: `lib/moods.ts` holds the eight groups and three levels shared by the
composer and the list, `types/diary.ts` carries `mood`/`mood_intensity`, the list
shows badges, the editor can change the mood, and a **Make an illustration** button
renders the entry and offers a reroll. Verified in a browser (badge, 960x540 render,
reroll, joy -> trust) rather than by curl.

**Why the painting looked single-colour (26 Nov).** Each mood state's palette is five
shades of one hue, because hue identifies the emotion family, and the renderer picks
one colour per form from that pool. Measured on the output: one mood puts 95-96% of
the paint inside a 20 degree band. That is the design, not a bug, but it is not what
a writer expects from "an illustration of my day". The composer can now add a
**second feeling**; the API already stored `mood_mix` and the renderer already
preferred it. joy 0.6 + trust 0.4 measured 13 hue buckets with ~24% in the green
band. Changing the palette itself (widening the hue spread per family) was rejected
for now because it would reopen PEER_REVIEW #16 and #17.

**Deployed to production on 26 Nov, and the first deploy exposed a real fault.**
`vercel deploy --prod` from `frontend/` and `server/` (device-code login; no token
stored on the machine). The frontend now serves `/privacy`, `/forgot-password` and
`/reset-password` with 200, `robots.txt` disallows everything and `/login` carries
`noindex`.

The API answered **500 on every route**, `/health` included. The Vercel log said
`ResolveMessage {} / Bun process exited with exit status: 1`: Bun could not resolve a
module at start-up, because `lib/image/render.ts` imported `skia-canvas` - a native
binary - at module scope. Deferring that import to the first render fixed it, and the
image route now answers `503 image_unavailable` instead of taking the process with it.
After the fix: `/health` 200, `/health?deep=1` 200 with `database.ok` in 680 ms.

**The illustration feature now works on Vercel, and getting there found three real
defects.** The earlier note here said the painting worked on the host; that was wrong,
and the reason is worth keeping: the test script hardcoded `localhost:3000` while a local
server was running. Run against the host, the route answered `503 image_unavailable`,
because the Bun runtime bundles the server and ships no `node_modules`, so `skia-canvas`
was simply absent.

The API now runs on the **Node runtime** (Elysia: Bun needs `bunVersion`, Node needs
`type: module`). That surfaced, in order:

1. **No `type: module`** - the function failed at invoke with no useful log.
2. **45 relative imports without extensions** - Node ESM does not guess:
   `Cannot find module '/var/task/server/src/modules/notes/note'`.
3. **`import.meta.dir`** - a Bun extension that is `undefined` on Node, so
   `join(HERE, ...)` threw `ERR_INVALID_ARG_TYPE` while the module was loading.

All three are fixed in the code, not worked around. Verified on a preview deployment
first (6/6), then on production (6/6): `POST /notes/:id/image` returns `200 image/jpeg`,
89,490 bytes, and `/health?deep=1` reaches the database in 142 ms.

**Testing a preview needs two things.** Previews sit behind Vercel Authentication, so a
script sends `x-vercel-protection-bypass` with the project's bypass secret; and the API
refuses to boot without its four variables, which are now set in the Preview scope
(`FRONTEND_ORIGIN` there is the production frontend origin, fine for API tests and wrong
for a preview frontend's CORS). Without both, a preview answers an auth wall or
`{"ok":false,"missing":[...]}`, not the thing under test.

**The new features work together on production, with two honest defects.** A measured
run on 26 Nov covered the whole path (browser, API, database): 16/16 browser checks and
20/21 API checks. The illustration paints in 2.4-2.9 s at 960x540, reroll changes the
hash, a mood edit flattens `mood_mix` to `null` in the database, and the entry the
browser created reads back exactly as the UI left it. What failed: `/chat` returned
`200` with **0 bytes** three times in a row (D10). The cause is the Gemini free tier
(20 requests per day, 5 per minute), and separately our own error path, which commits
`200` before the stream starts and then has nothing to send. Fixing it needs a typed
error event and could not be verified while the quota is exhausted.

Also found: `PATCH /notes/:id` requires `content`, so a mood-only update is a `400`.
The editor always sends `content`, so no user is affected, but the contract is not
documented anywhere except `.qa/TESTING.md` (T6).

**A deploy audit found four things the tests could not see.** `.qa/VERCEL-CHECKLIST.md`
holds the rules, their sources (Vercel's own docs plus nodebestpractices) and the
measurement behind each verdict. What changed:

1. **Two lockfiles, and the wrong one won.** Vercel prefers `package-lock.json` over
   `bun.lock`, and the server's `package-lock.json` had 37 entries and no `skia-canvas`,
   so every build resolved a direct dependency from the registry. Both
   `package-lock.json` files are gone; the build log now shows `bun install v1.3.14`.
2. **Three Node versions.** CI 22, Vercel 26.x, neither package declared one. Both now
   pin `engines.node: 26.x` and CI moved to 26.
3. **The renderer shared one RNG.** `withSeed` swapped a module-level generator, so two
   renders in one instance interleaved. Measured: parallel seeded sequences differed
   from sequential ones; after moving the generator into `AsyncLocalStorage` they match,
   and `image-rng.test.ts` keeps it that way.
4. **The paper texture never reached the function.** The path was built at run time, so
   the bundler skipped the file and production painted on a flat sheet. A one-time
   warning proved it, the texture is now a generated module, and the warning is gone.

Plus two performance/config changes: unused dependencies (`cors`, `file-type`, `zod`,
and `postgres` moved to dev) no longer ship, and the API moved from `iad1` to `fra1`,
next to the Supabase project in `eu-central-1`. Authenticated `GET /notes` went from
1,113 ms to 420 ms.

**The remaining debts were closed on 27 Nov.** One JSON (`design-notes/moods.json`)
now generates the mood list for both sides. Every error carries a code, so the client
stops guessing from prose. `PATCH` accepts a mood without the text (T6). The summary
route takes ids and reads the rows itself (S7). All three dialogs trap focus and give
it back (A5, 7/7 in a browser). The renderer finally has a p95: 25 illustrations at
concurrency 5 on production, p50 3.2 s, p95 5.5 s, no errors. Coverage is measured at
69.85% lines. What is left is a decision, not a defect: the 816 KB of fonts (all seven
families are used), Speed Insights for Core Web Vitals (paid tier, enabled by hand),
real devices, and a vendor APM.

The lesson worth keeping: **an optional native dependency must never be imported where
the whole process depends on it.** A feature nobody used had taken the API offline.

**Releases are automatic now, and that immediately found a second fault.** Both Vercel
projects had been created by `vercel deploy`, which links only the local folder:
`project inspect` said `Git Repository: Not connected`, so the eleven pushes on 25
November could not have deployed anything. After `vercel git connect` and setting
`rootDirectory` to `frontend` / `server` (a Git build at the repo root has no
`package.json`), the first Git build failed: `frontend/tsconfig.json` still listed
`../server/src/index.ts` in `include`, so `next build` typechecked 446 server files
that had no `node_modules` installed. The entry came from the Eden Treaty commit and
nothing has imported `@server` since the client started casting the treaty boundary
once in `lib/api.ts`. Removing it, plus the unused alias and `rootDir: ".."`, fixed the
build; the QA gate now fails if `../server` returns to that tsconfig.

The lesson here is different from D7 and worth its own line: **a CLI deploy hides
cross-folder coupling.** Uploading one folder makes a parent-relative path resolve to
nothing, so a repository that only ever shipped by CLI can carry a broken TypeScript
project reference indefinitely. Build the way the host will build before trusting a
green local run.

**Migration history is empty by design.** The files were applied as raw SQL through
the MCP, so `supabase_migrations.schema_migrations` has no rows and
`list_migrations` shows nothing. `server/migrations/README.md` now says so, because
the next person will otherwise read "no migrations" as "empty database".

**Local DNS is unreliable for this host.** The router resolver answered `ENOTFOUND`
for the project twice while Cloudflare over HTTPS returned 172.64.149.246 /
104.18.38.10 the whole time, which is what produced two wrong diagnoses in a row
(offline machine, then deleted project). `check:rls` now resolves the host first,
then cross-checks with DoH, and names which of the three cases it is.

**Two decisions still open** (both need a human, not a measurement):

- PEER_REVIEW #16: a light mixture reads faint on cream paper. Darken the paper
  per mixture, or accept a quieter picture?
- PEER_REVIEW #17: fear purple next to disgust green reads as poisonous. Lower
  one saturation when they co-occur, or move disgust's hue?

**Superseded notes kept for history:** the earlier A/B/C list (render six moods,
Bun smoke test) is finished; the renderer now lives in project code, so the
"test renderer" caveat no longer applies.

**Palette model as of 15 Nov (supersedes the six flat moods):** eight Plutchik
groups x three intensity levels = 24 states, each with a pool of five colours,
stored in `mood_states` (migration `2026-11-15_mood_states_v3.sql`). An entry
records up to three states in `mood_mix` with weights, and the renderer blends
them. Open: light mixtures read faint on cream paper (#16) and fear+disgust is a
loud pair (#17).

**Image generation, Phase 0-1 done (15 Nov):**

| Item | Result |
| --- | --- |
| Library | `shape_families` 161 + `shape_grammars` 6 + `variants_per_pair` 5 = **4,830 forms**, derived by `current_shape_library` |
| The old number | 4,025 was never 6x161x25 (that is 24,150); it was 966 pairs with 4-5 variants. IMAGE-METHOD.md §6 now carries the correction |
| Renderer | `server/src/lib/image/{engine,render,palette,shapes,types}.ts`, strict TS, skia-canvas 4.0.0 |
| Harness | `server/scripts/image-harness.ts`, 24 mixtures x N seeds, statsOnly |
| Area mode | **`solve` chosen**: share error 0.0 pp, spread 0.0 pp. `scale` misses by 9.7 pp with 6.4 pp spread |
| Largest form | 9.1% of the canvas (cap now bounds the painted copy, not the centre radius) |
| Gate | PASS 70/70 |

Next: Phase 4 composition (min-distance anchors), Phase 5 the 24 named groups
and the envelope fix (ΔE 1->2 must reach 15), Phase 6 acceptance with pixel
measurement.

**Live demo (15 Nov):** `https://skia-month1.vercel.app/?key=<RENDER_TOKEN>` renders
month one with the v3 palette. Protected by Vercel Authentication plus a token in
`RENDER_TOKEN`; the key is in the deployment's env, not in this file. The month
image takes ~3.9 s per new seed and 0.22 s from the edge cache. Source project:
`%TEMP%\opencode\skia-month1` (not in this repo).

The five queued tasks, for the record:

| # | Task | Where | Status |
| --- | --- | --- | --- |
| 5 | Delete the Vercel test project `skia-vercel` | Vercel dashboard / `npx vercel project rm` | **done 14 Nov** - endpoint returns 404 |
| 1 | Upgrade the Gap / Missing logic in AGENTS.md | `~/.config/opencode/AGENTS.md` §Evidence Discipline 4 | **done 14 Nov** - four-line form, Gap says why, Missing names who asks |
| 2 | Migration for the palette and the plan columns | `..._mood_palette.sql`, `..._mood_palette_v2.sql`, `..._mood_states_v3.sql` | **done 14-15 Nov** - all three run twice on Postgres 17; v3 adds 8 groups x 3 levels with colour pools and `mood_mix` |
| 3 | Move the peer-review register and update it | `.qa/PEER_REVIEW.md` | **done 14 Nov** - 15 concerns, 6 answered, 1 closed |
| 4 | Run the QA gate | `python ~/.config/opencode/skills/qa-checklist/scripts/checklist.py --config .qa/checklist.json` | **done 14 Nov** - PASS 49/49, report `checklist_20261114-222208.md` |

**Why task 5 came first:** `https://skia-vercel.vercel.app/api/render` was a public
endpoint with no auth, and each call burned about 3 seconds of CPU. Deleted on
14 Nov with `vercel project rm skia-vercel --confirm-name skia-vercel`; the URL
now answers 404 and the project is gone from `vercel project ls`.

**Agreed design for the image generator** (full detail in
`design-notes/IMAGE-METHOD.md` §13):

- Gemini suggests the mood, the user can override it.
- Seed is `hash(id, mood, reroll)` (called D1b); pressing generate increments
  `reroll`, so every press produces a new painting and old ones stay
  reproducible.
- The database stores the **plan** as `jsonb`, never a rendered image.
  `pgvector` is for embeddings and is not used here.
- Rendering happens on demand; the JPEG lives in the browser's IndexedDB.
- Rate limit: reuse the existing limiter, 5 renders per minute per user.
- Verified on Vercel: skia-canvas 4.0.0 (MIT) renders the scene in ~3.0 s warm,
  3.9 s first hit, 29 MB installed, no Chromium needed.

**Pending decision on the AGENTS.md wording:** the three-line closing form
(`Claim / Missing / Class`) stays as it is; only the *substance* of Gap and
Missing changes — Gap must say why it is a gap, Missing must name who would
challenge it (client / successor / auditor) and what evidence answers them. No
"peer review" label in that form; documents may still carry a peer-review
section.

---

## 1. Verified state

| Area | State | Evidence |
| --- | --- | --- |
| Documents | 25 documents, Thai and English, PDFs rebuilt | `output/pdf/` and `output/pdf/en/`, deployed to `oranut-blueprint` |
| Rate limit | Enforced on every route, counted per route | GET /notes answers 429 on request 61, DELETE /notes/:id on request 31, both with `Retry-After: 60` |
| Rate limit fallback | The limiter falls back to the old shared counter while the migration is unapplied | `server/src/lib/rate-limit.ts` |
| Unit tests | 16 tests, 31 assertions, 0 failures | `cd server && bun test` |
| E2E tests | 3 Playwright smoke tests and 2 axe accessibility tests | `frontend/tests/e2e/`, run by the `e2e` job in CI |
| Image fallback | `/ai/imagine` returns `code: image_unavailable`; the UI draws an on-device mood card | `frontend/src/lib/mood-card.ts` |
| Secrets | No API key in any of the five repositories, at HEAD or in history | Pattern scan for `AIza`, `sk-or-v1-`, `oc_s`, `sb_publishable_`, `eyJhbGci` |
| Test credentials | Transcripts scrubbed, and the harness filters the password before writing | Microfish commit `752308b` |

Commits: `rag-diary` `b009021`, `oranut-blueprint` (this session), `Microfish` `752308b`.

---

## 2. Image generation method (for the diary's mood images)

> **Status 27 Nov 2026: shipped and superseded.** The renderer now runs in the API
> (`server/src/lib/image/render.ts` on `skia-canvas`, paper texture embedded in the
> bundle) and paints each entry from its stored mood values, so the entry text is never
> sent anywhere to make a picture. `/ai/imagine` still exists for a prompt-driven image
> and answers through Gemini. The analysis below is kept as the record of how the method
> was chosen.

`/ai/imagine` currently depends on an external image API that answers
`image_unavailable`, and the fallback is an on-device SVG card. A second path has
been built and verified outside this repo, and it needs no image API.

**Specification: `design-notes/IMAGE-METHOD.md`** — read it before touching this
area; it holds the pipeline, every parameter, the licensing position and the
three porting options.

Short version: count the diary entries per emotion, give each emotion an area
share proportional to its day count, draw 10-20 forms from a 4,830-form library
with one large field and the rest overlapping, then repaint the result with the
Hertzmann painterly algorithm (SIGGRAPH 98, MIT reference implementation).

Working renderer: `C:\Users\TEEREDCOM\Desktop\Work\à¸­à¸´à¸ªà¸£à¸°\code-video-lab\lemo-opuscar\films\diary-month2`
(theme `shapes`, `?seed=N`). Verified: seeds 0, 4321 and 9999 give three
different images. The recommended integration is to pre-render a library of
images and serve them as static files, because it costs nothing at runtime.

## 3. Actions only a human can take

### 2.1 Apply the per-route rate limit migration

Without it the limiter still works, but every route shares one counter, so ten
searches also consume the five-per-minute image quota.

```
Supabase dashboard -> SQL Editor -> run:
server/migrations/2026-11-14_rate_limit_per_route.sql
```

Verify afterwards: send ten searches, then one image request. The image request
must succeed instead of returning 429.

### 2.2 Delete the accounts the test harness created

Every Microfish run and every load test signs up a real user. The Microfish
transcripts in git history still contain their old passwords, so those accounts
must not stay valid. The repositories are private, but a deleted account is the
only complete fix.

```
Supabase dashboard -> SQL Editor -> run:
server/migrations/2026-11-14_cleanup_test_accounts.sql
```

The script prints how many accounts match each prefix before deleting, and how
many remain afterwards. It must end with `remaining = 0`.

### 2.3 Decide whether to rewrite git history

The passwords remain reachable in eight earlier commits of the Microfish
repository. Rewriting needs a force push and changes every commit hash, so the
recommendation is to delete the accounts instead (2.2) and leave history alone.
Record the decision in this file either way.

### 2.4 UAT with real people

`docs/05-quality/UAT.md` holds UAT-01 to UAT-07 with a result table and a
three-role sign-off block. Nothing can be marked accepted until at least three
real testers have run it. Testers cannot be simulated by an agent, because the
point is to observe people who did not build the system.

### 2.5 Fill the OpenCode balance, or keep using Go

The Console key works, but paid models answer `402 Insufficient balance` and
free models answer `429` because OpenCode allows them only inside its own app.
Microfish is configured for the Go subscription endpoint, which works and bills
against the plan, so no action is required unless the plan lapses.

---

## 4. Open engineering work

| Item | Why it is open | Next step |
| --- | --- | --- |
| R-12, stability under concurrency | 20 users gave p95 10.49 s and three HTTP 500 responses, while 30 users gave no errors. The numbers are not monotonic, so the cause is not data size | Measure the Supabase connection pool limit, then repeat the run at 10, 20 and 30 users |
| Retrieval quality | Recall has never been measured; only latency and the 0.6 threshold | Seed about ten entries, ask five questions with known answers, report recall@5 |
| R-07, search quality feedback | The threshold was tuned but no user feedback is stored | Decide whether a feedback control belongs in v1.2 |
| `error_recovery` scenario | The agent never reached the wrong-password step; it stopped at 20 steps with 0 entries | Disable the submit button while the request is in flight, then rerun |
| UAT | Not started | See 2.4 |

---

## 5. Rules that apply to this project

- Thai prose, English technical terms. Every Thai file is written through a
  Python script and read back to confirm there is no U+FFFD.
- Documents are edited in place; nothing is regenerated to apply a change.
- `docs/DOCUMENT-PLAN.md` is the single source of truth for document status.
- The portfolio sites link to the product's own one page (decided 27 Nov 2026, option B1);
  each site still owns its own content, and nothing is duplicated by copy and paste.
- Nothing is committed or pushed without approval. **This rule was relaxed during the
  27 Nov session, which pushed each verified step to `main` to deploy it; it is back in
  force now.**
