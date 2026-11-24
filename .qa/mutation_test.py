"""Mutation test for the three doc checks added on 14 Nov 2026.

A gate entry that cannot fail proves nothing. This reads the real files, applies
one deliberate mutation to the text in memory, and confirms the same regexes the
checklist uses would reject the mutated version. The files on disk are not
touched.
"""
import io
import json
import re
import sys

cfg = json.load(io.open(".qa/checklist.json", encoding="utf-8"))
docs = {d["name"]: d for d in cfg["docs"]}

CASES = [
    # (doc name, find, replace, why, replace_all)
    ("Mood palette migration", "image_plan      jsonb", "image_plan      vector(1536)",
     "plan stored as pgvector instead of jsonb", False),
    ("Mood palette migration", "create table if not exists public.mood_palettes",
     "create table public.mood_palettes", "not idempotent", False),
    # D1b appears several times in the spec, so a single replacement would still
    # leave the string present and the check would pass for the wrong reason.
    ("Image method spec", "D1b", "D1a", "wrong seed decision recorded", True),
    ("Peer review register", "Status values: open / answered / closed",
     "Status values: open", "status legend removed", False),
]


def evaluate(doc, text):
    must_bad = [x for x in doc.get("must") or [] if x not in text]
    regex_bad = [p for p in doc.get("must_regex") or [] if not re.search(p, text)]
    forbid_bad = [p for p in doc.get("forbid_regex") or [] if re.search(p, text)]
    return must_bad, regex_bad, forbid_bad


failures = 0
for name, find, replace, why, replace_all in CASES:
    doc = docs[name]
    text = io.open(doc["path"], encoding="utf-8").read()
    before = evaluate(doc, text)
    if any(before):
        print(f"SETUP FAIL  {name}: the real file already fails {before}")
        failures += 1
        continue
    if find not in text:
        print(f"SETUP FAIL  {name}: '{find}' not found, mutation cannot be applied")
        failures += 1
        continue
    mutated = text.replace(find, replace) if replace_all else text.replace(find, replace, 1)
    after = evaluate(doc, mutated)
    if not any(after):
        print(f"FAIL  {name}: mutation '{why}' went undetected")
        failures += 1
    else:
        detail = [x for group in after for x in group]
        print(f"OK    {name}: detected '{why}' -> {detail}")

print()
print("RESULT: PASS - every mutation was caught" if failures == 0
      else f"RESULT: FAIL - {failures} problem(s)")
sys.exit(0 if failures == 0 else 1)
