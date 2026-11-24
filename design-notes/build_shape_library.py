# -*- coding: utf-8 -*-
"""Fill the shape-library migration from the formula the renderer used.

Before this, the library was a loop in the renderer. This script evaluates that
loop once and writes the result down, so the database holds the families instead
of a formula nobody can edit.

Writes:
  server/migrations/2026-11-15_shape_library.sql  (the rows, between markers)
  design-notes/shape_library.json                 (same rows, for the renderer)
"""
import io
import json
import sys

SQL = "server/migrations/2026-11-15_shape_library.sql"
JSON_OUT = "design-notes/shape_library.json"

KINDS = ["blob", "torn", "shard", "band", "twist", "field"]
FAMILIES = 161
VARIANTS = 5
VERSION = 1

# The exact formula the renderer used, evaluated once per family.
families = []
for fam in range(FAMILIES):
    families.append({
        "family": fam,
        "n": 5 + (fam % 5),
        "rough": round(0.05 + ((fam * 37) % 30) / 100, 3),
        "aspect": round(0.32 + ((fam * 53) % 60) / 100, 3),
        "bend": round(0.15 + ((fam * 23) % 55) / 100, 3),
    })

config = {
    "version": VERSION,
    "seed_space": 10000,
    "forms_min": 10,
    "forms_max": 20,
    "variants_per_pair": VARIANTS,
    "colours_per_state": 5,
    "area_mode": "solve",
    "max_form_share": 0.100,
    "coverage_target": 0.550,
    "min_anchor_dist": 0.180,
    "active": True,
}

grammar_rows = ",\n".join(
    "    (%d, '%s', true)" % (VERSION, k) for k in KINDS
)
family_rows = ",\n".join(
    "    (%d, %d, %d, %.3f, %.3f, %.3f)"
    % (VERSION, f["family"], f["n"], f["rough"], f["aspect"], f["bend"])
    for f in families
)
c = config
config_row = (
    "    (%d, %d, %d, %d, %d, %d, '%s', %.3f, %.3f, %.3f, %s)"
    % (c["version"], c["seed_space"], c["forms_min"], c["forms_max"],
       c["variants_per_pair"], c["colours_per_state"], c["area_mode"],
       c["max_form_share"], c["coverage_target"], c["min_anchor_dist"],
       "true" if c["active"] else "false")
)

block = (
    "insert into public.shape_grammars (version, kind, active) values\n"
    + grammar_rows
    + "\non conflict (version, kind) do update set active = excluded.active;\n\n"
    "insert into public.shape_families (version, family, n, rough, aspect, bend) values\n"
    + family_rows
    + "\non conflict (version, family) do update set\n"
    "    n = excluded.n, rough = excluded.rough,\n"
    "    aspect = excluded.aspect, bend = excluded.bend;\n\n"
    "insert into public.render_config\n"
    "    (version, seed_space, forms_min, forms_max, variants_per_pair,\n"
    "     colours_per_state, area_mode, max_form_share, coverage_target,\n"
    "     min_anchor_dist, active)\n"
    "values\n" + config_row + "\n"
    "on conflict (version) do update set\n"
    "    seed_space = excluded.seed_space,\n"
    "    forms_min = excluded.forms_min,\n"
    "    forms_max = excluded.forms_max,\n"
    "    variants_per_pair = excluded.variants_per_pair,\n"
    "    colours_per_state = excluded.colours_per_state,\n"
    "    area_mode = excluded.area_mode,\n"
    "    max_form_share = excluded.max_form_share,\n"
    "    coverage_target = excluded.coverage_target,\n"
    "    min_anchor_dist = excluded.min_anchor_dist,\n"
    "    active = excluded.active;\n"
)

sql = io.open(SQL, encoding="utf-8").read()
BEGIN, END = "-- @@ROWS-BEGIN@@", "-- @@ROWS-END@@"
if BEGIN not in sql or END not in sql:
    print("RESULT: FAIL - markers missing from %s" % SQL)
    sys.exit(1)

head, rest = sql.split(BEGIN, 1)
_, tail = rest.split(END, 1)
rebuilt = head + BEGIN + "\n" + block + END + tail

expected = {
    "version": VERSION,
    "kinds": KINDS,
    "variants_per_pair": VARIANTS,
    "families": families,
    "config": config,
    "forms": FAMILIES * len(KINDS) * VARIANTS,
}

if "--check" in sys.argv:
    if rebuilt != sql:
        print("RESULT: FAIL - %s does not match the formula; run without --check" % SQL)
        sys.exit(1)
    on_disk = json.load(io.open(JSON_OUT, encoding="utf-8"))
    if on_disk != expected:
        print("RESULT: FAIL - %s does not match the formula" % JSON_OUT)
        sys.exit(1)
    print("RESULT: PASS - %d families, %d kinds, %d variants, %d forms"
          % (FAMILIES, len(KINDS), VARIANTS, expected["forms"]))
    sys.exit(0)

io.open(SQL, "w", encoding="utf-8").write(rebuilt)
io.open(JSON_OUT, "w", encoding="utf-8").write(
    json.dumps(expected, indent=2, ensure_ascii=False) + "\n"
)

again = io.open(SQL, encoding="utf-8").read()
missing = [f for f in families if "(%d, %d, %d, %.3f, %.3f, %.3f)" % (
    VERSION, f["family"], f["n"], f["rough"], f["aspect"], f["bend"]) not in again]
print("wrote %d families, %d kinds, %d variants into %s" % (FAMILIES, len(KINDS), VARIANTS, SQL))
print("library size: %d forms" % expected["forms"])
print("missing after write: %d" % len(missing))
print("RESULT: %s" % ("PASS" if not missing else "FAIL"))
sys.exit(0 if not missing else 1)
