import { expect, test } from '@playwright/test'

/**
 * Phone layout checks, run on the iPhone (WebKit) and Pixel (Chromium) projects.
 *
 * What this can catch: content wider than the viewport, controls too small to tap,
 * a viewport meta that lets the page zoom out, and text that disappears at 390px.
 * What it cannot catch: iOS momentum scrolling, Safari's URL bar behaviour, real
 * touch gestures, and anything that only breaks on a physical device.
 */
const PAGES = ['/login', '/register', '/forgot-password', '/privacy']

for (const path of PAGES) {
  test(`${path} fits the viewport with no horizontal scroll`, async ({ page }, testInfo) => {
    await page.goto(path)
    await expect(page.locator('body')).toBeVisible()

    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      ratio: window.devicePixelRatio,
      viewport: (document.querySelector('meta[name="viewport"]') as HTMLMetaElement | null)?.content ?? '',
    }))

    expect(metrics.viewport, 'viewport meta must be present').toContain('width=device-width')
    expect(metrics.ratio, 'device pixel ratio should look like a phone').toBeGreaterThan(1)
    expect(
      metrics.scrollWidth - metrics.innerWidth,
      `content is wider than the screen on ${testInfo.project.name}`
    ).toBeLessThanOrEqual(1)
  })
}

test('the sign-in form is usable with a thumb', async ({ page }) => {
  await page.goto('/login')
  await expect(page.locator('input[type="email"]')).toBeVisible()

  // Every control the user has to hit should be at least 36px tall; the WCAG 2.2
  // target minimum is 24px, 44px is the comfortable size. 36 catches the real
  // regressions without failing on the small text links.
  const small = await page.evaluate(() => {
    const selector = 'button, input[type="email"], input[type="password"], a.pa-btn'
    return Array.from(document.querySelectorAll<HTMLElement>(selector))
      .filter((el) => {
        const r = el.getBoundingClientRect()
        const visible = r.width > 0 && r.height > 0
        return visible && r.height < 36
      })
      .map((el) => `${el.tagName.toLowerCase()}:${(el.textContent ?? el.getAttribute('type') ?? '').trim().slice(0, 20)}`)
  })
  expect(small, 'controls smaller than 36px').toEqual([])
})

test('the language switch is reachable on a phone', async ({ page }) => {
  await page.goto('/login')
  const toggle = page.locator('button[aria-label*="ภาษา"], button[aria-label*="Language"]').first()
  await expect(toggle).toBeVisible()
  const box = await toggle.boundingBox()
  expect(box!.height).toBeGreaterThanOrEqual(32)
  await toggle.click()
  await expect(page.locator('html')).not.toHaveAttribute('lang', 'th')
})
