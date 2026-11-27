# -*- coding: utf-8 -*-
"""Measure the two palette concerns from PEER_REVIEW 16 and 17.

16: a light mixture on cream paper has almost no value contrast, so forms read as
    stains. Measured as CIE L* distance between each pool's colours and the paper.
17: fear purple next to disgust green reads as poisonous. Measured as the hue and
    chroma of each group, and their separation.

Read-only: prints a table, changes nothing.
"""
import colorsys
import io
import json
import sys

PAPER = "#f1e9da"
SOURCE = sys.argv[1] if len(sys.argv) > 1 else "design-notes/palette_v4_pools.json"
ROOT = r"C:\Users\TEEREDCOM\Desktop\Learning\Code-along\RAG-Diary"


def lin(c):
    c = c / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def lab_lightness(hex_colour):
    h = hex_colour.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
    return 116 * (y ** (1 / 3)) - 16 if y > 0.008856 else 903.3 * y


def hsl(hex_colour):
    h = hex_colour.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    hh, ll, ss = colorsys.rgb_to_hls(r, g, b)
    return hh * 360, ll, ss


data = json.load(io.open(f"{ROOT}/{SOURCE}", encoding="utf-8"))
paper_l = lab_lightness(PAPER)
print(f"source: {SOURCE}")
print(f"paper {PAPER}: L*={paper_l:.1f}\n")

print("%-13s %4s %8s %8s %8s %7s" % ("mood", "i", "min dL*", "max dL*", "mean dL*", "mean S"))
rows = []
for pool in sorted(data["pools"], key=lambda p: (p["mood"], p["intensity"])):
    ls = [lab_lightness(c) for c in pool["colours"]]
    sat = [hsl(c)[2] for c in pool["colours"]]
    gaps = [abs(l - paper_l) for l in ls]
    rows.append((pool["mood"], pool["intensity"], min(gaps), max(gaps), sum(gaps) / len(gaps), sum(sat) / len(sat)))
    print("%-13s %4d %8.1f %8.1f %8.1f %7.2f" % rows[-1])

weak = [r for r in rows if r[3] < 25]
print("\npools where no colour reaches 25 L* from the paper:", len(weak))
for r in weak:
    print("   %-13s intensity %d  max %.1f" % (r[0], r[1], r[3]))

print("\ngroup hue and chroma (intensity 2, the default):")
for pool in sorted(data["pools"], key=lambda p: p["mood"]):
    if pool["intensity"] != 2:
        continue
    hues = [hsl(c)[0] for c in pool["colours"]]
    sats = [hsl(c)[2] for c in pool["colours"]]
    print(
        "   %-13s hue %6.1f  chroma %.2f  colours %s"
        % (pool["mood"], sum(hues) / len(hues), sum(sats) / len(sats), pool["colours"][:2])
    )
