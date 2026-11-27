-- Palette version 5: contrast against the paper, and a quieter disgust.
--
-- Closes PEER_REVIEW 16 (a pale mixture on cream paper read as stains: joy sat 1-4 L*
-- from the paper) and 17 (fear purple beside disgust green read as poisonous).
-- The colours below are generated from design-notes/palette_v4_pools.json by
-- design-notes/retune_light_pools.py; the renderer's module is generated from the same
-- file by design-notes/emit_render_modules.py, so both carry one set of numbers.
--
-- Version 3 and 4 were both marked active, which no query noticed because nothing reads
-- this table at runtime. This migration leaves exactly one active version.

begin;

delete from public.mood_states where version = 5;

insert into public.mood_states
  (version, mood, intensity, name, colours, shapes, valence, arousal, taxonomy, active, evidence)
select
  5, m.mood, m.intensity, m.name, v.colours, m.shapes, v.valence, v.arousal, m.taxonomy, true, m.evidence
from public.mood_states m
join (values
  ('anger', 1, array['#b98783', '#c28e82', '#c78c8f', '#bd8687', '#c39890']::text[], 0.513, -0.012),
  ('anger', 2, array['#905551', '#a05b4b', '#ad5256', '#985253', '#a66559']::text[], 0.396, 0.045),
  ('anger', 3, array['#6a2a25', '#793120', '#89252a', '#732627', '#82382b']::text[], 0.332, 0.221),
  ('anticipation', 1, array['#cdb3a2', '#d3bba1', '#bc8570', '#b68872', '#b08c67']::text[], 0.51, 0.003),
  ('anticipation', 2, array['#bc8662', '#c5945f', '#c78165', '#c18469', '#bb8859']::text[], 0.488, 0.084),
  ('anticipation', 3, array['#b1632f', '#be7629', '#d97851', '#d37c53', '#cd8039']::text[], 0.489, 0.208),
  ('disgust', 1, array['#adbd89', '#a5bd91', '#7d8f56', '#7e8f5d', '#78915f']::text[], 0.422, -0.022),
  ('disgust', 2, array['#829654', '#779a5a', '#7c8f53', '#7f905e', '#77915e']::text[], 0.374, 0.004),
  ('disgust', 3, array['#5b7128', '#4e7430', '#718b3a', '#738c42', '#688f44']::text[], 0.341, 0.129),
  ('fear', 1, array['#ae86bb', '#bb85c4', '#b490c9', '#ad8abf', '#bc94c5']::text[], 0.521, -0.015),
  ('fear', 2, array['#835393', '#974da3', '#8e55af', '#84549c', '#9b5da8']::text[], 0.403, 0.042),
  ('fear', 3, array['#5c266d', '#70227d', '#67268d', '#5c2777', '#772c86']::text[], 0.338, 0.217),
  ('joy', 1, array['#e2dfca', '#e7e6cb', '#a7904e', '#a29154', '#999550']::text[], 0.502, 0.006),
  ('joy', 2, array['#cec58d', '#d5d48c', '#a9903f', '#a69145', '#9a963f']::text[], 0.469, 0.09),
  ('joy', 3, array['#d0bf4e', '#d8d64c', '#b18e27', '#ac902b', '#9c9627']::text[], 0.461, 0.221),
  ('sadness', 1, array['#899cbd', '#8998c5', '#93aeca', '#8da4c1', '#97a4c6']::text[], 0.526, -0.019),
  ('sadness', 2, array['#546d96', '#4e64a6', '#5983b1', '#56779f', '#6075a9']::text[], 0.41, 0.04),
  ('sadness', 3, array['#284371', '#233a81', '#275a91', '#284d7b', '#2e488a']::text[], 0.346, 0.213),
  ('surprise', 1, array['#b5d4d9', '#b5d4de', '#47a0a0', '#509fa1', '#599cad']::text[], 0.493, 0.025),
  ('surprise', 2, array['#7bb8c1', '#7ab5c9', '#419fa2', '#4a9ea4', '#539cb1']::text[], 0.455, 0.07),
  ('surprise', 3, array['#26a7ba', '#209dc7', '#1ba2a5', '#20a1a8', '#259fc0']::text[], 0.443, 0.284),
  ('trust', 1, array['#afd4b9', '#afdabf', '#4ca457', '#54a261', '#55a26f']::text[], 0.483, 0.016),
  ('trust', 2, array['#70c285', '#6eca90', '#3da64b', '#44a455', '#44a464']::text[], 0.449, 0.1),
  ('trust', 3, array['#33c157', '#2dce68', '#25a936', '#2ba840', '#2ba754']::text[], 0.438, 0.229)
) as v(mood, intensity, colours, valence, arousal)
  on m.mood = v.mood and m.intensity = v.intensity
where m.version = 4;

update public.mood_states set active = false where version in (3, 4) and active = true;

commit;
