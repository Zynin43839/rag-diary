# Business Rules: RAG-Diary

> Domain rules that limit what the system may and may not do. Unlike functional requirements,
> they are conditions of correctness rather than behaviour a user commands.

> Thai version: [BUSINESS-RULES.md](../../02-requirements/BUSINESS-RULES.md)

## 1. Document control

| Item | Detail |
| --- | --- |
| Document | Business Rules |
| Version | 1.1 |
| Prepared | 15 October 2026 |
| Author | Business Analyst / System Analyst (project owner) |
| Status | Reviewed, round 1 (25 October 2026) |
| Last updated | 7 December 2026 (consent enforcement, demo sample-only, decision tables; BR-02 names the pre-session routes, matching NFR-02) |
| Related documents | SRS, USE-CASES, NFR-SPEC, DFD-PRIVACY |

## 2. Purpose and meaning

This document answers one question: which conditions must the system always hold, so the data stays correct, safe and compliant?

The difference from the other documents: a functional requirement says what the system does, while a business rule says what counts as correct. The system may, for example, offer a delete function, but a rule decides that deletion must also remove the semantic index.

## 3. Rule groups

| Group | IDs | Topic |
| --- | --- | --- |
| Data access | BR-01, BR-02, BR-09, BR-10 | Access rights and data isolation |
| Data and index lifecycle | BR-03, BR-04, BR-07, BR-08 | Index readiness, deletion and export |
| AI use and consent | BR-05, BR-06 | Grounding the source and sending data out |

## 4. Business rules

| ID | Rule | Reason | How it is enforced | Impact if broken | Related FR / UC |
| --- | --- | --- | --- | --- | --- |
| BR-01 | Every entry has one owner, and one user cannot read another user's data | Diary privacy is the product's core value | Enforced in the database with row-level security | Data leaks and trust is lost | FR-15, all UCs |
| BR-02 | Every user-facing endpoint that touches entry data requires a session | Data belongs only to the signed-in user | The session is checked at the API layer on every user route. The routes that exist to create a session (register, login, forgot, reset, refresh, logout) and health are not counted. The demo reset is the one exception for data; it runs on a machine secret and touches only the demo account | A visitor reaches entries without authorisation | FR-15, NFR-02, UC-01 |
| BR-03 | An entry can only be found by semantic search once it has an embedding | Search depends on the vector index being present | An embedding is built when the user has consented. Without consent the entry is stored with no vector, and in the demo only the seeded sample rows are embedded | Search misses entries and results are unreliable | FR-05, UC-02 |
| BR-04 | When the text of an entry changes, the index must follow the text | Stops results from pointing at text that no longer exists | With consent the vector is rebuilt from the new text. Without consent the old vector is cleared, because it describes text that is gone, and the client is told the entry cannot be found by meaning yet | Results contradict the current text | FR-05, FR-07, UC-02, UC-03 |
| BR-05 | AI answers must be grounded only in the entries of the user who asked | Stops answers from mixing in someone else's data | Search runs only against the signed-in user's index | Wrong answers and data leakage | FR-10, UC-04 |
| BR-06 | The user must consent before the system sends data out for processing | Meets the personal data requirements | The API records consent as an append-only event with the policy version, and answers every outbound route with 403 consent_required without it. The browser shows the notice at first use, and the user can withdraw it in settings | Breach of the privacy requirements | NFR-03, FR-05, FR-09, FR-10, FR-11, FR-12, UC-02, UC-04, UC-05 |
| BR-07 | Deleting all data must remove the entries and the semantic index completely | The user must be able to delete for real, with no trace left | Every layer the user owns is deleted | Data remains after deletion | FR-14, UC-06 |
| BR-08 | The export file must contain every entry, and only the requesting user's | Users own the right to take their data with them | Export only the data of the authenticated user | Incomplete export, or someone else's data inside | FR-13, UC-06 |
| BR-09 | A tag lives on its entry | Stops a tag from pointing at another account | The tag is a column on the entry row, so it cannot exist outside that entry's account | A tag would point at another account | FR-04, UC-02 |
| BR-10 | A visitor who is not signed in cannot reach any entry | Entries are never shown without authentication | Every protected page redirects to login | Data exposed by accident | FR-15, all UCs (redirect when there is no session) |

## 5. Decision tables

### DT-1 Semantic search

| Signed in | Consent on record | Rows have vectors | Query not empty | System behaviour |
| --- | --- | --- | --- | --- |
| No | - | - | - | Refuse and redirect to the login page |
| Yes | No | - | - | Show the consent notice. Nothing is sent, and declining ends the action |
| Yes | Yes | No | No | Submit is disabled and no request is sent |
| Yes | Yes | No | Yes | The search runs and returns the empty state, whose hint says the index may still be building |
| Yes | Yes | Yes | No | Submit is disabled and no request is sent |
| Yes | Yes | Yes | Yes | Show results, or the empty state |

### DT-2 Delete all data

| User confirmed | Data exists | System behaviour |
| --- | --- | --- |
| No | - | Show the confirmation dialog and delete nothing |
| Yes | Yes | Delete all of the user's entries and semantic index, then confirm |
| Yes | No | Report that 0 entries were deleted |

## 6. Assumptions

- BR-01, BR-07, BR-08, BR-10 and, for every user route, BR-02 are enforced by database and API mechanisms, not only by text in a document.
- BR-06 is enforced at the API, not only in the browser. Consent is an append-only record with the time and the policy version, and an outbound route answers 403 without it. The wording and the retention still need review with the data protection officer.
- Every rule is referenced in the SRS at the related requirement, so it can be traced.

## 7. References

| Document | Relationship |
| --- | --- |
| SRS | The requirements these rules enforce |
| USE-CASES | The events where the rules apply |
| NFR-SPEC | Rules that must be measured |
| DFD-PRIVACY | The data paths these rules protect |
