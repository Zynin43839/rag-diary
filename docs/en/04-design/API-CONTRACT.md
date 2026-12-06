# API Contract: RAG-Diary

> The contract for every API endpoint: request method, response shape, error codes
> and authentication rules, so the development and test teams share one understanding.

> Thai version: [API-CONTRACT.md](../../04-design/API-CONTRACT.md)

## 1. Document control

| Item | Detail |
| --- | --- |
| Document | API Contract |
| Version | 1.1 |
| Prepared | 15 October 2026 |
| Author | Business Analyst / System Analyst (project owner) |
| Status | Reviewed, round 1 (25 October 2026) |
| Last updated | 7 December 2026 (every endpoint checked against the code: status codes, limits, image headers) |
| Related documents | DATA-MODEL, SEQUENCE-DIAGRAMS, SRS |

## 2. Purpose and scope

This document answers one question for each endpoint: what does it accept, what does it return, and how can it fail? It is the agreement between the frontend and backend teams.

Scope: 22 endpoints covering authentication, entry management, indexing, retrieval, AI processing and server-side illustration.
Out of scope: deep data structures (in DATA-MODEL) and call sequences (in SEQUENCE-DIAGRAMS).

## 3. API conventions

| Item | Value |
| --- | --- |
| Base URL | The browser calls its own origin at /api, and Next.js proxies to the Elysia server (target set by API_PROXY_TARGET) |
| Data format | JSON, except POST /chat which returns plain text and POST /notes/:id/image which returns image/jpeg |
| Authentication | Two httpOnly cookies (rag_access, rag_refresh) set by the server. An Authorization Bearer header is still accepted for scripts |
| Error shape | {"error": "description"} |
| Auth enforcement | Every endpoint in the notes, ai, data and image groups runs through authGuard |

Environment variables: server side needs SUPABASE_URL, SUPABASE_ANON_KEY and GEMINI_API_KEY; the frontend needs API_PROXY_TARGET at build time to decide where /api/\* is proxied. The code uses the anon key so RLS always applies; the service role key is a fallback only, because it bypasses RLS.

## 4. Endpoint summary

| # | Method | Path | Auth | Description | Requirement |
| --- | --- | --- | --- | --- | --- |
| 1 | POST | /auth/register | No | Create an account | FR-01 |
| 2 | POST | /auth/login | No | Log in | FR-02 |
| 3 | POST | /auth/logout | No | Log out | FR-03 |
| 4 | GET | /auth/me | Yes | Read the current user | FR-02, FR-03 |
| 5 | GET | /notes | Yes | List the user's entries | FR-06 |
| 6 | POST | /notes | Yes | Create an entry and index it | FR-04, FR-05 |
| 7 | PATCH | /notes/:id | Yes | Edit an entry | FR-07 |
| 8 | DELETE | /notes/:id | Yes | Delete one entry | FR-08 |
| 9 | POST | /search/semantic | Yes | Semantic search | FR-09 |
| 10 | POST | /chat | Yes | Chat with the entries (plain text) | FR-10 |
| 11 | POST | /ai/summarize | Yes | Mood summary and image prompt | FR-11 |
| 12 | POST | /ai/imagine | Yes | Generate an image from the prompt | FR-12 |
| 13 | POST | /auth/refresh | No (uses the refresh cookie) | Rotate the session | FR-02, FR-03 |
| 14 | GET | /export | Yes | Export every entry as JSON | FR-13 |
| 15 | DELETE | /data | Yes | Delete every entry of the user | FR-14 |
| 16 | POST | /ai/index | Yes | Backfill embeddings for entries that have none | FR-05 |
| 17 | POST | /notes/:id/image | Yes | Paint the entry's illustration from its mood as a JPEG | FR-19 |
| 18 | POST | /auth/forgot | No | Send the password reset email (same answer every time) | FR-16 |
| 19 | POST | /auth/reset | No (link tokens) | Set a new password and sign the user in | FR-16 |
| 20 | GET | /consent | Yes | Read the AI consent state | NFR-03 |
| 21 | POST | /consent | Yes | Record AI consent with a timestamp and the policy version | NFR-03 |
| 22 | DELETE | /consent | Yes | Withdraw AI consent | NFR-03 |

## 5. Endpoint details

### 5.1 POST /auth/register

Creates an account. No authentication required.

Request

```json
{ "email": "user@example.com", "password": "secret123" }
```

Response 200

```json
{
  "user": { "id": "uuid", "email": "user@example.com" },
  "needsEmailConfirmation": false
}
```

Sets the rag_access and rag_refresh cookies as httpOnly, SameSite=Lax and Secure in production. No token is returned in the body.

Errors: 400 when the email is invalid or the password is shorter than 6 characters.

### 5.2 POST /auth/login

Signs a user in. No authentication required.

Request

```json
{ "email": "user@example.com", "password": "secret123" }
```

Response 200

```json
{
  "user": { "id": "uuid", "email": "user@example.com" }
}
```

Sets both cookies as httpOnly. No token is returned in the body.

Errors: 401 when the credentials are wrong.

### 5.3 POST /auth/logout

Signs a user out. The server clears both cookies. Tokens are stateless, so nothing is revoked at the identity provider.

Response 200

```json
{ "success": true }
```

### 5.4 GET /auth/me

Reads the current user. Authentication required.

Response 200

```json
{ "user": { "id": "uuid", "email": "user@example.com" } }
```

Errors: 401 when there is no cookie or the token is invalid.

### 5.5 GET /notes

Lists all of the user's entries, newest first. Authentication required.

Response 200

```json
[
  {
    "id": "uuid",
    "content": "Entry text",
    "tag": "General",
    "created_at": "2026-10-15T10:00:00Z",
    "mood": "sadness",
    "mood_intensity": 2,
    "mood_mix": null
  }
]
```

Returns only the columns the screen needs; the embedding and user_id are not sent (closes R-08). `limit` and
`offset` are optional query parameters (1 to 1000 and 0 or more; defaults 1000 and 0).

### 5.6 POST /notes

Creates an entry, and builds its semantic index when the user has consented. Authentication required.

Request

```json
{
  "content": "Entry text",
  "tag": "Work",
  "mood": "sadness",
  "moodIntensity": 2,
  "moodMix": [ { "mood": "sadness", "intensity": 2, "w": 0.6 } ]
}
```

The tag is optional and defaults to General. Content is limited to 20,000 characters and the tag to 50. `mood`
is one of the eight groups, `moodIntensity` is 1 to 3 (default 2 when a mood is given), and `moodMix` holds one
to three items, each with a weight from 0 to 1. The server reads the consent record itself (`GET /consent`) and ignores any flag from the client. Without consent nothing is sent out and the entry is stored without a vector. If the embedding fails, the text is still saved with an empty vector.

Response 201 returns `{ "entry": { ... }, "indexed": true }`. `entry` is the created row and `indexed` is false when consent is missing or the provider failed. The client uses it to tell the writer, and may call `POST /ai/index` to build the index later.

Errors: 401 when authentication fails.

### 5.7 PATCH /notes/:id

Edits an entry. The index is rebuilt only when the text changes and consent exists. Authentication required.

Request (every field is optional; `mood` and `moodMix` accept null to clear)

```json
{
  "content": "Edited text",
  "tag": "Work",
  "mood": "joy",
  "moodIntensity": 3,
  "moodMix": null
}
```

Response 200

```json
{ "success": true, "indexed": true }
```

`indexed` is returned only when the request changed the text, and is false when the new text has no vector yet (no consent, or the provider failed). Editing only the tag or the mood leaves the stored vector alone.

Errors: 401 when authentication fails.

### 5.8 DELETE /notes/:id

Deletes one entry by ID. Authentication required.

Response 200

```json
{ "success": true }
```

Errors: 401 when authentication fails, and 404 when the entry does not exist or does not belong to the user.

### 5.9 POST /search/semantic

Semantic search. Authentication required.

Request

```json
{ "query": "how I felt this week", "threshold": 0.6, "limit": 10 }
```

Threshold and limit are optional; defaults are 0.6 and 10. The query is 1 to 500 characters and limit is 1 to 50.

Response 200 returns the similar entries with their similarity score.

Errors: 401 when authentication is missing, and 403 `consent_required` when no consent record exists. A provider
failure at the embedding step is logged and answers 500.

### 5.10 POST /chat

Question and answer over the user's entries. Authentication required.

Request

```json
{ "query": "how did I feel this week" }
```

Response 200 is plain text (`text/plain; charset=utf-8`), buffered rather than streamed. The server waits for the
whole answer so a provider failure can still carry a status code, and the client reads `res.text()`.

Errors: 401 when authentication is missing, 403 `consent_required`, 502 `ai_empty` when the provider returns
nothing, and 503 `ai_unavailable` when it cannot be reached.

### 5.11 POST /ai/summarize

Summarises the mood of the entries and proposes an image prompt. Authentication required.

Request

```json
{ "noteIds": [ "uuid-1", "uuid-2" ] }
```

Only the ids travel. The server reads the rows itself, so a caller cannot spend the project's provider quota on
someone else's text. Each id is 1 to 64 characters and the list holds 1 to 200 items.

Response 200

```json
{ "result": "Summary text ...\nIMAGE_PROMPT: ..." }
```

Errors: 400 `invalid_value` when the list is empty, 403 `consent_required`, 404 `not_found` when no id belongs to
this user, 413 `payload_too_large` above 120,000 characters of text, and 503 `ai_unavailable` when the provider does
not answer within 45 seconds.

### 5.12 POST /ai/imagine

Generates an image from the prompt. Authentication required. The prompt is 1 to 1,000 characters.

Request

```json
{ "prompt": "a calm sunrise over a paper notebook" }
```

Response 200

```json
{ "imageUrl": "data:image/png;base64,..." }
```

The image comes back inline as a data URL; nothing is stored on the server. In the demo this route always answers
503, because the free plan allows no image generation and the mood painting is used instead.

Errors: 401, 403 `consent_required`, 429 above five calls per minute, 502 `image_provider_error` or `image_empty`
when the provider fails or returns no image, and 503 `image_unavailable` when images are off for this plan.

### 5.13 POST /auth/refresh

Rotates the session by reading the refresh token from the rag_refresh cookie and setting a new pair. No new login required.

Request (no body needed from a browser)

```json
{ "refresh_token": "..." }
```

The body is for non-browser clients; a browser sends the cookie automatically.

Response 200

```json
{
  "user": { "id": "uuid", "email": "user@example.com" }
}
```

Sets both cookies again (rotation) and returns no token in the body.

Errors: 401 when the refresh token is invalid or expired, and both cookies are cleared so the client returns to the login page.

### 5.14 GET /export

Exports every entry of the signed-in user as JSON. Authentication required.

Response 200

```json
{
  "exported_at": "2026-11-05T00:00:00.000Z",
  "count": 12,
  "entries": [
    {
      "id": "uuid",
      "content": "...",
      "tag": "General",
      "created_at": "...",
      "mood": "sadness",
      "mood_intensity": 2,
      "mood_mix": null
    }
  ]
}
```

### 5.15 DELETE /data

Deletes every entry of the signed-in user in one call. Authentication required.

Response 200

```json
{ "success": true, "deleted": 12 }
```

Errors: 401 when not authenticated.

### 5.16 POST /ai/index

Backfills embeddings for entries that have none. Authentication required.

Used when the user has just consented to the AI features but wrote entries before consenting; those entries stay invisible to search until they carry a vector.

Request has no body.

Response 200

```json
{ "indexed": 10, "remaining": 0 }
```

The route handles at most ten entries per call and returns `remaining` as the number of the user's entries that still have no vector, not what was left of this batch, so the caller can loop until it reaches zero.

Errors: 401 when not authenticated, 403 `consent_required` when no consent record exists (the route exists to
build vectors after consent), and 429 above six calls per minute.

### 5.17 POST /notes/:id/image

Paints one entry's illustration on the server and returns a JPEG. Authentication required.

The painting comes from the stored mood values (mood, mood_intensity, mood_mix); no text or prompt is sent to any AI provider, and no file is stored server-side. The browser keeps the bytes and the database keeps only the mood values.

Request (optional)

```json
{ "reroll": 0, "mix": [ { "mood": "sadness", "intensity": 2, "w": 0.6 } ] }
```

`reroll` changes the random seed to paint a new picture (0 to 1,000,000). `mix` overrides the stored mood with up to
three entries (mood 1 to 32 characters, intensity 1 to 3, w 0.001 to 100). The weights are relative and normalised
to sum to 1 before rendering; the note request in 5.6 uses the 0 to 1 scale for the same field.

Response 200 is image/jpeg at 960×540 with `etag`, `x-image-seed`, `x-image-mix` and `cache-control: private, max-age=300`.

An `If-None-Match` that matches the etag returns 304 without painting again.

Errors: 400 when the entry has no mood yet (mood_missing); 404 when the entry is missing or belongs to someone else; 429 above five calls per minute; 503 when the renderer cannot load (image_unavailable); 500 when the paint fails.

### 5.18 POST /auth/forgot

Sends the password reset email. No authentication required.

The answer is always the same (`{"ok": true}`), even when the provider fails, so the caller cannot use it to learn whether an address has an account.

Request

```json
{ "email": "user@example.com" }
```

Response 200

```json
{ "ok": true }
```

Errors: 429 above three calls per minute per IP.

### 5.19 POST /auth/reset

Sets a new password from the recovery link and signs the user in. No authentication required, because the temporary tokens travel with the link.

Request

```json
{ "access_token": "...", "refresh_token": "...", "password": "newsecret" }
```

`access_token` 20 to 4,096 characters, `refresh_token` 10 to 4,096, `password` 6 to 200.

Response 200

```json
{ "success": true }
```

with both session cookies set again.

Errors: 400 when the link is invalid or expired (`invalid_reset_link`) or the password cannot be set (`password_not_set`); 429 above five calls per minute per IP; 503 when the auth provider is unavailable (`auth_unavailable`).

### 5.20 GET /consent

Read the AI consent state. Authentication required.

Response 200

```json
{ "granted": true, "decidedAt": "2026-12-03T10:00:00Z", "policyVersion": "2026-12-04" }
```

`granted` is false and `decidedAt` is null when the user has never decided.

### 5.21 POST /consent

Record consent. Authentication required. The record is append-only and keeps the time and the policy version shown.

Response 201 when a new record is written, or 200 when consent already stands; the body is the same as GET.

### 5.22 DELETE /consent

Withdraw consent. Authentication required. A new event is appended; history is never deleted.

Response 200 returns the new state (`granted: false`). Withdrawal applies to the next request on every route that sends text; the server-side mood painting needs no consent.

## 6. Error codes

| Code | Meaning | Example situation |
| --- | --- | --- |
| 200 | Success | The request completed |
| 304 | Not modified | The If-None-Match value matches the image etag, so no file is sent |
| 400 | Invalid input | The email or password fails validation |
| 401 | Not authenticated | No cookie, or the token is invalid |
| 403 | Forbidden | The request Origin is not on the allow list (CSRF guard), or a route that sends text out has no consent record (`consent_required`) |
| 404 | Not found | The entry does not exist or is not the user's |
| 413 | Payload too large | A summary request carries more than 120,000 characters |
| 429 | Too many requests | The per-user limit was exceeded (for example 20 chats per minute) |
| 500 | Internal error | A failure in our own code. Provider failures answer 502 or 503 instead, so the client can tell them apart |
| 502 | Bad gateway | The provider answered but returned nothing usable (`ai_empty`, `image_empty`, `image_provider_error`) |
| 503 | Service unavailable | The provider cannot be reached (`ai_unavailable`, `image_unavailable`), or the plan has no image quota |

Per-user limits (per minute): search 60, chat 20, summarize 20, imagine 5, ai/index 6, image 5, notes read 60 /
write 60 / delete 30, export 10, and delete all data 5.

Per-IP limits (per minute): login 10, register 5, forgot 3, reset 5, me 60, refresh 30, logout 30. Counting is a
fixed window and returns 429 when exceeded.

## 7. Observations and proposals

| Topic | Detail | Proposal |
| --- | --- | --- |
| POST /chat is buffered | The response is plain text, not JSON, and is buffered on purpose so a provider failure keeps a status code | Closed; the client reads text |
| POST /notes/:id/image returns a file | Not JSON: image/jpeg with an etag | The client reads it as a blob and sends If-None-Match on repeat calls |
| POST /ai/summarize now sends ids | Fixed: the request carries `noteIds`, the server reads the rows, and an empty list is rejected | Closed (R-03) |
| Rate limiting | Implemented in code for every route (search 60, chat 20, summarize 20, imagine 5, ai/index 6, image 5, notes read/write 60, delete 30, export 10, delete all 5 per minute) | Active since 12 November 2026; answers 429 with Retry-After (R-02 closed) |
| GET /notes returned every column | Fixed: returns only the public columns, now including the recorded mood | Closed (R-08) |

## 8. References

| Document | Relationship |
| --- | --- |
| DATA-MODEL | The structures these endpoints read and write |
| SEQUENCE-DIAGRAMS | The order in which these endpoints are called |
| SRS | The requirements these endpoints satisfy |
| TRACEABILITY-MATRIX | How endpoints map to requirements |
