# -*- coding: utf-8 -*-
"""Embed paper.jpg as a module so the function always ships it.

A path built at run time cannot be traced by the bundler: on Vercel the file was
missing and every entry was painted on a flat sheet (verified in the function log on
26 Nov). A module import is always bundled. Run this after changing paper.jpg:

    python design-notes/emit_paper.py
"""
import base64
import hashlib
import io
import os
import textwrap

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCE = os.path.join(ROOT, "server", "src", "lib", "image", "paper.jpg")
TARGET = os.path.join(ROOT, "server", "src", "lib", "image", "paper.data.ts")
CHUNK = 180

raw = io.open(SOURCE, "rb").read()
encoded = base64.b64encode(raw).decode("ascii")
chunks = textwrap.wrap(encoded, CHUNK, break_on_hyphens=False)

parts = ",\n".join('  "%s"' % chunk for chunk in chunks)
text = (
    "// Generated from server/src/lib/image/paper.jpg by design-notes/emit_paper.py.\n"
    "// Do not edit by hand. The texture is embedded because a path built at run time\n"
    "// is not traced into the function bundle, which left production painting on a\n"
    "// flat sheet.\n"
    "\n"
    "export const PAPER_JPEG_BASE64 = [\n%s,\n].join(\"\");\n" % parts
)
io.open(TARGET, "w", encoding="utf-8", newline="\n").write(text)

check = base64.b64decode(encoded)
print("source bytes:", len(raw))
print("base64 chars:", len(encoded), "| chunks:", len(chunks))
print("module bytes:", len(text.encode("utf-8")))
print("sha256 source :", hashlib.sha256(raw).hexdigest()[:16])
print("sha256 decoded:", hashlib.sha256(check).hexdigest()[:16])
print("round trip ok:", raw == check)
