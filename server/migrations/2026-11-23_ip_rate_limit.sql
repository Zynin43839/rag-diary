-- Rate limiting for routes that run before authentication.
--
-- `rate_limits` is keyed on a real user id (foreign key to auth.users), so it
-- cannot count an anonymous caller: there is no user yet. Login and register are
-- exactly the routes an attacker hammers, so they need their own counter keyed on
-- the caller's network address instead.
--
-- The bucket is text, not uuid, and the server hashes the address before it
-- reaches the database: the raw IP is never stored.
--
-- Run before deploying the auth rate limit:
--   cd server && bun run apply:schema migrations/2026-11-23_ip_rate_limit.sql
--
-- Safe to run twice.

create table if not exists public.ip_rate_limits (
    bucket       text        not null,
    window_start timestamptz not null,
    count        int         not null default 0,
    primary key (bucket, window_start)
);

comment on table public.ip_rate_limits is
    'Fixed-window counters for unauthenticated routes. The bucket is a hash of '
    'the network address plus the route, so no raw address is stored.';

alter table public.ip_rate_limits enable row level security;

-- No policies on purpose: only the security-definer function touches it.
revoke all on public.ip_rate_limits from anon, authenticated;

create or replace function public.check_ip_rate_limit(
    p_bucket text,
    p_limit int,
    p_window_seconds int
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
    v_window timestamptz;
    v_count int;
begin
    v_window := to_timestamp(
        floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds
    );

    insert into public.ip_rate_limits (bucket, window_start, count)
    values (p_bucket, v_window, 1)
    on conflict (bucket, window_start)
    do update set count = public.ip_rate_limits.count + 1
    returning count into v_count;

    -- One day of windows is enough; the table stays tiny.
    delete from public.ip_rate_limits where window_start < now() - interval '1 day';

    return v_count <= p_limit;
end;
$$;

-- Anonymous callers must be able to count themselves, which is the whole point.
grant execute on function public.check_ip_rate_limit(text, int, int) to anon, authenticated;
revoke execute on function public.check_ip_rate_limit(text, int, int) from public;
