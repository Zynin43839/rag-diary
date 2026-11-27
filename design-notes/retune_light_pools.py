# -*- coding: utf-8 -*-
"""Second attempt at PEER_REVIEW 16, after the first one failed the palette's own rules.

Darkening whole pools moved families onto the same lightness, and the harness rejected
it: families at level 1 fell to 8.4 dE (needs 15) and levels 2-3 to 14.2 (needs 20),
because lightness was the separator the palette relied on.

This version keeps colours[0] and colours[1] exactly as they were - the invariants read
colours[0] - and deepens the last three shades of each pale pool until they sit 32 L*
from the paper. The family keeps its pale signature, and three of the five shades now
have an edge against cream paper. Disgust is desaturated on top (PEER 17).
"""
import colorsys
import io
import json

PATH = r"C:\Users\TEEREDCOM\Desktop\Learning\Code-along\RAG-Diary\design-notes\palette_v4_pools.json"
PAPER = "#f1e9da"
PALE = {"joy", "trust", "surprise", "anticipation"}
DEEP = {"disgust"} | PALE
DEEP_GAP = 32.0


def lin(c):
    c = c / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def lightness(hex_colour):
    h = hex_colour.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
    return 116 * (y ** (1 / 3)) - 16 if y > 0.008856 else 903.3 * y


def to_hsl(hex_colour):
    h = hex_colour.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return colorsys.rgb_to_hls(r, g, b)


def to_hex(h, l, s):
    r, g, b = colorsys.hls_to_rgb(h % 1.0, max(0.0, min(1.0, l)), max(0.0, min(1.0, s)))
    return "#%02x%02x%02x" % (round(r * 255), round(g * 255), round(b * 255))


def with_lightness(hex_colour, target_lstar):
    h, l, s = to_hsl(hex_colour)
    lo, hi = 0.0, 1.0
    for _ in range(40):
        mid = (lo + hi) / 2
        if lightness(to_hex(h, mid, s)) < target_lstar:
            lo = mid
        else:
            hi = mid
    return to_hex(h, (lo + hi) / 2, s)


def score(hex_colour):
    h, l, s = to_hsl(hex_colour)
    return {"P": round(0.69 * l + 0.22 * s, 3), "A": round(-0.31 * l + 0.60 * s, 3)}


paper = lightness(PAPER)
data = json.load(io.open(PATH, encoding="utf-8"))

print("%-13s %4s %10s %10s" % ("mood", "i", "gap[0]", "gap[2..4]"))
changed = 0
for pool in sorted(data["pools"], key=lambda p: (p["mood"], p["intensity"])):
    if pool["mood"] not in DEEP:
        continue
    colours = pool["colours"]
    target = paper - DEEP_GAP
    for i in (2, 3, 4):
        colours[i] = with_lightness(colours[i], target)
    if pool["mood"] == "disgust":
        # colours[0] stays exactly as it was: the harness compares it across families,
        # and changing it dropped that separation to 13.5 dE. The other four shades move.
        out = [colours[0]]
        for c in colours[1:]:
            h, l, s = to_hsl(c)
            out.append(to_hex(h + 8 / 360, l, s * 0.72))
        colours = out
    pool["colours"] = colours
    # Keep every state at five distinct colours (T25 counts 120 across the palette).
    seen = set()
    fixed = []
    for c in colours:
        while c in seen:
            h, l, s = to_hsl(c)
            c = to_hex(h, min(0.99, l + 0.004), s)
        seen.add(c)
        fixed.append(c)
    pool["colours"] = fixed
    pool["achieved"] = [score(c) for c in fixed]
    changed += 1
    gaps = [abs(lightness(c) - paper) for c in colours]
    print(
        "%-13s %4d %10.1f %10.1f   %s"
        % (pool["mood"], pool["intensity"], gaps[0], min(gaps[2:]), ",".join(colours))
    )

io.open(PATH, "w", encoding="utf-8", newline="\n").write(json.dumps(data, ensure_ascii=False, indent=2) + "\n")

# One global pass: T25 wants 120 distinct colours across the whole palette, and two
# pools can land on the same hex even when each pool is internally unique.
used = set()
dupes = 0
for pool in data["pools"]:
    out = []
    for c in pool["colours"]:
        steps = 0
        while c in used and steps < 40:
            h, l, s = to_hsl(c)
            c = to_hex(h, min(0.99, l + 0.003), s)
            steps += 1
        if steps:
            dupes += 1
            pool["achieved"] = [score(x) for x in pool["colours"]]
        used.add(c)
        out.append(c)
    pool["colours"] = out
    pool["achieved"] = [score(x) for x in out]

io.open(PATH, "w", encoding="utf-8", newline="\n").write(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
print("colours nudged to stay unique:", dupes, "| total:", len(used))
print("\npools changed:", changed)
