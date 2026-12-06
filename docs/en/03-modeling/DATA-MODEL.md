# Data Model and Data Dictionary: RAG-Diary

> Describes the real data structures in use: the relationships between entities, the data dictionary,
> indexes, search functions, and the database-level isolation policies.

> Thai version: [DATA-MODEL.md](../../03-modeling/DATA-MODEL.md)

## 1. Document control

| Item | Detail |
| --- | --- |
| Document | Data Model and Data Dictionary |
| Version | 1.1 |
| Prepared | 15 October 2026 |
| Author | Business Analyst / System Analyst (project owner) |
| Status | Reviewed, round 1 (25 October 2026) |
| Last updated | 7 December 2026 (mood and image columns, sample flag, consent table, open limits; migration 2026-12-04 is applied) |
| Related documents | C4-ARCHITECTURE, SRS, BUSINESS-RULES, API-CONTRACT |

## 2. Purpose and scope

This document answers one question: how is the data stored, which tables and columns exist, and how do they relate? It shows how the data requirements became a concrete structure.

Scope: entities, relationships, the data dictionary, indexes, search functions and RLS policies.
Out of scope: vector index tuning (covered by the NFRs) and API contract detail (in API-CONTRACT).

## 3. Entity relationship diagram

![Figure 1: Entity relationship diagram](../../assets/diagrams/d12-erd.png)

The auth.users table belongs to the authentication provider and is managed outside the application. The application owns two tables: diary_entries, which holds the writing and what is derived from it, and ai_consent_events, which records permission to send text out. Both are shown in the diagram.

## 4. Data dictionary for diary_entries

| Column | Type | Constraint | Description |
| --- | --- | --- | --- |
| id | uuid | Primary key, default gen_random_uuid() | Entry identifier |
| user_id | uuid | Foreign key to auth.users(id), on delete cascade | Entry owner; the basis of data isolation |
| content | text | Not null | Entry text |
| tag | text | Nullable | Entry tag (see the limit in section 8) |
| created_at | timestamptz | default now() | When the entry was created |
| embedding | vector(1536) | Nullable | Vector index of the content; empty until consent allows it to be built |
| mood | text | Nullable; the API accepts one of eight groups, the database has no check | The feeling recorded with the entry |
| mood_intensity | smallint | Nullable, CHECK 1 to 3 | How strong the feeling was |
| mood_mix | jsonb | Nullable, CHECK array length 1 to 3; each item's shape is checked by the API | Up to three feelings with their weights |
| image_seed | integer | Nullable | Legacy from the painting prototype; no current code reads it |
| image_reroll | integer | CHECK at least 0, default 0 | Legacy; no current code reads it |
| palette_version | integer | Nullable | Legacy; records which palette draft an entry was painted with |
| image_plan | jsonb | Nullable, CHECK object | Legacy; the stored painting plan from the prototype |
| is_sample | boolean | Not null, default false | Marks the seeded demo rows. Added by migration 2026-12-04 and applied on 7 December 2026 |

## 4.1 Table ai_consent_events

| Column | Type | Constraint | Description |
| --- | --- | --- | --- |
| id | bigint | Primary Key, default from a sequence | Event order |
| user_id | uuid | Foreign Key to auth.users(id), on delete cascade, Not Null | Owner of the consent |
| action | text | Not Null, allowed values granted or withdrawn | Grant or withdraw |
| policy_version | text | Not Null | Version of the text shown when the user decided |
| created_at | timestamptz | default now() | When the event was recorded |

The table is append-only: there is no update or delete policy. The current state is the newest row for
each user, and a withdrawal is a new row rather than an edit, so the history of when consent was given
and withdrawn stays inspectable.

## 5. Indexes

| Index name | Columns and method | Purpose |
| --- | --- | --- |
| diary_entries_user_id_idx | btree on user_id | Find one user's entries quickly; this is the column RLS policies filter on |
| diary_entries_embedding_idx | HNSW on embedding with vector_cosine_ops | Fast semantic similarity even as data grows |
| diary_entries_fts_idx | GIN on to_tsvector('english', content) | Backs the keyword branch of the hybrid search |
| diary_entries_sample_idx | btree on (user_id, is_sample) | Created by migration 2026-12-04 (applied 7 December 2026); keeps the sample filter cheap |

## 6. Database search functions

| Function | Parameters | Behaviour |
| --- | --- | --- |
| match_diary_entries | query_embedding, match_threshold, match_count, match_sample_only | Pure semantic search: similarity is 1 minus cosine distance, filtered by the threshold and, when asked, to the sample rows |
| search_diary_entries | query_text, query_embedding, match_limit, keyword_weight, semantic_weight, match_sample_only | Hybrid search: scores keyword matching and semantic similarity, then weights them as given |

The hybrid function is what supports FR-09, which needs retrieval even when the exact words are forgotten, while still keeping keyword matching as a signal. Both functions raise `hnsw.ef_search` to 100 per call with `set_config` and name the table schema-qualified (`public.diary_entries`), so they do not depend on `search_path` and one query does not change the setting for the rest of the database.

## 7. Row-level security policies

diary_entries has RLS enabled with four policies, one per action: select, insert, update and delete. Every policy requires auth.uid() to equal the row's user_id.

The result is that one user cannot read or change another user's data at the database level, without relying only on checks in the application. This supports FR-15 and business rules BR-01 and BR-02.

## 8. Observations and limits of version 1.0

| Topic | Current state | Impact | Proposal |
| --- | --- | --- | --- |
| Tags | Stored as a single text column | FR-04 specifies one tag per entry, and the screen lets users create new tag names, which is enough for v1.0 | To search by several tags at once, add a tags table and a join table in a later round |
| Empty embedding allowed | The embedding column is nullable | An entry without an embedding is not found by search. This is the normal state without consent, and in the demo it is the state of every entry the visitor writes | The write response says whether the index exists, and the client offers to build it; BR-03 covers the consent condition |
| Delete all | Uses DELETE /data in a single call (it used to loop per entry) | One request instead of many, even with a lot of data | Closed |
| Deleting a user | Uses on delete cascade | Deleting an account removes all of its entries | Matches BR-07 and the privacy requirements |
| Index build fails | The entry and text are saved, the embedding stays empty, and the client is told the index is missing. A backfill runs on the next load and can be started with one button | The user loses no text; the entry stays out of search until the index is built | Closed for the product; a background queue would only make the retry automatic |
| Weight scale | A blend weight is 0 to 1 in the notes API and 0.001 to 100 in the image override API | A stored mix with a weight of 0 is dropped when it is sent back as an override | Unify the scale, or normalise on both sides, before the two APIs are documented as one |
| Legacy image columns | image_seed, image_reroll, palette_version and image_plan remain in the table | They hold personal data with no reader | Drop them in a migration once the prototype history is no longer needed |
| Mood values | Eight groups are enforced by the API, not by a database CHECK | A direct database write could store a value the renderer does not know | Add a CHECK constraint if writes ever bypass the API |

## 9. Tracing data back to requirements

| Entity or column | Requirement | Business rule |
| --- | --- | --- |
| user_id and the RLS policies | FR-15 | BR-01, BR-02, BR-10 |
| content | FR-04, FR-07 | BR-09 |
| tag | FR-04 | BR-09 |
| created_at | FR-06 | - |
| embedding | FR-05, FR-09 | BR-03, BR-04 |
| mood, mood_intensity, mood_mix | FR-18, FR-19 | - |
| image_seed, image_reroll, palette_version, image_plan | FR-19 (legacy) | - |
| is_sample | Demo scope (no FR) | - |
| ai_consent_events | NFR-03 | BR-06 |

## 10. References

| Document | Relationship |
| --- | --- |
| C4-ARCHITECTURE | The container that stores the data |
| SRS | The data requirements |
| BUSINESS-RULES | The rules the structure must enforce |
| API-CONTRACT | The endpoints that read and write this data |
