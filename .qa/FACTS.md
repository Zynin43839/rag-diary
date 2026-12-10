# Document facts register

One row per fact that appears in more than one document. The **source** column names the file where
the number is derived; every other copy must match it. `scripts/qa_facts.py` derives each number from
its source and fails when a copy drifts. It runs inside the project gate.

Last full run: 7 December 2026, 151 checks, 0 failed.

| # | Fact | Source (where it is derived) | Value | Copies that quote it |
| --- | --- | --- | --- | --- |
| 1 | Documents in the set | `output/pdf/*.pdf` | 25 | D-00, D-01, site, README |
| 2 | Functional requirements delivered | `docs/02-requirements/SRS.md` (headings, minus those marked v2.0) | 18 | D-01, D-02, D-06, D-22, site, deck |
| 3 | Quality requirements delivered | `docs/05-quality/NFR-SPEC.md` (headings, minus v2.0) | 8 | D-01, D-02, D-22, site |
| 4 | API endpoints | `docs/04-design/API-CONTRACT.md` (summary table rows) | 22 | D-01 (TH/EN), site (TH/EN) |
| 5 | Risks in the register | `docs/05-quality/RISK-REGISTER.md` section 4 | 15 | D-01 (TH/EN), site (TH/EN) |
| 6 | Wireframes | `docs/04-design/UI-WIREFRAMES.md` section 6 | 6 | D-01 (TH/EN), site (TH/EN) |
| 7 | Architecture decision records | `docs/04-design/ADR.md` headings | 14 | D-01 |
| 8 | Test cases | `docs/05-quality/TEST-PLAN.md` | 27 | D-01, D-02, D-18 |
| 9 | Stakeholders | `docs/01-discovery/STAKEHOLDER-MATRIX.md` section 3 | 9 | D-02, D-03 |
| 10 | Personas | `docs/01-discovery/PRODUCT-BRIEF.md` section 6 | 3 | D-03 section 3.1 |
| 11 | System user types | `docs/02-requirements/SRS.md` section 2.3 | 2 (+1 planned) | D-02, D-03 |
| 12 | Traceability rows | `docs/02-requirements/TRACEABILITY-MATRIX.md` | 26 | D-01, D-02 |
| 13 | Gate size | the gate run itself | **259** | README, site (TH/EN), D-20; 257 on 3 Dec, 259 from 7 Dec as the gate grew |
| 14 | Browser tests | `npx playwright test --list` in `frontend/` | **138** (16 + 14 + 14 + 14 + 14 + 33 + 33) | README, site, decks; 108 before the suite grew, recounted 10 Dec 2026 |
| 15 | Automated tests | 78 server + 19 frontend | **97** (89 before the eight splitter tests) | D-20 updated on 3 Dec; site and decks do not quote this figure |
| 16 | RLS checks | security run | 13/13 | site, D-01 |
| 17 | Slides | `assets/media/deck.html` sections | 22 | D-00, D-01, site |
| 18 | Film length | `assets/media/rag-diary-demo.mp4` | 2:50 | D-01, site |

## Values that must never reappear

| Value | Replaced by | Why it is forbidden |
| --- | --- | --- |
| 250 checks | 253 | gate grew on 30 Nov |
| 22 automated tests | 78 | test count was wrong until 30 Nov |
| 15 endpoints | 19 | two more routes were missing: `POST /ai/index`, `POST /notes/:id/image` |
| 17 endpoints | 19 | and two more still: `POST /auth/forgot`, `POST /auth/reset` |
| 7 screen wireframes | 6 | D-15 has six |
| 11 risks | 14 | R-14 added with the administrator role |
| 14 risks | 15 | R-15 added after the first production migration |
| 15 FR | 18 | FR-16 password recovery was missing from the requirements, and FR-18 (mood) and FR-19 (server-side painting) were delivered features with no requirement at all |
| 16 FR | 18 | the same move, and it survived a whole review round because the checker only forbade 15 |
| 16 functional requirements | 18 | English copy of the same stale count in D-06, D-07 and D-22 |
| 253 checks | 257 | the facts checker and the consent-rule checks were added on 1 and 3 December |
| 257 checks | 259 | the gate grew again on 7 December |
| 11 ADRs | 14 | ADR-12 to ADR-14 were written after the first count |
| 108 browser tests | 138 | the suite grew to 138 tests, recounted with `playwright test --list` on 10 December 2026. A dated run record may still say 108 when that is the size at that date |
| Elysia (Bun) | Elysia on Node | the API has run on Node since ADR-10 |
| Oranut_s | Oranut's | typo in the terminal prompt |

## How to change a fact

1. Change it in the **source** file only.
2. Update the copies the register lists.
3. Run `python scripts/qa_facts.py`. A green run means no copy was missed.
4. If the source value itself changes, update this register in the same commit.

The changelog (`docs/DOCUMENT-PLAN.md`) is excluded from the stale scan on purpose: it records what
was true in each round, so an old number there is history, not a defect.
