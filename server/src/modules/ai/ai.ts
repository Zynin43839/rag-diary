import { Elysia, t } from 'elysia';
import OpenAI from 'openai';
import { streamText } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';
import { findSimilarEntries, formatContext, generateEmbedding } from './rag.js';
import { authGuard } from '../../lib/auth.js';
import { imageFailure } from '../../lib/ai-errors.js';
import { enforceRateLimit } from '../../lib/rate-limit.js';
import { denyWithoutConsent } from '../consent/consent.js';
import { AI_IMAGES_ENABLED, DEMO_SAMPLE_ONLY } from '../../lib/demo-mode.js';
import {
    CHAT_MODEL,
    GEMINI_API_BASE,
    GEMINI_OPENAI_BASE,
    IMAGE_MODEL,
    requireGeminiKey,
} from '../../lib/ai-config.js';

const QUERY = t.String({ minLength: 1, maxLength: 500 });

/** Gemini speaks the OpenAI chat format on this base URL. */
function geminiClient() {
    return new OpenAI({ apiKey: requireGeminiKey(), baseURL: GEMINI_OPENAI_BASE });
}

/**
 * A provider failure is "the assistant cannot answer right now"; anything else is our
 * bug and must keep its 500. See `lib/ai-errors.ts` for how the message is classified.
 */
import { isProviderFailure } from "../../lib/ai-errors.js";

export const aiRoutes = new Elysia()
    .use(authGuard)

    /**
     * Backfill embeddings after the user opts in.
     *
     * Entries written without consent carry no vector (see note.ts), so semantic
     * search cannot see them. This route fills them in, a small batch at a time,
     * and only ever touches the caller's own rows.
     */
    .post("/ai/index", async ({ db, user, set }) => {
        await enforceRateLimit(db, user.id, 6, 60, 'ai.index');
        const denied = await denyWithoutConsent(db, user.id, set);
        if (denied) return denied;
        const BATCH = 10;
        let batch = db
            .from('diary_entries')
            .select('id, content')
            .eq('user_id', user.id)
            .is('embedding', null);
        // Demo: only the seed may be sent to the provider.
        if (DEMO_SAMPLE_ONLY) batch = batch.eq('is_sample', true);
        const { data, error } = await batch.limit(BATCH);
        if (error) throw new Error(error.message);

        let indexed = 0;
        for (const row of data ?? []) {
            try {
                const vec = await generateEmbedding(row.content);
                const { error: upErr } = await db
                    .from('diary_entries')
                    .update({ embedding: vec })
                    .eq('id', row.id)
                    .eq('user_id', user.id);
                if (!upErr) indexed++;
            } catch (err) {
                console.warn('[ai.index] skipped one row:', (err as Error).message?.slice(0, 120));
            }
        }
        // `remaining` must mean "rows of this user that still have no vector", not
        // "rows left over from this batch". The old value was fetched - indexed,
        // which is 0 whenever all ten succeeded, so the client stopped after one
        // round and a 25-row backlog would never clear.
        //
        // The count query is the cheapest way to report the true figure: the
        // alternative (return hasMore and let the client probe until an empty
        // batch) costs exactly one more request per backfill, from the client
        // side, and this endpoint is capped at 6 calls a minute. One HEAD count
        // inside a response the caller already made is the better trade.
        const { count, error: countError } = await db
            .from('diary_entries')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .is('embedding', null);
        if (countError) {
            console.warn('[ai.index] could not count the backlog:', countError.message?.slice(0, 120));
        }
        return { indexed, remaining: count ?? 0 };
    })

    .post("/search/semantic", async ({ db, user, body, set }) => {
        await enforceRateLimit(db, user.id, 60, 60, 'search');
        const denied = await denyWithoutConsent(db, user.id, set);
        if (denied) return denied;
        try {
            const results = await findSimilarEntries(
                db,
                body.query,
                body.threshold ?? 0.6,
                body.limit ?? 10
            );
            return results;
        } catch (error: any) {
            throw new Error(`Semantic search failed: ${error.message}`);
        }
    }, {
        body: t.Object({
            query: QUERY,
            threshold: t.Optional(t.Number({ minimum: 0, maximum: 1 })),
            limit: t.Optional(t.Number({ minimum: 1, maximum: 50 }))
        })
    })

    .post("/chat", async ({ db, user, body, set }) => {
        await enforceRateLimit(db, user.id, 20, 60, 'chat');
        const denied = await denyWithoutConsent(db, user.id, set);
        if (denied) return denied;
        try {
            const relevantEntries = await findSimilarEntries(db, body.query, 0.6, 5);
            const context = formatContext(relevantEntries);

            const provider = createOpenAI({
                apiKey: requireGeminiKey(),
                baseURL: GEMINI_OPENAI_BASE,
            });

            const result = streamText({
                // `.chat()` forces the Chat Completions API. The provider's
                // default call now targets the Responses API, which Gemini's
                // OpenAI-compatible layer answers with 404.
                model: provider.chat(CHAT_MODEL),
                messages: [
                    {
                        role: 'system',
                        content: 'You are a helpful assistant that helps users reflect on their diary entries. Use the provided context to answer questions and provide insights. Be empathetic and supportive. Reply in the language the user wrote in, as plain text: no markdown, no asterisks for emphasis, no headings.'
                    },
                    {
                        role: 'user',
                        content: `Context from diary entries:\n${context}\n\nQuestion: ${body.query}`
                    }
                ],
                temperature: 0.7,
                // One attempt with a hard ceiling. The SDK's default retries turned a
                // dead provider into a five-minute request (measured 297 s), which is
                // one step from Vercel's 300 s limit and a 504 instead of this answer.
                maxRetries: 0,
                abortSignal: AbortSignal.timeout(90_000),
            });

            // Buffered on purpose. Streaming commits `200` before the first token, so
            // a provider failure used to reach the browser as an empty reply with no
            // status to act on (D10). Waiting for the text costs a little perceived
            // latency on a one-paragraph answer and buys an honest status code.
            const text = await result.text;

            if (!text.trim()) {
                set.status = 502;
                return { error: "The assistant returned nothing", code: "ai_empty" };
            }

            return new Response(text, {
                headers: {
                    "content-type": "text/plain; charset=utf-8",
                    "cache-control": "no-store",
                },
            });
        } catch (error) {
            const message = String((error as Error)?.message ?? error);
            console.error("[chat] failed:", message.slice(0, 160));

            // The retrieval step embeds the query, so a dead provider fails before the
            // generation call. Both are "the assistant cannot answer now", not a bug in
            // this route; anything else is ours and must stay a 500 in the log.
            if (isProviderFailure(error)) {
                set.status = 503;
                return { error: "The assistant is unavailable right now", code: "ai_unavailable" };
            }
            throw error;
        }
    }, {
        body: t.Object({
            query: QUERY
        })
    })

    .post("/ai/summarize", async ({ db, user, body, set }) => {
        await enforceRateLimit(db, user.id, 20, 60, 'summarize');
        const denied = await denyWithoutConsent(db, user.id, set);
        if (denied) return denied;
        if (body.noteIds.length === 0) {
            set.status = 400;
            return { error: 'noteIds must not be empty', code: 'invalid_value' };
        }

        // Read the rows here. The caller sends ids, never text, so a request cannot
        // spend this project's provider quota on somebody else's words (S7). RLS and
        // the explicit user filter both apply, and the demo sends the seed only.
        let summaryQuery = db
            .from('diary_entries')
            .select('id, content, created_at')
            .in('id', body.noteIds)
            .eq('user_id', user.id);
        if (DEMO_SAMPLE_ONLY) summaryQuery = summaryQuery.eq('is_sample', true);
        const { data: rows, error } = await summaryQuery;
        if (error) throw new Error(error.message);
        if (!rows || rows.length === 0) {
            set.status = 404;
            return { error: 'No entries matched those ids', code: 'not_found' };
        }

        // The ids are capped by the schema; this caps the total, which is what
        // actually costs provider tokens and memory.
        const totalChars = rows.reduce((sum, n) => sum + (n.content?.length ?? 0), 0);
        if (totalChars > 120_000) {
            set.status = 413;
            return { error: 'Too much text in one summary request', code: 'payload_too_large' };
        }

        const allText = rows
            .map((n) => `-${n.created_at ?? ''}: ${n.content}`)
            .join("\n");

        let resultText = "";
        try {
            const completion = await geminiClient().chat.completions.create({
                messages: [
                    { role: "system", content: "คุณเป็นเพื่อนที่อบอุ่น ช่วยอ่านไดอารี่แล้วสรุปความเป็นไปในชีวิตให้หน่อย เป็นภาษาไทยที่อ่านง่าย และตอนท้ายให้ช่วยคิด 'Prompt ภาษาอังกฤษ' สำหรับเอาไปวาดรูป ที่สื่อถึงอารมณ์โดยรวมของไดอารี่ชุดนี้ โดยขึ้นต้นบรรทัด Prompt ว่า 'IMAGE_PROMPT: ...'" },
                    { role: "user", content: `This is my Diary:\n${allText}` }
                ],
                model: CHAT_MODEL,
            }, {
                // One attempt with a hard ceiling. Without it a dead provider left the
                // browser on "กำลังรวบรวมเรื่องราว…" until the function timed out, and the
                // writer never learned that nothing was coming.
                timeout: 45_000,
                maxRetries: 0,
            });
            const choice = completion.choices[0];
            resultText = choice?.message?.content ?? "";
        } catch (error) {
            // A dead provider is "try again later"; our own bug must stay a 500.
            console.warn('[ai] summary failed:', (error as Error).message?.slice(0, 160));
            if (isProviderFailure(error)) {
                set.status = 503;
                return { error: 'The AI provider did not answer. Try again shortly.', code: 'ai_unavailable' };
            }
            set.status = 500;
            return { error: 'Internal server error', code: 'internal' };
        }
        return { result: resultText };
    }, {
        body: t.Object({
            noteIds: t.Array(t.String({ minLength: 1, maxLength: 64 }), { minItems: 1, maxItems: 200 })
        })
    })

    .post("/ai/imagine", async ({ db, user, body, set }) => {
        await enforceRateLimit(db, user.id, 5, 60, 'imagine');
        const denied = await denyWithoutConsent(db, user.id, set);
        if (denied) return denied;
        // The free tier allows no image generations at all (limit 0), and prompt
        // images need the paid plan. The demo uses the abstract painting instead.
        if (!AI_IMAGES_ENABLED) {
            set.status = 503;
            return {
                error: 'Image generation is off in the demo. The mood painting is used instead.',
                code: 'image_unavailable',
            };
        }
        const res = await fetch(
            `${GEMINI_API_BASE}/models/${IMAGE_MODEL}:generateContent`,
            {
                method: 'POST',
                headers: {
                    'x-goog-api-key': requireGeminiKey(),
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: body.prompt }] }],
                    generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
                }),
                signal: AbortSignal.timeout(120000),
            }
        );

        if (!res.ok) {
            const detail = (await res.text()).slice(0, 200);
            const failure = imageFailure(res.status, detail);
            set.status = failure.status;
            return failure.body;
        }

        const data = (await res.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ inlineData?: { mimeType?: string; data?: string } }> } }>;
        };
        const parts = data.candidates?.[0]?.content?.parts ?? [];
        const image = parts.find((p) => p.inlineData?.data)?.inlineData;
        if (!image?.data) {
            set.status = 502;
            return { error: 'Image provider returned no image', code: 'image_empty' };
        }

        return { imageUrl: `data:${image.mimeType ?? 'image/png'};base64,${image.data}` };
    }, {
        body: t.Object({
            prompt: t.String({ minLength: 1, maxLength: 1000 })
        })
    });
