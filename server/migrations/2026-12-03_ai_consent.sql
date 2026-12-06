-- Consent for sending diary text to the AI provider, kept as an append-only log.
--
-- Why a log and not a boolean column: the useful evidence is when consent was
-- given and which policy text was shown. A single flag overwrites that on every
-- change. Nothing here is ever updated or deleted; the current state is the most
-- recent row for the user.

create table if not exists ai_consent_events (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null check (action in ('granted', 'withdrawn')),
  policy_version text not null,
  created_at timestamptz not null default now()
);

create index if not exists ai_consent_events_user_time_idx
  on ai_consent_events (user_id, created_at desc);

alter table ai_consent_events enable row level security;

-- A user reads and appends their own record. There is deliberately no update or
-- delete policy: withdraw is a new row, not an edit of the old one.
drop policy if exists "ai_consent_events_select_own" on ai_consent_events;
create policy "ai_consent_events_select_own" on ai_consent_events
  for select using (auth.uid() = user_id);

drop policy if exists "ai_consent_events_insert_own" on ai_consent_events;
create policy "ai_consent_events_insert_own" on ai_consent_events
  for insert with check (auth.uid() = user_id);
