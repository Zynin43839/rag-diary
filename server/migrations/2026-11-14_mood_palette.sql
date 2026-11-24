-- Mood palette and the image plan.
--
-- The diary image is generated from data, never stored as pixels. This
-- migration adds the two pieces of data the renderer needs:
--
--   1. mood_palettes  - which colour and which shape grammars belong to each
--                       emotion, versioned so a design change can be rolled
--                       back without touching old entries.
--   2. five columns on diary_entries - the mood the user settled on, the seed
--                       inputs (seed and reroll counter), the palette version,
--                       and the derived plan as jsonb.
--
-- The plan is jsonb, NOT pgvector. pgvector holds float arrays for
-- nearest-neighbour search over embeddings, which is a different concern (the
-- entry embedding already lives in diary_entries.embedding). A plan is
-- structured JSON.
--
-- Run once, either in the Supabase SQL editor or with:
--   cd server && bun run apply:schema migrations/2026-11-14_mood_palette.sql
--
-- Safe to run twice: every statement is guarded.
--
-- No backfill on purpose. Under D1b the seed is a function of the mood, and an
-- existing entry has no mood yet: inventing one would change what the entry
-- means. Existing rows keep nulls until the user generates an image for them,
-- at which point the API writes mood, seed, reroll, palette_version and plan
-- together. The renderer treats null as "no image yet", not as an error.

-- ---------------------------------------------------------------------------
-- 1. The palette
-- ---------------------------------------------------------------------------

create table if not exists public.mood_palettes (
    version int  not null,
    mood    text not null,
    colour  text not null,
    shapes  text[] not null,
    weight  int  not null,
    primary key (version, mood)
);

comment on table public.mood_palettes is
    'Emotion -> colour and shape grammars. The palette is data so the look can '
    'change without a deploy, and versioned so saved plans stay reproducible.';
comment on column public.mood_palettes.colour is
    'Base colour as #rrggbb. The renderer varies lightness and alpha; it never '
    'changes the hue, because hue carries the meaning.';
comment on column public.mood_palettes.shapes is
    'Shape grammar names the seed may draw from for this mood. The seed picks '
    'which one and how it is sized, so two entries with the same mood share a '
    'family but not a composition.';
comment on column public.mood_palettes.weight is
    'Relative share used to allocate forms. Month one uses the day count '
    '(7,5,5,5,4,4); the allocator only needs the ratios, so any positive '
    'integer scale works.';

-- Reference data: every signed-in user may read it, nobody writes it from the
-- client. The service role bypasses RLS for seeding and admin edits.
alter table public.mood_palettes enable row level security;

drop policy if exists "mood_palettes_read" on public.mood_palettes;
create policy "mood_palettes_read" on public.mood_palettes
    for select to authenticated using (true);

revoke all on public.mood_palettes from anon;
grant select on public.mood_palettes to authenticated;

-- Version 1, month one. Colours are the six from design-notes/IMAGE-METHOD.md
-- section 2; the shape families are the design decision that ties an emotion to
-- a visual character:
--   band  long streaks        rain, late nights
--   field large soft mass     quiet, empty
--   blob  soft lobes          warmth
--   shard hard irregular      small wins
--   twist thick arc           growth
--   torn  jagged edge         conflict
-- Each mood keeps three grammars so the seed still has room to vary.
insert into public.mood_palettes (version, mood, colour, shapes, weight) values
    (1, 'rain',     '#4a6478', array['band', 'twist', 'field'],   7),
    (1, 'warmth',   '#d9bf9a', array['blob', 'field', 'twist'],   5),
    (1, 'wins',     '#c88a1c', array['shard', 'blob', 'band'],    5),
    (1, 'growth',   '#5e8547', array['twist', 'blob', 'field'],   5),
    (1, 'empty',    '#c3b9a4', array['field', 'blob', 'band'],    4),
    (1, 'conflict', '#8a2b21', array['torn', 'shard', 'twist'],   4)
on conflict (version, mood) do nothing;

-- ---------------------------------------------------------------------------
-- 2. What an entry remembers about its image
-- ---------------------------------------------------------------------------

alter table public.diary_entries add column if not exists mood            text;
alter table public.diary_entries add column if not exists image_seed      int;
alter table public.diary_entries add column if not exists image_reroll    int default 0;
alter table public.diary_entries add column if not exists palette_version int;
alter table public.diary_entries add column if not exists image_plan      jsonb;

comment on column public.diary_entries.mood is
    'The emotion the user settled on. Gemini suggests it, the user may '
    'override. Null means the user has not chosen yet.';
comment on column public.diary_entries.image_seed is
    'Seed actually used = hash(id, mood, image_reroll). Stored so the same '
    'painting can be produced again; null until the first generate.';
comment on column public.diary_entries.image_reroll is
    'Counter incremented by the generate button. Pressing generate gives a new '
    'painting; keeping the counter means earlier ones stay reproducible.';
comment on column public.diary_entries.palette_version is
    'Which mood_palettes row set produced image_plan. Bumping the version is how '
    'a look change reaches old entries.';
comment on column public.diary_entries.image_plan is
    'The vector recipe: format version, seed, form list, stroke settings. The '
    'renderer draws from this and never needs the palette again.';

-- ---------------------------------------------------------------------------
-- 3. Constraints
-- ---------------------------------------------------------------------------
-- Postgres has no "add constraint if not exists", so drop then add.

alter table public.diary_entries drop constraint if exists diary_entries_image_reroll_check;
alter table public.diary_entries
    add constraint diary_entries_image_reroll_check check (image_reroll >= 0);

alter table public.diary_entries drop constraint if exists diary_entries_image_plan_check;
alter table public.diary_entries
    add constraint diary_entries_image_plan_check
    check (image_plan is null or jsonb_typeof(image_plan) = 'object');

alter table public.diary_entries drop constraint if exists diary_entries_mood_check;
alter table public.diary_entries
    add constraint diary_entries_mood_check
    check (mood is null or mood in ('rain', 'warmth', 'wins', 'growth', 'empty', 'conflict'));

