import { Elysia, t } from 'elysia';
import { authGuard } from '../../lib/auth';
import { enforceRateLimit } from '../../lib/rate-limit';
import { generateEmbedding } from '../ai/rag';

/** Columns the client actually needs (no embedding, no user_id). */
const PUBLIC_COLUMNS = 'id, content, tag, created_at';

/**
 * Embeddings come from an external provider, so they are opt-in.
 *
 * Writing a diary entry must not send its text anywhere by itself: the consent
 * lives in the browser, and the client passes that decision as `allowAi`.
 * Without the flag the entry is stored with no vector, and semantic search
 * simply cannot see it until the user opts in and the index is backfilled.
 */
async function embedOrNull(content: string, allowAi: boolean): Promise<number[] | null> {
    if (!allowAi) return null;
    try {
        return await generateEmbedding(content);
    } catch (error) {
        console.warn('[notes] embedding skipped:', (error as Error).message?.slice(0, 160));
        return null;
    }
}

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
        const embedding = await embedOrNull(body.content, body.allowAi ?? false);
        const { data, error } = await db
            .from('diary_entries')
            .insert([{
                content: body.content,
                tag: body.tag || 'General',
                embedding,
                user_id: user.id,
            }])
            .select(PUBLIC_COLUMNS);

        if (error) throw new Error(error.message);
        set.status = 201;
        return data;
    }, {
        body: t.Object({
            content: t.String({ minLength: 1, maxLength: 20000 }),
            tag: t.Optional(t.String({ maxLength: 50 })),
            allowAi: t.Optional(t.Boolean())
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
            return { error: 'Note not found' };
        }
        return { success: true };
    }, {
        params: t.Object({
            id: t.String({ minLength: 1 })
        })
    })

    .patch("/notes/:id", async ({ db, user, params, body, set }) => {
        await enforceRateLimit(db, user.id, 60, 60, 'notes.write');
        // Re-embedding is opt-in like the first save. Without the flag the
        // existing vector is left untouched, so a user who never consented does
        // not start leaking text by editing a typo.
        const patch: Record<string, unknown> = {
            content: body.content,
            tag: body.tag || 'General',
        };
        if (body.allowAi) {
            const embedding = await embedOrNull(body.content, true);
            if (embedding) patch.embedding = embedding;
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
            return { error: 'Note not found' };
        }
        return { success: true };
    }, {
        params: t.Object({
            id: t.String({ minLength: 1 })
        }),
        body: t.Object({
            content: t.String({ minLength: 1, maxLength: 20000 }),
            tag: t.Optional(t.String({ maxLength: 50 })),
            allowAi: t.Optional(t.Boolean())
        })
    });
