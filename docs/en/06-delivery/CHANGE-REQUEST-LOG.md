# Change Request Log: RAG-Diary

> Records and controls change requests, with the process for raising one, assessing impact,
> approving it, and a template for the impact analysis, so every change can be traced.

> Thai version: [CHANGE-REQUEST-LOG.md](../../06-delivery/CHANGE-REQUEST-LOG.md)

## 1. Document control

| Item | Detail |
| --- | --- |
| Document | Change Request Log |
| Version | 1.1 |
| Prepared | 15 October 2026 |
| Author | Business Analyst / System Analyst (project owner) |
| Status | Reviewed, round 1 (25 October 2026); the November and December changes were recorded on 6 December 2026 |
| Related documents | SRS, ROADMAP, TRACEABILITY-MATRIX |

## 2. Purpose and scope

This document answers one question: what changed along the way, and how was it decided? It stops requirements from drifting without a trace.

Scope: the change control process, the request table, and the impact analysis template.
Out of scope: future release plans (those are in ROADMAP).

## 3. Change control process

| Step | Activity | Owner |
| --- | --- | --- |
| 1 Raise | The requester submits a request with a reason | Requester |
| 2 Register | Assign an ID and record it in the table | BA |
| 3 Assess impact | Analyse the effect on requirements, documents and schedule | BA, Dev |
| 4 Approve | Decide to approve, reject or defer | PO |
| 5 Implement | Make the change and test it | Dev |
| 6 Close | Update the affected documents and close the request | BA |

## 4. Change request table

| ID | Date | Requester | Request | Reason | Impact | Decision | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CR-01 | 15 Oct 2026 | QA | Add error screens and a notification system | Prevent blank screens and make failures understandable | NFR-05; adds error screen files and the toast system | Approved | Closed |
| CR-02 | 15 Oct 2026 | Dev | Consolidate entry fetching into one source | Reduce duplication and inconsistent data | NFR-07; reworks the data hook | Approved | Closed |
| CR-03 | 15 Oct 2026 | PO | Remove the favourites menu for now | No data supports it and it is not on the main path | Affects the main screens; deferred to v1.2 | Approved | Closed |
| CR-04 | 15 Oct 2026 | BA | Add a verification section to the SRS | Apply the guidance of ISO/IEC/IEEE 29148:2018 | SRS; adds links to test cases | Approved | Closed |
| CR-05 | 15 Oct 2026 | BA | Restructure the document folders | Follow common practice and make files easier to find | Changes file paths across the set | Approved | Closed |
| CR-06 | 25 Oct 2026 | BA | Inform the user and ask for consent before AI features | Close the NFR-03 and BR-06 gap, which was only a proposal | NFR-03, BR-06, DFD-PRIVACY, the settings page and all four AI features | Approved | Closed |
| CR-07 | 25 Oct 2026 | BA | Add Thai fonts and translate the screens into Thai | Match UI-WIREFRAMES, which specifies Thai content | NFR-04, NFR-08, UI-WIREFRAMES | Approved | Closed |
| CR-08 | 25 Oct 2026 | Dev | Reshape API errors and map them to user-friendly messages | Meet NFR-05 without exposing internals | NFR-05, API-CONTRACT, lib/error.ts and the frontend error mapper | Approved | Closed |
| CR-09 | 8 Nov 2026 | PO | Add a language switch in the UI (Thai/English) and prepare English documents | English readers should be able to use the system fully, and the document set should be open to an international reader | Every frontend screen, NFR-04 (accessibility), UI-WIREFRAMES, GLOSSARY and docs/README; English documents are translated in rounds | Approved | Closed (all 25 English documents completed on 30 Nov 2026) |
| CR-10 | 11 Nov 2026 | Dev | Degrade image generation to an on-device mood card when the quota is exhausted | The endpoint answered a bare 503 and the screen had nowhere to go | Affects FR-12, NFR-05, TEST-PLAN (TC-24), ADR-11 and API-CONTRACT | Approved | Closed |
| CR-11 | 27 Nov 2026 | Dev | Buffer the chat answer instead of streaming it | A dead provider reached the browser as a 200 with no body, and retries turned one request into 297 s | Affects FR-10, NFR-05, API-CONTRACT 5.10, TEST-PLAN TC-10 | Approved | Closed |
| CR-12 | 3 Dec 2026 | BA | Enforce consent on the server with an append-only record, and stop the client sending `allowAi` | A client flag is not evidence of consent, and a single column overwrites the history | Affects NFR-03, BR-06, FR-05, API-CONTRACT 5.20-5.22, DATA-MODEL (the `ai_consent_events` table), DFD-PRIVACY, settings, ADR-13 | Approved | Closed |
| CR-13 | 3 Dec 2026 | Dev | Change the default chat model to `gemini-3-flash-preview` | `gemini-3.5-flash` did not answer on either API surface (60 s timeout) | Affects ADR-08, R-05, NFR-01 | Approved | Closed |
| CR-14 | 4 Dec 2026 | PO | Let the demo send only sample entries to the AI provider and turn prompt images off | The free tier lets the provider use and review content, and visitors share one demo account | Affects FR-09 to FR-12, NFR-03, DATA-MODEL (`is_sample`), API-CONTRACT, ADR-14, D-14 | Approved | Closed |
| CR-15 | 5 Dec 2026 | BA | Add FR-18 and FR-19 to the SRS and the traceability matrix | Two delivered features had no requirement behind them | Affects SRS, TRACEABILITY-MATRIX, D-09, D-12, D-15, D-16 | Approved | Closed |
| CR-16 | 6 Dec 2026 | Dev | Add a migration runner that records checksums and verifies the schema before a deploy | Migrations were applied by hand, the old script pointed at schema.sql, and nothing recorded what had run | Affects R-15, README, DEPLOYMENT, `server/scripts/migrate.ts` | Approved | Closed |

## 5. Impact analysis template

Use this template for a new request, before deciding.

| Item | Detail |
| --- | --- |
| Request | A summary of what is being asked |
| Requirements affected | The FR/NFR IDs involved |
| Documents affected | The documents in the set that must change |
| Risk | What risk increases or decreases |
| Effort | The extra work, roughly |
| Proposal | Approve, reject or defer, with the reason |

## 6. References

| Document | Relationship |
| --- | --- |
| SRS | The requirements a change request affects |
| ROADMAP | Where items deferred to a later release are kept |
| TRACEABILITY-MATRIX | Where the impact on requirement links is checked |
