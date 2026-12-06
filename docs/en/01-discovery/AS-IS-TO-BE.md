# AS-IS / TO-BE and Gap Analysis: RAG-Diary

> How people write and review notes today, the problems that creates, how RAG-Diary closes each gap,
> and the expected outcome, with every gap tied to a functional requirement in the SRS.

> Thai version: [AS-IS-TO-BE.md](../../01-discovery/AS-IS-TO-BE.md)

## 1. Document control

| Item | Detail |
| --- | --- |
| Document | AS-IS / TO-BE and Gap Analysis |
| Version | 1.1 |
| Prepared | 15 October 2026 |
| Author | Business Analyst / System Analyst (project owner) |
| Status | Reviewed, round 1 (25 October 2026) |
| Last updated | 7 December 2026 |
| Related documents | PRODUCT-BRIEF, STAKEHOLDER-MATRIX, SRS, PROCESS-FLOWS |

## 2. Purpose and scope

This document answers one question: before RAG-Diary, how did people write and review their notes, where did they get stuck, and what does the new system change? It shows where every requirement comes from and justifies the scope of version 1.0.

Scope: the writing and review process of a single user, across write, keep, retrieve and review, with the gap table and expected outcomes.
Out of scope: formal BPMN process models (in PROCESS-FLOWS) and functional requirement detail (in the SRS).

## 3. AS-IS: the current process

The current process is based on a general note app and a paper notebook, with no mechanism for retrieval by meaning.

### 3.1 Current steps

| Step | What happens, with which tool | Approximate time | Where it breaks (the origin of a PP) |
| --- | --- | --- | --- |
| 1 Write | By hand in a notebook, or typed into a note app on a phone | not measured | No place for a tag or a feeling, so mood cannot be looked back on (PP-04, PP-06) |
| 2 Keep | Scattered across notebooks and app folders, categorised inconsistently | not measured | The person cannot remember where an entry went (PP-03) |
| 3 Retrieve | Search for the exact words, or flip through page by page | 3 to 5 minutes (assumption) | The original word is forgotten, so nothing is found (PP-01, PP-02) |
| 4 Review | Read back by hand, with no overview | not measured | Mood trends cannot be summarised without reading everything (PP-04) |

One person keeps entries in two or three places and never unifies them, so keyword search gets worse as the pile grows (the same assumption as PP-03).

### 3.2 AS-IS flow

![Figure 1: The current writing and review process (AS-IS)](../../assets/diagrams/d04-as-is.png)

### 3.3 Pain points

| ID | Problem | Effect on the user | Supporting indicator (assumption) |
| --- | --- | --- | --- |
| PP-01 | Keyword retrieval fails when the exact word is forgotten | The entry cannot be found | Keyword search succeeds about 40 percent of the time |
| PP-02 | Searching takes a long time when reading through | Wastes time and reduces the wish to write | About 3 to 5 minutes per search |
| PP-03 | Data is scattered across places | No single overview | Entries sit in 2 to 3 places per person |
| PP-04 | Reviewing mood over time is hard | Trends in feeling are invisible | Everything must be read to summarise |
| PP-05 | Sensitive data has no protection | Privacy is at risk | A paper notebook has no access control |
| PP-06 | Important periods have no form to be kept in | Memories fade, with nothing to look back at | Only raw text survives, with no shape |

> The figures in the indicator column are demonstration assumptions used to set targets. They do not come from field data collection.

None of the six figures has been measured. The method proposed before development starts: interview five people who journal routinely and survey twenty more, asking "the last time you could not find an old entry, how long did it take?" and "in how many places do you keep entries?". If the answers differ from the assumptions by 20 percent or more, the targets G-01 and G-04 in PRODUCT-BRIEF are revised before any build begins.

## 4. TO-BE: the target process

RAG-Diary brings writing, semantic storage and retrieval into one place, tied to a user account.

### 4.1 Target steps

| Step | What happens, with which tool | What the system does | Verified by |
| --- | --- | --- | --- |
| 1 Write | Write in the web app with a tag and a feeling | Stores the tag and the mood values with the entry | TC-04 |
| 2 Keep | The system indexes and isolates on its own | Automatic embedding, and RLS per account | TC-05, TC-15 |
| 3 Retrieve | Search by meaning, or ask a full question | Semantic search and RAG chat over the user's own entries | TC-09, TC-10 |
| 4 Review | Ask for a mood summary and an illustration | Summary text, image prompt, and the painting rendered on the server | TC-11, TC-12 |
| 5 Manage data | Export or delete everything | GET /export and DELETE /data | TC-13, TC-14 |

### 4.2 TO-BE flow

![Figure 2: Writing, retrieval and memory creation in the new system (TO-BE)](../../assets/diagrams/d04-to-be.png)

## 5. Gap analysis

| ID | Gap from the as-is state | How the system closes it | Related requirements | Verified by | Priority |
| --- | --- | --- | --- | --- | --- |
| GAP-01 | Retrieval fails when the exact word is forgotten (PP-01) | Search by meaning instead of word matching | FR-05, FR-09 | TC-05, TC-09 | Must |
| GAP-02 | Searching takes a long time (PP-02) | Semantic search and natural-language question answering | FR-09, FR-10 | TC-09, TC-10 | Must |
| GAP-03 | Data is scattered (PP-03) | One place for all entries, with a list view | FR-06 | TC-06 | Must |
| GAP-04 | Reviewing mood over time is hard (PP-04) | The mood is recorded as the entry is written, then summarised as text so trends appear | FR-11, FR-18 | TC-11 | Should |
| GAP-05 | Sensitive personal data has no protection (PP-05) | Authentication (including password recovery), per-user isolation, and export or deletion | FR-01, FR-02, FR-03, FR-13, FR-14, FR-15, FR-16 | TC-01, TC-02, TC-03, TC-13, TC-14, TC-15, TC-25 | Must |
| GAP-06 | Writing and editing have no structure (a general observation, not from one pain point) | Write with a tag, and edit or delete per entry | FR-04, FR-07, FR-08 | TC-04, TC-07, TC-08 | Must |
| GAP-07 | Important periods have no tangible place to be kept (PP-06) | A mood summary and a painting drawn on the server from the mood | FR-11, FR-12, FR-19 | TC-11, TC-12 | Could |

Deliberately **not** closed in version 1.0: sharing entries with other people (OS-01), reminders to write (OS-03), a native mobile app (OS-04) and a third language (OS-05). The reasoning for each is in PRODUCT-BRIEF section 5.2.

## 6. Expected outcomes

| Area | Before (AS-IS) | Target (TO-BE) | Measure in PRODUCT-BRIEF |
| --- | --- | --- | --- |
| Retrieval | Relies on exact words | Found by meaning even when the words are forgotten | G-01: found on the first try, at least 80 percent |
| Time | Several minutes per search | Search and ask within seconds | G-04: p95 no more than 3.5 seconds |
| Privacy | Scattered and uncontrolled | Isolated per user, deletable and exportable | G-03: zero cases of cross-user access |
| Review | Read everything by hand | A mood summary and an illustration | G-05: summary and image produced, at least 80 percent |
| Keeping memories | Raw text buried under newer entries | Important periods kept as a summary and an image | G-05 (same measure) |
| Coming back | no data | measured after UAT | G-02: writes again within 7 days, at least 40 percent |

The numeric targets and how they are measured come from PRODUCT-BRIEF and the NFRs in the SRS.

## 7. Assumptions

- The figures for PP-01 and PP-02 are demonstration assumptions used to set design targets, not real data.
- The AS-IS comparison covers both paper notebooks and general note apps, so the picture includes users who have no semantic search at all.
- The process describes a single user. Sharing entries in future would change the privacy model.

## 8. References

| Document | Relationship |
| --- | --- |
| PRODUCT-BRIEF | Business goals and measures |
| STAKEHOLDER-MATRIX | Stakeholder concerns, especially privacy |
| SRS | The functional requirements the gap analysis references |
| PROCESS-FLOWS | The formal process models at the next level |
