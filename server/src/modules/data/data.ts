import { Elysia } from 'elysia';
import { authGuard } from '../../lib/auth.js';
import { enforceRateLimit } from '../../lib/rate-limit.js';

/** Columns the client needs; never expose embedding or user_id. */
const EXPORT_COLUMNS = 'id, content, tag, created_at, mood, mood_intensity, mood_mix';
export { EXPORT_COLUMNS };

export const dataRoutes = new Elysia()
    .use(authGuard)

    .get('/export', async ({ db, user }) => {
        // Bulk export of personal writing: rate-limited like the other data routes.
        await enforceRateLimit(db, user.id, 10, 60, 'data.export');
        const { data, error } = await db
            .from('diary_entries')
            .select(EXPORT_COLUMNS)
            // RLS already scopes this; the explicit filter is for the query plan.
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

        if (error) throw new Error(error.message);
        return {
            exported_at: new Date().toISOString(),
            count: data?.length ?? 0,
            entries: data ?? [],
        };
    })

    .delete('/data', async ({ db, user }) => {
        await enforceRateLimit(db, user.id, 5, 60, 'data.delete');
        const { data, error } = await db
            .from('diary_entries')
            .delete()
            .eq('user_id', user.id)
            .select('id');

        if (error) throw new Error(error.message);
        return { success: true, deleted: data?.length ?? 0 };
    });
