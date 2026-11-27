import type { MetadataRoute } from 'next'

/**
 * The landing page is meant to be found and shared; the diary is not. A crawler may
 * read the pitch, the screenshots and the privacy page, and is refused everything that
 * needs a session. The meta tag in layout.tsx stays index:false, and app/page.tsx
 * overrides it for the landing alone.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/privacy'],
        disallow: [
          '/write',
          '/diary',
          '/search',
          '/favorite',
          '/historyBoard',
          '/setting',
          '/user',
          '/login',
          '/register',
          '/forgot-password',
          '/reset-password',
        ],
      },
    ],
  }
}
