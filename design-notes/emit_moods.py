# -*- coding: utf-8 -*-
"""Emit the mood vocabulary for both sides from design-notes/moods.json (S1).

The eight groups used to exist twice: a TypeBox union on the server and a label array
in the frontend. Adding a ninth meant editing both and hoping. One JSON now feeds the
server's validation and the frontend's labels.

    python design-notes/emit_moods.py           # write both modules
    python design-notes/emit_moods.py --check   # fail if either is stale
"""
import io
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCE = os.path.join(ROOT, "design-notes", "moods.json")
SERVER = os.path.join(ROOT, "server", "src", "lib", "mood-vocabulary.ts")
FRONTEND = os.path.join(ROOT, "frontend", "src", "lib", "mood-vocabulary.ts")

data = json.load(io.open(SOURCE, encoding="utf-8"))
values = [m["value"] for m in data["moods"]]
labels = [m["labelKey"] for m in data["moods"]]
levels = [l["levelKey"] if "levelKey" in l else l["labelKey"] for l in data["levels"]]
level_values = [l["value"] for l in data["levels"]]

server = """// Generated from design-notes/moods.json by design-notes/emit_moods.py.
// Do not edit by hand: the frontend holds the same list from the same source.
import { t } from "elysia";

export const MOOD_VALUES = [
%s
] as const;

export type MoodName = (typeof MOOD_VALUES)[number];

/** Validation for the API: exactly the groups the renderer knows. */
export const MOOD_NAMES = t.Union(MOOD_VALUES.map((value) => t.Literal(value)));
""" % ",\n".join('    "%s"' % v for v in values)

frontend = """// Generated from design-notes/moods.json by design-notes/emit_moods.py.
// Do not edit by hand: the server validates the same list from the same source.
import type { MessageKey } from './i18n'

export const MOODS: { value: string; labelKey: MessageKey }[] = [
%s
]

export const LEVELS: { value: 1 | 2 | 3; labelKey: MessageKey }[] = [
%s
]
""" % (
    "\n".join("  { value: '%s', labelKey: '%s' }," % (v, l) for v, l in zip(values, labels)),
    "\n".join("  { value: %d, labelKey: '%s' }," % (v, l) for v, l in zip(level_values, levels)),
)

check = "--check" in sys.argv
stale = []

for path, content in ((SERVER, server), (FRONTEND, frontend)):
    current = io.open(path, encoding="utf-8").read() if os.path.exists(path) else ""
    if check:
        if current != content:
            stale.append(os.path.relpath(path, ROOT))
    else:
        io.open(path, "w", encoding="utf-8", newline="\n").write(content)
        print("wrote", os.path.relpath(path, ROOT))

if check:
    print("RESULT:", "PASS - vocabulary modules in sync" if not stale else "FAIL - stale: %s" % ", ".join(stale))
    sys.exit(0 if not stale else 1)

print("moods:", len(values), "levels:", len(level_values))
