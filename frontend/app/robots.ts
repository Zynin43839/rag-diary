import type { MetadataRoute } from "next";

/**
 * A private diary has nothing to index. This route is the machine-readable half;
 * `layout.tsx` also sets `robots: { index: false }` for the meta tag.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", disallow: "/" }],
  };
}
