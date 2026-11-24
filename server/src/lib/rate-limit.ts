import type { SupabaseClient } from '@supabase/supabase-js';

export class RateLimitError extends Error {
    /** How long the client should wait before trying again, in seconds. */
    readonly retryAfter: number;

    constructor(
        retryAfter = 60,
        message = 'ใช้งานถี่เกินกำหนด กรุณารอสักครู่แล้วลองใหม่'
    ) {
        super(message);
        this.name = 'RateLimitError';
        this.retryAfter = retryAfter;
    }
}

/**
 * Fixed-window limiter for callers who are not signed in yet.
 *
 * The user-keyed limiter below cannot help on /auth/login or /auth/register:
 * there is no user id until the password is accepted, which is exactly the
 * moment an attacker wants unlimited attempts. This one counts a hashed network
 * address instead, and the raw address never reaches the database.
 *
 * Fails open when the migration is missing, like the other limiter.
 */
export async function enforceIpRateLimit(
    db: SupabaseClient,
    headers: Record<string, string | undefined>,
    limit: number,
    windowSeconds: number,
    route: string
): Promise<void> {
    const forwarded = headers['x-forwarded-for'] ?? headers['x-real-ip'] ?? 'unknown';
    const ip = forwarded.split(',')[0].trim();
    const bucket = `${route}:${hashIp(ip)}`;

    const { data, error } = await db.rpc('check_ip_rate_limit', {
        p_bucket: bucket,
        p_limit: limit,
        p_window_seconds: windowSeconds,
    });

    if (error) {
        console.warn('[rate-limit] ip limiter skipped:', error.message?.slice(0, 120));
        return;
    }
    if (data === false) throw new RateLimitError(windowSeconds);
}

/**
 * Not a cryptographic hash and does not need to be: it only spreads addresses
 * across buckets, and a collision just means two callers share a limit.
 *
 * Exported so a unit test can prove it is stable and spreads.
 */
export function hashIp(ip: string): string {
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    for (let i = 0; i < ip.length; i++) {
        h1 ^= ip.charCodeAt(i);
        h1 = Math.imul(h1, 0x01000193);
        h2 = Math.imul(h2 ^ ip.charCodeAt(i), 0x85ebca6b);
    }
    const hex = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
    return hex(h1) + hex(h2) + hex(h1 ^ h2) + hex(Math.imul(h1, h2));
}

/**
 * Fixed-window limiter backed by the check_rate_limit RPC.
 *
 * Fails open when the migration is missing, so deploying the API before
 * running the SQL never takes the app down. The warning is logged instead.
 */
export async function enforceRateLimit(
    db: SupabaseClient,
    userId: string,
    limit: number,
    windowSeconds: number,
    route: string
): Promise<void> {
    const { data, error } = await db.rpc('check_rate_limit', {
        p_user_id: userId,
        p_route: route,
        p_limit: limit,
        p_window_seconds: windowSeconds,
    });

    if (!error) {
        if (data === false) throw new RateLimitError(windowSeconds);
        return;
    }

    // The per-route function arrives with a migration. Until it is applied, fall
    // back to the original shared counter so limits stay on rather than silently
    // switching off.
    const legacy = await db.rpc('check_rate_limit', {
        p_user_id: userId,
        p_limit: limit,
        p_window_seconds: windowSeconds,
    });

    if (legacy.error) {
        console.warn('[rate-limit] skipped:', error.message?.slice(0, 120));
        return;
    }

    if (legacy.data === false) throw new RateLimitError(windowSeconds);
}
