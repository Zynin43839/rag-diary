# Process Flows (Swimlane): RAG-Diary

> The main processes of the TO-BE state: what each role does, where the decision points are,
> and how the system handles the failure path. The AS-IS story lives in AS-IS-TO-BE.

> Thai version: [PROCESS-FLOWS.md](../../03-modeling/PROCESS-FLOWS.md)

## 1. Document control

| Item | Detail |
| --- | --- |
| Document | Process Flows (Swimlane) |
| Version | 1.1 |
| Prepared | 15 October 2026 |
| Author | Business Analyst / System Analyst (project owner) |
| Status | Reviewed, round 1 (25 October 2026) |
| Last updated | 7 December 2026 (consent step, index rebuild, real export and delete paths; figure numbers now start at 1) |
| Related documents | USE-CASES, AS-IS-TO-BE, SEQUENCE-DIAGRAMS |

## 2. Purpose and scope

This document answers one question: in each main process, which role does what in turn, where are the decisions, and where does the system go when something fails?

Scope: three TO-BE processes: writing an entry, searching and asking questions, and managing data in settings.
Out of scope: the AS-IS story (in AS-IS-TO-BE) and object-level message sequence (in SEQUENCE-DIAGRAMS).

## 3. Selected processes

| ID | Process | Use case | Lanes |
| --- | --- | --- | --- |
| PF-01 | Write an entry and build the index | UC-02 | User, screen, API service, embedding provider |
| PF-02 | Search and ask questions | UC-04 | User, screen, API service, external providers |
| PF-03 | Manage data in settings | UC-06 | User, screen, API service |

## 4. PF-01 Write an entry and build the index

![Figure 1: PF-01 write an entry and build the index (swimlane)](../../assets/diagrams/d10-pf01.png)

Decision points and failure paths

- If the session is invalid, the system refuses and redirects to the login page.
- Without consent the entry is stored, nothing is sent out, and the user is told semantic search cannot see it yet, with a button to build the index when ready.
- If the embedding provider fails, the entry is still saved, the missing index is reported, and it can be built later without rewriting the entry.
- On a later edit, consent means the vector is rebuilt from the new text. Without consent the old vector is cleared, because it describes text that is gone, and the user is told.
- In the demo the index is built only for the sample rows; entries a visitor writes are never sent out.

## 5. PF-02 Search and ask questions

![Figure 2: PF-02 search and ask questions (swimlane)](../../assets/diagrams/d10-pf02.png)

Decision points and failure paths

- Before any request leaves, the system checks consent. Without it the notice appears and nothing is sent.
- Search runs only against the signed-in user's index, so there is no path to another user's data, and in the demo it is limited to the sample entries.
- If no related result is found, the system says so and suggests trying again.
- If a provider fails, the system shows an understandable message and allows a retry.

## 6. PF-03 Manage data in settings

![Figure 3: PF-03 manage data in settings (swimlane)](../../assets/diagrams/d10-pf03.png)

Decision points and failure paths

- Export uses GET /export, which returns only the signed-in user's data with each entry's tag and mood, and the client assembles the JSON file.
- Delete-all uses DELETE /data in a single call; it replaced the earlier loop of DELETE /notes/:id.
- The settings screen is also where consent is granted or withdrawn; the state is read from the server, and a withdrawal applies to the next request.
- If the user cancels, nothing is deleted and all data remains.
- If the user is not signed in, the system redirects to the login page.

## 7. General notes

- All lanes show system roles rather than individuals, following the framing agreed for this document set.
- Every user process requires authentication before touching data, per business rules BR-02 and BR-10. The one exception is the demo reset, which runs on a machine secret and is not a user process.
- Drawing lanes with Mermaid is a tool limitation, because Mermaid has no native swimlane form.

## 8. References

| Document | Relationship |
| --- | --- |
| USE-CASES | The use cases each PF comes from |
| AS-IS-TO-BE | The story of the current process |
| SEQUENCE-DIAGRAMS | Object-level message sequence |
| C4-ARCHITECTURE | Where each part that takes part in the process sits |
