# Product Roadmap: RAG-Diary

> The delivery plan, split into releases with MoSCoW priorities and milestones,
> so the direction from the first release to the next is visible.

> Thai version: [ROADMAP.md](../../06-delivery/ROADMAP.md)

## 1. Document control

| Item | Detail |
| --- | --- |
| Document | Product Roadmap |
| Version | 1.2 |
| Prepared | 15 October 2026 |
| Author | Business Analyst / System Analyst (project owner) |
| Status | Reviewed, round 1 (25 October 2026); release status reviewed 6 December 2026, and the Must list and M1 status corrected on 7 December 2026 |
| Related documents | SRS, RISK-REGISTER, ADR, CHANGE-REQUEST-LOG |

## 2. Purpose and scope

This document answers one question: where are we now, and where do we go next? It shows the current state, the release plan and the priorities.

Scope: current state, release plan, priorities and milestones.
Out of scope: item-by-item change records (those are in CHANGE-REQUEST-LOG).

## 3. Current state

The MVP (v1.0) covers all 18 functional requirements, FR-01 to FR-16 plus FR-18 and FR-19: authentication, entry management with moods, semantic search, question and answer, summaries and image generation, painting from the mood on the server, export and deletion, and per-user data isolation. It is deployed on Vercel, both the frontend (rag-diary-app.vercel.app) and the API (rag-diary-api.vercel.app), with automatic session renewal when the access token expires.

As of 6 December 2026 the v1.1 hardening is deployed, including server-enforced consent and a demo that sends only sample entries. UAT has not started, so acceptance has not been granted.

## 4. Release plan

### 4.1 v1.0 MVP (FR-01 to FR-16, FR-18 and FR-19 complete)

| Item | Requirements |
| --- | --- |
| Authentication: register, log in, log out | FR-01, FR-02, FR-03 |
| Create, read, edit and delete entries | FR-04, FR-06, FR-07, FR-08 |
| Automatic semantic indexing | FR-05 |
| Semantic search and question answering | FR-09, FR-10 |
| Mood summary and image generation | FR-11, FR-12 (implemented, but off in the demo because the free plan allows no images; the mood painting is used instead) |
| Export and delete all data | FR-13, FR-14 |
| Per-user isolation with RLS | FR-15 |
| Password recovery by email | FR-16 |
| Record a mood and paint from it on the server | FR-18, FR-19 |

### 4.2 v1.1 Hardening

| Item | Source |
| --- | --- |
| Per-user rate limiting | R-02 (done: search 60, chat 20, summarize 20, imagine 5, ai/index 6, image 5, notes read/write 60, delete 30, export 10, delete all 5 per minute, plus per-IP limits on auth; active since 12 Nov 2026) |
| Move the token into httpOnly cookies | R-01, ADR-10 (done: httpOnly plus a same-origin proxy through /api, with an Origin check for CSRF) |
| Validate the summary endpoint schema | R-03 (done in v1.0) |
| Return only the needed columns in the entry list | R-08 (done in v1.0) |
| Dedicated endpoints for export and delete-all | Noted in RTM (done: GET /export and DELETE /data) |
| Add an automated test suite and basic CI | R-09 (done: 97 tests, 78 server and 19 frontend, with three GitHub Actions jobs including Playwright smoke and axe) |
| Enforce AI consent on the server | NFR-03, ADR-13 (done 3-6 Dec 2026: `ai_consent_events`, 403 `consent_required`, withdrawal in settings) |
| Send only sample entries in the demo | ADR-14 (done 4-6 Dec 2026: the `is_sample` column and the filter inside both search functions) |

### 4.3 v1.2 Experience

| Item | Source |
| --- | --- |
| Support several tags per entry | The single-tag limit in DATA-MODEL |
| Enable the favourites screen | A screen that is still a stub in v1.0 |
| Timeline overview and mood trends | An extension of FR-11 |
| Collect user feedback to tune retrieval quality | R-07 (not started: the threshold was lowered from 0.7 to 0.6 in v1.1, but there is no feedback mechanism yet) |

### 4.4 Release v2.0 (planned)

| Item | Source |
| --- | --- |
| An administrator role that acts only with per-action consent (metadata only, audit log) | FR-17, NFR-09, R-14 |

## 5. MoSCoW priorities

| Level | Items |
| --- | --- |
| Must | FR-01 to FR-06, FR-08, FR-09, FR-13, FR-14, FR-15, FR-16, FR-18 and FR-19 of v1.0 (matching the Must level in the SRS) |
| Should | FR-07, FR-10, FR-11 of v1.0, and the v1.1 hardening work: rate limiting, the token move, schema validation, the test suite |
| Could | FR-12 of v1.0, the v1.2 experience work: multiple tags, favourites, timeline summary, and FR-17 (v2.0) |
| Won't (this round) | A separate mobile app, team collaboration |

## 6. Milestones

| ID | Milestone | Outcome | Status on 6 Dec 2026 |
| --- | --- | --- | --- |
| M1 | Analysis and design complete | The document set D-00 to D-24 | Complete (all 25 documents read, content and page pass finished 7 December 2026) |
| M2 | MVP working | v1.0 covering FR-01 to FR-16, FR-18 and FR-19 | Done and deployed |
| M3 | Hardened | v1.1 security and testing work | Done and deployed |
| M4 | Accepted | UAT signed off | Not started |
| M5 | Experience improved | v1.2 usability work | Not started |

## 7. Assumptions and constraints

The AI provider moved to Google Gemini (free tier) in the first release. The team is still small, and data stays under a few thousand entries per user, which is why pgvector remains sufficient.

## 8. References

| Document | Relationship |
| --- | --- |
| SRS | The requirements the release plan references |
| RISK-REGISTER | The origin of the v1.1 items |
| ADR | The reasoning behind the v1.1 approach |
| CHANGE-REQUEST-LOG | The changes that happened along the way |
