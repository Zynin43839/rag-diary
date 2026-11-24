# -*- coding: utf-8 -*-
"""Mutation test for design-notes/check_thai_source.py.

Writes one file containing U+FFFD into the scanned tree, runs the checker, and
asserts that it reports FAIL, then removes the probe. A checker that cannot fail
proves nothing.
"""
import io
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROBE = os.path.join(ROOT, "frontend", "src", "__mutation_probe.ts")

io.open(PROBE, "w", encoding="utf-8", newline="").write(
    'export const probe = "\ufffd";\n'
)
print("probe written:", os.path.relpath(PROBE, ROOT))

result = subprocess.run(
    [sys.executable, os.path.join(ROOT, "design-notes", "check_thai_source.py"), "--quiet"],
    capture_output=True,
    text=True,
    encoding="utf-8",
)
print(result.stdout.strip().split("\n")[-1] if result.stdout.strip() else "(no output)")
print("exit code with probe:", result.returncode)

os.remove(PROBE)
print("probe removed")

clean = subprocess.run(
    [sys.executable, os.path.join(ROOT, "design-notes", "check_thai_source.py"), "--quiet"],
    capture_output=True,
    text=True,
    encoding="utf-8",
)
print("exit code without probe:", clean.returncode)

ok = result.returncode == 1 and clean.returncode == 0
print("RESULT: %s" % ("PASS - the checker discriminates" if ok else "FAIL - the checker does not discriminate"))
sys.exit(0 if ok else 1)
