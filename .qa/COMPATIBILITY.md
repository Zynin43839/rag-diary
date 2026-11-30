# Compatibility matrix — RAG-Diary

Last run: **26 November 2026**, 108/108 passed in 4.5 minutes against a local
production build (`next build` + `next start` on :3000, API on :3001).

The question this answers: does every route still load, render and behave on each
browser engine and each screen size a visitor might use? It is the closest thing to
"tested on every system" that a Windows machine without cloud devices can produce,
and this file says exactly how far that claim goes.

---

## 1. What runs, on what

| Project | Engine | Viewport | Descriptor | Tests |
|---|---|---|---|---|
| `desktop-chromium` | Chromium (installed Chrome locally, bundled in CI) | 1280×720 | Desktop Chrome | 8 smoke + a11y |
| `matrix-chromium` | Chromium | 1280×720 | Desktop Chrome | 13 |
| `matrix-firefox` | **Gecko** (Firefox 159) | 1280×720 | Desktop Firefox | 13 |
| `matrix-webkit` | **WebKit** | 1280×720 | Desktop Safari | 13 |
| `tablet-ipad` | WebKit | 820×1180 | iPad (gen 7) | 13 |
| `phone-iphone` | WebKit | 390×844 | iPhone 13 | 24 (13 compat + 6 mobile + 5 a11y) |
| `phone-android` | Chromium | 412×915 | Pixel 7 | 24 |

Total **108 tests**: 8 + 13 + 13 + 13 + 13 + 24 + 24.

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
bun run test:e2e                              # all 108
bunx playwright test --project=matrix-firefox # one engine
```

The app must be running, and so must the API: the guest-redirect assertion only
holds when `/auth/me` answers 401. With no backend it answers 5xx and the app
deliberately shows "session could not be checked" instead, which is correct
behaviour but would make the assertion meaningless. The CI job starts the API with
stub credentials for exactly this reason.

## 4. What this does NOT prove

Engine emulation is not a device. The gaps, stated so no claim outruns them:

| Gap | Why emulation cannot close it | Cheapest honest fix |
| --- | --- | --- |
| Real CPU/GPU speed | Emulation runs on the laptop's processor; an image that paints in 5.5 s here can take 15-20 s on a mid-range Android | One physical Android, or a cloud run (BrowserStack/LambdaTest, per minute) |
| Soft keyboard behaviour | The real keyboard resizes the viewport and can scroll the page under the caret | Covered as far as possible on 30 Nov: the login form is checked in a 390×420 viewport |
| iOS Safari quirks (`dvh`, backdrop-filter) | Desktop WebKit does not simulate the collapsing address bar | One iPhone, ten minutes |
| VoiceOver / TalkBack | axe reads the accessibility tree; it cannot hear what a screen reader says | One screen-reader session |
| Network conditions | Every other test runs on a fast local connection | Covered since 30 Nov: a Slow 4G run (400 kbps, 400 ms) with a 15 s budget |
| Touch gestures (pinch, long-press, momentum) | Emulated touch is coarse | Physical device |
| Device-specific keys (Android back, PWA install, notches) | Not exposed to the emulator | Physical device |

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



| Not covered | Why, and what would close it |
|---|---|
| A physical handset | Needs hardware or a device farm (BrowserStack / Sauce Labs / LambdaTest), all paid |
| The iOS Simulator | macOS only |
| An Android emulator | No Android SDK on this machine, and hardware virtualisation is disabled in BIOS |
| Safari-specific OS behaviour | Momentum scrolling, the collapsing URL bar, rubber-band overscroll, safe-area insets |
| Real touch gestures | Swipe, long-press, pinch; Playwright's `isMobile` only changes the pointer model |
| Screen readers | VoiceOver / TalkBack need a device |
| Performance on low-end hardware | The matrix measures layout, not frame rate or memory |

So the honest claim is: **every route was exercised on three browser engines at
three screen sizes, with zero horizontal overflow and zero uncaught errors**. It is
not "tested on a real iPhone and a real Android phone".

## 5. Flakes found and closed

| Date | Symptom | Cause | Fix |
|---|---|---|---|
| 2026-11-26 | `matrix-firefox` /user failed once in a full run, passed alone | the guest redirect costs two round trips (`/auth/me` 401, then `/auth/refresh` 401) and measured ~3s; a 10s budget was too tight under load from 108 serial tests | the poll now waits up to 15s, and the comment records the measurement |
| 2026-11-26 | one WebKit axe scan failed at the 30s default | WebKit runs the same scan about three times slower than Chromium (16.7s vs 4.5s) | the iPhone project has a 60s timeout |
