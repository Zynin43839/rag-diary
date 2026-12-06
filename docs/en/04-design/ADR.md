# Architecture Decision Records (ADR): RAG-Diary

> The significant architecture decisions, with their context, the alternatives considered
> and the consequences, so that whoever comes later understands why the system is the way it is.

> Thai version: [ADR.md](../../04-design/ADR.md)

## 1. Document control

| Item | Detail |
| --- | --- |
| Document | Architecture Decision Records |
| Version | 1.1 |
| Prepared | 15 October 2026 |
| Author | Business Analyst / System Analyst (project owner) |
| Status | Reviewed, round 1 (25 October 2026) |
| Last updated | 7 December 2026 (statuses and model names checked against the code; references heading renumbered) |
| Related documents | C4-ARCHITECTURE, DATA-MODEL, DFD-PRIVACY |

## 2. Purpose

This document answers one question for each decision: what was decided, why, and what was traded away? It follows Michael Nygard's format: status, context, decision, alternatives considered, and consequences.

## 3. Decision index

| ID | Topic | Status |
| --- | --- | --- |
| ADR-01 | Split the frontend and the backend into separate parts | Accepted |
| ADR-02 | Use PostgreSQL with pgvector instead of a dedicated vector database | Accepted |
| ADR-03 | Enforce data isolation with row-level security | Accepted |
| ADR-04 | Use OpenAI as the AI provider | Superseded by ADR-08 |
| ADR-05 | Use retrieval-augmented generation for question answering | Accepted |
| ADR-06 | Keep the session token on the client | Superseded by ADR-10 |
| ADR-07 | Use a modular monolith structure | Accepted |
| ADR-08 | Move the AI provider to Google Gemini (free tier) | Accepted |
| ADR-09 | Set the search performance target to p95 of 3.5 seconds | Accepted |
| ADR-10 | Keep the session in httpOnly cookies behind a same-origin proxy | Accepted |
| ADR-11 | Degrade the image feature to an on-device card when quota runs out | Accepted |
| ADR-12 | Paint the entry illustration on the server instead of calling the image provider | Accepted |
| ADR-13 | Enforce AI consent on the server with an append-only event log | Accepted |
| ADR-14 | Let only sample entries reach the AI routes in the public demo | Accepted |

## 4. ADR-01 Split the frontend and the backend into separate parts

Status: Accepted

Context: The system needs a responsive screen and business logic that talks to the database and the AI provider. Putting everything in one place tends to become hard to maintain as it grows.

Decision: Split into two clear parts. The frontend uses Next.js and the backend uses Elysia, and they talk over an API.

Alternatives: (a) a single full-stack app with the server inside Next.js; (b) two separate parts, as chosen.

Consequences: Each part can be tested and deployed on its own. The cost is that the API contract must be kept in step and CORS has to be configured.

## 5. ADR-02 Use PostgreSQL with pgvector

Status: Accepted

Context: Entries and a vector index have to be stored to support retrieval by meaning.

Decision: Use PostgreSQL with the pgvector extension and an HNSW index in the same database, rather than a dedicated vector database.

Alternatives: (a) a dedicated vector database such as Pinecone or Qdrant; (b) pgvector inside PostgreSQL, as chosen.

Consequences: One source of data, less complexity, and RLS applies to vectors too. At very large scale, a dedicated vector database may perform better.

## 6. ADR-03 Enforce data isolation with row-level security

Status: Accepted

Context: Diary content is private. It must be impossible to read across users, even if the application layer has a bug.

Decision: Enable RLS and define per-action policies in the database, keyed on auth.uid() matching user_id.

Alternatives: (a) authorise only at the API layer; (b) authorise at both the API and the database, as chosen.

Consequences: Two layers of protection. The cost is that anything running with server privileges must be handled carefully so it does not bypass RLS by accident.

## 7. ADR-04 Use OpenAI as the AI provider

Status: Superseded (replaced by ADR-08)

Context: A provider was needed for embeddings, answers and images.

Decision: Use OpenAI for all three: 1,536-dimension embeddings, a chat model and an image model.

Alternatives: (a) mix several providers; (b) a single provider, as chosen.

Consequences: One key and one bill to manage. The cost is dependence on a single provider and on that provider's availability.

## 8. ADR-05 Use retrieval-augmented generation for question answering

Status: Accepted

Context: Users want to ask questions about their own entries, not about general knowledge.

Decision: Retrieve first, then answer. Find the user's related entries and feed them to the model as context.

Alternatives: (a) let the model answer from memory without retrieval; (b) use RAG, as chosen.

Consequences: Answers are grounded in the user's real data, which reduces invented content. The quality depends on the index and on retrieval.

## 9. ADR-06 Keep the session token on the client

Status: Superseded by ADR-10

Context: The authentication service issues stateless tokens, so a storage location had to be chosen.

Decision: Keep the token on the client in localStorage and attach it to every request in the Authorization header.

Alternatives: (a) store it in an httpOnly cookie that scripts cannot read; (b) localStorage, as chosen.

Consequences: Simple for the frontend and fast to develop against. The risk is theft through a script, which is why moving to an httpOnly cookie was flagged for the next round.

## 10. ADR-07 Use a modular monolith structure

Status: Accepted

Context: The system has three main domains: authentication, entry management and AI processing.

Decision: One deployable service, split into modules by domain: auth, notes and ai.

Alternatives: (a) several microservices; (b) a single set of modules, as chosen.

Consequences: Easy to deploy and a good fit for a small team. Per-module scaling is limited if the system grows much larger.

**Update 5 Dec 2026:** the service now has seven modules: auth, notes, ai, image, data, consent and demo. Adding them did not change the shape of the architecture; it is still one service deployed as a whole.

## 11. ADR-08 Move the AI provider to Google Gemini (free tier)

Status: Accepted

Context: The previous provider was OpenAI, but the account credit ran out, so embeddings, answers and images all stopped. The system needed a provider that worked without adding cost first.

Decision: Use Google Gemini through a single key from Google AI Studio, split as follows:

- Embeddings: `gemini-embedding-001` with `outputDimensionality=1536` to match the existing `vector(1536)` column, so the schema did not change.
- Chat and mood summaries: `gemini-3.5-flash` through the OpenAI-compatible endpoint.
- Images: `gemini-3.1-flash-image`, subject to the plan quota; the free tier may answer 429, and the system then reports that the feature is unavailable.

Alternatives: (a) top up OpenAI credit; (b) run embeddings locally through Ollama with opencode-go for chat; (c) Gemini, as chosen.

Consequences: One key, a free tier, and embeddings that match the existing schema. The costs are a limited image quota, model names that change often (gemini-2.5-flash was withdrawn for new users), and dependence on one provider, which is why model names are read from the environment so they can be swapped without code changes.

**Update 5 Dec 2026:** the default chat model is `gemini-3-flash-preview`, not `gemini-3.5-flash`. The latter did not answer on either the native API or the OpenAI-compatible API (measured 3 Dec 2026, both timed out at 60 s), while the newer model answered in 1.3 to 1.6 s with the same key. All three names are read from the environment: `AI_CHAT_MODEL`, `AI_EMBED_MODEL` and `AI_IMAGE_MODEL`.

## 12. ADR-09 Set the search performance target to p95 of 3.5 seconds

Status: Accepted

Context: NFR-01 originally required p95 of 2 seconds. That number came from practice, not from measurement. Measured on production with 30 entries and 20 queries, the result was p50 2.39 seconds and p95 3.16 seconds, with most of the time spent in the external embedding call that sits on every query.

Decision: Change NFR-01 to p95 of 3.5 seconds, counting the embedding call, and keep a warning threshold at 5 seconds.

Alternatives: (a) keep 2 seconds and change the embedding provider; (b) cache query embeddings; (c) align the target with real use, as chosen.

Consequences: The target matches reality and current cost, and users still get an acceptable response for diary search. The downside is that it removes the pressure to change the architecture now, so p95 has to be watched and the target revisited if it exceeds 3.5 seconds.

**Update 12 Nov 2026:** a load test over 5,000 entries and 100 requests measured p95 1.31 s; the 3.5 s target still holds.

## 13. ADR-10 Keep the session in httpOnly cookies behind a same-origin proxy

Status: Accepted

Context: ADR-06 kept the token in localStorage, where any script can read it. An XSS flaw would let an attacker take the token and act as the user. The token had to move somewhere JavaScript cannot read.

Decision: Keep both tokens in httpOnly cookies with SameSite=Lax and Path=/, and Secure in production. The browser talks only to the Next.js origin, and Next.js rewrites /api/\* to the Elysia server, which makes the cookie first-party and avoids SameSite=None, which modern browsers block. The server still accepts an Authorization header as a fallback for scripts, and checks the Origin of non-GET requests as an extra CSRF guard.

Alternatives: (a) keep localStorage; (b) use SameSite=None cookies across domains directly; (c) use a same-origin proxy, as chosen.

Consequences: JavaScript cannot read the token, the impact of XSS is reduced, and no third-party cookie is needed. The cost is an extra proxy layer, slightly harder debugging, and the rule that every request goes through Next.js, so the frontend must not point NEXT_PUBLIC_API_URL at another domain.

## 14. ADR-11 Degrade the image feature to an on-device card when quota runs out

**Status:** Accepted

**Context:** The Gemini image model is bounded by the plan's quota. Once the quota is gone, /ai/imagine answers 503 and the studio screen has nowhere left to go, so the user cannot tell what happened or what to do.

**Options considered:**

1. Hide the image feature entirely
2. Switch to a different image provider straight away
3. Keep the feature, but degrade to a card drawn on the device when the provider is unavailable

**Decision:** Option 3. The endpoint returns the image_unavailable code with a reason, and the page offers a mood card built from the user's own text as an SVG in the browser. No AI call, and nothing leaves the device.

**Consequences:** The feature keeps working when the quota is gone and the user still gets an illustration to keep, but it is graphics rather than model output, so it must be labelled clearly as not AI-generated.

**Documents affected:** SRS (FR-12), NFR-SPEC (NFR-05), TEST-PLAN (TC-24), API-CONTRACT (/ai/imagine)

## 15. ADR-12 Paint the entry illustration on the server instead of calling the image provider

**Status:** Accepted

**Context:** The free plan allows zero generated images, so /ai/imagine answers 503 on every call in the demo. Users still want an illustration for an entry, and asking the provider for one would send their text out of the system, which contradicts the rule that consent comes first. The system therefore needed a way to produce a picture without AI and without sending anything out.

**Options considered:**

1. Use one fixed sample image for every entry
2. Draw it in the browser as SVG, the way ADR-11 builds the mood card
3. Render it on the server with a graphics library, from the mood values already stored

**Decision:** Option 3. POST /notes/:id/image reads mood, mood_intensity and mood_mix and composes an abstract 960×540 JPEG, seeded from the entry id, the mood values and a reroll counter, so the same picture can always be rebuilt. The route returns an etag and answers 304 when the picture has not changed. No image file is stored on the server, the database keeps only the mood values, and the route needs no consent because nothing leaves the system.

**Why the first two were rejected:** A fixed sample says nothing about the entry's mood. An SVG in the browser controls colour and form only loosely, and the picture disappears when the user changes device.

**Consequences:** The user gets an illustration without spending quota or sending text out, at the cost of three limitations. The renderer is a native binary that some hosts cannot load, so it is imported lazily and a failure answers 503 `image_unavailable` instead of taking the whole API down. The image is a fixed 960×540 and does not adapt to the screen. An entry with no mood gets no picture at all (400 `mood_missing`), so the write screen has to offer the mood chips clearly.

**Documents affected:** SRS (FR-19), API-CONTRACT (5.17), DATA-MODEL (mood columns), UI-WIREFRAMES (6.3)

## 16. ADR-13 Enforce AI consent on the server with an append-only event log

**Status:** Accepted

**Context:** Diary text is sensitive personal data, so sending it to an AI provider needs evidence that the user agreed. The client used to attach an `allowAi` flag to each request, which meant the server trusted the client and kept no record of who saw which wording and when.

**Options considered:**

1. Store a boolean column on the user row
2. Keep the state in localStorage on the client
3. Keep an append-only event log in the database and let the server decide

**Decision:** Option 3. The `ai_consent_events` table stores `user_id`, `action` (`granted` or `withdrawn`), `policy_version` and `created_at`, with no update or delete policy. The current state is the user's newest row, and consent counts only when its `policy_version` matches the `AI_POLICY_VERSION` on screen (`2026-12-04`). All five routes that send text out, namely search, chat, summarize, imagine and ai/index, call `denyWithoutConsent` before doing any work and answer 403 `consent_required` when consent is missing. The client no longer sends any flag.

**Consequences:** The record shows when consent was given and for which wording, and a withdrawal applies to the next request without deleting history. The costs are that every new route which sends text out must call the guard itself, and that changing the wording means bumping the version, otherwise an old grant would silently cover new text.

**Documents affected:** SRS (NFR-03, FR-05), API-CONTRACT (5.20 to 5.22 and the 403 on five routes), DFD-PRIVACY (process 6.0), DATA-MODEL (`ai_consent_events`)

## 17. ADR-14 Let only sample entries reach the AI routes in the public demo

**Status:** Accepted

**Context:** The demo runs on Google's free tier, whose terms allow the content to be used for product improvement and read by Google reviewers, and ask customers not to submit personal information. Visitors can still write in the shared demo account, so what they write must not leave the database.

**Options considered:**

1. Turn every AI feature off in the demo
2. Leave the features on and rely on a warning on screen
3. Mark the seed with `is_sample` and filter every AI route to that mark

**Decision:** Option 3. A new `is_sample` column with an index on `(user_id, is_sample)` marks the seed. Both search functions take a `match_sample_only` flag and add the condition `(not match_sample_only or diary_entries.is_sample)`. The server reads `DEMO_SAMPLE_ONLY`, which defaults to true, and passes it to search, chat, summarize and ai/index. `AI_IMAGES_ENABLED` stays off because the free plan allows zero generated images.

**Consequences:** A visitor's writing never reaches the provider, and the demo still shows retrieval over real entries. The limitation is that a visitor who asks about their own writing gets an answer drawn from the sample only, which the screen has to say plainly. A deployment with billing must set `DEMO_SAMPLE_ONLY=false` and update the consent text in the same change.

**Documents affected:** SRS (FR-09 to FR-11), API-CONTRACT (5.9 to 5.12), DFD-PRIVACY (free tier), DATA-MODEL (`is_sample`)

## 18. References

| Document | Relationship |
| --- | --- |
| C4-ARCHITECTURE | The architecture these decisions produce |
| DATA-MODEL | The origin of ADR-02 and ADR-03 |
| DFD-PRIVACY | The privacy reasoning that led to ADR-06 |
