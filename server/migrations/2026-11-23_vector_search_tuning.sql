-- Vector search: pin the HNSW search width per call.
--
-- pgvector's HNSW index takes `m` (16) and `ef_construction` (64) at build time,
-- and `hnsw.ef_search` (40) at query time. The default search width trades
-- recall for speed; the README recommends raising it when recall matters, and
-- setting it per function keeps the rest of the database on the default.
--
-- `set hnsw.ef_search = 100` on the function definition is the per-call form:
-- it applies to every statement inside the function and reverts afterwards.
--
-- The index itself stays as built (hnsw, vector_cosine_ops, default m and
-- ef_construction). Rebuilding it with a higher ef_construction would improve
-- recall at insert cost; that is a separate decision, not a silent change.
--
-- Requires the pgvector extension, so it runs on Supabase, not on a plain
-- Postgres without the extension.
--
-- Run after 2026-11-23_rls_performance.sql:
--   cd server && bun run apply:schema migrations/2026-11-23_vector_search_tuning.sql

create or replace function public.match_diary_entries(
    query_embedding vector(1536),
    match_threshold float,
    match_count int
)
returns table (
    id uuid,
    content text,
    tag text,
    created_at timestamp with time zone,
    similarity float
)
language sql stable
set search_path = public
set hnsw.ef_search = 100
as $$
    select
        diary_entries.id,
        diary_entries.content,
        diary_entries.tag,
        diary_entries.created_at,
        (1 - (diary_entries.embedding <=> query_embedding)) as similarity
    from diary_entries
    where diary_entries.embedding <=> query_embedding < 1 - match_threshold
    order by diary_entries.embedding <=> query_embedding
    limit match_count;
$$;

create or replace function public.search_diary_entries(
    query_text text,
    query_embedding vector(1536),
    match_limit int,
    keyword_weight float,
    semantic_weight float
)
returns table (
    id uuid,
    content text,
    tag text,
    created_at timestamp with time zone,
    similarity float
)
language sql stable
set search_path = public
set hnsw.ef_search = 100
as $$
    select
        diary_entries.id,
        diary_entries.content,
        diary_entries.tag,
        diary_entries.created_at,
        (keyword_weight * ts_rank(to_tsvector('english', diary_entries.content), plainto_tsquery('english', query_text)) +
         semantic_weight * (1 - (diary_entries.embedding <=> query_embedding))) as similarity
    from diary_entries
    where diary_entries.embedding <=> query_embedding < 1 - 0.1
       or to_tsvector('english', diary_entries.content) @@ plainto_tsquery('english', query_text)
    order by similarity desc
    limit match_limit;
$$;

comment on function public.match_diary_entries(vector, float, int) is
    'Semantic search. Runs with hnsw.ef_search = 100 (default is 40) so recall '
    'holds up on a larger album; see pgvector README, "HNSW".';
