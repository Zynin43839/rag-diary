# Data Flow Diagram and Privacy: RAG-Diary

> Shows how data flows at context and process level, focusing on the path of personal data,
> the points where data crosses a trust boundary to a third party, and the protections in place.

> Thai version: [DFD-PRIVACY.md](../../03-modeling/DFD-PRIVACY.md)

## 1. Document control

| Item | Detail |
| --- | --- |
| Document | Data Flow Diagram and Privacy |
| Version | 1.0 |
| Prepared | 15 October 2026 |
| Author | Business Analyst / System Analyst (project owner) |
| Status | Reviewed, round 1 (25 October 2026) |
| Last updated | 5 December 2026 (consent process, sample scope, free-tier use of the text) |
| Related documents | C4-ARCHITECTURE, DATA-MODEL, BUSINESS-RULES, NFR-SPEC |

## 2. Purpose and scope

This document answers one question: where does user data flow, and where does sensitive data leave the boundary we control? It is the privacy review before go-live.

Scope: two levels of data flow diagram, trust boundaries, the personal data inventory, and the protections.
Out of scope: data structure detail (in DATA-MODEL) and security measures (in NFR-SPEC).

## 3. DFD Level 0 (context diagram)

![Figure 3: DFD Level 0 (context diagram)](../../assets/diagrams/d14-dfd-l0.png)

Entry text and queries cross the boundary to Google Gemini when an index is built, a summary is produced, a question is asked, or a prompt image is requested, and only when the server holds a consent record for the user. Without consent nothing leaves and the entry stays out of semantic search. In the demo only the seeded sample rows are sent, so text a visitor writes never leaves the server, and the mood painting is drawn on the server with no provider call. This is the boundary NFR-03 governs.

## 4. DFD Level 1

![Figure 4a: DFD Level 1 — write and build the index](../../assets/diagrams/d14-dfd-l1a.png)

![Figure 4b: DFD Level 1 — read, manage data and the session](../../assets/diagrams/d14-dfd-l1b.png)

Level 1 is split into two views because one diagram with eighteen flows cannot be read. 4a is writing an entry and building its index; 4b is reading, managing data and authentication. Both use the same processes and stores. The numbers on the lines (F1 to F18) are explained in this table.

| ID | From → to | Data |
| --- | --- | --- |
| F1 | User → 2.0 | A new entry with its tag and mood |
| F2 | 2.0 → D1 | The entry row |
| F3 | 3.0 → Google Gemini | Entry text, with consent |
| F4 | Google Gemini → 3.0 | A 1536-dimension vector |
| F5 | 3.0 → D1 | The row's embedding |
| F6 | User → 6.0 | Grant or withdraw consent |
| F7 | 6.0 → D2 | The consent event with its policy version |
| F8 | 6.0 → 3.0 | Consent state (a control flow, not data) |
| F9 | User → 1.0 | Account details |
| F10 | 1.0 → Supabase Auth | The session |
| F11 | User → 4.0 | A query or a question |
| F12 | 4.0 → Google Gemini | The query and context from entries |
| F13 | Google Gemini → 4.0 | The answer |
| F14 | D1 → 4.0 | Related entries |
| F15 | 4.0 → User | Results and the answer |
| F16 | User → 5.0 | A delete or export request |
| F17 | 5.0 → User | The file or the confirmation |
| F18 | 5.0 → D1 | Read or delete rows |

| Element | Type | Description |
| --- | --- | --- |
| 1.0 Authenticate | Process | Handles registration, login and the session |
| 2.0 Manage entries | Process | Create, read, edit and delete entries |
| 3.0 Build the semantic index | Process | Turns text into a vector when consent exists, and records whether the index was built |
| 4.0 Retrieve and answer | Process | Searches by meaning and answers from context |
| 5.0 Manage data and privacy | Process | Exports and deletes the user's data |
| 6.0 Consent | Process | Records a grant or a withdrawal with the time and the policy version, and is read before any outbound call |
| 7.0 Paint from the mood | Process | Draws the abstract image on the server; no data crosses a boundary |
| D1 diary_entries | Data store | Holds entries, vectors and the recorded mood, with RLS |
| D2 ai_consent_events | Data store | Append-only consent history, readable only by its owner |
| E2 Supabase Auth | External entity | The authentication provider |
| E3 Google Gemini | External entity | The provider for vectors, answers and, when enabled, images |

## 5. Personal data inventory (PII)

| Data | Stored in | Flows out to | Purpose | Protection |
| --- | --- | --- | --- | --- |
| Email | Supabase Auth | Does not leave the authentication provider | Authenticate and identify the account | Managed by the authentication provider |
| Password | Supabase Auth | Does not leave | Authenticate | Stored as a one-way hash by the provider |
| Entry text | diary_entries | Google Gemini for an index, a summary, a chat answer or an image prompt, only with consent; in the demo only the sample rows | Build vectors, summaries and answers | RLS, server-side consent check, export and deletion |
| Vector (embedding) | diary_entries | Does not leave | Semantic retrieval | RLS |
| Tag | diary_entries | Does not leave; the context and summary calls send the date and the text only | Group entries | RLS |
| Created time | diary_entries | Travels with the text in the context and the summary | Order entries and date the context | RLS |
| Mood, intensity, blend | diary_entries | Do not leave; the painting is drawn on the server | Record how the writer felt and paint from it | RLS |
| Consent events | ai_consent_events | Do not leave | Evidence of when consent was given or withdrawn | RLS, append-only |
| Legacy image columns | diary_entries | Do not leave; no code reads them | Historical only | RLS; proposed for removal |
| Session (httpOnly cookie) | The user's browser | Does not leave the system | Keep the user signed in | JavaScript cannot read it; Secure and SameSite=Lax |

## 6. Trust boundary crossings

| Point | Data crossing | Recipient | Measure | Related requirements |
| --- | --- | --- | --- | --- |
| Build the semantic index | Entry text | Google Gemini | Server-side consent record; 403 without it | NFR-03, BR-06 |
| Retrieve and answer | The query, plus some entry text | Google Gemini | Consent record, and only the signed-in user's index; the demo limits it to sample rows | FR-10, BR-05 |
| Generate an image | The prompt derived from entries | Google Gemini | Consent record; disabled in the demo because the free plan allows no image generations | FR-12 |
| Store data | All data | Supabase | Acts as a processor; the data processing addendum should be confirmed and kept with the project | NFR-02 |
| Provider model use | The text that is sent | Google Gemini | On the free tier the provider may use the content to improve its products and human reviewers may read it; the terms ask customers not to submit personal information. The demo sends sample text only. The real version should enable billing, where prompts are not used for improvement | NFR-03, R-04 |

## 7. Privacy protections in place

- Data isolation is enforced by RLS in the database; one user cannot reach another user's data (FR-15, BR-01).
- Users can export their own data (FR-13) and delete all of it (FR-14).
- AI answers are grounded only in the asking user's entries (BR-05).
- Consent is recorded on the server with its policy version, read before every outbound call, and can be withdrawn from settings (NFR-03, BR-06).
- The mood painting is produced on the server, so the image feature exists without sending anything out (FR-19).
- The demo sends the seeded sample rows only, so a visitor's own writing never crosses the boundary.

## 8. Observations and proposals

| Topic | State | Proposal |
| --- | --- | --- |
| Consent | Enforced at the API and recorded as an append-only event with its policy version; withdrawable in settings | Review the wording and the retention with the data protection officer before publishing |
| Provider use of the text | The project runs on the free tier, where the content may be used to improve the provider's products and read by reviewers. The demo sends sample text only | Enable billing before the real version sends user text, or keep the AI features on sample content |
| Impact assessment | No data protection impact assessment has been written | Write one before real user text is sent, covering the provider, the retention and the legal basis |
| Token storage | In httpOnly cookies that JavaScript cannot read | Set Secure and SameSite correctly in every environment |
| Sending data abroad | Text goes to an external provider | State the legal basis and tell the user clearly |
| Logging | No retention policy for logs that may hold sensitive data | Define a retention period and mask data in logs |

## 9. References

| Document | Relationship |
| --- | --- |
| C4-ARCHITECTURE | The components shown in the DFD |
| DATA-MODEL | Data stores and RLS policies |
| BUSINESS-RULES | The rules that shape the data flow |
| NFR-SPEC | The security and privacy measures |
