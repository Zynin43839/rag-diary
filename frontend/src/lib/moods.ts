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
