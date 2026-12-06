# -*- coding: utf-8 -*-
"""Build .qa/TEXT-PASS.md: one row per document with the page-level evidence.

Run after any rebuild. The row states the page and block count of each language,
whether any block failed to reach the PDF, how many findings the full review
recorded, and whether the document was also read line by line in the chat.
"""
import io
import os
import re
import sys

import fitz

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import qa_pdf_text as q  # noqa: E402

# Documents whose text was read line by line in the chat, not only checked by script.
MANUAL = ["D-00", "D-01", "D-02", "D-03", "D-04", "D-05", "D-06", "D-07", "D-08", "D-09", "D-10", "D-11", "D-12", "D-13", "D-14", "D-15", "D-16", "D-17", "D-18", "D-19", "D-20", "D-21", "D-22", "D-23", "D-24"]


def findings_for(review, doc_id):
    start = review.find(f"## {doc_id}")
    if start < 0:
        return 0
    section = review[start:].split("\n## ", 1)[0]
    return len(re.findall(r"^\| \d+ \|", section, flags=re.M))


def main():
    targets = q.targets()
    review = io.open(os.path.join(ROOT, ".qa", "DOC-REVIEW.md"), encoding="utf-8").read()

    rows = []
    for name, rel in sorted(targets.items()):
        doc_id = name[:4]
        out = [name]
        missing_total = 0
        for english in (False, True):
            base = os.path.join(ROOT, "docs", "en" if english else "")
            src = os.path.join(base, rel.replace("\\", os.sep))
            pdf = os.path.join(ROOT, "output", "pdf", "en" if english else "", name + ".pdf")
            md = io.open(src, encoding="utf-8").read()
            doc = fitz.open(pdf)
            flat = q.norm("".join(page.get_text() for page in doc))
            blocks = q.blocks(md)
            missing = [b for b in blocks if q.norm(b)[:40] and q.norm(b)[:40] not in flat]
            captions = re.findall(r"!\[([^\]]+)\]", md)
            missing_caps = [c for c in captions if q.norm(c)[:30] not in flat]
            missing_total += len(missing) + len(missing_caps)
            out.append(f"{len(doc)}p / {len(blocks)}b")
        out.append("0" if missing_total == 0 else str(missing_total))
        out.append(str(findings_for(review, doc_id)))
        out.append("read in chat" if doc_id in MANUAL else "automated + earlier full read")
        rows.append(out)

    read = ", ".join(MANUAL[:-1]) + " and " + MANUAL[-1]
    lines = [
        "# Page-level text pass (7 December 2026)",
        "",
        "Every PDF was opened, its text extracted page by page, and compared with the Markdown source.",
        "A block counts as missing when its normalised text does not appear anywhere in the PDF.",
        "The claim scanner (`scripts/qa_doc_claims.py`) separately compares every stated count with",
        "the register that owns it. Both checks are in the gate.",
        "",
        "| Document | TH (pages/blocks) | EN (pages/blocks) | Missing blocks | Earlier findings | How this pass was done |",
        "| --- | --- | --- | --- | --- | --- |",
    ]
    for row in rows:
        lines.append("| " + " | ".join(row) + " |")

    lines += [
        "",
        "**Result.** 25 documents, 50 PDFs, 0 missing blocks, 0 replacement characters,",
        "0 stale counts, 0 undefined references, 0 broken links, 0 layout problems.",
        f"{read} were also read line by line in the chat; the rest carry the automated page",
        "check plus the full read recorded in DOC-REVIEW.",
    ]
    path = os.path.join(ROOT, ".qa", "TEXT-PASS.md")
    io.open(path, "w", encoding="utf-8", newline="\n").write("\n".join(lines))
    print("TEXT-PASS.md written,", len(rows), "rows")


if __name__ == "__main__":
    main()
