# -*- coding: utf-8 -*-
"""Verify the RLS policies on a real PostgreSQL, without Supabase and without pgvector.

Why this exists: `bun run check:rls` needs a reachable Supabase project, and this
machine cannot reach one. The part that actually decides whether one user can read
another user's diary is the policy SQL, and that can be executed locally against a
real PostgreSQL 17.

What is faithful: the table, the four `diary_entries` policies, the
`2026-11-23_rls_performance.sql` rewrite (`to authenticated`), the
`2026-11-23_ip_rate_limit.sql` function and the FTS index run verbatim from the
real files. `auth.uid()` is stubbed the way Supabase defines it - it reads the
`request.jwt.claim.sub` setting - because the auth schema is a Supabase service,
not something in this repository.

What is removed and why: `vector(1536)`, the HNSW index and the two search
functions need the pgvector extension, which is not installed on this machine.
Their removal is asserted, not assumed: if schema.sql changes shape, this script
stops instead of quietly testing a different schema.

Run: python design-notes/local_rls_check.py --port 5433
Needs a running PostgreSQL with a superuser that trusts you (a throwaway cluster is
fine: initdb -A trust, then postgres -p 5433).
"""
import argparse
import glob
import io
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCHEMA = os.path.join(ROOT, "server", "src", "lib", "schema.sql")
POLICIES = os.path.join(ROOT, "server", "migrations", "2026-11-23_rls_performance.sql")
IP_LIMIT = os.path.join(ROOT, "server", "migrations", "2026-11-23_ip_rate_limit.sql")
FTS = os.path.join(ROOT, "server", "migrations", "2026-11-23_fts_index.sql")

USER_A = "11111111-1111-1111-1111-111111111111"
USER_B = "22222222-2222-2222-2222-222222222222"

STUBS = """
-- ---------------------------------------------------------------- stubs
-- Supabase provides the auth schema and auth.uid(); a plain PostgreSQL does not.
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key);
create or replace function auth.uid() returns uuid
language sql stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
end $$;

grant usage on schema public, auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
"""

GRANTS = """
-- ---------------------------------------------------------------- grants
-- Supabase grants these to the API roles by default; a bare cluster does not.
-- `anon` gets SELECT on purpose: the point of the check below is that RLS, not a
-- missing grant, is what stops an anonymous caller from reading diary rows.
grant select, insert, update, delete on public.diary_entries to authenticated;
grant select on public.diary_entries to anon;
-- rate_limits is deliberately NOT granted: schema.sql revokes it from both roles
-- and only the security-definer function touches it. Granting it here would
-- weaken a real control and make the audit see a schema that does not exist.
"""

TESTS = """
-- ---------------------------------------------------------------- tests
insert into auth.users (id) values ('%(a)s'), ('%(b)s');

set role authenticated;
set request.jwt.claim.sub = '%(a)s';

-- A writes one row of its own
insert into public.diary_entries (user_id, content, tag) values ('%(a)s', 'probe-a', 'qa');

do $$
begin
  if (select count(*) from public.diary_entries) <> 1 then
    raise exception 'FAIL: A cannot read its own row';
  end if;
end $$;

-- B must see nothing, and must not be able to touch it
set request.jwt.claim.sub = '%(b)s';

do $$
begin
  if (select count(*) from public.diary_entries) <> 0 then
    raise exception 'FAIL: B can see A rows';
  end if;
end $$;

do $$
begin
  update public.diary_entries set content = 'tampered' where content = 'probe-a';
  if found then
    raise exception 'FAIL: B can update an A row';
  end if;
end $$;

do $$
begin
  delete from public.diary_entries where content = 'probe-a';
  if found then
    raise exception 'FAIL: B can delete an A row';
  end if;
end $$;

do $$
begin
  begin
    insert into public.diary_entries (user_id, content) values ('%(a)s', 'spoofed-by-b');
    raise exception 'FAIL: B can insert a row owned by A';
  exception
    when insufficient_privilege then null;  -- 42501: RLS refused it, which is correct
  end;
end $$;

-- A's row survived every attempt, unchanged
set request.jwt.claim.sub = '%(a)s';

do $$
begin
  if (select count(*) from public.diary_entries where content = 'probe-a') <> 1 then
    raise exception 'FAIL: A row changed after B attempts';
  end if;
end $$;

-- A can edit and remove its own row
do $$
begin
  update public.diary_entries set content = 'probe-a-edited' where content = 'probe-a';
  if not found then
    raise exception 'FAIL: A cannot update its own row';
  end if;
  delete from public.diary_entries where content = 'probe-a-edited';
  if not found then
    raise exception 'FAIL: A cannot delete its own row';
  end if;
end $$;

-- The rate-limit table is not readable by an API role
do $$
begin
  begin
    perform 1 from public.ip_rate_limits limit 1;
    raise exception 'FAIL: an API role can read ip_rate_limits';
  exception
    when insufficient_privilege then null;
  end;
end $$;

-- Anonymous callers see nothing
set role anon;
reset request.jwt.claim.sub;

do $$
begin
  if (select count(*) from public.diary_entries) <> 0 then
    raise exception 'FAIL: anonymous caller can read diary rows';
  end if;
end $$;

-- check_ip_rate_limit is callable by anon and enforces the window it is given
do $$
begin
  if not public.check_ip_rate_limit('local-qa-bucket', 2, 60) then
    raise exception 'FAIL: first call within the limit was refused';
  end if;
  if not public.check_ip_rate_limit('local-qa-bucket', 2, 60) then
    raise exception 'FAIL: second call within the limit was refused';
  end if;
  if public.check_ip_rate_limit('local-qa-bucket', 2, 60) then
    raise exception 'FAIL: third call over the limit was allowed';
  end if;
end $$;
"""


def find_psql() -> str:
    found = glob.glob(r"C:\Program Files\PostgreSQL\*\bin\psql.exe")
    if found:
        return sorted(found)[-1]
    return "psql"


def strip_pgvector(text: str) -> str:
    """Swap out exactly the constructs that need the pgvector extension.

    The column is retyped rather than deleted so the table keeps its real shape
    (the RLS policies never touch `embedding`); the extension itself, the HNSW
    index and the two `<=>` search functions cannot run without pgvector.
    """
    original = text

    # 1. the extension itself
    text, n_ext = re.subn(
        r"^create extension if not exists vector;",
        "-- [local check] pgvector extension not installed; skipped",
        text,
        flags=re.M,
    )
    if n_ext != 1:
        raise SystemExit("expected one `create extension vector`, found %d" % n_ext)

    # 2. the HNSW index
    text, n_idx = re.subn(
        r"create index if not exists diary_entries_embedding_idx.*?vector_cosine_ops\);",
        "-- [local check] HNSW index omitted: pgvector is not installed",
        text,
        flags=re.S,
    )
    if n_idx != 1:
        raise SystemExit("expected one HNSW index to strip, found %d" % n_idx)

    # 3. the two search functions (they use the <=> distance operator and take
    #    their own vector(1536) parameters, so they go before the column rewrite)
    text, n_fn = re.subn(
        r"-- Create a function for similarity search.*?limit match_limit;\s*\n\$\$;",
        "-- [local check] search functions omitted: they need pgvector",
        text,
        flags=re.S,
    )
    if n_fn != 1:
        raise SystemExit("expected the search functions block once, found %d" % n_fn)

    # 4. the embedding column type
    text, n_col = re.subn(
        r"embedding\s+vector\(1536\)",
        "embedding float8[]",
        text,
    )
    if n_col != 1:
        raise SystemExit("expected one embedding column, found %d" % n_col)

    if "vector(" in text or "<=>" in text or "extension vector" in text:
        raise SystemExit("pgvector syntax still present after substitution")
    if len(text) >= len(original):
        raise SystemExit("substitution did not shorten the schema - check the patterns")
    return text


def run(psql: str, port: str, sql_text: str, database: str) -> subprocess.CompletedProcess:
    path = os.path.join(os.environ.get("TEMP", "."), "opencode", "local_rls.sql")
    io.open(path, "w", encoding="utf-8", newline="\n").write(sql_text)
    return subprocess.run(
        [psql, "-w", "-U", "postgres", "-h", "localhost", "-p", port,
         "-d", database, "-v", "ON_ERROR_STOP=1", "-q", "-f", path],
        capture_output=True,
        text=True,
        encoding="utf-8",
    )


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", default="5433")
    parser.add_argument("--psql", default=None)
    parser.add_argument(
        "--mutate",
        action="store_true",
        help="disable RLS first; the isolation assertions must then fail",
    )
    args = parser.parse_args()

    psql = args.psql or find_psql()
    print("psql:", psql)

    schema = strip_pgvector(io.open(SCHEMA, encoding="utf-8").read())
    policies = io.open(POLICIES, encoding="utf-8").read()
    ip_limit = io.open(IP_LIMIT, encoding="utf-8").read()
    fts = io.open(FTS, encoding="utf-8").read()

    setup = (
        "drop database if exists rag_rls_check;\n"
    )
    created = subprocess.run(
        [psql, "-w", "-U", "postgres", "-h", "localhost", "-p", args.port,
         "-v", "ON_ERROR_STOP=1", "-q", "-c", setup.strip()],
        capture_output=True, text=True, encoding="utf-8",
    )
    if created.returncode != 0 and "does not exist" not in (created.stderr or ""):
        print(created.stderr.strip()[:400])

    subprocess.run(
        [psql, "-w", "-U", "postgres", "-h", "localhost", "-p", args.port,
         "-q", "-c", "create database rag_rls_check"],
        capture_output=True, text=True, encoding="utf-8",
    )

    sql = "\n".join([STUBS, schema, policies, ip_limit, fts, GRANTS,
                     TESTS % {"a": USER_A, "b": USER_B}])
    if args.mutate:
        # Mutation test: with RLS off, the isolation assertions must fail. A
        # checker that cannot fail proves nothing.
        sql = sql.replace(
            "-- ---------------------------------------------------------------- tests",
            "alter table public.diary_entries disable row level security;\n"
            "-- ---------------------------------------------------------------- tests",
        )
        print("MUTATION: row level security disabled before the assertions")
    print("applying: schema.sql (pgvector parts stripped), "
          "2026-11-23_rls_performance.sql, 2026-11-23_ip_rate_limit.sql, "
          "2026-11-23_fts_index.sql")
    result = run(psql, args.port, sql, "rag_rls_check")

    if result.stdout.strip():
        print(result.stdout.strip()[-2000:])
    if result.returncode != 0:
        message = (result.stderr or "").strip()
        print(message[-2000:])
        print("\nRESULT: FAIL")
        return 1

    print("\nRESULT: PASS - RLS separates two users and the IP limiter enforces its window")
    print("(policy logic on PostgreSQL %s; the Supabase HTTP layer is covered by "
          "`bun run check:rls`)" % "17")
    return 0


sys.exit(main())
