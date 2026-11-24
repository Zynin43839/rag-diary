-- Database fundamentals: the text-search index, and one documented limit.
--
-- 1. `search_diary_entries` filters with `to_tsvector('english', content)`, but no
--    index backed that expression, so the keyword branch scanned the table and
--    rebuilt the vector for every row. This adds the GIN index the planner needs.
--
-- 2. Known limit, written down rather than hidden: the vector branch runs an HNSW
--    scan that returns the nearest rows overall, and RLS then filters them to the
--    caller. With `limit 10`, a user whose entries are sparse can receive fewer
--    than 10 even though ten exist. Raising `hnsw.ef_search` (done in
--    2026-11-23_vector_search_tuning.sql, 40 -> 100) widens the candidate set and
--    makes this rarer; removing it entirely would need a per-user index, which is
--    not worth it at this size.
--
-- Run after the vector tuning migration:
--   cd server && bun run apply:schema migrations/2026-11-23_fts_index.sql
--
-- Safe to run twice.

create index if not exists diary_entries_fts_idx
    on public.diary_entries
    using gin (to_tsvector('english', content));

comment on index public.diary_entries_fts_idx is
    'Backs the keyword branch of search_diary_entries. Without it that branch '
    'is a sequential scan that rebuilds to_tsvector for every row.';
