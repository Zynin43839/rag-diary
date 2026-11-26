import { Elysia, t } from "elysia";
import { join } from "path";
import { fileURLToPath } from "url";
import { authGuard } from "../../lib/auth.js";
import { enforceRateLimit } from "../../lib/rate-limit.js";
import { render } from "../../lib/image/render.js";
import { CONFIG } from "../../lib/image/shapes.js";
import { imageSeed, mixForEntry, mixKey, normaliseWeights } from "../../lib/image/mix.js";
import type { MixEntry } from "../../lib/image/types.js";

/**
 * The paper texture is a runtime asset. It sits next to this module, and the
 * renderer falls back to a flat sheet if the bundler drops it, so a missing file
 * costs texture, not the whole request.
 *
 * `import.meta.dir` is a Bun extension; on Node it is undefined, which turned
 * `join()` into a boot-time crash. `import.meta.url` exists on both, so the
 * directory is derived from it and the Bun shortcut is kept when it is there.
 */
const HERE =
  typeof (import.meta as ImportMeta & { dir?: unknown }).dir === "string"
    ? (import.meta as ImportMeta & { dir: string }).dir
    : fileURLToPath(new URL(".", import.meta.url));
const PAPER = join(HERE, "..", "..", "lib", "image", "paper.jpg");

const WIDTH = 960;

export const imageRoutes = new Elysia()
  .use(authGuard)

  /**
   * Render one entry's painting.
   *
   * The response is image/jpeg, not JSON: the image is the payload. Nothing is
   * stored server-side; the browser keeps the bytes and the database keeps the
   * plan.
   */
  .post(
    "/notes/:id/image",
    async ({ db, user, params, body, set, headers }) => {
      await enforceRateLimit(db, user.id, 5, 60, "image.render");

      const { data, error } = await db
        .from("diary_entries")
        .select("id, mood, mood_intensity, mood_mix")
        .eq("id", params.id)
        .maybeSingle();

      if (error) throw new Error(error.message);
      if (!data) {
        set.status = 404;
        return { error: "Note not found" };
      }

      let mix: MixEntry[];
      try {
        mix = body?.mix ? normaliseWeights(body.mix) : mixForEntry(data);
      } catch {
        set.status = 400;
        return { error: "Note has no mood yet" };
      }

      const reroll = body?.reroll ?? 0;
      const seed = imageSeed(data.id, mix, reroll, CONFIG.seedSpace);
      const etag = `W/"${seed}-${reroll}"`;

      // A conditional request that matches gets no body and no render cost.
      if (headers["if-none-match"] === etag) {
        set.status = 304;
        return new Response(null, { status: 304, headers: { etag } });
      }

      let buf: Buffer | null = null;
      try {
        const result = await render({
          mix,
          seed,
          width: WIDTH,
          height: Math.round(WIDTH * 0.5625),
          paperPath: PAPER,
        });
        buf = result.buf;
      } catch (err) {
        console.error("[image] render failed:", (err as Error).message?.slice(0, 200));
        // The renderer is a native module. If the host cannot load it, that is a
        // missing capability, not a bug in this request.
        if ((err as Error & { code?: string }).code === "image_unavailable") {
          set.status = 503;
          return { error: "The illustration renderer is unavailable", code: "image_unavailable" };
        }
        set.status = 500;
        return { error: "Could not render the painting", code: "image_render_failed" };
      }

      if (!buf) {
        set.status = 500;
        return { error: "Could not render the painting", code: "image_render_failed" };
      }

      return new Response(new Uint8Array(buf), {
        headers: {
          "content-type": "image/jpeg",
          // Private: the painting belongs to one entry. Short max-age because a
          // reroll changes the picture; the ETag makes revalidation cheap.
          "cache-control": "private, max-age=300",
          etag,
          "x-image-seed": String(seed),
          "x-image-mix": mixKey(mix),
        },
      });
    },
    {
      body: t.Optional(
        t.Object({
          reroll: t.Optional(t.Number({ minimum: 0, maximum: 1_000_000 })),
          mix: t.Optional(
            t.Array(
              t.Object({
                mood: t.String({ minLength: 1, maxLength: 32 }),
                intensity: t.Number({ minimum: 1, maximum: 3 }),
                w: t.Number({ minimum: 0.001, maximum: 100 }),
              }),
              { maxItems: 3 },
            ),
          ),
        }),
      ),
    },
  );
