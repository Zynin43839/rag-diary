-- Shape library, as data.
--
-- Before this migration the library lived in the renderer as a loop:
--
--     for (let i = 0; i < 4025; i++) {
--       kind = KINDS[i % 6]; fam = floor(i / 6) % 161; ...
--     }
--
-- That produced 4,025 forms, and IMAGE-METHOD.md described it as
-- "6 grammars x 161 families x 25 variants", which multiplies to 24,150. The
-- description was wrong: the real structure is 966 (kind, family) pairs with
-- 4-5 variants each, because 4,025 = 161 x 25 is one grammar's worth, spread
-- across six.
--
-- This migration stores the truth instead: 161 families, 6 grammars, and a
-- variant count in render_config. The library size becomes
--
--     families x active grammars x variants_per_pair = 161 x 6 x 5 = 4,830
--
-- and the renderer derives it rather than hardcoding it.
--
-- Run after version 3 of the palette:
--   cd server && bun run apply:schema migrations/2026-11-15_shape_library.sql
--
-- Safe to run twice: every statement is guarded.

-- ---------------------------------------------------------------------------
-- 1. Grammars
-- ---------------------------------------------------------------------------
-- A grammar is a way of turning a parameter set into a closed path. Six of
-- them: blob, torn, shard, band, twist, field.

create table if not exists public.shape_grammars (
    version int     not null,
    kind    text    not null,
    active  boolean not null default true,
    primary key (version, kind)
);

comment on table public.shape_grammars is
    'The drawing grammars. A grammar plus a family plus a variant is one form.';

alter table public.shape_grammars enable row level security;
drop policy if exists "shape_grammars_read" on public.shape_grammars;
create policy "shape_grammars_read" on public.shape_grammars
    for select to authenticated using (true);
revoke all on public.shape_grammars from anon;
grant select on public.shape_grammars to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Families
-- ---------------------------------------------------------------------------
-- A family is one parameter set: how many lobes, how rough the edge, how
-- elongated, how bent. The values below are the formula the renderer used,
-- evaluated once and written down, so a single family can be edited later.

create table if not exists public.shape_families (
    version int          not null,
    family  int          not null,
    n       int          not null,
    rough   numeric(4,3) not null,
    aspect  numeric(4,3) not null,
    bend    numeric(4,3) not null,
    primary key (version, family),
    constraint shape_families_family_check check (family between 0 and 160),
    constraint shape_families_n_check check (n between 5 and 9)
);

comment on column public.shape_families.n is
    'Lobe or vertex count passed to the grammar.';
comment on column public.shape_families.rough is
    'Edge roughness. Above 0.30 a torn edge reads as a splash.';
comment on column public.shape_families.aspect is
    'Vertical squash. Below 0.32 a form reads as a line.';

alter table public.shape_families enable row level security;
drop policy if exists "shape_families_read" on public.shape_families;
create policy "shape_families_read" on public.shape_families
    for select to authenticated using (true);
revoke all on public.shape_families from anon;
grant select on public.shape_families to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Render config
-- ---------------------------------------------------------------------------
-- The numbers that decide how a painting is built. They are data so a change
-- does not need a deploy, and so the tests can assert against the same row the
-- renderer reads.

create table if not exists public.render_config (
    version          int          primary key,
    seed_space       int          not null,
    forms_min        int          not null,
    forms_max        int          not null,
    variants_per_pair int         not null,
    colours_per_state int         not null,
    area_mode        text         not null,
    max_form_share   numeric(4,3) not null,
    coverage_target  numeric(4,3) not null,
    min_anchor_dist  numeric(4,3) not null,
    active           boolean      not null default true,
    constraint render_config_area_mode_check check (area_mode in ('solve', 'scale')),
    constraint render_config_forms_check check (forms_min > 0 and forms_max >= forms_min),
    constraint render_config_variants_check check (variants_per_pair > 0)
);

comment on column public.render_config.seed_space is
    'How many seeds exist. The image seed is hash(entry, mood, reroll) mod this.';
comment on column public.render_config.area_mode is
    'solve: radii are computed from the target area. scale: draw first, then scale each emotion.';
comment on column public.render_config.max_form_share is
    'Largest single form as a fraction of the canvas. Without it one form takes a quarter.';

alter table public.render_config enable row level security;
drop policy if exists "render_config_read" on public.render_config;
create policy "render_config_read" on public.render_config
    for select to authenticated using (true);
revoke all on public.render_config from anon;
grant select on public.render_config to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Rows
-- ---------------------------------------------------------------------------

-- @@ROWS-BEGIN@@
insert into public.shape_grammars (version, kind, active) values
    (1, 'blob', true),
    (1, 'torn', true),
    (1, 'shard', true),
    (1, 'band', true),
    (1, 'twist', true),
    (1, 'field', true)
on conflict (version, kind) do update set active = excluded.active;

insert into public.shape_families (version, family, n, rough, aspect, bend) values
    (1, 0, 5, 0.050, 0.320, 0.150),
    (1, 1, 6, 0.120, 0.850, 0.380),
    (1, 2, 7, 0.190, 0.780, 0.610),
    (1, 3, 8, 0.260, 0.710, 0.290),
    (1, 4, 9, 0.330, 0.640, 0.520),
    (1, 5, 5, 0.100, 0.570, 0.200),
    (1, 6, 6, 0.170, 0.500, 0.430),
    (1, 7, 7, 0.240, 0.430, 0.660),
    (1, 8, 8, 0.310, 0.360, 0.340),
    (1, 9, 9, 0.080, 0.890, 0.570),
    (1, 10, 5, 0.150, 0.820, 0.250),
    (1, 11, 6, 0.220, 0.750, 0.480),
    (1, 12, 7, 0.290, 0.680, 0.160),
    (1, 13, 8, 0.060, 0.610, 0.390),
    (1, 14, 9, 0.130, 0.540, 0.620),
    (1, 15, 5, 0.200, 0.470, 0.300),
    (1, 16, 6, 0.270, 0.400, 0.530),
    (1, 17, 7, 0.340, 0.330, 0.210),
    (1, 18, 8, 0.110, 0.860, 0.440),
    (1, 19, 9, 0.180, 0.790, 0.670),
    (1, 20, 5, 0.250, 0.720, 0.350),
    (1, 21, 6, 0.320, 0.650, 0.580),
    (1, 22, 7, 0.090, 0.580, 0.260),
    (1, 23, 8, 0.160, 0.510, 0.490),
    (1, 24, 9, 0.230, 0.440, 0.170),
    (1, 25, 5, 0.300, 0.370, 0.400),
    (1, 26, 6, 0.070, 0.900, 0.630),
    (1, 27, 7, 0.140, 0.830, 0.310),
    (1, 28, 8, 0.210, 0.760, 0.540),
    (1, 29, 9, 0.280, 0.690, 0.220),
    (1, 30, 5, 0.050, 0.620, 0.450),
    (1, 31, 6, 0.120, 0.550, 0.680),
    (1, 32, 7, 0.190, 0.480, 0.360),
    (1, 33, 8, 0.260, 0.410, 0.590),
    (1, 34, 9, 0.330, 0.340, 0.270),
    (1, 35, 5, 0.100, 0.870, 0.500),
    (1, 36, 6, 0.170, 0.800, 0.180),
    (1, 37, 7, 0.240, 0.730, 0.410),
    (1, 38, 8, 0.310, 0.660, 0.640),
    (1, 39, 9, 0.080, 0.590, 0.320),
    (1, 40, 5, 0.150, 0.520, 0.550),
    (1, 41, 6, 0.220, 0.450, 0.230),
    (1, 42, 7, 0.290, 0.380, 0.460),
    (1, 43, 8, 0.060, 0.910, 0.690),
    (1, 44, 9, 0.130, 0.840, 0.370),
    (1, 45, 5, 0.200, 0.770, 0.600),
    (1, 46, 6, 0.270, 0.700, 0.280),
    (1, 47, 7, 0.340, 0.630, 0.510),
    (1, 48, 8, 0.110, 0.560, 0.190),
    (1, 49, 9, 0.180, 0.490, 0.420),
    (1, 50, 5, 0.250, 0.420, 0.650),
    (1, 51, 6, 0.320, 0.350, 0.330),
    (1, 52, 7, 0.090, 0.880, 0.560),
    (1, 53, 8, 0.160, 0.810, 0.240),
    (1, 54, 9, 0.230, 0.740, 0.470),
    (1, 55, 5, 0.300, 0.670, 0.150),
    (1, 56, 6, 0.070, 0.600, 0.380),
    (1, 57, 7, 0.140, 0.530, 0.610),
    (1, 58, 8, 0.210, 0.460, 0.290),
    (1, 59, 9, 0.280, 0.390, 0.520),
    (1, 60, 5, 0.050, 0.320, 0.200),
    (1, 61, 6, 0.120, 0.850, 0.430),
    (1, 62, 7, 0.190, 0.780, 0.660),
    (1, 63, 8, 0.260, 0.710, 0.340),
    (1, 64, 9, 0.330, 0.640, 0.570),
    (1, 65, 5, 0.100, 0.570, 0.250),
    (1, 66, 6, 0.170, 0.500, 0.480),
    (1, 67, 7, 0.240, 0.430, 0.160),
    (1, 68, 8, 0.310, 0.360, 0.390),
    (1, 69, 9, 0.080, 0.890, 0.620),
    (1, 70, 5, 0.150, 0.820, 0.300),
    (1, 71, 6, 0.220, 0.750, 0.530),
    (1, 72, 7, 0.290, 0.680, 0.210),
    (1, 73, 8, 0.060, 0.610, 0.440),
    (1, 74, 9, 0.130, 0.540, 0.670),
    (1, 75, 5, 0.200, 0.470, 0.350),
    (1, 76, 6, 0.270, 0.400, 0.580),
    (1, 77, 7, 0.340, 0.330, 0.260),
    (1, 78, 8, 0.110, 0.860, 0.490),
    (1, 79, 9, 0.180, 0.790, 0.170),
    (1, 80, 5, 0.250, 0.720, 0.400),
    (1, 81, 6, 0.320, 0.650, 0.630),
    (1, 82, 7, 0.090, 0.580, 0.310),
    (1, 83, 8, 0.160, 0.510, 0.540),
    (1, 84, 9, 0.230, 0.440, 0.220),
    (1, 85, 5, 0.300, 0.370, 0.450),
    (1, 86, 6, 0.070, 0.900, 0.680),
    (1, 87, 7, 0.140, 0.830, 0.360),
    (1, 88, 8, 0.210, 0.760, 0.590),
    (1, 89, 9, 0.280, 0.690, 0.270),
    (1, 90, 5, 0.050, 0.620, 0.500),
    (1, 91, 6, 0.120, 0.550, 0.180),
    (1, 92, 7, 0.190, 0.480, 0.410),
    (1, 93, 8, 0.260, 0.410, 0.640),
    (1, 94, 9, 0.330, 0.340, 0.320),
    (1, 95, 5, 0.100, 0.870, 0.550),
    (1, 96, 6, 0.170, 0.800, 0.230),
    (1, 97, 7, 0.240, 0.730, 0.460),
    (1, 98, 8, 0.310, 0.660, 0.690),
    (1, 99, 9, 0.080, 0.590, 0.370),
    (1, 100, 5, 0.150, 0.520, 0.600),
    (1, 101, 6, 0.220, 0.450, 0.280),
    (1, 102, 7, 0.290, 0.380, 0.510),
    (1, 103, 8, 0.060, 0.910, 0.190),
    (1, 104, 9, 0.130, 0.840, 0.420),
    (1, 105, 5, 0.200, 0.770, 0.650),
    (1, 106, 6, 0.270, 0.700, 0.330),
    (1, 107, 7, 0.340, 0.630, 0.560),
    (1, 108, 8, 0.110, 0.560, 0.240),
    (1, 109, 9, 0.180, 0.490, 0.470),
    (1, 110, 5, 0.250, 0.420, 0.150),
    (1, 111, 6, 0.320, 0.350, 0.380),
    (1, 112, 7, 0.090, 0.880, 0.610),
    (1, 113, 8, 0.160, 0.810, 0.290),
    (1, 114, 9, 0.230, 0.740, 0.520),
    (1, 115, 5, 0.300, 0.670, 0.200),
    (1, 116, 6, 0.070, 0.600, 0.430),
    (1, 117, 7, 0.140, 0.530, 0.660),
    (1, 118, 8, 0.210, 0.460, 0.340),
    (1, 119, 9, 0.280, 0.390, 0.570),
    (1, 120, 5, 0.050, 0.320, 0.250),
    (1, 121, 6, 0.120, 0.850, 0.480),
    (1, 122, 7, 0.190, 0.780, 0.160),
    (1, 123, 8, 0.260, 0.710, 0.390),
    (1, 124, 9, 0.330, 0.640, 0.620),
    (1, 125, 5, 0.100, 0.570, 0.300),
    (1, 126, 6, 0.170, 0.500, 0.530),
    (1, 127, 7, 0.240, 0.430, 0.210),
    (1, 128, 8, 0.310, 0.360, 0.440),
    (1, 129, 9, 0.080, 0.890, 0.670),
    (1, 130, 5, 0.150, 0.820, 0.350),
    (1, 131, 6, 0.220, 0.750, 0.580),
    (1, 132, 7, 0.290, 0.680, 0.260),
    (1, 133, 8, 0.060, 0.610, 0.490),
    (1, 134, 9, 0.130, 0.540, 0.170),
    (1, 135, 5, 0.200, 0.470, 0.400),
    (1, 136, 6, 0.270, 0.400, 0.630),
    (1, 137, 7, 0.340, 0.330, 0.310),
    (1, 138, 8, 0.110, 0.860, 0.540),
    (1, 139, 9, 0.180, 0.790, 0.220),
    (1, 140, 5, 0.250, 0.720, 0.450),
    (1, 141, 6, 0.320, 0.650, 0.680),
    (1, 142, 7, 0.090, 0.580, 0.360),
    (1, 143, 8, 0.160, 0.510, 0.590),
    (1, 144, 9, 0.230, 0.440, 0.270),
    (1, 145, 5, 0.300, 0.370, 0.500),
    (1, 146, 6, 0.070, 0.900, 0.180),
    (1, 147, 7, 0.140, 0.830, 0.410),
    (1, 148, 8, 0.210, 0.760, 0.640),
    (1, 149, 9, 0.280, 0.690, 0.320),
    (1, 150, 5, 0.050, 0.620, 0.550),
    (1, 151, 6, 0.120, 0.550, 0.230),
    (1, 152, 7, 0.190, 0.480, 0.460),
    (1, 153, 8, 0.260, 0.410, 0.690),
    (1, 154, 9, 0.330, 0.340, 0.370),
    (1, 155, 5, 0.100, 0.870, 0.600),
    (1, 156, 6, 0.170, 0.800, 0.280),
    (1, 157, 7, 0.240, 0.730, 0.510),
    (1, 158, 8, 0.310, 0.660, 0.190),
    (1, 159, 9, 0.080, 0.590, 0.420),
    (1, 160, 5, 0.150, 0.520, 0.650)
on conflict (version, family) do update set
    n = excluded.n, rough = excluded.rough,
    aspect = excluded.aspect, bend = excluded.bend;

insert into public.render_config
    (version, seed_space, forms_min, forms_max, variants_per_pair,
     colours_per_state, area_mode, max_form_share, coverage_target,
     min_anchor_dist, active)
values
    (1, 10000, 10, 20, 5, 5, 'solve', 0.100, 0.550, 0.180, true)
on conflict (version) do update set
    seed_space = excluded.seed_space,
    forms_min = excluded.forms_min,
    forms_max = excluded.forms_max,
    variants_per_pair = excluded.variants_per_pair,
    colours_per_state = excluded.colours_per_state,
    area_mode = excluded.area_mode,
    max_form_share = excluded.max_form_share,
    coverage_target = excluded.coverage_target,
    min_anchor_dist = excluded.min_anchor_dist,
    active = excluded.active;
-- @@ROWS-END@@

-- ---------------------------------------------------------------------------
-- 5. Reading the current library
-- ---------------------------------------------------------------------------

drop view if exists public.current_shape_library;
create view public.current_shape_library as
    select
        c.version,
        (select count(*) from public.shape_families f where f.version = c.version) as families,
        (select count(*) from public.shape_grammars g where g.version = c.version and g.active) as grammars,
        c.variants_per_pair,
        (select count(*) from public.shape_families f where f.version = c.version)
          * (select count(*) from public.shape_grammars g where g.version = c.version and g.active)
          * c.variants_per_pair as forms
    from public.render_config c
    where c.version = (select max(version) from public.render_config);

comment on view public.current_shape_library is
    'Library size derived from the rows: families x active grammars x variants. '
    'Use it instead of hardcoding 4,025 or 4,830 anywhere.';

grant select on public.current_shape_library to authenticated;
revoke all on public.current_shape_library from anon;

create or replace view public.current_render_config as
    select * from public.render_config
    where version = (select max(version) from public.render_config);

grant select on public.current_render_config to authenticated;
revoke all on public.current_render_config from anon;
