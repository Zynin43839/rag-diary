-- Mood palette, version 2.
--
-- Version 1 (2026-11-14_mood_palette.sql) held six moods with a shape mapping
-- chosen by feel. This migration records the research behind the mapping
-- (design-notes/EMOTION-PALETTE-RESEARCH.md) and fixes two things the evidence
-- contradicted:
--
--   1. growth was #5e8547, which scores in the sadness quadrant on the
--      Valdez & Mehrabian pleasure/arousal axes. Raised to #7fae5a.
--   2. wins carried `shard`, an angular grammar. Curvature evidence
--      (Bar & Neta 2006; Larson et al. 2007) puts angular forms on the
--      negative side, so wins now uses curved grammars only.
--
-- It also completes Plutchik's eight primaries by adding fear, surprise and
-- disgust as INACTIVE rows (weight 0). They are stored so the taxonomy is
-- complete and so a future UI can turn them on with an update, not a migration.
--
-- Version 1 rows are left untouched: our own rule is that changing a colour or a
-- shape family bumps the version, and old plans must keep the palette they were
-- drawn with.
--
-- Run after the version 1 migration:
--   cd server && bun run apply:schema migrations/2026-11-14_mood_palette_v2.sql
--
-- Safe to run twice: every statement is guarded.

-- ---------------------------------------------------------------------------
-- 1. Columns that make a palette row traceable
-- ---------------------------------------------------------------------------

alter table public.mood_palettes add column if not exists valence   numeric(4,3);
alter table public.mood_palettes add column if not exists arousal   numeric(4,3);
alter table public.mood_palettes add column if not exists taxonomy  text;
alter table public.mood_palettes add column if not exists active    boolean not null default true;
alter table public.mood_palettes add column if not exists evidence  text;

comment on column public.mood_palettes.valence is
    'Position on the pleasure axis, computed from the colour with the Valdez & '
    'Mehrabian (1994) regression, using HSL lightness as a stand-in for Munsell '
    'brightness. An approximation used to order colours, not a measured value.';
comment on column public.mood_palettes.arousal is
    'Position on the arousal axis, same method. V&M: Arousal = -0.31 B + 0.60 S, '
    'so saturation drives it and darkness lowers it.';
comment on column public.mood_palettes.taxonomy is
    'The emotion family this mood belongs to in the standard taxonomies, so a row '
    'can be traced to a model instead of being a bare colour.';
comment on column public.mood_palettes.active is
    'False means the row is stored for completeness but must not be offered to a '
    'user or counted in an allocation.';
comment on column public.mood_palettes.evidence is
    'Short source codes for the row, expanded in design-notes/EMOTION-PALETTE-RESEARCH.md.';

-- The entry-level check from version 1 allowed six keys. The palette now holds
-- nine, so widen the check to the same nine: it still catches typos, and an
-- inactive mood can be written later without another migration.
alter table public.diary_entries drop constraint if exists diary_entries_mood_check;
alter table public.diary_entries
    add constraint diary_entries_mood_check
    check (mood is null or mood in (
        'rain', 'warmth', 'wins', 'growth', 'empty', 'conflict',
        'fear', 'surprise', 'disgust'
    ));

-- ---------------------------------------------------------------------------
-- 2. Version 2 rows
-- ---------------------------------------------------------------------------
-- Six active moods: the diary's own vocabulary.
-- Three inactive: Plutchik's remaining primaries.
-- weight 0 keeps an inactive row out of the allocator even if a query forgets
-- to filter on active.

insert into public.mood_palettes
    (version, mood, colour, shapes, weight, valence, arousal, taxonomy, active, evidence)
values
    (2, 'rain',     '#4a6478', array['band', 'torn', 'field'],    7,  0.315,  0.024, 'sadness',       true,  'V&M1994;Ekman1992;Jonauskaite2020'),
    (2, 'warmth',   '#d9bf9a', array['blob', 'field', 'twist'],   5,  0.602,  0.046, 'contentment',   true,  'V&M1994;Bar2006;Palmer2010'),
    (2, 'wins',     '#c88a1c', array['twist', 'blob', 'band'],    5,  0.474,  0.314, 'joy/pride',     true,  'V&M1994;Bar2006;Cowen2017'),
    (2, 'growth',   '#7fae5a', array['twist', 'field', 'band'],   5,  0.432,  0.044, 'anticipation',  true,  'V&M1994;Bar2006;Plutchik1980'),
    (2, 'empty',    '#c3b9a4', array['field', 'band', 'blob'],    4,  0.531, -0.095, 'neutral',       true,  'V&M1994;Russell1980'),
    (2, 'conflict', '#8a2b21', array['torn', 'shard', 'twist'],   4,  0.366,  0.264, 'anger',         true,  'V&M1994;Larson2007;Ekman1992'),
    (2, 'fear',     '#3a1f2b', array['shard', 'torn', 'band'],    0,  0.187,  0.128, 'fear',          false, 'Larson2007;Bar2006;Ekman1992'),
    (2, 'surprise', '#f5c518', array['shard', 'twist', 'blob'],   0,  0.566,  0.387, 'surprise',      false, 'V&M1994;Larson2007;Ekman1992'),
    (2, 'disgust',  '#6f6a2e', array['torn', 'band', 'field'],    0,  0.303,  0.153, 'disgust',       false, 'V&M1994;Bar2006;Ekman1992')
on conflict (version, mood) do update set
    colour   = excluded.colour,
    shapes   = excluded.shapes,
    weight   = excluded.weight,
    valence  = excluded.valence,
    arousal  = excluded.arousal,
    taxonomy = excluded.taxonomy,
    active   = excluded.active,
    evidence = excluded.evidence;

-- Version 1 rows keep their old columns null; fill the taxonomy so an old row is
-- still readable, without touching its colour or shapes.
update public.mood_palettes set taxonomy = 'sadness'      where version = 1 and mood = 'rain'     and taxonomy is null;
update public.mood_palettes set taxonomy = 'contentment'  where version = 1 and mood = 'warmth'   and taxonomy is null;
update public.mood_palettes set taxonomy = 'joy/pride'    where version = 1 and mood = 'wins'     and taxonomy is null;
update public.mood_palettes set taxonomy = 'anticipation' where version = 1 and mood = 'growth'   and taxonomy is null;
update public.mood_palettes set taxonomy = 'neutral'      where version = 1 and mood = 'empty'    and taxonomy is null;
update public.mood_palettes set taxonomy = 'anger'        where version = 1 and mood = 'conflict' and taxonomy is null;

-- ---------------------------------------------------------------------------
-- 3. Reading the current palette
-- ---------------------------------------------------------------------------
-- The app should not hardcode a version number. Read this view instead, so a
-- later palette migration takes effect without a deploy.

create or replace view public.current_mood_palettes as
    select p.*
    from public.mood_palettes p
    where p.version = (select max(version) from public.mood_palettes);

comment on view public.current_mood_palettes is
    'The newest palette version. Filter on active for the moods a user may pick.';

grant select on public.current_mood_palettes to authenticated;
revoke all on public.current_mood_palettes from anon;
