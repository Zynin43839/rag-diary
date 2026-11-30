// Portfolio audit: every public page of the four sites, checked for the things a visitor
// or a reviewer would hit first.
import { chromium } from 'playwright'

const PAGES = [
  ['blueprint-th', 'https://oranut-blueprint.vercel.app/'],
  ['blueprint-work', 'https://oranut-blueprint.vercel.app/work/rag-diary'],
  ['blueprint-en', 'https://oranut-blueprint.vercel.app/en'],
  ['blueprint-work-en', 'https://oranut-blueprint.vercel.app/en/work/rag-diary'],
  ['signal-th', 'https://oranut-signal.vercel.app/'],
  ['signal-en', 'https://oranut-signal.vercel.app/en'],
  ['app-landing', 'https://rag-diary-app.vercel.app/'],
  ['app-privacy', 'https://rag-diary-app.vercel.app/privacy'],
  ['app-login', 'https://rag-diary-app.vercel.app/login'],
  ['app-register', 'https://rag-diary-app.vercel.app/register'],
]

const browser = await chromium.launch()
const results = []

for (const [name, url] of PAGES) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const page = await context.newPage()
  const consoleErrors = []
  const failed = []

  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 120)) })
  page.on('requestfailed', (r) => failed.push(`${r.failure()?.errorText} ${r.url()}`))
  page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`) })

  try {
    await page.goto(url, { waitUntil: 'load', timeout: 45000 })
    await page.waitForTimeout(1800)
    const metrics = await page.evaluate(() => ({
      title: document.title,
      lang: document.documentElement.lang,
      h1: document.querySelectorAll('h1').length,
      h1Text: document.querySelector('h1')?.textContent.trim().slice(0, 60) ?? null,
      desc: document.querySelector('meta[name="description"]')?.content?.slice(0, 60) ?? null,
      canonical: document.querySelector('link[rel="canonical"]')?.href ?? null,
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      imagesBroken: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).length,
    }))
    results.push({ name, url, ...metrics, consoleErrors, failed: failed.slice(0, 4) })
  } catch (error) {
    results.push({ name, url, error: String(error).slice(0, 120), consoleErrors, failed: failed.slice(0, 4) })
  }

  await context.close()
}

await browser.close()

for (const r of results) {
  const bad = []
  if (r.error) bad.push('ERROR ' + r.error)
  if (r.h1 !== 1) bad.push(`h1=${r.h1}`)
  if (!r.canonical) bad.push('no canonical')
  if (!r.desc) bad.push('no description')
  if (r.overflowX > 0) bad.push(`overflowX=${r.overflowX}`)
  if (r.imagesBroken > 0) bad.push(`brokenImages=${r.imagesBroken}`)
  if (r.consoleErrors?.length) bad.push(`console=${r.consoleErrors.length}`)
  if (r.failed?.length) bad.push(`failed=${r.failed.length}`)
  console.log(`${bad.length ? 'WARN' : 'PASS'}  ${r.name.padEnd(18)} ${bad.join(' | ') || 'clean'}`)
  if (r.failed?.length) console.log('        ', r.failed.join(' ; '))
  if (r.consoleErrors?.length) console.log('        console:', r.consoleErrors.join(' ; '))
}
