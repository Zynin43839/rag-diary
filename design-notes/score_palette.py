# -*- coding: utf-8 -*-
"""Score candidate palette colours on the Valdez & Mehrabian (1994) axes.

Their regressions over standardized Munsell brightness (B) and saturation (S):

    Pleasure  = 0.69 B + 0.22 S
    Arousal   = -0.31 B + 0.60 S
    Dominance = -0.76 B + 0.32 S

We only have sRGB, so HSL lightness stands in for brightness and HSL saturation
for chroma. That is an APPROXIMATION, not their measurement: the numbers below
are used to ORDER colours, never to claim a measured value.
"""
import colorsys


def score(hex_colour):
    h = hex_colour.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    hh, ll, ss = colorsys.rgb_to_hls(r, g, b)
    pleasure = 0.69 * ll + 0.22 * ss
    arousal = -0.31 * ll + 0.60 * ss
    dominance = -0.76 * ll + 0.32 * ss
    return dict(hue=hh * 360, L=ll, S=ss, P=pleasure, A=arousal, D=dominance)


CURRENT = [
    ("rain", "#4a6478", "sadness: low P, low A"),
    ("warmth", "#d9bf9a", "contentment: high P, low A"),
    ("wins", "#c88a1c", "joy/pride: high P, high A"),
    ("growth", "#5e8547", "anticipation: mid P, mid A"),
    ("empty", "#c3b9a4", "neutral: mid P, lowest A"),
    ("conflict", "#8a2b21", "anger: low P, high A"),
]

PROPOSED = [
    ("fear", "#2b2b33", "fear: lowest P, high A"),
    ("surprise", "#e8c547", "surprise: mid P, highest A"),
    ("disgust", "#6b6b3a", "disgust: low P, mid A"),
]

print("current six")
print(f"{'mood':9} {'hex':9} {'H':>6} {'L':>6} {'S':>6} {'P':>6} {'A':>6} {'D':>6}  intent")
for name, hx, intent in CURRENT:
    s = score(hx)
    print(f"{name:9} {hx:9} {s['hue']:6.1f} {s['L']:6.3f} {s['S']:6.3f} "
          f"{s['P']:6.3f} {s['A']:6.3f} {s['D']:6.3f}  {intent}")

print()
print("candidates for the three missing Plutchik primaries")
print(f"{'mood':9} {'hex':9} {'H':>6} {'L':>6} {'S':>6} {'P':>6} {'A':>6} {'D':>6}  intent")
for name, hx, intent in PROPOSED:
    s = score(hx)
    print(f"{name:9} {hx:9} {s['hue']:6.1f} {s['L']:6.3f} {s['S']:6.3f} "
          f"{s['P']:6.3f} {s['A']:6.3f} {s['D']:6.3f}  {intent}")

print()
print("ordering check on the current six")
rows = sorted(((score(hx)["P"], name) for name, hx, _ in CURRENT), reverse=True)
print("  pleasure high -> low:", ", ".join(f"{n} {p:.2f}" for p, n in rows))
rows = sorted(((score(hx)["A"], name) for name, hx, _ in CURRENT), reverse=True)
print("  arousal  high -> low:", ", ".join(f"{n} {a:.2f}" for a, n in rows))
