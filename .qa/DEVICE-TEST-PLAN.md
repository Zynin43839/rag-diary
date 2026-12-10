# Device and screen-reader test plan

Written 10 December 2026. This file exists because two registers state a real gap and
neither said how to close it for free: `.qa/COMPATIBILITY.md` section 4 ("engine
emulation is not a device") and `.qa/ACCESSIBILITY.md` section 1 ("no VoiceOver or
TalkBack session").

The gap is closable without spending money. It needs hands-on time, one phone, and a
record of what was seen.

---

## 1. What each step closes, and what it does not

| Gap in the registers | Closed by | What it still does not prove |
| --- | --- | --- |
| No physical handset | Path A, a phone already owned | Nothing about a second manufacturer |
| Real CPU and GPU speed | Path A step A6, one timed render | Not a benchmark across devices |
| Soft keyboard hiding the caret | Path A step A2 | Not every IME and language keyboard |
| iOS `dvh`, collapsing URL bar, rubber-band scroll | Path A step A3 | Not iOS versions other than the one tested |
| Android back button, notch, PWA install | Path A step A4 | Not every Android vendor skin |
| Real touch gestures | Path A step A5 | Not every gesture a user might try |
| No screen-reader session | Path B, NVDA on Windows | Not VoiceOver or TalkBack speech |
| VoiceOver and TalkBack specifically | Path C, BrowserStack free plan | Not the screen reader on a physical phone in the hand |
| UAT by outside testers | Nothing here | A device pass by the builder is not acceptance, and must not be reported as one |

Paths A and B together take about 75 to 90 minutes. Path C takes about 30 minutes of
setup once the free plan is approved.

---

## 2. Before starting

| Item | Value |
| --- | --- |
| App | `https://rag-diary-app.vercel.app` |
| Demo account | `demo@rag-diary.app` with `StarSpace-demo-2026` |
| Device | **iQOO Z10**, Android. Copy the exact model string from Settings > About phone |
| OS version | Settings > About phone > Android version. Write the number, not "latest" |
| Browser version | Chrome > `chrome://version` |
| Evidence folder | `output/device-pass/YYYY-MM-DD/` |
| Screenshot rule | One per failed check, plus one per route that is the subject of a check |
| Do not | Change production data, delete the demo entries, or run the pass on a real user's account |

Record the device model and OS version before the first check. "An Android phone" is
not evidence; "Pixel 7, Android 15, Chrome 141" is.

---

## 3. Choose a path

**Decided 10 December 2026.** The device on hand is an **iQOO Z10**, which is Android.
Run Path A on it, then Path B. Path C stays optional and is only used later to add a
second manufacturer or an iPhone.

| What is available | Run |
| --- | --- |
| An Android phone | Path A, then Path B |
| An iPhone | Path A, then Path B |
| Both | Path A on each, then Path B |
| No phone | Path B now, then Path C |
| No phone and no BrowserStack approval | Path B only, and keep the current claim in `.qa/COMPATIBILITY.md` unchanged |

---

## 4. Path A, a phone you own (free, about 45 minutes)

Open the app in the phone's own browser, on the phone's own network, not through a
laptop proxy. Sign in with the demo account.

### A1. Layout and horizontal scroll

Visit `/login`, `/diary`, `/search`, `/privacy`, then sign in and visit `/`, `/diary`,
`/search`. On each screen, scroll to the bottom and try to scroll sideways.

Pass: no sideways movement on any screen, and no content cut off at the edge.

### A2. Real keyboard

Open the composer and focus the text field. Type three lines, then four more so the
field grows.

Pass: the field stays above the keyboard, the caret is never hidden, and the save
button can still be reached without dismissing the keyboard.

### A3. iPhone only

| Check | How | Pass |
| --- | --- | --- |
| Collapsing address bar | Scroll down and back up on `/` and `/diary` | Content does not jump or leave a gap; no white band under the header |
| `dvh` behaviour | Open the composer with the keyboard up, then scroll | The composer does not overflow the visible area |
| Rubber-band overscroll | Pull the page past the top on `/diary` | Background shows, no repeated or detached header |
| Safe-area inset | Look at the bottom bar on a phone with a home indicator | The bar sits above the indicator, not under it |
| Momentum scroll | Flick a long diary list | Scroll continues and stops smoothly |

### A4. Android only

| Check | How | Pass |
| --- | --- | --- |
| Hardware back | Open a dialog, then press the system back button or swipe from the edge | The dialog closes; the page does not navigate away underneath it |
| Navigation mode | Note whether the phone uses gesture navigation or three buttons, then repeat the hardware-back check in the other mode | Back behaves correctly in both modes. Vivo and iQOO phones ship with gestures on, so the three-button case is the one nobody tests |
| System font scaling | Set the display font size to the largest setting, then revisit `/diary` and `/search` | Text grows without clipping or overlapping, and no horizontal scroll appears |
| Dark mode | Switch the system to dark mode, then open `/` and `/diary` | Pages stay readable, or the pass records that the app is light only and says so |
| Notch and cutout | Look at the header on a phone with a cutout | Nothing is clipped by the cutout |
| High refresh display | Flick a long diary list | Scroll is smooth and stops where it should, with no jank against the 120 Hz panel |
| PWA install prompt | Open the browser menu | Install appears, or its absence is recorded as a known limit |
| Background behaviour | Leave the tab for ten minutes with the phone locked, then return | The session is still valid or the app asks to sign in with a clear message, not a blank screen. Vivo's battery manager kills tabs aggressively, so this is a real finding either way |

### A5. Touch gestures

Long-press a text field, pinch to zoom on `/diary`, and swipe horizontally on the
search results.

Pass: long-press selects text rather than opening a menu; pinch zooms the page without
breaking layout; a horizontal swipe does not move the page.

### A6. One timed render

Create one entry with a mood, then time from tapping save to the painting appearing.
Use the phone's stopwatch. Repeat three times and record all three.

Pass: the painting appears every time. Record the range. A number above 15 seconds on a
mid-range phone is a finding, not a failure, and belongs in
`.qa/PERFORMANCE.md` beside the desktop p95 of 5.5 seconds.

---

## 5. Path B, NVDA on Windows (free, about 30 minutes)

NVDA is free from NV Access. It runs on the same Windows machine and is real assistive
technology, so it satisfies "a human with a screen reader" for the desktop pass.

| Check | How | Pass |
| --- | --- | --- |
| Field names | Tab through `/login` and `/register` with NVDA on | Every field announces its purpose, not just "edit" |
| Error announcement | Submit an empty form | The error is announced, not only shown |
| Dialog focus | Open the consent dialog and the delete dialog | Focus enters the dialog, `Escape` closes it, focus returns |
| Skip link | Load `/` and press `Tab` once | "Skip to main content" is the first thing announced |
| Live region | Trigger a save | The toast is announced without moving focus |

Record the NVDA version and the Windows version. A check that NVDA cannot perform
because of the browser is recorded as `n/a`, never as a pass.

---

## 6. Path C, BrowserStack open source (free, about 30 minutes of setup)

Verified on `browserstack.com/open-source`, 10 December 2026. The program offers
lifetime access for a public open source project: real desktop and mobile devices,
Live, Automate and Percy, five users and five parallel sessions.

| Step | Action |
| --- | --- |
| 1 | Apply with the repository URL, the MIT licence and a one-line description |
| 2 | Wait for approval, which is manual |
| 3 | Open a Live session on a real iPhone running Safari and on a real Android running Chrome |
| 4 | Run the Path A checks in that session, at the same screen sizes |
| 5 | Record the device name and OS that the session reports, not a guessed model |

Two things to check before relying on this route. Whether the free plan includes the
Accessibility product and its screen readers is `UNVERIFIED`, so treat Path B as the
screen-reader evidence and this as the device evidence. Whether the plan covers a
repository this small is at BrowserStack's discretion; a declined application is a
valid outcome and leaves Path A as the only device route.

### Optional: automate the phone itself

Playwright 1.65 can drive Chrome on a real Android handset over `adb`, which would give
an automated run on real hardware instead of a manual pass. Three things stand in the
way today. `adb` is not installed on this machine (checked 10 December 2026), platform
tools are a separate download, and the existing specs are written against emulated
project profiles rather than a device attached by USB, so the first run would be a small
purpose-built harness and not the 138-test suite. The manual pass is what closes the gap
in the registers. This route only upgrades the evidence afterwards.

---

## 7. Record

Copy this table into `.qa/DEVICE-TEST-PLAN.md` under "Results" and fill one row per
check. A blank result is `not run`, never `pass`.

| # | Path | Device and OS | Browser | Check | Result | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | A | iQOO Z10, Android ___ | Chrome ___ | A1 layout and horizontal scroll | pass | 10 Dec, no horizontal movement on the pages listed |
| 2 | A | iQOO Z10, Android ___ | Chrome ___ | A2 real keyboard and caret | pass | 10 Dec, caret and save button stay visible |
| 3 | A | iQOO Z10, Android ___ | Chrome ___ | A3 iOS behaviour | n/a, Android device | n/a |
| 4 | A | iQOO Z10, Android ___ | Chrome ___ | A4a hardware back, gesture and three-button | pass | 10 Dec, both navigation modes |
| 5 | A | iQOO Z10, Android ___ | Chrome ___ | A4b system font size at largest | pass | 10 Dec, no clipping |
| 6 | A | iQOO Z10, Android ___ | Chrome ___ | A4c dark mode | pass | 10 Dec, light only, page stays cream |
| 7 | A | iQOO Z10, Android ___ | Chrome ___ | A4d cutout and header | pass | 10 Dec, nothing clipped |
| 8 | A | iQOO Z10, Android ___ | Chrome ___ | A4e high refresh scrolling | awaiting | instructions sent 10 Dec |
| 9 | A | iQOO Z10, Android ___ | Chrome ___ | A4f PWA install prompt | pass | 10 Dec, no install entry. No web manifest and no service worker ship, so the app is not a PWA |
| 10 | A | iQOO Z10, Android ___ | Chrome ___ | A4g background tab after 10 minutes | running | started 10 Dec |
| 11 | A | iQOO Z10, Android ___ | Chrome ___ | A5 touch gestures | pass | 10 Dec |
| 12 | A | iQOO Z10, Android ___ | Chrome ___ | A6 render time, three runs | partial | 3 to 7 s first call, warm repeats fast |
| 13 | B | Windows, NVDA ___ | Chrome | B1 field names | not run |  |
| 14 | B | Windows, NVDA ___ | Chrome | B2 error announcement | not run |  |
| 15 | B | Windows, NVDA ___ | Chrome | B3 dialog focus | not run |  |
| 16 | B | Windows, NVDA ___ | Chrome | B4 skip link and live region | not run |  |
| 17 | C | only if approved |  | device pass | not run |  |

### Results

**Partial, 10 December 2026.** The owner signed in on an **iQOO Z10** over Wi-Fi and ran
the pass by hand. Eight checks passed on the device itself: layout with no horizontal
movement, the keyboard leaving the caret and the save button visible, the back action in
both navigation modes, the largest system font without clipping, dark mode (the page
deliberately has no dark theme and stays cream), the cutout, real touch gestures, and the
install entry (absent, because the app ships no manifest or service worker and is not a
PWA).

The three AI-dependent actions completed in **3 to 7 seconds on the first call**, with
**chat the slowest** and **warm repeats fast**. That places the cost in startup rather
than in the search or render path, which matches the free AI tier limitation already
recorded in `README.md`. Search was not the slowest action, so NFR-01 (search within
3.5 s at p95) is not contradicted here, though it is still unmeasured on a phone.

Still open: momentum scrolling (instructions given on 10 December), the background-tab
result, the four NVDA checks, and Path C.

| State | Rows |
| --- | --- |
| pass | 1, 2, 4, 5, 6, 7, 9, 11 |
| n/a on this device | 3 |
| partial | 12 |
| awaiting a retry | 8 |
| running | 10 |
| not run | 13, 14, 15, 16, 17 |

## 8. After the pass

1. Replace the paragraph in `.qa/COMPATIBILITY.md` section 4 that begins "So the honest
   claim today is" with the devices, models and date that were actually used.
2. Update the table at the end of `.qa/ACCESSIBILITY.md` section 1 and remove the row
   for whichever check was closed.
3. Update row 3 of `.qa/STATUS.md`.
4. Run `python scripts/qa_facts.py` and the QA checklist, then record the verdict.
5. Leave `.qa/DEVICE-TEST-PLAN.md` in place. The next pass is a rerun, not a rewrite.

### What may then be written on a CV

Only what the record supports. With Path A and B done, the honest sentence is
"tested on <model> on <OS> plus NVDA on Windows", not "tested on seven devices". An
unlisted device was not tested, however similar it looks.

---

## 9. What this plan does not close

| Open item | Why it stays open |
| --- | --- |
| External UAT by three testers | The builder is not an outside tester. `docs/05-quality/UAT.md` keeps its eight scenarios unrun until three other people run them |
| Core Web Vitals field data | Needs real visitors. Speed Insights also needs a paid tier enabled by hand |
| Vendor APM | No latency or error dashboard beyond Vercel logs and the uptime probe |
| A second device manufacturer | One phone proves one phone |
