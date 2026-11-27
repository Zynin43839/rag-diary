# -*- coding: utf-8 -*-
"""Write the migration that carries the retuned palette into the database.

The renderer reads a generated module, but `mood_states` is documented as the source of
truth, so a palette change that stops at the module leaves the two disagreeing. This
emits version 5 rows from design-notes/palette_v4_pools.json and deactivates 3 and 4
(which were both marked active, a separate inconsistency).
"""
import io
import json
import os
import sys

ROOT = r"C:\Users\TEEREDCOM\Desktop\Learning\Code-along\RAG-Diary"
SOURCE = f"{ROOT}/design-notes/palette_v4_pools.json"
TARGET = f"{ROOT}/server/migrations/2026-11-27_palette_v5_contrast.sql"

data = json.load(io.open(SOURCE, encoding="utf-8"))
rows = []
for p in sorted(data["pools"], key=lambda x: (x["mood"], x["intensity"])):
    colours = "array[" + ", ".join("'%s'" % c for c in p["colours"]) + "]"
    valence = round(sum(c["P"] for c in p["achieved"]) / len(p["achieved"]), 3)
    arousal = round(sum(c["A"] for c in p["achieved"]) / len(p["achieved"]), 3)
    rows.append(
        "  ('%s', %d, %s::text[], %s, %s)"
        % (p["mood"], p["intensity"], colours, valence, arousal)
    )

sql = """-- Palette version 5: contrast against the paper, and a quieter disgust.
--
-- Closes PEER_REVIEW 16 (a pale mixture on cream paper read as stains: joy sat 1-4 L*
-- from the paper) and 17 (fear purple beside disgust green read as poisonous).
-- The colours below are generated from design-notes/palette_v4_pools.json by
-- design-notes/retune_light_pools.py; the renderer's module is generated from the same
-- file by design-notes/emit_render_modules.py, so both carry one set of numbers.
--
-- Version 3 and 4 were both marked active, which no query noticed because nothing reads
-- this table at runtime. This migration leaves exactly one active version.

begin;

delete from public.mood_states where version = 5;

insert into public.mood_states
  (version, mood, intensity, name, colours, shapes, valence, arousal, taxonomy, active, evidence)
select
  5, m.mood, m.intensity, m.name, v.colours, m.shapes, v.valence, v.arousal, m.taxonomy, true, m.evidence
from public.mood_states m
join (values
%s
) as v(mood, intensity, colours, valence, arousal)
  on m.mood = v.mood and m.intensity = v.intensity
where m.version = 4;

update public.mood_states set active = false where version in (3, 4) and active = true;

commit;
""" % (",\n".join(rows))

if "--check" in sys.argv:
    current = io.open(TARGET, encoding="utf-8").read() if os.path.exists(TARGET) else ""
    ok = current == sql
    print("RESULT:", "PASS" if ok else "FAIL - migration is stale; run without --check")
    sys.exit(0 if ok else 1)

io.open(TARGET, "w", encoding="utf-8", newline="\n").write(sql)
print("wrote", TARGET)
print("pools:", len(rows))

