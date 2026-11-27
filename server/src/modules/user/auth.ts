import { Elysia, t } from 'elysia';
import { supabase, freshAuthClient } from '../../lib/db.js';
import { requireUser } from '../../lib/auth.js';
import { enforceIpRateLimit } from '../../lib/rate-limit.js';
import {
    clearSessionCookies,
    readSessionCookies,
    setSessionCookies,
} from '../../lib/cookies.js';

/**
 * Tokens stay on the server: they are written to httpOnly cookies and never
 * returned in the response body, so the browser's JavaScript cannot read them.
 */
function sessionTokens(session: {
    access_token: string;
    refresh_token: string;
} | null) {
    if (!session) return null;
    return {
        access_token: session.access_token,
        refresh_token: session.refresh_token,
    };
}

export const authRoutes = new Elysia({ prefix: '/auth' })
    .post(
        '/register',
        async ({ body, set, cookie, headers }) => {
            // No user id exists yet, so the limit is keyed on the caller's address.
            await enforceIpRateLimit(supabase, headers as Record<string, string | undefined>, 5, 60, 'auth.register');
            const { data, error } = await supabase.auth.signUp({
                email: body.email,
                password: body.password,
            });

            if (error) {
                set.status = 400;
                // Generic on purpose: "User already registered" tells an
                // attacker which addresses have accounts.
                return { error: 'Registration failed. Try signing in instead.', code: 'registration_failed' };
            }

            const tokens = sessionTokens(data.session);
            if (tokens) setSessionCookies(cookie, tokens);

            // When "Confirm email" is enabled, session is null until the link is clicked.
            return {
                user: data.user
                    ? { id: data.user.id, email: data.user.email }
                    : null,
                needsEmailConfirmation: !tokens,
            };
        },
        {
            body: t.Object({
                email: t.String({ format: 'email' }),
                password: t.String({ minLength: 6 }),
            }),
        }
    )

    /**
     * Password recovery, step 1.
     *
     * Always answers the same way. A different answer for a known address would
     * be an account-enumeration oracle, so even a provider failure returns ok.
     */
    .post(
        '/forgot',
        async ({ body, headers }) => {
            await enforceIpRateLimit(
                supabase,
                headers as Record<string, string | undefined>,
                3,
                60,
                'auth.forgot'
            );
            const origin = process.env.FRONTEND_ORIGIN ?? 'http://localhost:3000';
            try {
                const { error } = await supabase.auth.resetPasswordForEmail(body.email, {
                    redirectTo: `${origin}/reset-password`,
                });
                if (error) {
                    console.warn('[auth] reset email skipped:', error.message?.slice(0, 120));
                }
            } catch (err) {
                // Provider unreachable. The answer stays the same on purpose: the
                // caller learns nothing about the address either way.
                console.warn('[auth] reset email failed:', (err as Error).message?.slice(0, 120));
            }
            return { ok: true };
        },
        { body: t.Object({ email: t.String({ format: 'email' }) }) }
    )

    /**
     * Password recovery, step 2.
     *
     * The recovery link carries a short-lived session in the URL fragment; the
     * client posts those tokens here, we set the new password, and the browser is
     * signed in with the refreshed session.
     */
    .post(
        '/reset',
        async ({ body, set, cookie, headers }) => {
            await enforceIpRateLimit(
                supabase,
                headers as Record<string, string | undefined>,
                5,
                60,
                'auth.reset'
            );
            const client = freshAuthClient();
            type SessionPair = { access_token: string; refresh_token: string };
            let session: SessionPair | null = null;
            let setError: Error | null = null;
            try {
                const result = await client.auth.setSession({
                    access_token: body.access_token,
                    refresh_token: body.refresh_token,
                });
                setError = result.error;
                if (result.data.session) {
                    session = {
                        access_token: result.data.session.access_token,
                        refresh_token: result.data.session.refresh_token,
                    };
                }
            } catch {
                set.status = 503;
                return { error: 'Password reset is unavailable right now', code: 'auth_unavailable' };
            }
            if (setError || !session) {
                set.status = 400;
                return { error: 'Invalid or expired reset link', code: 'invalid_reset_link' };
            }
            let updateError: Error | null = null;
            try {
                const { error } = await client.auth.updateUser({ password: body.password });
                updateError = error;
            } catch {
                set.status = 503;
                return { error: 'Password reset is unavailable right now', code: 'auth_unavailable' };
            }
            if (updateError) {
                set.status = 400;
                return { error: 'Could not set the new password', code: 'password_not_set' };
            }
            const { data: after } = await client.auth.getSession();
            const finalSession: SessionPair = after.session
                ? {
                      access_token: after.session.access_token,
                      refresh_token: after.session.refresh_token,
                  }
                : session;
            setSessionCookies(cookie, {
                access_token: session.access_token,
                refresh_token: session.refresh_token,
            });
            return { success: true };
        },
        {
            body: t.Object({
                access_token: t.String({ minLength: 20, maxLength: 4096 }),
                refresh_token: t.String({ minLength: 10, maxLength: 4096 }),
                password: t.String({ minLength: 6, maxLength: 200 }),
            }),
        }
    )

    .post(
        '/login',
        async ({ body, set, cookie, headers }) => {
            await enforceIpRateLimit(supabase, headers as Record<string, string | undefined>, 10, 60, 'auth.login');
            const { data, error } = await supabase.auth.signInWithPassword({
                email: body.email,
                password: body.password,
            });

            if (error) {
                set.status = 401;
                // A generic message: the provider's text distinguishes "wrong
                // password" from "no such account" and from "email not
                // confirmed", which is an account-enumeration oracle.
                return { error: 'Invalid email or password', code: 'invalid_credentials' };
            }

            const tokens = sessionTokens(data.session);
            if (tokens) setSessionCookies(cookie, tokens);

            return {
                user: { id: data.user.id, email: data.user.email },
            };
        },
        {
            body: t.Object({
                email: t.String({ format: 'email' }),
                password: t.String({ minLength: 1 }),
            }),
        }
    )

    .get('/me', async ({ headers, cookie }) => {
        await enforceIpRateLimit(
            supabase,
            headers as Record<string, string | undefined>,
            60,
            60,
            'auth.me'
        );
        const { accessToken } = readSessionCookies(cookie);
        const { user } = await requireUser(
            headers as Record<string, string | undefined>,
            accessToken
        );
        return { user: { id: user.id, email: user.email } };
    })

    .post(
        '/refresh',
        async ({ body, set, cookie, headers }) => {
            await enforceIpRateLimit(supabase, headers as Record<string, string | undefined>, 30, 60, 'auth.refresh');
            const { refreshToken } = readSessionCookies(cookie);
            // Body fallback keeps non-browser clients working.
            const token = refreshToken ?? body?.refresh_token ?? null;

            if (!token) {
                set.status = 401;
                return { error: 'Missing refresh token', code: 'refresh_missing' };
            }

            const { data, error } = await supabase.auth.refreshSession({
                refresh_token: token,
            });

            if (error || !data.session) {
                clearSessionCookies(cookie);
                set.status = 401;
                return { error: 'Invalid refresh token', code: 'refresh_invalid' };
            }

            setSessionCookies(cookie, data.session);

            return {
                user: data.user
                    ? { id: data.user.id, email: data.user.email }
                    : null,
            };
        },
        {
            body: t.Optional(
                t.Object({
                    refresh_token: t.Optional(t.String({ minLength: 10 })),
                })
            ),
        }
    )

    .post('/logout', async ({ cookie, headers }) => {
        await enforceIpRateLimit(
            supabase,
            headers as Record<string, string | undefined>,
            30,
            60,
            'auth.logout'
        );
        // Sessions are stateless; dropping the cookies signs this browser out.
        clearSessionCookies(cookie);
        return { success: true };
    });
