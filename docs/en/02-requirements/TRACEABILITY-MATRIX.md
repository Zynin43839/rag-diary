# Requirements Traceability Matrix (RTM): RAG-Diary

> A trace table that links each requirement back to the gap found in the as-is analysis, and forward
> to its use case, user story, real screen, real API endpoint and test case.

> Thai version: [TRACEABILITY-MATRIX.md](../../02-requirements/TRACEABILITY-MATRIX.md)

## 1. Document control

| Item | Detail |
| --- | --- |
| Document | Requirements Traceability Matrix |
| Version | 1.1 |
| Prepared | 15 October 2026 |
| Author | Business Analyst / System Analyst (project owner) |
| Status | Reviewed, round 1 (25 October 2026) |
| Last updated | 7 December 2026 (FR-18/FR-19 added, real screens corrected, count moved to 26; NFR-07 noted as having no screen by design) |
| Related documents | SRS, USER-STORIES, USE-CASES, TEST-PLAN |

## 2. Purpose and how to read it

This document answers one question: what did each requirement become in the system, and is there a test point that covers it?

Reading left to right is forward tracing: gap, then requirement, then screen, then API, then test case. Reading right to left is backward tracing: from any test point you can see which requirements it covers.

A dash means there is no direct link.

## 3. Requirements traceability matrix

| Requirement | AS-IS gap | Use case | User story | Real screen | Real API endpoint | Test case |
| --- | --- | --- | --- | --- | --- | --- |
| FR-01 Register an account | GAP-05 | UC-01 | US-01 | /register | POST /auth/register | TC-01 |
| FR-02 Log in | GAP-05 | UC-01 | US-01 | /login | POST /auth/login, POST /auth/refresh | TC-02 |
| FR-03 Log out | GAP-05 | UC-01 | US-01 | All pages | POST /auth/logout | TC-03 |
| FR-04 Write a new entry with a tag | GAP-06 | UC-02 | US-02 | /write | POST /notes | TC-04 |
| FR-05 Build the semantic index automatically | GAP-01 | UC-02 | US-03 | /write | POST /notes (server side), POST /ai/index | TC-05 |
| FR-06 View one's own entries | GAP-03 | UC-03 | US-04 | /diary, /historyBoard | GET /notes | TC-06 |
| FR-07 Edit an entry | GAP-06 | UC-03 | US-04 | /diary, /historyBoard | PATCH /notes/:id | TC-07 |
| FR-08 Delete a single entry | GAP-06 | UC-03 | US-04 | /diary, /historyBoard | DELETE /notes/:id | TC-08 |
| FR-09 Semantic search | GAP-01, GAP-02 | UC-04 | US-05 | /search | POST /search/semantic | TC-09 |
| FR-10 Chat with one's own entries | GAP-02 | UC-04 | US-06 | /search | POST /chat | TC-10 |
| FR-11 Mood summary as text and an image prompt | GAP-04 | UC-05 | US-07 | /diary | POST /ai/summarize | TC-11 |
| FR-12 Generate an illustration from the prompt | GAP-04 | UC-05 | US-08 | /diary | POST /ai/imagine | TC-12, TC-24 |
| FR-13 Export all data | GAP-05 | UC-06 | US-09 | /setting | GET /export | TC-13 |
| FR-14 Delete all data | GAP-05 | UC-06 | US-09 | /setting | DELETE /data | TC-14 |
| FR-15 Isolate data per user | GAP-05 | All UCs | US-10 | All pages | Every data endpoint | TC-15 |
| FR-16 Password recovery by email | GAP-05 | UC-01 | US-01 | /forgot-password, /reset-password | POST /auth/forgot, POST /auth/reset | TC-25 |
| FR-18 Record a mood with the entry | GAP-04 | UC-02 | US-11 | /write, /diary | POST /notes, PATCH /notes/:id | TC-26 |
| FR-19 Paint the illustration from the mood on the server | GAP-07 | UC-03 | US-12 | /diary | POST /notes/:id/image | TC-27 |
| NFR-01 Performance | GAP-02 | UC-04 | US-05 | /search | POST /search/semantic | TC-16 |
| NFR-02 Security | GAP-05 | UC-01, UC-06 | US-10 | All pages | Every data endpoint | TC-17 |
| NFR-03 Privacy (PDPA) | GAP-05 | UC-02, UC-04, UC-05, UC-06 | US-03, US-05, US-06, US-07, US-09 | /setting and the AI feature screens | POST /notes, POST /ai/index, POST /search/semantic, POST /chat, POST /ai/summarize, POST /ai/imagine, GET/POST/DELETE /consent | TC-18 |
| NFR-04 Usability and accessibility | - | All UCs | All US | All pages | - | TC-19 |
| NFR-05 Error handling | GAP-02 | UC-02, UC-04, UC-05 | US-06, US-08 | /search, /diary | POST /chat, POST /ai/imagine | TC-20 |
| NFR-06 Scalability | GAP-02 | UC-04 | US-05 | /search | POST /search/semantic | TC-21 |
| NFR-07 Maintainability | - | - | - | - | - | TC-22 |
| NFR-08 Compatibility and responsive layout | - | All UCs | All US | All pages | - | TC-23 |

## 4. Coverage summary

| Measure | Value |
| --- | --- |
| Total requirements | 26 |
| Requirements with a link in every relevant column | 26 |
| Coverage | 100 percent |
| Requirements with no screen | 0 (NFR-07 is a process property and has no screen by design) |
| Requirements with no test case | 0 |

> FR-17 (administrator, planned v2.0) is not counted among the 26 v1.0 requirements, because there is no screen, API endpoint or test case for it yet.

> In the demo, POST /ai/imagine is off because the free plan allows zero image generations. The image the user sees is the mood painting (FR-19) and the browser card; TC-12 runs once billing is enabled.

NFR-07 (maintainability) has no natural link to a use case, screen or API, because it is a property of the development process. It is checked by code review (TC-22).

## 5. Improvement points

The items below are not defects in the requirements. They are design gaps that should be closed in the next round.

| ID | Topic | Proposal |
| --- | --- | --- |
| FR-13 | Closed: GET /export was added on the server and the settings page calls it | - |
| FR-14 | Closed: DELETE /data deletes in one call and the settings page calls it | - |

## 6. References

| Document | Relationship |
| --- | --- |
| SRS | The origin of the requirement IDs |
| AS-IS-TO-BE | The origin of the GAP IDs |
| USER-STORIES | The origin of the user story IDs |
| USE-CASES | The origin of the UC IDs |
| TEST-PLAN | The origin of the TC IDs and the test detail |
