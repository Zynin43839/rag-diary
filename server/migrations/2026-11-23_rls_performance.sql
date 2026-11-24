-- RLS policies: authenticated only, and auth.uid() evaluated once.
--
-- Two changes, both from the Supabase guide
-- "Row Level Security: Performance and Security" (apps/docs, v2026-11):
--
--   1. `to authenticated` on every policy. Without it the policy is also
--      evaluated for `anon`, where it can never match.
--   2. `(select auth.uid())` instead of `auth.uid()`. The subquery is planned as
--      an initPlan and evaluated once per statement instead of once per row.
--
-- The shape is otherwise unchanged: a user still sees only their own rows.
--
-- Run after the palette/state migrations:
--   cd server && bun run apply:schema migrations/2026-11-23_rls_performance.sql
--
-- Safe to run twice: each policy is dropped before it is recreated.

drop policy if exists "diary_entries_select_own" on public.diary_entries;
create policy "diary_entries_select_own" on public.diary_entries
    for select to authenticated
    using ((select auth.uid()) = user_id);

drop policy if exists "diary_entries_insert_own" on public.diary_entries;
create policy "diary_entries_insert_own" on public.diary_entries
    for insert to authenticated
    with check ((select auth.uid()) = user_id);

drop policy if exists "diary_entries_update_own" on public.diary_entries;
create policy "diary_entries_update_own" on public.diary_entries
    for update to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

drop policy if exists "diary_entries_delete_own" on public.diary_entries;
create policy "diary_entries_delete_own" on public.diary_entries
    for delete to authenticated
    using ((select auth.uid()) = user_id);

-- The reference tables (mood_states, mood_palettes, shape_*, render_config,
-- current_* views) already use `to authenticated using (true)`, which is the
-- pattern the guide recommends for read-only shared data. No change there.
