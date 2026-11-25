/**
 * Two-user isolation check — the evidence PEER_REVIEW #22 asks for.
 *
 * Run: bun run check:rls     (needs SUPABASE_URL + SUPABASE_ANON_KEY in server/.env)
 *
 * The API is only safe if Row Level Security really separates accounts. Reading
 * the policies is not proof; this script signs up two throwaway users, has one
 * write an entry, and then tries to read, update and delete it as the other.
 * Every attempt must come back empty. It also proves the search RPCs do not
 * leak rows across accounts and that `check_ip_rate_limit` enforces its limit.
 *
 * It refuses to run with a service-role key: that key bypasses RLS, so every
 * check would pass while proving nothing.
 *
 * Leftover state: the two QA accounts stay in Authentication -> Users. Delete
 * them by searching for the prefix `qa-rls-` when you are done.
 */
import dotenv from 'dotenv';
import { lookup } from 'node:dns/promises';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, '..', '..', '.env') });
dotenv.config({ path: join(__dirname, '..', '.env'), override: true });

const url = process.env.SUPABASE_URL?.replace(/\/$/, '');
const key = process.env.SUPABASE_ANON_KEY;

if (!url || !key) {
    console.error('Missing SUPABASE_URL or SUPABASE_ANON_KEY in server/.env');
    process.exit(1);
}

/** A service-role key would bypass RLS and make every check below meaningless. */
function looksLikeServiceRole(value: string): boolean {
    if (value.startsWith('sb_secret')) return true;
    const parts = value.split('.');
    if (parts.length !== 3) return false;
    try {
        const payload = JSON.parse(
            Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')
        ) as { role?: string };
        return payload.role === 'service_role';
    } catch {
        return false;
    }
}

if (looksLikeServiceRole(key)) {
    console.error(
        'Refusing to run: SUPABASE_ANON_KEY looks like a service-role key.\n' +
            'With that key RLS is bypassed, so this check would pass without proving anything.'
    );
    process.exit(1);
}

let problems = 0;
const ok = (label: string, detail = '') =>
    console.log(`  PASS  ${label}${detail ? '  ' + detail : ''}`);
const bad = (label: string, detail = '') => {
    console.log(`  FAIL  ${label}${detail ? '  ' + detail : ''}`);
    problems++;
};
const note = (text: string) => console.log(`        ${text}`);

type Json = Record<string, unknown>;

async function rest(
    path: string,
    opts: { token?: string; method?: string; body?: unknown; prefer?: string } = {}
): Promise<{ status: number; rows: Json[]; json: unknown; text: string }> {
    const headers: Record<string, string> = { apikey: key!, 'Content-Type': 'application/json' };
    if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
    if (opts.prefer) headers.Prefer = opts.prefer;
    let res: Response;
    try {
        res = await fetch(url + path, {
            method: opts.method ?? 'GET',
            headers,
            body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
            signal: AbortSignal.timeout(20000),
        });
    } catch (err) {
        // A dead network must read as "unreachable", not as a stack trace.
        return {
            status: 0,
            rows: [],
            json: undefined,
            text: `unreachable: ${(err as Error).message}`,
        };
    }
    const text = await res.text();
    let parsed: unknown = undefined;
    try {
        parsed = JSON.parse(text);
    } catch {
        parsed = undefined;
    }
    const rows: Json[] = Array.isArray(parsed) ? (parsed as Json[]) : parsed ? [parsed as Json] : [];
    return { status: res.status, rows, json: parsed, text };
}

type SignUpBody = {
    access_token?: string;
    user?: { id?: string };
    msg?: string;
    error_description?: string;
};
type SignUpResult = { status: number; body: SignUpBody; text: string };

async function signUp(email: string, password: string): Promise<SignUpResult> {
    try {
        const res = await fetch(url + '/auth/v1/signup', {
            method: 'POST',
            headers: { apikey: key!, 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
            signal: AbortSignal.timeout(20000),
        });
        const text = await res.text();
        const body = JSON.parse(text || '{}') as SignUpBody;
        return { status: res.status, body, text };
    } catch (err) {
        return {
            status: 0,
            body: { msg: `unreachable: ${(err as Error).message}` },
            text: '',
        };
    }
}

const stamp = Date.now().toString(36);
const password = `Qa-${stamp}-${Math.random().toString(36).slice(2, 10)}`;
const emailA = `qa-rls-${stamp}-a@example.com`;
const emailB = `qa-rls-${stamp}-b@example.com`;
const marker = `rls-probe-${stamp}`;

console.log(`Supabase project: ${url}`);
console.log(`Anon key: ${key.slice(0, 12)}... (${key.length} chars, not a service-role key)\n`);

/**
 * A wrong project ref, a dead network and a filtering resolver produce the same
 * generic connect error, which is how "the project was deleted" got misread as
 * "this machine is offline" - and later, how a router filtering *.supabase.co got
 * misread as a deleted project. Resolve the host first, and when the local
 * resolver says the name does not exist, ask Cloudflare over HTTPS: if DoH knows
 * the name, the resolver is the problem, not the project.
 */
async function dohResolve(host: string): Promise<string[] | null> {
    try {
        const res = await fetch(
            `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=A`,
            {
                headers: { accept: 'application/dns-json' },
                signal: AbortSignal.timeout(8000),
            }
        );
        if (!res.ok) return null;
        const body = (await res.json()) as { Answer?: Array<{ type: number; data: string }> };
        const ips = (body.Answer ?? []).filter((a) => a.type === 1).map((a) => a.data);
        return ips.length ? ips : null;
    } catch {
        return null;
    }
}

const host = new URL(url).host;
console.log('0. DNS');
try {
    await lookup(host);
    console.log(`  PASS  ${host} resolves\n`);
} catch (err) {
    const code = (err as { code?: string }).code;
    if (code === 'ENOTFOUND' || code === 'EAI_NODATA' || code === 'ENODATA') {
        const viaDoh = await dohResolve(host);
        if (viaDoh) {
            console.error(`  FAIL  your resolver says ${host} does not exist (${code}), but it does`);
            console.error(`        Cloudflare resolves it to ${viaDoh.join(', ')}.`);
            console.error('        The project is fine: the DNS resolver this machine uses is');
            console.error('        filtering or failing the name. Change the resolver (1.1.1.1 or');
            console.error('        8.8.8.8) or turn on DNS-over-HTTPS, then re-run.');
            console.error('        Until then the API cannot reach Supabase from here, even though');
            console.error('        the deployed app can.');
        } else {
            console.error(`  FAIL  ${host} does not exist anywhere (${code})`);
            console.error('        Cloudflare does not know the name either, so this is not a local');
            console.error('        resolver problem. The ref is wrong, or the project was deleted,');
            console.error('        restored elsewhere, or moved to another organisation.');
            console.error('        Take the URL from Settings -> API -> Project URL and update server/.env.');
        }
    } else {
        console.error(`  FAIL  DNS lookup failed: ${code ?? String(err)}`);
        console.error('        This one is a network problem, not a wrong ref.');
    }
    process.exit(1);
}

// ---------------------------------------------------------------- accounts
console.log('1. accounts');
const a = await signUp(emailA, password);
const b = await signUp(emailB, password);

if (!a.body.access_token || !a.body.user?.id) {
    bad('sign up user A', `HTTP ${a.status} ${(a.body.msg ?? a.body.error_description ?? a.text).slice(0, 160)}`);
    if (a.status === 0) {
        note('The host resolved but the connection failed: check egress, a proxy, or a paused project.');
    } else {
        note('Turn off Authentication -> Providers -> Email -> Confirm email, then re-run.');
    }
    process.exit(1);
}
if (!b.body.access_token || !b.body.user?.id) {
    bad('sign up user B', `HTTP ${b.status} ${(b.body.msg ?? b.body.error_description ?? b.text).slice(0, 160)}`);
    process.exit(1);
}
const tokenA = a.body.access_token;
const tokenB = b.body.access_token;
const idA = a.body.user.id;
const idB = b.body.user.id;
ok('two throwaway accounts created', `A=${idA.slice(0, 8)}... B=${idB.slice(0, 8)}...`);
note(`emails: ${emailA} / ${emailB} (delete them in Users when finished)`);

// ---------------------------------------------------------------- write as A
console.log('\n2. user A writes one entry');
const insert = await rest('/rest/v1/diary_entries', {
    token: tokenA,
    method: 'POST',
    prefer: 'return=representation',
    body: { user_id: idA, content: marker, tag: 'qa' },
});
if (insert.status >= 400 || insert.rows.length === 0) {
    bad('insert as user A', `HTTP ${insert.status} ${insert.text.slice(0, 160)}`);
    note('If this is 403, the insert policy or the migrations are missing.');
} else {
    ok('insert as user A', `HTTP ${insert.status}`);
}
const entryId = (insert.rows[0]?.id as string | undefined) ?? '';

// --------------------------------------------------------- read as A and B
console.log('\n3. isolation (the actual claim)');
if (entryId) {
    const ownRead = await rest(`/rest/v1/diary_entries?id=eq.${entryId}&select=id,content`, {
        token: tokenA,
    });
    ownRead.rows.length === 1
        ? ok('A can read its own row')
        : bad('A can read its own row', `HTTP ${ownRead.status} rows=${ownRead.rows.length}`);

    const otherRead = await rest('/rest/v1/diary_entries?select=id,content', { token: tokenB });
    otherRead.rows.length === 0
        ? ok('B cannot see any of A rows', 'RLS filtered the table')
        : bad('B cannot see any of A rows', `rows=${otherRead.rows.length}`);

    const otherById = await rest(`/rest/v1/diary_entries?id=eq.${entryId}&select=id`, {
        token: tokenB,
    });
    otherById.rows.length === 0
        ? ok('B cannot fetch A row by id')
        : bad('B cannot fetch A row by id', `rows=${otherById.rows.length}`);

    const anonRead = await rest('/rest/v1/diary_entries?select=id');
    anonRead.rows.length === 0
        ? ok('anonymous caller sees no rows')
        : bad('anonymous caller sees no rows', `rows=${anonRead.rows.length}`);

    const otherUpdate = await rest(`/rest/v1/diary_entries?id=eq.${entryId}`, {
        token: tokenB,
        method: 'PATCH',
        prefer: 'return=representation',
        body: { content: 'tampered-by-b' },
    });
    otherUpdate.rows.length === 0
        ? ok('B cannot update A row')
        : bad('B cannot update A row', `rows=${otherUpdate.rows.length}`);

    const otherDelete = await rest(`/rest/v1/diary_entries?id=eq.${entryId}`, {
        token: tokenB,
        method: 'DELETE',
        prefer: 'return=representation',
    });
    otherDelete.rows.length === 0
        ? ok('B cannot delete A row')
        : bad('B cannot delete A row', `rows=${otherDelete.rows.length}`);

    // A must still see it untouched after B tried everything.
    const survived = await rest(`/rest/v1/diary_entries?id=eq.${entryId}&select=content`, {
        token: tokenA,
    });
    const content = survived.rows[0]?.content;
    content === marker
        ? ok('A row is unchanged after B attempts')
        : bad('A row is unchanged after B attempts', `content=${String(content).slice(0, 40)}`);

    // ------------------------------------------------------ search RPCs
    console.log('\n4. search RPCs do not cross accounts');
    const zero = new Array(1536).fill(0);
    const searchAsB = await rest('/rest/v1/rpc/search_diary_entries', {
        token: tokenB,
        method: 'POST',
        body: {
            query_text: marker,
            query_embedding: zero,
            match_limit: 10,
            keyword_weight: 0.3,
            semantic_weight: 0.7,
        },
    });
    if (searchAsB.status >= 400) {
        bad('search_diary_entries callable', `HTTP ${searchAsB.status} ${searchAsB.text.slice(0, 120)}`);
    } else {
        const leaked = searchAsB.rows.filter((r) => r.content === marker);
        leaked.length === 0
            ? ok('B search returns none of A rows', `rows=${searchAsB.rows.length}`)
            : bad('B search returns none of A rows', `leaked=${leaked.length}`);
    }

    const matchAsB = await rest('/rest/v1/rpc/match_diary_entries', {
        token: tokenB,
        method: 'POST',
        body: { query_embedding: zero, match_threshold: 0.0, match_count: 10 },
    });
    if (matchAsB.status >= 400) {
        bad('match_diary_entries callable', `HTTP ${matchAsB.status} ${matchAsB.text.slice(0, 120)}`);
    } else {
        const leaked = matchAsB.rows.filter((r) => r.content === marker);
        leaked.length === 0
            ? ok('B vector search returns none of A rows', `rows=${matchAsB.rows.length}`)
            : bad('B vector search returns none of A rows', `leaked=${leaked.length}`);
    }

    // ------------------------------------------------------ cleanup rows
    console.log('\n5. cleanup');
    const ownDelete = await rest(`/rest/v1/diary_entries?id=eq.${entryId}`, {
        token: tokenA,
        method: 'DELETE',
        prefer: 'return=representation',
    });
    ownDelete.rows.length === 1
        ? ok('A can delete its own row')
        : bad('A can delete its own row', `HTTP ${ownDelete.status} rows=${ownDelete.rows.length}`);
} else {
    bad('isolation checks skipped', 'no row id, insert failed first');
}

// ------------------------------------------------------ IP rate limit RPC
console.log('\n6. check_ip_rate_limit enforces the limit');
const bucket = `qa-bucket-${stamp}`;
const results: boolean[] = [];
for (let i = 0; i < 4; i++) {
    const res = await rest('/rest/v1/rpc/check_ip_rate_limit', {
        method: 'POST',
        body: { p_bucket: bucket, p_limit: 2, p_window_seconds: 60 },
    });
    if (res.status >= 400) {
        bad('check_ip_rate_limit callable', `HTTP ${res.status} ${res.text.slice(0, 120)}`);
        note('Run server/migrations/2026-11-23_ip_rate_limit.sql first.');
        break;
    }
    results.push(res.json === true || res.text.trim() === 'true');}
if (results.length === 4) {
    const expected = [true, true, false, false];
    JSON.stringify(results) === JSON.stringify(expected)
        ? ok('limit 2 lets 2 through, refuses the rest', `got ${JSON.stringify(results)}`)
        : bad('limit 2 lets 2 through, refuses the rest', `got ${JSON.stringify(results)}`);
}

console.log('');
if (problems === 0) {
    console.log('RESULT: PASS — RLS separates accounts and the rate limiter enforces its window.');
    console.log(`Remove the two QA accounts when convenient: search Users for "qa-rls-${stamp}".`);
    process.exit(0);
}
console.log(`RESULT: FAIL — ${problems} check(s) failed. Do not expose this deployment.`);
console.log(`QA accounts to remove: ${emailA} ${emailB}`);
process.exit(1);
