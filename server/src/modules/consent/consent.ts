import { Elysia } from 'elysia';
import type { SupabaseClient } from '@supabase/supabase-js';
import { authGuard } from '../../lib/auth.js';
import { consentFromRows, type ConsentRow, type ConsentState } from '../../lib/consent-state.js';

export { consentFromRows };
export type { ConsentState };

/**
 * Version of the consent text the user is shown. Bump it whenever the wording
 * changes in a way the user should see again; the recorded rows keep the version
 * that was on screen at the time.
 */
export const AI_POLICY_VERSION = '2026-12-04';

/**
 * The current state is the newest row: an empty log means the user has never
 * decided, which counts as no consent. The rule lives in lib/consent-state.ts so
 * it can be tested without a database.
 */
export async function readAiConsent(
    db: SupabaseClient,
    userId: string
): Promise<ConsentState> {
    const { data, error } = await db
        .from('ai_consent_events')
        .select('action, policy_version, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1);
    if (error) throw new Error(error.message);
    return consentFromRows(data as ConsentRow[] | null);
}

/** True when the latest decision is a grant for the current policy text. */
export async function hasAiConsent(db: SupabaseClient, userId: string): Promise<boolean> {
    const state = await readAiConsent(db, userId);
    // A grant for an older wording does not cover the wording shown today: when
    // the policy version moves, the user is asked again.
    return state.granted && state.policyVersion === AI_POLICY_VERSION;
}

/**
 * Guard for routes that send diary text to the provider. Returns the 403 body
 * when consent is missing, or null when the request may continue.
 */
export async function denyWithoutConsent(
    db: SupabaseClient,
    userId: string,
    set: { status?: number | string }
): Promise<{ error: string; code: 'consent_required' } | null> {
    if (await hasAiConsent(db, userId)) return null;
    set.status = 403;
    return {
        error: 'Consent is required before diary text is sent to the AI provider',
        code: 'consent_required',
    };
}

export const consentRoutes = new Elysia()
    .use(authGuard)

    .get('/consent', async ({ db, user }) => readAiConsent(db, user.id))

    .post('/consent', async ({ db, user, set }) => {
        const current = await readAiConsent(db, user.id);
        if (!current.granted || current.policyVersion !== AI_POLICY_VERSION) {
            const { error } = await db.from('ai_consent_events').insert([{
                user_id: user.id,
                action: 'granted',
                policy_version: AI_POLICY_VERSION,
            }]);
            if (error) throw new Error(error.message);
            set.status = 201;
            return readAiConsent(db, user.id);
        }
        return current;
    })

    .delete('/consent', async ({ db, user }) => {
        const current = await readAiConsent(db, user.id);
        if (!current.granted) return current;
        const { error } = await db.from('ai_consent_events').insert([{
            user_id: user.id,
            action: 'withdrawn',
            policy_version: AI_POLICY_VERSION,
        }]);
        if (error) throw new Error(error.message);
        return readAiConsent(db, user.id);
    });
