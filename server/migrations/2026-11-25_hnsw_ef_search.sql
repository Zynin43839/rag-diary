-- Raise hnsw.ef_search for the two search functions from inside the function.
--
-- Why not the obvious `set hnsw.ef_search = 100` in the function header, which is
-- what 2026-11-23_vector_search_tuning.sql does: on Supabase the `postgres` role is
-- not a real superuser, and PostgreSQL refuses to store that setting when the
-- extension has not registered the GUC in that session. The same error comes back
-- from all three forms:
--
--     create or replace function ... set hnsw.ef_search = 100   -> 42501
--     alter role authenticated set hnsw.ef_search = 100         -> 42501
--     alter database postgres set hnsw.ef_search = 100          -> 42501
--
-- `set_config()` at run time is allowed, because by then the extension is loaded,
-- and `is_local = true` scopes the value to the calling transaction, so a pooled
-- connection cannot leak it to the next request.
--
-- The functions stay callable exactly as before: same name, same arguments, same
-- output columns. They become VOLATILE because they change a session setting; the
-- API calls both through `rpc()`, which is a POST either way.
--
-- Run order: after 2026-11-23_vector_search_tuning.sql (or instead of it on a
-- cluster where that file cannot be applied). Safe to run twice.

create or replace function public.match_diary_entries(
    query_embedding vector,
    match_threshold float,
    match_count int
) returns table (
    id uuid,
    content text,
    tag text,
    created_at timestamp with time zone,
    similarity float
)
language plpgsql
as $$
begin
    -- 100 instead of pgvector's default 40: recall matters more than the extra
    -- candidates the scan has to visit, and this path is not the hot one.
    perform set_config('hnsw.ef_search', '100', true);

    return query
        select
            d.id,
            d.content,
            d.tag,
            d.created_at,
            (1 - (d.embedding <=> query_embedding))::float
        from public.diary_entries d
        where d.embedding <=> query_embedding < 1 - match_threshold
        order by d.embedding <=> query_embedding
        limit match_count;
end;
$$;

create or replace function public.search_diary_entries(
    query_text text,
    query_embedding vector,
    match_limit int,
    keyword_weight float,
    semantic_weight float
) returns table (
    id uuid,
    content text,
    tag text,
    created_at timestamp with time zone,
    similarity float
)
language plpgsql
as $$
begin
    perform set_config('hnsw.ef_search', '100', true);

    return query
        select
            d.id,
            d.content,
            d.tag,
            d.created_at,
            (keyword_weight * ts_rank(to_tsvector('english', d.content), plainto_tsquery('english', query_text))
             + semantic_weight * (1 - (d.embedding <=> query_embedding)))::float
        from public.diary_entries d
        where d.embedding <=> query_embedding < 1 - 0.1
           or to_tsvector('english', d.content) @@ plainto_tsquery('english', query_text)
        order by 5 desc
        limit match_limit;
end;
$$;

comment on function public.match_diary_entries(vector, float, int) is
    'Vector search over diary_entries. Raises hnsw.ef_search to 100 per call.';

comment on function public.search_diary_entries(text, vector, int, float, float) is
    'Hybrid keyword + vector search over diary_entries. Raises hnsw.ef_search to 100 per call.';
