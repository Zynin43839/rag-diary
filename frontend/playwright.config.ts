import { defineConfig, devices } from '@playwright/test'

/**
 * Smoke-level end-to-end checks plus a mobile layout pass.
 *
 * These are deliberately few and cheap: they prove the app still loads, that the
 * two things a user touches first (the sign-in form and the language switch) still
 * work, and that the public pages fit a phone screen. They are not a regression
 * suite.
 *
 * Run: bun run test:e2e
 * Point them somewhere else with E2E_BASE_URL.
 *
 * Mobile coverage is real browser emulation, not a user-agent string:
 * `mobile-iphone` runs WebKit (Safari's engine) with the iPhone 13 descriptor and
 * `mobile-android` runs Chromium with the Pixel 7 descriptor, so viewport, device
 * scale factor, touch support and `isMobile` all match the device. It is still not
 * a physical handset or the iOS Simulator, which needs macOS; see
 * .qa/ACCESSIBILITY.md for what that leaves untested.
 */
// Locally we drive the installed Chrome (no download); in CI Playwright's own
// Chromium is used, because the runner has no Chrome channel.
const CHANNEL = process.env.CI ? undefined : 'chrome'

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  expect: { timeout: 7_000 },
  fullyParallel: false,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'https://rag-diary-app.vercel.app',
    locale: 'th-TH',
    timezoneId: 'Asia/Bangkok',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], channel: CHANNEL },
      testIgnore: /mobile\.spec\.ts/,
    },
    {
      // WebKit, because Safari is the browser that ships on iOS. `defaultBrowserType`
      // in the device descriptor selects it.
      name: 'mobile-iphone',
      use: { ...devices['iPhone 13'] },
      // WebKit runs the same axe scan roughly three times slower than Chromium
      // (16.7s against 4.5s for /privacy), which made the default 30s timeout fail
      // once in a full run. Give the engine the room it actually needs.
      timeout: 60_000,
      testMatch: /(mobile|a11y)\.spec\.ts/,
    },
    {
      name: 'mobile-android',
      use: { ...devices['Pixel 7'], channel: CHANNEL },
      testMatch: /(mobile|a11y)\.spec\.ts/,
    },
  ],
})
