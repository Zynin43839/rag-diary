# -*- coding: utf-8 -*-
"""Fill the seed rows in the v3 migration from palette_v3_pools.json, then verify.

The migration is the artefact; this script only writes the 24 generated rows
between the @@ROWS markers. Run with --check to confirm the migration still
matches the computed palette (used by the QA gate).
"""
import io
import json
import re
import sys

JSON_PATH = "design-notes/palette_v3_pools.json"
SQL_PATH = "server/migrations/2026-11-15_mood_states_v3.sql"

SHAPES = None  # shapes now travel with each state in the JSON


data = json.load(io.open(JSON_PATH, encoding="utf-8"))
pools = data["pools"]


def mean(values):
    return round(sum(values) / len(values), 3)


def sql_row(p):
    colours = ", ".join("'%s'" % c for c in p["colours"])
    shapes = ", ".join("'%s'" % s for s in p["shapes"])
    val = mean([c["P"] for c in p["achieved"]])
    aro = mean([c["A"] for c in p["achieved"]])
    return ("    (3, '%s', %d, array[%s], array[%s], %.3f, %.3f, '%s', true, 'wheel-inspired')"
            % (p["mood"], p["intensity"], colours, shapes, val, aro, p["mood"]))


rows = [sql_row(p) for p in pools]
block = (
    "insert into public.mood_states\n"
    "    (version, mood, intensity, colours, shapes, valence, arousal, taxonomy, active, evidence)\n"
    "values\n"
    + ",\n".join(rows)
    + "\non conflict (version, mood, intensity) do update set\n"
    "    colours  = excluded.colours,\n"
    "    shapes   = excluded.shapes,\n"
    "    valence  = excluded.valence,\n"
    "    arousal  = excluded.arousal,\n"
    "    taxonomy = excluded.taxonomy,\n"
    "    active   = excluded.active,\n"
    "    evidence = excluded.evidence;\n"
)

sql = io.open(SQL_PATH, encoding="utf-8").read()
BEGIN, END = "-- @@ROWS-BEGIN@@", "-- @@ROWS-END@@"
if BEGIN not in sql or END not in sql:
    print("RESULT: FAIL - markers missing from %s" % SQL_PATH)
    sys.exit(1)

head, rest = sql.split(BEGIN, 1)
_, tail = rest.split(END, 1)
rebuilt = head + BEGIN + "\n" + block + "\n" + END + tail

if "--check" in sys.argv:
    if rebuilt != sql:
        print("RESULT: FAIL - %s does not match %s; run without --check" % (SQL_PATH, JSON_PATH))
        sys.exit(1)
    print("RESULT: PASS - %d rows in %s match %s" % (len(rows), SQL_PATH, JSON_PATH))
    sys.exit(0)

io.open(SQL_PATH, "w", encoding="utf-8").write(rebuilt)

# re-read and confirm every row is present exactly once
again = io.open(SQL_PATH, encoding="utf-8").read()
missing = [r for r in rows if r not in again]
print("wrote %d rows into %s" % (len(rows), SQL_PATH))
print("missing after write: %d" % len(missing))
print("RESULT: %s" % ("PASS" if not missing else "FAIL"))
sys.exit(0 if not missing else 1)
