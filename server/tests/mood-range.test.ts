import { describe, expect, it } from "bun:test";
import { aggregateRange, parseRange } from "../src/lib/mood-range";

const entry = (
  id: string,
  mood: string | null,
  intensity: number | null = 2,
  mix: unknown = null
) => ({ id, mood, mood_intensity: intensity, mood_mix: mix });

describe("parseRange", () => {
  it("turns an inclusive date pair into a half-open UTC window", () => {
    const { start, endExclusive, days } = parseRange("2026-12-07", "2026-12-14");
    expect(start).toBe(Date.parse("2026-12-07T00:00:00Z"));
    expect(endExclusive).toBe(Date.parse("2026-12-15T00:00:00Z"));
    expect(days).toBe(8);
  });

  it("treats a single day as one day", () => {
    expect(parseRange("2026-12-10", "2026-12-10").days).toBe(1);
  });

  it("accepts 31 days and refuses 32", () => {
    expect(parseRange("2026-12-01", "2026-12-31").days).toBe(31);
    expect(() => parseRange("2026-12-01", "2027-01-01")).toThrow("range_too_long");
  });

  it("refuses a reversed range and a malformed date", () => {
    expect(() => parseRange("2026-12-14", "2026-12-07")).toThrow("range_reversed");
    expect(() => parseRange("14-12-2026", "2026-12-14")).toThrow("invalid_date");
    expect(() => parseRange("2026-02-30", "2026-03-01")).toThrow("invalid_date");
  });
});

describe("aggregateRange", () => {
  it("weighs a feeling by how many entries carry it", () => {
    const { mix, entries } = aggregateRange([
      entry("1", "calm"),
      entry("2", "calm"),
      entry("3", "calm"),
      entry("4", "anger"),
    ]);
    expect(entries).toBe(4);
    expect(mix[0].mood).toBe("calm");
    expect(mix[0].w).toBeCloseTo(0.75, 6);
    expect(mix[1].w).toBeCloseTo(0.25, 6);
    expect(mix.reduce((a, m) => a + m.w, 0)).toBeCloseTo(1, 6);
  });

  it("counts a blended entry by its own weights, not as a whole vote", () => {
    const { mix } = aggregateRange([
      entry("1", "joy"),
      entry("2", null, 1, [
        { mood: "sadness", intensity: 3, w: 0.75 },
        { mood: "fear", intensity: 1, w: 0.25 },
      ]),
    ]);
    const joy = mix.find((m) => m.mood === "joy");
    const sadness = mix.find((m) => m.mood === "sadness");
    expect(joy?.w).toBeCloseTo(0.5, 6);
    expect(sadness?.w).toBeCloseTo(0.375, 6);
  });

  it("keeps only the three heaviest feelings and rescales them", () => {
    const rows = [
      entry("1", "joy"),
      entry("2", "trust"),
      entry("3", "sadness"),
      entry("4", "anger"),
      entry("5", "fear"),
    ];
    const { mix } = aggregateRange(rows);
    expect(mix).toHaveLength(3);
    expect(mix.reduce((a, m) => a + m.w, 0)).toBeCloseTo(1, 6);
    expect(mix.map((m) => m.mood)).toEqual(["anger", "fear", "joy"]);
  });

  it("skips entries without a mood instead of counting them as neutral", () => {
    const { mix, entries } = aggregateRange([entry("1", "joy"), entry("2", null)]);
    expect(entries).toBe(1);
    expect(mix).toEqual([{ mood: "joy", intensity: 2, w: 1 }]);
  });

  it("averages the intensity of a feeling across the entries that carry it", () => {
    const { mix } = aggregateRange([
      entry("1", "joy", 1),
      entry("2", "joy", 3),
    ]);
    expect(mix[0].intensity).toBe(2);
  });

  it("returns an empty blend when nothing in the range has a mood", () => {
    expect(aggregateRange([])).toEqual({ mix: [], entries: 0 });
    expect(aggregateRange([entry("1", null)])).toEqual({ mix: [], entries: 0 });
  });

  it("maps a legacy mood before aggregating", () => {
    const { mix } = aggregateRange([entry("1", "rain")]);
    expect(mix[0].mood).toBe("sadness");
  });
});
