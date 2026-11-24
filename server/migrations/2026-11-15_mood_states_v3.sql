-- Mood palette, version 3: eight emotion groups, three intensity levels.
--
-- Version 2 stored one colour per mood. That cannot express what a diary entry
-- actually is: a day, or a minute, holds several emotions at once, and each of
-- them has a strength. Version 3 stores a state per (group, intensity) with a
-- pool of colours, so the seed can draw within a family, and it lets an entry
-- record a mixture.
--
-- The model is a wheel of eight groups x three levels. It is an adaptation
-- inspired by Plutchik's wheel, not a claim about the structure of emotion: the
-- level names are ours (weak / moderate / strong) and the colours are computed
-- from a lightness/saturation envelope, then measured on the Valdez & Mehrabian
-- pleasure/arousal plane. See design-notes/EMOTION-PALETTE-RESEARCH.md.
--
-- Run after version 2:
--   cd server && bun run apply:schema migrations/2026-11-15_mood_states_v3.sql
--
-- Safe to run twice: every statement is guarded.

-- ---------------------------------------------------------------------------
-- 1. The closed list on the entry has to go
-- ---------------------------------------------------------------------------
-- Version 2 kept a CHECK listing the nine mood keys. With eight groups and a
-- mixture per entry, the palette table is the only list worth maintaining, so
-- the constraint is dropped rather than widened again (this is the fix recorded
-- as PEER_REVIEW #10).

alter table public.diary_entries drop constraint if exists diary_entries_mood_check;

-- ---------------------------------------------------------------------------
-- 2. What an entry records about its emotion mixture
-- ---------------------------------------------------------------------------

alter table public.diary_entries add column if not exists mood_intensity smallint;
alter table public.diary_entries add column if not exists mood_mix       jsonb;

comment on column public.diary_entries.mood_intensity is
    'Strength of the dominant emotion, 1 weak to 3 strong.';
comment on column public.diary_entries.mood_mix is
    'The mixture the user settled on: [{"mood":"sadness","intensity":2,"w":0.45}, ...]. '
    'Up to three entries. The weights decide how many forms each emotion gets.';

alter table public.diary_entries drop constraint if exists diary_entries_mood_intensity_check;
alter table public.diary_entries
    add constraint diary_entries_mood_intensity_check
    check (mood_intensity is null or mood_intensity between 1 and 3);

alter table public.diary_entries drop constraint if exists diary_entries_mood_mix_check;
alter table public.diary_entries
    add constraint diary_entries_mood_mix_check
    check (
        mood_mix is null or (
            jsonb_typeof(mood_mix) = 'array'
            and jsonb_array_length(mood_mix) between 1 and 3
        )
    );

-- ---------------------------------------------------------------------------
-- 3. The states
-- ---------------------------------------------------------------------------
-- One row per group and intensity. `colours` is the pool the seed draws from,
-- so two entries with the same state do not get the same colour. `shapes` stays
-- per group: intensity changes weight, not vocabulary.

create table if not exists public.mood_states (
    version    int      not null,
    mood       text     not null,
    intensity  smallint not null,
    colours    text[]   not null,
    shapes     text[]   not null,
    valence    numeric(4,3),
    arousal    numeric(4,3),
    taxonomy   text,
    active     boolean  not null default true,
    evidence   text,
    primary key (version, mood, intensity),
    constraint mood_states_intensity_check check (intensity between 1 and 3)
);

comment on table public.mood_states is
    'Eight emotion groups x three intensity levels. Supersedes mood_palettes (v2), '
    'which stays for history.';
comment on column public.mood_states.colours is
    'Pool of five colours for this state. The seed picks one, so the same state '
    'still varies between entries while staying inside the family.';
comment on column public.mood_states.valence is
    'Mean pleasure of the pool, measured on the Valdez & Mehrabian plane with HSL '
    'lightness standing in for Munsell brightness. Used to order colours, not as a '
    'measured value.';
comment on column public.mood_states.arousal is
    'Mean arousal of the pool. Rises with intensity for every group by design.';

alter table public.mood_states enable row level security;

drop policy if exists "mood_states_read" on public.mood_states;
create policy "mood_states_read" on public.mood_states
    for select to authenticated using (true);

revoke all on public.mood_states from anon;
grant select on public.mood_states to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Seed rows
-- ---------------------------------------------------------------------------
-- Generated from design-notes/palette_v3_pools.json by
-- design-notes/fill_migration_v3.py, which then re-reads this file to confirm the
-- rows match. Editing a colour here is fine; run that script with --check after.

-- @@ROWS-BEGIN@@
insert into public.mood_states
    (version, mood, intensity, colours, shapes, valence, arousal, taxonomy, active, evidence)
values
    (3, 'anger', 1, array['#ad8785', '#b98d83', '#c19092', '#b38989', '#bb9b95'], array['torn', 'shard', 'twist'], 0.488, -0.053, 'anger', true, 'wheel-inspired'),
    (3, 'anger', 2, array['#905551', '#a05b4b', '#ad5256', '#985253', '#a66559'], array['torn', 'shard', 'twist'], 0.396, 0.045, 'anger', true, 'wheel-inspired'),
    (3, 'anger', 3, array['#6a2a25', '#793120', '#89252a', '#732627', '#82382b'], array['torn', 'shard', 'twist'], 0.332, 0.221, 'anger', true, 'wheel-inspired'),
    (3, 'fear', 1, array['#a588af', '#b486bb', '#b193c2', '#a88cb5', '#b798bd'], array['shard', 'torn', 'band'], 0.495, -0.056, 'fear', true, 'wheel-inspired'),
    (3, 'fear', 2, array['#835393', '#974da3', '#8e55af', '#84549c', '#9b5da8'], array['shard', 'torn', 'band'], 0.403, 0.042, 'fear', true, 'wheel-inspired'),
    (3, 'fear', 3, array['#5c266d', '#70227d', '#67268d', '#5c2777', '#772c86'], array['shard', 'torn', 'band'], 0.338, 0.217, 'fear', true, 'wheel-inspired'),
    (3, 'disgust', 1, array['#abb691', '#acc190', '#c0c89d', '#b3bb95', '#b6c3a2'], array['torn', 'band', 'field'], 0.517, -0.064, 'disgust', true, 'wheel-inspired'),
    (3, 'disgust', 2, array['#889d58', '#87ad52', '#a4b45f', '#95a659', '#92ad67'], array['torn', 'band', 'field'], 0.424, 0.033, 'disgust', true, 'wheel-inspired'),
    (3, 'disgust', 3, array['#61792a', '#5f8925', '#849929', '#6f822b', '#6c9230'], array['torn', 'band', 'field'], 0.359, 0.208, 'disgust', true, 'wheel-inspired'),
    (3, 'sadness', 1, array['#8b99b1', '#8996bd', '#97adc4', '#8fa1b7', '#9ba6bf'], array['band', 'torn', 'field'], 0.502, -0.059, 'sadness', true, 'wheel-inspired'),
    (3, 'sadness', 2, array['#546d96', '#4e64a6', '#5983b1', '#56779f', '#6075a9'], array['band', 'torn', 'field'], 0.410, 0.040, 'sadness', true, 'wheel-inspired'),
    (3, 'sadness', 3, array['#284371', '#233a81', '#275a91', '#284d7b', '#2e488a'], array['band', 'torn', 'field'], 0.346, 0.213, 'sadness', true, 'wheel-inspired'),
    (3, 'joy', 1, array['#d1ceb7', '#d9d8b8', '#ded7c2', '#d5d0bb', '#dbdac5'], array['twist', 'blob', 'band'], 0.605, -0.091, 'joy', true, 'wheel-inspired'),
    (3, 'joy', 2, array['#d2cdac', '#dad9ac', '#dfd5b7', '#d6ceb0', '#dbdaba'], array['twist', 'blob', 'band'], 0.608, -0.036, 'joy', true, 'wheel-inspired'),
    (3, 'joy', 3, array['#c8ba5b', '#d1cf59', '#d4b965', '#ccb45f', '#cfca6a'], array['twist', 'blob', 'band'], 0.526, 0.135, 'joy', true, 'wheel-inspired'),
    (3, 'trust', 1, array['#9fc1a7', '#9dcaae', '#a7d0ad', '#a2c6a8', '#abccb6'], array['blob', 'field', 'twist'], 0.550, -0.065, 'trust', true, 'wheel-inspired'),
    (3, 'trust', 2, array['#92c49e', '#90cda7', '#9bd2a2', '#95c89e', '#9fceaf'], array['blob', 'field', 'twist'], 0.554, -0.011, 'trust', true, 'wheel-inspired'),
    (3, 'trust', 3, array['#3ebb5e', '#3ac86e', '#46cb57', '#40c255', '#4bc674'], array['blob', 'field', 'twist'], 0.472, 0.160, 'trust', true, 'wheel-inspired'),
    (3, 'anticipation', 1, array['#c9b7ab', '#d1bfaa', '#d7beb4', '#ceb8ae', '#d3c5b8'], array['twist', 'field', 'band'], 0.577, -0.077, 'anticipation', true, 'wheel-inspired'),
    (3, 'anticipation', 2, array['#cbb19f', '#d4ba9e', '#d8b6a9', '#cfb1a2', '#d5c0ad'], array['twist', 'field', 'band'], 0.581, -0.023, 'anticipation', true, 'wheel-inspired'),
    (3, 'anticipation', 3, array['#c37b4b', '#cc8d4a', '#d07856', '#c7754f', '#cb915b'], array['twist', 'field', 'band'], 0.500, 0.147, 'anticipation', true, 'wheel-inspired'),
    (3, 'surprise', 1, array['#adc8cd', '#adcbd5', '#b7d9da', '#b0cfd1', '#bad0d6'], array['shard', 'twist', 'blob'], 0.589, -0.068, 'surprise', true, 'wheel-inspired'),
    (3, 'surprise', 2, array['#88b7bf', '#87b9c9', '#95cfd0', '#8dc1c4', '#9ac0cb'], array['shard', 'twist', 'blob'], 0.539, -0.004, 'surprise', true, 'wheel-inspired'),
    (3, 'surprise', 3, array['#4fb5c4', '#4cb0d2', '#5cd4d6', '#54c4ca', '#64b7ce'], array['shard', 'twist', 'blob'], 0.516, 0.152, 'surprise', true, 'wheel-inspired')
on conflict (version, mood, intensity) do update set
    colours  = excluded.colours,
    shapes   = excluded.shapes,
    valence  = excluded.valence,
    arousal  = excluded.arousal,
    taxonomy = excluded.taxonomy,
    active   = excluded.active,
    evidence = excluded.evidence;

-- @@ROWS-END@@

-- ---------------------------------------------------------------------------
-- 5. Reading the current states
-- ---------------------------------------------------------------------------

create or replace view public.current_mood_states as
    select s.*
    from public.mood_states s
    where s.version = (select max(version) from public.mood_states);

comment on view public.current_mood_states is
    'The newest state table. Filter on active for what a user may pick.';

grant select on public.current_mood_states to authenticated;
revoke all on public.current_mood_states from anon;
-- ---------------------------------------------------------------------------
-- 6. Legacy keys
-- ---------------------------------------------------------------------------
-- If version 2 was applied before this migration, any entry carrying a v2 key
-- keeps it; the app maps rain -> sadness, warmth -> trust, wins -> joy,
-- growth -> anticipation, conflict -> anger, and treats empty as trust at
-- intensity 1. Nothing is rewritten here, because rewriting a mood would change
-- what an entry means.
