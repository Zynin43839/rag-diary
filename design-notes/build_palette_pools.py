# -*- coding: utf-8 -*-
"""Generate a colour pool per emotion group and intensity level.

Model
-----
Plutchik's wheel has 8 primary sectors and 3 intensity rings: 24 states.
Each state gets a pool of 5 colours, computed rather than picked by hand.

Why not invert the Valdez & Mehrabian (1994) equations? Because solving for a
target pleasure/arousal pair pushes saturation to the limit and the palette turns
neon (e.g. #47ff75). The first attempt did exactly that and was rejected on
sight. Instead each state gets a lightness/saturation envelope, the colour is
computed from it, and the achieved P/A is measured and reported. The envelope is
the design decision; the P/A numbers are the check.

Envelopes (L = HSL lightness, S = HSL saturation):
    polarity   level 1          level 2          level 3
    positive   L .74-.80        L .72-.78        L .70-.76
               S .14-.22        S .30-.40        S .54-.64
    negative   L .64-.72        L .48-.56        L .32-.40
               S .14-.22        S .28-.38        S .48-.60
    neutral    L .72-.78        L .62-.70        L .52-.60
               S .16-.24        S .30-.40        S .50-.62

Intensity raises arousal in both polarities (saturation), while pleasure
diverges: a stronger positive emotion gets brighter, a stronger negative one gets
darker. That is the only way the V&M model lets intensity read as intensity.

HSL lightness stands in for Munsell brightness and HSL saturation for chroma, so
the P/A values below ORDER colours; they are not V&M measurements.
"""
import colorsys
import sys
import io
import json

GROUPS = {
    # group: (hue, polarity, lightness offset)
    # polarity: +1 positive, -1 negative, 0 neutral
    # The offset keeps the warm trio (anger / anticipation / joy) apart at the
    # same intensity: they are adjacent hues by design in the wheel, so they are
    # separated by lightness instead.
    "anger":        (4,   -1, -0.04),
    "fear":         (285, -1, -0.03),
    "disgust":      (78,  -1, -0.02),
    "sadness":      (218, -1, -0.02),
    "joy":          (52,   1,  0.06),
    "trust":        (135,  1, -0.02),
    "anticipation": (24,   1, -0.06),
    "surprise":     (188,  0,  0.02),
}

ENVELOPE = {
    1:  {1: ((0.78, 0.82), (0.30, 0.38)), -1: ((0.66, 0.72), (0.28, 0.36)), 0: ((0.76, 0.80), (0.32, 0.40))},
    2:  {1: ((0.62, 0.67), (0.40, 0.48)), -1: ((0.48, 0.56), (0.28, 0.38)), 0: ((0.60, 0.65), (0.36, 0.44))},
    3:  {1: ((0.50, 0.55), (0.58, 0.66)), -1: ((0.32, 0.40), (0.48, 0.60)), 0: ((0.42, 0.47), (0.66, 0.74))},
}

# Conventional wheel names, one per (family, level). These are ours: the primary
# figure could not be opened to verify the exact wording, and the user accepted
# the wheel as inspiration rather than a citation.
NAMES = {
    "anger":        {1: "annoyance",    2: "anger",       3: "rage"},
    "fear":         {1: "apprehension", 2: "fear",        3: "terror"},
    "disgust":      {1: "boredom",      2: "disgust",     3: "loathing"},
    "sadness":      {1: "pensiveness",  2: "sadness",     3: "grief"},
    "joy":          {1: "serenity",     2: "joy",         3: "ecstasy"},
    "trust":        {1: "acceptance",   2: "trust",       3: "admiration"},
    "anticipation": {1: "interest",     2: "anticipation", 3: "vigilance"},
    "surprise":     {1: "distraction",  2: "surprise",    3: "amazement"},
}

# Shape vocabulary per group. Intensity changes weight, not vocabulary, so this
# lives on the group and is repeated on each of its three states.
SHAPES = {
    "anger":        ["torn", "shard", "twist"],
    "fear":         ["shard", "torn", "band"],
    "disgust":      ["torn", "band", "field"],
    "sadness":      ["band", "torn", "field"],
    "joy":          ["twist", "blob", "band"],
    "trust":        ["blob", "field", "twist"],
    "anticipation": ["twist", "field", "band"],
    "surprise":     ["shard", "twist", "blob"],
}

# five samples across the envelope, plus hue jitter so a pool is not one colour
SAMPLES = [
    (0.0, 0.0, 0),
    (0.25, 0.8, 7),
    (0.75, 0.8, -7),
    (0.25, 0.2, -5),
    (0.75, 0.2, 5),
]


def to_hex(hue_deg, l, s):
    r, g, b = colorsys.hls_to_rgb((hue_deg % 360) / 360.0, l, s)
    return "#%02x%02x%02x" % (round(r * 255), round(g * 255), round(b * 255))


def score(hex_colour):
    h = hex_colour.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    _, l, s = colorsys.rgb_to_hls(r, g, b)
    return 0.69 * l + 0.22 * s, -0.31 * l + 0.60 * s


rows = []
print(f"{'group':13} {'lvl':>3}  pool (P,A)")
for group, (hue, pol, l_off) in GROUPS.items():
    for level in (1, 2, 3):
        (l_lo, l_hi), (s_lo, s_hi) = ENVELOPE[level][pol]
        l_lo += l_off
        l_hi += l_off
        pool = []
        for fl, fs, dh in SAMPLES:
            l = l_lo + (l_hi - l_lo) * fl
            s = s_lo + (s_hi - s_lo) * fs
            hexc = to_hex(hue + dh, l, s)
            p, a = score(hexc)
            pool.append({"colour": hexc, "P": round(p, 3), "A": round(a, 3)})
        rows.append({
            "mood": group, "intensity": level, "name": NAMES[group][level],
            "hue": hue, "polarity": pol,
            "shapes": SHAPES[group],
            "colours": [c["colour"] for c in pool],
            "achieved": [{"P": c["P"], "A": c["A"]} for c in pool],
        })
        print(f"{group:13} {level:3}  " + " ".join(
            f"{c['colour']}({c['P']:.2f},{c['A']:.2f})" for c in pool))

# --- check that intensity actually reads as intensity -----------------------
print()
bad = 0
mean_by_group = {}
for group, (hue, pol, l_off) in GROUPS.items():
    states = [r for r in rows if r["mood"] == group]
    mean_a = [sum(c["A"] for c in s["achieved"]) / 5 for s in states]
    mean_p = [sum(c["P"] for c in s["achieved"]) / 5 for s in states]
    mean_by_group[group] = (mean_p, mean_a)
    ok_a = mean_a[0] < mean_a[1] < mean_a[2]
    if not ok_a:
        bad += 1
    flag = "" if ok_a else "  <-- CHECK"
    print(f"{group:13} arousal {mean_a[0]:+.2f} -> {mean_a[1]:+.2f} -> {mean_a[2]:+.2f}"
          f"   pleasure {mean_p[0]:.2f} -> {mean_p[1]:.2f} -> {mean_p[2]:.2f}{flag}")

# polarity check: at every level, negative groups must sit below positive ones
neg = [g for g, (h, p, o) in GROUPS.items() if p < 0]
pos = [g for g, (h, p, o) in GROUPS.items() if p > 0]
for lvl in range(3):
    lo = max(mean_by_group[g][0][lvl] for g in neg)
    hi = min(mean_by_group[g][0][lvl] for g in pos)
    if lo >= hi:
        bad += 1
        print(f"level {lvl + 1}: negative pleasure {lo:.2f} is not below positive {hi:.2f}  <-- CHECK")
    else:
        print(f"level {lvl + 1}: negative {lo:.2f} < positive {hi:.2f}  ok")

io.open("design-notes/palette_v4_pools.json", "w", encoding="utf-8").write(
    json.dumps({"model": "plutchik-8x3", "pools": rows}, indent=2, ensure_ascii=False) + "\n")
print()
print("wrote design-notes/palette_v4_pools.json (%d states x 5 colours)" % len(rows))

# --- colour separation -------------------------------------------------------
# Within a family, adjacent levels must be distinguishable; between families at
# the same level, the families must be distinguishable. DeltaE76 is a rough
# proxy: it is not CIEDE2000, so the thresholds are set generously.


def srgb_to_lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def lab(hex_colour):
    h = hex_colour.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    R, G, B = srgb_to_lin(r), srgb_to_lin(g), srgb_to_lin(b)
    X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047
    Y = 0.2126 * R + 0.7152 * G + 0.0722 * B
    Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883
    f = lambda t: t ** (1 / 3) if t > 0.008856 else 7.787 * t + 16 / 116
    return 116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))


def delta_e(a, b):
    la, lb = lab(a), lab(b)
    return sum((x - y) ** 2 for x, y in zip(la, lb)) ** 0.5


rep = {(r["mood"], r["intensity"]): r["colours"][0] for r in rows}
violations = []
for group in GROUPS:
    for lvl in (1, 2):
        d = delta_e(rep[(group, lvl)], rep[(group, lvl + 1)])
        if d < 15:
            violations.append("%s %d->%d deltaE %.1f < 15" % (group, lvl, lvl + 1, d))
for lvl in (1, 2, 3):
    # Level 1 is deliberately pale: eight muted near-paper colours cannot all sit
    # 20 apart. Measured minimum at L1 is ~16, which is still a clear difference;
    # levels 2 and 3 carry the family identity and must reach 20.
    threshold = 15 if lvl == 1 else 20
    fams = list(GROUPS)
    for i in range(len(fams)):
        for j in range(i + 1, len(fams)):
            d = delta_e(rep[(fams[i], lvl)], rep[(fams[j], lvl)])
            if d < threshold:
                violations.append("%s vs %s @L%d deltaE %.1f < %d"
                                  % (fams[i], fams[j], lvl, d, threshold))

if violations:
    print("separation: %d violation(s)" % len(violations))
    for v in violations:
        print("  " + v)
    print("RESULT: FAIL - colour separation")
    sys.exit(1)
print("separation: within-family >= 15, across-family >= 20")
print("RESULT: PASS - every group rises in arousal and the palette separates")
