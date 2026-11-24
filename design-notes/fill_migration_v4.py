# -*- coding: utf-8 -*-
"""Fill the v4 migration from palette_v4_pools.json.

Version 4 = 24 named states (8 families x 3 levels) with the colours that pass
the separation rule. The migration is the artefact; this script only writes the
rows between the markers, then re-reads the file to confirm.
"""
import io
import json
import sys

JSON_PATH = "design-notes/palette_v4_pools.json"
SQL_PATH = "server/migrations/2026-11-23_mood_states_v4.sql"
VERSION = 4


def mean(values):
    return round(sum(values) / len(values), 3)


data = json.load(io.open(JSON_PATH, encoding="utf-8"))
pools = data["pools"]

if len(pools) != 24:
    print("RESULT: FAIL - expected 24 states, got %d" % len(pools))
    sys.exit(1)

names = {(p["mood"], p["intensity"]): p["name"] for p in pools}
if len(set(names.values())) != 24:
    print("RESULT: FAIL - names are not unique")
    sys.exit(1)


def sql_row(p):
    colours = ", ".join("'%s'" % c for c in p["colours"])
    shapes = ", ".join("'%s'" % s for s in p["shapes"])
    val = mean([c["P"] for c in p["achieved"]])
    aro = mean([c["A"] for c in p["achieved"]])
    return (
        "    (%d, '%s', %d, '%s', array[%s], array[%s], %.3f, %.3f, '%s', true, 'wheel-inspired')"
        % (VERSION, p["mood"], p["intensity"], p["name"], colours, shapes, val, aro, p["mood"])
    )


rows = [sql_row(p) for p in pools]
block = (
    "insert into public.mood_states\n"
    "    (version, mood, intensity, name, colours, shapes, valence, arousal, taxonomy, active, evidence)\n"
    "values\n" + ",\n".join(rows) + "\n"
    "on conflict (version, mood, intensity) do update set\n"
    "    name     = excluded.name,\n"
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
rebuilt = head + BEGIN + "\n" + block + END + tail

if "--check" in sys.argv:
    if rebuilt != sql:
        print("RESULT: FAIL - %s does not match %s" % (SQL_PATH, JSON_PATH))
        sys.exit(1)
    print("RESULT: PASS - %d named states in %s" % (len(rows), SQL_PATH))
    sys.exit(0)

io.open(SQL_PATH, "w", encoding="utf-8").write(rebuilt)
again = io.open(SQL_PATH, encoding="utf-8").read()
missing = [r for r in rows if r not in again]
print("wrote %d named states into %s" % (len(rows), SQL_PATH))
print("missing after write: %d" % len(missing))
print("RESULT: %s" % ("PASS" if not missing else "FAIL"))
sys.exit(0 if not missing else 1)
