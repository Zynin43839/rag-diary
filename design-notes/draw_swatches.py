# -*- coding: utf-8 -*-
"""Swatch sheet: 8 groups x 3 intensity levels x 5 colours."""
import io
import json
from PIL import Image, ImageDraw, ImageFont

data = json.load(io.open("design-notes/palette_v3_pools.json", encoding="utf-8"))
pools = data["pools"]

GROUPS = ["anger", "fear", "disgust", "sadness", "joy", "trust", "anticipation", "surprise"]
LEVELS = {1: "1 weak", 2: "2 moderate", 3: "3 strong"}

SW, SH, GAP = 78, 78, 8
LABEL_W = 230
HEADER = 40
ROWS = len(GROUPS) * 3

W = LABEL_W + 5 * (SW + GAP) + 40
H = HEADER + ROWS * (SH + GAP) + 20

img = Image.new("RGB", (W, H), (250, 247, 242))
d = ImageDraw.Draw(img)
font = ImageFont.truetype("C:/Windows/Fonts/consola.ttf", 14)
font_b = ImageFont.truetype("C:/Windows/Fonts/consolab.ttf", 15)

d.text((LABEL_W, 12), "pool of 5 colours per state", font=font_b, fill=(30, 28, 26))

r = 0
for g in GROUPS:
    for lvl in (1, 2, 3):
        row = next(p for p in pools if p["mood"] == g and p["intensity"] == lvl)
        y = HEADER + r * (SH + GAP)
        if lvl == 1:
            d.text((14, y + SH // 2 - 8), g, font=font_b, fill=(30, 28, 26))
        d.text((LABEL_W - 110, y + SH // 2 - 7), LEVELS[lvl], font=font, fill=(110, 104, 96))
        for i, c in enumerate(row["colours"]):
            x = LABEL_W + i * (SW + GAP)
            d.rectangle([x, y, x + SW, y + SH], fill=tuple(int(c[i2:i2 + 2], 16) for i2 in (1, 3, 5)))
            d.text((x + 3, y + SH - 16), c, font=font, fill=(255, 255, 255) if lvl >= 2 else (60, 56, 50))
        r += 1

out = "design-notes/palette_v3_swatches.png"
img.save(out)
print("saved", out, img.size)
