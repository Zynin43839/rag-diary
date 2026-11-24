# -*- coding: utf-8 -*-
"""Test candidate replacements for growth and the three inactive moods.

Same approximation as score_palette.py: HSL lightness stands in for Munsell
brightness and HSL saturation for chroma, so the numbers ORDER colours; they are
not measured V&M values.
"""
import colorsys


def score(hex_colour):
    h = hex_colour.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    _, l, s = colorsys.rgb_to_hls(r, g, b)
    return 0.69 * l + 0.22 * s, -0.31 * l + 0.60 * s


CANDIDATES = {
    "growth (current)": "#5e8547",
    "growth a": "#6f9c4e",
    "growth b": "#7fae5a",
    "growth c": "#8cbf63",
    "growth d": "#79a855",
    "fear (current)": "#2b2b33",
    "fear a": "#33203a",
    "fear b": "#3a1f2b",
    "fear c": "#2f2233",
    "surprise (current)": "#e8c547",
    "surprise a": "#f5c518",
    "surprise b": "#f2c81e",
    "disgust (current)": "#6b6b3a",
    "disgust a": "#6f6a2e",
    "disgust b": "#5c5a2b",
}

print(f"{'candidate':20} {'hex':9} {'P':>6} {'A':>6}")
for name, hx in CANDIDATES.items():
    p, a = score(hx)
    print(f"{name:20} {hx:9} {p:6.3f} {a:6.3f}")

print()
print("reference points from the current six")
for name, hx in [("rain", "#4a6478"), ("conflict", "#8a2b21"), ("empty", "#c3b9a4"),
                 ("warmth", "#d9bf9a"), ("wins", "#c88a1c")]:
    p, a = score(hx)
    print(f"{name:20} {hx:9} {p:6.3f} {a:6.3f}")
