# -*- coding: utf-8 -*-
"""Repair cp1252-as-utf8 mojibake in the markdown docs.

The first version only knew about dashes and quotes. A later edit through
PowerShell also corrupted the box-drawing characters in the folder tree
(U+251C became the three characters a-circumflex, right double quote, oe), which
the checker did not look for, so it reported "clean" on a damaged file.

This version builds the map from the characters themselves: take the intended
character, encode it as UTF-8, decode those bytes as cp1252, and that is what the
corruption looks like. Only characters whose bytes are all defined in cp1252 are
included.
"""
import io
import sys

FILES = [
    "design-notes/IMAGE-METHOD.md",
    "design-notes/EMOTION-PALETTE-RESEARCH.md",
    "SESSION_HANDOFF.md",
    "AGENTS_HUB.md",
    ".qa/PEER_REVIEW.md",
    ".qa/SECURITY.md",
    ".qa/PERFORMANCE.md",
    ".qa/ACCESSIBILITY.md",
    ".qa/TESTING.md",
    ".qa/DEPLOYMENT.md",
    "README.md",
    "server/migrations/README.md",
    "server/SUPABASE-SETUP.md",
    "frontend/app/privacy/page.tsx",
    "frontend/app/(auth)/forgot-password/page.tsx",
    "frontend/app/(auth)/reset-password/page.tsx",
]

# Characters that legitimately appear in these docs.
TARGETS = (
    "\u2500\u2502\u250c\u2510\u2514\u2518\u251c\u2524\u252c\u2534\u253c"  # box drawing
    "\u2014\u2013\u2018\u2019\u201c\u201d\u2026\u00a0"                     # dashes, quotes, ellipsis, nbsp
    "\u2022\u00b7\u2192\u2190\u2713\u2717\u00d7"                          # bullets, arrows, marks
)


def build_map():
    mapping = {}
    for ch in TARGETS:
        try:
            broken = ch.encode("utf-8").decode("cp1252")
        except UnicodeDecodeError:
            continue
        if broken != ch:
            mapping[broken] = ch
    return mapping


FIXES = build_map()

check_only = "--check" in sys.argv
total = 0
bad = 0

for path in FILES:
    text = io.open(path, encoding="utf-8").read()
    counts = {k: text.count(k) for k in FIXES if text.count(k)}
    if not counts:
        print("%-42s clean" % path)
        continue
    fixed = text
    for seq, rep in FIXES.items():
        fixed = fixed.replace(seq, rep)
    remaining = sum(fixed.count(k) for k in FIXES)
    total += sum(counts.values())
    shown = ", ".join("%r x%d" % (k, v) for k, v in list(counts.items())[:4])
    print("%-42s %s" % (path, shown))
    if remaining:
        print("  RESULT: FAIL - %d sequence(s) left" % remaining)
        bad += 1
        continue
    if check_only:
        print("  RESULT: FAIL - mojibake present; run without --check")
        bad += 1
        continue
    io.open(path, "w", encoding="utf-8", newline="").write(fixed)
    print("  repaired")

print()
if check_only:
    print("RESULT: %s" % ("PASS - no mojibake" if bad == 0 else "FAIL - %d file(s)" % bad))
    sys.exit(0 if bad == 0 else 1)

print("repaired %d sequence(s)" % total)
print("RESULT: %s" % ("PASS" if bad == 0 else "FAIL"))
sys.exit(0 if bad == 0 else 1)

