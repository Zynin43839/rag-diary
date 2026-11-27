import type { NextConfig } from "next";

/**
 * The browser only ever talks to this Next.js origin. /api/* is proxied to the
 * Elysia server so the httpOnly session cookie stays first-party and works in
 * browsers that block third-party cookies.
 */
const API_PROXY_TARGET =
  process.env.API_PROXY_TARGET ??
  (process.env.VERCEL
    ? "https://rag-diary-api.vercel.app"
    : "http://localhost:3001");

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      allowedOrigins: ['localhost:3000','localhost:3001']
    }
  },
  /**
   * Security headers. The Content-Security-Policy stays Report-Only on purpose: an
   * enforcing policy needs a per-request nonce, and Next only stamps a nonce onto
   * pages it renders per request. Every page here is still prerendered, so an
   * enforcing policy blocked the inline bootstrap and hydration stopped (measured
   * 27 Nov: 3 violations, the language toggle dead). Making the app dynamic to
   * satisfy the nonce would trade the static landing page for it, which is a
   * decision, not a cleanup.
   */
  async headers() {
    const csp = [
      "default-src 'self'",
      "img-src 'self' data: blob:",
      "style-src 'self' 'unsafe-inline'",
      "script-src 'self' 'unsafe-inline'",
      "connect-src 'self'",
      "font-src 'self' data:",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join('; ')

    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
          { key: 'Content-Security-Policy-Report-Only', value: csp },
        ],
      },
    ]
  },
  images: {
    // No remote host is allowed on purpose. Every next/image source is a local
    // asset (/samples/*, /Rag-Diary-Logo.png); generated pictures arrive as a
    // data URL and render through a plain <img>. The previous entry allowed any
    // Azure blob host, which nothing used - a wildcard that only widened what a
    // compromised upstream could make the optimiser fetch.
    remotePatterns: [],
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${API_PROXY_TARGET}/:path*`,
      },
    ]
  },
};

export default nextConfig;
