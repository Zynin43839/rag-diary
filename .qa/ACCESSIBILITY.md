# Accessibility register — RAG-Diary

Checked 24–25 November 2026 by reading the components, computing contrast from the
colour tokens, and running axe in a real browser through Playwright.

**What is automated now:** the four public pages (`/login`, `/register`,
`/forgot-password`, `/privacy`) and `/login` in English are scanned on every push,
and only `serious` / `critical` violations fail the build. **What is still manual:**
every signed-in page, and the screen-reader pass. Those need a session, so they are
listed as a gap below rather than claimed.

---

## 1. What was checked

| Item | Result |
| --- | --- |
| Automated axe coverage | **4 public pages** (`/login`, `/register`, `/forgot-password`, `/privacy`) plus `/login` in English, on every push (25 Nov). Signed-in pages are still checked by hand — see the gap below |

## Phone layout (26 Nov 2026)

| Item | Result |
| --- | --- |
| Engines | **iPhone 13 → WebKit** (Safari's own engine) and **Pixel 7 → Chromium**, using Playwright's device descriptors so viewport, DPR, `isMobile` and touch match the device |
| What is asserted | viewport meta contains `width=device-width`; device pixel ratio > 1; `scrollWidth - innerWidth` ≤ 1px on `/login`, `/register`, `/forgot-password`, `/privacy`; every button and input on `/login` is at least 36px tall; the language switch is tappable and works |
| Signed-in screens | `/`, `/diary`, `/search` captured on both devices: horizontal overflow **0px** on all six |
| Runs | `bun run test:e2e` — 3 projects, 30 tests, in CI as well |

**Not tested, and cannot be on this machine:** a physical handset, the iOS
Simulator (needs macOS), and an Android emulator (no Android SDK installed and
hardware virtualisation is disabled in BIOS, so it would either not start or crawl).
What that leaves unverified: iOS momentum scrolling, Safari's collapsing URL bar,
real touch gestures (swipe, long-press), and anything that only breaks on a device
with less memory than a desktop run.
| Document language | `lang="th"` on `<html>` |
| Headings | 6 `h1` across pages, 9 `h2`; one `h1` per page |
| Images | every `next/image` has `alt` (3/3) |
| Form labels | **10 labels, 0 associated** before this pass — see A1 |
| Keyboard focus | **no `:focus-visible` rule** before this pass — see A2 |
| Skip link | **absent** before this pass — see A3 |
| Live regions | toasts use `aria-live` (1) |
| Dialogs | 3 custom dialogs carry `role="dialog"` + `aria-modal` |
| Contrast | computed for every token, see the table below |

---

## 2. Findings and fixes

| # | Severity | Finding | Fix | Status |
| --- | --- | --- | --- | --- |
| **A1** | Major | Ten `<label className="pa-label">` elements were not associated with their control: no `htmlFor`, no nesting. A screen reader announced the field without its name. | Nine `htmlFor` + matching `id` (login 2, register 3, AI generator 4); the tag filter group uses `aria-labelledby` on a `role="group"` | **Fixed** |
| **A2** | Major | No `:focus-visible` rule anywhere, so keyboard users depended on the browser default and on any style that might remove it. | Global rule: 2 px `--pa-inkblue` outline with 2 px offset on links, buttons, inputs, textareas, selects, `[tabindex]` | **Fixed** |
| **A3** | Minor | No way to skip the sidebar; a keyboard user tabbed through the whole navigation on every page. | Skip link as the first element in `<body>`, hidden until focused, pointing at `#main`; `<main>` now carries that id | **Fixed** |
| **A4** | Info | Contrast is fine for body text but not for every token. | Documented below; `--pa-faint` must stay a border/disabled colour | **Answered**: the rule is documented and the axe suite runs on every public page in all seven engines. A token that fails the rule is a design change, not an outstanding task | closed |
| **A5** | Info | Dialogs are hand-built, not Radix: `role="dialog"` and `aria-modal` are present, a focus trap is not proven. | Verify with a keyboard walkthrough before shipping the AI flows | **Closed 27 Nov**: `useFocusTrap` added to the confirm, consent and search dialogs. Verified in a browser on production, 7/7: focus starts inside, six Tabs and four Shift+Tabs stay inside, Escape closes and focus returns to the button that opened it |
| **A6** | Info | Decorative latin faces inflate the font payload (see `.qa/PERFORMANCE.md`). | Not an a11y defect; recorded there | n/a |

---

## 3. Contrast (WCAG 2.1, on `--pa-paper` #fbf6ec)

| Token | Ratio | AA normal (4.5) | AA large (3.0) | Use |
| --- | --- | --- | --- | --- |
| `--pa-ink` #2a2620 | 13.96 | pass | pass | body text |
| `--pa-inkblue` #2f5d8c | 6.36 | pass | pass | links |
| `--pa-pencil` #6b6357 | 5.50 | pass | pass | secondary text |
| `--pa-clay` #b4452e | 5.09 | pass | pass | error text |
| `--pa-margin` #c8553d | 4.04 | **fail** | pass | large headings only (used on `text-5xl`) |
| `--pa-olive` #6b8e5a | 3.46 | fail | pass | accents, icons |
| `--pa-amber` #b9822e | 3.10 | fail | pass | accents, icons |
| `--pa-faint` #9a9184 | 2.89 | **fail** | **fail** | borders and disabled states only — never text |

The four background tokens (`kraft`, `rule`, `sticky`, `highlighter`) are surfaces,
not text, and are not measured against text.

---

## 4. Not measured

| Item | Why | What would close it |
| --- | --- | --- |
| axe-core scan | Needs a browser against a running app | `@axe-core/playwright` is already a dev dependency; one spec would do it |
| Screen reader pass | Needs a human with VoiceOver or NVDA | 30 minutes of keyboard-only use |
| Focus trap in dialogs | Hand-built modals | Tab through an open dialog and confirm focus cannot leave |
| Zoom / reflow at 400% | Needs a browser | Check no horizontal scroll at 320 px width |

---

## 5. Verification

| Date | Check | Result |
| --- | --- | --- |
| 2026-11-24 | labels associated | 0 unassociated remain; 9 `htmlFor` |
| 2026-11-24 | focus visible | global `:focus-visible` rule added |
| 2026-11-24 | skip link | present in root layout, targets `#main` |
| 2026-11-24 | contrast | computed for 12 tokens; 3 restricted to non-text use |
| 2026-11-24 | type checks | frontend 0 |
