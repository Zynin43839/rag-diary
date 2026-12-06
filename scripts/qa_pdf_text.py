# -*- coding: utf-8 -*-
"""Build-fidelity check for one document: every heading, paragraph and table cell in the
Markdown must appear in the PDF text, and the PDF must carry every image caption."""
import io
import os
import re
import sys

import fitz

ROOT = r"C:\Users\TEEREDCOM\Desktop\Learning\Code-along\RAG-Diary"
sys.path.insert(0, os.path.join(ROOT, "scripts"))


def targets():
    text = io.open(os.path.join(ROOT, "scripts", "build_docs_pdf.py"), encoding="utf-8").read()
    th = dict(re.findall(r"'(D-\d{2}-[A-Z0-9-]+)': r'([^']+)'", text))
    return th


def norm(value):
    value = re.sub(r"`|\*\*|__|\[|\]\([^)]*\)", "", value)
    value = re.sub(r"^[#>\-\|\s]+", "", value)
    return re.sub(r"\s+", "", value)


def blocks(md):
    out = []
    for raw in md.split("\n"):
        line = raw.strip()
        if not line or line.startswith("![") or line.startswith("```"):
            continue
        if line.startswith("|"):
            cells = [cell.strip() for cell in line.strip("|").split("|")]
            if all(re.fullmatch(r":?-{3,}:?", cell) for cell in cells if cell):
                continue
            out.extend(cell for cell in cells if len(cell) >= 8)
        elif line.startswith("#"):
            out.append(line.lstrip("#").strip())
        elif not line.startswith(("-", "*", ">")):
            out.append(line)
    return out


def main(doc_id, english):
    table = targets()
    name = next((key for key in table if key.startswith(doc_id)), None)
    if not name:
        raise SystemExit("unknown doc " + doc_id)
    base = os.path.join(ROOT, "docs", "en" if english else "")
    src = os.path.join(base, table[name].replace("\\", os.sep))
    pdf = os.path.join(ROOT, "output", "pdf", "en" if english else "", name + ".pdf")

    md = io.open(src, encoding="utf-8").read()
    doc = fitz.open(pdf)
    pdf_text = "".join(page.get_text() for page in doc)
    flat = norm(pdf_text)

    missing = []
    for block in blocks(md):
        signature = norm(block)[:40]
        if signature and signature not in flat:
            missing.append(block[:70])

    captions = re.findall(r"!\[([^\]]+)\]", md)
    missing_captions = [cap for cap in captions if norm(cap)[:30] not in flat]

    print(f"{name} {'EN' if english else 'TH'} | pages {len(doc)} | blocks {len(blocks(md))}")
    print("  missing blocks:", len(missing))
    for item in missing[:8]:
        print("    -", item)
    print("  images:", len(captions), "| captions missing from PDF:", missing_captions)
    print("  replacement chars:", pdf_text.count("\ufffd"))

    out = os.path.join(os.environ.get("TEMP", "."), f"opencode_{doc_id}_{'en' if english else 'th'}.txt")
    with io.open(out, "w", encoding="utf-8", newline="\n") as handle:
        for index, page in enumerate(doc, 1):
            handle.write(f"===== PAGE {index} =====\n")
            handle.write(page.get_text())
    print("  text dumped to:", out)


def check_one(doc_id, english, quiet=False):
    table = targets()
    name = next((key for key in table if key.startswith(doc_id)), None)
    if not name:
        raise SystemExit("unknown doc " + doc_id)
    base = os.path.join(ROOT, "docs", "en" if english else "")
    src = os.path.join(base, table[name].replace("\\", os.sep))
    pdf = os.path.join(ROOT, "output", "pdf", "en" if english else "", name + ".pdf")
    md = io.open(src, encoding="utf-8").read()
    doc = fitz.open(pdf)
    pdf_text = "".join(page.get_text() for page in doc)
    flat = norm(pdf_text)
    missing = []
    for block in blocks(md):
        signature = norm(block)[:40]
        if signature and signature not in flat:
            missing.append(block[:60])
    captions = re.findall(r"!\[([^\]]+)\]", md)
    missing_captions = [cap for cap in captions if norm(cap)[:30] not in flat]
    bad_chars = pdf_text.count("\ufffd")
    if not quiet or missing or missing_captions or bad_chars:
        print(f"{name} {'EN' if english else 'TH'} | pages {len(doc)} | missing {len(missing)} "
              f"| captions missing {len(missing_captions)} | U+FFFD {bad_chars}")
        for item in missing[:3]:
            print("    -", item)
    return len(missing) + len(missing_captions) + bad_chars


if __name__ == "__main__":
    if "--all" in sys.argv:
        failures = 0
        table = targets()
        for name in sorted(table):
            doc_id = name[:4]
            failures += check_one(doc_id, False, quiet=True)
            failures += check_one(doc_id, True, quiet=True)
        print(f"documents: {len(table)} x 2 languages, problems: {failures}")
        sys.exit(1 if failures else 0)
    main(sys.argv[1], "--en" in sys.argv)
