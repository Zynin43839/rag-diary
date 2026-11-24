-- Mood palette, version 4: twenty-four named states.
--
-- Version 3 had eight families x three intensity levels = 24 states, but the
-- states had no names, so the UI could only say "anger, level 2". Version 4 gives
-- each state its own name (annoyance / anger / rage), which is what makes the
-- count "24 emotions" rather than "8 emotions at 3 strengths".
--
-- The colours changed as well, to meet a separation rule that version 3 failed:
--
--   within a family, adjacent levels  >= deltaE 15
--   across families at level 2 and 3 >= deltaE 20
--   across families at level 1       >= deltaE 15
--
-- Level 1 is pale on purpose, and eight muted near-paper colours cannot all sit
-- 20 apart; the measured minimum is ~16, which is still a clear difference.
-- Levels 2 and 3 carry the family identity.
--
-- The names follow the conventional wheel labels. They are ours: the primary
-- figure could not be opened to verify the wording, and the wheel is used as
-- inspiration rather than as a citation (see EMOTION-PALETTE-RESEARCH.md §6.4).
--
-- Run after version 3:
--   cd server && bun run apply:schema migrations/2026-11-23_mood_states_v4.sql
--
-- Safe to run twice: every statement is guarded.

-- ---------------------------------------------------------------------------
-- 1. Names
-- ---------------------------------------------------------------------------

alter table public.mood_states add column if not exists name text;

comment on column public.mood_states.name is
    'The emotion this state is called. Eight families x three levels, each with '
    'its own word, so a user picks "annoyance" rather than "anger at level 1".';

-- ---------------------------------------------------------------------------
-- 2. Rows
-- ---------------------------------------------------------------------------

-- @@ROWS-BEGIN@@
insert into public.mood_states
    (version, mood, intensity, name, colours, shapes, valence, arousal, taxonomy, active, evidence)
values
    (4, 'anger', 1, 'annoyance', array['#b98783', '#c28e82', '#c78c8f', '#bd8687', '#c39890'], array['torn', 'shard', 'twist'], 0.513, -0.012, 'anger', true, 'wheel-inspired'),
    (4, 'anger', 2, 'anger', array['#905551', '#a05b4b', '#ad5256', '#985253', '#a66559'], array['torn', 'shard', 'twist'], 0.396, 0.045, 'anger', true, 'wheel-inspired'),
    (4, 'anger', 3, 'rage', array['#6a2a25', '#793120', '#89252a', '#732627', '#82382b'], array['torn', 'shard', 'twist'], 0.332, 0.221, 'anger', true, 'wheel-inspired'),
    (4, 'fear', 1, 'apprehension', array['#ae86bb', '#bb85c4', '#b490c9', '#ad8abf', '#bc94c5'], array['shard', 'torn', 'band'], 0.521, -0.015, 'fear', true, 'wheel-inspired'),
    (4, 'fear', 2, 'fear', array['#835393', '#974da3', '#8e55af', '#84549c', '#9b5da8'], array['shard', 'torn', 'band'], 0.403, 0.042, 'fear', true, 'wheel-inspired'),
    (4, 'fear', 3, 'terror', array['#5c266d', '#70227d', '#67268d', '#5c2777', '#772c86'], array['shard', 'torn', 'band'], 0.338, 0.217, 'fear', true, 'wheel-inspired'),
    (4, 'disgust', 1, 'boredom', array['#adbd89', '#acc589', '#c0ca93', '#b6c18d', '#b4c697'], array['torn', 'band', 'field'], 0.526, -0.019, 'disgust', true, 'wheel-inspired'),
    (4, 'disgust', 2, 'disgust', array['#829654', '#82a64e', '#a1b159', '#8f9f56', '#8da960'], array['torn', 'band', 'field'], 0.410, 0.040, 'disgust', true, 'wheel-inspired'),
    (4, 'disgust', 3, 'loathing', array['#5b7128', '#598123', '#7d9127', '#697b28', '#678a2e'], array['torn', 'band', 'field'], 0.346, 0.213, 'disgust', true, 'wheel-inspired'),
    (4, 'sadness', 1, 'pensiveness', array['#899cbd', '#8998c5', '#93aeca', '#8da4c1', '#97a4c6'], array['band', 'torn', 'field'], 0.526, -0.019, 'sadness', true, 'wheel-inspired'),
    (4, 'sadness', 2, 'sadness', array['#546d96', '#4e64a6', '#5983b1', '#56779f', '#6075a9'], array['band', 'torn', 'field'], 0.410, 0.040, 'sadness', true, 'wheel-inspired'),
    (4, 'sadness', 3, 'grief', array['#284371', '#233a81', '#275a91', '#284d7b', '#2e488a'], array['band', 'torn', 'field'], 0.346, 0.213, 'sadness', true, 'wheel-inspired'),
    (4, 'joy', 1, 'serenity', array['#e2dfca', '#e7e6cb', '#eae4d2', '#e5e0cd', '#e8e7d3'], array['twist', 'blob', 'band'], 0.663, -0.067, 'joy', true, 'wheel-inspired'),
    (4, 'joy', 2, 'joy', array['#cec58d', '#d5d48c', '#d8c896', '#d1c390', '#d5d299'], array['twist', 'blob', 'band'], 0.578, 0.041, 'joy', true, 'wheel-inspired'),
    (4, 'joy', 3, 'ecstasy', array['#d0bf4e', '#d8d64c', '#dab956', '#d3b751', '#d6cf5b'], array['twist', 'blob', 'band'], 0.535, 0.187, 'joy', true, 'wheel-inspired'),
    (4, 'trust', 1, 'acceptance', array['#afd4b9', '#afdabf', '#b6ddbb', '#b2d7b8', '#b9dac4'], array['blob', 'field', 'twist'], 0.608, -0.042, 'trust', true, 'wheel-inspired'),
    (4, 'trust', 2, 'trust', array['#70c285', '#6eca90', '#78cd83', '#73c581', '#7cc996'], array['blob', 'field', 'twist'], 0.522, 0.067, 'trust', true, 'wheel-inspired'),
    (4, 'trust', 3, 'admiration', array['#33c157', '#2dce68', '#35d34a', '#33c84c', '#3bcd6c'], array['blob', 'field', 'twist'], 0.479, 0.212, 'trust', true, 'wheel-inspired'),
    (4, 'anticipation', 1, 'interest', array['#cdb3a2', '#d3bba1', '#d6b5a8', '#d0b2a4', '#d3bfab'], array['twist', 'field', 'band'], 0.580, -0.030, 'anticipation', true, 'wheel-inspired'),
    (4, 'anticipation', 2, 'anticipation', array['#bc8662', '#c5945f', '#c88469', '#bf8165', '#c3976e'], array['twist', 'field', 'band'], 0.496, 0.079, 'anticipation', true, 'wheel-inspired'),
    (4, 'anticipation', 3, 'vigilance', array['#b1632f', '#be7629', '#c8582b', '#b85a2f', '#c27731'], array['twist', 'field', 'band'], 0.452, 0.225, 'anticipation', true, 'wheel-inspired'),
    (4, 'surprise', 1, 'distraction', array['#b5d4d9', '#b5d4de', '#bce1e1', '#b7dadb', '#bed8df'], array['shard', 'twist', 'blob'], 0.627, -0.035, 'surprise', true, 'wheel-inspired'),
    (4, 'surprise', 2, 'surprise', array['#7bb8c1', '#7ab5c9', '#83cbcd', '#7ec1c5', '#87bac9'], array['shard', 'twist', 'blob'], 0.529, 0.037, 'surprise', true, 'wheel-inspired'),
    (4, 'surprise', 3, 'amazement', array['#26a7ba', '#209dc7', '#22cfd2', '#25bac1', '#27a8cc'], array['shard', 'twist', 'blob'], 0.469, 0.273, 'surprise', true, 'wheel-inspired')
on conflict (version, mood, intensity) do update set
    name     = excluded.name,
    colours  = excluded.colours,
    shapes   = excluded.shapes,
    valence  = excluded.valence,
    arousal  = excluded.arousal,
    taxonomy = excluded.taxonomy,
    active   = excluded.active,
    evidence = excluded.evidence;
-- @@ROWS-END@@

-- ---------------------------------------------------------------------------
-- 3. Reading the current states
-- ---------------------------------------------------------------------------
-- current_mood_states already selects max(version), so it picks these rows up
-- without a change. This view is the named list a UI should show.

create or replace view public.current_mood_names as
    select mood, intensity, name, taxonomy, valence, arousal, colours, shapes
    from public.mood_states
    where version = (select max(version) from public.mood_states)
      and active
    order by taxonomy, intensity;

comment on view public.current_mood_names is
    'The named states a user may choose from: 24 rows for version 4.';

grant select on public.current_mood_names to authenticated;
revoke all on public.current_mood_names from anon;
