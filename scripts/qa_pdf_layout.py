# -*- coding: utf-8 -*-
"""Layout checks on the generated PDFs.

Two defects a reader sees immediately and a text check never catches:
  * a heading left as the last line of a page, separated from its content;
  * a figure split from its caption, or a caption left at the top of a page alone.

Run after build_docs_pdf.py. Exit 1 when any page has a defect.
"""
import glob
import os
import sys

import fitz

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF_DIRS = [os.path.join(ROOT, "output", "pdf"), os.path.join(ROOT, "output", "pdf", "en")]
CAPTION_PREFIXES = ("ภาพที่", "Figure")


def lines_of(page):
    out = []
    for block in page.get_text("dict")["blocks"]:
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            text = "".join(span["text"] for span in line["spans"]).strip()
            if not text:
                continue
            size = max(span["size"] for span in line["spans"])
            out.append({"text": text, "size": size, "bbox": line["bbox"]})
    out.sort(key=lambda item: (item["bbox"][1], item["bbox"][0]))
    return out


def images_of(page):
    return [block for block in page.get_text("dict")["blocks"] if block.get("type") == 1]


def check_pdf(path):
    doc = fitz.open(path)
    problems = []
    for index, page in enumerate(doc, 1):
        lines = lines_of(page)
        images = images_of(page)
        height = page.rect.height

        if lines:
            last = lines[-1]
            # Any heading as the last line means its content moved to the next page.
            # The vertical position is irrelevant: the blank space below is the defect.
            if last["size"] >= 13:
                problems.append((index, "heading is the last line of the page: %r" % last["text"][:60]))

        for image in images:
            y0, y1 = image["bbox"][1], image["bbox"][3]
            caption = next(
                (line for line in lines
                 if line["bbox"][1] >= y1 - 2 and line["bbox"][1] <= y1 + 70
                 and line["text"].startswith(CAPTION_PREFIXES)),
                None,
            )
            if caption is None:
                problems.append((index, "image without its caption on the same page"))
            elif caption["bbox"][3] > height - 10:
                problems.append((index, "caption at the very bottom of the page"))

        for line in lines:
            if line["text"].startswith(CAPTION_PREFIXES) and line["bbox"][1] < 100:
                above = [image for image in images if image["bbox"][3] <= line["bbox"][1] + 2]
                if not above:
                    problems.append((index, "caption at the top of a page without its image"))
                    break
    return problems


def main():
    total = 0
    failed = 0
    for folder in PDF_DIRS:
        for path in sorted(glob.glob(os.path.join(folder, "*.pdf"))):
            total += 1
            problems = check_pdf(path)
            if problems:
                failed += 1
                print(os.path.relpath(path, ROOT))
                for page, reason in problems[:6]:
                    print("   page %d: %s" % (page, reason))
    print("PDFS: %d, with layout problems: %d" % (total, failed))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
