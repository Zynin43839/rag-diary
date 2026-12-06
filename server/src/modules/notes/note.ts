import { Elysia, t } from 'elysia';
import { authGuard } from '../../lib/auth.js';
import { enforceRateLimit } from '../../lib/rate-limit.js';
import { MOOD_NAMES } from '../../lib/mood-vocabulary.js';
import { embedForEntry } from '../../lib/index-entry.js';
import { hasAiConsent } from '../consent/consent.js';

/** Columns the client actually needs (no embedding, no user_id). */
const PUBLIC_COLUMNS = 'id, content, tag, created_at, mood, mood_intensity, mood_mix';

/**
 * The eight groups come from design-notes/moods.json through lib/mood-vocabulary.ts,
 * the same file the frontend labels are generated from (S1). Adding a mood is one
 * edit, not three.
 */

/** One entry of a mixed mood: a group, its intensity, and how much it weighs. */
const MOOD_WEIGHT = t.Object({
    mood: MOOD_NAMES,
    intensity: t.Integer({ minimum: 1, maximum: 3 }),
    w: t.Number({ minimum: 0, maximum: 1 }),
});

/**
 * A blend of one to three feelings. `null` is accepted on PATCH so a client can
 * flatten a blended entry back to a single mood; an empty array would be an
 * awkward way to say the same thing.
 */
const MOOD_MIX = t.Optional(
    t.Union([t.Array(MOOD_WEIGHT, { minItems: 1, maxItems: 3 }), t.Null()])
);

/**
 * Embeddings come from an external provider, so they are opt-in.
 *
 * Writing a diary entry must not send its text anywhere by itself. The server
 * reads the consent log (`ai_consent_events`) for the signed-in user and sends
 * nothing when the latest grant is missing or covers an older policy version.
 * Without consent the entry is stored with no vector, and semantic search simply
 * cannot see it until the user opts in and the index is backfilled. The rule
 * lives in lib/index-entry.ts so it can be tested without a database.
 */

export const noteRoutes = new Elysia()
    .use(authGuard)

    .get("/notes", async ({ db, user, query }) => {
        await enforceRateLimit(db, user.id, 60, 60, 'notes.read');
        // A cap keeps one request from returning an unbounded payload. The
        // default is high enough that a normal diary is one page; /export is the
        // path for a complete copy.
        const limit = Math.min(1000, Math.max(1, Number(query.limit ?? 1000)));
        const offset = Math.max(0, Number(query.offset ?? 0));
        const { data, error } = await db
            .from('diary_entries')
            .select(PUBLIC_COLUMNS)
            // RLS already filters, but the explicit filter lets Postgres build a
            // better plan (Supabase RLS performance guide).
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);

        if (error) throw new Error(error.message);
        return data;
    }, {
        query: t.Object({
            limit: t.Optional(t.Numeric({ minimum: 1, maximum: 1000 })),
            offset: t.Optional(t.Numeric({ minimum: 0 }))
        })
    })

    .post("/notes", async ({ db, user, body, set }) => {
        await enforceRateLimit(db, user.id, 60, 60, 'notes.write');
        // The record, not the request, decides: a client can no longer claim
        // consent by sending a flag. `allowAi` is still accepted from older
        // clients and ignored.
        const consented = await hasAiConsent(db, user.id);
        const { embedding, indexed } = await embedForEntry(body.content, consented);
        const { data, error } = await db
            .from('diary_entries')
            .insert([{
                content: body.content,
                tag: body.tag || 'General',
                embedding,
                user_id: user.id,
                // The image endpoint paints from these. Until this existed nothing
                // in the product ever wrote them, so every entry had no mood and
                // /notes/:id/image could only answer "Note has no mood yet".
                mood: body.mood ?? null,
                mood_intensity: body.mood ? body.moodIntensity ?? 2 : null,
                mood_mix: body.moodMix ?? null,
            }])
            .select(PUBLIC_COLUMNS);

        if (error) throw new Error(error.message);
        set.status = 201;
        // `indexed` tells the client whether semantic search can see this entry
        // yet. Without it the composer showed "saved" and the entry silently
        // stayed out of search until the next backfill.
        return { entry: data?.[0] ?? null, indexed };
    }, {
        body: t.Object({
            content: t.String({ minLength: 1, maxLength: 20000 }),
            tag: t.Optional(t.String({ maxLength: 50 })),
            allowAi: t.Optional(t.Boolean()),
            mood: t.Optional(MOOD_NAMES),
            moodIntensity: t.Optional(t.Integer({ minimum: 1, maximum: 3 })),
            moodMix: MOOD_MIX
        })
    })

    .delete("/notes/:id", async ({ db, user, params, set }) => {
        await enforceRateLimit(db, user.id, 30, 60, 'notes.delete');
        const { data, error } = await db
            .from('diary_entries')
            .delete()
            .eq('id', params.id)
            .eq('user_id', user.id)
            .select('id');
        if (error) throw new Error(error.message);
        if (!data || data.length === 0) {
            set.status = 404;
            return { error: 'Note not found', code: 'not_found' };
        }
        return { success: true };
    }, {
        params: t.Object({
            id: t.String({ minLength: 1 })
        })
    })

    .patch("/notes/:id", async ({ db, user, params, body, set }) => {
        await enforceRateLimit(db, user.id, 60, 60, 'notes.write');

        // Read the row first. Two decisions depend on what is already stored:
        // whether the tag survives an edit that omits it, and whether the vector
        // has to be rebuilt. Reading is one indexed row by primary key.
        const { data: existing, error: readError } = await db
            .from('diary_entries')
            .select('id, content')
            .eq('id', params.id)
            .eq('user_id', user.id)
            .maybeSingle();
        if (readError) throw new Error(readError.message);
        if (!existing) {
            set.status = 404;
            return { error: 'Note not found', code: 'not_found' };
        }

        const patch: Record<string, unknown> = {};
        if (body.content !== undefined) patch.content = body.content;

        // Keep the stored tag when the caller sends nothing or a blank string.
        // The editor sends `tag: editTag` and editTag is '' when the user did not
        // touch it, so `body.tag || 'General'` used to relabel every such edit.
        if (typeof body.tag === 'string' && body.tag.trim()) {
            patch.tag = body.tag.trim();
        }

        // Editing the mood is allowed independently of the text, so an entry
        // painted before the image endpoint had an input path can be fixed by
        // re-saving it.
        if (body.mood !== undefined) {
            patch.mood = body.mood ?? null;
            patch.mood_intensity = body.mood ? body.moodIntensity ?? 2 : null;
        }
        if (body.moodMix !== undefined) {
            patch.mood_mix = body.moodMix ?? null;
        }

        // An empty patch would be a no-op that still costs a round trip and a
        // write; say so instead of pretending the row changed.
        if (Object.keys(patch).length === 0) {
            set.status = 400;
            return { error: "Nothing to update", code: "empty_update" };
        }

        // Only touch the vector when the text actually changed. Re-embedding
        // identical text would spend a provider call for nothing, and clearing it
        // on a tag-only edit would silently drop the row out of search.
        let indexed: boolean | undefined;
        if (body.content !== undefined && body.content !== existing.content) {
            const consented = await hasAiConsent(db, user.id);
            if (consented) {
                // Consent is on record, so the text may go to the provider. A failure
                // leaves null rather than a vector for text that no longer exists.
                const outcome = await embedForEntry(body.content, true);
                patch.embedding = outcome.embedding;
                indexed = outcome.indexed;
            } else {
                // No consent: the old vector describes text the entry no longer
                // contains, so semantic search would keep returning it for the old
                // wording. Clearing it is the honest state; /ai/index backfills it
                // once the user opts in.
                patch.embedding = null;
                indexed = false;
            }
        }
        const { data, error } = await db
            .from('diary_entries')
            .update(patch)
            .eq('id', params.id)
            .eq('user_id', user.id)
            .select('id');
        if (error) throw new Error(error.message);
        if (!data || data.length === 0) {
            set.status = 404;
            return { error: 'Note not found', code: 'not_found' };
        }
        return { success: true, ...(indexed === undefined ? {} : { indexed }) };
    }, {
        params: t.Object({
            id: t.String({ minLength: 1 })
        }),
        body: t.Object({
            // Optional so a mood or tag can be changed without resending the text;
            // the editor used to fail with 400 when it sent only a mood (T6).
            content: t.Optional(t.String({ minLength: 1, maxLength: 20000 })),
            tag: t.Optional(t.String({ maxLength: 50 })),
            allowAi: t.Optional(t.Boolean()),
            mood: t.Optional(MOOD_NAMES),
            moodIntensity: t.Optional(t.Integer({ minimum: 1, maximum: 3 })),
            moodMix: MOOD_MIX
        })
    });
