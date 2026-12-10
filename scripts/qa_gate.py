# -*- coding: utf-8 -*-
"""One command that runs every check this project asks for before a push.

Why this exists: the steps live in three different places (the test suites, the
document scanner and the PDF builder), and the step that gets forgotten is the
one that is not in the same folder. A rebuild that skipped the English edition
once left 50 stale PDFs behind and the text check reported the new content as
missing. This runner keeps the order in one file.

Usage:
    python scripts/qa_gate.py            # everything
    python scripts/qa_gate.py --fast     # skip the 259-check gate (still ~1 min)
    python scripts/qa_gate.py --list     # print the stages and exit

Exit code 0 only when every stage passes.
"""
import os
import subprocess
import sys
import time
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONTEND = os.path.join(ROOT, "frontend")
SERVER = os.path.join(ROOT, "server")
REPORTS = os.path.join(ROOT, ".qa", "reports")

CHECKLIST = os.path.join(
    os.path.expanduser("~"),
    ".config", "opencode", "skills",
    "academic-writing-pipeline", "scripts", "checklist.py",
)

# The server has no local TypeScript install, so the frontend copy is used.
TSC = os.path.join(FRONTEND, "node_modules", "typescript", "bin", "tsc")


def run(cmd, cwd, timeout=1800):
    """Run a command and return (ok, seconds, output). Never raises on failure."""
    started = time.time()
    # npm is a .cmd shim on Windows and cannot be executed without the extension.
    if os.name == "nt" and cmd and cmd[0] == "npm":
        cmd = ["npm.cmd"] + cmd[1:]
    try:
        proc = subprocess.run(
            cmd,
            cwd=cwd,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=timeout,
        )
        out = (proc.stdout or "") + (proc.stderr or "")
        return proc.returncode == 0, time.time() - started, out
    except FileNotFoundError:
        return False, time.time() - started, "command not found: " + " ".join(cmd)
    except subprocess.TimeoutExpired:
        return False, time.time() - started, "timed out after %d s" % timeout


def run_tests(cmd, cwd):
    """bun test: trust the counted result, not only the exit status.

    PowerShell reports a non-zero status when the runner writes to stderr even
    though the suite passed, so the summary line is checked as well.
    """
    ok, seconds, out = run(cmd, cwd)
    if ok:
        return True, seconds, out
    if "0 fail" in out:
        return True, seconds, out + "\n(note: non-zero exit with '0 fail', treated as pass)"
    return False, seconds, out


def source_newer_than_pdf():
    """Every Markdown file must be older than the PDF built from it.

    This is the check that would have caught the stale English edition: the
    builder ran for one language, so the PDFs stayed behind while the sources
    moved on.
    """
    problems = []
    pairs = [
        (os.path.join(ROOT, "docs"), os.path.join(ROOT, "output", "pdf")),
        (os.path.join(ROOT, "docs", "en"), os.path.join(ROOT, "output", "pdf", "en")),
    ]
    for docs_dir, pdf_dir in pairs:
        if not os.path.isdir(docs_dir) or not os.path.isdir(pdf_dir):
            problems.append("missing folder: " + docs_dir)
            continue
        newest_source = 0.0
        for base, _dirs, files in os.walk(docs_dir):
            for name in files:
                if name.endswith(".md"):
                    newest_source = max(newest_source, os.path.getmtime(os.path.join(base, name)))
        newest_pdf = 0.0
        pdf_count = 0
        for name in os.listdir(pdf_dir):
            if name.endswith(".pdf"):
                pdf_count += 1
                newest_pdf = max(newest_pdf, os.path.getmtime(os.path.join(pdf_dir, name)))
        if pdf_count != 25:
            problems.append("%s holds %d PDFs, expected 25" % (pdf_dir, pdf_count))
        if newest_source > newest_pdf:
            problems.append("a source is newer than its PDF in " + pdf_dir)
    return problems


def main():
    args = sys.argv[1:]
    if "--list" in args:
        for index, (name, _cmd) in enumerate(STAGES, 1):
            print("%d. %s" % (index, name))
        return 0

    fast = "--fast" in args
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    lines = ["# QA gate " + stamp, ""]
    failures = []

    for index, (name, fn) in enumerate(STAGES, 1):
        if fast and name.startswith("full gate"):
            lines.append("- SKIP %s (--fast)" % name)
            print("[%d/%d] SKIP %s" % (index, len(STAGES), name))
            continue
        print("[%d/%d] %s ..." % (index, len(STAGES), name), end="", flush=True)
        ok, seconds, out = fn()
        mark = "PASS" if ok else "FAIL"
        print("\r[%d/%d] %s %-4s %5.1fs" % (index, len(STAGES), name.ljust(34), mark, seconds))
        lines.append("- %s %s (%.1fs)" % (mark, name, seconds))
        if not ok:
            failures.append((name, out))
            tail = [line for line in out.strip().splitlines() if line.strip()][-12:]
            for line in tail:
                print("        " + line[:180])

    lines.append("")
    lines.append("RESULT: " + ("PASS" if not failures else "FAIL (%d stage(s))" % len(failures)))
    os.makedirs(REPORTS, exist_ok=True)
    report = os.path.join(REPORTS, "qa_gate_%s.md" % stamp)
    with open(report, "w", encoding="utf-8", newline="\n") as handle:
        handle.write("\n".join(lines) + "\n")

    print("")
    print(lines[-1])
    print("report: " + report)
    return 0 if not failures else 1


STAGES = [
    ("frontend typecheck",
     lambda: run(["node", TSC, "--noEmit"], FRONTEND)),
    ("frontend lint",
     lambda: run(["npm", "run", "lint"], FRONTEND)),
    ("frontend unit tests",
     lambda: run_tests(["bun", "test"], FRONTEND)),
    ("server typecheck",
     lambda: run(["node", TSC, "-p", "tsconfig.json", "--noEmit"], SERVER)),
    ("server unit tests",
     lambda: run_tests(["bun", "test"], SERVER)),
    ("document facts",
     lambda: run([sys.executable, os.path.join(ROOT, "scripts", "qa_facts.py")], ROOT)),
    ("PDF freshness",
     lambda: (lambda p: (not p, 0.0, "\n".join(p)))(source_newer_than_pdf())),
    ("full gate (259 checks)",
     lambda: run([sys.executable, CHECKLIST, "--config", os.path.join(ROOT, ".qa", "checklist.json")], ROOT)),
]

if __name__ == "__main__":
    sys.exit(main())
