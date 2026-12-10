# Status — one page for "what is wrong, what is done, what is next"

Updated 7 December 2026. This file does not replace the registers; it answers the
question "where do we stand" without reading seven of them. Every row names the register
that owns the detail and the evidence.

## 1. Where the product stands

| Fact | Value |
| --- | --- |
| Production commit | `530dc12` on both Vercel projects, deployed from `main` by push; the commits after it are documentation only |
| Database | Supabase `eu-central-1`, 15 tables, 11 RLS policies, 1 HNSW index, both rate-limit functions live, palette v5 active, 16 migrations recorded in `schema_migrations` |
| Tests | 89 server, 24 frontend, 138 Playwright (7 projects), 259 QA checks, 151 document facts |
| Documents | 25 of 25 read in both languages, checked against the code or the run that proves them, and rebuilt as PDFs on 6 December 2026 (`.qa/DOC-REVIEW.md`) |
| Coverage | server **69.85% lines / 72.18% functions** (`bun test --coverage`, measured 27 Nov) |
| Measured p50 (from Bangkok) | `/health` 489 ms, `/health?deep=1` 396 ms (83 ms warm), authenticated `GET /notes` 420 ms |
| Illustration under load | 25 requests, concurrency 5, all 200: **p50 3.2 s, p95 5.5 s, max 6.2 s** |
| What works end to end | sign up, sign in, reset password, write, read, search, summarize, export, delete, two-feeling mood, illustration with reroll, keyboard-driven dialogs, rate limits, health, chat with an honest failure message, server-enforced AI consent (403 before, 201 on grant, withdraw), sample-only demo filtering |
| What is still missing | UAT with three outside testers, Core Web Vitals (Speed Insights needs a paid tier enabled by hand), real devices, a vendor APM, and a decision on the 816 KB of fonts |

## 2. Open problems

| # | ID | Severity | Problem | How to fix it | Effort |
| --- | --- | --- | --- | --- | --- |
| 1 | **UAT** | Material | The eight UAT scenarios in `docs/05-quality/UAT.md` have never been run by anyone but the builder, so the claim "usable" rests on the builder's judgement | Three testers, 30-45 minutes each, on the demo account, recording pass/fail and friction | 2-3 h of other people's time |
| 2 | **CWV** | Minor | Core Web Vitals are unmeasured. `vercel project speed-insights` refuses to enable without an interactive paid-tier upgrade | Enable Speed Insights in the dashboard (paid tier), then read LCP/INP/CLS for `/` and `/diary` | user action |
| 3 | **Real devices** | Minor | Eight of seventeen checks passed by hand on an **iQOO Z10** over Wi-Fi on 10 December 2026 (layout, keyboard, back in both navigation modes, largest system font, dark mode, cutout, touch, install entry), and the first AI call takes 3 to 7 s with fast warm repeats. Momentum scroll, the background tab, four NVDA checks and Path C are still open. There is no iPhone and no screen-reader session | Finish rows 8 and 10 in `.qa/DEVICE-TEST-PLAN.md`, then NVDA on Windows (about 30 minutes). BrowserStack's free open source plan covers iOS if a second platform is wanted | 1 h of hands-on time, no cash |
| 4 | **APM** | Minor | No latency or error-rate dashboard beyond Vercel's logs and Web Analytics | Vercel Observability, or point `ERROR_WEBHOOK_URL` at a vendor | ~1 h |
| 5 | **S6** (security) | Minor | Stored embeddings can be partially inverted | Accepted: vectors are never returned and exist only for consenting entries. Record as a product decision | — |
| 6 | **CSP** | Major | The Content-Security-Policy is Report-Only. An enforcing nonce policy was implemented and measured: 3 violations and no hydration, because Next stamps a nonce only on dynamic pages | **Decided 30 Nov: keep Report-Only** — the owner chose the static first paint over an enforced policy here. Recorded in `.qa/SECURITY.md` §7; revisit only if the landing becomes dynamic for another reason | decided |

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
| Renderer correctness | V10 | RNG in `AsyncLocalStorage`; parallel sequences equal sequential ones; harness 14/14 |
| Unused weight | V16 | 9 runtime dependencies, none unused |
| A dead assistant answered with an empty 200 | D10 | answer buffered; 503 `ai_unavailable` (or 502 `ai_empty`), retries off, 60 s cap; provider recognised by error type and status chain; UI says "try again later" |
| Pale mixtures read as stains; fear+disgust read as poison | PEER 16, 17 | palette v5: pale pools keep two light shades and deepen three (0 pools below 25 L* from the paper, was 10); disgust loses 28% chroma on four of five shades |
| The same mood list lived twice | S1 (checklist) | `design-notes/moods.json` generates `server/src/lib/mood-vocabulary.ts` and `frontend/src/lib/mood-vocabulary.ts`; the gate fails if either drifts |
| Errors could not be branched on | S5 (checklist) | every error body carries a code; the client maps the code first and only falls back to prose |
| A mood could not be changed without the text | T6 | `PATCH` accepts a mood alone; an empty patch answers 400 `empty_update` |
| The summary trusted the browser's text | S7 | `/ai/summarize` takes ids and reads the rows with RLS |
| Dialogs could lose keyboard focus | A5 | `useFocusTrap` in all three dialogs: Tab cycles, Escape closes, focus returns (7/7 in a browser) |
| The renderer had no p95 | PEER 1 | 25 requests at concurrency 5 on production: p50 3.2 s, p95 5.5 s, 0 errors |
| No coverage number | T3 | 69.85% lines / 72.18% functions |
| Errors said "try again" but not what to do | UX-1 | every user-facing failure now states what happened, that the words are safe, and the one recovering action; verified with a real offline render and the assistant-down path (screenshots in `docs/06-delivery/USER-GUIDE.md`) |
| One account could reach another's diary | S20-S22 (audit) | production probes: B cannot list, update, delete or render A (404/absent), export carries only own rows, 401 on 12 private routes, foreign Origin 403; plus three defects found and fixed: CORS `Allow-Origin: null`, malformed JSON 500, and diary text in the validation log |
| A stranger could not see what the product is | landing | public, indexable landing at `/`; the composer moved to `/write`; robots allows `/` and `/privacy` and refuses the diary |
| The project had no page of its own | B1 | `/` is now the full one page (problem, features, screenshots, architecture, security with numbers, results, limits) and carries a demo account; Thai/English switch on the page; 0 console errors |
| A visitor had to sign up to see anything | demo | six synthetic entries, three embedded; `POST /demo/reset` guarded by a constant-time key and 5 calls per IP per hour, no service-role key anywhere; verified on production |
| A guest's landing page logged two 401s | auth probe | the session probe is skipped on `/`, `/privacy` and the four auth screens, and `loading` is derived so a protected route still waits for its answer |
| The README described a product that no longer exists | README | OpenAI/gpt-4o/dall-e-3/Bun/bearer tokens replaced with Gemini, the Node runtime, httpOnly cookies, the demo account and the measured numbers; MIT `LICENSE` added |
| The same story lived in four places | B1 reversed | one page holds the facts: `oranut-blueprint.vercel.app/` (TH + EN, the project story, the design half and all 25 documents in one scroll); every old project URL answers 308 to the home page, and the in-page menu scrolls without putting a `#section` in the address bar; the app's `/` is a landing page with log in / create an account and no link back; dao-space's case-study route is deleted and its card opens a chooser that recommends the portfolio first; oranut-signal keeps its own angle and links out |
| An iPhone user lost the bottom bar | 30 Nov | `viewport-fit=cover` was never declared, so `env(safe-area-inset-bottom)` resolved to 0 and the mobile nav sat under the home indicator. Found by a new emulated check (`Emulation.setSafeAreaInsetsOverride`, 34 px), fixed in `app/layout.tsx`, verified on production |
| **P5** fonts were the largest asset class | 30 Nov | Caveat was Latin-only handwriting (Mali already carries Latin) and Roboto Mono served two short strings. Build output went from 37 files / 816 KB to **23 / 413 KB**. Nunito (134 KB) was reviewed and kept by the owner: it is the product's Latin voice |
| Four screens spoke only Thai | 30 Nov | The privacy notice and the two recovery screens now read the same dictionary as the rest of the app; verified on production in English ("Privacy notice", "Forgot your password?", "Set a new password") |
| The portfolio's documents were two weeks old | 30 Nov | All 25 documents were rebuilt in both languages from today's sources and synced; the Test Plan's "22 tests" became 78 (59 server, 19 frontend) with 108 browser tests and 253 checks, and the deck's evidence and risk slides quote the same numbers. The live PDF was downloaded and read back to confirm it |
| The portfolio was two pages repeating each other | 30 Nov | The project story and the design half moved onto `/`, and every old project URL answers 308 to the home page. 253, 108 and 13/13 now appear once per page instead of twice; the dead `#design` nav anchor became a real section; the paragraph that promised a document list which had moved away is now a link to the library; the ADR count (11 vs 10) and the use-case count (7 vs 6) were reconciled; the Thai page lost three English labels. Lazy images now reserve their box (`width: 100%`), so the page no longer grows 1.4k px after first paint |
| **dao-space could not be used on a phone** | 1 Dec | `Header.jsx` hid all six links below 1024 px with no replacement, so a phone visitor could only scroll 11,000 px; the desktop bar also overflowed by 78 px at 768. There is now a menu button with a panel (six sections, CV, terminal), and the desktop bar starts at 1024. Measured at 390 / 768 / 1024 / 1440: no horizontal overflow at any width |
| **dao-space sold the wrong job** | 1 Dec | The title said "Junior Full-Stack/Backend Developer" while the blueprint said BA/SA. Title, meta, hero, About, Skills order, project cards and contact now lead with requirements, models and traceability, with the stack as evidence. Deployed bundle: new title x1, "Elysia (Bun)" x0 |
| **The portfolio read like a chatbot** | 1 Dec | 24 em and en dashes across five files, plus the sentence shapes that come with them (paired dashes around a list, "rather than ... merely", a closing slogan). All 24 removed and every visible line rewritten through the humanizer. Deployed bundle: 0 dashes, 0 hits for a 29-phrase list of AI tells on `/` and `/terminal` |
| **The project page carried a second CV** | 1 Dec | With dao-space as the main portfolio, the blueprint page dropped its About and Experience sections (248 lines), its menu went from six entries to four, and it gained a breadcrumb back. 390 and 1440: no overflow, anchors land 88 px below the header, mobile menu opens with four links |
| Slow mobile network was never measured | 30 Nov | A CDP Slow 4G run (400 kbps / 400 ms) now measures the landing on every phone profile: **wall 12.4 s, DCL 5.3 s** on production. After the image work: **439 KB / ~10 s**. Recorded as the baseline, not as a pass |
| The documents on the portfolio were two weeks old | 30 Nov | All 25 documents were rebuilt in both languages from today's sources and synced to the portfolio; the Test Plan's "22 tests" became 78 (59 server, 19 frontend) with 108 browser tests and 253 checks, and the deck's evidence and risk slides quote the same numbers. The live PDF was downloaded and read back to confirm it |
| Git pushes stopped deploying | 29 Nov | every project's newest deployment was 8 hours old while the repositories had newer commits, and an empty test commit produced no deployment. Vercel's side was correct (`type=github`, right repo, branch `main` for all five), so the events were not arriving from GitHub. **Recovered on 30 Nov** after the owner reconnected the integration: `dao-space` deployed a PR commit in under a minute and `rag-diary-app` deployed a test commit in two. While it was down, two CLI deploys of the app failed with *The specified Root Directory "frontend" does not exist* — a project with a Root Directory cannot be deployed from its subfolder; push instead |
| Nobody could see the product without reading | film | 2:50, 1080p, no narration: origin, walkthrough, architecture, security numbers and limits, Thai on screen with an English caption track, 22.4 MB, `hyperframes check` clean |
| Repository links were scattered | link policy | the code and the documents are linked from the project page only; the app's door has no repository link at all |
| The demo account emptied itself and stayed empty | cron | `GET /demo/reset` authenticates with `Authorization: Bearer CRON_SECRET` (constant time, never in a URL); Vercel Cron runs it daily at 04:00 UTC; verified live: no header 403, bearer 200 `{"ok":true,"deleted":6,"inserted":6,"embedded":3}` |
| Orphaned assets across three repositories | cleanup | 3.4 MB deleted after each name was checked against every HTML/CSS/TSX file: the old 30-second clip, its poster, two old app screenshots, three one-pager screenshots, five Next.js template SVGs, and `dao-space/public/case-study` (5 files) |
| The portfolio answered on two hosts, and had no robots/sitemap/favicon | SEO + canonical | `dao-portfolio-space.vercel.app` was removed from the project (API, not just the alias), so only `dao-space.vercel.app` — the host attached to the GitHub repo — answers; the shell declares it canonical. robots.txt, sitemap.xml with hreflang pairs and an SVG favicon added; the app serves `/sitemap.xml` for its two indexable pages |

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

## 5. Portfolio readiness audit (30 November 2026)

Run before the sites are used as the portfolio. Method: every public page loaded in a
browser at 390 px, every link on those pages resolved the way a browser resolves it and
requested, and the film played.

| Check | Result |
| --- | --- |
| Pages reachable | 10/10 (blueprint TH/EN + work page TH/EN, signal TH/EN, app landing/privacy/login/register) |
| One `h1`, title and description per page | yes on all |
| Canonical URL | **added** to four home pages and the app landing; the work pages already had it |
| `hreflang` pairs | **added**; the English pages first named themselves as the Thai alternate, corrected |
| Broken images | 1 per home page, from a lightbox `<img>` with no `src`; **fixed** |
| Horizontal overflow at 390 px | 0 |
| Console errors | 0 |
| Links | 89 URLs; only LinkedIn's `999` bot block is non-200 |
| Film | `readyState 4`, 170 s, poster and caption track present |
| Stale facts | signal still said "22 automated tests"; **fixed** to 250 checks / 108 browser tests |
| Deployment | automatic deploys are broken; `scripts/deploy.ps1` used instead (see `SESSION_HANDOFF.md`) |

Known gaps for a portfolio visitor: the privacy notice and the two recovery screens are
Thai-only, and `dao-space` has an unmerged branch (`feat/demo-link`) that production does
not include.

## 6. Re-check in one minute

```
bun test                          # server, 59 tests
bun run --cwd frontend lint       # eslint
python design-notes/vercel_scan.py
python design-notes/emit_moods.py --check
python ~/.config/opencode/skills/qa-checklist/scripts/checklist.py --config .qa/checklist.json
```

Production: `curl -s https://rag-diary-api.vercel.app/health?deep=1`.
