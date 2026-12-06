import { Elysia } from 'elysia';
import { timingSafeEqual } from 'crypto';
import { userClient, supabase } from '../../lib/db.js';
import { enforceIpRateLimit } from '../../lib/rate-limit.js';
import { generateEmbedding } from '../ai/rag.js';

/**
 * The demo account.
 *
 * A portfolio visitor should be able to open a populated diary without signing up, and
 * the owner should be able to put it back the way it was after someone edits or deletes
 * the entries. Nothing here needs a service-role key: the reset signs in as the demo
 * user and works through the same public API the app uses, so RLS stays in force and a
 * bug here cannot reach any other account.
 *
 * Two rules keep this safe:
 *   - the account holds synthetic text only and its password is public, so it must
 *     never be used for a real diary (stated on the landing page);
 *   - the reset is idempotent: delete every entry of the demo user, then write the seed
 *     set again.
 */

type Seed = {
    content: string;
    tag: string;
    mood: string;
    intensity: 1 | 2 | 3;
    mix?: { mood: string; intensity: number; w: number }[];
};

const SEEDS: Seed[] = [
    {
        content:
            'วันแรกที่เริ่มเขียนไดอารี่เล่มนี้ ตั้งใจว่าจะเล่าเรื่องเล็ก ๆ ที่เกิดขึ้นในแต่ละวัน ให้ครบหนึ่งปี',
        tag: 'General',
        mood: 'anticipation',
        intensity: 2,
    },
    {
        content: 'เช้านี้ฝนตกหนักมาก นั่งมองจากหน้าต่างพร้อมกาแฟอุ่น ๆ รู้สึกสงบดี',
        tag: 'General',
        mood: 'trust',
        intensity: 2,
    },
    {
        content:
            'ประชุมโปรเจกต์ใหม่ ทีมตกลงกันได้เร็วเกินคาด งานเดินหน้าได้ก่อนกำหนดสองวัน',
        tag: 'Work',
        mood: 'joy',
        intensity: 3,
        mix: [
            { mood: 'joy', intensity: 3, w: 0.6 },
            { mood: 'trust', intensity: 2, w: 0.4 },
        ],
    },
    {
        content:
            'ลองทำอาหารเมนูใหม่ ไม่สำเร็จตามที่คิดไว้ แต่ก็ได้เรียนรู้ว่าต้องลดไฟลงครึ่งหนึ่ง',
        tag: 'Idea',
        mood: 'surprise',
        intensity: 1,
    },
    {
        content:
            'รู้สึกกังวลเรื่องกำหนดส่งหนังสือ กลัวว่าจะไม่ทัน แต่ยังมีเวลาเหลืออีกสองสัปดาห์',
        tag: 'Feeling',
        mood: 'fear',
        intensity: 2,
    },
    {
        content:
            'ปิดวันด้วยการเดินเล่นสั้น ๆ แถวบ้าน อากาศเย็นสบาย ทำให้ความคิดที่ฟุ้งซ่านสงบลง',
        tag: 'Feeling',
        mood: 'sadness',
        intensity: 1,
    },
];

function sameSecret(provided: string | null, expected: string): boolean {
    if (!provided) return false;
    const a = Buffer.from(provided);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
}

export const demoRoutes = new Elysia()
    .get('/demo/reset', resetDemo)
    .post('/demo/reset', resetDemo);

/**
 * Two ways in, one body.
 *
 * `POST` with `x-demo-key` is for a person running the reset by hand. `GET` with
 * `Authorization: Bearer <secret>` is for Vercel Cron, which sends the value of
 * `CRON_SECRET` that way — the secret never appears in a URL, so it cannot end up in a
 * log, a proxy trace or a referrer.
 */
async function resetDemo({ request, set }: { request: Request; set: { status?: number | string } }) {
    const email = process.env.DEMO_EMAIL;
    const password = process.env.DEMO_PASSWORD;
    const secret = process.env.DEMO_RESET_SECRET;

    // Without all three variables the route does not exist as far as the internet is
    // concerned; a half-configured reset is worse than none.
    if (!email || !password || !secret) {
        set.status = 503;
        return { error: 'The demo reset is not configured', code: 'demo_disabled' };
    }

    await enforceIpRateLimit(
        supabase,
        {
            'x-forwarded-for': request.headers.get('x-forwarded-for') ?? undefined,
            'x-real-ip': request.headers.get('x-real-ip') ?? undefined,
        },
        5,
        3600,
        'demo.reset'
    );

    const bearer = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? null;
    const allowed =
        sameSecret(request.headers.get('x-demo-key'), secret) || sameSecret(bearer, secret);

    if (!allowed) {
        set.status = 403;
        return { error: 'Not allowed', code: 'forbidden' };
    }

    const signIn = await supabase.auth.signInWithPassword({ email, password });
    if (signIn.error || !signIn.data.session) {
        set.status = 503;
        return { error: 'The demo account could not sign in', code: 'demo_signin_failed' };
    }

    const userId = signIn.data.session.user.id;
    const client = userClient(signIn.data.session.access_token);

    // Supabase refuses an unfiltered delete, and the filter is also the honest one:
    // this route may only touch the demo user's rows even if the token were wrong.
    const removed = await client.from('diary_entries').delete().eq('user_id', userId).select('id');
    if (removed.error) throw new Error(removed.error.message);

    const rows: Record<string, unknown>[] = [];
    for (const seed of SEEDS) {
        // A few entries get a real vector, so semantic search and the assistant have
        // something to find. A provider failure leaves the rest of the demo usable.
        const embedding = rows.length < 3 ? await generateEmbedding(seed.content).catch(() => null) : null;
        rows.push({
            user_id: userId,
            content: seed.content,
            tag: seed.tag,
            mood: seed.mood,
            mood_intensity: seed.intensity,
            mood_mix: seed.mix ?? null,
            embedding,
            // The only rows the AI paths may send to the provider in the demo.
            is_sample: true,
        });
    }

    const inserted = await client.from('diary_entries').insert(rows).select('id');
    if (inserted.error) throw new Error(inserted.error.message);

    return {
        ok: true,
        deleted: removed.data?.length ?? 0,
        inserted: inserted.data?.length ?? 0,
        embedded: rows.filter((r) => r.embedding).length,
    };
}
