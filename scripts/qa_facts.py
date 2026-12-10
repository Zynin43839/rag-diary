# -*- coding: utf-8 -*-
"""Document facts match their sources.

Every number that appears in more than one document has one source where it is derived.
This script derives each number from that source, compares it with the copies, and fails when
a copy has drifted. Run it from the project root.
"""
import glob
import hashlib
import io
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, "docs")
BP = os.path.join(os.path.dirname(ROOT), "oranut-blueprint")

results = []


def read(*parts):
    path = os.path.join(*parts)
    return io.open(path, encoding="utf-8").read()


def check(label, ok, detail=""):
    results.append((label, bool(ok), detail))


def count_lines(text, pattern, flags=re.M):
    return len(re.findall(pattern, text, flags=flags))


# ---------------------------------------------------------------- derived counts
srs = read(DOCS, "02-requirements", "SRS.md")
fr_total = count_lines(srs, r"^### FR-\d{2} ")
fr_planned = count_lines(srs, r"^### FR-\d{2} .*วางแผน v2\.0")
fr_delivered = fr_total - fr_planned
check("FR delivered = 19", fr_delivered == 19, f"total {fr_total}, planned {fr_planned}, delivered {fr_delivered}")

nfr_spec = read(DOCS, "05-quality", "NFR-SPEC.md")
nfr_en = read(DOCS, "en", "05-quality", "NFR-SPEC.md")
nfr_total = count_lines(nfr_spec, r"^### 5\.\d NFR-\d{2}")
nfr_planned = count_lines(nfr_spec, r"^### 5\.\d NFR-\d{2}.*วางแผน v2\.0")
nfr_delivered = nfr_total - nfr_planned
check("NFR delivered = 8", nfr_delivered == 8, f"total {nfr_total}, planned {nfr_planned}, delivered {nfr_delivered}")

# R-09 named the size of the suite; the suite has grown since.
test_files = glob.glob(os.path.join(ROOT, "server", "tests", "*.test.ts")) + glob.glob(
    os.path.join(ROOT, "frontend", "tests", "*.test.ts")
)
server_tests = sum(
    len(re.findall(r"^\s*(?:test|it)\(", io.open(p, encoding="utf-8").read(), re.M))
    for p in test_files
    if os.sep + "server" + os.sep in p
)
frontend_tests = sum(
    len(re.findall(r"^\s*(?:test|it)\(", io.open(p, encoding="utf-8").read(), re.M))
    for p in test_files
    if os.sep + "frontend" + os.sep in p
)

# NFR-02 said every endpoint requires authentication, which the public auth routes
# contradict. NFR-03 said consent was asked for but not that the server enforces it.
# NFR-07 promised type checking without naming which half of the code has a compiler.
check(
    "NFR-02 scopes authentication to the data routes",
    "ที่เข้าถึงข้อมูลบังคับยืนยันตัวตน" in nfr_spec
    and "that touches data requires authentication" in nfr_en
    and "ทุกปลายทางบังคับยืนยันตัวตน" not in nfr_spec,
    "NFR-02 still claims every endpoint needs auth",
)
check(
    "NFR-03 records server-side consent and withdrawal",
    "เซิร์ฟเวอร์อ่านบันทึกความยินยอมเอง" in nfr_spec
    and "reads the consent record itself" in nfr_en
    and "มีผลกับคำขอถัดไป" in nfr_spec,
    "NFR-03 does not describe the enforced consent path",
)
check(
    "NFR-07 names what the type check covers",
    "tsc --noEmit" in nfr_spec
    and "tsc --noEmit" in nfr_en
    and f"{server_tests} เคส" in nfr_spec
    and f"{server_tests} cases" in nfr_en
    and "ไม่มีตัวตรวจชนิด" in nfr_spec
    and "No TypeScript compiler" in nfr_en,
    "NFR-07 claims type checking without recording its scope",
)
check(
    "the NFR references reach TC-24",
    "TC-16..TC-24" in nfr_spec and "TC-16 to TC-24" in nfr_en,
    "a reference still stops at TC-23",
)
test_plan = read(DOCS, "05-quality", "TEST-PLAN.md")
test_plan_en = read(DOCS, "en", "05-quality", "TEST-PLAN.md")
check(
    "the NFR-02 test case matches the requirement",
    "ปลายทางที่เข้าถึงข้อมูลบังคับยืนยันตัวตน" in test_plan
    and "every data endpoint requires authentication" in test_plan_en,
    "TC-17 still says every endpoint",
)
# D-20 said Playwright was not installed while CI ran it, and placed the 257-check
# checklist in CI when the documents it inspects are gitignored.
check(
    "the test plan names the browser tooling that exists",
    "Playwright" in test_plan
    and "ยังไม่ได้ติดตั้ง" not in test_plan
    and "not installed in the project" not in test_plan_en
    and "Playwright" in test_plan_en
    and "138" in test_plan_en,
    "the plan still says the browser tests are missing",
)
check(
    "the test plan keeps the QA checklist outside CI",
    "รันในเครื่องเท่านั้น" in test_plan and "run locally only" in test_plan_en,
    "the plan still claims the checklist runs in CI",
)
check(
    "the test plan's exit criteria cover all 29 cases",
    "TC-16 ถึง TC-29" in test_plan and "TC-16 to TC-29" in test_plan_en,
    "a criterion still stops at TC-25",
)
check(
    "the test plan records the production consent check",
    test_plan.count("consent_required") >= 1 and test_plan_en.count("consent_required") >= 1,
    "the 403 evidence is missing",
)
# The prose said every case was Not started while the table already carried passes.
tp_rows = [line for line in test_plan.split("\n") if re.match(r"^\| TC-\d{2} \|", line)]


def tp_status(row: str) -> str:
    return [cell.strip() for cell in row.strip("|").split("|")][-1]


tp_passed = sum(1 for row in tp_rows if tp_status(row).startswith("ผ่าน ("))
tp_partly = sum(1 for row in tp_rows if tp_status(row).startswith("ผ่านบางส่วน"))
tp_not_started = sum(1 for row in tp_rows if tp_status(row).startswith("ยังไม่เริ่ม"))
check(
    "the test plan's standing line matches its statuses",
    len(tp_rows) == 29
    and f"มี {tp_passed} กรณีผ่านจาก smoke หรือ load" in test_plan
    and f"{tp_partly} กรณีผ่านบางส่วน" in test_plan
    and f"{tp_not_started} กรณีที่ยังไม่เริ่ม" in test_plan
    and f"{tp_passed} cases have passed" in test_plan_en
    and f"{tp_partly} have partly passed" in test_plan_en
    and f"{tp_not_started} have not started" in test_plan_en,
    f"rows {len(tp_rows)}, passed {tp_passed}, partly {tp_partly}, not started {tp_not_started}",
)

# D-21 covered six use cases but no password recovery, which is a Must requirement,
# and described an AI image the demo does not generate.
uat = read(DOCS, "05-quality", "UAT.md")
uat_en = read(DOCS, "en", "05-quality", "UAT.md")
uat_scenarios = uat[uat.index("## 4."): uat.index("## 5.")]
uat_log = uat[uat.index("## 6."): uat.index("## 7.")]
uat_count = count_lines(uat_scenarios, r"^\| UAT-\d{2} \|")
uat_logged = count_lines(uat_log, r"^\| UAT-\d{2} \|")
case_th = read(DOCS, "00-case-study", "CASE-STUDY.md")
case_en = read(DOCS, "en", "00-case-study", "CASE-STUDY.md")
check(
    "UAT covers password recovery",
    "UAT-08" in uat and "FR-16" in uat and "UAT-08" in uat_en and "FR-16" in uat_en,
    "UAT-08 and FR-16 present in both editions",
)
check(
    "UAT requires testers from outside the team",
    "ผู้ทดสอบภายนอก" in uat and "outside tester" in uat_en,
    "outside testers are required in both editions",
)
check(
    "the UAT log covers every scenario",
    uat_count == 8 and uat_logged == 8,
    f"scenarios {uat_count}, logged {uat_logged}",
)
check(
    "the case study states the UAT count",
    f"{uat_count} สถานการณ์" in case_th and f"{uat_count} scenarios" in case_en,
    "the case study count matches the UAT table",
)
check(
    "UAT describes the painting the demo ships",
    "ภาพจากอารมณ์" in uat and "painting" in uat_en,
    "UAT-05 names the server painting",
)

# D-22 still claimed 22 tests, put a finished item in a future release, and named FR-16
# where the v2.0 item is FR-17.
roadmap = read(DOCS, "06-delivery", "ROADMAP.md")
roadmap_en = read(DOCS, "en", "06-delivery", "ROADMAP.md")
check(
    "the roadmap states the current test count",
    f"{server_tests + frontend_tests} การทดสอบ" in roadmap
    and f"{server_tests + frontend_tests} tests" in roadmap_en
    and "22 unit tests" not in roadmap
    and "22 unit tests" not in roadmap_en,
    "113 tests stated in both editions",
)
check(
    "the roadmap's v2.0 priority names FR-17",
    "FR-17 (v2.0)" in roadmap and "FR-17 (v2.0)" in roadmap_en,
    "FR-17 named for v2.0",
)
check(
    "the roadmap milestones carry a status",
    "สถานะ ณ 6 ธ.ค. 2569" in roadmap
    and "Status on 6 Dec 2026" in roadmap_en
    and "ยังไม่เริ่ม" in roadmap,
    "status column present",
)
check(
    "the roadmap names the server-side consent work",
    "ai_consent_events" in roadmap and "ai_consent_events" in roadmap_en,
    "consent row present",
)

# D-23 stopped at CR-10 and left CR-09 in progress, while the case study still
# counted nine requests.
cr = read(DOCS, "06-delivery", "CHANGE-REQUEST-LOG.md")
cr_en = read(DOCS, "en", "06-delivery", "CHANGE-REQUEST-LOG.md")
cr_rows = count_lines(cr, r"^\| CR-\d{2} \|")
check(
    "the change log records the November and December changes",
    cr_rows == 16 and "CR-16" in cr and "CR-16" in cr_en,
    f"{cr_rows} rows",
)
cr09_th = next(line for line in cr.split("\n") if line.startswith("| CR-09 |"))
cr09_en = next(line for line in cr_en.split("\n") if line.startswith("| CR-09 |"))
check(
    "the language switch request is closed",
    "ปิดแล้ว" in cr09_th and "Closed" in cr09_en,
    "CR-09 still says in progress",
)
check(
    "the change log records server-side consent",
    "ai_consent_events" in cr and "ai_consent_events" in cr_en,
    "no consent entry",
)
check(
    "the case study states the change-request count",
    f"{cr_rows} คำขอ" in case_th and f"{cr_rows} real requests" in case_en,
    f"case study count against {cr_rows}",
)

# D-24 defined the model that does not answer and stopped before the December terms.
glossary = read(DOCS, "06-delivery", "GLOSSARY.md")
glossary_en = read(DOCS, "en", "06-delivery", "GLOSSARY.md")
check(
    "the glossary defines the model in use",
    "gemini-3-flash-preview" in glossary
    and "gemini-3-flash-preview" in glossary_en
    and "| gemini-3.5-flash |" not in glossary
    and "| gemini-3.5-flash |" not in glossary_en,
    "gemini-3-flash-preview named",
)
december_terms = ["consent", "is_sample", "mood painting", "schema migration"]
check(
    "the glossary covers the December terms",
    all(term in glossary for term in december_terms)
    and all(term in glossary_en for term in december_terms),
    "all four terms present",
)
check(
    "the glossary describes what CI runs",
    "lint" in glossary and "lint" in glossary_en,
    "lint named",
)

api = read(DOCS, "04-design", "API-CONTRACT.md")
endpoints = count_lines(api, r"^\|\s*\d+\s*\|\s*(?:GET|POST|PATCH|PUT|DELETE)\s*\|")
check("endpoints = 24", endpoints == 24, str(endpoints))

risk_doc = read(DOCS, "05-quality", "RISK-REGISTER.md")
risk_register = risk_doc[risk_doc.index("## 4."): risk_doc.index("## 5.")]
risks = count_lines(risk_register, r"^\| R-\d{2} \|")
check("risks = 15", risks == 15, str(risks))

# The heat map is the page a reader scans first. A risk placed in the wrong cell
# reads as a lower likelihood than the register states, and the two tables are
# maintained by hand.
risk_rows = {}
for line in risk_register.split("\n"):
    if not re.match(r"^\| R-\d{2} \|", line):
        continue
    cells = [cell.strip() for cell in line.strip("|").split("|")]
    if len(cells) < 6 or not cells[3].isdigit() or not cells[4].isdigit():
        continue
    risk_rows[cells[0]] = (int(cells[3]), int(cells[4]), int(cells[5]))

heat_rows = {}
heat_section = risk_doc[risk_doc.index("## 5."): risk_doc.index("## 6.")]
for line in heat_section.split("\n"):
    cells = [cell.strip() for cell in line.strip("|").split("|")]
    if len(cells) == 6 and cells[0] in "12345" and cells[0].isdigit():
        for column in range(5):
            for risk_id in re.findall(r"R-\d{2}", cells[column + 1]):
                heat_rows[risk_id] = (column + 1, int(cells[0]))

misplaced = [
    risk_id
    for risk_id, (likelihood, impact, _score) in risk_rows.items()
    if heat_rows.get(risk_id) != (likelihood, impact)
]
check(
    "the heat map matches every likelihood and impact",
    not misplaced,
    ", ".join(f"{r}: register L{risk_rows[r][0]} I{risk_rows[r][1]}, map {heat_rows.get(r)}" for r in misplaced),
)
wrong_score = [r for r, (likelihood, impact, score) in risk_rows.items() if likelihood * impact != score]
check("every risk score is likelihood times impact", not wrong_score, ", ".join(wrong_score))

risk_en = read(DOCS, "en", "05-quality", "RISK-REGISTER.md")
risk_row_th = next(line for line in risk_register.split("\n") if line.startswith("| R-09 |"))
risk_row_en = next(line for line in risk_en.split("\n") if line.startswith("| R-09 |"))
total_tests = server_tests + frontend_tests
check(
    "R-09 states the current test count",
    str(total_tests) in risk_row_th
    and f"{server_tests} + {frontend_tests}" in risk_row_th
    and str(total_tests) in risk_row_en
    and f"{server_tests} + {frontend_tests}" in risk_row_en
    and "22 unit tests" not in risk_doc
    and "22 unit tests" not in risk_en,
    f"server {server_tests}, frontend {frontend_tests}",
)
check(
    "no mitigation names a path with escaped backslashes",
    "\\scripts" not in risk_doc and "\\scripts" not in risk_en,
    "a path was written with backslashes instead of code marks",
)

screens = count_lines(read(DOCS, "04-design", "UI-WIREFRAMES.md"), r"^### 6\.\d")
check("wireframes = 6", screens == 6, str(screens))

adrs = count_lines(read(DOCS, "04-design", "ADR.md"), r"^## \d+\. ADR-\d{2}")
check("ADRs = 15", adrs == 15, str(adrs))

adr_doc = read(DOCS, "04-design", "ADR.md")
adr_index = count_lines(adr_doc, r"^\| ADR-\d{2} \|")
check("every ADR appears in the index", adr_index == adrs, f"records {adrs}, index {adr_index}")

tests = count_lines(read(DOCS, "05-quality", "TEST-PLAN.md"), r"^\| TC-\d{2} ")
check("test cases = 29", tests == 29, str(tests))

rtm = read(DOCS, "02-requirements", "TRACEABILITY-MATRIX.md")
rtm_matrix = rtm[rtm.index("## 3."): rtm.index("## 4.")]
rtm_rows = count_lines(rtm_matrix, r"^\| (?:FR|NFR)-\d{2} ")
check("traceability rows = 27", rtm_rows == 27, str(rtm_rows))

stake_doc = read(DOCS, "01-discovery", "STAKEHOLDER-MATRIX.md")
stake_register = stake_doc[stake_doc.index("## 3."): stake_doc.index("## 4.")]
stakeholders = count_lines(stake_register, r"^\| SH-\d{2} \|")
check("stakeholders = 9", stakeholders == 9, str(stakeholders))

pdfs = len(glob.glob(os.path.join(ROOT, "output", "pdf", "*.pdf")))
check("PDFs = 25", pdfs == 25, str(pdfs))

# ---------------------------------------------------------------- copies agree
# The portfolio pages are HTML, so a number and its noun are often separated by a tag:
# `<li><b>22</b> ปลายทาง API</li>`. Matching the raw file reported a copy as missing
# while the page did state it. Tags are stripped and whitespace collapsed first, and
# the needles below name the wording the page actually uses. Changed 10 December 2026.
def plain(path: str) -> str:
    text = io.open(path, encoding="utf-8").read()
    if path.endswith(".html"):
        text = re.sub(r"<[^>]+>", " ", text)
        text = re.sub(r"\s+", " ", text)
    return text


# Verified 10 December 2026: 138 from `npx playwright test --list`, 259 from the gate
# run itself. Both drifted in the registers (108 and 257 survived for weeks), so the
# portfolio counters are asserted here rather than trusted.
browser_tests = 138
gate_checks = 259

COPIES = [
    ("endpoints", str(endpoints), [
        (os.path.join(DOCS, "00-case-study", "CASE-STUDY.md"), "24 ปลายทาง"),
        (os.path.join(DOCS, "en", "00-case-study", "CASE-STUDY.md"), "24 endpoints"),
        (os.path.join(BP, "index.html"), "24 ปลายทาง API"),
        (os.path.join(BP, "en", "index.html"), "24 API endpoints"),
    ]),
    ("risks", str(risks), [
        (os.path.join(DOCS, "00-case-study", "CASE-STUDY.md"), f"{risks} ความเสี่ยง"),
        (os.path.join(DOCS, "en", "00-case-study", "CASE-STUDY.md"), f"{risks} risks"),
    ]),
    ("wireframes", str(screens), [
        (os.path.join(DOCS, "00-case-study", "CASE-STUDY.md"), "6 หน้าจอ"),
        (os.path.join(DOCS, "en", "00-case-study", "CASE-STUDY.md"), "6 screen"),
    ]),
    ("delivered FR", str(fr_delivered), [
        (os.path.join(DOCS, "00-case-study", "CASE-STUDY.md"), "19 ข้อ"),
        (os.path.join(DOCS, "en", "00-case-study", "CASE-STUDY.md"), "19 functional requirements"),
        (os.path.join(BP, "index.html"), "18 FR"),
        (os.path.join(BP, "en", "index.html"), "18 FR"),
    ]),
    ("test cases", str(tests), [
        (os.path.join(DOCS, "00-case-study", "CASE-STUDY.md"), "29 กรณี"),
        (os.path.join(DOCS, "en", "00-case-study", "CASE-STUDY.md"), "29 test cases"),
        (os.path.join(BP, "index.html"), "29 กรณีทดสอบ"),
        (os.path.join(BP, "en", "index.html"), "29 test cases"),
    ]),
    ("gate size", str(gate_checks), [
        (os.path.join(BP, "index.html"), f"{gate_checks} ข้อตรวจคุณภาพก่อน deploy"),
        (os.path.join(BP, "en", "index.html"), f"{gate_checks} quality checks before a deploy"),
    ]),
    ("browser tests", str(browser_tests), [
        (os.path.join(BP, "index.html"), f"{browser_tests} เทสต์เบราว์เซอร์บน 7 โปรไฟล์"),
        (os.path.join(BP, "en", "index.html"), f"{browser_tests} browser tests across 7 profiles"),
    ]),
]
for name, value, pairs in COPIES:
    for path, needle in pairs:
        text = plain(path)
        check(f"{name} copy: {os.path.basename(path)}", needle in text, f"looked for {needle!r}")

# ---------------------------------------------------------------- stale values
# Reasons name the fact rather than repeat its value: a reason that quotes a number
# goes stale the moment the fact moves, and the gate then reports the wrong target.
STALE = [
    (r"250 (?:ข้อ|quality checks|checks)", "gate size (see the run line)"),
    (r"253 (?:ข้อ|quality checks|checks)", "gate size (see FACTS)"),
    (r"\b22 (?:automated tests|tests)\b", "automated-test count (see FACTS)"),
    (r"15 (?:ปลายทาง|endpoints)", "endpoint count (see FACTS)"),
    (r"17 (?:ปลายทาง|endpoints)", "endpoint count (see FACTS)"),
    (r"19 (?:ปลายทาง|endpoints)", "endpoint count (see FACTS)"),
    (r"15 (?:ข้อ|functional requirements|FRs)", "delivered FR count (see FACTS)"),
    (r"24 (?:กรณี|cases)", "test-case count (see FACTS)"),
    (r"23 (?:รายการ|rows linking)", "traceability row count (see FACTS)"),
    (r"7 (?:หน้าจอ|screen wireframes)", "wireframe count (see FACTS)"),
    (r"ความเสี่ยง 11 รายการ|register of 11 risks", "risk count (see FACTS)"),
    (r"ข้อมูลอ่อนไหว", "use ข้อมูลส่วนบุคคลที่มีความอ่อนไหว (PDPA term)"),
    (r"ไหลต่อเนื่อง", "the chat answer is buffered, not streamed"),
    (r"\b(?:response|answer) streams\b|\bstreams the (?:answer|response)\b", "the chat answer is buffered, not streamed"),
    (r"11 (?:บันทึกการตัดสินใจ|decision records)", "ADR count (see FACTS)"),
    (r"12 (?:บันทึกการตัดสินใจ|decision records)", "ADR count (see FACTS)"),
    (r"22 unit tests", "test count (see FACTS)"),
    (r"Elysia \(Bun\)", "the API runs on Node"),
    (r"Oranut_s", "typo for Oranut's"),
]
scan = []
for root in [DOCS, BP]:
    scan += glob.glob(os.path.join(root, "**", "*.md"), recursive=True)
    scan += glob.glob(os.path.join(root, "*.html"))
    scan += glob.glob(os.path.join(root, "en", "*.html"))
scan = [p for p in scan if os.sep + "assets" + os.sep not in p]
# DOCUMENT-PLAN is a change log: it records what was true in each round, so an old count there is
# history, not a defect. The facts live in the 25 documents and the site.
scan = [p for p in scan if os.path.basename(p) != "DOCUMENT-PLAN.md"]

for pattern, why in STALE:
    hits = []
    for path in scan:
        text = io.open(path, encoding="utf-8").read()
        for i, line in enumerate(text.split("\n"), 1):
            if re.search(pattern, line):
                hits.append(f"{os.path.relpath(path, ROOT)}:{i}")
    check(f"no stale value: {why}", not hits, ", ".join(hits[:4]))

# Every sentence that states how many requirements there are must state the count
# that was actually computed above. A fixed list of old values only catches the
# value it was written for: when the fact moved from 15 to 16 the list still said
# 15, the gate stayed green, and two documents carried the wrong number through a
# whole review round. This check derives the expected value instead of copying it.
FR_CLAIM_RE = re.compile(
    r"(?:\b(\d+) FRs?\b"
    r"|\b(\d+) delivered FRs?\b"
    r"|\b(\d+) functional requirements\b"
    r"|ความต้องการเชิงหน้าที่(?:ทั้ง|ครบ)\s?(\d+) ข้อ"
    r"|FR\s(\d+) ข้อ"
    r"|ข้อกำหนดความต้องการ\s(\d+) ข้อ"
    r"|\b(\d+) requirements with)"
)
wrong = []
for path in scan:
    text = io.open(path, encoding="utf-8").read()
    for i, line in enumerate(text.split("\n"), 1):
        match = FR_CLAIM_RE.search(line)
        if not match:
            continue
        stated = int(next(group for group in match.groups() if group))
        if stated != fr_delivered:
            wrong.append(f"{os.path.relpath(path, ROOT)}:{i} says {stated}")
check(
    "every stated FR count matches the delivered count",
    not wrong,
    f"delivered {fr_delivered}; " + ", ".join(wrong[:4]),
)

# ---------------------------------------------------------------- code matches the contract
# This is the check that would have caught the two endpoints missing from D-16.
ROUTE_RE = re.compile(r"\.(get|post|patch|put|delete)\(\s*[`'\"]([^`'\"]+)[`'\"]")
PREFIX_RE = re.compile(r"prefix:\s*[`'\"]([^`'\"]*)[`'\"]")

code_routes = set()
module_dir = os.path.join(ROOT, "server", "src")
for path in glob.glob(os.path.join(module_dir, "**", "*.ts"), recursive=True):
    text = io.open(path, encoding="utf-8").read()
    prefix = PREFIX_RE.search(text)
    prefix = prefix.group(1) if prefix else ""
    for method, route in ROUTE_RE.findall(text):
        if not route.startswith("/"):
            continue  # header lookups such as headers.get("x-request-id")
        full = (prefix + route).replace("//", "/")
        code_routes.add((method.upper(), full))

INFRA = {("GET", "/"), ("GET", "/health"), ("GET", "/demo/reset"), ("POST", "/demo/reset")}
code_product = {r for r in code_routes if r not in INFRA}

contract = set()
for method, route in re.findall(r"^\|\s*\d+\s*\|\s*(GET|POST|PATCH|PUT|DELETE)\s*\|\s*([^|]+)\|", api, flags=re.M):
    contract.add((method.upper(), route.strip()))

missing_in_doc = sorted(code_product - contract)
missing_in_code = sorted(contract - code_product)
check("contract lists every product route", not missing_in_doc, f"in code, not in D-16: {missing_in_doc}")
check("contract lists no phantom route", not missing_in_code, f"in D-16, not in code: {missing_in_code}")

# The map from documents to code is only useful while it is complete and its links
# resolve. The owner reads it to find the file behind a claim, so a dead link sends
# the review to the wrong place silently.
code_map_path = os.path.join(ROOT, ".qa", "CODE-MAP.md")
code_map = io.open(code_map_path, encoding="utf-8").read()
map_targets = re.findall(r"\]\((<[^>]+>|[^)]+)\)", code_map)
map_missing = []
for raw in map_targets:
    target = raw.strip("<>").split("#")[0]
    if not target.startswith(".."):
        continue
    resolved = os.path.normpath(os.path.join(ROOT, ".qa", target))
    if not os.path.exists(resolved):
        map_missing.append(target)
check("every code-map link resolves", not map_missing, ", ".join(map_missing[:4]))

listed_docs = set(re.findall(r"^\| D-(\d{2}) \|", code_map, flags=re.M))
missing_docs = [f"D-{i:02d}" for i in range(25) if f"{i:02d}" not in listed_docs]
check("the code map covers all 25 documents", not missing_docs, ", ".join(missing_docs))

map_routes = set(re.findall(r"^\| (GET|POST|PATCH|DELETE) \| `([^`]+)`", code_map, flags=re.M))
missing_routes = sorted(f"{m} {p}" for m, p in contract if (m, p) not in map_routes)
check("the code map lists every endpoint", not missing_routes, ", ".join(missing_routes[:4]))

# The contract said POST /notes answered 200 while the route sets 201, and it did not
# mention the indexing state, so a client could not tell a searchable entry from one
# that was saved but invisible to search.
post_note = api[api.index("### 5.6 POST /notes"): api.index("### 5.7 PATCH")]
check("contract says POST /notes answers 201", "Response 201" in post_note, "D-16 5.6 does not say 201")
check("contract documents the indexing state", "indexed" in post_note, "D-16 5.6 does not mention indexed")
note_source = io.open(
    os.path.join(ROOT, "server", "src", "modules", "notes", "note.ts"), encoding="utf-8"
).read()
check(
    "POST /notes returns the indexing state",
    "return { entry: data?.[0] ?? null, indexed }" in note_source,
    "note.ts no longer returns entry and indexed together",
)

# D-16 was written against a streaming chat route and a summarize route that accepted
# the text itself. Both have changed, and a reader who trusts the old shape writes a
# client that cannot work: the answer arrives as one string, and the request carries ids.
api_en = read(DOCS, "en", "04-design", "API-CONTRACT.md")
contract_en = set()
for method, route in re.findall(
    r"^\|\s*\d+\s*\|\s*(GET|POST|PATCH|PUT|DELETE)\s*\|\s*([^|]+)\|", api_en, flags=re.M
):
    contract_en.add((method.upper(), route.strip()))
check(
    "the English contract lists the same routes",
    contract_en == contract,
    f"missing {sorted(contract - contract_en)}; extra {sorted(contract_en - contract)}",
)


def section(text, start, end):
    return text[text.index(start): text.index(end)]


chat_th = section(api, "### 5.10 POST /chat", "### 5.11")
chat_en = section(api_en, "### 5.10 POST /chat", "### 5.11")
ai_source = io.open(
    os.path.join(ROOT, "server", "src", "modules", "ai", "ai.ts"), encoding="utf-8"
).read()
check(
    "chat is documented as plain text, not a stream",
    "แบบ stream" not in chat_th
    and "text stream" not in chat_en
    and "text/plain" in chat_th
    and "text/plain" in chat_en
    and "text/plain; charset=utf-8" in ai_source,
    "a chat section still promises a stream",
)

summarize_th = section(api, "### 5.11", "### 5.12")
summarize_en = section(api_en, "### 5.11", "### 5.12")
check(
    "summarize sends ids, not text, in both languages",
    '"noteIds"' in summarize_th
    and '"noteIds"' in summarize_en
    and '"notes":' not in summarize_th + summarize_en
    and "noteIds: t.Array" in ai_source,
    "summarize still describes the old body",
)

image_row = re.search(r"^\| \d+ \| POST \| /notes/:id/image \|.*$", api, flags=re.M)
image_row_en = re.search(r"^\| \d+ \| POST \| /notes/:id/image \|.*$", api_en, flags=re.M)
check(
    "the painting endpoint is mapped to FR-19",
    image_row is not None
    and image_row_en is not None
    and "FR-19" in image_row.group(0)
    and "FR-19" in image_row_en.group(0),
    "the image row no longer names the requirement it serves",
)

check(
    "every route that sends text documents the consent answer",
    api.count("consent_required") >= 5 and api_en.count("consent_required") >= 5,
    f"TH {api.count('consent_required')}, EN {api_en.count('consent_required')}",
)

# ---------------------------------------------------------------- cross-document shapes
brief = read(DOCS, "01-discovery", "PRODUCT-BRIEF.md")
persona_rows = count_lines(brief, r"^\| (?:ผู้เยี่ยมชม|ผู้จดบันทึก|ผู้ทบทวน)")
check("D-02 lists 3 personas", persona_rows == 3, str(persona_rows))
check("D-02 has no admin persona row", "Admin หรือ Ops" not in brief and "| Admin |" not in brief)
check("D-02 points at the 9 stakeholders", "9 ราย" in brief)

stake_doc_th = read(DOCS, "01-discovery", "STAKEHOLDER-MATRIX.md")
check("D-03 maps stakeholders to personas", "3.1" in stake_doc_th and "Casual user" in stake_doc_th)
comms = stake_doc_th[stake_doc_th.index("## 6."): stake_doc_th.index("## 7.")]
check("D-03 communication plan covers all 9", count_lines(comms, r"^\| SH-\d{2} ") == 9,
      str(count_lines(comms, r"^\| SH-\d{2} ")))

# ---------------------------------------------------------------- every delivered FR is referenced
fr_ids = set(re.findall(r"^### (FR-\d{2}) ", srs, flags=re.M))
fr_planned_ids = set(re.findall(r"^### (FR-\d{2}) .*วางแผน v2\.0", srs, flags=re.M))
fr_delivered_ids = fr_ids - fr_planned_ids

asis = read(DOCS, "01-discovery", "AS-IS-TO-BE.md")
gap_section = asis[asis.index("## 5."): asis.index("## 6.")]
missing_gap = sorted(fr for fr in fr_delivered_ids if fr not in gap_section)
check("every delivered FR appears in a gap row", not missing_gap, f"missing: {missing_gap}")

stories = read(DOCS, "02-requirements", "USER-STORIES.md")
# FR-18 and FR-19 gained their stories when D-06 was read. The traceability matrix still
# needs its two rows, so the exemption is now specific to D-09 and nothing else.
missing_story = sorted(fr for fr in fr_delivered_ids if fr not in stories)
check("every delivered FR appears in D-06", not missing_story, f"missing: {missing_story}")

PENDING_RTM: set[str] = set()
rtm_section = rtm[rtm.index("## 3."): rtm.index("## 4.")]
missing_rtm = sorted(fr for fr in fr_delivered_ids - PENDING_RTM if fr not in rtm_section)
check("every delivered FR appears in the RTM", not missing_rtm, f"missing: {missing_rtm}")

# ---------------------------------------------------------------- use cases trace to the SRS
# D-07 once listed FR-16 in its summary row and left it out of the detail row, so the
# one use case that owns password recovery never described it. Compare the two rows.
uc_doc = read(DOCS, "02-requirements", "USE-CASES.md")
uc_summary = {}
for match in re.finditer(
    r"^\| (UC-\d+[a-z]?) \| [^|\n]*\|[^|\n]*\| ([^|\n]+)\|", uc_doc, flags=re.M
):
    uc_summary[match.group(1)] = set(re.findall(r"(?:FR|NFR)-\d{2}", match.group(2)))

uc_detail = {}
for match in re.finditer(
    r"^### (UC-\d+[a-z]?) [^\n]*\n(.*?)(?=^### |^## )", uc_doc, flags=re.M | re.S
):
    row = re.search(
        r"^\| (?:ความต้องการที่เกี่ยวข้อง|Related requirements) \| ([^|]+)\|",
        match.group(2),
        flags=re.M,
    )
    if row:
        uc_detail[match.group(1)] = set(re.findall(r"(?:FR|NFR)-\d{2}", row.group(1)))

uc_mismatch = [
    f"{uc}: summary {sorted(uc_summary[uc])} vs detail {sorted(uc_detail[uc])}"
    for uc in uc_detail
    if uc in uc_summary and uc_summary[uc] != uc_detail[uc]
]
check(
    "use case summary and detail rows agree",
    not uc_mismatch,
    "; ".join(uc_mismatch[:3]),
)

covered_uc = set().union(*uc_summary.values()) if uc_summary else set()
missing_uc = sorted(fr for fr in fr_delivered_ids if fr not in covered_uc)
check("every delivered FR is covered by a use case", not missing_uc, f"missing: {missing_uc}")

# ---------------------------------------------------------------- consent before every AI call
# NFR-03 and BR-06 make consent a Must, but nothing in the gate looked at it. These
# checks read the handlers, not the UI: the gate call must come before the request.
def guard_before(text, guard, call):
    at_guard = text.find(guard)
    at_call = text.find(call)
    return at_guard >= 0 and at_call > at_guard


UI = os.path.join(ROOT, "frontend", "src", "components")
search_src = io.open(os.path.join(UI, "diary", "SemanticSearch.tsx"), encoding="utf-8").read()
check(
    "search asks consent before searching",
    guard_before(search_src, "await ensureConsent()", "semanticSearch.mutate("),
    "ensureConsent no longer runs before the search request",
)

chat_src = io.open(os.path.join(UI, "diary", "DiaryChat.tsx"), encoding="utf-8").read()
check(
    "chat asks consent before answering",
    guard_before(chat_src, "await ensureConsent()", "chatWithEntries.mutateAsync("),
    "ensureConsent no longer runs before the chat request",
)

gen_src = io.open(os.path.join(UI, "aiGenerator", "AIGenerator.tsx"), encoding="utf-8").read()
check(
    "summary and image each ask consent first",
    gen_src.count("await ensureConsent()") >= 2
    and guard_before(gen_src, "await ensureConsent()", "api.ai.summarize.post")
    and guard_before(gen_src, "await ensureConsent()", "api.ai.imagine.post"),
    f"ensureConsent calls: {gen_src.count('await ensureConsent()')}",
)

form_src = io.open(os.path.join(UI, "diary", "diaryForm.tsx"), encoding="utf-8").read()
list_src = io.open(os.path.join(UI, "diary", "diaryList.tsx"), encoding="utf-8").read()
note_src = io.open(
    os.path.join(ROOT, "server", "src", "modules", "notes", "note.ts"), encoding="utf-8"
).read()
check(
    "the server, not the client, decides whether text may be sent",
    note_src.count("hasAiConsent(db, user.id)") >= 2,
    f"hasAiConsent reads in note.ts: {note_src.count('hasAiConsent(db, user.id)')}",
)
check(
    "the client no longer asserts consent",
    "allowAi" not in form_src and "allowAi" not in list_src,
    "a write can still claim consent the server did not record",
)

# The provider's terms differ by plan, and the free tier trains on what is sent.
# The notice the user actually reads must say so; this catches a copy edit that
# quietly drops the disclosure.
i18n = os.path.join(ROOT, "frontend", "src", "lib", "i18n")
th_copy = io.open(os.path.join(i18n, "th.ts"), encoding="utf-8").read()
en_copy = io.open(os.path.join(i18n, "en.ts"), encoding="utf-8").read()
check(
    "the Thai consent copy states the provider's use of the text",
    "ปรับปรุงและพัฒนาผลิตภัณฑ์" in th_copy and "ผู้ตรวจของ Google" in th_copy,
    "the free-tier disclosure is missing from the Thai consent text",
)
check(
    "the English consent copy states the provider's use of the text",
    "improve and develop Google products" in en_copy and "human reviewers" in en_copy,
    "the free-tier disclosure is missing from the English consent text",
)
check(
    "the privacy notice names the plan and its consequence",
    "โควตาฟรีของ Gemini API" in th_copy and "free tier of the Gemini API" in en_copy,
    "the privacy notice does not say which plan is in use",
)

# Demo mode: only the seed may reach the provider, and prompt images stay off
# until a paid plan is in place. These read the guards, not the UI.
ai_source = io.open(
    os.path.join(ROOT, "server", "src", "modules", "ai", "ai.ts"), encoding="utf-8"
).read()
rag_source = io.open(
    os.path.join(ROOT, "server", "src", "modules", "ai", "rag.ts"), encoding="utf-8"
).read()
demo_source = io.open(
    os.path.join(ROOT, "server", "src", "modules", "demo", "demo.ts"), encoding="utf-8"
).read()
check(
    "the demo sends only sample entries to the provider",
    ai_source.count(".eq('is_sample', true)") >= 2
    and "match_sample_only: DEMO_SAMPLE_ONLY" in rag_source
    and "is_sample: true" in demo_source,
    "a visitor's own entry can reach the provider in demo mode",
)
check(
    "prompt images are off unless enabled",
    "if (!AI_IMAGES_ENABLED)" in ai_source and "AI_IMAGES_ENABLED" in ai_source,
    "the demo can call the image provider without a paid plan",
)

# BR-06 says the API enforces consent, and DT-1 now has a consent column. Both are
# claims about code, so the gate reads the code.
business_th = read(DOCS, "02-requirements", "BUSINESS-RULES.md")
business_en = read(DOCS, "en", "02-requirements", "BUSINESS-RULES.md")
consent_guards = ai_source.count("denyWithoutConsent(db, user.id, set)")
check(
    "BR-06 names the API guard that exists",
    consent_guards >= 5
    and "consent_required" in business_th
    and "consent_required" in business_en
    and "403" in business_th,
    f"guards in ai.ts: {consent_guards}",
)
check(
    "DT-1 carries the consent dimension",
    "มีความยินยอม" in business_th and "Consent on record" in business_en,
    "the search decision table ignores consent again",
)

# Process flows: the consent branch, the backfill, and the real export source.
flows_th = read(DOCS, "03-modeling", "PROCESS-FLOWS.md")
flows_en = read(DOCS, "en", "03-modeling", "PROCESS-FLOWS.md")
check(
    "PF-01 carries the no-consent branch and the backfill",
    "ผู้ใช้ยังไม่ยินยอม" in flows_th
    and "สร้างใหม่ภายหลังได้โดยไม่ต้องบันทึกซ้ำ" in flows_th
    and "Without consent" in flows_en,
    "the write flow promises an index on every save again",
)
check(
    "PF-03 exports from /export and can withdraw consent",
    "GET /export" in flows_th and "ถอน" in flows_th and "GET /export" in flows_en,
    "the settings flow points at the wrong export source",
)

# The architecture must name the runtime that actually serves the API and the module
# that gates outbound data.
arch_th = read(DOCS, "03-modeling", "C4-ARCHITECTURE.md")
arch_en = read(DOCS, "en", "03-modeling", "C4-ARCHITECTURE.md")
check(
    "the architecture names the Node runtime and the consent module",
    "ElysiaJS บน Node" in arch_th
    and "consentRoutes" in arch_th
    and "imageRoutes" in arch_th
    and "ElysiaJS on Node" in arch_en
    and "consentRoutes" in arch_en,
    "the component list or the runtime is out of date again",
)

# The data dictionary must carry every personal column the code writes.
data_model_th = read(DOCS, "03-modeling", "DATA-MODEL.md")
data_model_en = read(DOCS, "en", "03-modeling", "DATA-MODEL.md")
missing_columns = [
    name
    for name in ("mood", "mood_intensity", "mood_mix", "is_sample", "ai_consent_events")
    if name not in data_model_th or name not in data_model_en
]
check("the data model lists the mood, sample and consent fields", not missing_columns, ", ".join(missing_columns))
check(
    "the data model no longer says an entry needs saving again",
    "จนกว่าจะบันทึกซ้ำ" not in data_model_th and "until it is saved again" not in data_model_en,
    "the old backfill claim is back",
)

# Sequence diagrams: consent is part of the flow, and chat does not return citations.
seq_th = read(DOCS, "03-modeling", "SEQUENCE-DIAGRAMS.md")
seq_en = read(DOCS, "en", "03-modeling", "SEQUENCE-DIAGRAMS.md")
check(
    "the sequence diagrams carry the consent step",
    "เริ่มด้วยการตรวจความยินยอม" in seq_th and "begin with the consent check" in seq_en,
    "the flows send text without the gate again",
)
check(
    "the chat sequence no longer promises citations",
    "คำตอบพร้อมการอ้างอิง" not in seq_th and "with references" not in seq_en,
    "the chat payload does not contain references",
)

# Privacy flow: the provider's free-tier use is the fact a reader must not miss,
# and the tag column was wrong (the context carries the date and text only).
dfd_th = read(DOCS, "03-modeling", "DFD-PRIVACY.md")
dfd_en = read(DOCS, "en", "03-modeling", "DFD-PRIVACY.md")
check(
    "the privacy flow names the free-tier use of the text",
    "ปรับปรุงผลิตภัณฑ์" in dfd_th and "improve its products" in dfd_en,
    "the privacy flow hides what the provider does with the text",
)
check(
    "the privacy flow says the tag stays on the server",
    "แท็ก" in dfd_th and "ไม่ออกไป" in dfd_th and "Tag | diary_entries | Does not leave" in dfd_en,
    "the inventory sends the tag out again",
)
check(
    "the privacy flow uses the two numbered views",
    "d14-dfd-l1a.png" in dfd_th and "d14-dfd-l1b.png" in dfd_th
    and "| F18 |" in dfd_th and "| F18 |" in dfd_en,
    "the single-figure flow is back",
)

# The wireframes must follow the routes that exist, and the font table must list the
# families the app actually loads.
ui_th = read(DOCS, "04-design", "UI-WIREFRAMES.md")
ui_en = read(DOCS, "en", "04-design", "UI-WIREFRAMES.md")
check(
    "the wireframes name the write page and recovery",
    "/write" in ui_th and "/forgot-password" in ui_th and "/write" in ui_en and "/forgot-password" in ui_en,
    "the screen inventory loses the page login lands on",
)
check(
    "the wireframe font table matches the loaded families",
    "Mali" in ui_th and "Mali" in ui_en and "Fredoka" not in ui_th and "Fredoka" not in ui_en,
    "a font that is no longer loaded is back in the token table",
)
wireframe_dir = os.path.join(DOCS, "assets", "wireframes")
wireframe_files = sorted(glob.glob(os.path.join(wireframe_dir, "d15-*.png")))
check(
    "the wireframes embed six rendered drafts",
    ui_th.count("../assets/wireframes/d15-") == 6
    and ui_en.count("../assets/wireframes/d15-") == 6
    and len(wireframe_files) == 6,
    f"images on disk: {len(wireframe_files)}",
)

# ---------------------------------------------------------------- standards carry their year
for label, path in [("D-00", os.path.join(DOCS, "README.md")),
                    ("D-01", os.path.join(DOCS, "00-case-study", "CASE-STUDY.md")),
                    ("D-05", os.path.join(DOCS, "02-requirements", "SRS.md")),
                    ("D-18", os.path.join(DOCS, "05-quality", "NFR-SPEC.md"))]:
    text = io.open(path, encoding="utf-8").read()
    if "25010" in text:
        check(f"{label} cites 25010:2023", "25010:2023" in text)
    if "29148" in text:
        check(f"{label} cites 29148:2018", "29148:2018" in text)

# ---------------------------------------------------------------- every summary carries its date
for label, path, needle in [
    ("D-00 TH", os.path.join(DOCS, "README.md"), "ปรับปรุงล่าสุด"),
    ("D-01 TH", os.path.join(DOCS, "00-case-study", "CASE-STUDY.md"), "ปรับปรุงล่าสุด"),
    ("D-02 TH", os.path.join(DOCS, "01-discovery", "PRODUCT-BRIEF.md"), "ปรับปรุงล่าสุด"),
    ("D-00 EN", os.path.join(DOCS, "en", "README.md"), "Last updated"),
    ("D-01 EN", os.path.join(DOCS, "en", "00-case-study", "CASE-STUDY.md"), "Last updated"),
    ("D-02 EN", os.path.join(DOCS, "en", "01-discovery", "PRODUCT-BRIEF.md"), "Last updated"),
]:
    check(f"{label} has a last-updated row", needle in io.open(path, encoding="utf-8").read())

# STATUS is the one-page snapshot a reader trusts first. Its test and table counts
# went stale for weeks while every other gate stayed green.
status_doc = io.open(os.path.join(ROOT, ".qa", "STATUS.md"), encoding="utf-8").read()
status_row = next((line for line in status_doc.split("\n") if line.startswith("| Tests |")), "")
check(
    "STATUS states the derived test counts",
    f"{server_tests} server" in status_row and f"{frontend_tests} frontend" in status_row,
    status_row[:100],
)
check(
    "STATUS does not describe the old database",
    "8 tables" not in status_doc and "15 tables" in status_doc,
    "the table count in STATUS is stale",
)

# ---------------------------------------------------------------- operations
# The schema now moves by a script, not by memory. These checks keep the tool, its
# package entry points and the written order from drifting apart.
migrate_script = os.path.join(ROOT, "server", "scripts", "migrate.ts")
server_pkg = io.open(os.path.join(ROOT, "server", "package.json"), encoding="utf-8").read()
deploy_doc = io.open(os.path.join(ROOT, ".qa", "DEPLOYMENT.md"), encoding="utf-8").read()
check(
    "the migration runner exists with a verify gate",
    os.path.exists(migrate_script)
    and '"migrate": "bun run scripts/migrate.ts"' in server_pkg
    and '"migrate:verify"' in server_pkg,
    "server/scripts/migrate.ts or its package scripts are missing",
)
check(
    "the deployment register puts the schema before the code",
    "Schema before the code" in deploy_doc
    and "bun run migrate --verify" in deploy_doc
    and "bun run migrate --apply" in deploy_doc
    and "D12" in deploy_doc,
    "the order, the commands or the gap entry is missing",
)
demo_migration = read(ROOT, "server", "migrations", "2026-12-04_demo_sample.sql")
check(
    "the demo migration raises ef_search the way Supabase allows",
    "set_config('hnsw.ef_search'" in demo_migration
    and "set hnsw.ef_search" not in demo_migration
    and "language plpgsql" in demo_migration,
    "the header SET clause fails with 42501 on the Supabase role",
)
check(
    "the statement splitter is shared with the runner and tested",
    os.path.exists(os.path.join(ROOT, "server", "src", "lib", "sql-statements.ts"))
    and os.path.exists(os.path.join(ROOT, "server", "tests", "sql-statements.test.ts"))
    and "splitStatements" in io.open(migrate_script, encoding="utf-8").read(),
    "the runner no longer imports the tested splitter",
)

# The house style bans the em dash in client prose. Captions now use an en dash.
emdash_files = []
for root, dirs, files in os.walk(DOCS):
    if "assets" in root:
        continue
    for name in files:
        if not name.endswith(".md") or name == "DOCUMENT-PLAN.md":
            continue
        path = os.path.join(root, name)
        if "\u2014" in io.open(path, encoding="utf-8").read():
            emdash_files.append(os.path.relpath(path, ROOT))
check("no em dash in the document set", not emdash_files, ", ".join(emdash_files[:4]))

# The portfolio keeps its own copy of every PDF. On 6 December those copies were
# from 30 November, so the site still showed the layout the rebuild had fixed.
portfolio_docs = os.path.join(os.path.dirname(ROOT), "oranut-blueprint", "assets", "docs")
if os.path.isdir(portfolio_docs):
    drift = []
    for src_dir, dst_dir in [
        (os.path.join(ROOT, "output", "pdf"), portfolio_docs),
        (os.path.join(ROOT, "output", "pdf", "en"), os.path.join(portfolio_docs, "en")),
    ]:
        for name in os.listdir(src_dir):
            if not name.endswith(".pdf"):
                continue
            src = os.path.join(src_dir, name)
            dst = os.path.join(dst_dir, name)
            if not os.path.exists(dst):
                drift.append("missing " + name)
                continue
            with open(src, "rb") as a, open(dst, "rb") as b:
                if hashlib.sha256(a.read()).hexdigest() != hashlib.sha256(b.read()).hexdigest():
                    drift.append("stale " + name)
    check("the portfolio copies match the built PDFs", not drift, ", ".join(drift[:4]))
else:
    check("the portfolio copies match the built PDFs", True, "portfolio folder not present")

# Every stated count must match the register it summarises. The scanner lives in
# its own file so the patterns can be reviewed and extended.
import subprocess
claim_run = subprocess.run(
    [sys.executable, os.path.join(ROOT, "scripts", "qa_doc_claims.py")],
    capture_output=True,
    text=True,
    # The scanner prints Thai. On Windows a pipe is decoded with the ANSI code
    # page unless the encoding is named, and a Thai byte then raises inside the
    # reader thread and leaves stdout as None.
    encoding="utf-8",
    errors="replace",
)
check(
    "no document states a stale count",
    claim_run.returncode == 0,
    (claim_run.stdout.strip().splitlines()[-1] if claim_run.stdout.strip() else "scanner failed"),
)

ref_run = subprocess.run(
    [sys.executable, os.path.join(ROOT, "scripts", "qa_doc_refs.py")],
    capture_output=True,
    text=True,
)
check(
    "every identifier and relative link resolves",
    ref_run.returncode == 0,
    (ref_run.stdout.strip().splitlines()[-1] if ref_run.stdout.strip() else "reference scan failed"),
)

# ---------------------------------------------------------------- report
failed = 0
for label, ok, detail in results:
    print(f"{'PASS' if ok else 'FAIL':4} {label:42} {detail}")
    failed += 0 if ok else 1

print()
print(f"RESULT: {'PASS' if failed == 0 else 'FAIL'}  ({len(results)} checks, {failed} failed)")
sys.exit(1 if failed else 0)
