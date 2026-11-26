/**
 * Turning a diary entry into a render request.
 *
 * Kept separate from the route so the rules can be tested without a database:
 * which mixture an entry produces, and which seed that mixture gets.
 */
import type { MixEntry } from "./types.js";

/** The shape of the entry fields this module reads. */
export type EntryMood = {
  id: string;
  mood: string | null;
  mood_intensity: number | null;
  mood_mix: unknown;
};

const MAX_MIX = 3;

function isMixEntry(v: unknown): v is MixEntry {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.mood === "string" &&
    typeof o.intensity === "number" &&
    o.intensity >= 1 &&
    o.intensity <= 3 &&
    typeof o.w === "number" &&
    o.w > 0
  );
}

/**
 * The mixture an entry renders.
 *
 * Order of preference: the stored mix, then the single mood, then a 400-worthy
 * error. Legacy version-2 keys (rain, warmth, wins, growth, empty, conflict) are
 * mapped onto the current families rather than rejected, because rewriting a
 * mood would change what the entry means.
 */
export function mixForEntry(entry: EntryMood): MixEntry[] {
  const raw = entry.mood_mix;
  if (Array.isArray(raw)) {
    const mix = raw.filter(isMixEntry).slice(0, MAX_MIX);
    if (mix.length) return normaliseWeights(mix);
  }

  if (entry.mood) {
    const mapped = LEGACY[entry.mood] ?? entry.mood;
    const intensity = entry.mood_intensity ?? 2;
    return [{ mood: mapped, intensity: clampIntensity(intensity), w: 1 }];
  }

  throw new Error("entry has no mood");
}

export const LEGACY: Record<string, string> = {
  rain: "sadness",
  warmth: "trust",
  wins: "joy",
  growth: "anticipation",
  empty: "sadness",
  conflict: "anger",
};

function clampIntensity(n: number): number {
  return Math.min(3, Math.max(1, Math.round(n)));
}

/** Weights are relative; scale them to sum to 1 so the renderer is not surprised. */
export function normaliseWeights(mix: MixEntry[]): MixEntry[] {
  const sum = mix.reduce((a, m) => a + m.w, 0);
  if (sum <= 0) return mix.map((m) => ({ ...m, w: 1 / mix.length }));
  return mix.map((m) => ({ ...m, w: m.w / sum }));
}

/** Stable key for a mixture, used for the seed and the ETag. */
export function mixKey(mix: MixEntry[]): string {
  return mix
    .map((m) => `${m.mood}:${m.intensity}:${m.w.toFixed(3)}`)
    .sort()
    .join("|");
}

/**
 * D1b: the seed is a function of the entry, the mixture and a reroll counter.
 * Pressing generate increments the counter, so every press gives a new painting
 * and an old one stays reproducible.
 */
export function imageSeed(id: string, mix: MixEntry[], reroll: number, seedSpace: number): number {
  const input = `${id}|${mixKey(mix)}|${reroll}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) % seedSpace;
}
