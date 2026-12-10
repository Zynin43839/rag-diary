# Compatibility matrix — RAG-Diary

Last full run: **26 November 2026**, 108 of 108 passed in 4.5 minutes against a local
production build (`next build` + `next start` on :3000, API on :3001).

The suite has grown since that run. `npx playwright test --list` on **10 December 2026**
counts **138 tests in 5 files** across the seven projects below, and that size has not
been run end to end in one pass yet. Any number quoting browser tests should say 138.

The question this file answers: does every route still load, render and behave on each
browser engine and each screen size a visitor might use? It is the closest thing to
"tested on every system" that engine emulation without a cloud device can produce,
and this file says exactly how far that claim goes.

---

## 1. What runs, on what

| Project | Engine | Viewport | Descriptor | Tests |
|---|---|---|---|---|
| `desktop-chromium` | Chromium (installed Chrome locally, bundled in CI) | 1280×720 | Desktop Chrome | 16 (3 smoke + 5 a11y + 8 device simulation) |
| `matrix-chromium` | Chromium | 1280×720 | Desktop Chrome | 14 compat |
| `matrix-firefox` | **Gecko** (Firefox 159) | 1280×720 | Desktop Firefox | 14 compat |
| `matrix-webkit` | **WebKit** | 1280×720 | Desktop Safari | 14 compat |
| `tablet-ipad` | WebKit | 820×1180 | iPad (gen 7) | 14 compat |
| `phone-iphone` | WebKit | 390×844 | iPhone 13 | 33 (14 compat + 6 mobile + 5 a11y + 8 device simulation) |
| `phone-android` | Chromium | 412×915 | Pixel 7 | 33 |

Total **138 tests**: 16 + 14 + 14 + 14 + 14 + 33 + 33, from five spec files
(`smoke`, `compat`, `mobile`, `a11y`, `device-simulation`). Counted with
`npx playwright test --list` on 10 December 2026.

Three engines, because a defect that only appears in one of them is exactly what a
single-browser suite cannot see: a CSS property Gecko ignores, a font fallback that
widens a heading in WebKit, an API that only exists in Chromium.

## 2. What each route check asserts

Thirteen routes per project: the six public ones (`/login`, `/register`,
`/forgot-password`, `/reset-password`, `/privacy`, `/robots.txt`) and the seven
behind a session (`/`, `/diary`, `/search`, `/favorite`, `/historyBoard`, `/setting`,
`/user`).

For every route:

| Check | Why it is there |
|---|---|
| HTTP status < 400 | the route exists and the build deployed it |
| body renders more than 20 characters | a blank page is not a pass |
| no `pageerror` | an uncaught exception on any engine is a defect |
| `scrollWidth - innerWidth` ≤ 1px | horizontal overflow is the most common responsive bug |
| a guest lands on `/login` | protected pages must redirect, not crash or leak |

`/robots.txt` is checked separately: status 200 and `Disallow: /`.

The mobile spec adds: viewport meta contains `width=device-width`, device pixel
ratio > 1, and every control on the sign-in form is at least 36px tall (WCAG 2.2
sets 24px as the minimum; 44px is the comfortable size).

The a11y spec runs axe with `wcag2a` + `wcag2aa` and fails on `serious` or
`critical` violations only.

## 3. How to run it

```powershell
cd frontend
$env:E2E_BASE_URL="http://localhost:3000"
bun run test:e2e                              # all 138
bunx playwright test --project=matrix-firefox # one engine
```

The app must be running, and so must the API: the guest-redirect assertion only
holds when `/auth/me` answers 401. With no backend it answers 5xx and the app
deliberately shows "session could not be checked" instead, which is correct
behaviour but would make the assertion meaningless. The CI job starts the API with
stub credentials for exactly this reason.

## 4. What this does NOT prove

Engine emulation is not a device. The gaps, stated so no claim outruns them:

| Gap | Why emulation cannot close it | How it is closed, and what it costs |
| --- | --- | --- |
| Real CPU/GPU speed | Emulation runs on the laptop's processor, so it cannot say how a render behaves on a phone | **Observed 10 December 2026 on an iQOO Z10 over Wi-Fi**: the first call of each AI action took 3 to 7 s, chat was the slowest, and a repeat was fast. That points at cold start rather than render cost. One device and no per-action figures, so this is an observation, not a benchmark |
| Soft keyboard behaviour | The real keyboard resizes the viewport and can scroll the page under the caret | Partly covered on 30 Nov: the login form is checked in a 390×420 viewport. Closed by one pass on a phone, free |
| iOS Safari quirks (`dvh`, backdrop-filter) | Desktop WebKit does not simulate the collapsing address bar | An iPhone for ten minutes, or BrowserStack's free iOS devices when no iPhone is at hand |
| VoiceOver / TalkBack | axe reads the accessibility tree; it cannot hear what a screen reader says | NVDA on Windows is free and closes the desktop pass today. VoiceOver needs an Apple device and TalkBack needs Android; BrowserStack's free plan provides both |
| Network conditions | Every other test runs on a fast local connection | Covered since 30 Nov: a Slow 4G run (400 kbps, 400 ms) with a 15 s budget |
| Touch gestures (pinch, long-press, momentum) | Emulated touch is coarse | A phone you already own, free |
| Device-specific keys (Android back, PWA install, notches) | Not exposed to the emulator | A phone you already own, free |

### Added 30 November 2026: `device-simulation.spec.ts`

Three checks that emulation normally misses, on both phone projects:

1. **Slow 4G** — CDP throttling at 400 kbps / 400 ms, with a 15 s budget on `load`.
   Measured on production after the 30 Nov image work: **wall 10.0-10.4 s, DCL 4.8-5.2 s**
   (Pixel 7 profile), from 12.4 s before. The remaining weight is fonts (209 KB) and JS
   (181 KB); the painting went from 117 KB to 29 KB.
2. **iOS text zoom** — every visible field on the auth screens must compute to at least
   16 px, below which Safari zooms the page on focus. All pass at 17 px; the reset screen
   renders no form without a token and reports itself skipped rather than passing.
3. **The usable viewport** — `viewport-fit=cover` must be declared, the bottom bar's
   padding must grow with a 34 px home-indicator inset (applied through
   `Emulation.setSafeAreaInsetsOverride`), and the login form must stay usable at
   390×420, the height an iPhone keeps with the keyboard open.

The safe-area check **found a real bug**: `viewport-fit=cover` was never declared, so
`env(safe-area-inset-bottom)` resolved to 0 and the mobile bar sat under the home indicator.
Fixed in `app/layout.tsx` on 30 Nov.
### Still not closed, and what closes it

| Still not closed | Why, and what closes it |
|---|---|
| An automated run on a real handset | Playwright cannot drive real iOS Safari from Windows. The manual pass in `.qa/DEVICE-TEST-PLAN.md` on a phone, or BrowserStack's open source plan, closes it; both are free |
| The iOS Simulator | macOS only, so it is unavailable on this machine. It is not needed once a phone or BrowserStack covers Safari |
| An Android emulator | No Android SDK here and hardware virtualisation is off in BIOS. Not required if a real Android phone is used instead |
| Performance on low-end hardware | The matrix measures layout, not frame rate or memory. The iQOO Z10 gave a first-call figure of 3 to 7 s over Wi-Fi with fast warm repeats. A genuinely low-end device, a 4G run and a per-action breakdown are still missing |

So the honest claim today has two parts. **Every route was exercised on three browser
engines at three screen sizes, with zero horizontal overflow and zero uncaught errors**,
and **one Android handset, an iQOO Z10, passed eight hand checks on 10 December 2026**:
layout, keyboard, the back action in two navigation modes, the largest system font, dark
mode (the page is light only by design), the cutout, touch gestures, and the install
entry, which is absent because the app is not a PWA.

It is still not "tested on a real iPhone and a real Android phone". Momentum scrolling,
the background-tab result, the four NVDA checks and Path C remain open in
`.qa/DEVICE-TEST-PLAN.md`. When those are recorded, this paragraph names the devices and
the date instead of counting checks.

## 5. Flakes found and closed

| Date | Symptom | Cause | Fix |
|---|---|---|---|
| 2026-11-26 | `matrix-firefox` /user failed once in a full run, passed alone | the guest redirect costs two round trips (`/auth/me` 401, then `/auth/refresh` 401) and measured ~3s; a 10s budget was too tight under load from 108 serial tests | the poll now waits up to 15s, and the comment records the measurement |
| 2026-11-26 | one WebKit axe scan failed at the 30s default | WebKit runs the same scan about three times slower than Chromium (16.7s vs 4.5s) | the iPhone project has a 60s timeout |
