import type { MessageKey } from './i18n'
import { MOODS, LEVELS } from './mood-vocabulary'

/**
 * The eight groups and three levels come from design-notes/moods.json through
 * lib/mood-vocabulary.ts, the same file the server validates from (S1). The helpers
 * below are the only hand-written part.
 */
export { MOODS, LEVELS }

export function moodLabelKey(mood: string | null | undefined): MessageKey | null {
  return MOODS.find((m) => m.value === mood)?.labelKey ?? null
}

export function levelLabelKey(level: number | null | undefined): MessageKey {
  return LEVELS.find((l) => l.value === level)?.labelKey ?? 'diary.level2'
}

/** The shape the API stores in `mood_mix` (server/src/lib/image/mix.ts). */
export interface MixEntry {
  mood: string
  intensity: number
  w: number
}

/** How many feelings one entry can blend. Mirrors the API cap (maxItems 3). */
export const MAX_MIX = 3

/**
 * Blend weights by position. The first feeling stays dominant so the painting
 * reads as one mood carrying traces of the others. 0.6/0.4 was the original
 * pair; 0.5/0.3/0.2 keeps the same shape when a third arrives.
 */
const BLEND_WEIGHTS: Record<number, number[]> = {
  2: [0.6, 0.4],
  3: [0.5, 0.3, 0.2],
}

/**
 * Build the blend stored in `mood_mix`, which the image route prefers over the
 * single mood. One feeling is stored in `mood`/`mood_intensity` instead, so a
 * list shorter than two returns null. Order matters: the first entry leads.
 */
export function buildMix(moods: (string | null)[], intensity: number): MixEntry[] | null {
  const clean: string[] = []
  for (const mood of moods) {
    if (mood && !clean.includes(mood)) clean.push(mood)
  }
  const list = clean.slice(0, MAX_MIX)
  if (list.length < 2) return null
  const weights = BLEND_WEIGHTS[list.length] ?? list.map(() => 1 / list.length)
  return list.map((mood, i) => ({ mood, intensity, w: weights[i] }))
}

/** Normalise whatever the API returned into the badges the list renders. */
export function mixOf(entry: { mood?: string | null; mood_intensity?: number | null; mood_mix?: unknown }): MixEntry[] {
  const raw = (entry as { mood_mix?: unknown }).mood_mix
  if (Array.isArray(raw)) {
    const clean = raw.filter(
      (v): v is MixEntry =>
        !!v && typeof v === 'object' && typeof (v as MixEntry).mood === 'string'
    )
    if (clean.length) return clean
  }
  if (entry.mood) return [{ mood: entry.mood, intensity: entry.mood_intensity ?? 2, w: 1 }]
  return []
}
