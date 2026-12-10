/**
 * Aggregating the moods of a date range into one blend.
 *
 * A single entry already has a mixture (`lib/image/mix.ts`). A range needs a
 * different rule: how much weight each feeling carries across every entry in
 * the period. The rule chosen here is the one written in the documents: a
 * feeling's weight is the number of entries that carry it, so a week with five
 * calm days and one angry day reads as calm with an edge of anger. It is
 * proportional, not an average of averages, because an average would let a
 * single blended entry count as much as five single-mood ones.
 */
import { mixForEntry, type EntryMood } from "./image/mix.js";
import type { MixEntry } from "./image/types.js";

/** A range may not exceed 31 days, counted inclusively. */
export const MAX_RANGE_DAYS = 31;

const DAY_MS = 86_400_000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export type ParsedRange = {
  /** First instant included, as epoch milliseconds (UTC midnight). */
  start: number;
  /** First instant excluded, as epoch milliseconds (UTC midnight after `to`). */
  endExclusive: number;
  /** Days in the range, both ends counted. */
  days: number;
};

/**
 * Validate `YYYY-MM-DD` dates and turn them into a half-open UTC window.
 *
 * Dates are read as UTC so the same range means the same thing on every
 * machine. A local-time reading would move rows in and out of the window for a
 * user in Bangkok and a server in Frankfurt.
 *
 * Throws a code the route maps to a 400: `invalid_date`, `range_reversed` or
 * `range_too_long`.
 */
/**
 * Read `YYYY-MM-DD` as UTC midnight and refuse a date that does not exist.
 *
 * `Date.parse("2026-02-30T00:00:00Z")` silently rolls over to 2 March, so the
 * value is written back and compared with the input. Without that check a
 * mistyped date would quietly shift the window instead of being rejected.
 */
function utcMidnight(date: string): number {
  const ms = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(ms)) throw new Error("invalid_date");
  if (new Date(ms).toISOString().slice(0, 10) !== date) throw new Error("invalid_date");
  return ms;
}

export function parseRange(from: string, to: string): ParsedRange {
  if (!ISO_DATE.test(from) || !ISO_DATE.test(to)) throw new Error("invalid_date");

  const start = utcMidnight(from);
  const lastDay = utcMidnight(to);
  if (lastDay < start) throw new Error("range_reversed");

  const days = Math.round((lastDay - start) / DAY_MS) + 1;
  if (days > MAX_RANGE_DAYS) throw new Error("range_too_long");

  return { start, endExclusive: lastDay + DAY_MS, days };
}

/**
 * The blend a set of entries produces.
 *
 * Entries without a mood are skipped rather than counted as neutral; they carry
 * no feeling to weigh. `entries` reports how many did contribute, because a
 * summary over three entries and one over three hundred should not look alike.
 *
 * The renderer takes at most three families, so only the heaviest three survive
 * and their weights are rescaled to sum to 1. That keeps the painting readable
 * instead of averaging eight hues into mud.
 */
export function aggregateRange(
  rows: EntryMood[],
  limit = 3
): { mix: MixEntry[]; entries: number } {
  const weight = new Map<string, number>();
  const intensityWeighted = new Map<string, number>();
  const weightSum = new Map<string, number>();
  let entries = 0;

  for (const row of rows) {
    let mix: MixEntry[];
    try {
      mix = mixForEntry(row);
    } catch {
      continue;
    }
    entries += 1;
    for (const item of mix) {
      weight.set(item.mood, (weight.get(item.mood) ?? 0) + item.w);
      intensityWeighted.set(
        item.mood,
        (intensityWeighted.get(item.mood) ?? 0) + item.intensity * item.w
      );
      weightSum.set(item.mood, (weightSum.get(item.mood) ?? 0) + item.w);
    }
  }

  if (weight.size === 0) return { mix: [], entries: 0 };

  const ranked = [...weight.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
  );
  const top = ranked.slice(0, Math.max(1, limit));
  const total = top.reduce((sum, [, w]) => sum + w, 0);

  const mix = top.map(([mood, w]) => {
    const denom = weightSum.get(mood) ?? 0;
    const intensity = denom > 0 ? (intensityWeighted.get(mood) ?? 0) / denom : 2;
    return {
      mood,
      intensity: Math.min(3, Math.max(1, Math.round(intensity))),
      w: total > 0 ? w / total : 1 / top.length,
    };
  });

  return { mix, entries };
}
