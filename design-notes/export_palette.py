# -*- coding: utf-8 -*-
"""Export palette version 2 from the migration to JSON.

The migration is the source of truth for the palette. Parsing it keeps the
render check honest: what is drawn is what the database will hold, not a second
hand-copied table that can drift.

Writes design-notes/palette_v2.json.
"""
import io
import json
import re
import sys

SQL = "server/migrations/2026-11-14_mood_palette_v2.sql"
OUT = "design-notes/palette_v2.json"

ROW = re.compile(
    r"\((\d+),\s*'([a-z]+)',\s*'(#[0-9a-fA-F]{6})',\s*array\[([^\]]*)\],\s*"
    r"(\d+),\s*(-?\d+\.\d+),\s*(-?\d+\.\d+),\s*'([^']+)',\s*(true|false),\s*'([^']*)'\)"
)

text = io.open(SQL, encoding="utf-8").read()
rows = []
for m in ROW.finditer(text):
    version, mood, colour, shapes_raw, weight, valence, arousal, taxonomy, active, evidence = m.groups()
    shapes = [s.strip().strip("'") for s in shapes_raw.split(",")]
    rows.append({
        "version": int(version),
        "mood": mood,
        "colour": colour,
        "shapes": shapes,
        "weight": int(weight),
        "valence": float(valence),
        "arousal": float(arousal),
        "taxonomy": taxonomy,
        "active": active == "true",
        "evidence": evidence,
    })

if len(rows) != 9:
    print("RESULT: FAIL - expected 9 rows, parsed %d" % len(rows))
    sys.exit(1)

latest = max(r["version"] for r in rows)
current = [r for r in rows if r["version"] == latest]
active = [r for r in current if r["active"]]
if len(active) != 6:
    print("RESULT: FAIL - expected 6 active moods, got %d" % len(active))
    sys.exit(1)
if sum(r["weight"] for r in active) != 30:
    print("RESULT: FAIL - active weights must sum to 30")
    sys.exit(1)

payload = json.dumps({"version": latest, "moods": rows}, indent=2, ensure_ascii=False) + "\n"

# --check: compare against the file on disk without writing. Used by the QA gate,
# so a migration edit that leaves the JSON stale fails instead of being silently
# repaired by the gate itself.
if "--check" in sys.argv:
    try:
        on_disk = io.open(OUT, encoding="utf-8").read()
    except FileNotFoundError:
        print("RESULT: FAIL - %s is missing; run without --check" % OUT)
        sys.exit(1)
    if on_disk != payload:
        print("RESULT: FAIL - %s does not match %s" % (OUT, SQL))
        sys.exit(1)
    print("RESULT: PASS - %s matches %s (%d rows)" % (OUT, SQL, len(rows)))
    sys.exit(0)

io.open(OUT, "w", encoding="utf-8").write(payload)

print("parsed %d rows, version %d, %d active, weights sum %d"
      % (len(rows), latest, len(active), sum(r["weight"] for r in active)))
print("wrote", OUT)
print("RESULT: PASS")
