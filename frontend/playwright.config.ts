import { defineConfig, devices } from '@playwright/test'

/**
 * Compatibility matrix plus smoke checks.
 *
 * The matrix runs the same route walk on three engines (Chromium, Firefox, WebKit)
 * at three screen sizes (desktop, tablet, phone), which is the closest thing to
 * "tested on every system" that a Windows machine without cloud devices can do:
 *
 *   desktop-chromium  1280x800  Chromium (installed Chrome locally, bundled in CI)
 *   desktop-firefox   1280x800  Gecko
 *   desktop-webkit    1280x800  WebKit
 *   tablet-webkit      820x1180  iPad descriptor, WebKit
 *   phone-iphone       390x844   iPhone 13 descriptor, WebKit
 *   phone-android      412x915   Pixel 7 descriptor, Chromium
 *
 * It is engine and viewport emulation, not a physical handset and not the iOS
 * Simulator. `.qa/COMPATIBILITY.md` states exactly what that leaves unverified.
 *
 * Run: bun run test:e2e           (all projects)
 *      bunx playwright test --project=desktop-firefox   (one engine)
 * Point everything somewhere else with E2E_BASE_URL.
 */
// Locally we drive the installed Chrome (no download); in CI Playwright's own
// Chromium is used, because the runner has no Chrome channel.
const CHANNEL = process.env.CI ? undefined : 'chrome'

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45_000,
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
      name: 'desktop-chromium',
      use: { ...devices['Desktop Chrome'], channel: CHANNEL },
      testIgnore: /(mobile|compat)\.spec\.ts/,
    },
    {
      name: 'matrix-chromium',
      use: { ...devices['Desktop Chrome'], channel: CHANNEL },
      testMatch: /compat\.spec\.ts/,
    },
    {
      name: 'matrix-firefox',
      use: { ...devices['Desktop Firefox'] },
      testMatch: /compat\.spec\.ts/,
    },
    {
      name: 'matrix-webkit',
      use: { ...devices['Desktop Safari'] },
      testMatch: /compat\.spec\.ts/,
    },
    {
      name: 'tablet-ipad',
      use: { ...devices['iPad (gen 7)'] },
      testMatch: /compat\.spec\.ts/,
    },
    {
      name: 'phone-iphone',
      use: { ...devices['iPhone 13'] },
      timeout: 60_000,
      testMatch: /(compat|mobile|a11y|device-simulation)\.spec\.ts/,
    },
    {
      name: 'phone-android',
      use: { ...devices['Pixel 7'], channel: CHANNEL },
      testMatch: /(compat|mobile|a11y|device-simulation)\.spec\.ts/,
    },
  ],
})
