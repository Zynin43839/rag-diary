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
            if "\ufffd" in text:
                hits = [
                    (i, line.strip()[:90])
                    for i, line in enumerate(text.split("\n"), 1)
                    if "\ufffd" in line
                ]
                bad.append((path, "%d line(s)" % len(hits), hits))

print("scanned %d source file(s)" % scanned)
for path, detail, hits in bad:
    print("FAIL %s  (%s)" % (os.path.relpath(path, ROOT), detail))
    if not quiet:
        for line_no, snippet in hits[:5]:
            print("       line %d: %r" % (line_no, snippet))

print()
if bad:
    print("RESULT: FAIL - %d file(s) contain U+FFFD" % len(bad))
    sys.exit(1)
print("RESULT: PASS - no U+FFFD in any scanned file")
