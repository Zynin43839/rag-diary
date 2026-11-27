/**
 * Integration test for the surface a request reaches before authentication.
 *
 * Why this exists: every route was exercised by hand, and the unit tests cover
 * pure functions, so a change to the middleware order (request id, origin check,
 * cache header, auth) could break the API without failing anything.
 *
 * It imports the real app instead of spawning a server: `VERCEL` is set so the
 * module does not listen, and the Supabase variables point at a stub host. None
 * of these requests reach the database - they are all rejected by middleware or
 * validation first - so the test is fast and works with no credentials.
 */
import { describe, expect, test } from 'bun:test';

process.env.VERCEL = '1';
// A refused port, not a hostname: the rate limiter calls the database before the
// handler runs, and a DNS lookup for a stub hostname can take seconds. Pointing
// at a closed local port fails in microseconds and never leaves the machine.
process.env.SUPABASE_URL = 'http://127.0.0.1:9';
process.env.SUPABASE_ANON_KEY = 'stub-anon-key';
process.env.GEMINI_API_KEY = 'stub-gemini-key';
process.env.FRONTEND_ORIGIN = 'https://app.example';

const { default: app } = await import('../src/index');

const call = (path: string, init: RequestInit = {}) =>
    app.handle(new Request('http://localhost' + path, init));

const json = (body: unknown) => ({
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
});

describe('the unauthenticated surface', () => {
    test('GET / answers, so the process is up', async () => {
        const res = await call('/');
        expect(res.status).toBe(200);
    });

    test('GET /health reports ok and the env is complete', async () => {
        const res = await call('/health');
        expect(res.status).toBe(200);
        const body = (await res.json()) as { ok: boolean; missing: string[] };
        expect(body.ok).toBe(true);
        expect(body.missing).toEqual([]);
    });

    test('every response carries a request id', async () => {
        for (const path of ['/', '/health', '/notes', '/does-not-exist']) {
            const res = await call(path);
            expect(res.headers.get('x-request-id'), path).toBeTruthy();
        }
    });

    test('personal-data routes refuse an anonymous caller', async () => {
        const cases: Array<[string, RequestInit]> = [
            ['/notes', {}],
            ['/notes', json({ content: 'hello' })],
            ['/notes/11111111-1111-1111-1111-111111111111', { method: 'DELETE' }],
            ['/export', {}],
            ['/data', { method: 'DELETE' }],
            ['/auth/me', {}],
            ['/chat', json({ query: 'hello' })],
            ['/ai/summarize', json({ notes: [] })],
        ];
        for (const [path, init] of cases) {
            const res = await call(path, init);
            expect(res.status, `${init.method ?? 'GET'} ${path}`).toBe(401);
        }
    });

    test('a JSON response that could hold diary rows is not cacheable', async () => {
        const res = await call('/notes');
        expect(res.status).toBe(401);
        expect(res.headers.get('cache-control')).toBe('no-store');
    });

    test('a foreign Origin is refused before the handler runs', async () => {
        // /auth/login has no session requirement, so the only thing that can stop
        // it here is the Origin check. On an authenticated route the session
        // middleware answers 401 first, which is also a refusal but proves less.
        const res = await call('/auth/login', {
            ...json({ email: 'someone@example.com', password: 'x' }),
            headers: { 'content-type': 'application/json', origin: 'https://evil.example' },
        });
        expect(res.status).toBe(403);
        expect(await res.json()).toEqual({ error: 'Origin not allowed', code: 'origin_not_allowed' });
    });

    test('an allowed Origin still has to authenticate', async () => {
        const res = await call('/notes', {
            ...json({ content: 'hello' }),
            headers: { 'content-type': 'application/json', origin: 'https://app.example' },
        });
        expect(res.status).toBe(401);
    });

    test('an authenticated route refuses a foreign Origin too', async () => {
        const res = await call('/notes', {
            ...json({ content: 'hello' }),
            headers: { 'content-type': 'application/json', origin: 'https://evil.example' },
        });
        // The session middleware answers before the Origin hook, so the caller
        // sees 401; what matters is that it is refused and no row is written.
        expect([401, 403]).toContain(res.status);
    });

    test('an unknown route is a 404, not a 500', async () => {
        const res = await call('/this-route-does-not-exist');
        expect(res.status).toBe(404);
    });

    test('a malformed body is rejected by validation, not by a crash', async () => {
        const res = await call('/auth/login', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ email: 'not-an-email' }),
        });
        expect(res.status).toBeGreaterThanOrEqual(400);
        expect(res.status).toBeLessThan(500);
    });
});
