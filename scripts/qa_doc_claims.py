# -*- coding: utf-8 -*-
"""Compare every stated count in the documents with the count derived from its source.

Only patterns that name the object are used; generic words such as "รายการ" are left out,
because they match prose about entries, limits and choices rather than a register.
"""
import glob
import io
import sys
import os
import re

ROOT = r"C:\Users\TEEREDCOM\Desktop\Learning\Code-along\RAG-Diary"
DOCS = os.path.join(ROOT, "docs")


def read(*parts):
    return io.open(os.path.join(*parts), encoding="utf-8").read()


def count(text, pattern):
    return len(re.findall(pattern, text, flags=re.M))


def section(text, start, end):
    return text[text.index(start): text.index(end)]


srs = read(DOCS, "02-requirements", "SRS.md")
fr = count(srs, r"^### FR-\d{2} ") - count(srs, r"^### FR-\d{2} .*วางแผน v2\.0")
us = count(read(DOCS, "02-requirements", "USER-STORIES.md"), r"^### US-\d{2}")
br = count(read(DOCS, "02-requirements", "BUSINESS-RULES.md"), r"^\| BR-\d{2} ")
uc = count(read(DOCS, "02-requirements", "USE-CASES.md"), r"^### UC-\d{2}")
adr = count(read(DOCS, "04-design", "ADR.md"), r"^## \d+\. ADR-\d{2}")
risk_doc = read(DOCS, "05-quality", "RISK-REGISTER.md")
risk = count(section(risk_doc, "## 4.", "## 5."), r"^\| R-\d{2} \|")
tc = count(read(DOCS, "05-quality", "TEST-PLAN.md"), r"^\| TC-\d{2} ")
cr = count(read(DOCS, "06-delivery", "CHANGE-REQUEST-LOG.md"), r"^\| CR-\d{2} \|")
wire = count(read(DOCS, "04-design", "UI-WIREFRAMES.md"), r"^### 6\.\d")
api = count(read(DOCS, "04-design", "API-CONTRACT.md"), r"^\|\s*\d+\s*\|\s*(?:GET|POST|PATCH|PUT|DELETE)\s*\|")
stake_doc = read(DOCS, "01-discovery", "STAKEHOLDER-MATRIX.md")
stake = count(section(stake_doc, "## 3.", "## 4."), r"^\| SH-\d{2} \|")

EXPECT = {
    "risks": (risk, r"(\d+)\s*(?:ความเสี่ยง|risks?)\b"),
    "adr": (adr, r"(\d+)\s*(?:การตัดสินใจ|architecture decisions?|ADRs?)\b"),
    "stories": (us, r"(\d+)\s*(?:เรื่องราวผู้ใช้|user stories|stories)\b"),
    "test cases": (tc, r"(\d+)\s*(?:กรณีทดสอบ|test cases?)\b"),
    "change requests": (cr, r"(\d+)\s*(?:คำขอจริง|real requests|change requests?)\b"),
    "endpoints": (api, r"(?:มี|รวม|ทั้ง)\s*(\d+)\s*ปลายทาง|(\d+)\s+endpoints?\b"),
    "wireframes": (wire, r"(\d+)\s*(?:หน้าจอ|screens?|wireframes?)\b"),
    "use cases": (uc, r"(\d+)\s*(?:กรณีใช้งาน|use cases?)\b"),
    "business rules": (br, r"(\d+)\s*(?:กฎธุรกิจ|business rules?)\b"),
    "documents": (25, r"(\d+)\s*(?:เอกสาร|documents)\b"),
    "stakeholders": (stake, r"(\d+)\s*(?:ผู้มีส่วนได้เสีย|stakeholders?)\b"),
    "functional requirements": (fr, r"(\d+)\s*(?:ความต้องการเชิงหน้าที่|functional requirements|FRs?)\b"),
}

SKIP = {"DOCUMENT-PLAN.md", "README.md"}
hits = []
for path in glob.glob(os.path.join(DOCS, "**", "*.md"), recursive=True):
    if os.sep + "assets" + os.sep in path or os.path.basename(path) in SKIP:
        continue
    text = io.open(path, encoding="utf-8").read()
    for number, line in enumerate(text.split("\n"), 1):
        for label, (expected, pattern) in EXPECT.items():
            for match in re.finditer(pattern, line, flags=re.I):
                stated = int(next(group for group in match.groups() if group))
                if stated != expected:
                    hits.append((os.path.relpath(path, ROOT), number, label, stated, expected, line.strip()[:110]))

for hit in hits:
    print(f"{hit[0]}:{hit[1]} | {hit[2]}: says {hit[3]}, source {hit[4]} | {hit[5]}")
print("mismatches:", len(hits))
sys.exit(1 if hits else 0)
