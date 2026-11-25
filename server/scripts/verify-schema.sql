-- Read-only schema audit for the RAG-Diary Supabase project.
--
-- Why: the migrations were written and reviewed but the deployed database has to
-- be checked against them, and the check must not change anything. Every
-- statement below is a SELECT over the system catalogs; running this file is
-- safe on production.
--
-- Use it two ways:
--   * Supabase dashboard -> SQL Editor -> paste -> Run
--   * through the Supabase MCP (`execute_sql`), which is already read-only
--
-- Read the result as: every row must show pass = true. A false row names the
-- claim that does not hold, and `detail` says what was found instead.

with checks as (
    -- 1. Row Level Security is on for every table that holds user data.
    select
        'rls enabled on diary_entries' as claim,
        coalesce((select relrowsecurity from pg_class where oid = 'public.diary_entries'::regclass), false) as pass,
        coalesce((select relrowsecurity::text from pg_class where oid = 'public.diary_entries'::regclass), 'missing') as detail

    union all
    select
        'rls enabled on rate_limits',
        coalesce((select relrowsecurity from pg_class where oid = 'public.rate_limits'::regclass), false),
        coalesce((select relrowsecurity::text from pg_class where oid = 'public.rate_limits'::regclass), 'missing')

    union all
    select
        'rls enabled on ip_rate_limits',
        coalesce((select relrowsecurity from pg_class where oid = 'public.ip_rate_limits'::regclass), false),
        coalesce((select relrowsecurity::text from pg_class where oid = 'public.ip_rate_limits'::regclass), 'missing')

    -- 2. Exactly the four diary_entries policies, all scoped to `authenticated`
    --    (2026-11-23_rls_performance.sql). A policy left on `public` would apply
    --    to anon too and defeat the point.
    union all
    select
        'four diary_entries policies',
        (select count(*) = 4 from pg_policies where schemaname = 'public' and tablename = 'diary_entries'),
        (select string_agg(policyname || ':' || array_to_string(roles, '|'), ', ' order by policyname)
           from pg_policies where schemaname = 'public' and tablename = 'diary_entries')

    union all
    select
        'no diary_entries policy applies to anon or public',
        (select count(*) = 0 from pg_policies
          where schemaname = 'public' and tablename = 'diary_entries'
            and ('anon' = any(roles) or 'public' = any(roles) or '0' = any(roles))),
        (select coalesce(string_agg(policyname || ':' || array_to_string(roles, '|'), ', '), 'none')
           from pg_policies
          where schemaname = 'public' and tablename = 'diary_entries'
            and ('anon' = any(roles) or 'public' = any(roles) or '0' = any(roles)))

    -- 3. The counter tables are reachable only through their security-definer
    --    function: no policies, no table grants.
    union all
    select
        'ip_rate_limits has no policies',
        (select count(*) = 0 from pg_policies where schemaname = 'public' and tablename = 'ip_rate_limits'),
        (select count(*)::text || ' policies' from pg_policies where schemaname = 'public' and tablename = 'ip_rate_limits')

    union all
    select
        'ip_rate_limits grants nothing to anon or authenticated',
        (select count(*) = 0 from information_schema.role_table_grants
          where table_schema = 'public' and table_name = 'ip_rate_limits'
            and grantee in ('anon', 'authenticated')),
        (select coalesce(string_agg(grantee || ':' || privilege_type, ', '), 'none')
           from information_schema.role_table_grants
          where table_schema = 'public' and table_name = 'ip_rate_limits'
            and grantee in ('anon', 'authenticated'))

    union all
    select
        'rate_limits grants nothing to anon or authenticated',
        (select count(*) = 0 from information_schema.role_table_grants
          where table_schema = 'public' and table_name = 'rate_limits'
            and grantee in ('anon', 'authenticated')),
        (select coalesce(string_agg(grantee || ':' || privilege_type, ', '), 'none')
           from information_schema.role_table_grants
          where table_schema = 'public' and table_name = 'rate_limits'
            and grantee in ('anon', 'authenticated'))

    -- 4. Every function the API calls exists.
    union all
    select
        'four functions installed',
        (select count(*) = 4 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'public'
            and p.proname in ('check_rate_limit', 'check_ip_rate_limit', 'match_diary_entries', 'search_diary_entries')),
        (select string_agg(p.proname, ', ' order by p.proname)
           from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'public'
            and p.proname in ('check_rate_limit', 'check_ip_rate_limit', 'match_diary_entries', 'search_diary_entries'))

    union all
    select
        'check_ip_rate_limit is executable by anon',
        has_function_privilege('anon', 'public.check_ip_rate_limit(text,int,int)', 'EXECUTE'),
        'has_function_privilege(anon, EXECUTE) = ' ||
            has_function_privilege('anon', 'public.check_ip_rate_limit(text,int,int)', 'EXECUTE')::text

    -- 5. Vector recall tuning (2026-11-23_vector_search_tuning.sql).
    union all
    select
        'search functions raise hnsw.ef_search',
        (select count(*) = 2 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'public'
            and p.proname in ('match_diary_entries', 'search_diary_entries')
            and (array_to_string(p.proconfig, ',') like '%hnsw.ef_search=100%'
                 or p.prosrc like '%set_config(''hnsw.ef_search''%')),
        (select coalesce(string_agg(p.proname || ':' ||
                    case when array_to_string(p.proconfig, ',') like '%hnsw.ef_search=100%' then 'proconfig'
                         when p.prosrc like '%set_config(''hnsw.ef_search''%' then 'set_config'
                         else 'none' end, '; '), 'none')
           from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'public'
            and p.proname in ('match_diary_entries', 'search_diary_entries'))

    -- 6. Both indexes exist: the GIN index the keyword search needs and the HNSW
    --    index the vector search needs.
    union all
    select
        'gin index on to_tsvector(content)',
        exists (select 1 from pg_indexes
                 where schemaname = 'public' and tablename = 'diary_entries'
                   and lower(indexdef) like '%using gin%'
                   and lower(indexdef) like '%to_tsvector%'),
        (select coalesce(string_agg(indexname, ', '), 'none') from pg_indexes
          where schemaname = 'public' and tablename = 'diary_entries'
            and lower(indexdef) like '%using gin%')

    union all
    select
        'hnsw index on embedding',
        exists (select 1 from pg_indexes
                 where schemaname = 'public' and tablename = 'diary_entries'
                   and lower(indexdef) like '%using hnsw%'),
        (select coalesce(string_agg(indexname, ', '), 'none') from pg_indexes
          where schemaname = 'public' and tablename = 'diary_entries'
            and lower(indexdef) like '%using hnsw%')

    -- 7. pgvector is present, which every vector migration depends on.
    union all
    select
        'pgvector extension installed',
        exists (select 1 from pg_extension where extname = 'vector'),
        (select coalesce(string_agg(extname || ' ' || extversion, ', '), 'none') from pg_extension where extname = 'vector')

    -- 8. Every table the migrations create is present, which also shows which
    --    migration files have run.
    union all
    select
        'all migration tables present',
        (select count(*) = 5 from pg_tables
          where schemaname = 'public'
            and tablename in ('diary_entries', 'rate_limits', 'ip_rate_limits', 'mood_states', 'shape_families')),
        (select string_agg(tablename, ', ' order by tablename) from pg_tables
          where schemaname = 'public'
            and tablename in ('diary_entries', 'rate_limits', 'ip_rate_limits', 'mood_states', 'shape_families'))
)
select claim, pass, detail from checks order by pass asc, claim;
