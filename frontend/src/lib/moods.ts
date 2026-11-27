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

/**
 * Blend two feelings. One mood is stored in `mood`/`mood_intensity`; a blend goes
 * in `mood_mix`, which the image route prefers. 0.6/0.4 keeps the first feeling
 * dominant while giving the second enough weight to be visible.
 */
export function buildMix(primary: string | null, secondary: string | null, intensity: number): MixEntry[] | null {
  if (!primary || !secondary) return null
  return [
    { mood: primary, intensity, w: 0.6 },
    { mood: secondary, intensity, w: 0.4 },
  ]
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
