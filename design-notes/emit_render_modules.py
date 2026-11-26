# -*- coding: utf-8 -*-
"""Emit the renderer's data modules from the JSON that the migrations generate.

The database is the source of truth; the serverless function must not query it on
every render, so the numbers are baked into modules at build time. Run with
--check in the QA gate to catch drift.
"""
import io
import json
import sys

PALETTE_JSON = "design-notes/palette_v4_pools.json"
SHAPES_JSON = "design-notes/shape_library.json"
PALETTE_TS = "server/src/lib/image/palette.ts"
SHAPES_TS = "server/src/lib/image/shapes.ts"


def palette_module():
    data = json.load(io.open(PALETTE_JSON, encoding="utf-8"))
    states = []
    for p in data["pools"]:
        states.append({
            "mood": p["mood"],
            "intensity": p["intensity"],
            "name": p["name"],
            "colours": p["colours"],
            "shapes": p["shapes"],
            "valence": round(sum(c["P"] for c in p["achieved"]) / len(p["achieved"]), 3),
            "arousal": round(sum(c["A"] for c in p["achieved"]) / len(p["achieved"]), 3),
        })
    body = json.dumps(states, indent=2)
    return (
        "// Generated from design-notes/palette_v3_pools.json by "
        "design-notes/emit_render_modules.py. Do not edit by hand.\n"
        "import type { PaletteState } from './types.js';\n\n"
        "export const STATES: PaletteState[] = " + body + ";\n"
    ), len(states)


def shapes_module():
    data = json.load(io.open(SHAPES_JSON, encoding="utf-8"))
    families = json.dumps(data["families"], indent=2)
    kinds = json.dumps(data["kinds"])
    cfg = data["config"]
    config = {
        "version": cfg["version"],
        "seedSpace": cfg["seed_space"],
        "formsMin": cfg["forms_min"],
        "formsMax": cfg["forms_max"],
        "variantsPerPair": cfg["variants_per_pair"],
        "coloursPerState": cfg["colours_per_state"],
        "areaMode": cfg["area_mode"],
        "maxFormShare": float(cfg["max_form_share"]),
        "coverageTarget": float(cfg["coverage_target"]),
        "minAnchorDist": float(cfg["min_anchor_dist"]),
    }
    config_body = json.dumps(config, indent=2)
    return (
        "// Generated from design-notes/shape_library.json by "
        "design-notes/emit_render_modules.py. Do not edit by hand.\n"
        "import type { ShapeConfig, ShapeFamily } from './types.js';\n\n"
        "export const KINDS: string[] = " + kinds + ";\n\n"
        "export const FAMILIES: ShapeFamily[] = " + families + ";\n\n"
        "export const CONFIG: ShapeConfig = " + config_body + ";\n\n"
        "/** Library size derived from the rows, never hardcoded. */\n"
        "export const LIBRARY_SIZE = FAMILIES.length * KINDS.length * CONFIG.variantsPerPair;\n"
    ), len(data["families"])


palette_src, n_states = palette_module()
shapes_src, n_families = shapes_module()

if "--check" in sys.argv:
    ok = True
    for path, src in ((PALETTE_TS, palette_src), (SHAPES_TS, shapes_src)):
        try:
            on_disk = io.open(path, encoding="utf-8").read()
        except FileNotFoundError:
            print("RESULT: FAIL - %s is missing" % path)
            ok = False
            continue
        if on_disk != src:
            print("RESULT: FAIL - %s is stale; run without --check" % path)
            ok = False
    if ok:
        print("RESULT: PASS - %d states, %d families, modules in sync"
              % (n_states, n_families))
    sys.exit(0 if ok else 1)

io.open(PALETTE_TS, "w", encoding="utf-8").write(palette_src)
io.open(SHAPES_TS, "w", encoding="utf-8").write(shapes_src)
print("wrote %s (%d states)" % (PALETTE_TS, n_states))
print("wrote %s (%d families)" % (SHAPES_TS, n_families))
print("RESULT: PASS")
