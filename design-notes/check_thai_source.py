# -*- coding: utf-8 -*-
"""Fail if any source file contains U+FFFD (the replacement character).

U+FFFD is the only reliable corruption signal: a Thai string that was mangled
through the wrong codec shows up as one or more U+FFFD, while console output can
look broken even when the file on disk is fine. `fix_mojibake.py` covers the
markdown docs; this covers the code, where Thai lives in JSX and i18n tables.

Run: python design-notes/check_thai_source.py [--quiet]
Exit 0 = clean, 1 = at least one file contains U+FFFD.
"""
import io
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

SCAN = [
    ("frontend/app", (".tsx", ".ts", ".css")),
    ("frontend/src", (".tsx", ".ts", ".css")),
    ("frontend/tests", (".tsx", ".ts")),
    ("server/src", (".ts",)),
    ("server/scripts", (".ts",)),
]

SKIP_DIRS = {"node_modules", ".next", ".git", "test-results", "playwright-report"}

# A double-encoded character (utf-8 bytes read as cp1252) contains no U+FFFD, so
# the replacement-character test above does not see it. Build the map from the
# characters themselves, the same way fix_mojibake.py does for the docs.
TARGETS = (
    "\u2500\u2502\u250c\u2510\u2514\u2518\u251c\u2524\u252c\u2534\u253c"
    "\u2014\u2013\u2018\u2019\u201c\u201d\u2026\u00a0"
    "\u2022\u00b7\u2192\u2190\u2713\u2717\u00d7"
    "\u0e01\u0e02\u0e03\u0e04\u0e07\u0e0a\u0e0d\u0e11\u0e19\u0e1b\u0e1f\u0e23\u0e25\u0e27\u0e2a\u0e2b\u0e2d"
)
MOJIBAKE = {}
for _ch in TARGETS:
    try:
        _broken = _ch.encode("utf-8").decode("cp1252")
    except UnicodeDecodeError:
        continue
    if _broken != _ch and len(_broken) > 1:
        MOJIBAKE[_broken] = _ch

quiet = "--quiet" in sys.argv
bad = []
scanned = 0

for rel, exts in SCAN:
    base = os.path.join(ROOT, rel)
    for dirpath, dirnames, filenames in os.walk(base):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for name in filenames:
            if not name.endswith(exts):
                continue
            path = os.path.join(dirpath, name)
            try:
                text = io.open(path, encoding="utf-8").read()
            except UnicodeDecodeError:
                bad.append((path, "not valid UTF-8", []))
                continue
            scanned += 1
            hits = [
                (i, line.strip()[:90])
                for i, line in enumerate(text.split("\n"), 1)
                if "\ufffd" in line or any(seq in line for seq in MOJIBAKE)
            ]
            if hits:
                bad.append((path, "%d line(s)" % len(hits), hits))

print("scanned %d source file(s)" % scanned)
for path, detail, hits in bad:
    print("FAIL %s  (%s)" % (os.path.relpath(path, ROOT), detail))
    if not quiet:
        for line_no, snippet in hits[:5]:
            print("       line %d: %r" % (line_no, snippet))

print()
if bad:
    print("RESULT: FAIL - %d file(s) contain U+FFFD or mojibake" % len(bad))
    sys.exit(1)
print("RESULT: PASS - no U+FFFD and no mojibake in any scanned file")
