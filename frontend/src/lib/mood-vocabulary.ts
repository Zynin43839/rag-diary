// Generated from design-notes/moods.json by design-notes/emit_moods.py.
// Do not edit by hand: the server validates the same list from the same source.
import type { MessageKey } from './i18n'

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
