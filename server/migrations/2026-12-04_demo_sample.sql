-- Demo mode: only the seeded sample entries may reach the AI provider.
--
-- The public deployment runs on the provider's free tier, whose terms allow the
-- content to be used for product improvement and read by human reviewers, and ask
-- customers not to submit personal information. Visitors can still write in the
-- demo account, so those rows must be distinguishable from the seed and excluded
-- from every AI path.
--
-- `is_sample` marks the seed. The search functions take a flag so one deployment
-- can run as the demo (true) or, with billing, as the real product (false).
--
-- The functions are plpgsql and raise hnsw.ef_search with set_config() inside the
-- body, not with a SET clause in the header. On Supabase the postgres role is not
-- a superuser, and at CREATE time the extension has not registered the GUC in that
-- session, so the header form fails with 42501. The 25 November migration records
-- the same finding and the same workaround.

alter table public.diary_entries
  add column if not exists is_sample boolean not null default false;

create index if not exists diary_entries_sample_idx
  on public.diary_entries (user_id, is_sample);

-- The old signatures are dropped: adding a default parameter creates a new
-- function, and leaving both would make every call ambiguous.
drop function if exists public.match_diary_entries(vector, double precision, integer);
drop function if exists public.search_diary_entries(text, vector, integer, double precision, double precision);

create or replace function public.match_diary_entries(
  query_embedding vector(1536),
  match_threshold float,
  match_count int,
  match_sample_only boolean default false
)
returns table (
  id uuid,
  content text,
  tag text,
  created_at timestamp with time zone,
  similarity float
)
language plpgsql
as $$
begin
  -- 100 instead of pgvector's default 40; is_local scopes it to this call, so a
  -- pooled connection cannot leak the value into the next request.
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
      and (not match_sample_only or d.is_sample)
    order by d.embedding <=> query_embedding
    limit match_count;
end;
$$;

create or replace function public.search_diary_entries(
  query_text text,
  query_embedding vector(1536),
  match_limit int,
  keyword_weight float,
  semantic_weight float,
  match_sample_only boolean default false
)
returns table (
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
    where (
        d.embedding <=> query_embedding < 1 - 0.1
        or to_tsvector('english', d.content) @@ plainto_tsquery('english', query_text)
      )
      and (not match_sample_only or d.is_sample)
    order by 5 desc
    limit match_limit;
end;
$$;

grant execute on function public.match_diary_entries(vector, float, int, boolean) to authenticated;
grant execute on function public.search_diary_entries(text, vector, int, float, float, boolean) to authenticated;
