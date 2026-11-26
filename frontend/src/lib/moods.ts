import type { MessageKey } from './i18n'

/**
 * The eight Plutchik groups the palette is built from, and the three intensity
 * levels. Shared by the composer and the entry list so the two cannot drift: the
 * API validates exactly this list (server/src/modules/notes/note.ts).
 */
export const MOODS: { value: string; labelKey: MessageKey }[] = [
  { value: 'joy', labelKey: 'mood.joy' },
  { value: 'trust', labelKey: 'mood.trust' },
  { value: 'anticipation', labelKey: 'mood.anticipation' },
  { value: 'surprise', labelKey: 'mood.surprise' },
  { value: 'fear', labelKey: 'mood.fear' },
  { value: 'sadness', labelKey: 'mood.sadness' },
  { value: 'disgust', labelKey: 'mood.disgust' },
  { value: 'anger', labelKey: 'mood.anger' },
]

export const LEVELS: { value: 1 | 2 | 3; labelKey: MessageKey }[] = [
  { value: 1, labelKey: 'diary.level1' },
  { value: 2, labelKey: 'diary.level2' },
  { value: 3, labelKey: 'diary.level3' },
]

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
