# Image generation method — emotion-driven abstract painting

Status: working, verified by rendering. Last updated 14 November 2026.

This document is the canonical specification for turning a month of diary entries
into one abstract painting. It exists so the method survives a context
compaction and can be reimplemented inside RAG-Diary without re-deriving it.

Reference implementation: `films/diary-month2/index.html` in the `lemo-opuscar`
repository, theme `shapes`.

---

## 1. Pipeline

```
30 diary entries
      |
      v
[1] count the entries per emotion          -> 6 counts
      |
      v
[2] proportions = count / 30                -> area share per emotion
      |
      v
[3] shuffle 6 anchor points by seed         -> where each emotion sits
      |
      v
[4] allocate 10-20 forms by proportion      -> how many forms per emotion
      |
      v
[5] pick forms from a 4,830-form library    -> the shapes
      |
      v
[6] place them: one large field, the rest overlapping
      |
      v
[7] paint each form as 3 offset gradient copies
      |
      v
[8] repaint the whole image with Hertzmann painterly rendering
      |
      v
1920x1080 JPEG
```

---

## 2. Stage 1 — emotion extraction

Each diary entry is assigned to exactly one emotion. The assignment is a reading
task, not a keyword match: the emotion is what the entry is about, not which
words it contains.

Month 1 (15 Oct – 13 Nov 2026) produced:

| Emotion | Colour | Days |
| --- | --- | --- |
| rain, late nights, the outage | `#4a6478` | 7 |
| quiet warmth (market, park, closing) | `#d9bf9a` | 5 |
| small wins | `#c88a1c` | 5 |
| growth (new leaf, teaching, the book) | `#5e8547` | 5 |
| empty days | `#c3b9a4` | 4 |
| conflict and shame | `#8a2b21` | 4 |

The colours are chosen once per month and must stay muted enough to mix without
turning to mud. They are not derived automatically; they are a design decision.

---

## 3. Stage 2 — proportions

`share_i = days_i / 30`

The proportion controls two things: how many forms the emotion gets, and
implicitly how much area it covers.

---

## 4. Stage 3 — anchors

Six fixed positions on a 1920x1080 canvas:

```
(500, 380)  (980, 240)  (1450, 380)
(1250, 720) (1000, 880) (1740, 900)
```

They are shuffled by the seed and then jittered by Â±150 x and Â±130 y. Shuffling
is essential: with fixed anchors every placement method paints the same six
zones and all images look alike.

---

## 5. Stage 4 — how many forms

```
N = 10 + floor(rnd() * 11)        // 10 to 20 inclusive
```

Allocation uses the largest-remainder method so the counts sum to exactly N:

```
raw_i   = N * days_i / 30
base_i  = floor(raw_i)
left    = N - sum(base_i)
give one extra to the emotions with the largest fractional part
```

The dominant emotion (the largest count) is pulled out first and painted as the
one large field; the rest are shuffled for z-order.

---

## 6. Stage 5 — the form library

The library is **4,830 forms** = 161 parameter families x 6 grammars x 5
variants. It now lives in the database (`shape_families`, `shape_grammars`,
`render_config.variants_per_pair`), not in a loop in the renderer.

> **Correction, 15 November 2026.** Earlier versions of this section said
> "4,025 forms = 6 grammars x 161 parameter families x 25 variants". That
> multiplies to 24,150, not 4,025, and the code never produced it: the old loop
> walked 4,025 indices across 6 grammars, which is 966 (grammar, family) pairs
> with 4-5 variants each. 4,025 is 161 x 25, one grammar's worth. The number is
> now derived from the rows and equals 4,830.

| Grammar | What it is |
| --- | --- |
| `blob` | polar noise, 5-9 lobes, low roughness |
| `torn` | 75-100 vertices, each radius jittered independently — a torn edge, not a star |
| `shard` | irregular polygon, 5-9 vertices, radius 0.45-1.0 (never regular) |
| `band` | elongated form with two sine-modulated long edges |
| `twist` | thick mass following an arc, width 0.55-0.9 r |
| `field` | very low frequency polar noise — a large soft mass |

**Shapes that were removed and must not come back:** star, ring, capsule,
crescent, teardrop, polygon. A shape you can name in one word is a symbol, and
symbols read as illustration, not abstraction.

Each form carries: `kind`, `n` (5-9), `rough` (0.05-0.34), `aspect` (0.32-0.91),
`bend` (0.15-0.69), and a unique outline seed.

---

## 7. Stage 6 — placement

```
dominant form:   r = 640 + rnd() * 220, at its own anchor
every other form: r = 150 + pow(rnd(), 1.6) * 300
                  with probability 0.72: place it against an already drawn form,
                    distance = (r_drawn + r_new) * rnd(0.30, 0.70)
                  otherwise: near its own anchor, gaussian * 0.30 (x), 0.26 (y)
```

The forced overlap is what stops the result looking like objects on paper. The
power law on the radius is what gives a scale hierarchy.

---

## 8. Stage 7 — drawing a form

Each form is filled three times with small offsets, so its edge is never crisp:

```
for k in 0..2:
    jitter position by Â±2.5% of r
    scale by 1 + rnd(-0.035, 0.05)
    rebuild the path with seed + k*17
    fill with a linear gradient from rgba(colour, base*0.72) to rgba(colour, base)
    fill rule: evenodd
base = 0.58 + rnd() * 0.28
```

The gradient matters: a flat fill gives the painterly pass nothing to find, so
the result stays graphic.

---

## 9. Stage 8 — painterly rendering

Algorithm: Hertzmann, *Painterly Rendering with Curved Brush Strokes of Multiple
Sizes*, SIGGRAPH 1998. Reference implementation `hertzmann/painterJava` (MIT).

Three layers, coarse to fine:

| Layer | Brush radius | Threshold | Min / max stroke |
| --- | --- | --- | --- |
| 1 | 30 | 120 | 8 / 16 |
| 2 | 14 | 80 | 6 / 13 |
| 3 | 6 | 55 | 4 / 10 |

For each layer:

1. Blur the source with `blur(radius * 0.45)` to make the reference.
2. Walk a grid of `round(radius * 1.15)`.
3. At each cell, average the per-pixel channel difference between reference and
   canvas. If it exceeds the threshold, paint a stroke.
4. A stroke starts at the cell centre with the reference colour there, then
   steps `radius` at a time **perpendicular to the image gradient**, so it
   follows the iso-colour contour.
5. In a flat area (gradient magnitude < 1.2) continue in the previous direction;
   if this is the first step, take the direction of a low-frequency noise field
   — **never a random angle**, or flat areas fill with starbursts.
6. Stop when the reference colour differs from the stroke colour by more than 90
   (sum of absolute channel differences). This is why strokes never wander into
   another colour field.
7. Draw the stroke as a tapered polygon with bristle sub-strokes (`mk` / `drawS`
   from the watercolour engine), profile `brush`, roughness 0.4, alpha 0.94,
   bristles `clamp(round(radius / 4), 2, 7)`.

After the layers: multiply a paper grain, then a radial vignette at 0.18.

---

## 10. Seeds

`?seed=N` accepts any integer. The seed drives the anchor shuffle, the form
selection, the sizes, the positions and the stroke order, so distinct integers
produce distinct images.

Verified: seeds `0`, `4321` and `9999` produced three different files
(MD5 `FCE70105…`, `C305AFFB…`, `A6C3E29E…`).

Documented usable range: **0 – 9999**. Any integer works; the range is a
convention so that a stored seed can be replayed.

---

## 11. Licensing

| Component | Licence | Obligation |
| --- | --- | --- |
| The Hertzmann algorithm | published paper | none — algorithms are not copyrightable |
| `hertzmann/painterJava` | MIT | keep the notice if code is copied; this implementation is a rewrite |
| `g-harel/blobs` | MIT | reference only, not imported |
| `canvas-sketch` | MIT | reference only |
| This scene's code | project's own | none |

No GPL or AGPL dependency is used. `hydra-synth` (AGPL-3.0) must not be
introduced.

---

## 12. Porting into RAG-Diary

The renderer needs a canvas and, for the painterly pass, `getImageData`. Two
viable shapes:

### A. Pre-render a library of images (recommended)

Generate N images offline for each emotion combination, store them as static
files, and let the app pick one by tag and mood. Runtime cost is zero, no
headless browser on the server, and it works when the AI image API is down
(which is the current state of `/ai/imagine`).

### B. Render on demand on the server

Call the same code from the Elysia server. It needs Node plus a headless
Chromium, adds roughly 3 seconds per image, and does not fit comfortably in a
Vercel serverless function. Only worth it if the image must reflect the exact
entry.

**Measured alternative (14 Nov 2026): `skia-canvas` 4.0.0, MIT, replaces
Chromium entirely.** A smoke test of everything this scene uses passed 9/9:
`fillRect`, `roundRect`, `ellipse`, `fill("evenodd")`, `createLinearGradient`,
`getImageData`, `ctx.filter = "blur()"` (verified to actually change pixels,
sum of channel deltas 292,362), and `toBuffer("image/jpeg")`. Note the JPEG
quality is 0.0–1.0, not 0–100.

Timing at 1920x1080 on the development machine:

| Operation | Time |
| --- | --- |
| fill the canvas | 0.4 ms |
| draw 30 organic forms | 5.5 ms |
| `getImageData` (8.3 MB) | 221 ms |
| 14,000 tapered stroke polygons | 87 ms |
| JPEG encode | 226 ms |
| PNG encode | 260 ms |
| RSS after the run | 178 MB |

The painterly pass needs one `getImageData` per layer, so a realistic end-to-end
figure is **1.0–1.8 s**, not 3 s. Installed size is **29 MB**, of which 28.7 MB
is the native binary (`@skia-canvas/win32-x64`; Linux installs
`@skia-canvas/linux-x64`). That is well inside Vercel's 250 MB bundle limit.

**End-to-end run of the real scene on skia-canvas (14 Nov 2026, seed 0).**
The port works: same composition, 8,999 strokes, 314 KB JPEG. It is **not
pixel-identical** to the Chromium render (mean absolute channel difference 6.0,
3.7% of pixels differ by more than 32), because `ctx.filter` blur is implemented
differently and that changes where strokes are placed. Visually the two are the
same picture.

Measured time, which contradicts the estimate above and supersedes it:

| Layer | Strokes added | Time |
| --- | --- | --- |
| r=30 | 1,575 | 0.8 s |
| r=14 | 1,408 | 4.5 s |
| r=6 | 6,016 | 1.6 s |
| total | 8,999 | **13.5 s** |

The synthetic benchmark above (0.5 s) did not include the per-cell error loops,
which dominate. The real cost is the error test and the Sobel gradient, not the
drawing. So on-demand rendering needs either caching (render once per seed, store
the file) or optimisation of the hot loop before it is usable per request.

**Verified on Vercel (14 Nov 2026).** A test project `skia-vercel` was deployed
and the real scene ran there:

| Test | Result |
| --- | --- |
| Native binary loads | yes — `linux`, `x64`, Node v26.13.1 |
| `/api/ping` (canvas + roundRect + filter + getImageData + jpeg) | 200, 95 ms |
| `/api/render?seed=0` (full scene) | 200, **3,931 ms** server-side |
| `/api/render?seed=1` warm | 200, **3,176 ms** then **2,966 ms** |
| Layer times (seed 1, warm) | 334 / 880 / 558 ms |
| Output | 9,070 strokes, 324 KB JPEG, composition matches the Chromium render |

**Vercel is about 4.5x faster than the development machine** (3.0 s vs 13.5 s),
almost certainly Node v26 versus Node v22. The 13.5 s figure should not be used
for capacity planning.

Two deployment facts learned the hard way:

- **`paper.jpg` must be declared** in `vercel.json` as
  `"includeFiles": "api/paper.jpg"`. The bundler traces JavaScript requires and
  does not pick up a JPEG that is only read at runtime; without it the function
  throws `paper.jpg not found`.
- **Returning the image inside a JSON envelope is wasteful.** Base64 turns a
  324 KB JPEG into a 432 KB response and adds roughly 1.5 s of wall time. A
  production endpoint should answer with `content-type: image/jpeg` and a
  `Cache-Control` header instead.

Still unverified: cold-start cost with a cold container (the 95 ms ping may have
been a warm instance), and behaviour under concurrent requests.

### C. Port the drawing to the browser

The form library and the placement code are plain Canvas 2D and run in the
browser as-is. The painterly pass needs `getImageData`, which is also available,
but at 1920x1080 it takes a few seconds on a laptop — acceptable only if done
once and cached.

The existing fallback (`frontend/src/lib/mood-card.ts`, an 800x600 SVG card)
already draws on the device and costs nothing; option C would be its upgrade
path, not a replacement for option A.

---

## 13. Confirmed architecture (14 November 2026)

Decisions taken after the deployment tests. This section supersedes any
contradicting note above.

| # | Decision | Choice |
| --- | --- | --- |
| 1 | Who assigns the emotion | **Gemini suggests, the user can override** |
| 2 | Where the recipe lives | **Supabase database** (`jsonb`), not Storage |
| 3 | Seed formula | **D1b: `hash(id, mood, reroll)`** |
| 4 | Seed variety | four extra dimensions (below) |
| 5 | What is stored | **the plan (JSON), never the rendered image** |
| 6 | Temporary image cache | **IndexedDB in the browser** |
| 7 | Rate limit | reuse the existing limiter, **5 renders per minute per user** |
| 8 | Rendered images on the server | **none** |

### 13.1 Why D1b and not D1a

`D1a = hash(id, mood)` would return the identical image every time the generate
button is pressed, so the button would do nothing after the first press.
`D1b = hash(id, mood, reroll)` increments a counter on each press, so every
press produces a new painting, and storing the counter keeps old paintings
reproducible.

Cost of the difference: one extra `int` column, and one extra render per press.
1,000 entries at a 20% re-roll rate is 1,200 renders instead of 1,000, which is
0.83 GB-hours versus 1.0 GB-hours on Vercel. The cost is not the deciding
factor; the user experience is.

### 13.2 Seed dimensions

The seed drives composition only. It must never drive colour or shape family,
because those carry the meaning.

| Dimension | Range |
| --- | --- |
| anchor shuffle | full |
| number of forms N | 10–20 |
| which form inside the mood's shape families | full |
| size distribution exponent | 1.2–2.2 |
| rotation and aspect bias | Â±25% |
| stroke density (layer thresholds) | Â±20% |
| paper grain seed | full |

### 13.3 Data model

```sql
create table mood_palettes (
  version  int  not null,
  mood     text not null,
  colour   text not null,
  shapes   text[] not null,
  weight   int  not null,
  primary key (version, mood)
);

alter table diary_entries
  add column mood            text,
  add column image_seed      int,
  add column image_reroll    int  default 0,
  add column palette_version int  default 1,
  add column image_plan      jsonb;
```

`jsonb`, not `pgvector`. pgvector stores float arrays for nearest-neighbour
search over embeddings; a plan is structured JSON. The project already uses
pgvector for entry embeddings, which is a separate concern.

### 13.4 Plan format

The plan is everything the renderer needs. Storing it means the expensive
derivation is done once and rendering afterwards takes about 0.6 s instead of
3 s.

```json
{
  "v": 1,
  "palette": 1,
  "seed": 4821,
  "forms": [
    { "kind": "field", "r": 742, "x": 612, "y": 388, "col": "#4a6478", "a": 0.71, "fam": 12, "var": 3 },
    { "kind": "torn",  "r": 233, "x": 902, "y": 515, "col": "#c88a1c", "a": 0.64, "fam": 41, "var": 17 }
  ],
  "strokes": { "layers": [30, 14, 6], "density": 0.94 }
}
```

`v` is the plan format version. A renderer must accept every version it claims
to support, or refuse clearly.

### 13.5 Flow

```
write an entry
    |
    +-- Gemini suggests a mood (if Gemini is down, the user picks from six)
    |
    +-- user presses "generate"
    |       reroll += 1
    |       seed = hash(id, mood, reroll)
    |       read the palette row (version, mood) -> colour + shape families
    |       derive the plan -> render (3 s) -> show
    |       cache the JPEG in IndexedDB, keyed by hash(plan)
    |
    +-- user presses "save"
            write mood, image_seed, image_reroll, palette_version, image_plan
```

Nothing is written to the database until the user saves. Twenty presses cost
twenty renders of CPU and zero bytes of storage.

### 13.6 Gemini fallback

If Gemini is unavailable, do **not** guess a mood. Show the six buttons with no
suggestion and let the user choose. Guessing would silently change the seed,
because the seed is a function of the mood, and the painting would change
without the user asking.

If the user does not choose, reuse that user's most recent mood.

### 13.7 Consequences to design around

- The entry list must **not** render paintings. Thirty entries at 3 s each is
  90 seconds of CPU. The list keeps the existing SVG mood card.
- The plan carries its own colours, so a later palette change does not repaint
  saved entries. To repaint them, bump `palette_version` and regenerate.
- IndexedDB can be cleared by the browser; the plan in the database is the
  source of truth, so nothing is lost.

### 13.8 Runtime verification (14 November 2026)

| Question | Result |
| --- | --- |
| Does `skia-canvas` 4.0.0 load under Bun 1.3.14 (win32-x64)? | Yes. No rebuild, no flag. |
| Does every drawing call the scene needs work? | Yes, 10/10: fillRect, roundRect, ellipse, evenodd fill, `ctx.filter` blur, gradient, getImageData, blur actually changes pixels, `loadImage` of paper.jpg (1920x1080), `toBuffer` jpeg. |
| Is the output the same as the Node render? | Yes. Same seed, same 8,999 strokes, MAE 0.0000, max channel difference 1, 99.9994% of pixels identical. |
| Is the speed the same? | Yes, within noise: 12.9 s on Bun, 12.5 s on Node 22, on this machine. The Vercel figure of ~3.0 s is the one to plan with. |
| `toBuffer` quality | Must be 0.0-1.0. `quality: 92` throws on both runtimes; `quality: 0.92` works. |

Still unverified: Bun on the Vercel Linux runtime, and peak memory under
concurrent renders. Neither can be measured from this machine.

### 13.9 Single-mood composition

The month image draws six moods at once, so its placement uses six anchors. An
entry image has **one** mood, and the six-anchor rule collapses: every form lands
on the same point and the picture becomes one blob. The rule now implemented in
`server/src/lib/image/render.ts`:

1. **Nine anchors** on a jittered 3x3 grid: x across 0.172-0.828 W, y across
   0.194-0.805 H, jitter ±110 x and ±90 y.
2. **Counts from the weights** (largest remainder), 10-20 forms in total.
3. **Radii from the target area**, not from a random size:
   `target_i = (w_i / sum w) * coverage_target * W * H`, split into `n_i` parts
   with a lognormal spread (sigma 0.35), then `r = sqrt(part / pi)`.
   This is what keeps the painted share equal to the weight.
4. **Cap the painted form, not the centre radius.** Each form is drawn three
   times at up to 1.05 scale, so the cap is
   `max_form_share / 1.05^2`; overflow is handed to the forms that still have
   room.
5. **Two thirds get a free anchor**, one third overlaps an existing form at
   `(p.r + r) * 0.45..0.85`, so the mass still reads as one painted field.
6. **Alpha 0.34-0.56** per copy. Higher values make every form opaque and hide
   the overlap.
7. **`torn` jitter -0.12 to +0.14 r.** At ±0.30 r it draws spikes and reads as a
   sea urchin, which is a nameable symbol.

Measured with `server/scripts/image-harness.ts` (24 mixtures x 50 seeds):
share error 0.0 pp, spread across seeds 0.0 pp, largest painted form 9.1%,
coverage 55%. The alternative `scale` mode, which draws first and scales after,
misses the share by up to 9.7 pp and is kept only as a comparison.

**What the pixels say, and one honest limit.** `coverage_target` is the sum of
the form areas, not the painted union: with overlap, the union is only about 30%
of the canvas. And the *visible* share of each emotion drifts from its weight,
because whichever form is drawn last sits on top. Measured with
`server/scripts/image-visible.ts` (mask render, exact colour counting, 5 seeds):

| Mix | Geometric share error | Visible share error |
| --- | --- | --- |
| single emotion | 0.0 pp | 0.0 pp |
| two emotions | 0.0 pp | up to 20 pp |

Painting in a proportional (stratified) order instead of mixture order cut the
worst case from 24 pp to 20 pp, but it cannot go much lower with 10-20 forms:
the top layer is a small sample, so the composition of the top few forms varies
by roughly the hypergeometric spread. Getting visible share to within 5 pp needs
60+ forms, which changes the look to confetti. The claim "the painting encodes
the diary's proportions" is therefore exact for painted area and approximate
(±20 pp) for visible area.

The numbers above were found by rendering, not by reasoning: see
`design-notes/EMOTION-PALETTE-RESEARCH.md` §6.3.

### 13.10 Mixtures and palette version 3

An entry is not one emotion. It stores up to three states with weights
(`mood_mix`), and the renderer splits the forms between them.

| Step | Rule |
| --- | --- |
| State | `(mood, intensity)` from `mood_states`; 8 groups x 3 levels, each with its own name (annoyance / anger / rage) |
| Colour | each form draws one colour from that state's pool of five |
| Count | the allocator splits 10-20 forms by the weights |
| Area | `render_config.area_mode = solve`: radii come from the target area |
| Shapes | from the group only, not the level |
| Library | 161 families x 6 grammars x 5 variants = 4,830, derived from the rows |
| Order | forms are painted in a proportional (stratified) order, not mixture order, so no emotion gets the whole top layer |
| Mixing | three translucent copies per form (alpha 0.34-0.56) so overlapping colours blend |
| Contrast | a light mixture (joy, trust, anticipation) sits close to the paper value and reads faint; either darken the paper for those mixtures or accept a quieter picture |

Palette version 2 (one colour per mood) stays in the database for history and is
not read by the renderer. `current_mood_states` is the view to read.

### 13.11 Failure modes

Written before the API exists, so the endpoint is built around them rather than
discovering them in production.

| Failure | What happens now | What the API must do |
| --- | --- | --- |
| `paper.jpg` missing from the bundle | `loadImage` throws; the render rejects | Answer 500 with `code: image_render_failed`; do not send a partial or blank image. Vercel needs `includeFiles` for runtime assets, which is why the paper sits next to the function |
| Native module fails to load (skia-canvas on an unexpected platform) | The import throws at module load, so the route cannot start | Fail the health check at boot, not the first user request |
| Render exceeds the function time limit | The request is killed mid-paint; nothing is cached | Cap width by plan, keep `maxDuration` above the measured 4.1 s, and never queue renders inside a page load |
| Two requests for the same seed | Both paint, both produce the same bytes | Safe by design: the output is a pure function of (state, seed, config). Cache on `hash(plan)` |
| Memory: four canvases at 1920x1080 | Roughly 4 x 8 MB plus buffers | Measured peak is still missing (PEER_REVIEW #4); keep one render per request until it is measured |
| Palette or config changed under a saved plan | Saved plans keep their own colours | Render from the plan, never from the current palette row |
| Database unreachable | The renderer reads baked modules, so painting still works | Only the mood/seed lookup needs the database; cache it or fail the entry, not the paint |

### 13.12 The endpoint

`POST /notes/:id/image` in `server/src/modules/image/image.ts`.

| Input | Behaviour |
| --- | --- |
| `:id` | the entry; 404 when it does not exist or belongs to someone else (RLS does the filtering) |
| body `mix` | optional override, up to 3 emotions; weights are normalised |
| body `reroll` | optional counter, default 0; incrementing gives a new painting |
| no body | the stored `mood_mix`, else `mood` + `mood_intensity`, else 400 |

| Output | |
| --- | --- |
| 200 | `image/jpeg`, 960x540, plus `etag`, `x-image-seed`, `x-image-mix` |
| 304 | when `if-none-match` matches, so a repeat view costs no render |
| 400 | the entry has no mood yet |
| 404 | no such entry |
| 429 | the shared limiter, 5 renders per minute per user |
| 500 | `code: image_render_failed`; the paper texture is allowed to fail without failing the request |

Nothing is written to the database by this route. The browser keeps the bytes,
the entry keeps the mood and the seed, and the plan can be stored later when the
user saves.

---

## 14. Known limitations

- The painterly pass leaves the surface flat when the source has large areas of
  uniform colour. Lowering the thresholds or adding a fourth layer at r=3 fixes
  it at the cost of render time.
- `torn` with jitter above Â±0.30 r reads as a splash rather than a torn edge.
- The emotion-to-colour mapping is manual and per month. Two months with the same
  counts would produce the same image unless the palette differs.
- The renderer is deterministic by design: the same seed always gives the same
  image. Variation comes from the seed, not from run time.
