# Software Requirements Specification (SRS): RAG-Diary

> Version 1.1 of the software requirements specification.
> Turns the business requirements in the Product Brief into specifications that can be tested.

> Thai version: [SRS.md](../../02-requirements/SRS.md)

## Document control

| Item | Detail |
| --- | --- |
| Document | Software Requirements Specification (SRS) for RAG-Diary |
| Version | 1.1 |
| Prepared | 26 November 2026 |
| Author | Business Analyst / System Analyst (project owner) |
| Status | Current |
| Last updated | 7 December 2026 |
| Related documents | PRODUCT-BRIEF, USE-CASES, TRACEABILITY-MATRIX, API-CONTRACT, NFR-SPEC |

## 1. Introduction

### 1.1 Purpose

This document specifies the functional and non-functional requirements of RAG-Diary version 1.0. It is the shared agreement between the development team and the test team on what the system must do and when it is considered correct. Every acceptance criterion is written as Given / When / Then so it can be executed.

### 1.2 Scope

The system is a web application for private journaling, retrieval by meaning, conversation with one's own entries, and mood summaries expressed as text and images. Scope and exclusions follow section 5 of the Product Brief.

### 1.3 Definitions and abbreviations

| Term | Meaning |
| --- | --- |
| RAG | Retrieval-augmented generation: retrieving relevant material to ground an AI answer |
| Embedding | A numeric vector representing the meaning of text, used to measure semantic closeness |
| Semantic search | Search by meaning rather than by exact wording |
| RLS | Row-level security: per-user access control at the row level |
| MoSCoW | Priority scheme: Must, Should, Could, Won't |
| AC | Acceptance criteria for a requirement |

### 1.4 References

| Document | Relationship |
| --- | --- |
| PRODUCT-BRIEF | Source of the business requirements |
| USE-CASES | Detail of the use cases referenced here |
| TRACEABILITY-MATRIX | Requirement-to-design-to-test traceability |
| API-CONTRACT | Interface specification |

### 1.5 Document overview

Section 2 describes the product. Section 3 covers functional requirements, section 4 non-functional requirements, section 5 external interfaces, section 6 summarises traceability, section 7 explains the MoSCoW scale, and section 8 records how each requirement is verified.

## 2. Overall description

### 2.1 Product perspective

RAG-Diary is a new, self-built system that works with two external services: Supabase for database and authentication, and an AI provider for embeddings, summaries and images. Users reach it through a browser, and each account's data is fully isolated.

### 2.2 Capability overview

The system covers account management, writing and managing entries with a tag and a mood, automatic semantic indexing, semantic search, question-and-answer conversation, mood summaries as text and images, painting an illustration from the mood on the server, and self-service export and deletion of all data.

### 2.3 User classes

| User | Rights |
| --- | --- |
| Guest | Can reach the login and sign-up pages; cannot reach any entry data |
| Registered user | Can manage all of their own entries and can reach only their own data |
| Administrator (planned v2.0, not implemented) | Sees metadata only (entry counts, account status). Touching any content needs the owner's consent for that action, and every access is written to an audit log |

### 2.4 Operating environment

Current browsers on desktop and mobile that support today's standards. The system runs across a server side and a client side.

### 2.5 Design constraints

- C-01 AI calls cost money per request, so call volume must be limited and usage monitored. The limiter is implemented in the v1.1 code (the rate_limits table) and has been active since 12 Nov 2026 (see ROADMAP and RISK-REGISTER R-02).
- C-02 Some latency depends on external services whose timing cannot be fully controlled.
- C-03 Diary content is sensitive personal data and must comply with the PDPA.

### 2.6 Assumptions and dependencies

- A-01 When a user calls a feature that sends data out (embedding, mood summary, chat, and an image from a prompt), the user consents to the text being processed by an external AI provider after being informed. Painting from the mood (FR-19) sends nothing out and needs no consent. On the provider's free tier the submitted text may be used to improve its products and read by human reviewers under the Gemini API terms (effective 23 March 2026), so the consent notice must say so.
- A-02 External services (Supabase and the AI provider) are available as agreed.

## 3. Functional requirements

Priority summary (MoSCoW): Must is required for launch, Should is expected, Could is included when time allows.

| ID | Requirement | UC | MoSCoW |
| --- | --- | --- | --- |
| FR-01 | Register an account | UC-01 | Must |
| FR-02 | Log in | UC-01 | Must |
| FR-03 | Log out | UC-01 | Must |
| FR-04 | Write a new entry with a tag | UC-02 | Must |
| FR-05 | Build the semantic index automatically | UC-02 | Must |
| FR-06 | View one's own entries | UC-03 | Must |
| FR-07 | Edit an entry | UC-03 | Should |
| FR-08 | Delete a single entry | UC-03 | Must |
| FR-09 | Semantic search | UC-04 | Must |
| FR-10 | Chat with one's own entries | UC-04 | Should |
| FR-11 | Mood summary as text and an image prompt | UC-05 | Should |
| FR-12 | Generate an illustration from the prompt | UC-05 | Could |
| FR-13 | Export all data | UC-06 | Must |
| FR-14 | Delete all data | UC-06 | Must |
| FR-15 | Isolate data per user | Shared by all UCs | Must |
| FR-16 | Password recovery by email | UC-01 | Must |
| FR-17 | An administrator reaches content only with the owner's consent | UC-07 | Could (v2.0) |
| FR-18 | Record a mood with the entry | UC-02 | Must |
| FR-19 | Paint the illustration from the mood on the server | UC-03 | Must |

### FR-01 Register an account

- **MoSCoW:** Must
- **Actor:** Guest
- **Description:** A visitor creates an account with an email and a password.
- **Precondition:** Not signed in.
- **Postcondition:** A new account exists, and the user is either signed in immediately or asked to confirm the email, depending on the provider setting.
- **Acceptance:** Given a visitor enters a password shorter than 6 characters, when they submit, then the system shows an error and creates no account.
- **Acceptance:** Given a visitor enters a valid email and password, when they submit, then the system creates the account and either signs them in or asks them to confirm the email.

### FR-02 Log in

- **MoSCoW:** Must
- **Actor:** Guest
- **Description:** A user signs in with an email and password to reach their own data.
- **Precondition:** An account already exists.
- **Postcondition:** The user is signed in and taken to the page they originally intended, if there was one.
- **Acceptance:** Given a signed-out user opens a protected URL directly, when the system checks access, then it redirects to the login page and remembers the intended destination.
- **Acceptance:** Given a user enters a wrong password, when they submit, then the system shows an error and discloses nothing.

### FR-03 Log out

- **MoSCoW:** Must
- **Actor:** Registered user
- **Description:** A user signs out and clears cached data on the device.
- **Precondition:** Signed in.
- **Postcondition:** Cached data for the previous account is cleared and the user returns to the guest state.
- **Acceptance:** Given a signed-in user, when they log out, then the system clears all cached data and no longer shows the previous account's entries.

### FR-04 Write a new entry with a tag

- **MoSCoW:** Must
- **Actor:** Registered user
- **Description:** A user writes an entry, chooses a tag, and the entry is stored in their account.
- **Precondition:** Signed in.
- **Postcondition:** One new entry exists in the account and the composer is cleared.
- **Acceptance:** Given a signed-in user, when they write text and save, then the system stores the entry and confirms success.
- **Acceptance:** Given saving fails, when the user saves, then the system reports the error instead of staying silent.

### FR-05 Build the semantic index automatically

- **MoSCoW:** Must
- **Actor:** System
- **Description:** When a new entry arrives and the user has consented to sending text to the AI provider, the system builds its semantic vector and stores it for search. Without consent the entry is stored without sending anything, and the indexing state is returned to the client.
- **Precondition:** An entry exists without a vector, and the user has consented to sending text out.
- **Postcondition:** That entry can be found by meaning, or the user knows it cannot be yet and can build the index later.
- **Acceptance:** Given the user has consented and a new entry is saved, when indexing succeeds, then the entry appears in semantic search results.
- **Acceptance:** Given the user has not consented, when a new entry is saved, then the text is stored without being sent and the response reports that no index exists yet.
- **Acceptance:** Given the embedding provider fails, when the entry is saved, then the entry is still stored, the response reports the missing index, and it can be built later without rewriting the entry.

### FR-06 View one's own entries

- **MoSCoW:** Must
- **Actor:** Registered user
- **Description:** A user views all of their own entries in time order.
- **Precondition:** Signed in.
- **Postcondition:** Only that user's entries are shown.
- **Acceptance:** Given a user has entries, when they open the list, then they see only their own, newest first.
- **Acceptance:** Given there are no entries, when they open the list, then the system shows a clear empty state rather than a blank screen.

### FR-07 Edit an entry

- **MoSCoW:** Should
- **Actor:** Registered user
- **Description:** A user edits the text or tag of an existing entry.
- **Precondition:** The entry belongs to the user.
- **Postcondition:** The entry is updated and the semantic index matches the new text.
- **Acceptance:** Given a user owns the entry, when they edit and save, then the system stores the change and shows the new text.
- **Acceptance:** Given a user tries to edit someone else's entry, when the request is sent, then the system refuses and changes nothing.

### FR-08 Delete a single entry

- **MoSCoW:** Must
- **Actor:** Registered user
- **Description:** A user deletes one entry, with confirmation first.
- **Precondition:** The entry belongs to the user.
- **Postcondition:** The entry is deleted and disappears from the list.
- **Acceptance:** Given a user starts a delete and then cancels, when the dialog closes, then the entry is not deleted.
- **Acceptance:** Given a user confirms deletion, when it completes, then the entry is deleted and leaves the list immediately.

### FR-09 Semantic search

- **MoSCoW:** Must
- **Actor:** Registered user
- **Description:** A user searches by the meaning of a query rather than by exact words.
- **Precondition:** Signed in, with at least one entry.
- **Postcondition:** Related entries are shown with a similarity score.
- **Acceptance:** Given a query whose words do not appear in the entries but whose meaning is close, when the user searches, then related results are returned.
- **Acceptance:** Given no entry is close enough, when the user searches, then the system says so instead of showing a confusing blank screen.

### FR-10 Chat with one's own entries

- **MoSCoW:** Should
- **Actor:** Registered user
- **Description:** A user asks questions about their own entries; the system retrieves relevant entries as context and answers in one piece.
- **Precondition:** Signed in.
- **Postcondition:** The user receives an answer grounded in their own entries.
- **Acceptance:** Given a user asks a question, when the system answers, then the answer arrives as one message grounded in that user's entries.
- **Acceptance:** Given the AI service fails, when the user asks, then the system shows an understandable error and does not hang.

### FR-11 Mood summary as text and an image prompt

- **MoSCoW:** Should
- **Actor:** Registered user
- **Description:** A user picks a date range or tag; the system summarises the overall mood in Thai text and produces an English prompt for image generation.
- **Precondition:** At least one entry falls in the chosen range.
- **Postcondition:** A summary and an image prompt are shown.
- **Acceptance:** Given no entry falls in the range, when the user summarises, then the system says there is nothing to summarise.
- **Acceptance:** Given entries fall in the range, when the user summarises, then the system shows a summary and a clearly separated image prompt.

### FR-12 Generate an illustration from the prompt

- **MoSCoW:** Could
- **Actor:** Registered user
- **Description:** A user turns the prompt into an illustration.
- **Precondition:** An image prompt exists.
- **Postcondition:** The generated image is shown.
- **Acceptance:** Given there is no prompt, when the user asks for an image, then the system asks them to summarise first.
- **Acceptance:** Given a prompt exists, when the user asks for an image, then the system shows the image, or an understandable error when the provider does not respond.
- **Acceptance:** Given the image provider has no quota left, when the user generates an image, then the page states the reason and offers a mood card drawn in the browser from the summary instead, a different path from FR-19, which paints from the mood on the server.

### FR-13 Export all data

- **MoSCoW:** Must
- **Actor:** Registered user
- **Description:** A user downloads all of their entries as a file.
- **Precondition:** Signed in.
- **Postcondition:** A file containing only that user's data is downloaded.
- **Acceptance:** Given a user exports, when it succeeds, then the file contains only their own entries, with the tag, mood, intensity and blend of each one.

### FR-14 Delete all data

- **MoSCoW:** Must
- **Actor:** Registered user
- **Description:** A user permanently deletes all of their entries after an explicit confirmation.
- **Precondition:** Signed in.
- **Postcondition:** All of the user's entries are deleted and the screen updates immediately.
- **Acceptance:** Given a user starts a full delete, when the confirmation states that it is permanent and the user confirms, then every entry is deleted and the screen shows an empty state.
- **Acceptance:** Given deletion succeeded, when the user returns to the list, then no old data remains in the cache.

### FR-15 Isolate data per user

- **MoSCoW:** Must
- **Actor:** System
- **Description:** Every data access is limited to the signed-in user's own data.
- **Precondition:** A data request arrives.
- **Postcondition:** The user sees and changes only their own data.
- **Acceptance:** Given user A is signed in, when they try to read or change user B's data, then the system refuses and returns nothing.
- **Acceptance:** Given a request arrives without authentication, when the system processes it, then the request is rejected.

### FR-16 Password recovery by email
- **MoSCoW:** Must
- **Actor:** Guest
- **Description:** A user who forgot the password requests a link by email and sets a new password from it. The system signs them in as soon as the new password is set.
- **Precondition:** The user has an account and cannot remember the password.
- **Postcondition:** The new password is in force and the user holds a new session without signing in again.
- **Acceptance:** Given a user enters an email, when the request is sent, then the answer is the same in every case and never reveals whether the address has an account.
- **Acceptance:** Given an unexpired link, when the user sets a new password, then they can sign in with it immediately.
- **Acceptance:** Given an expired or already used link, when the user opens it, then the system says the link cannot be used and offers a new one.

### FR-17 An administrator reaches content only with the owner's consent (planned v2.0)
- **MoSCoW:** Could, not part of v1.0 and not counted among the 18 delivered FRs
- **Actor:** Administrator, Registered user
- **Description:** The administrator sees metadata only (entry counts, account status). Opening any entry's content requires the owner's consent for that single action, which the owner can withdraw at once.
- **Precondition:** The administrator is signed in with the administrator role and the owner has not consented for that entry.
- **Postcondition:** The system records who asked, who approved and when, and the access sits in an audit log.
- **Acceptance:** Given an administrator tries to open an entry's content, when there is no consent, then the system refuses and returns no content.
- **Acceptance:** Given the owner consents for one entry, when the administrator opens it, then the access is allowed as approved and written to the audit log.
- **Acceptance:** Given the owner withdraws consent, when the administrator calls again, then the system refuses immediately.

### FR-18 Record a mood with the entry
- **MoSCoW:** Must
- **Actor:** Registered user
- **Description:** The user picks a mood from eight groups (joy, trust, anticipation, surprise, fear, sadness, disgust, anger), sets an intensity from 1 to 3, and may blend up to three moods.
- **Precondition:** Signed in.
- **Postcondition:** The entry carries the mood, its intensity and the blend (if any), or null when neither was given; a blend without a primary mood is stored as the blend, and the painting is drawn from it.
- **Acceptance:** Given a user picks one mood When the entry is saved Then the system stores mood and mood_intensity (defaulting to 2 when the intensity is omitted)
- **Acceptance:** Given a user picks two or more moods When the entry is saved Then the system stores up to three items in mood_mix, each with its weight
- **Acceptance:** Given a request carries only mood_mix When the entry is saved Then the blend is stored and can be painted from, without a 400
- **Acceptance:** Given a user edits only the mood When the entry is saved Then the text and the vector are unchanged
- **Acceptance:** Given a user clears the mood When the entry is saved Then mood, mood_intensity and mood_mix become null and the entry survives
- **Acceptance:** Given an entry has a mood When the list is opened Then its mood and intensity badges are shown

### FR-19 Paint the illustration from the mood on the server
- **MoSCoW:** Must
- **Actor:** Registered user
- **Description:** The system paints a 960x540 JPEG from the stored mood values, without sending any text or prompt to an external AI provider, and stores no image file on the server.
- **Precondition:** The entry has a mood or a blend, at least one of the two.
- **Postcondition:** The user gets a painting that matches the mood, and no text or prompt leaves the system.
- **Acceptance:** Given an entry with a mood When the list is opened Then the painting is drawn on the server with no call to an AI provider and no text or prompt leaving the system (reading the entry from the database still happens)
- **Acceptance:** Given an entry with neither a mood nor a blend When an image is requested Then the system answers 400 (mood_missing) and paints nothing
- **Acceptance:** Given a user has not consented to AI use When they view the mood painting Then it still appears, because this path sends nothing out
- **Acceptance:** Given a repeat call with the same etag When the painting has not changed Then the system answers 304 without painting again
- **Acceptance:** Given the user asks for a new painting When reroll is sent Then a new painting of the same mood comes back, still with no AI call
- **Acceptance:** Given the server-side renderer is unavailable When an image is requested Then the system answers 503 (image_unavailable) and invites a retry

## 4. Non-functional requirements

| ID | Area | Requirement and acceptance |
| --- | --- | --- |
| NFR-01 | Performance | Semantic search returns within 3.5 seconds at the 95th percentile, with up to 5,000 entries per user |
| NFR-02 | Security | Every data access is authenticated and isolated at the database by RLS, with zero cross-user cases |
| NFR-03 | Privacy (PDPA) | Before text is sent to an external provider the user is informed and consents; the system records that consent on the server with a timestamp and the policy version, and refuses requests without it; the notice states how the provider uses the text on the current plan; the user can export and delete their own data |
| NFR-04 | Usability and accessibility | The product is operable by keyboard, status messages expose an alert role for screen readers, and the main colour pairs apply the WCAG 2.1 AA contrast guidance |
| NFR-05 | Reliability and error handling | When an external service fails the system shows an understandable error, never a blank or frozen screen, and the user can retry |
| NFR-06 | Scalability | Vector search uses an HNSW index so response time does not rise sharply as data grows |
| NFR-07 | Maintainability | The code is TypeScript, type-checks cleanly, and data access logic comes from a single source rather than being duplicated |
| NFR-08 | Compatibility and responsive layout | Current browsers are supported and the layout adapts from phone to large screen, in both Thai and English |

## 5. External interfaces

### 5.1 User interface

The main screens are the home page (write and shortcuts), the memory studio (summary and image), search and chat, history, the user account page, and settings.

### 5.2 API

The server exposes the core services: semantic search, question-and-answer chat, summaries and image generation. Paths, requests and responses are specified in API-CONTRACT.

### 5.3 Data interface

An entry holds an ID, the owner, the text, a tag, the creation time, the semantic vector, the mood, its intensity and the mood blend (if any). The structure is specified in DATA-MODEL.

### 5.4 External service interfaces

Authentication and database come from Supabase; embeddings, summaries and images come from the AI provider. AI calls go through the server, and the secret key is never exposed to the client.

## 6. Traceability (summary)

| Requirements | Use case | Related components |
| --- | --- | --- |
| FR-01 to FR-03 | UC-01 | Authentication system |
| FR-04 to FR-05 | UC-02 | Composer and embedding service |
| FR-06 to FR-08 | UC-03 | List and history screens |
| FR-09 to FR-10 | UC-04 | Search and chat screens |
| FR-11 to FR-12 | UC-05 | Studio and image service |
| FR-13 to FR-14 | UC-06 | Settings screen |
| FR-15 | Shared by all UCs | RLS policies |
| FR-16 | UC-01 | Forgot-password and set-password screens |
| FR-17 | UC-07 | Planned v2.0 |
| FR-18 | UC-02 | The entry screen and its mood picker |
| FR-19 | UC-03 | The list that shows the painting |

The detailed matrix (requirement to screen to API to test case) is in TRACEABILITY-MATRIX.

## 7. Appendix: MoSCoW meaning

| Level | Meaning |
| --- | --- |
| Must | Required for launch; without it version 1.0 is not done |
| Should | Important and expected, but movable under severe constraints |
| Could | Added value when time allows |
| Won't | Agreed not to be built in this version |

## 8. Verification

This section states how each requirement is verified, applying the guidance of ISO/IEC/IEEE 29148:2018 and its four standard methods: test, inspection, demonstration and analysis.

### 8.1 Verifying the functional requirements

| ID | Requirement | Method | Level | Pass criteria |
| --- | --- | --- | --- | --- |
| FR-01 | Register an account | Test | Integration | The account is created, an httpOnly session cookie is set, and a duplicate email is refused |
| FR-02 | Log in | Test | Integration | Correct credentials set the session cookie; wrong credentials return 401 |
| FR-03 | Log out | Test | Unit and integration | The server clears the httpOnly cookies and the client clears its cache immediately; requests with no cookie or a bad cookie return 401 (server-side token revocation is out of scope for v1.0) |
| FR-04 | Write a new entry with a tag | Test | Integration and UI | The entry is stored with its tag and appears in the list |
| FR-05 | Build the semantic index automatically | Test | Integration | An embedding is created when the user has consented; without consent no provider call is made and the indexing state is returned; a failure keeps the entry and the index can be rebuilt |
| FR-06 | View one's own entries | Test | Integration | The list shows only the signed-in user's entries |
| FR-07 | Edit an entry | Test | Integration | The change is stored and reads back |
| FR-08 | Delete a single entry | Test | Integration | The selected entry is deleted and leaves the list |
| FR-09 | Semantic search | Test | Integration | A query whose words are absent from the text still returns related results |
| FR-10 | Chat with one's own entries | Test | Integration | Answers are grounded only in the signed-in user's entries |
| FR-11 | Mood summary as text and an image prompt | Test | Integration | A non-empty summary and prompt are returned |
| FR-12 | Generate an illustration from the prompt | Test | Integration | An image is returned when the provider responds |
| FR-13 | Export all data | Test | Integration | The exported file contains all of the user's entries, with their mood, intensity and blend |
| FR-14 | Delete all data | Test | Integration | The user's data is gone and cannot be read back |
| FR-15 | Isolate data per user | Test | Security test | No case exists where one user can read another's data |
| FR-16 | Password recovery by email | Test | Integration and UI | The answer never reveals whether an account exists; a new password set from a valid link signs the user in; an expired link is refused |
| FR-17 | An administrator reaches content with the owner's consent (v2.0) | Inspection and security test | Security test | 0 cases of access without consent, with an audit log entry each time (not yet tested, the role does not exist) |
| FR-18 | Record a mood with the entry | Test | Integration and UI | Mood, intensity and blend persist and read back; editing the mood leaves the text alone; clearing the mood keeps the entry |
| FR-19 | Paint from the mood | Test | Integration and UI | A 960x540 JPEG comes back; no AI call is made; 400 with neither a mood nor a blend; 304 on a matching etag; 503 when the renderer is unavailable |

### 8.2 Verifying the non-functional requirements

| ID | Requirement | Method | Pass criteria |
| --- | --- | --- | --- |
| NFR-01 | Performance | Analysis and load test | Semantic search stays within 3.5 seconds at p95 |
| NFR-02 | Security | Security test | Zero cross-user access, and every data endpoint requires authentication (the public endpoints, register, login, forgot, reset, refresh and logout, are excluded) |
| NFR-03 | Privacy (PDPA) | Inspection and demonstration | Consent is requested and recorded, and export and deletion work |
| NFR-04 | Usability and accessibility | Inspection and keyboard test | Every flow works by keyboard, and status messages are readable by a screen reader |
| NFR-05 | Error handling | Failure injection test | When an external service fails the system shows an understandable message and allows a retry |
| NFR-06 | Scalability | Analysis and load test | Response time does not rise sharply as the number of entries grows |
| NFR-07 | Maintainability | Inspection | Type checking passes and no duplicated data access logic remains |
| NFR-08 | Compatibility and responsive layout | Cross-browser test | Correct rendering in current browsers, from phone to large screen |

### 8.3 Acceptance summary

- Every Must requirement passes verification before version 1.0 is considered ready.
- At least 80 percent of Should requirements pass.
- Every verification run is recorded in TEST-PLAN and summarised in UAT.
