# -*- coding: utf-8 -*-
"""Copy the rebuilt PDFs into the portfolio's assets and compare them by hash.

The portfolio repository keeps its own copy of all 50 PDFs. Rebuilding in this repository
does not change what the site serves, so this step is part of every rebuild.
"""
import hashlib
import os
import shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORTFOLIO = os.path.join(os.path.dirname(ROOT), "oranut-blueprint", "assets", "docs")


def digest(path):
    with open(path, "rb") as handle:
        return hashlib.sha256(handle.read()).hexdigest()


def main():
    for source, target in [
        (os.path.join(ROOT, "output", "pdf"), PORTFOLIO),
        (os.path.join(ROOT, "output", "pdf", "en"), os.path.join(PORTFOLIO, "en")),
    ]:
        os.makedirs(target, exist_ok=True)
        names = sorted(name for name in os.listdir(source) if name.endswith(".pdf"))
        copied = 0
        for name in names:
            src = os.path.join(source, name)
            dst = os.path.join(target, name)
            if os.path.exists(dst) and digest(src) == digest(dst):
                continue
            shutil.copy2(src, dst)
            copied += 1
        after = sorted(name for name in os.listdir(target) if name.endswith(".pdf"))
        mismatched = [
            name for name in after
            if os.path.exists(os.path.join(source, name))
            and digest(os.path.join(source, name)) != digest(os.path.join(target, name))
        ]
        print(f"{os.path.relpath(target, PORTFOLIO)}: {len(after)} files, copied {copied}, mismatched {mismatched}")


if __name__ == "__main__":
    main()
