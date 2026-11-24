import { describe, expect, it } from "bun:test";
import { imageSeed, mixForEntry, mixKey, normaliseWeights, LEGACY } from "../src/lib/image/mix";

describe("mixForEntry", () => {
  it("uses a stored mixture and normalises the weights", () => {
    const mix = mixForEntry({
      id: "a",
      mood: "sadness",
      mood_intensity: 2,
      mood_mix: [
        { mood: "sadness", intensity: 2, w: 3 },
        { mood: "anger", intensity: 3, w: 1 },
      ],
    });
    expect(mix).toHaveLength(2);
    expect(mix.reduce((a, m) => a + m.w, 0)).toBeCloseTo(1, 6);
    expect(mix[0].w).toBeCloseTo(0.75, 6);
  });

  it("falls back to the single mood and its intensity", () => {
    const mix = mixForEntry({ id: "b", mood: "joy", mood_intensity: 3, mood_mix: null });
    expect(mix).toEqual([{ mood: "joy", intensity: 3, w: 1 }]);
  });

  it("defaults the intensity to 2 when it is missing", () => {
    const mix = mixForEntry({ id: "c", mood: "fear", mood_intensity: null, mood_mix: null });
    expect(mix[0].intensity).toBe(2);
  });

  it("maps a legacy version-2 key onto a current family", () => {
    const mix = mixForEntry({ id: "d", mood: "rain", mood_intensity: 2, mood_mix: null });
    expect(mix[0].mood).toBe("sadness");
    expect(LEGACY.rain).toBe("sadness");
  });

  it("drops malformed mixture entries instead of throwing", () => {
    const mix = mixForEntry({
      id: "e",
      mood: "trust",
      mood_intensity: 1,
      mood_mix: [{ mood: "trust", intensity: 1, w: 1 }, { mood: 42 }],
    });
    expect(mix).toHaveLength(1);
  });

  it("caps the mixture at three emotions", () => {
    const mix = mixForEntry({
      id: "f",
      mood: "joy",
      mood_intensity: 2,
      mood_mix: [
        { mood: "joy", intensity: 2, w: 1 },
        { mood: "anger", intensity: 2, w: 1 },
        { mood: "fear", intensity: 2, w: 1 },
        { mood: "trust", intensity: 2, w: 1 },
      ],
    });
    expect(mix).toHaveLength(3);
  });

  it("throws when the entry has no mood at all", () => {
    expect(() => mixForEntry({ id: "g", mood: null, mood_intensity: null, mood_mix: null })).toThrow();
  });
});

describe("normaliseWeights", () => {
  it("leaves an equal split alone", () => {
    const out = normaliseWeights([
      { mood: "joy", intensity: 2, w: 0.5 },
      { mood: "fear", intensity: 2, w: 0.5 },
    ]);
    expect(out.map((m) => m.w)).toEqual([0.5, 0.5]);
  });

  it("rescales weights that do not sum to one", () => {
    const out = normaliseWeights([
      { mood: "joy", intensity: 2, w: 7 },
      { mood: "fear", intensity: 2, w: 3 },
    ]);
    expect(out[0].w).toBeCloseTo(0.7, 6);
    expect(out[1].w).toBeCloseTo(0.3, 6);
  });
});

describe("imageSeed (D1b)", () => {
  const mix = [{ mood: "sadness", intensity: 2, w: 0.6 }, { mood: "anger", intensity: 3, w: 0.4 }];

  it("is stable for the same entry, mix and reroll", () => {
    expect(imageSeed("entry-1", mix, 0, 10000)).toBe(imageSeed("entry-1", mix, 0, 10000));
  });

  it("changes when the reroll counter increments", () => {
    expect(imageSeed("entry-1", mix, 0, 10000)).not.toBe(imageSeed("entry-1", mix, 1, 10000));
  });

  it("changes when the mixture changes", () => {
    const other = [{ mood: "joy", intensity: 2, w: 1 }];
    expect(imageSeed("entry-1", mix, 0, 10000)).not.toBe(imageSeed("entry-1", other, 0, 10000));
  });

  it("changes when the entry changes", () => {
    expect(imageSeed("entry-1", mix, 0, 10000)).not.toBe(imageSeed("entry-2", mix, 0, 10000));
  });

  it("stays inside the seed space", () => {
    for (let r = 0; r < 50; r++) {
      const s = imageSeed(`entry-${r}`, mix, r, 10000);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThan(10000);
    }
  });

  it("is order independent", () => {
    const reversed = [...mix].reverse();
    expect(imageSeed("entry-1", mix, 0, 10000)).toBe(imageSeed("entry-1", reversed, 0, 10000));
  });
});

describe("mixKey", () => {
  it("sorts so the key does not depend on mixture order", () => {
    const a = [{ mood: "joy", intensity: 2, w: 0.5 }, { mood: "fear", intensity: 1, w: 0.5 }];
    const b = [...a].reverse();
    expect(mixKey(a)).toBe(mixKey(b));
  });
});
