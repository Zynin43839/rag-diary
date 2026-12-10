import { Elysia, t } from "elysia";
import type { SupabaseClient } from "@supabase/supabase-js";
import { authGuard } from "../../lib/auth.js";
import { enforceRateLimit } from "../../lib/rate-limit.js";
import { aggregateRange, parseRange } from "../../lib/mood-range.js";
import { imageSeed, mixKey } from "../../lib/image/mix.js";
import { render } from "../../lib/image/render.js";
import { CONFIG } from "../../lib/image/shapes.js";
import { PAPER_JPEG_BASE64 } from "../../lib/image/paper.data.js";
import type { MixEntry } from "../../lib/image/types.js";

/**
 * A period of the diary, read as one mood.
 *
 * Two questions share the same window: what did this fortnight feel like, and
 * can it be painted. The summary is JSON; the painting is the payload, exactly
 * like a single entry's image, so it keeps the same ETag and reroll behaviour.
 */
const PAPER_JPEG = Buffer.from(PAPER_JPEG_BASE64, "base64");
const WIDTH = 960;
const MAX_ROWS = 1000;

const DATE = t.String({ pattern: "^\\d{4}-\\d{2}-\\d{2}$" });
const WINDOW = t.Object({ from: DATE, to: DATE });

const RANGE_ERRORS: Record<string, { status: number; message: string }> = {
  invalid_date: { status: 400, message: "Dates must be written as YYYY-MM-DD" },
  range_reversed: { status: 400, message: "The start date is after the end date" },
  range_too_long: { status: 400, message: "A range may cover at most 31 days" },
};

/**
 * Read the window and turn it into a mixture.
 *
 * Row Level Security already limits the query to the caller's entries, so no
 * `user_id` filter is needed here; adding one would be a second, weaker copy of
 * the same rule.
 */
async function loadRange(
  db: SupabaseClient,
  from: string,
  to: string
) {
  const { start, endExclusive, days } = parseRange(from, to);

  const { data, error } = await db
    .from("diary_entries")
    .select("id, mood, mood_intensity, mood_mix")
    .gte("created_at", new Date(start).toISOString())
    .lt("created_at", new Date(endExclusive).toISOString())
    .order("created_at", { ascending: true })
    .limit(MAX_ROWS);

  if (error) throw new Error(error.message);

  const { mix, entries } = aggregateRange(data ?? []);
  return { mix, entries, days };
}

function rangeFailure(err: unknown) {
  const code = (err as Error).message ?? "";
  const known = RANGE_ERRORS[code];
  if (!known) return null;
  return { status: known.status, body: { error: known.message, code } };
}

export const moodRangeRoutes = new Elysia()
  .use(authGuard)

  /**
   * The summary alone. Useful on its own: it answers "how did that week feel"
   * without paying for a render.
   */
  .post(
    "/moods/range",
    async ({ db, user, body, set }) => {
      await enforceRateLimit(db, user.id, 60, 60, "moods.range");

      try {
        const { mix, entries, days } = await loadRange(db, body.from, body.to);
        return { from: body.from, to: body.to, days, entries, mix };
      } catch (err) {
        const failure = rangeFailure(err);
        if (!failure) throw err;
        set.status = failure.status;
        return failure.body;
      }
    },
    { body: WINDOW }
  )

  /**
   * The painting for the period.
   *
   * The seed is built from the window and the mixture, not from an entry id, so
   * the same fortnight always paints the same picture and a reroll gives a new
   * one without losing the old.
   */
  .post(
    "/moods/range/image",
    async ({ db, user, body, set, headers }) => {
      await enforceRateLimit(db, user.id, 5, 60, "image.render");

      let loaded: { mix: MixEntry[]; entries: number; days: number };
      try {
        loaded = await loadRange(db, body.from, body.to);
      } catch (err) {
        const failure = rangeFailure(err);
        if (!failure) throw err;
        set.status = failure.status;
        return failure.body;
      }

      if (loaded.entries === 0 || loaded.mix.length === 0) {
        set.status = 400;
        return { error: "No entry in this range carries a mood", code: "mood_missing" };
      }

      const reroll = body.reroll ?? 0;
      const seed = imageSeed(`range:${body.from}:${body.to}`, loaded.mix, reroll, CONFIG.seedSpace);
      const etag = `W/"${seed}-${reroll}"`;

      if (headers["if-none-match"] === etag) {
        set.status = 304;
        return new Response(null, { status: 304, headers: { etag } });
      }

      let buf: Buffer | null = null;
      try {
        const result = await render({
          mix: loaded.mix,
          seed,
          width: WIDTH,
          height: Math.round(WIDTH * 0.5625),
          paper: PAPER_JPEG,
        });
        buf = result.buf;
      } catch (err) {
        console.error("[image] range render failed:", (err as Error).message?.slice(0, 200));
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
          "cache-control": "private, max-age=300",
          etag,
          "x-image-seed": String(seed),
          "x-image-mix": mixKey(loaded.mix),
        },
      });
    },
    {
      // One flat object, not `t.Intersect`: Elysia applies
      // `additionalProperties: false` per member, so an intersection rejects
      // `reroll` as unexpected and answers 400 on a valid request.
      body: t.Object({
        from: DATE,
        to: DATE,
        reroll: t.Optional(t.Number({ minimum: 0, maximum: 1_000_000 })),
      }),
    }
  );
