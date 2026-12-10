# Performance register — RAG-Diary

Measured 24 November 2026 on the local working copy. Numbers are from the build
artifacts in `frontend/.next` and from reading the code; nothing here comes from a
production run, and Core Web Vitals need a real browser against a deployed URL.

---

## 1. What was measured

| Metric | Value | How |
| --- | --- | --- |
| Client JS chunks | 26 files, **814 KB uncompressed** after this pass (844 KB before) | sum of `frontend/.next/static/chunks/**/*.js` |
| Largest single chunk | **219 KB** | sorted by size |
| Web fonts | **37 files, 816 KB** after this pass (40 files, 858 KB before) | count of `frontend/.next/static/media/*.woff2` |
| Logo asset | 189 KB PNG | served through `next/image`, so Next resizes and re-encodes it per request |
| Sample images | 17–70 KB each | `frontend/public` |
| Query cache defaults | `staleTime 0`, refetch on window focus | `providers.tsx` before this pass |

844 KB is the uncompressed total across every route, not one page's first load.
A single route loads a subset; the figure to watch in CI is Next's own "First
Load JS" line, which this pass could not produce because the build predates the
change.

---

## 2. Findings and fixes

| # | Severity | Finding | Fix | Status |
| --- | --- | --- | --- | --- |
| **P1** | Major | `new QueryClient()` used the library defaults: `staleTime 0` and `refetchOnWindowFocus: true`. Every tab switch and every remount re-downloaded the whole diary list. | Defaults set to `staleTime 30s`, `gcTime 5min`, `refetchOnWindowFocus false`, `retry 1` | **Fixed** |
| **P2** | Major | `GET /notes` returned **every** entry with no bound, so the payload grew without limit. | `limit` (default 1000, max 1000) and `offset`; `/export` remains the complete-copy path | **Fixed** |
| **P3** | Minor | The logo is a 189 KB PNG. | None needed: it goes through `next/image`, which serves an optimised variant | No action |
| **P4** | Major | Eight Google font families were loaded. Fredoka was referenced by nothing in the CSS. | Removed Fredoka: 40 → 37 files, 858 → 816 KB. The other seven families are the product's typography (3 Thai + 4 latin accents) and stay until the design says otherwise | **Partly fixed** |
| **P5** | Major | Fonts are now the **largest single asset class** (816 KB) — more than the entire JS bundle after compression. | **Closed 30 Nov**: two families were redundant. Caveat was Latin-only handwriting while Mali already carries Latin, and Roboto Mono served two short strings (the demo credentials) that the system monospace stack renders identically. Result: five families, **23 files / 413 KB** (was 37 / 816 KB), a 49% cut. Fraunces stays un-preloaded so the first paint waits only on Nunito and its Thai companion | **Fixed** |
| **P6** | Major | The landing's hero painting was a 117 KB JPEG and the largest item above the fold (the LCP candidate); on a 400 kbps profile the page took 12.4 s to load | Served as WebP (29 KB) with the JPEG as fallback, explicit dimensions and `fetchPriority="high"`; Mali is no longer preloaded. Measured after: **439 KB transferred, 9.9-10.4 s to load** (567 KB / 12.4 s before). Remaining weight is fonts 209 KB and JS 181 KB | **Fixed (first pass)** |

P1 also reduces exposure: fewer refetches means fewer requests carrying diary
text.

**Font weight, reviewed and declined (30 Nov 2026).** After the two cuts, the build carries
five families: Nunito 134 KB, Fraunces 80 KB, Taviraj 75 KB, Noto Sans Thai 72 KB, Mali
52 KB. Nunito is the largest and could be dropped by letting Noto Sans Thai render Latin
too, which would save roughly 2-3 s on a 400 kbps profile. The owner chose to keep it: the
rounded Latin face is part of the product's look, and a portfolio is mostly read on a normal
connection. Recorded so the option is not re-proposed as a discovery.

---

## 3. Not measured (and why)

| Item | Why it is missing | What would close it |
| --- | --- | --- |
| First Load JS per route | The build now exists (39 s, 12 static routes) but the route table was captured without its size columns | Re-run `bun run build` and read the `Size` / `First Load JS` columns, or sum the chunks listed for a route in `.next/app-build-manifest.json` |
| LCP / INP / CLS | Needs a real browser against a deployed URL | Lighthouse or `web-vitals` on the production host |
| ~~API latency~~ | **Measured 27 November 2026** from Bangkok: `/health` 489 ms, `/health?deep=1` 396 ms (83 ms warm), authenticated `GET /notes` 420 ms | Closed |
| Render and search latency on a phone | The only phone figure is the owner's observation on an iQOO Z10 over Wi-Fi on 10 December 2026: first call 3 to 7 s, chat the slowest, warm repeats fast. The cost is startup, and no action was timed on its own | Three repetitions per action, with a cold and a warm figure, recorded in `.qa/DEVICE-TEST-PLAN.md` |
| Memory of the render endpoint | The renderer is server-side and unrelated to the page | Already covered in the image work (PEER_REVIEW #4) |

---

## 4. Verification

| Date | Check | Result |
| --- | --- | --- |
| 2026-11-24 | client chunk count and size | 26 files, 844 → 814 KB |
| 2026-11-24 | fonts before/after removing the unused family | 40 files / 858 KB → 37 files / 816 KB |
| 2026-11-24 | production build | `bun run build` succeeded in 39 s, 12 static routes |
| 2026-11-24 | query defaults before/after | `staleTime 0` → `30s`, focus refetch off |
| 2026-11-24 | `/notes` bound | default 1000, maximum 1000, `offset` supported |
| 2026-11-24 | type checks | server 0, frontend 0 |
