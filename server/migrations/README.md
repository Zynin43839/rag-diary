# Migrations — run in this order

Each file is safe to run twice. Run them with the server's schema runner:

```bash
cd server
bun run apply:schema migrations/<file>.sql
```

A fresh database needs `src/lib/schema.sql` **first** (it creates
`diary_entries` with the pgvector column, `rate_limits`, and the two search
functions), then the files below in order.

| # | File | What it adds | Needs pgvector |
| --- | --- | --- | --- |
| 1 | `2026-11-05_rate_limit.sql` | `rate_limits` + `check_rate_limit(uuid, int, int)` | no |
| 2 | `2026-11-14_rate_limit_per_route.sql` | `route` column, new primary key, `check_rate_limit(uuid, text, int, int)` | no |
| — | `2026-11-14_cleanup_test_accounts.sql` | **one-off data cleanup**, not schema. Run only if test accounts exist | no |
| 3 | `2026-11-14_mood_palette.sql` | `mood_palettes`, image columns on `diary_entries` | no |
| 4 | `2026-11-14_mood_palette_v2.sql` | palette v2 rows, `current_mood_palettes` view | no |
| 5 | `2026-11-15_mood_states_v3.sql` | `mood_states` (8 groups x 3 levels), `mood_mix` | no |
| 6 | `2026-11-15_shape_library.sql` | `shape_families`, `shape_grammars`, `render_config` | no |
| 7 | `2026-11-23_mood_states_v4.sql` | named states (24), `current_mood_names` | no |
| 8 | `2026-11-23_rls_performance.sql` | policies scoped `to authenticated`, `(select auth.uid())` | no |
| 9 | `2026-11-23_ip_rate_limit.sql` | `ip_rate_limits` + `check_ip_rate_limit` for anonymous routes | no |
| 10 | `2026-11-23_fts_index.sql` | GIN index backing the keyword branch of search | no |
| 11 | `2026-11-23_vector_search_tuning.sql` | `hnsw.ef_search = 100` on both search functions | **yes** |
| 12 | `2026-11-25_hnsw_ef_search.sql` | the same setting, written so it can actually be applied on Supabase (`set_config` inside the function) | **yes** |
| 13 | `2026-11-27_palette_v5_contrast.sql` | palette v5: five pale pools moved darker, disgust desaturated; versions 3 and 4 deactivated | no |

`2026-11-23_vector_search_tuning.sql` cannot run on a Postgres without the
`vector` extension, so it is last: everything before it works on a plain cluster
and can be tested there.

**File 11 does not apply on Supabase.** It stores `set hnsw.ef_search = 100` in the
function header, and the `postgres` role there is not a real superuser, so
PostgreSQL answers `42501: permission denied to set parameter "hnsw.ef_search"`.
The same error comes back from `alter role ... set` and `alter database ... set`.
File 12 replaces both functions with a version that calls
`set_config('hnsw.ef_search', '100', true)` in the body, which runs once the
extension is loaded and is scoped to the transaction. Apply 12 on Supabase and
treat 11 as documentation of the intent.

## State of the live project (26 Nov 2026)

Everything above is applied to the project `vnxrcyedurtiwrglxzsw`. It was applied
as raw SQL through the Supabase MCP, not through the CLI, so
`supabase_migrations.schema_migrations` is **empty** and `list_migrations` reports
nothing. That is expected here, not evidence that the files never ran:

- Do not conclude "the database is empty" from an empty migration history.
- Re-running a file is safe (they are idempotent), except
  `2026-11-25_hnsw_ef_search.sql`, which replaces both search functions.
- `2026-11-23_vector_search_tuning.sql` is skipped on Supabase: the `postgres` role
  there is not a superuser, so the `set ... ` header form returns 42501. File 12 does
  the same job with `set_config` inside the function.

Verify the state with these two, both of which pass against the live project:

| Date | Check | Result |
| --- | --- | --- |
| 2026-11-26 | `server/scripts/verify-schema.sql` | 15/15 claims true |
| 2026-11-26 | `bun run check:rls` | 11/11, limiter returned `[true,true,false,false]` |

## Verification

Every file was run twice on a throwaway Postgres 17 cluster and checked for the
object it claims to create, except file 11, which needs pgvector and is verified
only on Supabase when the extension is present.

- `2026-11-23_rls_performance.sql` — four policies present, scoped to
  `{authenticated}`, qual shows `( SELECT auth.uid() AS uid)`.
- `2026-11-23_ip_rate_limit.sql` — limit 2 allowed two calls and refused the
  third; a second bucket stayed open.
- `2026-11-23_fts_index.sql` — `EXPLAIN` with `enable_seqscan=off` shows
  `Bitmap Index Scan on diary_entries_fts_idx`.
