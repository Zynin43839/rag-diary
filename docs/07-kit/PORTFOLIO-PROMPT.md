# Reusable prompt: build a portfolio for one project

This file is an instruction set for an AI agent. It encodes the layout, the rules and the
verification that produced the RAG-Diary portfolio, written so it can be pointed at a
different project without rewriting anything except section 0.

**How to use it:** fill in section 0, then hand this whole file to the agent with:
*"Build the portfolio described in this file."* Everything after section 0 is the spec.

---

## 0. Fill this in (the only part that changes per project)

```yaml
project:
  name: ""                  # e.g. "RAG-Diary"
  one_liner_th: ""          # <= 18 Thai words, no jargon
  one_liner_en: ""
  audience: ""              # who reads this portfolio: recruiter, client, examiner, team
  role_you_played: ""       # e.g. "business analyst, system analyst and developer, solo"

surfaces:
  product_url: ""           # the running app
  demo_account:             # leave empty when the product holds private data
    email: ""
    password: ""
  repo_url: ""              # shown once, on the project page only
  docs_url: ""              # zip of documents, if any
  deck_url: ""              # slide deck, if any
  portfolio_sites: []       # every site that should link here, with its audience

facts:                      # every value must come from a real run; no estimates
  numbers:                  # 3-5 entries, each with the thing it proves
    - value: ""             # e.g. "250"
      label_th: ""          # e.g. "ข้อตรวจคุณภาพก่อน deploy"
      label_en: ""
  limits:                   # 4-6 honest limits, each with the reason
    - th: ""
      en: ""
  security_checks:          # rows for the measured table
    - test_th: ""
      result_th: ""
      test_en: ""
      result_en: ""

look:
  palette: ""               # reuse the product's own colours, or give hex values
  display_font: ""          # must exist as a file the project can ship
  mood_or_signature: ""     # the one visual the product itself produces (art, chart, map)

languages: ["th", "en"]     # both, always: same blocks, same numbers
film:
  length_seconds: 170
  narration: false          # true only when a voice track exists
```

---

## 1. What you are building

Three surfaces, three jobs. They must never overlap.

```
portfolio sites (hire me)      -> one card per project -> project page
project page (understand it)   -> the only place that holds the facts
product landing (use it)       -> two actions: log in, create an account
```

| Surface | Address | Holds | Must not hold |
| --- | --- | --- | --- |
| A. Product landing | the app's `/` | what it is in one paragraph, one action pair | the story, the numbers, the limits, screenshots, repository links, demo credentials |
| B. Project page | one URL on the portfolio site | origin, walkthrough, film, measured tables, limits, links to code and documents | nothing beyond this project |
| C. Portfolio card | each portfolio site | name, one sentence, 3 highlights, 1 button | a second copy of the story |

**Rule:** one fact, one page. If a number appears on two pages, one of them will be stale
within a month. Everything else links.

---

## 2. Hard rules (each one learned the expensive way)

1. **One URL per story.** Two pages that tell the same story drift apart, even on the same
   site. If a page is retired, add a permanent redirect to the surviving anchor.
2. **Give every project a real URL** (`/work/<slug>`), never a bare fragment as its public
   address. A fragment changes whenever the page is rearranged, and every site that
   hard-codes it must be edited again; a file name stays put while its sections move.
   Fragments are for links inside the page, not for links between sites.
2. **No invented numbers.** Every figure traces to a test run, a document or a commit. If a
   number cannot be sourced, write the limit instead.
3. **State the limits.** A page with no limitations reads as marketing and gets discounted.
   Four to six, each with the reason it exists.
4. **Repository links appear once**, on the project page, next to the document library.
5. **No demo credentials on the product landing** unless the owner asks for them; they
   belong where the reader decides whether to try the product.
6. **One direction of links.** Portfolio -> project page -> product. The product does not
   link back; a loop turns three sites into a maze.
7. **Thai and English are not translations of each other's layout.** Same sections, same
   numbers, same order; write the Thai as Thai, not as English in Thai words.
8. **Say what happens on failure.** If a provider is down or the free tier is exhausted,
   the copy says so and offers the next action.

---

## 3. Surface A - the product landing

Order, top to bottom:

1. Header: product name, privacy link, language switch. No GitHub, no "project" link.
2. Hero, two columns on wide screens:
   - left: a handwritten kicker (one short line), the product name as an `<h1>`, one
     paragraph of at most 3 sentences, then exactly two buttons (log in, create an account);
   - right: **the product's own output** as art (a painted image, a chart, a rendered map),
     framed on paper with a strip of tape, slightly rotated, with a handwritten caption.
3. Signature strip: the product's most distinctive system shown as a row (its palette, its
   states, its units), with a one-line explanation.
4. Three capability cards, one line each. No numbers, no screenshots.
5. Closing note in a sticky-note block with the same two actions.
6. Footer: privacy link only.

Banned here: screenshot galleries, metrics tables, the limitations block, the demo box,
repository links, "case study" links.

---

## 4. Surface B - the project page

Nine blocks, in this order. Thai and English files carry identical blocks.

| # | Block | Must contain | Must not contain |
| --- | --- | --- | --- |
| 1 | Hero + demo | one paragraph, 3 actions (open app, watch film, download docs), demo box with copy buttons when an account exists | marketing adjectives |
| 2 | Metrics strip | 4-5 numbers with the thing each proves | numbers that also appear in prose without a source |
| 3 | Origin | 3 paragraphs: the problem, the constraint, who did what | a timeline of your feelings |
| 4 | Walkthrough | 4 numbered steps + 5 screenshots taken from the running product, each with a caption naming what is visible | mockups, redrawn UI |
| 5 | Film | player, duration, chapter list with real timings, caption track | autoplay |
| 6 | Security / measurement | one table of claims and the measured result, "as of" date in the caption | adjectives without a status code |
| 7 | Architecture | the five steps of the pipeline + a layer table (layer, technology, responsibility) | a diagram with no labels |
| 8 | Limits | 4-6 items, each "what is not done - why" | a hidden footnote |
| 9 | Documents and code | repository, PDF case study, spec, deck, document zip | the repository link repeated elsewhere |

Screenshot rules: capture at 1280x900 from the running product with a real account,
`object-fit: contain` inside a fixed 16:10 box, caption states what the reader should
notice (e.g. "the query shares no keyword with the entry, closest match 74.6%").

---

## 5. Surface C - the portfolio card

Card body: project name, period, one sentence, 3 technology chips, 3 highlights, then:

- a **Case Study** button that opens a dialog, not a link;
- the dialog offers two destinations, in this order:
  1. **Read the project** (primary, badge "Recommended first") - because the product alone
     explains nothing about why it exists or what it cannot do;
  2. **Open the app** (secondary), with a line saying where the demo credentials are;
- closing the dialog returns focus to the button; Escape and a backdrop click close it.

The card must not link to a second copy of the story hosted on the portfolio site itself.

---

## 6. Visual system

- Paper palette: page `#fffdf8`, paper `#fbf6ec`, ink `#2a2620`, pencil `#6b6357`,
  rule `#e6dcc8`, accent blue `#2f5d8c`, clay `#c8553d`, sticky `#fbefa5`.
- Type: one serif for headings, one sans for body, one handwritten face for accents only.
  Every face must ship as a file (`@font-face`), never a system guess.
- Components: paper card, ghost button, primary button, stacked table, demo box, shot grid,
  honest note, chapter list.
- Text on screen in a 1080p film never goes below 28 px; body text on the page never below
  17 px.
- Contrast: WCAG AA for every label, including the small clay kickers (darken them if
  needed).
- Nothing decorative carries meaning; every number carries a unit and a source.

---

## 7. Build constraints

- Static HTML + one CSS file + one progressive-enhancement script. No build step, no
  framework: the page must survive years without dependency upgrades.
- `cleanUrls: true`, `trailingSlash: false`, root-relative asset paths.
- Both languages as separate files (`/` and `/en/`), hand-written, with `hreflang` and a
  canonical URL on each.
- Retired URLs get a `redirects` entry to the new anchor, never a 404.
- Images live under `assets/img/<project>/`, documents under `assets/docs/`, media under
  `assets/media/`; no hotlinking across domains.
- Every Thai file is written through a script that asserts no U+FFFD and no BOM.

---

## 8. The film

- 1920x1080, 30 fps, H.264 + AAC, `+faststart`, 2:30-3:00, under 40 MB.
- No narration unless a voice track exists. The on-screen line is Thai; an English caption
  track (`.vtt`) ships beside the file and is the default track.
- Beat sheet: origin (0:00) -> problem (0:10) -> write and store (0:36) -> search and ask
  (1:05) -> architecture (1:20) -> security numbers (1:46) -> limits (2:12) -> how to try it
  (2:32).
- Motion: one continuous change per scene (a rule that draws across the frame, a slow zoom
  on a still), so nothing holds perfectly still for more than three seconds.
- Build with a deterministic HTML-to-video tool (HyperFrames or equivalent): seek a paused
  timeline, register `window.__timelines[...]`, no timers, no `Math.random()`.
- Thai text must render through a real font file; never rely on a text filter in ffmpeg,
  which does not shape Thai vowels and tone marks correctly.
- Music: the owner's own track, otherwise a licensed bed with the source and licence in
  `CREDITS.md`; if neither exists, ship silent and say so in one line. Never synthesise a
  track nobody can audition.
- Deliver `poster.jpg` from a frame that already carries the message (not frame 0).

---

## 9. Verification gate (run before delivery, and say the numbers)

| Check | Pass condition |
| --- | --- |
| Local references resolve | every `src`/`href` that is not external points to a real file |
| Encoding | 0 U+FFFD, no BOM, in every edited file |
| Language parity | same block counts in both languages (cards, shots, rows, buttons, limits) |
| Links once | the repository URL appears exactly once per site |
| Retired URLs | `308` to the surviving anchor, verified with a header request |
| Type floor | no on-screen film text below 28 px; no page text below 17 px |
| Contrast | 36/36 text checks pass WCAG AA |
| Responsive | 390 px wide: no horizontal scroll, buttons stack, tables scroll inside their box |
| Accessibility | axe reports no serious or critical issues on the public pages |
| Video | `readyState >= 3`, duration matches the chapter list, caption track present |
| Deploy | every public URL answers 200 after the deploy, checked from outside |

Definition of done: a stranger can open one link, understand what the project is, see it
working, read its limits, and find the code, without asking a question.

---

## 10. Do not

- Add a second page for a story that already has one.
- Copy numbers into prose in several places; link to the table instead.
- Put a screenshot gallery or a metrics table on the product landing.
- Ship a limit list that omits the awkward one.
- Generate a portrait or a logo you do not own.
- Leave a placeholder ("TODO", "xx", "lorem") anywhere in a delivered page.
- Claim a measurement you did not run, on a date you did not run it.
