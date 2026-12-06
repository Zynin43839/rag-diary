# Document review log

Started 1 December 2026. One entry per document, in reading order. Nothing here is pushed until the
whole set has been read.

## How each document is read

The owner reads the document; the agent writes three headings before it: purpose, key terms and data,
and whether the content is current. Findings are recorded here with a class, and are fixed only after
the owner says so.

**Where the code lives for each claim.** `.qa/CODE-MAP.md` maps every document, requirement, endpoint and
test to the file and symbol that carries it, so a review can follow a claim into the code instead of trusting
the prose.

## D-00 README (cover and contents)

Read in full: 130 lines, Thai source, 15 KB PDF.

**Purpose.** The cover page for the 25-document set: what it is, who should read it, and the index.
It sells the method rather than the code, and states plainly that the project is self-initiated and
written from the perspective of a small team using roles instead of names.

**Findings.**

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | The document says "จัดทำ 15 ต.ค. 2569 · ตรวจทาน 25 ต.ค. 2569" while the PDF was rebuilt on 30 Nov. A reader cannot tell which date is the current one | Cosmetic | open: add a "last updated" line |
| 2 | It lists a 30-second clip as a deliverable. The file exists (`output/clip/RAG-Diary-Project-Clip.mp4`, 2.4 MB) but the portfolio only publishes the 2:50 film, so a reader cannot find the clip | Cosmetic | open: link it, or say it is not published |
| 3 | The standards are named without a year, and the surrounding verbs ("ตาม", "สอดคล้อง", "follows", "built on") imply conformance. The set has no certificate | Material | **fixed locally** (see below) |

## Standards claims across the set

The owner has no certification and asked for the claim to say only that the verification method
references the two standards. 19 replacements were applied to 11 files, and a disclaimer line was
added to D-00 in both languages:

- Thai: "ประยุกต์ใช้แนวทาง ISO/IEC 25010:2023 และ ISO/IEC/IEEE 29148:2018" instead of "ตาม".
- English: "applies the guidance of ..." instead of "follows" or "built on".
- Disclaimer: the set applies the guidance and is not certified by ISO or any other body.

Files: `docs/README.md`, `docs/00-case-study/CASE-STUDY.md`, `docs/02-requirements/SRS.md`,
`docs/05-quality/NFR-SPEC.md` (kept as a factual mapping), `docs/06-delivery/CHANGE-REQUEST-LOG.md`,
`docs/DOCUMENT-PLAN.md`, the same five under `docs/en/`, and both portfolio home pages.

Strong-claim scan after the edit: 0 lines left with "ตาม ISO", "สอดคล้อง ISO", "follows ISO",
"Built on ISO", "following ISO" or "Align with ISO".

**Not rebuilt, not pushed.** The 50 PDFs in `output/pdf` and the copies on the portfolio still carry
the old wording until the whole set is read and rebuilt once.

## D-01 Case Study

Read in full: 126 lines, Thai source.

**Purpose.** The narrative version of the project for someone who will read only one document: the
problem, the goals, what was produced in each BA/SA phase, the outcome, and the limits. Every claim in
it has a source document behind it, which the last table links.

**Cross-checks against the sources.** FR 15, NFR 8, US 10, UC 6, BR 10, PF 3, SEQ 6, WF 6, API 15,
ADR 11, risk 13, TC 24, ROADMAP 3 all match their source document. Traceability "23 items" matches the
matrix, which counts 15 FR + 8 NFR.

**Findings.**

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | It says "9 คำขอจริง (CR-01 ถึง CR-09)" but the change log now holds 10 (CR-10, added 11 Nov) | Material | **closed 6 Dec**: the log holds 16 and the case study states 16 (CR-01 to CR-16) |
| 2 | The portfolio's project card says "7 หน้าจอ" and "ทะเบียนความเสี่ยง 11 รายการ", while D-15 has 6 screens and D-19 has 13 risks. The document is right and the **website is wrong** | Material | open: fix the site, not the document |
| 3 | "วันที่จัดทำ 15 ต.ค. 2569" with no "last updated", same as D-00 | Cosmetic | open |

**Still true today:** the limits section (no real-user test yet, AI image quota) is accurate, and the
deployment claim holds.

## Correction: the "15 API endpoints" claim

The first pass counted the endpoint table with a pattern instead of reading the contract. That was the
wrong method, and the owner caught it. After reading all 338 lines of D-16 and listing every route the
server registers:

| Count | Detail |
| --- | --- |
| 15 | documented in D-16 section 4, each with its own section 5.1 to 5.15 |
| **17** | product routes the server actually exposes: the 15 plus `POST /ai/index` (`ai.ts:40`) and `POST /notes/:id/image` (`image.ts`) |
| 4 | operational: `GET /health`, `GET /`, `GET /demo/reset`, `POST /demo/reset` |

Both undocumented routes answer 401 on production, so they exist and are auth-guarded. Neither is named
anywhere in the 25 Thai documents (grep returns nothing).

**Finding.** D-16 line 21 says "ปลายทางทั้งหมด 15 เส้น" (all endpoints). It is 15 endpoints *in the
contract*, not all of them. The missing one a reader will notice is the server-side painting route,
because the app visibly renders it.

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 4 | Two live product endpoints are absent from D-16, from the traceability matrix and from every other document | Material | **fixed** in D-16 and D-01: 17 endpoints, `5.16 POST /ai/index` and `5.17 POST /notes/:id/image`, 304 added to the error table, rate limits and auth groups updated. The traceability matrix still does not map the image route |
| 5 | The portfolio card repeats "15 ปลายทาง" and also says "wireframe 7 หน้าจอ" and "risk 11" | Material | open: three numbers on one line, fixed together with the site pass |

**Still to propagate:** `DOCUMENT-PLAN.md:194` records the translation round as covering 15 endpoints. That
is a historical entry, so it stays; a reader should not treat it as the current count.

## D-02 Product Brief

Read in full: 127 lines, Thai source. The brief is the business layer above the SRS: why the product
exists, what success looks like, what is inside and outside version 1.0, and what is assumed.

**Cross-checks.** 5 pain points, 5 goals with metrics, 7 in-scope items, 5 out-of-scope items, 2
assumptions and 3 constraints all match their own tables. `OS-05` points at CR-09, which exists. `C-01`
says rate limiting shipped on 12 Nov 2026, which matches D-16 section 7. `G-04` (p95 ≤ 3.5 s) matches
NFR-01.

**Findings.**

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | Section 7 "Stakeholders" lists four groups (PO, end user, dev, provider) while D-03 registers nine (adds QA, DPO, Ops, BA/SA). The brief does not say it is a subset, so a reader comparing the two documents sees a contradiction | Material | **fixed**: section 6 now opens with the three layers (2 system users, 3 personas, 9 stakeholders) and section 7 points at D-03 for the full register |
| 2 | The personas table includes an Admin persona that version 1.0 explicitly excludes (OS-02), and it merges Admin with Ops, two different roles | Material | **fixed**: the row is gone; Administrator is now a v2.0 role described outside the persona table, metadata only, consent per action, audit log; OS-02 reworded to match |
| 3 | No "last updated" line, as in D-00 and D-01 | Cosmetic | **fixed** in D-00, D-01 and D-02 (both languages) |
| 4 | The Guest persona needs "try it without commitment", but the product has no guest mode: only the shared demo account with published credentials. The brief does not say how that need is met | Cosmetic | **fixed**: the brief now names the demo account as the answer |

## Administrator as a consent-gated v2.0 role

Owner's decision: an administrator may exist, but only with the data owner's consent before any action.
Applied to six documents in both languages, with the v1.0 counts left intact (15 FR, 8 NFR, 23
traceability rows):

| Document | What was added |
| --- | --- |
| D-05 SRS | a third user type row, `FR-16` marked Could (v2.0) with Given/When/Then criteria, and a verification row that says it is untested |
| D-07 Use Cases | `UC-07` grant and withdraw consent, with main, alternative and exception flows, plus an include to UC-01 |
| D-18 NFR | `NFR-09` administrator privacy as a quality scenario: metadata only, consent per action, audit log for 100 percent of accesses |
| D-19 Risk | `R-14` administrator exceeds the granted scope (likelihood 2, impact 5, High), added to the heat map |
| D-22 Roadmap | section 4.4 "release v2.0", and FR-16 added to the Could line |
| D-09 Traceability | a note that FR-16 sits outside the 23 v1.0 requirements because no screen, endpoint or test exists |

**Honest limit:** the product has no administrator role in code (0 lines), no role field and no admin
endpoint. Everything above is a plan, and each document says so in its own words.

## The gate grows with every finding

The rule the owner set: every finding becomes a check, or it will come back. `scripts/qa_facts.py` now
holds 48 checks and covers each defect found so far:

| Finding | Check that now catches it |
| --- | --- |
| D-16 listed 15 endpoints while the server exposed more | the script reads every route in `server/src` and compares the set with the contract table, in both directions |
| The first run of that check found two more (`/auth/forgot`, `/auth/reset`) | the same check, immediately |
| D-02 had four personas, one of them an admin that did not exist | persona rows must be 3, and no admin row may appear |
| D-02 and D-03 disagreed on who the stakeholders are | D-02 must point at the nine, and D-03 must carry the persona map |
| D-03's communication plan skipped one stakeholder | the plan must have nine rows |
| Standards were cited without an edition | every file that names 25010 must say `:2023`, and every 29148 must say `:2018` |
| Three summaries had no revision date | D-00, D-01 and D-02 must each carry a last-updated row in both languages |
| A delivered requirement could be missing from the gap analysis, the user stories or the matrix | three checks assert that every delivered FR id appears in D-04's gap table, in D-06 and in the RTM |

**Open finding from the same check:** `POST /auth/forgot` and `POST /auth/reset` are delivered and
reachable from the app, but the SRS has no requirement for password recovery. Both rows are mapped to
FR-01 (account lifecycle) as a placeholder, which is not accurate. Either FR-17 is added (and the
delivered FR count becomes 16), or the two rows are marked as outside the requirement set.

**Closed 1 Dec:** FR-16 "password recovery by email" (Must) was added to D-05 with three Given/When/Then
criteria, wired into UC-01, D-06 (US-01), D-09 (row plus summary 23 to 24), D-20 (TC-25) and D-22. The
planned administrator requirement moved from FR-16 to FR-17 so the delivered set stays contiguous.

## Number changes so far

Every number that moved, with where it was quoted. `.qa/FACTS.md` keeps the register and
`scripts/qa_facts.py` checks it inside the gate.

| Fact | Before | After | Where it was corrected |
| --- | --- | --- | --- |
| API endpoints | 15 | **19** | D-16 TH/EN (four added: `/ai/index`, `/notes/:id/image`, `/auth/forgot`, `/auth/reset`), D-01 TH/EN, site TH/EN |
| Risks | 13 | **14** | D-19 (R-14), D-01 TH/EN, site TH/EN |
| Wireframes | 7 (site only) | **6** | site TH/EN (the document was always right) |
| Personas in D-02 | 4 (one was Admin) | **3** + one planned role | D-02 TH/EN |
| Stakeholders listed in D-02 | 4, unexplained | 4 with a pointer to the 9 in D-03 | D-02 TH/EN |
| Communication plan rows | 8 | **9** | D-03 TH/EN |
| FR delivered | 15 | 15, plus FR-16 planned | D-05 TH/EN (FR-16 is outside the count) |
| NFR delivered | 8 | 8, plus NFR-09 planned | D-18 TH/EN |
| Standards cited | no year | **25010:2023, 29148:2018** | 11 files, both languages |
| Gate size | 253 | **254** (the facts checker is one more command) | register updated; the site, README and decks still say 253 until the batch fix |
| Functional requirements delivered | 15 | **16** | D-05 (FR-16 password recovery; the planned admin FR moved to FR-17), D-01 TH/EN, D-02, D-06, D-22, site TH/EN |
| Test cases | 24 | **25** | D-20 (TC-25 password recovery), D-01 TH/EN, site TH/EN |
| Traceability rows | 23 | **24** | D-09 TH/EN (FR-16 row plus the summary counts) |


## Deferred until the set has been read

The owner's instruction: items that need a code-to-document comparison run after all 25 documents have
been read, not during the review.

| Item | Why it waits |
| --- | --- |
| Rate-limit parity: compare the numbers in `auth.ts`, `note.ts`, `ai.ts` and `data.ts` with the limits table in D-16 | it is a code-to-document check, and more limits may appear as later documents are read |
| Mutation test for `scripts/qa_facts.py`: break a copy on purpose and confirm the gate fails | proves the checker itself, so it should run once, against the finished set |
| Rebuild the 50 PDFs and re-push | one rebuild at the end, not twenty-five |

## D-03 Stakeholder Matrix

Read in full: 101 lines, Thai source. The register answers who has a stake, how much power and interest
each one carries, how to engage them, and who decides what.

**Cross-checks.** Nine stakeholders (SH-01 to SH-09) appear in the register, the power/interest matrix
and the engagement table without a gap. The RACI covers seven of them (the two end-user rows and the
supplier are left out, which is defensible: they do not decide).

**Findings.**

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | The communication plan has eight rows; SH-09 (BA/SA) is missing. The author is the one communicating, so it reads as an oversight rather than a decision | Cosmetic | **fixed**: nine rows now |
| 2 | Nothing links the nine stakeholders to the three personas in D-02. Section 9 says the brief is "the source of personas", but a reader cannot tell that SH-02 and SH-03 are the Casual and Reflective personas, and that Guest is not a stakeholder at all | Material | **fixed**: new section 3.1 maps SH-02 and SH-03 to their personas, lists the internal team and the supplier as non-personas, and explains why Guest is absent |
| 3 | The new v2.0 administrator role has no place here. That is arguably correct (an administrator is a user role, not a stakeholder), but the document never says so, and after the D-02 change a reader will look for it | Cosmetic | **fixed**: one sentence in section 8 says an administrator is a user role, not a stakeholder |

## D-04 AS-IS / TO-BE

Read in full: 105 lines, Thai source. The document argues where the requirements come from: the current
way of writing and reviewing a diary, six pain points, seven gaps, and how each gap maps to a requirement.

**Cross-checks.** PP-01 to PP-06 (6) and GAP-01 to GAP-07 (7) match D-01's summary. Both diagrams exist as
`.drawio` and exported `.png`. The column that carries numbers (search success ~40 percent, 3 to 5 minutes
per search) is labelled as a demonstration assumption in the text and again in section 7, which is honest.

**Findings.**

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | GAP-05 lists FR-01, FR-02, FR-03, FR-13, FR-14 and FR-15 but not FR-16 (password recovery), which is now a delivered Must under the authentication gap and is mapped to GAP-05 in D-09 | Material | **fixed**: FR-16 added to GAP-05 in both languages, and three new checks assert that every delivered FR appears in a gap row, in D-06 and in the RTM |
| 2 | The steps in 3.1 and 4.1 were one line each, with no actor, no tool, no time and no failure point, so a reader could not see where a pain point came from | Material | **fixed**: both are tables now; AS-IS carries the tool, the time and the stumble that produces each PP, and TO-BE carries what the system does plus the test case that proves it |
| 3 | The gap table mapped gaps to requirements but never said how anyone would know a gap had closed | Material | **fixed**: two columns added, "verified by" (test case ids) and priority (MoSCoW) |
| 4 | Section 6 promised "within seconds" and "found by meaning" with no numbers | Material | **fixed**: a fourth column names the measure in PRODUCT-BRIEF (G-01 80 percent, G-03 zero cases, G-04 p95 3.5 s, G-05 80 percent, G-02 40 percent) |
| 5 | The six assumption figures had no method, so they could not be disproved | Material | **fixed**: a paragraph names the method proposed before development (five interviews, twenty surveys, two questions) and says the targets are revised if the answers differ by 20 percent |
| 6 | Nothing said which gaps are deliberately left open in v1.0 | Cosmetic | **fixed**: one sentence points at OS-01, OS-03, OS-04 and OS-05 in D-02 |
| 7 | "จุดที่ทำให้เจ็บจริง" is a literal rendering of "pain point" | Cosmetic | **fixed** in D-01: "จุดที่กระทบหนักที่สุด", and the English "The pain that actually bites" became "What actually causes the trouble" |

The document grew from 105 to 117 lines (Thai) and 106 to 119 (English).

## D-05 SRS

Read in full: 366 lines, Thai source, the largest document in the set (370 after the second-read
fixes below). It turns the business goals into requirements (18 functional and 8 non-functional
delivered, plus one planned) with Given/When/Then criteria and a verification table that applies the
guidance of ISO/IEC/IEEE 29148:2018.

**Cross-checks.** FR-01 to FR-16, FR-18 and FR-19 are delivered; FR-17 is marked v2.0. NFR-01 to NFR-08
match the eight quality characteristics used in D-18. The traceability summary covers UC-01 to UC-07, and
every FR has a verification row.

**Findings.**

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | **Mood tagging on an entry has no requirement and no data-model column.** The app stores `mood`, `mood_intensity` and `mood_mix` on every entry (`frontend/src/lib/moods.ts:27-41`); the composer asks for a feeling, the history list shows mood badges, and the image route reads the values (and answers 400 `mood_missing` without them). The SRS mentions emotion only in FR-11, which summarises a period, and D-12 DATA-MODEL contains no mood column at all | Material | **fixed**: FR-18 and FR-19 added, with criteria, table rows, traceability and verification. D-12 still owes the columns |
| 2 | FR-17 is printed before FR-16 in section 3, so the detail sections are out of order | Cosmetic | **fixed**: the two blocks were swapped |
| 3 | NFR-04 cites WCAG 2.1 AA. 2.2 is the current W3C Recommendation (October 2023) and 2.1 remains valid, so naming the target is a decision, not an error | Cosmetic | **fixed**: both languages now state the same claim, applying the guidance to the main colour pairs; no conformance is asserted |
| 4 | Section 5.2 lists four services while the contract documents 19 endpoints. The wording says "main services", so it is not wrong, but a reader may take it as the whole surface | Cosmetic | open |

## Mood, painting and the API contract (fixed in D-00 to D-05, 2 December)

**Code first.** `server/src/modules/data/data.ts` exported only `id, content, tag, created_at`, so a user
who exported their diary lost every recorded feeling while the app kept painting from them. The column
list now carries `mood, mood_intensity, mood_mix`, and a new test (`server/tests/export-columns.test.ts`,
3 tests) asserts the three mood columns are present and that `embedding` and `user_id` never are.

**Every claim was checked against the code before it was written.** Evidence for the two new requirements:

| Claim | Where it exists |
| --- | --- |
| eight mood groups | `server/src/lib/mood-vocabulary.ts`, generated from `design-notes/moods.json` |
| intensity 1 to 3, blend up to 3 | `server/src/modules/notes/note.ts` (POST and PATCH schemas) |
| null clears the mood | `note.ts` PATCH, `t.Union([array, t.Null()])` |
| list returns the mood | `note.ts`, `PUBLIC_COLUMNS` |
| painting needs no external call | `server/src/modules/image/image.ts` imports only the local renderer |
| 960x540 JPEG, private cache, 304 on etag | `image.ts` |
| the composer sends intensity and blend | `frontend/src/components/diary/diaryForm.tsx:48-50` |
| editing can clear the blend | `diaryList.tsx:65` sends `moodMix: null` |

**One inconsistency found:** the weight `w` inside a blend is `0..1` in the notes schema but `0.001..100`
in the image override schema. A stored blend carrying `w = 0` would be refused if passed back as an
override. Not fixed yet; recorded here.

**Documents updated now (D-00 to D-05).**

| Document | Change |
| --- | --- |
| D-05 SRS | FR-18 (record a mood) and FR-19 (paint from the mood on the server), both Must, with Given/When/Then criteria, table rows, traceability rows and verification rows; FR-17 and FR-16 swapped so the detail sections run in order |
| D-04 | GAP-04 now points at FR-11 and FR-18, GAP-07 at FR-11, FR-12 and FR-19 |
| D-02 | IS-02 now reads "with a tag and a mood" |
| D-01 | delivered FR count 16 to 18 |
| D-00 | no change needed: it states the document count, not the requirement count |
| site | the requirements line reads 18 in both languages |

**Still to do in the documents not yet read** (remove a row when its document is reviewed):

| Document | What it still needs |
| --- | --- |
| D-09 Traceability | two rows (FR-18, FR-19) and the summary counts: 24 to 26 |
| D-12 Data Model | the three mood columns with their constraints, and the `w` scale question |
| D-16 API Contract | mood fields in 5.5, 5.6, 5.7; the export sample gains three columns; the image row maps to FR-19 (5.6 and 5.7 now document `indexed` and the 201 status) |
| D-18 NFR | NFR-03 names the two paths: AI needs consent, the local painting does not |
| D-20 Test Plan | TC-26 (mood persists through create, edit, list and export) and TC-27 (painting makes no outbound call); 25 to 27 test cases; the automated-test figure moved to 85 (66 server) when the index-state tests landed |
| site and decks | test-case count 25 to 27 once D-20 changes |

## D-05 second read, 3 December (after FR-18 and FR-19 landed)

Read again in full: 366 lines Thai, then the 399-line English edition for parity. The document had been
edited to add the two requirements, so the second read was checking the new text against the code and
against the rest of the document, not re-reading the unchanged parts.

**Findings and what was done.**

| # | Finding | Evidence | Class | Status |
| --- | --- | --- | --- | --- |
| 1 | "16 FR ที่ส่งมอบ" survived the change to 18, in both languages | TH 235, EN 260 | Material | **fixed**: 18 |
| 2 | The gate could not catch it: its stale list quoted "15" and its own reasons quoted old totals, so a move from 15 to 16 stayed green | `scripts/qa_facts.py` stale list | Material | **fixed**: the check now derives the delivered count and compares every stated claim (`N FR`, `N delivered FRs`, `N functional requirements`, `ความต้องการเชิงหน้าที่ทั้ง N ข้อ`, `FR N ข้อ`, `ข้อกำหนดความต้องการ N ข้อ`, `N requirements with`). Reasons name the fact instead of repeating a value |
| 3 | FR-19 said "no call to an external provider". The route calls Supabase for the row and the rate limit on every request | `image.ts:33-39` | Material | **fixed**: no AI call and no text or prompt leaving; the database read is stated |
| 4 | FR-19 promised 400 when the entry "has no mood", but the renderer prefers `mood_mix`; an entry with a blend and a null primary mood still paints | `lib/image/mix.ts:47-57` | Material | **fixed**: the 400 case is "neither a mood nor a blend" |
| 5 | A blend without a primary mood is a reachable state, and the acceptance criteria did not describe it | `note.ts:91-93` | Material | **decided**: kept as a valid state (the renderer, the list badge and the frontend `mixOf` all prefer the blend, so nothing breaks). Documented in the postcondition and with a criterion instead of adding a cross-field rule to the API |
| 6 | FR-13 did not require the mood in the export, so the code change and its new test had no requirement behind them | `data.ts:6`, `tests/export-columns.test.ts` | Material | **fixed**: the criterion and the pass criterion now name the mood, intensity and blend |
| 7 | Section 5.3 listed the entry columns without the mood, and 2.2 did not mention recording one | TH 288 | Material | **fixed**: both name the mood |
| 8 | FR-12 described the fallback card as "drawn in the machine" / "drawn on the device". There are two different paths: the fallback is a card drawn **in the browser** from the summary (`lib/mood-card.ts`, `moodCardDataUrl`), while FR-19 paints a JPEG **on the server** for the list. The first pass read "on the device" as a mistake and pointed FR-12 at FR-19, which was wrong; corrected the same day | `lib/mood-card.ts`, `AIGenerator.tsx:152-163`, `lib/image/render.ts` | Material | **fixed twice**: FR-12 now names the browser card and keeps FR-19 as a separate path |
| 9 | FR-19 did not cover reroll or the 503 `image_unavailable` path; FR-18 had no display criterion | `image.ts:55`, `ai-errors.ts` | Cosmetic | **fixed**: two criteria on FR-19, one on FR-18 |
| 10 | The Thai edition still said "ตามแนวทางของ ISO/IEC/IEEE 29148:2018" while English said "applying the guidance" and README used "ประยุกต์ใช้แนวทาง" | TH 322 | Material | **fixed**: "โดยประยุกต์ใช้แนวทางของ" |
| 11 | NFR-04 claimed different strength in the two languages: Thai hedged "ในประเด็นหลัก", English asserted "meet WCAG 2.1 AA" | TH 273, EN 298 | Material | **fixed**: both say the main colour pairs apply the guidance; no conformance claimed |
| 12 | The English FR-12 fallback criterion used the label `**AC:**`, so counting criteria per story gave 3 Thai and 2 English | EN 218 | Cosmetic | **fixed**: `**Acceptance:**` |
| 13 | A-01 assumed consent for all text processing, which contradicts FR-19 running without consent | TH 62 | Cosmetic | **fixed**: scoped to features that send data, with FR-19 named as the exception |
| 14 | The gate size was quoted as 253 in the README, both portfolio pages and D-20, while the gate runs 254; the register already recorded 254 | `README.md:143`, site TH/EN, D-20 TH/EN | Material | **fixed**: every copy reads 254, and the stale list now forbids 253 |

**One mapping corrected on evidence.** FR-19 was mapped to UC-05 (the studio). The only caller of
`POST /notes/:id/image` is the list view (`diaryList.tsx:107`), and the acceptance criterion itself says
"when the list is opened", so the requirement now maps to UC-03 in the SRS table, the traceability summary
and D-07, where UC-03 lists FR-19 and its main flow says the painting is drawn on the server.

**The count also lived in three documents that had not been read yet**, so fixing only D-05 would have left
the set contradicting itself: D-07 (both languages), D-06 (both) and D-22 (both, four places each). They now
read 18. D-06 gained US-11 and US-12 with criteria, because changing the sentence to "18 requirements,
100 percent covered" without the two stories would have made the sentence false.

## D-06 User Stories (read 3 December)

Read in full: 160 lines Thai and 162 English, 41 acceptance criteria in each. It turns each delivered
functional requirement into a story told from one of the two personas, with criteria numbered so a test
can cite "US-01 criterion 2".

**Findings and what was done.** The first five were the reason the document could not be trusted as the
basis of the test set: three of them promised behaviour the code does not have.

| # | Finding | Evidence | Class | Status |
| --- | --- | --- | --- | --- |
| 1 | US-03 said an embedding is created automatically for every entry. It is created only when the user has consented; without consent the entry is stored with no vector | `note.ts:80`, `embedOrNull` returning null | Material | **fixed**: the criterion names consent, and a second criterion describes the no-consent case |
| 2 | US-03 said the user is told when indexing fails and can retry. No notice existed: the route swallowed the error, the response carried no state, and the backfill was fire-and-forget | `note.ts:44-47`, `api.ts:82-96` | Material | **fixed in code and document** (see below) |
| 3 | US-03 said an edit updates the index. Without consent the edit clears the vector instead | `note.ts:180-191` | Material | **fixed**: the criterion states both branches |
| 4 | US-01 promised "a working session" after sign-up. The register page branches on `needsEmailConfirmation` and shows "check your email" when confirmation is on | `register/page.tsx:41-49`, `server/auth.ts:47-52` | Material | **fixed**: the criterion now carries the same alternative as FR-01 |
| 5 | FR-05 in D-05 had the same overclaim: no consent condition and no failure state | `SRS.md` FR-05 | Material | **fixed**: description, both conditions, three criteria and the pass criterion now match the code |
| 6 | US-05, US-06, US-07 and US-08 never mention the consent step, although every AI path calls `ensureConsent()` and BR-06/NFR-03 require it | `SemanticSearch.tsx:28`, `DiaryChat.tsx:30`, `AIGenerator.tsx:77,118` | Material | **fixed**: one paragraph in section 2 covers all four, instead of repeating it in each story |
| 7 | US-09 said the export holds all entries but not that it carries the mood, which FR-13 and `EXPORT_COLUMNS` now require | `data.ts:6` | Cosmetic | **fixed** |
| 8 | US-02 described the composer without the mood picker that now sits in the same form | `diaryForm.tsx` | Cosmetic | **fixed**: named as optional |
| 9 | Document control still said "reviewed, round 1" and had no last-updated line; the coverage table jumped from FR-16 to FR-18 with no explanation | `USER-STORIES.md` | Cosmetic | **fixed**: last-updated row added, FR-17 explained as planned v2.0 |

**Decision: option B, a real notice.** The owner chose to implement the missing feedback rather than
weaken the criterion. What changed:

| Layer | Change |
| --- | --- |
| Rule | New `server/src/lib/index-entry.ts`: `embedForEntry` returns `{ embedding, indexed }`, with the provider injectable so the rule is testable. `indexed` is false both when there is no consent and when the provider fails, because both leave the entry out of search |
| API | `POST /notes` answers 201 with `{ entry, indexed }`; `PATCH /notes/:id` adds `indexed` only when the request changed the text |
| Composer | After a save with `indexed: false`, a panel says the entry cannot be found by meaning yet, explains why, and offers "build the index now". The button opens the consent gate when needed; accepting it already backfills |
| Editor | An edit that clears the vector shows an informational toast instead of staying silent |
| Tests | Four tests on the rule, including one that asserts the provider is never called without consent. Server tests 62 to **66**, total **85** |
| Contract | D-16 5.6 and 5.7 document `indexed`. While there, two older errors were corrected: 5.6 said 200 where the route sets 201, and said the entry stays out of search "until it is saved again", when the real path is `POST /ai/index` |

**New checks.** The facts gate now fails if D-16 5.6 stops saying 201, if it stops mentioning `indexed`,
or if `note.ts` stops returning the two together. The checker went from 66 to 69 checks.

## D-07 Use Cases (read 3 December)

Read in full: 283 lines Thai and 285 English. Eight rows: six primary use cases, UC-02a as an included
use case, and UC-07 planned for v2.0.

**Findings and what was done.**

| # | Finding | Evidence | Class | Status |
| --- | --- | --- | --- | --- |
| 1 | **UC-01 never described password recovery**, although the summary row listed FR-16 and the detail row did not. FR-16 is Must and has no other use case | `USE-CASES.md:42` vs `:64`; `/forgot-password` and `/reset-password` exist | Material | **fixed**: FR-16 added to the detail row, an alternative flow covers request, reset and sign-in, and an exception covers an expired link |
| 2 | UC-01 step 4 always created a session and redirected, ignoring the email-confirmation branch | `register/page.tsx:41-49` | Material | **fixed**: step 4 and the postcondition carry both outcomes |
| 3 | UC-02 promised an index on every save, with no consent condition | `note.ts:80` | Material | **fixed**: step 5, the postcondition and an alternative now name consent |
| 4 | The include row said the index "must happen every time a new entry is written" | `USE-CASES.md:266` | Material | **fixed**: "and the user has consented" |
| 5 | UC-04 and UC-05 never mention the consent gate that runs before every AI call | `SemanticSearch.tsx:28`, `AIGenerator.tsx:118` | Material | **fixed**: one paragraph in section 2 covers UC-02, UC-04 and UC-05 |
| 6 | UC-04 said the user "switches to question answering at step 3"; the search and chat panels sit side by side on one page | `search/page.tsx` | Cosmetic | **fixed**: the alternative now describes the chat panel beside the results |
| 7 | The extend relation claimed a user asks for a summary "from the results", but no control links the results to the studio | `SemanticSearch.tsx` has no summary action; the studio lives on `/diary` | Material | **fixed in wording**: the relation now says the summary happens in the studio, on a separate screen. The figure carries a caption that UC-07 is not drawn because it is planned |
| 8 | UC-06 omitted the consent status and the withdraw action, both on the same settings screen | `setting/page.tsx:122-135` | Material | **fixed**: the goal, an alternative and NFR-03 added to its requirements |
| 9 | UC-05 had no quota-exhausted case, although the studio falls back to a card drawn in the browser | `AIGenerator.tsx:126-134`, `lib/mood-card.ts` | Cosmetic | **fixed**: an exception now describes the browser card |

Also corrected: the scope line now explains the eight rows, and the document carries a last-updated line.

**The FR-12 self-correction, recorded here.** Finding 8 of the D-05 second read said FR-12's "drawn on the
device" was wrong and pointed it at FR-19. That was wrong: the studio's fallback is an SVG mood card built
in the browser (`moodCardDataUrl`), while FR-19 paints a JPEG on the server for the list. Both are real and
separate. FR-12 now names the browser card, and the D-05 finding has been rewritten to say so. The cause was
reading "on the device" against the server renderer without checking which screen the criterion described.

**New checks.** The facts gate now parses D-07's summary and detail tables and fails when they disagree, and
fails when a delivered FR is covered by no use case. That is how finding 1 was caught mechanically: the
summary listed FR-16 and the detail row did not. The checker went from 69 to 71 checks.

## Incident, 3 December: the studio could not summarise in production

The owner reported that the live site cannot produce an image from a date range and that no prompt field is
visible. Checked against production rather than the source:

| What was seen | Evidence |
| --- | --- |
| The studio is on `/diary` and has from/to dates, a tag filter and a summary button | live page after signing in with the demo account |
| Pressing "สรุปความทรงจำ" leaves the button on "กำลังรวบรวมเรื่องราว…" and never shows the summary or prompt fields | `POST /api/ai/summarize` returned **500** (`requestId 823a48be-8130-4ffb-a02b-babd28367c6e`), a second attempt hung past 30 s |
| The prompt box only exists after a successful summary | `AIGenerator.tsx:249` renders the summary and prompt fields inside `(summary || generatedPrompt)` |

**Cause.** The default chat model, `gemini-3.5-flash`, is listed by the models endpoint but does not answer.
Measured with the project's own key on 3 December 2026:

| Model | Result |
| --- | --- |
| `gemini-3.5-flash` (the old default) | no answer in 60 s on the native API and on the OpenAI-compatible API |
| `gemini-flash-latest` | HTTP 503, high demand |
| `gemini-2.5-flash` | HTTP 404, no longer available to new users |
| `gemini-3-flash-preview` | HTTP 200 in 1.3-1.6 s on both APIs |

The same model backs `/chat`, so question answering was broken the same way.

**Image generation is separately blocked.** `gemini-3.1-flash-image` returns HTTP 429, quota exceeded, on the
current key. `imageFailure` already maps that to 503 `image_unavailable`, which is why the browser card exists;
no provider image can be produced on this plan today.

**My error, recorded.** In the D-07 review I wrote UC-05 as a working flow — choose a period, get a summary
and a prompt, generate an image — because the component and the route exist in the source. I did not call the
deployed endpoint. The screen exists; the feature did not work. Presence of code was treated as proof of
behaviour, which it is not.

**Fix in the source (not deployed at the time of writing).**

| Change | File |
| --- | --- |
| Default chat model moves to `gemini-3-flash-preview`, with the measurement recorded in a comment | `server/src/lib/ai-config.ts` |
| The summary call gets a 45 s ceiling with no retries, and a provider failure answers 503 `ai_unavailable` instead of a 500 after a hang | `server/src/modules/ai/ai.ts` |
| New smoke test for the three models, printing PASS/FAIL without the key: `python scripts/check_ai_models.py` (`--image` also tries one image) | `scripts/check_ai_models.py` |

Run of the smoke test after the change: chat PASS 1.0 s, embedding PASS 0.5 s, image FAIL 429 quota.

## Consent gate, verified on the live site (3 December)

The owner reported that chat asks for no permission. Checked on the deployed site with the consent flag
removed from `localStorage`, using the demo account:

| Step | What happened |
| --- | --- |
| Submit a chat question with no stored consent | A dialog appeared: "ยินยอมก่อนใช้ฟีเจอร์ AI", naming Google Gemini and the four features that send text, with "ไม่ยินยอม" and "ยินยอมและดำเนินการต่อ" |
| Press "ไม่ยินยอม" | The dialog closed, the consent key stayed empty, and **no request to `/api/chat` was made** |
| Visit `/setting` with no consent | "สถานะ: ยังไม่ยินยอม" and a note that the system will ask on first use. There was **no button to grant it** — only the dialog could |
| Grant consent, revisit `/setting` | "สถานะ: ยินยอมแล้ว" and "เพิกถอนความยินยอม" |

**Why the owner saw no prompt.** Consent is stored in `localStorage` per browser and is asked once. A browser
that has accepted before — including one used for earlier testing — never sees the dialog again, and the chat
gives no sign that consent is already recorded. The settings page is the only place that shows the state.
Withdrawing there brings the dialog back on the next AI action.

**Gap closed.** `/setting` now has a "ให้ความยินยอม" button when consent is absent; it opens the same dialog,
so the permission is findable without triggering a feature first.

**Gaps left open, stated rather than hidden.**

| Gap | Why it matters |
| --- | --- |
| Consent is per browser, not per account, and is not recorded on the server | A user on a second device is asked again; the server has no evidence of when consent was given |
| The server trusts `allowAi` from the client | The consent gate is a client control; a crafted request can claim consent that was never given |
| No automated browser test drives the gate | The new checks read the handlers and fail if `ensureConsent()` stops running before the request, but they cannot prove the dialog renders on the deployed site |

**New checks (4).** `qa_facts` now fails if search, chat, or either AI action stops asking consent before its
request, or if the composer and the editor stop sending the stored `allowAi` flag. The checker went from 71
to 75 checks.

## Server-side consent, 3 December

The owner asked for the consent record to live on the server and be enforced there, and for the wording to
stop implying that sending the text out is safe. What changed:

| Layer | Change |
| --- | --- |
| Database | New `ai_consent_events` table: append-only, one row per grant or withdrawal, with `policy_version` and `created_at`. RLS allows the owner to select and insert; there is no update or delete policy, so history cannot be rewritten. Migration `2026-12-03_ai_consent.sql` |
| API | `GET /consent`, `POST /consent`, `DELETE /consent`. Every route that sends text out (`/ai/index`, `/search/semantic`, `/chat`, `/ai/summarize`, `/ai/imagine`) now answers 403 `consent_required` without a recorded grant |
| Notes | `POST` and `PATCH` no longer trust a client flag: they read the record and decide. An older client still sending `allowAi` is ignored, not obeyed |
| Browser | The localStorage flag is gone. The provider loads the state from the server, the dialog records the grant through the API, and Settings reads the same state |
| Copy | The dialog now says the text leaves the system, that the provider's policy governs retention and storage, that we cannot guarantee either, and that highly sensitive details should be avoided. It also states what we do control: only the user's own entries, HTTPS, the key on the server, and withdraw/export/delete |

**Tests.** Four unit tests on the rule (empty log is not consent, newest row wins, a malformed action is not
consent). Server tests 66 to 70, total 85 to 89.

**Not done at the time of writing.** The migration has not been applied to the production database and the
code is not deployed. Order matters: the table must exist before the API can answer `/consent`, otherwise the
new routes and every AI route fail on a missing table.

**Checks.** Two replaced the old `allowAi` assertion: the server must read `hasAiConsent` in both write paths,
and the client must not send `allowAi` at all. The checker is at 77 checks.

## What the provider does with the text, 3 December

The owner asked what happens to the data after it leaves. Checked against the provider's own terms, not memory.

**Source.** Gemini API Additional Terms of Service, effective 23 March 2026
(`https://ai.google.dev/gemini-api/terms`).

| Plan | What the terms say |
| --- | --- |
| Unpaid (free quota) | Google uses the submitted content and the responses "to provide, improve, and develop Google products and services and machine learning technologies". "Human reviewers may read, annotate, and process your API input and output", with the data disconnected from the account, API key and project first. The same section says: "Do not submit sensitive, confidential, or personal information to the Unpaid Services." |
| Paid (Cloud project with active billing) | Google "doesn't use your prompts ... or responses to improve our products" and processes them under the Data Processing Addendum. Prompts and responses are logged for a limited period solely to detect abuse and for legal disclosures. |

**Which plan this project uses.** The free tier. A call to the image model returned HTTP 429 naming
`generate_content_free_tier_input_token_count` and `generate_content_free_tier_requests`, which only appear on
the unpaid plan. The image model has a limit of 0 on that plan, which is why it never worked.

**What that means.** Diary text is personal data, and the provider's free-tier terms explicitly ask customers
not to submit personal information to it. Before this change the consent dialog said the text would be
processed by Google but not what Google may then do with it, and the privacy notice did not name the plan.
That was the gap the owner pointed at.

**Changed.**

| Where | Change |
| --- | --- |
| Consent dialog | Two new paragraphs: the free tier is named, the terms are quoted in plain words (used to improve products, human reviewers may read), the provider's instruction not to submit personal data is stated, and the entry types to avoid are named |
| Privacy notice | "Where it is sent" now names the free tier and its consequence |
| Policy version | `2026-12-03.2`. Because consent is checked against the version, every earlier grant stops counting and the dialog is shown again with the new text |
| SRS | A-01 and NFR-03 now say the notice must state how the provider uses the text on the current plan |
| Risk register | R-04 raised to 5 x 5 = 25, with the free-tier fact and the two mitigations (enable billing, or keep AI away from sensitive entries) |

**Product decision still open.** Enabling Cloud Billing moves the project to the paid terms: prompts are not
used to improve products, processing falls under the Data Processing Addendum, and the image model becomes
available. Until then the honest position is what the dialog now says. The consent text must be updated again
if billing is enabled, which the version check will force.

**Checks added (3).** The Thai and English consent copy must keep the provider-use disclosure, and the privacy
notice must name the plan. The checker is at 80 checks.

## Demo mode: sample-only AI, abstract images (4 December)

Owner's decision: this is a portfolio demo with no budget, so the AI may run only on seeded sample content, and
image output comes from the abstract mood painting rather than the provider. Billing is for the real version.

| Layer | Change |
| --- | --- |
| Data | `diary_entries.is_sample` marks the seed; index on `(user_id, is_sample)`. Migration `2026-12-04_demo_sample.sql` |
| Search | `match_diary_entries` and `search_diary_entries` take `match_sample_only`; the server passes the demo flag, so only sample rows are searched |
| Indexing | `/ai/index` and `/ai/summarize` add `is_sample = true` in demo mode; a visitor's own entry is never embedded or summarised |
| Images | `/ai/imagine` answers 503 `image_unavailable` in the demo; the studio hides the prompt-image button and says why. The image feature is the server-side abstract painting from the mood (FR-19) and the browser card |
| Seed | `/demo/reset` writes `is_sample: true` on every seeded row |
| Copy | Consent and privacy now say only the sample content is sent, and that the entries a visitor writes stay on the server. Policy version `2026-12-04`, so earlier grants are asked again |
| Switch | `DEMO_SAMPLE_ONLY` defaults to on; a billed deployment sets it to `false` and must rewrite the consent copy. `AI_IMAGES_ENABLED` turns prompt images on |

**What still has to happen.** Apply both migrations (consent, sample) and deploy. The demo data must be reset
once after the migration so the existing seed rows carry the flag; until then the sample filter matches nothing
and AI returns no results.

**Checks (2).** The server must filter twice on `is_sample`, pass `match_sample_only`, mark the seed, and guard
the image route with `AI_IMAGES_ENABLED`. The checker is at 82 checks.

## D-08 Business Rules (read 5 December)

Read in full: 80 lines Thai and 82 English. Ten rules in three groups, plus two decision tables.

**Findings and what was done.** The English edition was settled first and the Thai followed row by row, as the
writing directive requires.

| # | Finding | Evidence | Class | Status |
| --- | --- | --- | --- | --- |
| 1 | BR-03 said an embedding is built as soon as an entry is written. It is built only with consent, and in the demo only for sample rows | `note.ts` `hasAiConsent`, `ai.ts` `is_sample` filter | Material | **fixed** |
| 2 | BR-04 said the index is rebuilt after every edit. Without consent the vector is cleared instead, because it describes text that no longer exists | `note.ts` PATCH branch | Material | **fixed** |
| 3 | BR-06 and assumption 2 described consent as a browser-only gate with account-level evidence still pending. The API now records it and answers 403 | `consent.ts`, five guards in `ai.ts` | Material | **fixed** |
| 4 | BR-02 said every endpoint requires authentication. `POST /demo/reset` runs on a machine secret and touches only the demo account | `demo.ts` `x-demo-key` | Material | **fixed with an explicit exception** |
| 5 | DT-1 invented two "index not ready" branches. The interface has one empty state with a hint that the index may still be building | `SemanticSearch.tsx` empty state | Material | **fixed**: one table with a consent column and the real behaviours |
| 6 | DT-1 ignored consent, although BR-06 covers search | `SemanticSearch.tsx` gate before the request | Material | **fixed** |
| 7 | DT-1 said an empty query shows a message. The submit button is simply disabled | `SemanticSearch.tsx` `disabled` | Cosmetic | **fixed** |
| 8 | DT-2 said "nothing to delete"; the toast reports 0 entries deleted | `setting.deletedCount` | Cosmetic | **fixed** |

Also corrected: BR-09 now says the tag is a column on the entry rather than a separate object, and the document
carries a last-updated line.

**Checks (2).** The Thai and English BR-06 rows must name `consent_required` and 403 while `ai.ts` keeps five
guards, and DT-1 must carry the consent column in both languages. The checker is at 87 checks.

## D-09 Traceability Matrix (read 5 December)

Read in full: 86 lines Thai and 88 English. Two of the columns were wrong in a way that matters, because this
document is the evidence that every requirement reaches a screen and a test.

| # | Finding | Evidence | Class | Status |
| --- | --- | --- | --- | --- |
| 1 | FR-18 and FR-19 had no row at all, so the mood features were outside the traceability claim | SRS rows exist; this file stopped at FR-16 | Material | **fixed**: both rows added with gap, UC, story, screen, endpoint and test |
| 2 | FR-04 and FR-05 pointed at `/diary`; the composer is `/write` | `write/page.tsx` renders `DiaryForm` | Material | **fixed** |
| 3 | FR-06 listed `/` as the list screen; `/` is the public landing page | `app/page.tsx` renders the marketing page | Material | **fixed**: `/diary, /historyBoard` |
| 4 | FR-07 and FR-08 listed only `/historyBoard`; editing and deleting live in `DiaryList`, which both pages render | `historyBoard/page.tsx`, `diary/page.tsx` | Cosmetic | **fixed** |
| 5 | The summary counted 24 requirements and 24 links; with FR-18 and FR-19 it is 26 | `## 4` table | Material | **fixed** |
| 6 | NFR-03's endpoint list omitted `POST /ai/index` and the three `/consent` routes, which are exactly the paths that send data or record permission | `ai.ts`, `consent.ts` | Material | **fixed** |
| 7 | The file claimed a passing trace while `POST /ai/imagine` cannot run in the demo (free plan allows zero images) | `demo-mode.ts` | Material | **fixed**: a note under the table says the demo uses the mood painting and TC-12 waits for billing |
| 8 | Document control had no last-updated line | file header | Cosmetic | **fixed** |

**Downstream, done in the same pass.** FR-18 and FR-19 pointed at TC-26 and TC-27, which did not exist. Two
cases were added to D-20 (mood through the whole cycle, and the server painting with no outbound request), and
the count moved from 25 to 27 in D-01, the site, FACTS and the checker. The site also still said "10 user
stories" while D-06 has 12; corrected in both languages.

**Checks.** No new check was needed for the rows themselves, because `every delivered FR appears in the RTM`
already failed until they existed; its temporary exemption was removed in the same edit. The checker stays at
87 checks and the RTM rows are 26.

## D-10 Process Flows (read 5 December)

Read in full: 77 lines Thai and 79 English, with three swimlane images.

| # | Finding | Evidence | Class | Status |
| --- | --- | --- | --- | --- |
| 1 | PF-01 said an entry stays out of search "until it is saved again". The client now reports the missing index and offers a build button, and the backfill runs on load | `note.ts` `indexed`, `api.ts` `indexAllMissing` | Material | **fixed** |
| 2 | PF-01 had no no-consent branch, which is the normal first state | `note.ts` `hasAiConsent` | Material | **fixed** |
| 3 | PF-01 said an edit always rebuilds the index. Without consent the vector is cleared | `note.ts` PATCH | Material | **fixed** |
| 4 | PF-02 had no consent step before the request | `SemanticSearch.tsx`, `DiaryChat.tsx` | Material | **fixed** |
| 5 | PF-02 did not say the demo searches sample entries only | `rag.ts` `match_sample_only` | Cosmetic | **fixed** |
| 6 | PF-03 did not mention that the export now carries the mood | `data.ts` `EXPORT_COLUMNS` | Cosmetic | **fixed** |
| 7 | PF-03 omitted the consent grant and withdrawal, which live on the same settings screen | `setting/page.tsx` | Material | **fixed** |
| 8 | The three images were exported on 28 October and contradicted both the text and the code: PF-03 still said "GET /notes" and "loop delete one by one", PF-01 said "update embedding", and none showed the consent condition | `.drawio` labels, PNG timestamps | Material | **fixed**: labels corrected in the sources and all three PNGs re-exported at scale 2 from draw.io |

Also corrected: the general note said every process requires authentication, while BR-02 now has the demo-reset
exception, and the document had no last-updated line.

**Checks (2).** The Thai and English PF-01 must keep the no-consent branch and the backfill wording, and PF-03
must export from `/export` and mention withdrawal. The checker is at 89 checks.

## D-11 C4 Architecture (read 5 December)

Read in full: 87 lines Thai and 89 English, with three C4 images.

| # | Finding | Evidence | Class | Status |
| --- | --- | --- | --- | --- |
| 1 | The technology table called the backend "Elysia + Bun" and the frontend "Next.js + Bun". The API runs on Node on Vercel; Bun is the local runtime and package tool | `index.ts` deployment comment, Vercel config | Material | **fixed**: "ElysiaJS on Node (Bun for local development)" |
| 2 | The Level 3 table listed seven components and omitted `dataRoutes`, `imageRoutes`, `consentRoutes`, `demoRoutes`, `index-entry`, `rate-limit`, `ai-config`, `demo-mode` and the image renderer | `server/src/modules`, `server/src/lib` | Material | **fixed**: thirteen rows now, each with its file and use case |
| 3 | Level 2 said Gemini handles all three AI functions. The mood painting is drawn on the server with skia-canvas and sends nothing out, and prompt images are off in the demo | `image.ts`, `render.ts`, `demo-mode.ts` | Material | **fixed**: the local painting and the consent record are named as containers of their own |
| 4 | The guest bullet listed only register and log in | `/forgot-password`, `/reset-password` | Cosmetic | **fixed** |
| 5 | The rate-limit list omitted image, index and export | `ai.ts`, `image.ts`, `data.ts` | Cosmetic | **fixed** |
| 6 | The Level 2 and Level 3 images were exported on 31 October: the API label listed only auth/note/ai, and the component image had none of the four newer modules | `.drawio` labels, PNG dates | Material | **fixed**: the API label lists all seven modules, four module boxes were added at the Level 3 scale, and all three images were re-exported |

**Checks (1).** The architecture must say "ElysiaJS on Node" and list `consentRoutes` and `imageRoutes` in both
languages, so a runtime change or a lost module fails the gate. The checker is at 90 checks.

## D-12 Data Model (read 5 December)

Read in full: 103 lines Thai and 107 English. Checked column by column against the live database and the
migrations, not against the earlier document.

| # | Finding | Evidence | Class | Status |
| --- | --- | --- | --- | --- |
| 1 | The dictionary listed six columns; the live table has thirteen. It omitted `mood`, `mood_intensity`, `mood_mix` and the four legacy image columns | `information_schema.columns` on the project | Material | **fixed**: all listed, with the legacy ones marked as unread by any code |
| 2 | `is_sample` was absent, although the demo design depends on it | migration 2026-12-04 | Material | **fixed**, marked as not yet applied |
| 3 | The index list omitted the FTS GIN index that makes keyword search affordable, and the planned sample index | `pg_indexes` | Material | **fixed** |
| 4 | The search function parameters omitted `match_sample_only` and the per-call `hnsw.ef_search = 100` | `pg_proc`, migration 2026-11-23 | Material | **fixed**, with the sample parameter marked planned |
| 5 | Section 8 said an entry stays out of search "until it is saved again" | `api.ts` `indexAllMissing` | Material | **fixed** |
| 6 | Three real limits were missing: the `w` scale (0 to 1 versus 0.001 to 100), the legacy image columns, and the fact that mood values are checked in the API but not in the database | `note.ts`, `image.ts`, `pg_constraint` | Material | **fixed**: each is now a row with its consequence |
| 7 | Section 9 traced only five columns | SRS | Cosmetic | **fixed**: mood, image, sample and consent rows added |
| 8 | The ERD was exported on 28 October and showed no mood columns and no consent table | `.drawio`, PNG date | Material | **fixed**: the diary box lists the mood and sample columns, `ai_consent_events` was added with its relation to `auth.users`, and the image was re-exported and checked |

**Checks (2).** The dictionary must carry the mood, sample and consent fields in both languages, and the "save
again" claim must stay gone. The checker is at 92 checks.

## D-13 Sequence Diagrams (read 5 December)

Read in full: 73 lines Thai and 75 English, with six sequence images.

| # | Finding | Evidence | Class | Status |
| --- | --- | --- | --- | --- |
| 1 | SEQ-02 showed the entry inserted first, then the embedding built and written by a second update. The code builds the vector first and inserts the row with it in one statement | `note.ts` POST | Material | **fixed**: SEQ-02 redrawn with the real order, the consent condition, and the `{ entry, indexed }` reply |
| 2 | SEQ-02 and the summary table said the entry is stored with its index, with no consent condition | `note.ts` `hasAiConsent` | Material | **fixed** |
| 3 | SEQ-03 and SEQ-04 sent their request with no consent step and no sample scope | `SemanticSearch.tsx`, `DiaryChat.tsx`, `rag.ts` | Material | **fixed**: labels name the gate and the demo scope |
| 4 | SEQ-04 ended with "an answer with references". The chat reply is plain text; the entries are used as context but are not returned as citations | `ai.ts` `/chat` | Material | **fixed**: "an answer built from the entry context" |
| 5 | SEQ-05 still showed `GET /notes`, a loop over `DELETE /notes/:id`, and a note saying a bulk endpoint should be added. The code has used `DELETE /data` in one call for weeks, and the text said so | `data.ts`, the document's own note | Material | **fixed**: SEQ-05 redrawn as one call |
| 6 | Document control had no last-updated line | header | Cosmetic | **fixed** |

**Method note.** SEQ-02 and SEQ-05 were not label edits. The old drawings had the wrong number of calls, so both
were rebuilt from their lifelines with the correct order and re-exported; SEQ-03 and SEQ-04 needed label changes
only.

**Checks (2).** The diagrams must keep the consent step in both languages, and the chat sequence must not
promise citations again. The checker is at 94 checks.

## D-14 DFD Privacy (read 5 December)

Read in full: 90 lines Thai and 92 English, with two data-flow images.

| # | Finding | Evidence | Class | Status |
| --- | --- | --- | --- | --- |
| 1 | Level 0 said text crosses to Gemini "every time" an index or answer is built. It crosses only with a consent record, and in the demo only the sample rows are sent | `consent.ts`, `rag.ts` | Material | **fixed** |
| 2 | Level 1 had no consent process and no consent store, so the control that gates every outbound call was invisible | `ai_consent_events`, `consentRoutes` | Material | **fixed**: 6.0 Consent and D2 added, with the gate stated in the figure |
| 3 | The inventory said the tag travels with the text. The context and the summary send the date and the text only | `rag.ts` `formatContext`, `ai.ts` summarize | Material | **fixed**: the tag is marked as staying on the server |
| 4 | The entry-text row ignored summaries and image prompts, and the inventory had no row for mood, consent events or the legacy image columns | code and live schema | Material | **fixed** |
| 5 | Trust crossings had no row for the provider's own use of the text, which is the largest privacy fact in the project: the free tier may use it to improve products and reviewers may read it | provider terms, 23 March 2026 | Material | **fixed** |
| 6 | Protection list did not say that consent is recorded and enforced server-side, or that the painting never leaves | `consent.ts`, `image.ts` | Material | **fixed** |
| 7 | Observations still described consent as a client-side gate, and there was no row for the free tier or for the missing impact assessment | `setting/page.tsx`, `consent.ts` | Material | **fixed** |

**Diagram work, and the method change.** Level 0 gained the consent qualifier and a sample-only note. Level 1
was patched twice and rejected both times: with eighteen flows on one canvas, every labelling scheme left a line
through a label or a route through a process. The fix was editorial rather than cosmetic, following normal DFD
practice. Level 1 is now two views — write and index (4a), read/manage/session (4b) — and no data name sits on a
line at all. Each flow carries a number (F1 to F18) and the table under the figures names its source, target and
data. Flow crossings that remain are readable because the reader follows a number to the table rather than
decoding text along a line. The superseded single image and its source were moved to `diagrams/_archive/`.

## D-15 UI Wireframes (read 5 December)

Read in full: 208 lines Thai and 210 English. Checked against the actual routes, components and font loading.

| # | Finding | Evidence | Class | Status |
| --- | --- | --- | --- | --- |
| 1 | The inventory called `/` the app home with a sidebar and recent entries. `/` is the public landing page; the page login lands on is `/write` | `app/page.tsx`, `app/(dashboard)/write/page.tsx` | Material | **fixed**: `/write` added and described; `/` listed as the public landing outside the six wireframes |
| 2 | Section 6.3 put the composer and the studio on one screen. The composer is on `/write`; `/diary` has the studio and the list | page files | Material | **fixed**: 6.2 is the write page, 6.3 is studio and list |
| 3 | Password recovery had no screen at all, although FR-16 is Must | `/forgot-password`, `/reset-password` | Material | **fixed**: added to the inventory with a note under 6.1 |
| 4 | The search wireframe showed only the search panel; the page renders search and chat side by side | `search/page.tsx` | Material | **fixed**: 6.4 redrawn with both panels and the consent notice |
| 5 | The history wireframe had no mood badge and no painting, although the list shows both | `diaryList.tsx` | Material | **fixed**: 6.5 shows the painting, the mood badge and the tag chips |
| 6 | Settings omitted the AI consent block and the language switch, both on the page | `setting/page.tsx` | Material | **fixed** |
| 7 | The font table listed Caveat, Fredoka and Roboto Mono. None is loaded: Mali covers both scripts and code uses the system mono stack | `app/layout.tsx`, `globals.css` | Material | **fixed**: four families, matching what is loaded |
| 8 | The token table omitted `pa-faint`, which the stylesheet defines | `globals.css` | Cosmetic | **fixed** |
| 9 | Responsive note said "summary cards on the home page"; the three-column cards are the write-page shortcuts and they are hidden on large screens | `write/page.tsx` | Cosmetic | **fixed** |
| 10 | The accessibility note said colour pairs "meet WCAG 2.1 AA", the strong claim the set had already removed elsewhere | `docs/README.md` wording rule | Cosmetic | **fixed**: applies the guidance, no certification |

**Checks (2).** The inventory must name `/write` and `/forgot-password` in both languages, and the font table must
not list a family the app no longer loads. The checker is at 99 checks.

**Wireframes, second pass.** The owner asked for draft wireframes rather than high-fidelity mockups. The six
ASCII sketches were replaced with six rendered low-fidelity frames: grey boxes, dashed placeholders for text and
for the painting, and labels in the interface language. They live in `docs/assets/wireframes/` and both editions
reference the same files, because the labels are part of the product, not of the prose. A new check fails if
either edition loses one of the six references or a file goes missing.

**Checks (2).** The flow must name the provider's free-tier use in both languages, and the inventory must keep
the tag on the server. The checker is at 96 checks.

## D-16 API Contract (read 5 December)

Read in full: 456 lines Thai and 457 English, then checked against every route file
(`auth.ts`, `note.ts`, `ai.ts`, `image.ts`, `data.ts`, `consent.ts`), the rate-limit calls and the
error helpers. The document described the routes as they were designed in October, not as they run.

| # | Finding | Evidence | Class | Status |
| --- | --- | --- | --- | --- |
| 1 | `POST /chat` was documented as a stream. The route now buffers the answer so a provider failure can still carry a status code (the comment records a 297 s request when it streamed) | `ai.ts` 144-167 | Material | **fixed**: plain text, `text/plain; charset=utf-8`, buffered on purpose; 502 `ai_empty` and 503 `ai_unavailable` added |
| 2 | `POST /ai/summarize` was documented as accepting the text of up to 200 entries. The route accepts `noteIds` and reads the rows itself, so a caller cannot spend the quota on someone else's diary | `ai.ts` 191-218 | Material | **fixed**: request rewritten; 400, 404 and 413 documented |
| 3 | The image example used `w: 60` and the mood `calm`. The route validates 0.001 to 100, and `calm` is not one of the eight groups | `image.ts` 105-119, `mood-vocabulary.ts` | Material | **fixed**: `sadness`, `w: 0.6`, and a sentence saying the weights are relative and normalised, because 5.6 uses the 0 to 1 scale for the same field |
| 4 | The painting endpoint was mapped to FR-12. FR-12 is the prompt image from `POST /ai/imagine`; the mood painting is FR-19 | SRS, `image.ts` | Material | **fixed**: row 17 names FR-19 |
| 5 | `POST /ai/imagine` returned `https://...`. The route returns the image inline as a data URL and nothing is stored, and in the demo it answers 503 because the free plan allows no images | `ai.ts` 258-304, `demo-mode.ts` | Material | **fixed**: data URL, demo behaviour, 429/502/503 documented |
| 6 | `GET`, `POST` and `PATCH /notes` and `GET /export` omitted every mood field, although the public column list carries them | `note.ts` 9, `data.ts` `EXPORT_COLUMNS` | Material | **fixed**: four response examples and the create body updated |
| 7 | The list route had no `limit` or `offset`, although both exist | `note.ts` | Minor | **fixed** |
| 8 | Five routes answer 403 `consent_required` and none of them said so. `POST /ai/index` also denies without consent, which reads oddly unless the reason is stated | `consent.ts` `denyWithoutConsent`, five call sites | Material | **fixed**: documented on search, chat, summarize, imagine and index, with the reason on index |
| 9 | The observation table still carried the stream and the text-body entries as open topics | D-16 section 7 | Cosmetic | **fixed**: both closed with the current behaviour |
| 10 | The rate-limit lists were incomplete. Export (10) and delete-all (5) were missing, and the per-IP list had neither register (5), me (60), refresh (30) nor logout (30) | `enforceRateLimit` and `enforceIpRateLimit` call sites | Material | **fixed**: both lists now match the code |
| 11 | The error table had no 413 and no 502, and the 500 row still described an AI provider failure as an open proposal while the provider now answers 502 or 503 | `ai-errors.ts` | Material | **fixed**: 413 and 502 added, 500 and 503 reworded |

**Cross-document drift.** A sweep for the old streaming claim after the contract was fixed found FR-10 in both SRS
editions still saying the answer streams. D-05 had been read before the chat route was buffered, so the two
documents disagreed with the code and with each other. FR-10 now says the answer arrives as one message, in both
languages, and two stale-claim checks fail if either wording returns.

**Editing note.** One Thai replacement dropped the `### 5.10 POST /chat` heading along with the line it replaced.
The heading was restored before the build, and a heading scan now runs as part of this review (22 subsections,
numbered 5.1 to 5.22, in order in both editions).

**Checks (8).** The English contract must list the same routes as the Thai one; chat must be documented as plain
text in both languages and the code must still send `text/plain; charset=utf-8`; summarize must describe `noteIds`
and the schema must still require it; the image row must name FR-19; each edition must carry the consent answer at
least five times, once for every guarded route; and no document may claim the chat answer streams, in either
language. Combined with the existing route diff against the server, the contract cannot silently drift again. The
checker is at 107 checks.

## D-17 ADR (read 5 December)

Read in full: 187 lines Thai and 189 English, with all twelve decisions checked against the code, the
migrations, the blueprint and the SRS.

| # | Finding | Evidence | Class | Status |
| --- | --- | --- | --- | --- |
| 1 | The decision index listed ten records while the document held eleven. ADR-11 was invisible to anyone who reads the index first | D-17 section 3 vs section 14 | Material | **fixed**: ADR-11 and ADR-12 rows added |
| 2 | ADR-07 described three modules (auth, notes, ai). The service now has seven: auth, notes, ai, image, data, consent, demo | `server/src/modules/` | Minor | **fixed**: dated update paragraph; the original decision stays as history |
| 3 | ADR-08 named `gemini-3.5-flash` as the chat model. The default is `gemini-3-flash-preview`, because 3.5 times out on both API surfaces | `lib/ai-config.ts`, measured 3 Dec 2026 | Material | **fixed**: dated update recording the measurement and the three env overrides |
| 4 | ADR-11 said "อนุมัติ" in Thai while the index and the English edition said Accepted | D-17 section 14 | Cosmetic | **fixed** |
| 5 | No record existed for the decision the product actually ships, the server-side mood painting (FR-19). The painting, its seed rule, the etag and the lazy native import are all architectural | `image.ts`, `lib/image/render.ts`, `design-notes/IMAGE-METHOD.md` section 13 | Material | **fixed**: ADR-12 added in both editions, with the alternatives and the three limitations |
| 6 | The blueprint claimed 11 records and 10 in force, which was already wrong arithmetic (11 records minus ADR-04 and ADR-06 leaves 9) | `index.html`, `en/index.html` | Minor | **fixed**: 12 records, 10 in force, naming both superseded pairs |
| 7 | ADR-02 (HNSW), ADR-03 (RLS on `auth.uid()`), ADR-09 (p95 3.5 s) and ADR-10 (cookie attributes, Origin guard, Bearer fallback) matched the code | migrations, `NFR-SPEC`, `cookies.ts`, `index.ts` | — | verified, no change |

**New record, not a rewrite.** ADR-12 follows the pattern already used by ADR-11: a separate record with
status, context, options, decision, consequences and the documents it affects. ADR-11 keeps its place and
still describes the summary card, because the card and the entry painting are two different fallbacks. The
consent gate and the demo sample mode are candidates for further records and are not added here.

**Checks (3).** The ADR count must be twelve, every record must appear in the index (the check that would
have caught finding 1), and no document may still say there are eleven records.

**Follow-up, same session.** The owner approved the two records the review had flagged as missing. ADR-13 covers
the consent design (append-only events, the policy version rule, the five guarded routes and the removal of the
client flag). ADR-14 covers the sample-only demo (the `is_sample` column, the `match_sample_only` argument in both
search functions, the default-on switch and the paid-plan escape). Both were written from the code and the two
migrations rather than from memory, and the blueprint count moved to fourteen records with twelve in force. The
checker now expects fourteen ADRs and fails on any document that still says eleven or twelve.

## D-18 NFR-SPEC (read 6 December)

Read in full: 185 lines Thai and 187 English, with every scenario checked against the code, the
migrations and a real tool run.

| # | Finding | Evidence | Class | Status |
| --- | --- | --- | --- | --- |
| 1 | NFR-02 required authentication on "every endpoint". Six public routes exist (register, login, forgot, reset, refresh, logout) | `auth.ts`, D-16 section 4 | Material | **fixed**: the measure now covers the routes that touch data, and the public routes are named as outside the count; TC-17 aligned in both languages |
| 2 | NFR-03 described consent as something the screen asks for. It did not say the server reads the record itself, that withdrawal applies to the next request, or that the notice names the provider's free-tier use | `consent.ts`, `denyWithoutConsent`, `i18n` consent copy | Material | **fixed**: response and measure updated in both languages |
| 3 | NFR-04 required an alert role on status messages. Toasts are a polite live region; only the search error uses `role=alert` | `ui/toast.tsx`, `SemanticSearch.tsx` | Minor | **fixed**: the criterion now accepts a live region or `role=alert` |
| 4 | NFR-05 did not name the status contract the screens rely on, although 502 and 503 with a code are what make the message possible | `ai.ts`, `ai-errors.ts` | Minor | **fixed**: response names 502 and 503 with a code |
| 5 | NFR-07 said type checking passes. Only the frontend has a TypeScript compiler installed; the server runs `bun test`, which transpiles without checking types | `frontend/node_modules/.bin/tsc`, `server/package.json` | Material | **fixed**: a measured line records `tsc --noEmit` passing with no errors on the frontend and 70 passing server tests, and states plainly that the server half cannot be type-checked on this machine |
| 6 | The Thai references stopped at TC-23, while TC-24 covers the image-quota fallback that NFR-05 now describes | TEST-PLAN | Cosmetic | **fixed** |
| 7 | NFR-01 and NFR-06 numbers agree with ADR-09 and the load-test notes (p95 1.31 s at 5,000 entries, 3.51 s at 30 concurrent) | ADR-09, NFR text | — | verified, no change |
| 8 | NFR-09 remains planned and outside the delivered eight, matching the delivered counts elsewhere | SRS, TRACEABILITY-MATRIX | — | verified, no change |

**Measured, not asserted.** The type-check finding was closed by running the compiler rather than reading a
config file. The frontend returned exit 0 with no diagnostics. The server has no compiler in
`server/node_modules`, so the document now says which half is checked and which is not, instead of implying
both are.

**Checks (5).** NFR-02 must scope authentication to the data routes in both languages; NFR-03 must record the
server-side consent and the withdrawal timing; NFR-07 must name `tsc --noEmit` and the 70 server tests; the
references must reach TC-24; and TC-17 must use the same scope as the requirement it verifies.

## D-19 Risk Register (read 6 December)

Read in full: 85 lines Thai and 87 English, with every status and mitigation checked against the code,
the test tree, the CI workflows and the measurements already recorded in NFR-SPEC.

| # | Finding | Evidence | Class | Status |
| --- | --- | --- | --- | --- |
| 1 | R-11 sat in the heat map at impact 2, while the register scores it likelihood 2 and impact 4, and its score of 8 only works as 2 x 4 | D-19 sections 4 and 5 | Material | **fixed**: moved to the impact-4 row; a new check now cross-validates every risk against the map and the arithmetic |
| 2 | R-09 reported 22 unit tests. The tree holds 89 (70 server, 19 frontend), and CI runs two workflows | `server/tests`, `frontend/tests`, `.github/workflows` | Material | **fixed**: the row states the derived counts |
| 3 | R-05 mitigation wrote the script path as `\scripts/check_ai_models.py\`, which renders with literal backslashes | D-19 row R-05 | Cosmetic | **fixed**: code marks in both languages, and a check rejects the escaped form |
| 4 | R-02 promised cost-ceiling alerts that were never built, while the risk is closed on rate limiting alone | `rate-limit.ts`, no alerting code | Material | **fixed**: the mitigation now names the per-route limits and the verified 429 |
| 5 | R-01 promised a shortened token lifetime that was never changed; the real fix is the httpOnly cookie | `cookies.ts`, ADR-10 | Minor | **fixed**: the mitigation names the cookie and the proxy |
| 6 | R-04 carried different statuses (กำลังลด against Open) and different mitigation lists in the two editions | D-19 row R-04 | Minor | **fixed**: both now say Reducing and both name server-side consent and the sample-only demo |
| 7 | R-12 is still open, but a measurement exists that the row did not mention (10 and 30 concurrent users at the database layer, no failed requests) | NFR-06 measured lines | Minor | **fixed**: the status records the measurement and says plainly that the full API path was not measured, so the risk stays open |
| 8 | The document was at version 1.1 with no record of this review | D-19 section 1 | Cosmetic | **fixed**: version 1.2 with the review date |

**Not added at first, then added on request.** The register had no entry for the gap that mattered most at the
time: the consent and sample migrations existed in the repository but were not applied to production, so
deploying the server first would have broken every AI route. It was left as a proposal because adding a risk
changes the count used in the case study and the blueprint. The owner approved it after the migration ran, so
R-15 now records the risk and its mitigation, and every copy states fifteen.

**Checks (4).** Every risk must sit in the heat-map cell its likelihood and impact imply, every score must
equal likelihood times impact, R-09 must state the derived test count, and no mitigation may write a path
with escaped backslashes.

**Layout, found while reading the rendered PDF.** Two rows split across a page boundary, leaving a fragment of
a risk at the top of the next page with no ID beside it. The cause was a combination: the status column is one
of ten, and the new statuses were long enough to make single rows taller than the space left. Two changes
followed. The status cells were shortened to a summary, with the detail kept in the mitigation column. The PDF
builder also gained `tr { break-inside: avoid }`, so a row can no longer be cut in half in any document built
from now on. Both were verified by rebuilding and reading page 3.

## Operations: the migration runner (6 December)

The D-19 follow-up exposed a delivery gap that a document cannot close. `bun run apply:schema`
applies `server/src/lib/schema.sql`, which predates the mood, consent and sample work, so it does
not create what the server now calls. There was also no record of which files had been applied,
and `list_migrations` on the project is empty.

| # | Change | Why |
| --- | --- | --- |
| 1 | `server/scripts/migrate.ts` | Status, `--dry-run`, `--apply <file>`, `--apply-all --yes`, `--baseline --yes` and `--verify`; one file per transaction; name, checksum and time recorded in `schema_migrations` (RLS on, no policies) |
| 2 | `server/src/lib/sql-statements.ts` | The splitter moved out of the script so it can be tested; it now drops top-level BEGIN/COMMIT, because `2026-11-27_palette_v5_contrast.sql` wraps itself and would otherwise commit the runner's transaction early |
| 3 | `server/tests/sql-statements.test.ts` | Eight tests: plain statements, dollar-quoted bodies, semicolons in strings and comments, transaction control in mixed case, and the real palette file |
| 4 | `server/package.json` | `migrate` and `migrate:verify` entry points |
| 5 | `README.md` | Setup and a "Schema before the code" paragraph with the failure mode |
| 6 | `.qa/DEPLOYMENT.md` | New section 3 with the five-step order, the measured state of production, and gap D12 |
| 7 | `scripts/qa_facts.py` | Three operational checks, and the test counter now derives a real count |

**Verification.** `bun run migrate --help` exits 0. With no `SUPABASE_DB_URL` it exits 1 and names
the variable. With an unreachable URL it exits 1 with `connect ECONNREFUSED`. The splitter tests
pass 8 of 8; the server suite now runs 78, the frontend 19.

**One number was wrong twice.** The first counter matched `test(` anywhere, including
`.test(statement)` inside the new test file, so it reported 80 server tests where Bun runs 78.
The counter now requires the call at the start of a line, and every stated total follows the
derived value: 97 tests, not 89 and not 99.

**What is still not proven.** The runner has not been pointed at a real database, because this
machine has no `SUPABASE_DB_URL` and the MCP connection is read-only (a `CREATE TEMPORARY TABLE`
is refused with `25006`). The apply path is therefore covered by the splitter tests and the
error paths only, until the owner runs it once.

## First real migration run (6 December)

The database was migrated for the first time with `server/scripts/migrate.ts`, against production,
after the owner supplied `SUPABASE_DB_URL`. This is the run the unit tests could not cover.

| Step | Result |
| --- | --- |
| `--baseline --before 2026-12-03_ai_consent.sql --yes` | 14 files recorded, no SQL executed |
| `--apply 2026-12-03_ai_consent.sql` | 7 statements applied; table probe passed |
| `--apply 2026-12-04_demo_sample.sql` (first attempt) | **failed and rolled back**: `permission denied to set parameter "hnsw.ef_search"` |
| After the fix, `--apply 2026-12-04_demo_sample.sql` | 8 statements applied; all four probes passed |
| `--verify` | exit 0, no pending or changed files |

**What the failure was.** The December file defined both search functions as
`language sql ... set hnsw.ef_search = 100`. On Supabase the `postgres` role is not a superuser,
and at CREATE time the extension has not registered that GUC in the session, so PostgreSQL treats
it as a placeholder and refuses. The project had already hit this on 25 November and solved it with
a plpgsql body that calls `set_config('hnsw.ef_search', '100', true)`; the December file had
reintroduced the broken form. The file now follows the November pattern, and a checker fails if
the header form returns.

**A second trap, found before it fired.** `--baseline` originally recorded every file, including
the two that still needed to run, which would have made `--apply` skip the work. `--before <file>`
now stops the baseline at the first file that must still run.

**Independent verification, not the script's own word.** SQL against the project read the result
back: `is_sample` exists, the sample index exists, both functions carry
`match_sample_only boolean DEFAULT false`, `ai_consent_events` has RLS on with two policies, and
`schema_migrations` holds 16 rows. The old three-argument and five-argument calls still resolve
and return without error, which is what keeps the currently deployed server working.

**What is still not proven.** The new code is not deployed, so the 403 consent path and the
sample-only filter have not run against production. That is the next step, and it needs its own
approval.

## D-20 Test Plan (read 6 December)

Read in full: 146 lines Thai and 149 English, checked against `ci.yml`, `playwright.config.ts`,
the test tree and the production checks run earlier the same day.

| # | Finding | Evidence | Class | Status |
| --- | --- | --- | --- | --- |
| 1 | The strategy said full browser testing "still needs Playwright, which is not installed". Playwright is a dev dependency, the config has seven projects, CI installs three engines and runs the smoke and axe checks on every push | `frontend/package.json`, `playwright.config.ts`, `ci.yml` e2e job | Material | **fixed**: both editions describe the tooling that exists |
| 2 | The strategy placed the 257-check quality gate in CI. `ci.yml` says the opposite: the documents it inspects are gitignored, so it runs locally | `ci.yml` header comment | Material | **fixed**: the checklist is described as a local pre-deploy gate, CI is described as lint, audit, typecheck, tests, build and e2e |
| 3 | Every case was "Not started", although the same document recorded smoke passes for TC-01 to TC-04, TC-09, TC-13 and TC-14, a p95 pass for TC-16, and the concurrency failure for TC-21 | D-20 sections 6 and 7 | Material | **fixed**: seven cases marked passed on smoke or load evidence, seven marked partly, the rest still not started |
| 4 | The exit criteria and the Thai references stopped at TC-25 while the plan holds 27 cases | D-20 sections 7 and 10 | Minor | **fixed**: both now reach TC-27 |
| 5 | The performance table put p50 and max from the 30-entry run beside a p95 from the 5,000-entry run, which reads as one distribution | D-20 section 7.1 | Material | **fixed**: a run column names the source of each row, with a sentence saying the numbers cannot be read together |
| 6 | The 6 December production checks were not recorded anywhere in the plan | this session's run | Minor | **fixed**: a paragraph records 403 before consent, 201 on grant, 200 on search, 200 on the painting, 200 on chat and 503 on the image route |

**What the statuses do not claim.** "Passed (smoke)" means the path answered correctly in the
recorded run, not that the case was executed formally with all its branches. "Partly" names the
branch that was seen. The plan still has no formal run for most cases, and the exit criteria say so.

**Checks (4).** The plan must not claim Playwright is missing, must keep the QA checklist outside
CI, must reach TC-27 in its exit criteria, and must carry the production consent evidence.

## D-21 UAT (read 6 December)

Read in full: 78 lines Thai and 80 English, checked against the use cases, the SRS requirement
list, the demo behaviour and the current status register.

| # | Finding | Evidence | Class | Status |
| --- | --- | --- | --- | --- |
| 1 | No acceptance scenario covered FR-16, password recovery, although it is a Must requirement with its own test case (TC-25) | SRS FR-16, D-20 TC-25 | Material | **fixed**: UAT-08 added, and the count moved to eight in the document, the case study and STATUS |
| 2 | UAT-05 promised a generated image. The demo disables `/ai/imagine` and shows the server-side mood painting instead, so a tester following the scenario would look for a button that is not there | `ai.ts` image flag, production 503 on 6 Dec | Material | **fixed**: the scenario now names the painting and says prompt images are off in the demo |
| 3 | The participants were project roles only, so the person who built the system would also be the only person accepting it | D-21 section 3, STATUS UAT row | Material | **fixed**: the plan now requires at least three testers from outside the team and states that none has run a scenario yet |
| 4 | The result log listed seven rows without a standing line, so the document did not say whether acceptance had been granted | D-21 section 6 | Minor | **fixed**: "0 of 8 scenarios, acceptance has not been granted" in both editions |
| 5 | The document was still version 1.0 with no record of this review | D-21 section 1 | Cosmetic | **fixed**: version 1.1 with the review date and the not-run state |

**What the plan can and cannot claim.** It is a plan, not a result: every row still says awaiting
test, and the overall criteria section now says so in words. The gap that matters is people, not
text: three outside testers are needed, and that is the owner's action.

**Checks (5).** UAT must cover FR-16, must require outside testers, its log must have one row per
scenario, the case study must state the same count, and UAT-05 must name the painting the demo
actually ships.

## D-22 Roadmap (read 6 December)

Read in full: 101 lines Thai and 103 English, checked against the delivered features, the test tree,
the CI workflows and the current release state.

| # | Finding | Evidence | Class | Status |
| --- | --- | --- | --- | --- |
| 1 | v1.1 claimed "22 unit tests and GitHub Actions". The tree holds 97 tests and CI runs three jobs including Playwright smoke and axe | `server/tests`, `frontend/tests`, `ci.yml` | Material | **fixed**: the row states the derived count |
| 2 | The rate-limit row listed five routes; the code limits eleven, plus per-IP limits on auth | `enforceRateLimit` call sites | Minor | **fixed**: the full list |
| 3 | v1.1 omitted the two decisions delivered in December, server-enforced consent and the sample-only demo, so the release that shipped them looked unchanged | ADR-13, ADR-14 | Material | **fixed**: both rows added with their dates |
| 4 | The threshold tuning sat under v1.2 (a future release) while marked done. What is actually missing is feedback collection | D-22 section 4.3 | Material | **fixed**: the v1.1 row records the threshold change, the v1.2 row is feedback and says not started |
| 5 | The MoSCoW table named "FR-16 (v2.0)". FR-16 is password recovery, already delivered; the v2.0 item is FR-17 | SRS, D-22 section 5 | Material | **fixed** |
| 6 | The milestone table had no status, so M4 "UAT signed off" read as delivered | D-22 section 6 | Material | **fixed**: a status column says M1 nearly complete, M2 and M3 done, M4 and M5 not started |
| 7 | Version 1.0 with no record of this review | D-22 section 1 | Cosmetic | **fixed**: version 1.1 with the review date |

**Checks (4).** The roadmap must state the derived test count, must name FR-17 for v2.0, must keep a
status column on its milestones, and must list the consent work it shipped.

## D-23 Change Request Log (read 6 December)

Read in full: 70 lines Thai and 72 English, checked against the commits, the ADRs, the deployment
register and the documents that describe the same changes.

| # | Finding | Evidence | Class | Status |
| --- | --- | --- | --- | --- |
| 1 | The log stopped at CR-10 on 11 November. Six changes after that were never recorded: buffered chat, server-side consent, the chat model switch, the sample-only demo, FR-18 and FR-19 added to the SRS, and the migration runner | ADR-08, ADR-13, ADR-14, D10, R-15 | Material | **fixed**: CR-11 to CR-16 added in date order, each with its reason and the documents it touched |
| 2 | CR-09, the language switch and English documents, was still "in progress" although all 25 English documents were finished on 30 November | `docs/en/`, STATUS | Material | **fixed**: closed with the date |
| 3 | The case study said "9 คำขอจริง (CR-01 ถึง CR-09)" while the log held ten. This was an open peer-review finding from an earlier round | `.qa/DOC-REVIEW.md` finding 1 of the case-study review | Material | **fixed**: the log now holds 16 and the case study states 16; the open finding is closed in the register |
| 4 | Version 1.0 with no record of this review | D-23 section 1 | Cosmetic | **fixed**: version 1.1 with the review date |

**Why these entries matter.** A change log that stops before the security work is worse than no log:
a reader concludes that nothing changed after 11 November, while the consent model, the demo data
rule and the schema process all changed in December. Each new entry names the documents it forced
to change, so the trace runs both ways.

**Checks (4).** The log must hold 16 rows, CR-09 must be closed, the consent entry must name the
table it created, and the case study must state the same count.

## D-24 Glossary (read 6 December)

Read in full: 76 lines Thai and 78 English, checked against the code, the ADRs and the documents
that use each term. This closes the 25-document read.

| # | Finding | Evidence | Class | Status |
| --- | --- | --- | --- | --- |
| 1 | The glossary defined `gemini-3.5-flash` as the chat model. The default is `gemini-3-flash-preview`, and 3.5 does not answer on either API surface | `lib/ai-config.ts`, ADR-08 update | Material | **fixed**: the row names the model in use and why it changed |
| 2 | The December vocabulary was absent: consent, append-only log, `is_sample`, mood, mood painting, schema migration, ETag | ADR-13, ADR-14, FR-18, FR-19 | Material | **fixed**: seven terms added in both languages |
| 3 | CI was described as typecheck, tests and build. It also runs lint, audit, the Playwright smoke and axe checks | `ci.yml` | Minor | **fixed** |
| 4 | Version 1.0 with no record of this review | D-24 section 1 | Cosmetic | **fixed**: version 1.1 with the review date |

**The read is complete.** All 25 documents have now been read in both languages, checked against the
code or the run that proves them, and rebuilt as PDFs. The remaining open items are not documents:
UAT has no outside tester, the test plan's exit criteria are unmet, R-15 still relies on a manual
step, and the blueprint HTML lives outside this repository and needs its own deploy.

**Checks (3).** The glossary must name the model in use, must cover the four December terms, and must
say what CI actually runs.

## Layout and prose gates (6 December)

The owner asked for two things a content check cannot see: the PDF must look right, and the prose
must meet the house style. Both are now measured.

| # | Change | Why |
| --- | --- | --- |
| 1 | Images are wrapped in `figure` with their alt text as a visible `figcaption` | The caption existed only as alt text, so a reader of the PDF saw a picture with no number or title |
| 2 | `h1`-`h4` carry `break-after: avoid`; paragraphs get `orphans`/`widows`; figures carry `break-inside: avoid` and `max-height: 225mm` | A heading could end a page alone, and one portrait diagram split from its caption across pages 5 and 6 of D-04 |
| 3 | `scripts/qa_pdf_layout.py` scans every generated PDF for a heading as the last line, an image without its caption, and a caption at the top of a page with no image | The defect is visual; a text check never sees it |
| 4 | The checker is a gate command, and `qa_facts.py` fails on an em dash | A rule with no check does not exist |
| 5 | Em dashes removed from the built documents, captions switched to an en dash | House style bans the em dash in client prose |

**Result.** 50 PDFs, 0 layout problems. The wireframe document grew from 6 to 9 pages because six
figures now keep their captions, which is the intended cost.

**Prose gate.** `para_check.py` over all 50 documents reports 197 flagged paragraphs: 127 colons,
91 paragraphs with numbers and no citation, and 10 em dashes (now zero). Most colon flags are labels
and lists, which the house rule allows ("Errors: 401 ...", "Out of scope: ..."); the no-citation flags
are numbers sourced from code, tests and the registers rather than from a bibliography. Both need a
document-by-document read, not a sweep, so they are recorded as the next writing pass rather than
silently rewritten.

**Checks (2).** The layout command in the gate and the em-dash fact. Gate size 258.

## Page-level text pass (7 December)

The owner asked for a second pass that reads the text of every PDF, page by page, rather than the
Markdown source. A new checker, `scripts/qa_pdf_text.py`, extracts each PDF and proves that every
heading, paragraph, table cell and image caption from the source reached the page. It runs over all
50 files as a gate command. This section records what the first files turned up.

| Document | Finding | Class | Status |
| --- | --- | --- | --- |
| D-00 | Version and last-updated were stale; the claim of 25 documents, a 22-slide deck, a 30-second clip and 26/26 traceability rows all checked against the files | Cosmetic | **fixed**: version 1.1, 7 December 2026, status line records the full review |
| D-01 | ADR count said 11, user stories 10, roadmap releases 3, and the English edition said 6 problems. The real counts are 14, 12, 4 and 5 | Material | **fixed** |
| D-01 | Every English link pointed at the Thai file and carried "(TH)", although the English set exists | Material | **fixed**: 26 links now resolve inside `docs/en`, DOCUMENT-PLAN marked Thai only |
| D-01 | The English edition said every PDF uses Cordia New, a Thai font | Minor | **fixed**: the English row says A4 |
| D-02 | Version and last-updated were stale | Cosmetic | **fixed** |
| D-02 | The business-risk table used BR-01 to BR-03, the same codes the glossary defines for business rules | Material | **fixed**: renamed RB-01 to RB-03, and the glossary now defines RB |

**What the automated pass proves and does not prove.** It proves nothing is dropped between source and
page, and it caught a code-fence false positive in D-16 on the first run. It cannot prove a number is
true; that is why each document is still read and checked against the code, the registers or a run.

## Page-level pass, D-03 and D-04 (7 December)

| Document | Finding | Class | Status |
| --- | --- | --- | --- |
| D-03 | Section 8 said the Administrator role is planned under FR-16. FR-16 is password recovery; the administrator is FR-17 | Material | **fixed** in both languages |
| D-03 | The single figure was numbered "Figure 4" although it is the first image in the document | Cosmetic | **fixed**: Figure 1 |
| D-03 | Version 1.0 with no last-updated line | Cosmetic | **fixed**: 1.1, 7 December 2026 |
| D-04 | Version 1.0 with no last-updated line. Counts, figures, PP/GAP identifiers and TC references all matched | Cosmetic | **fixed**: 1.1, 7 December 2026 |

Both documents were read page by page from the extracted PDF text: D-03 five pages Thai and seven
English with one figure; D-04 seven and eight pages with two figures. No block was missing.

## Page-level pass, D-05 (7 December)

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | NFR-02 pass criteria said "every endpoint requires authentication". The API serves `/`, `/health`, `/auth/register`, `/auth/login`, `/auth/forgot`, `/auth/reset`, `/auth/refresh` and `/auth/logout` without a session, and NFR-SPEC 5.2 already excluded them | Material | **fixed** in both languages: "every data endpoint", with the public endpoints named |
| 2 | Section 3 intro ended at "Could means included if time allows" as "มีได้ถ้าเอื้อ" — the word เวลา was cut off | Cosmetic | **fixed**: "มีได้ถ้าเอื้อเวลา" |
| 3 | Section 5.3 listed both "ผู้ใช้" and "เจ้าของ" as separate entry fields, but `user_id` is the owner (the English text lists it once) | Cosmetic | **fixed**: "รหัส เจ้าของ ข้อความ ..." |
| 4 | The English acceptance criteria used two styles: lowercase "when ... then" for FR-01 to FR-15 and capital "When ... Then" for FR-12, FR-16 and FR-17 | Cosmetic | **fixed**: all seven normalised to lowercase with a closing full stop |
| 5 | The SRS was the only core specification without a document control block (version, date, author, status), while 22 other documents carry one | Cosmetic | **fixed**: unnumbered block on page 1; document version 1.1, prepared 26 November 2026 (git), updated 7 December 2026. Section numbers 1 to 8 unchanged |

Verified against the code while reading: 19 FR headings (18 delivered plus FR-17 planned), 8 NFR,
password minimum 6 and generic duplicate-email answer in `modules/user/auth.ts`, httpOnly cookies
in `lib/cookies.ts`, mood default 2 and blend limit 1 to 3 in `modules/notes/note.ts`, painting
960x540 with 400/304/503 in `modules/image/image.ts`, consent table with `policy_version` in
`2026-12-03_ai_consent.sql`, rate limiter active 12 Nov 2026 (git: `enforce and verify the rate
limit`), and the Gemini API terms dated 23 March 2026 on `ai.google.dev/gemini-api/terms`.
The traceability summary matches USE-CASES: UC-02 holds FR-04, FR-05, FR-18 and UC-03 holds
FR-06, FR-07, FR-08, FR-19.

Read page by page: 12 Thai pages and 16 English pages, no block missing. The English document grew
from 15 to 16 pages because the document control table now sits on page 1.

## Page-level pass, D-06 (7 December)

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | US-01 criterion 3 promised "the system says the email is already taken". The register route answers every failure with one generic message so it cannot be used to discover accounts (`modules/user/auth.ts`, `auth.registerFailed` in the front end) | Material | **fixed** in both languages: a general failure, no second account, and no hint that the address is registered |
| 2 | US-10 criterion 3 used the English word "endpoint" where the SRS and NFR-SPEC say "ปลายทาง" | Cosmetic | **fixed** |
| 3 | Version 1.0 with a last-updated line from 3 December | Cosmetic | **fixed**: 1.1, 7 December 2026 |

Verified while reading: 12 stories (US-01 to US-12), 18 of 19 FRs covered with FR-17 excluded by
design, the coverage table matching the SRS section 6 mapping, US-03 criterion 4 matching the PATCH
handler that clears the old vector when the text changes without consent, and the US-04 priority rule
(highest requirement wins, so Must) matching the FR table.

## Page-level pass, D-07 (7 December)

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | UC-01 exception flow said a duplicate email shows "this email is already used". The register route answers every failure with one generic message so it cannot be used to discover accounts | Material | **fixed** in both languages |
| 2 | The only figure in the document was captioned "Figure 3" | Cosmetic | **fixed**: Figure 1 |
| 3 | Version 1.0 with a last-updated line from 3 December | Cosmetic | **fixed**: 1.1, 7 December 2026 |
| 4 | Identifiers split after the hyphen in narrow table cells: "UC-" then "02a" on the next line, and "System (called by UC-" then "02)". The build script only protected a whole first-column cell without a suffix | Cosmetic | **fixed in the builder**: every FR/NFR/UC/TC/US/BR/SH/GAP/ADR/CR/PF/SEQ/UAT/R/D identifier is wrapped in a nowrap span, in prose and in cells. All 50 PDFs rebuilt |

Verified while reading: 6 primary use cases plus UC-02a and UC-07, the section 5 table matching
USE-CASES section 5, all 18 FRs covered, the include/extend table matching the diagram note, UC-03
showing the server painting per entry, and UC-06 handling consent status and withdrawal.

## Page-level pass, D-08 (7 December)

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | BR-02 said every user-facing route that touches data needs a session, with demo reset as the only exception. The register, login, forgot, reset, refresh and logout routes are public by design, and NFR-02 already names them | Material | **fixed** in both languages: the rule covers entry data, and the pre-session routes plus health are named |
| 2 | BR-02 used the English word "endpoint" in the Thai text | Cosmetic | **fixed**: "ปลายทาง" |
| 3 | Version 1.0 with a last-updated line from 5 December | Cosmetic | **fixed**: 1.1, 7 December 2026 |

Verified while reading: 10 rules in three groups with no gap, BR-04 matching the PATCH handler that
clears the vector, BR-06 matching `2026-12-03_ai_consent.sql` and the 403 `consent_required` path,
BR-03 matching `is_sample`, and both decision tables. DT-1 row 4 relies on the search empty-state
hint, which exists as `search.emptyHint2` in the front end ("the semantic index may still be
building").

## Page-level pass, D-09 (7 December)

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | The coverage table said no requirement lacks a screen, while NFR-07 has "-" in that column by design. The note below explained it, but the metric contradicted the row | Material | **fixed** in both languages: the value now carries the NFR-07 exception |
| 2 | The FR-17 blockquote ended with a literal pipe, which printed as " |" at the end of the line | Cosmetic | **fixed** in both languages |
| 3 | The Thai document used "endpoint" in the column header, two rows and two improvement lines where the SRS says "ปลายทาง" | Cosmetic | **fixed**: ปลายทาง API, ทุกปลายทางที่เข้าถึงข้อมูล |
| 4 | Version 1.0 with a last-updated line from 5 December | Cosmetic | **fixed**: 1.1, 7 December 2026 |

Verified while reading: 26 rows (18 FR and 8 NFR) with FR-17 excluded, every screen path existing in
`frontend/app`, every API path matching a route (`GET /export` and `DELETE /data` in
`modules/data/data.ts`, `GET/POST/DELETE /consent` in `modules/consent/consent.ts`,
`POST /notes/:id/image` in `modules/image/image.ts`), and the 27 test-case codes matching TEST-PLAN.

## Page-level pass, D-10 (7 December)

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | The three figures were captioned 4, 5 and 6 although they are the first three images in the document | Cosmetic | **fixed**: 1, 2, 3 in both languages |
| 2 | Version 1.0 with a last-updated line from 5 December | Cosmetic | **fixed**: 1.1, 7 December 2026 |

Verified while reading: three processes (PF-01 to PF-03) mapped to UC-02, UC-04 and UC-06; the export
line matching `GET /export` (JSON, client builds the file, `setting/page.tsx`); the delete-all line
matching `DELETE /data` (one statement, `modules/data/data.ts`); and the consent note matching the
server check before every outbound call.

## Page-level pass, D-11 (7 December)

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | The three C4 figures were captioned 4, 5 and 6 although they are the first three images in the document | Cosmetic | **fixed**: 1, 2, 3 |
| 2 | The component table described `authRoutes` as register, log in, log out and session check, leaving out password recovery, which FR-16 and `modules/user/auth.ts` both cover | Cosmetic | **fixed**: "กู้รหัสผ่าน" / "recover the password" added |
| 3 | The rate-limit row listed eight limits and omitted `notes.delete` (30) and `data.delete` (5), which are both in the code | Cosmetic | **fixed**: both added |
| 4 | The Thai table header said "การป้องกัน endpoint" | Cosmetic | **fixed**: "การป้องกันปลายทาง" |
| 5 | Version 1.0 with a last-updated line from 5 December | Cosmetic | **fixed**: 1.1, 7 December 2026 |

Verified while reading: the component list matching the module tree, `authGuard` accepting the
httpOnly cookie with the Bearer fallback (`lib/auth.ts`), the demo reset requiring
`DEMO_RESET_SECRET`, the mood painting using skia-canvas with no provider call, and every rate limit
matching `enforceRateLimit` in `modules/`.

## Page-level pass, D-12 (7 December)

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | `is_sample` was described as "added by migration 2026-12-04, not applied yet". The migration was applied to production on 7 December | Material | **fixed** in both languages |
| 2 | `diary_entries_sample_idx` was described as "planned", and `match_sample_only` as "(planned)" in both function rows | Material | **fixed**: created by the same migration, which is applied |
| 3 | The document said both search functions pin `search_path`. The 2026-12-04 definitions are plpgsql, set only `hnsw.ef_search` with `set_config`, and name `public.diary_entries` explicitly, so no `search_path` setting remains | Material | **fixed**: the sentence now states what the current definitions do |
| 4 | The only figure was captioned "Figure 3" | Cosmetic | **fixed**: Figure 1 |
| 5 | Version 1.0 with a last-updated line from 5 December | Cosmetic | **fixed**: 1.1, 7 December 2026 |

Verified while reading: every column in the dictionary matching the migrations (mood has no CHECK after
`2026-11-15_mood_states_v3.sql`, `mood_intensity` checks 1 to 3, `mood_mix` checks an array of 1 to 3),
the four `diary_entries` policies and the two `ai_consent_events` policies, the FTS index from
`2026-11-23_fts_index.sql`, the append-only consent table, and the claim that no current code reads
`image_seed`, `image_reroll`, `palette_version` or `image_plan` (confirmed by search).

## Page-level pass, D-13 (7 December)

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | The six sequence diagrams were captioned 4 to 9 although they are the first six images in the document | Cosmetic | **fixed**: 1 to 6 |
| 2 | Version 1.0 with a last-updated line from 5 December | Cosmetic | **fixed**: 1.1, 7 December 2026 |

Verified while reading: six sequences (SEQ-01 to SEQ-06) mapped to UC-01, UC-02, UC-04 and UC-06;
every AI route calling `denyWithoutConsent` (`modules/ai/ai.ts` lines 44, 94, 117, 189, 260), so the
note that SEQ-02, SEQ-03 and SEQ-04 begin with the consent check is correct; the demo sample filter;
and `DELETE /data` used in a single call in SEQ-05. The English edition grew to nine pages because the
summary table now starts on page 2; the layout check reports no orphan heading and no split figure.

## Page-level pass, D-14 (7 December)

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | The context diagram was captioned "Figure 3" and the two Level 1 halves "4a" and "4b", although they are the only three images in the document | Cosmetic | **fixed**: 1, 2a, 2b, and the body sentence that refers to them |
| 2 | Version 1.0 with a last-updated line from 5 December | Cosmetic | **fixed**: 1.1, 7 December 2026 |

Verified while reading: 18 flows (F1 to F18) in the table, the process and store list matching the
diagrams, the PII inventory matching what leaves the system (content and date in the chat context,
tag excluded, `rag.ts` builds `[date]: content`), the cookie row matching `lib/cookies.ts`
(httpOnly, SameSite=Lax, Secure in production), the consent 403 path, the demo sample scope, and the
free-tier wording matching the Gemini API terms.

## Page-level pass, D-15 (7 December)

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | The document control block had no last-updated row, unlike the rest of the set | Cosmetic | **fixed**: 1.1, 7 December 2026 |

Verified while reading: all 14 colour tokens and their hex values matching `app/globals.css` line for
line, the font stacks (Fraunces then Taviraj, Nunito then Noto Sans Thai, Mali for both languages)
matching `layout.tsx` and `globals.css`, the body line-height 1.75 and handwritten 1.35, Caveat and
Roboto Mono no longer loaded, the screen inventory matching the routes in `frontend/app`, the
`max-w-6xl xl:max-w-7xl` frame, and the delete dialog closing on Escape (`confirm.tsx`). The scope
says seven drawn screens across six figures, which matches figures 6.1 to 6.6: login and register
share one figure, and forgot/reset reuse the same card.

## Page-level pass, D-16 (7 December)

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | The document control block had no last-updated row | Cosmetic | **fixed**: 1.1, 7 December 2026 |
| 2 | The Thai text said the server "does not accept" a client flag, while the schema still accepts `allowAi` and ignores it. The English text already said "ignores" | Cosmetic | **fixed**: "ไม่ใช้ค่าจากไคลเอนต์" |

Verified while reading, endpoint by endpoint against `server/src`: 22 routes with the auth column
matching each handler; `POST /notes` 201 with `{entry, indexed}` and tag default `General`; `GET /notes`
array with limit 1 to 1000; search defaults 0.6 and 10 with query 1 to 500 and limit 1 to 50; chat
`text/plain` with 502 `ai_empty` and 503 `ai_unavailable`; summarize `noteIds` 1 to 200 of 1 to 64
characters, 120,000 total, 413, 404 and 45 s; imagine 503 `image_unavailable`, 502 `image_empty` or
`image_provider_error`, 429 at 5 a minute; refresh rotating both cookies and clearing them on 401;
export shape; delete-all `{success, deleted}`; index batch of 10 with `remaining` as the true backlog;
image 960x540 with `etag`, `x-image-seed`, `x-image-mix` and `cache-control: private, max-age=300`;
reset token lengths 20/10/4096 and password 6 to 200; consent `{granted, decidedAt, policyVersion}` with
201 then 200; and every per-user and per-IP limit matching `enforceRateLimit`.

## Page-level pass, D-17 (7 December)

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | Two sections were numbered 17: ADR-14 and References | Cosmetic | **fixed**: References is section 18 |
| 2 | The document control block had no last-updated row | Cosmetic | **fixed**: 1.1, 7 December 2026 |

Verified while reading: 14 ADRs with ADR-04 superseded by ADR-08 and ADR-06 by ADR-10; the module
count in the ADR-07 update matching the seven modules in `server/src/modules` plus image/data/consent;
the ADR-08 update matching `ai-config.ts` (chat `gemini-3-flash-preview`, embed
`gemini-embedding-001` at 1536, image `gemini-3.1-flash-image`, all overridable by environment); the
ADR-12 painting details matching `modules/image/image.ts`; ADR-13's five guarded routes matching the
five `denyWithoutConsent` calls and the `2026-12-04` policy version; and ADR-14's
`DEMO_SAMPLE_ONLY !== 'false'` default and the `is_sample` filter in both search functions.

## Page-level pass, D-18 (7 December)

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | The document control block had no last-updated row | Cosmetic | **fixed**: 1.1, 7 December 2026 |

Verified while reading: eight v1.0 NFRs plus NFR-09 marked as planned and excluded from the count; the
ISO/IEC 25010:2023 mapping using the 2023 names (Interaction Capability, Flexibility); NFR-02 excluding
the public routes exactly as the SRS now does; NFR-04's live region or `role="alert"` matching
`login/page.tsx`, `SemanticSearch.tsx` and `toast.tsx` (`aria-live="polite"`); NFR-05's 502/503 codes
matching the API; the 12 November measurements (p95 1.31 s at 5,000 entries, 2.78 s at 10 concurrent,
3.51 s at 30, reported honestly as slightly over target); and NFR-07's split between the front-end
type check and the 78 server tests.

## Page-level pass, D-19 (7 December)

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| - | No defect found. Version 1.3, reviewed 6 December with R-15 | - | unchanged |

Verified while reading: 15 risks (R-01 to R-15) each with likelihood, impact and a score that matches
the band table (1 to 4 Low, 5 to 9 Medium, 10 to 15 High, 16 to 25 Critical); all 15 placed in the
correct heat-map cell (for example R-04 at likelihood 5 and impact 5, R-11 at 2 and 4, R-13 at 2 and 3);
R-09's "97 cases = 78 + 19, 2 CI workflows" matching `.github/workflows/ci.yml` and `uptime.yml`; R-15's
residual note matching the manual `migrate --verify`; and the watch list naming the same five risks
that the heat map puts at the top.

## Page-level pass, D-20 (7 December)

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | The document said 108 browser tests across seven device profiles. `npx playwright test --list` reports **138 tests in 5 files** today | Material | **fixed** in both languages |
| 2 | The CI sentence said three smoke tests and two axe tests run on every push. CI runs `playwright test`, which executes the whole suite across the seven profiles, so the sentence now says that and keeps the 3 + 2 file counts | Cosmetic | **fixed** in both languages |

Verified while reading: 27 test cases with the status split 7 passed, 7 partly, 13 not started matching
the text; 97 unit tests confirmed by running both suites (78 server, 19 frontend); the seven Playwright
projects matching `playwright.config.ts`; CI running lint, audit, typecheck, unit tests, build and
Playwright; the 259-check gate described as local only; the 6 December production evidence (401, 403,
201, image 101,450 bytes, chat 908 bytes, 503) matching the recorded run; and the performance table
keeping the 5 November p50 and 12 November p95 in separate rows with a note that they cannot be read as
one distribution.

## Page-level pass, D-21 (7 December)

| # | Finding | Class | Status |
| --- | --- | --- | --- |
| 1 | The subtitle said the scenarios follow UC-01 to UC-06, but eight scenarios exist: six use cases plus UAT-07 (consent, NFR-03 and BR-06) and UAT-08 (password recovery, FR-16) | Material | **fixed** in both languages: the scope names the two extra scenarios |
| 2 | Version 1.1 with a status line from 6 December | Cosmetic | **fixed**: 1.2, scope checked 7 December 2026 |

Verified while reading: eight scenarios with UAT-01 to UAT-06 mapped to UC-01 to UC-06, UAT-07 to
NFR-03 and BR-06, UAT-08 to FR-16; the result log showing 0 of 8 with every row "awaiting test"; the
sign-off table left unsigned; the outside-tester requirement stated in section 3; and the overall
criterion (all scenarios pass, no critical or high defect open) matching the test plan's exit criteria.

## Page-level pass, D-22 to D-24 (7 December)

| Document | # | Finding | Class | Status |
| --- | --- | --- | --- | --- |
| D-22 | 1 | The MoSCoW Must line listed FR-01 to FR-16 but left out FR-18 and FR-19, which the SRS marks Must | Material | **fixed** in both languages |
| D-22 | 2 | Milestone M1 said "nearly complete (D-22 to D-24 still to review)"; every document is now read page by page | Cosmetic | **fixed**: complete, 25 documents, 7 December 2026 |
| D-22 | 3 | Version 1.1 | Cosmetic | **fixed**: 1.2 |
| D-23 | - | No content defect: 16 change requests (CR-01 to CR-16), CR-09 closed with all 25 English documents, CR-12's "client stops sending allowAi" matching the front end, CR-16's migration runner matching `server/scripts/migrate.ts`, and every impact line naming a document that exists | - | unchanged |
| D-24 | 1 | The CI entry said the smoke and axe checks run automatically, while CI runs the whole Playwright suite | Cosmetic | **fixed**: smoke, axe, compat and mobile |
| D-24 | 2 | Version 1.1 | Cosmetic | **fixed**: 1.2 |

Verified in D-22: the v1.1 list matching the code (rate limits, httpOnly cookies, 97 tests, three CI
jobs including e2e, consent and sample-only demo), the v1.2 and v2.0 items matching the open items in
DATA-MODEL and the risk register, and the milestone statuses matching the deployment record.
Verified in D-24: every term matching the code or the owning document (RB for business risks, ETag,
is_sample, the mood painting, the default chat model), and no duplicate or conflicting definition.

Code comment corrected while reading D-23: `server/src/modules/notes/note.ts` still said consent
"lives in the browser, and the client passes that decision as `allowAi`". The route reads the server
log now; the comment says so. Comment only, no behaviour change.
