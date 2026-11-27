/**
 * Pages that never render personal data: the marketing page, the privacy notice and the
 * four authentication screens, which only contain a form.
 *
 * The auth provider asks the API who the visitor is, and a visitor without a session
 * gets a 401 for the question, a second 401 for the refresh attempt, and two red lines
 * in the browser console. On these routes that answer is never used, so the probe is
 * skipped. Every other route keeps asking, because there the answer decides whether the
 * page may show anything at all.
 */
const PUBLIC_PATHS = new Set([
  '/',
  '/privacy',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
])

export function skipsSessionProbe(pathname: string | null): boolean {
  return pathname !== null && PUBLIC_PATHS.has(pathname)
}
