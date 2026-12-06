# -*- coding: utf-8 -*-
"""Referential integrity across the document set.

Every identifier a document mentions must exist in the register that defines it, and every
relative link must resolve. Historical documents are excluded; a reference in a current
document to a requirement or test that no longer exists is a defect.
"""
import glob
import io
import os
import re
import sys

ROOT = r"C:\Users\TEEREDCOM\Desktop\Learning\Code-along\RAG-Diary"
DOCS = os.path.join(ROOT, "docs")


def read(*parts):
    return io.open(os.path.join(*parts), encoding="utf-8").read()


def ids(text, pattern):
    return set(re.findall(pattern, text, flags=re.M))


defined = {
    "FR": ids(read(DOCS, "02-requirements", "SRS.md"), r"^### (FR-\d{2}) "),
    "NFR": ids(read(DOCS, "05-quality", "NFR-SPEC.md"), r"^### 5\.\d+ (NFR-\d{2})"),
    "UC": ids(read(DOCS, "02-requirements", "USE-CASES.md"), r"^### (UC-\d{2})"),
    "US": ids(read(DOCS, "02-requirements", "USER-STORIES.md"), r"^### (US-\d{2})"),
    "BR": ids(read(DOCS, "02-requirements", "BUSINESS-RULES.md"), r"^\| (BR-\d{2}) "),
    "TC": ids(read(DOCS, "05-quality", "TEST-PLAN.md"), r"^\| (TC-\d{2}) "),
    "UAT": ids(read(DOCS, "05-quality", "UAT.md"), r"^\| (UAT-\d{2}) "),
    "CR": ids(read(DOCS, "06-delivery", "CHANGE-REQUEST-LOG.md"), r"^\| (CR-\d{2}) "),
    "ADR": ids(read(DOCS, "04-design", "ADR.md"), r"^## \d+\. (ADR-\d{2})"),
    "SH": ids(read(DOCS, "01-discovery", "STAKEHOLDER-MATRIX.md"), r"^\| (SH-\d{2}) "),
    "GAP": set(re.findall(r"(GAP-\d{2})", read(DOCS, "01-discovery", "AS-IS-TO-BE.md"))),
    "PP": set(re.findall(r"(PP-\d{2})", read(DOCS, "01-discovery", "AS-IS-TO-BE.md"))),
    "IS": ids(read(DOCS, "01-discovery", "PRODUCT-BRIEF.md"), r"^\| (IS-\d{2}) "),
    "OS": ids(read(DOCS, "01-discovery", "PRODUCT-BRIEF.md"), r"^\| (OS-\d{2}) "),
    "D": {f"D-{i:02d}" for i in range(25)},
}
risk_doc = read(DOCS, "05-quality", "RISK-REGISTER.md")
defined["R"] = ids(risk_doc[risk_doc.index("## 4."):risk_doc.index("## 5.")], r"^\| (R-\d{2}) \|")

pattern = re.compile(r"(?<![A-Za-z])(FR|NFR|UC|US|BR|TC|UAT|CR|ADR|R|SH|GAP|PP|IS|OS|D)-(\d{2})\b")
SKIP = {"DOCUMENT-PLAN.md"}
bad_refs = []
bad_links = []
for path in glob.glob(os.path.join(DOCS, "**", "*.md"), recursive=True):
    if os.sep + "assets" + os.sep in path or os.path.basename(path) in SKIP:
        continue
    text = io.open(path, encoding="utf-8").read()
    rel = os.path.relpath(path, ROOT)
    for number, line in enumerate(text.split("\n"), 1):
        for match in pattern.finditer(line):
            prefix, digits = match.group(1), match.group(2)
            full = f"{prefix}-{digits}"
            if full not in defined[prefix]:
                bad_refs.append((rel, number, full))
    for link in re.findall(r"\]\(([^)]+)\)", text):
        target = link.split("#")[0]
        if not target or target.startswith(("http", "mailto", "#")):
            continue
        resolved = os.path.normpath(os.path.join(os.path.dirname(path), target))
        if not os.path.exists(resolved):
            bad_links.append((rel, link))

for rel, number, full in bad_refs:
    print(f"undefined reference | {rel}:{number} -> {full}")
for rel, link in bad_links:
    print(f"broken link | {rel} -> {link}")
print(f"undefined references: {len(bad_refs)} | broken links: {len(bad_links)}")
sys.exit(1 if (bad_refs or bad_links) else 0)
