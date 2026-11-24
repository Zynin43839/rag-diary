# -*- coding: utf-8 -*-
"""Write palette.mjs for the Vercel function from palette_v3_pools.json.

A JS module instead of JSON so the Vercel bundler cannot miss the file: the
project already learned that runtime asset reads need includeFiles, and an
imported module needs nothing.
"""
import io
import json

data = json.load(io.open("design-notes/palette_v3_pools.json", encoding="utf-8"))
states = [
    {
        "mood": p["mood"],
        "intensity": p["intensity"],
        "colours": p["colours"],
        "shapes": p["shapes"],
        "valence": round(sum(c["P"] for c in p["achieved"]) / len(p["achieved"]), 3),
        "arousal": round(sum(c["A"] for c in p["achieved"]) / len(p["achieved"]), 3),
    }
    for p in data["pools"]
]

out = (
    "// Generated from design-notes/palette_v3_pools.json by "
    "design-notes/emit_palette_module.py\n"
    "export const STATES = " + json.dumps(states, indent=2) + ";\n"
)

path = "C:/Users/TEEREDCOM/AppData/Local/Temp/opencode/skia-month1/lib/palette.mjs"
io.open(path, "w", encoding="utf-8").write(out)
print("wrote", path, "states:", len(states))
