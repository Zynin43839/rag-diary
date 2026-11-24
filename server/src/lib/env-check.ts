/**
 * Environment check, run once at boot.
 *
 * A missing variable used to surface as a 500 on the first user request, which is
 * the worst place to discover it. This reports the *names* that are missing and
 * never the values, so the log is safe to keep.
 */

export const REQUIRED_ENV = [
  "SUPABASE_URL",
  "SUPABASE_ANON_KEY",
  "GEMINI_API_KEY",
] as const;

export type RequiredEnv = (typeof REQUIRED_ENV)[number];

/**
 * FRONTEND_ORIGIN is required only where it matters: on the host, CORS must name
 * the real origin, while locally the code falls back to localhost:3000.
 */
export function missingEnv(env: NodeJS.ProcessEnv = process.env): string[] {
  const required: string[] = [...REQUIRED_ENV];
  if (env.VERCEL) required.push("FRONTEND_ORIGIN");
  return required.filter((name) => !env[name]);
}

/** Log once. Does not exit: a temporarily missing key should not take the host down. */
export function reportEnv(): string[] {
  const missing = missingEnv();
  if (missing.length) {
    console.warn(`[boot] missing environment: ${missing.join(", ")}`);
  }
  return missing;
}
