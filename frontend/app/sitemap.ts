import type { MetadataRoute } from 'next'

/**
 * Only the two pages the crawler is allowed to read (see robots.ts). Everything behind a
 * session is left out, so the sitemap never advertises a URL a visitor cannot see.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://rag-diary-app.vercel.app'

  return [
    {
      url: `${base}/`,
      lastModified: new Date('2026-11-28'),
      changeFrequency: 'monthly',
      priority: 1,
      alternates: { languages: { th: `${base}/`, en: `${base}/` } },
    },
    {
      url: `${base}/privacy`,
      lastModified: new Date('2026-11-28'),
      changeFrequency: 'yearly',
      priority: 0.2,
    },
  ]
}
