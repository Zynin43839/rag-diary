# User Acceptance Test (UAT): RAG-Diary

> The acceptance test plan, so users confirm the system solves their real work
> across use cases UC-01 to UC-06 plus consent and password recovery, with acceptance criteria and a sign-off table.

> Thai version: [UAT.md](../../05-quality/UAT.md)

## 1. Document control

| Item | Detail |
| --- | --- |
| Document | User Acceptance Test Plan |
| Version | 1.2 |
| Prepared | 15 October 2026 |
| Author | Business Analyst / System Analyst (project owner) |
| Status | Reviewed, round 1 (25 October 2026); plan reviewed and UAT-08 added 6 December 2026; scope checked against the scenario table on 7 December 2026, not yet run |
| Related documents | USE-CASES, USER-STORIES, TEST-PLAN, TRACEABILITY-MATRIX |

## 2. Purpose and scope

Acceptance testing lets users confirm that the core functions do what they need before the system is treated as ready.

Scope: acceptance scenarios tied to use cases, acceptance criteria, and sign-off.
Out of scope: technical and load testing (in TEST-PLAN).

## 3. Participants and roles

| Role | Responsibility in UAT |
| --- | --- |
| PO | Represents the user, runs the scenarios and gives the verdict |
| QA | Prepares data, records results and confirms defects |
| Dev | Watches and fixes defects found during the test |

The team is described by role rather than by name, so the document stays about responsibility.

UAT needs at least three testers who are not part of the build team, so the person who built the system is not the only judge of it. As of 6 December 2026 no outside tester has run a scenario.

## 4. Acceptance scenarios

| ID | Scenario | Use case | Acceptance criteria |
| --- | --- | --- | --- |
| UAT-01 | Create an account and log in | UC-01 | The user can sign up and get in, and the system rejects invalid input |
| UAT-02 | Write a new entry with a tag | UC-02 | The entry is created and appears in the list immediately |
| UAT-03 | View, edit and delete an entry | UC-03 | Edits and deletions are reflected correctly in the list |
| UAT-04 | Search and chat with the entries | UC-04 | Answers are grounded in the user's entries and easy to read |
| UAT-05 | Mood summary and the mood painting | UC-05 | The summary is readable and the entry carries a painting drawn on the server from its mood (in the demo, prompt-based image generation is off and the painting is used instead) |
| UAT-06 | Export and delete all data | UC-06 | The export file is complete and the data is really gone |
| UAT-07 | Consent before AI features and withdrawal | NFR-03, BR-06 | The system informs and asks for consent before sending data, and consent can be withdrawn in settings |
| UAT-08 | Request a recovery link, set a new password and sign in with it | FR-16 | The email arrives, the new password is accepted, and the user can sign in with it |

## 5. Overall acceptance criteria

The system is accepted when every UAT scenario passes and no critical or high defects remain open.

As of 6 December 2026 no scenario has been run, so acceptance has not been granted.

## 6. Result log

| ID | Tester (role) | Date | Result | Note |
| --- | --- | --- | --- | --- |
| UAT-01 | PO | | Awaiting test | |
| UAT-02 | PO | | Awaiting test | |
| UAT-03 | PO | | Awaiting test | |
| UAT-04 | PO | | Awaiting test | |
| UAT-05 | PO | | Awaiting test | |
| UAT-06 | PO | | Awaiting test | |
| UAT-07 | PO | | Awaiting test | |
| UAT-08 | PO | | Awaiting test | |

Summary: 0 of 8 scenarios, so acceptance has not been granted.

## 7. Sign-off

| Role | Name (role) | Verdict | Date |
| --- | --- | --- | --- |
| Product Owner | PO | | |
| Quality Assurance | QA | | |
| Business Analyst | BA | | |

## 8. References

| Document | Relationship |
| --- | --- |
| USE-CASES | The use cases these scenarios reference |
| USER-STORIES | Acceptance criteria at the user story level |
| TEST-PLAN | The technical test plan that runs before UAT |
| TRACEABILITY-MATRIX | How requirements map to test cases |
