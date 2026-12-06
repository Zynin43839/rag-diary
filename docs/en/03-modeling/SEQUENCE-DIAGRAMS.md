# Sequence Diagrams: RAG-Diary

> The message sequence between system components for the important use cases, showing both the success path
> and the failure path, so the data flow is visible at message level.

> Thai version: [SEQUENCE-DIAGRAMS.md](../../03-modeling/SEQUENCE-DIAGRAMS.md)

## 1. Document control

| Item | Detail |
| --- | --- |
| Document | Sequence Diagrams |
| Version | 1.1 |
| Prepared | 15 October 2026 |
| Author | Business Analyst / System Analyst (project owner) |
| Status | Reviewed, round 1 (25 October 2026) |
| Last updated | 7 December 2026 (consent step, sample scope, chat payload, delete-all diagram; figure numbers now start at 1) |
| Related documents | USE-CASES, C4-ARCHITECTURE, API-CONTRACT |

## 2. Purpose and scope

This document answers one question: when a user does something, how does the request travel from the screen to the server, the database and the external providers, and what happens when it fails?

Scope: six message sequences: login, writing an entry with its index, semantic search, question answering, deleting all data, and renewing the session.
Out of scope: role-level process models (in PROCESS-FLOWS).

## 3. Summary table

| ID | Use case | Participants | Success path | Failure path |
| --- | --- | --- | --- | --- |
| SEQ-01 | UC-01 Log in | User, screen, API, Supabase Auth | Reaches the home page | Shows a message and offers a retry |
| SEQ-02 | UC-02 Write an entry and build the index | User, screen, API, DB, Gemini | The entry is stored, with its index when the user has consented | Notifies the user and offers a retry |
| SEQ-03 | UC-04 Semantic search | User, screen, API, Gemini, DB | Search results are shown | Reports that nothing was found |
| SEQ-04 | UC-04 Chat with the entries | User, screen, API, Gemini, DB | An answer built from the entry context is shown | Asks the user to retry when a service fails |
| SEQ-05 | UC-06 Delete all data | User, screen, API, DB | Everything is deleted and the cache is cleared | Cancelling leaves the data untouched |
| SEQ-06 | Renew the session | Screen, API, Supabase Auth | A new session is issued and work continues | The session is cleared and the user returns to login |

## 4. SEQ-01 Log in

![Figure 1: SEQ-01 log in](../../assets/diagrams/d13-seq01.png)

## 5. SEQ-02 Write an entry and build the index

![Figure 2: SEQ-02 write an entry and build the index](../../assets/diagrams/d13-seq02.png)

## 6. SEQ-03 Semantic search

![Figure 3: SEQ-03 semantic search](../../assets/diagrams/d13-seq03.png)

## 7. SEQ-04 Chat with the entries

![Figure 4: SEQ-04 chat with the entries](../../assets/diagrams/d13-seq04.png)

## 8. SEQ-05 Delete all data

![Figure 5: SEQ-05 delete all data](../../assets/diagrams/d13-seq05.png)

## 9. SEQ-06 Renew the session

![Figure 6: SEQ-06 renew the session](../../assets/diagrams/d13-seq06.png)

## 10. Notes

- The diagrams show only the interactions needed to understand the flow; log writing at every point is omitted.
- SEQ-02, SEQ-03 and SEQ-04 begin with the consent check. Without a recorded grant the notice appears and nothing is sent.
- In the demo the search and chat steps read the sample entries only, so an entry the visitor writes is never part of the context.
- The order in SEQ-04 reflects the RAG pattern: build the index, retrieve the context, then generate the answer.
- Delete-all in SEQ-05 uses DELETE /data in a single call, and the diagram now shows that instead of the earlier loop.

## 11. References

| Document | Relationship |
| --- | --- |
| USE-CASES | The use cases each SEQ comes from |
| C4-ARCHITECTURE | The components shown in the diagrams |
| API-CONTRACT | The contract of the endpoints being called |
| DATA-MODEL | The tables and functions being called |
