import { Elysia, t } from 'elysia';
import { cors } from '@elysiajs/cors';
import { noteRoutes } from './modules/notes/note.js';
import { aiRoutes } from './modules/ai/ai.js';
import { authRoutes } from './modules/user/auth.js';
import { dataRoutes } from './modules/data/data.js';
import { imageRoutes } from './modules/image/image.js';
import { demoRoutes } from './modules/demo/demo.js';
import { consentRoutes } from './modules/consent/consent.js';
import { moodRangeRoutes } from './modules/moods/mood-range.js';
import { errorHandler } from './lib/error.js';
import { isOriginAllowed, SAFE_METHODS } from './lib/origin.js';
import { missingEnv, reportEnv } from './lib/env-check.js';
import { attachRequestId } from './lib/request-id.js';
import { supabase } from './lib/db.js';

/**
 * Allowed browser origins. Set FRONTEND_ORIGIN to a comma-separated list in
 * production (for example https://rag-diary-app.vercel.app), otherwise the
 * local dev front end is allowed.
 */
const allowedOrigins = (process.env.FRONTEND_ORIGIN ?? 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

// Say what is missing once, at boot, instead of on the first user request.
reportEnv();

const app = new Elysia()
    // Earliest hook: give every request an id before anything can log about it.
    .onRequest(({ request, set }) => {
        attachRequestId(request, set as { headers: Record<string, string> });
    })
    .use(cors({
        // A function, not the array: the plugin answered `Access-Control-Allow-Origin:
        // null` for origins outside the list, and browsers treat that as a match for a
        // sandboxed iframe. Returning false leaves the header off entirely.
        origin: (request) => {
            const origin = request.headers.get('origin');
            return !!origin && allowedOrigins.includes(origin);
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
        allowedHeaders: ['Content-Type', 'Authorization']
    }))
    .use(errorHandler)
    /**
     * Every JSON response carries personal data (diary rows, export, search
     * results), so it must not be stored by the browser or a shared proxy.
     * The image route answers with its own Response and sets a private cache
     * header itself, so it is unaffected.
     */
    .onAfterHandle({ as: 'global' }, ({ set }) => {
        if (!set.headers['cache-control']) {
            set.headers['cache-control'] = 'no-store';
        }
    })
    .onBeforeHandle({ as: 'global' }, ({ request, headers, set }) => {
        if (SAFE_METHODS.has(request.method)) return;

        if (!isOriginAllowed(headers['origin'], headers['host'], allowedOrigins)) {
            set.status = 403;
            return { error: 'Origin not allowed', code: 'origin_not_allowed' };
        }
    })
    .use(authRoutes)
    .use(noteRoutes)
    .use(dataRoutes)
    .use(aiRoutes)
    .use(imageRoutes)
    .use(consentRoutes)
    .use(moodRangeRoutes)
    .use(demoRoutes)
    .get("/", () => "Elysia Server is Running!")
    /**
     * Liveness and configuration, with no secrets.
     *
     * `?deep=1` adds a database round-trip so a monitor can tell "the process is
     * up" from "the process can reach its data". The probe is a HEAD count on a
     * table every signed-in user may read; RLS returns zero rows, which is all
     * this needs — it is measuring reachability, not data.
     */
    .get(
        "/health",
        async ({ query }) => {
            const missing = missingEnv();
            const base = {
                ok: missing.length === 0,
                uptimeSeconds: Math.round(process.uptime()),
                missing,
            };
            if (query.deep !== "1") return base;

            const started = Date.now();
            let database: { ok: boolean; ms: number; reason?: string } = { ok: false, ms: 0 };
            try {
                const { error } = await supabase
                    .from("diary_entries")
                    .select("id", { head: true, count: "exact" })
                    .limit(1);
                if (!error) {
                    database = { ok: true, ms: Date.now() - started };
                } else {
                    // A short code, never the provider's message: enough to triage.
                    const m = (error.message ?? "").toLowerCase();
                    const reason =
                        m.includes("unable to connect") || m.includes("fetch failed")
                            ? "unreachable"
                            : m.includes("does not exist")
                              ? "missing_table"
                              : m.includes("jwt") || m.includes("apikey") || m.includes("permission")
                                ? "unauthorized"
                                : "query_failed";
                    database = { ok: false, ms: Date.now() - started, reason };
                }
            } catch {
                database = { ok: false, ms: Date.now() - started, reason: "unreachable" };
            }
            return { ...base, ok: base.ok && database.ok, database };
        },
        { query: t.Object({ deep: t.Optional(t.String({ maxLength: 1 })) }) }
    );

/**
 * Vercel Functions manage the server lifecycle: the app is exported and never
 * listens on a port there. Local development still uses Bun's server.
 */
if (!process.env.VERCEL) {
    app.listen(3001);
    console.log(`Ã°Å¸Â¦Å  Elysia is running at ${app.server?.hostname}:${app.server?.port}`);
    console.log(`CORS origins: ${allowedOrigins.join(', ')}`);
}

export default app;
export type App = typeof app;
