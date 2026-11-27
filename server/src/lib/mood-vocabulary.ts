// Generated from design-notes/moods.json by design-notes/emit_moods.py.
// Do not edit by hand: the frontend holds the same list from the same source.
import { t } from "elysia";

export const MOOD_VALUES = [
    "joy",
    "trust",
    "anticipation",
    "surprise",
    "fear",
    "sadness",
    "disgust",
    "anger"
] as const;

export type MoodName = (typeof MOOD_VALUES)[number];

/** Validation for the API: exactly the groups the renderer knows. */
export const MOOD_NAMES = t.Union(MOOD_VALUES.map((value) => t.Literal(value)));
