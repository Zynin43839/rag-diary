import { expect, test } from '@playwright/test'

/**
 * The three things device emulation usually misses, checked where it can be:
 *
 *   1. a slow mobile network, because every other test runs on a fast local connection;
 *   2. the iOS zoom that a form field triggers when its text is smaller than 16 px;
 *   3. the home indicator and the on-screen keyboard, which change the usable viewport.
 *
 * Chromium-only items use the DevTools protocol (throttling, safe-area insets) and are
 * skipped elsewhere; the font-size and keyboard checks run on every engine.
 */

const AUTH_PAGES = ['/login', '/register', '/forgot-password', '/reset-password']

// The bottom bar only exists inside the signed-in layout, so the safe-area check needs an
// account. CI passes QA_EMAIL/QA_PASSWORD; without them the check reports itself as skipped
// rather than pretending to pass.
const EMAIL = process.env.QA_EMAIL
const PASSWORD = process.env.QA_PASSWORD

test.describe('slow network', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'CDP throttling is Chromium-only')

  test('the landing finishes loading on a slow 4G connection', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'CDP only')

    const client = await page.context().newCDPSession(page)
    // Slow 4G as Chrome DevTools defines it: 400 kbps down, 400 ms latency.
    await client.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 400,
      downloadThroughput: (400 * 1024) / 8,
      uploadThroughput: (400 * 1024) / 8,
    })
    await client.send('Network.enable')

    const started = Date.now()
    await page.goto('/', { waitUntil: 'load', timeout: 60_000 })
    const wallClock = Date.now() - started

    const timings = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
      const lcp = performance.getEntriesByType('largest-contentful-paint').at(-1) as
        | PerformanceEntry
        | undefined
      return {
        domContentLoaded: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
        load: nav ? Math.round(nav.loadEventEnd) : null,
        lcp: lcp ? Math.round(lcp.startTime) : null,
      }
    })

    console.log(
      `[slow-4g] wall ${wallClock} ms · DCL ${timings.domContentLoaded} ms · ` +
        `load ${timings.load} ms · LCP ${timings.lcp ?? 'n/a'} ms`,
    )

    await expect(page.locator('h1')).toBeVisible()
    // A budget, not a target: the point is to notice a regression, not to promise a number.
    expect(timings.load ?? wallClock).toBeLessThan(15_000)
  })
})

test.describe('iOS text zoom', () => {
  for (const path of AUTH_PAGES) {
    test(`${path} never asks iOS to zoom into a field`, async ({ page }) => {
      await page.goto(path)
      await page.waitForTimeout(400)

      // The reset screen renders no form at all without a recovery token, and measuring
      // nothing would be a false pass.
      if ((await page.locator('input, textarea').count()) === 0) {
        test.skip(true, 'this screen shows its expired-link state here, so there is no field')
      }

      const tooSmall = await page.evaluate(() => {
        const fields = [...document.querySelectorAll<HTMLElement>('input, textarea, select')]
        return fields
          .filter((field) => field.offsetParent !== null)
          .map((field) => ({
            id: field.id || field.getAttribute('name') || field.tagName.toLowerCase(),
            size: Number.parseFloat(getComputedStyle(field).fontSize),
          }))
          .filter((field) => field.size < 16)
      })

      expect(tooSmall, `fields under 16px make Safari zoom: ${JSON.stringify(tooSmall)}`).toEqual([])
    })
  }
})

test.describe('the usable viewport', () => {
  test('the page declares viewport-fit=cover so safe-area insets exist', async ({ page }) => {
    await page.goto('/login')
    const content = await page.locator('meta[name="viewport"]').getAttribute('content')
    expect(content).toContain('viewport-fit=cover')
  })

  test('the bottom bar keeps clear of the home indicator', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'safe-area override is a CDP feature')
    test.skip(!EMAIL || !PASSWORD, 'needs QA_EMAIL/QA_PASSWORD: the bar only exists when signed in')

    const login = await page.request.post('/api/auth/login', { data: { email: EMAIL, password: PASSWORD } })
    test.skip(!login.ok(), 'the QA account could not sign in')

    const client = await page.context().newCDPSession(page)
    await client.send('Emulation.setSafeAreaInsetsOverride', {
      insets: { top: 0, left: 0, bottom: 34, right: 0 },
    })

    await page.goto('/write')
    await page.waitForTimeout(600)

    const bar = page.locator('nav').last()
    await expect(bar).toBeVisible()

    // The bar is pinned to the bottom, so its own box always ends at the viewport edge;
    // what the inset changes is the space *inside* it, which is what has to grow.
    const padding = await bar.evaluate((element) => Number.parseFloat(getComputedStyle(element).paddingBottom))

    expect(padding, 'env(safe-area-inset-bottom) did not reach the bar').toBeGreaterThanOrEqual(30)
  })

  test('a keyboard-sized viewport keeps the form usable', async ({ page }) => {
    // An iPhone with the keyboard open leaves roughly 420 px of height.
    await page.setViewportSize({ width: 390, height: 420 })
    await page.goto('/login')

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)

    const submit = page.getByRole('button', { name: /เข้าสู่ระบบ|Log in/i }).first()
    await expect(submit).toBeVisible()
    await submit.scrollIntoViewIfNeeded()
    await expect(submit).toBeInViewport()
  })
})
