# Code map: from a document claim to the code that carries it

Use this when reviewing a document. Find the document or requirement, follow the link, and read the code that
would have to change if the claim were false. Every path here is relative to this file.

**Rule.** Anchors are symbols, not line numbers. A line number drifts on the next edit, while a function name, a
route string or a constant survives. When a symbol moves, update this file; `scripts/qa_facts.py` fails if a
link below points at a file that no longer exists.

Last verified: 4 December 2026 (paths and symbols checked against the tree on that date).

---

## 1. Documents

| Doc | File | What it claims | Read this |
| --- | --- | --- | --- |
| D-00 | `docs/README.md` | the set, its index, the method | no code; the register is `docs/DOCUMENT-PLAN.md` |
| D-01 | `docs/00-case-study/CASE-STUDY.md` | outcomes and counts | [index.ts](../server/src/index.ts) (route surface), [modules](../server/src/modules) (five feature modules), [migrations](../server/migrations) (schema history) |
| D-02 | `docs/01-discovery/PRODUCT-BRIEF.md` | scope, personas, demo account | [landing.tsx](../frontend/src/components/marketing/landing.tsx), [demo.ts](../server/src/modules/demo/demo.ts) (`SEEDS`, `/demo/reset`) |
| D-03 | `docs/01-discovery/STAKEHOLDER-MATRIX.md` | roles and interests | [auth.ts](../server/src/modules/user/auth.ts) (roles are only owner/admin; admin is v2.0), [consent.ts](../server/src/modules/consent/consent.ts) (owner consent) |
| D-04 | `docs/01-discovery/AS-IS-TO-BE.md` | gap to requirement | the FR column below; gap rows are doc-only |
| D-05 | `docs/02-requirements/SRS.md` | 18 delivered FR + 8 NFR | table 2 of this file |
| D-06 | `docs/02-requirements/USER-STORIES.md` | 12 stories, 41 criteria | [diaryForm.tsx](../frontend/src/components/diary/diaryForm.tsx), [diaryList.tsx](../frontend/src/components/diary/diaryList.tsx), [SemanticSearch.tsx](../frontend/src/components/diary/SemanticSearch.tsx), [DiaryChat.tsx](../frontend/src/components/diary/DiaryChat.tsx), [AIGenerator.tsx](../frontend/src/components/aiGenerator/AIGenerator.tsx), [setting/page.tsx](<../frontend/app/(dashboard)/setting/page.tsx>) |
| D-07 | `docs/02-requirements/USE-CASES.md` | eight use cases, include/extend | the pages in table 1b and the routes in table 3 |
| D-08 | `docs/02-requirements/BUSINESS-RULES.md` | BR-01..BR-10 | [auth.ts](../server/src/lib/auth.ts) (`authGuard`), [schema.sql](../server/src/lib/schema.sql) (RLS), [consent.ts](../server/src/modules/consent/consent.ts), [rate-limit.ts](../server/src/lib/rate-limit.ts) |
| D-09 | `docs/02-requirements/TRACEABILITY-MATRIX.md` | FR to screen to API to test | tables 2, 3 and 4 of this file |
| D-10 | `docs/03-modeling/PROCESS-FLOWS.md` | write, search, export flows | [note.ts](../server/src/modules/notes/note.ts), [ai.ts](../server/src/modules/ai/ai.ts), [data.ts](../server/src/modules/data/data.ts) |
| D-11 | `docs/03-modeling/C4-ARCHITECTURE.md` | containers and components | [index.ts](../server/src/index.ts), [modules](../server/src/modules), [lib](../server/src/lib), [frontend/app](../frontend/app) |
| D-12 | `docs/03-modeling/DATA-MODEL.md` | tables, columns, policies | [schema.sql](../server/src/lib/schema.sql), [2026-12-03_ai_consent.sql](../server/migrations/2026-12-03_ai_consent.sql), [2026-12-04_demo_sample.sql](../server/migrations/2026-12-04_demo_sample.sql) |
| D-13 | `docs/03-modeling/SEQUENCE-DIAGRAMS.md` | call order | [ai.ts](../server/src/modules/ai/ai.ts), [rag.ts](../server/src/modules/ai/rag.ts), [image.ts](../server/src/modules/image/image.ts) |
| D-14 | `docs/03-modeling/DFD-PRIVACY.md` | what crosses the boundary | [ai.ts](../server/src/modules/ai/ai.ts) (provider calls), [consent.ts](../server/src/modules/consent/consent.ts) (gate + record), [demo-mode.ts](../server/src/lib/demo-mode.ts) (sample-only switch) |
| D-15 | `docs/04-design/UI-WIREFRAMES.md` | six screens | table 1b below |
| D-16 | `docs/04-design/API-CONTRACT.md` | 22 endpoints | table 3 below |
| D-17 | `docs/04-design/ADR.md` | decisions | [cookies.ts](../server/src/lib/cookies.ts) (ADR-09), [rate-limit.ts](../server/src/lib/rate-limit.ts) (ADR-08), [ai-config.ts](../server/src/lib/ai-config.ts) (ADR-10: Node + provider) |
| D-18 | `docs/05-quality/NFR-SPEC.md` | eight quality scenarios | table 2 (NFR rows), plus [request-id.ts](../server/src/lib/request-id.ts), [error.ts](../server/src/lib/error.ts) |
| D-19 | `docs/05-quality/RISK-REGISTER.md` | 14 risks | [consent.ts](../server/src/modules/consent/consent.ts) (R-04), [demo-mode.ts](../server/src/lib/demo-mode.ts) (R-04/R-05), [rate-limit.ts](../server/src/lib/rate-limit.ts) (R-02) |
| D-20 | `docs/05-quality/TEST-PLAN.md` | TC-01..TC-25 | table 4 below |
| D-21 | `docs/05-quality/UAT.md` | acceptance runs | [demo.ts](../server/src/modules/demo/demo.ts) (demo account), e2e specs in table 4 |
| D-22 | `docs/06-delivery/ROADMAP.md` | v1.0 / v1.1 / v1.2 | [demo-mode.ts](../server/src/lib/demo-mode.ts) (`DEMO_SAMPLE_ONLY`, `AI_IMAGES_ENABLED`) |
| D-23 | `docs/06-delivery/CHANGE-REQUEST-LOG.md` | CR history | no code; CRs are doc-only |
| D-24 | `docs/06-delivery/GLOSSARY.md` | terms | [mood-vocabulary.ts](../server/src/lib/mood-vocabulary.ts), [demo-mode.ts](../server/src/lib/demo-mode.ts) |

### 1b. Screens (D-15) and their components

| Wireframe | Page | Component that holds the behaviour |
| --- | --- | --- |
| Landing | [page.tsx](../frontend/app/page.tsx) | [landing.tsx](../frontend/src/components/marketing/landing.tsx) |
| Register / Login / Forgot / Reset | [(auth) pages](<../frontend/app/(auth)>) | forms live in each page file |
| Write | [write/page.tsx](<../frontend/app/(dashboard)/write/page.tsx>) | [diaryForm.tsx](../frontend/src/components/diary/diaryForm.tsx) |
| Diary list + studio | [diary/page.tsx](<../frontend/app/(dashboard)/diary/page.tsx>) | [diaryList.tsx](../frontend/src/components/diary/diaryList.tsx), [AIGenerator.tsx](../frontend/src/components/aiGenerator/AIGenerator.tsx) |
| Search + chat | [search/page.tsx](<../frontend/app/(dashboard)/search/page.tsx>) | [SemanticSearch.tsx](../frontend/src/components/diary/SemanticSearch.tsx), [DiaryChat.tsx](../frontend/src/components/diary/DiaryChat.tsx) |
| Settings | [setting/page.tsx](<../frontend/app/(dashboard)/setting/page.tsx>) | export, delete, consent state |

---

## 2. Requirements

| ID | Claim | Code anchor | Evidence |
| --- | --- | --- | --- |
| FR-01 | register | [auth.ts](../server/src/modules/user/auth.ts) `POST /auth/register`; [register/page.tsx](<../frontend/app/(auth)/register/page.tsx>) | [integration.test.ts](../server/tests/integration.test.ts) (refuses anonymous access) |
| FR-02 | log in | [auth.ts](../server/src/modules/user/auth.ts) `POST /auth/login`; [login/page.tsx](<../frontend/app/(auth)/login/page.tsx>) | same |
| FR-03 | log out | [auth.ts](../server/src/modules/user/auth.ts) `POST /auth/logout`; [cookies.ts](../server/src/lib/cookies.ts) | same |
| FR-04 | write an entry | [note.ts](../server/src/modules/notes/note.ts) `POST /notes`; [diaryForm.tsx](../frontend/src/components/diary/diaryForm.tsx) | [export-columns.test.ts](../server/tests/export-columns.test.ts) (columns) |
| FR-05 | build the index | [index-entry.ts](../server/src/lib/index-entry.ts) `embedForEntry`; [note.ts](../server/src/modules/notes/note.ts) `POST`/`PATCH`; [ai.ts](../server/src/modules/ai/ai.ts) `POST /ai/index` | [index-entry.test.ts](../server/tests/index-entry.test.ts) |
| FR-06 | list entries | [note.ts](../server/src/modules/notes/note.ts) `GET /notes` (`PUBLIC_COLUMNS`, order) | integration |
| FR-07 | edit an entry | [note.ts](../server/src/modules/notes/note.ts) `PATCH /notes/:id`; [diaryList.tsx](../frontend/src/components/diary/diaryList.tsx) editor | integration |
| FR-08 | delete one entry | [note.ts](../server/src/modules/notes/note.ts) `DELETE /notes/:id` | integration |
| FR-09 | semantic search | [ai.ts](../server/src/modules/ai/ai.ts) `POST /search/semantic`; [rag.ts](../server/src/modules/ai/rag.ts) `findSimilarEntries`; [SemanticSearch.tsx](../frontend/src/components/diary/SemanticSearch.tsx) | e2e smoke; RPC in [schema.sql](../server/src/lib/schema.sql) |
| FR-10 | chat | [ai.ts](../server/src/modules/ai/ai.ts) `POST /chat`; [DiaryChat.tsx](../frontend/src/components/diary/DiaryChat.tsx) | [ai-errors.test.ts](../server/tests/ai-errors.test.ts) (failure mapping) |
| FR-11 | summary + image prompt | [ai.ts](../server/src/modules/ai/ai.ts) `POST /ai/summarize`; [AIGenerator.tsx](../frontend/src/components/aiGenerator/AIGenerator.tsx) | manual (TC-11) |
| FR-12 | image from prompt | [ai.ts](../server/src/modules/ai/ai.ts) `POST /ai/imagine`; [mood-card.ts](../frontend/src/lib/mood-card.ts) (fallback) | [image-errors.test.ts](../server/tests/image-errors.test.ts) |
| FR-13 | export | [data.ts](../server/src/modules/data/data.ts) `EXPORT_COLUMNS`, `GET /export`; [setting/page.tsx](<../frontend/app/(dashboard)/setting/page.tsx>) | [export-columns.test.ts](../server/tests/export-columns.test.ts) |
| FR-14 | delete all | [data.ts](../server/src/modules/data/data.ts) `DELETE /data`; settings page | integration |
| FR-15 | isolation | [auth.ts](../server/src/lib/auth.ts) `authGuard`; RLS policies in [schema.sql](../server/src/lib/schema.sql); explicit `user_id` filters in every module | integration, [rate-limit.test.ts](../server/tests/rate-limit.test.ts) |
| FR-16 | password recovery | [auth.ts](../server/src/modules/user/auth.ts) `POST /auth/forgot`, `POST /auth/reset`; [forgot-password](<../frontend/app/(auth)/forgot-password/page.tsx>), [reset-password](<../frontend/app/(auth)/reset-password/page.tsx>) | manual (TC-25) |
| FR-17 | administrator (v2.0) | none yet; the role is planned | doc-only |
| FR-18 | record a mood | [note.ts](../server/src/modules/notes/note.ts) `MOOD_WEIGHT`, `MOOD_MIX`, `mood*` fields; [diaryForm.tsx](../frontend/src/components/diary/diaryForm.tsx); [mood-vocabulary.ts](../server/src/lib/mood-vocabulary.ts) | [image-mix.test.ts](../server/tests/image-mix.test.ts) |
| FR-19 | paint from the mood | [image.ts](../server/src/modules/image/image.ts) `POST /notes/:id/image`; [render.ts](../server/src/lib/image/render.ts); [mix.ts](../server/src/lib/image/mix.ts) | [image-rng.test.ts](../server/tests/image-rng.test.ts), [image-mix.test.ts](../server/tests/image-mix.test.ts) |
| NFR-01 | search p95 | [rag.ts](../server/src/modules/ai/rag.ts); HNSW migration [2026-11-23_vector_search_tuning.sql](../server/migrations/2026-11-23_vector_search_tuning.sql) | load scripts in `server/scripts` |
| NFR-02 | security | [auth.ts](../server/src/lib/auth.ts), RLS in [schema.sql](../server/src/lib/schema.sql) | [integration.test.ts](../server/tests/integration.test.ts) |
| NFR-03 | privacy / consent | [consent.ts](../server/src/modules/consent/consent.ts) (`readAiConsent`, `denyWithoutConsent`); [ai-consent.tsx](../frontend/src/components/ui/ai-consent.tsx); [consent.ts](../frontend/src/lib/consent.ts) | [consent-state.test.ts](../server/tests/consent-state.test.ts) |
| NFR-04 | accessibility | focus trap [useFocusTrap](../frontend/src/lib/useFocusTrap.ts), roles in [ai-consent.tsx](../frontend/src/components/ui/ai-consent.tsx), labels in [diaryForm.tsx](../frontend/src/components/diary/diaryForm.tsx) | [a11y.spec.ts](../frontend/tests/e2e/a11y.spec.ts) |
| NFR-05 | error handling | [error.ts](../server/src/lib/error.ts), [ai-errors.ts](../server/src/lib/ai-errors.ts), [toast.tsx](../frontend/src/components/ui/toast.tsx) | [ai-errors.test.ts](../server/tests/ai-errors.test.ts) |
| NFR-06 | scale | HNSW index in [schema.sql](../server/src/lib/schema.sql); `hnsw.ef_search` in [2026-11-23_vector_search_tuning.sql](../server/migrations/2026-11-23_vector_search_tuning.sql) | load scripts |
| NFR-07 | maintainability | single mood source [mood-vocabulary.ts](../server/src/lib/mood-vocabulary.ts) + [moods.ts](../frontend/src/lib/moods.ts); one DB client [db.ts](../server/src/lib/db.ts) | typecheck in the gate |
| NFR-08 | compatibility | responsive classes in components; [mobile.spec.ts](../frontend/tests/e2e/mobile.spec.ts), [compat.spec.ts](../frontend/tests/e2e/compat.spec.ts) | e2e |

---

## 3. Endpoints (D-16)

| Method | Path | Handler | Gate | Rate limit |
| --- | --- | --- | --- | --- |
| POST | `/auth/register` | [auth.ts](../server/src/modules/user/auth.ts) | public | IP |
| POST | `/auth/login` | [auth.ts](../server/src/modules/user/auth.ts) | public | IP |
| POST | `/auth/forgot` | [auth.ts](../server/src/modules/user/auth.ts) | public | IP |
| POST | `/auth/reset` | [auth.ts](../server/src/modules/user/auth.ts) | link token | IP |
| POST | `/auth/refresh` | [auth.ts](../server/src/modules/user/auth.ts) | refresh cookie | IP |
| GET | `/auth/me` | [auth.ts](../server/src/modules/user/auth.ts) | cookie | — |
| POST | `/auth/logout` | [auth.ts](../server/src/modules/user/auth.ts) | cookie | IP |
| GET | `/notes` | [note.ts](../server/src/modules/notes/note.ts) | auth | `notes.read` |
| POST | `/notes` | [note.ts](../server/src/modules/notes/note.ts) | auth + consent (server reads it) | `notes.write` |
| PATCH | `/notes/:id` | [note.ts](../server/src/modules/notes/note.ts) | auth + consent (server reads it) | `notes.write` |
| DELETE | `/notes/:id` | [note.ts](../server/src/modules/notes/note.ts) | auth | `notes.delete` |
| POST | `/notes/:id/image` | [image.ts](../server/src/modules/image/image.ts) | auth, no consent (no outbound) | `image.render` |
| POST | `/search/semantic` | [ai.ts](../server/src/modules/ai/ai.ts) | auth + consent | `search` |
| POST | `/chat` | [ai.ts](../server/src/modules/ai/ai.ts) | auth + consent | `chat` |
| POST | `/ai/summarize` | [ai.ts](../server/src/modules/ai/ai.ts) | auth + consent | `summarize` |
| POST | `/ai/imagine` | [ai.ts](../server/src/modules/ai/ai.ts) | auth + consent + `AI_IMAGES_ENABLED` | `imagine` |
| POST | `/ai/index` | [ai.ts](../server/src/modules/ai/ai.ts) | auth + consent + `DEMO_SAMPLE_ONLY` filter | `ai.index` |
| GET | `/export` | [data.ts](../server/src/modules/data/data.ts) | auth | `data.export` |
| DELETE | `/data` | [data.ts](../server/src/modules/data/data.ts) | auth | `data.delete` |
| GET | `/consent` | [consent.ts](../server/src/modules/consent/consent.ts) | auth | — |
| POST | `/consent` | [consent.ts](../server/src/modules/consent/consent.ts) | auth | — |
| DELETE | `/consent` | [consent.ts](../server/src/modules/consent/consent.ts) | auth | — |
| POST | `/moods/range` | [mood-range.ts](../server/src/modules/moods/mood-range.ts) | auth | — |
| POST | `/moods/range/image` | [mood-range.ts](../server/src/modules/moods/mood-range.ts) | auth | image |

---

## 4. Data and tests

| Object | Defined in | Read or written by |
| --- | --- | --- |
| `diary_entries` (incl. `mood*`, `is_sample`) | [schema.sql](../server/src/lib/schema.sql), [2026-12-04_demo_sample.sql](../server/migrations/2026-12-04_demo_sample.sql) | [note.ts](../server/src/modules/notes/note.ts), [image.ts](../server/src/modules/image/image.ts), [data.ts](../server/src/modules/data/data.ts), [demo.ts](../server/src/modules/demo/demo.ts) |
| `rate_limits` | [2026-11-14_rate_limit_per_route.sql](../server/migrations/2026-11-14_rate_limit_per_route.sql) | [rate-limit.ts](../server/src/lib/rate-limit.ts) |
| `ai_consent_events` | [2026-12-03_ai_consent.sql](../server/migrations/2026-12-03_ai_consent.sql) | [consent.ts](../server/src/modules/consent/consent.ts) |
| RLS policies | [schema.sql](../server/src/lib/schema.sql) | every module via the token-bound client [db.ts](../server/src/lib/db.ts) |

| Test file | Covers |
| --- | --- |
| [integration.test.ts](../server/tests/integration.test.ts) | unauthenticated surface, request id, health |
| [rate-limit.test.ts](../server/tests/rate-limit.test.ts) | limiter behaviour |
| [index-entry.test.ts](../server/tests/index-entry.test.ts) | consent-gated embedding |
| [consent-state.test.ts](../server/tests/consent-state.test.ts) | newest consent row wins, empty is not consent |
| [export-columns.test.ts](../server/tests/export-columns.test.ts) | export carries mood, never embedding/user_id |
| [image-*.test.ts](../server/tests) | painting mix, seed, error mapping |
| [origin.test.ts](../server/tests/origin.test.ts) | CORS allow list |
| [validation-message.test.ts](../server/tests/validation-message.test.ts) | 422 text never echoes input |
| [smoke.spec.ts](../frontend/tests/e2e/smoke.spec.ts), [a11y.spec.ts](../frontend/tests/e2e/a11y.spec.ts), [mobile.spec.ts](../frontend/tests/e2e/mobile.spec.ts), [compat.spec.ts](../frontend/tests/e2e/compat.spec.ts), [device-simulation.spec.ts](../frontend/tests/e2e/device-simulation.spec.ts) | browser behaviour against production |

---

## 5. Reverse index

| Code area | Documents that depend on it |
| --- | --- |
| [server/src/modules/notes/note.ts](../server/src/modules/notes/note.ts) | D-05 FR-04/05/06/07/08/18, D-06 US-02/03/04/11, D-07 UC-02/03, D-10, D-13, D-16 5.5–5.7 |
| [server/src/modules/ai/ai.ts](../server/src/modules/ai/ai.ts) | D-05 FR-09/10/11/12, D-06 US-05–08, D-07 UC-04/05, D-13, D-14, D-16 5.9–5.12/5.16 |
| [server/src/modules/image/image.ts](../server/src/modules/image/image.ts) | D-05 FR-19, D-06 US-12, D-07 UC-03, D-13, D-16 5.17 |
| [server/src/modules/consent/consent.ts](../server/src/modules/consent/consent.ts) | D-05 NFR-03, D-08 BR-06, D-12 4.1, D-14, D-16 5.20–5.22, D-19 R-04 |
| [server/src/modules/data/data.ts](../server/src/modules/data/data.ts) | D-05 FR-13/14, D-06 US-09, D-07 UC-06, D-16 5.14/5.15 |
| [server/src/modules/user/auth.ts](../server/src/modules/user/auth.ts) | D-05 FR-01/02/03/16, D-06 US-01, D-07 UC-01, D-16 5.1–5.2/5.13/5.18/5.19 |
| [server/src/lib/demo-mode.ts](../server/src/lib/demo-mode.ts) | D-14, D-19 R-04/R-05, D-22, this map |
| [frontend/src/components/diary/diaryForm.tsx](../frontend/src/components/diary/diaryForm.tsx) | D-05 FR-04/18, D-06 US-02/11, D-15 write |
| [frontend/src/components/diary/diaryList.tsx](../frontend/src/components/diary/diaryList.tsx) | D-05 FR-06/07/19, D-06 US-04/11/12, D-15 diary |
| [frontend/src/components/ui/ai-consent.tsx](../frontend/src/components/ui/ai-consent.tsx) | D-05 NFR-03, D-06 §2, D-14, D-15 |
| [frontend/src/lib/i18n/th.ts](../frontend/src/lib/i18n/th.ts) | D-05 FR-12/19, D-06 §2, the consent text quoted in D-14 |

---

## 6. Keeping this current

1. When a route or symbol moves, update the row here in the same change.
2. `scripts/qa_facts.py` parses every link in this file and fails when a target file is missing.
3. Do not paste line numbers. If a location is hard to find, quote the symbol or the route string instead.
