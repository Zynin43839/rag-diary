# Emotion taxonomies, colour and shape: what the evidence supports

Research note for the mood-image generator. Written 14 November 2026.
Companion to `IMAGE-METHOD.md` (the pipeline) and
`server/migrations/2026-11-14_mood_palette_v2.sql` (the data).

---

## 0. The question, framed

Three questions were asked: how many emotions are there, how are they mapped to
colour, and how are they mapped to shape. The third has to be answered together
with the first, because a mapping needs a fixed set of categories to map from.

The framing matters, because the honest answer to "how many" is "it depends on
the model, and the models disagree by design". This note therefore does three
things: it states what each model gives, it states what the colour and shape
evidence actually measures, and it separates the part of our palette that is
**supported by evidence** from the part that is a **design decision**.

---

## 1. How many emotions

| Model | Count | What it is | Source |
| --- | --- | --- | --- |
| Ekman | 6 basic | anger, disgust, fear, happiness, sadness, surprise. Each is argued to have a distinct signal, physiology and antecedent | Ekman 1992 `10.1080/02699939208411068` |
| Ekman & Cordaro | 5-7 basic | Re-states the criteria a state must meet to count as basic, and loosens the list | Ekman & Cordaro 2011 `10.1177/1754073911410740` |
| Plutchik | 8 primary, 24 in the full wheel | Four bipolar pairs (joy-sadness, trust-disgust, fear-anger, surprise-anticipation) plus dyads such as love = joy + trust | Plutchik 1980 (book) |
| Russell | 2 dimensions | Valence and arousal as orthogonal axes; emotion labels occupy positions in that plane, commonly described as eight octants | Russell 1980 `10.1037/h0077714` |
| Scherer (Geneva Emotion Wheel) | A wheel of emotion families | Families arranged by valence and control, with intensity as distance from the centre | Scherer 2005 `10.1177/0539018405058216` |
| Cowen & Keltner | 27 | 2,185 short videos, 324,066 judgments, 34 candidate categories; 27 separable varieties, with fuzzy rather than discrete boundaries | Cowen & Keltner 2017 `10.1073/pnas.1702247114` |
| Barrett | 0 discrete categories | Emotion categories are constructed by the perceiver, not natural kinds; the brain predicts and categorises interoceptive signals | Barrett 2017 `10.1093/scan/nsw154` |

**Reading of the table.** The count is a modelling choice, not a fact about
nature. Six to eight is the range used when the categories must be shown to a
person as a choice; 27 is what appears when you let participants describe their
own experience without a fixed list; two is what appears when you ask what
dimensions organise the space. Barrett's account is the standing objection to
treating any of these lists as real divisions.

**Consequence for this project.** The app shows six buttons, so six is the right
*interface* number, and Ekman's six is the most cited six. But our six are not
Ekman's six: our vocabulary is rain (sadness), warmth (contentment), wins
(joy/pride), growth (anticipation), empty (neutral), conflict (anger/shame).
Three of Plutchik's primaries are missing: fear, surprise, disgust.

---

## 2. What the colour evidence supports

### 2.1 Hue, saturation and brightness act on pleasure and arousal, measurably

Valdez & Mehrabian (1994) measured emotional reactions to colour chips using the
Pleasure-Arousal-Dominance model, and published regressions over standardised
brightness (B) and saturation (S):

```
Pleasure  = 0.69 B + 0.22 S
Arousal   = -0.31 B + 0.60 S
Dominance = -0.76 B + 0.32 S
```

Their hue findings, quoted from the abstract: blue, blue-green, green,
red-purple, purple and purple-blue were the most pleasant hues; yellow and
green-yellow the least pleasant; green-yellow, blue-green and green the most
arousing; purple-blue and yellow-red the least arousing.
`10.1037/0096-3445.123.4.394`, JEP: General 123(4), 394-409.

**This is the most useful result in the whole literature for us**, because it is
quantitative and because it says the *dimensions* carry the emotion, not the hue
name. It also contradicts a common assumption: at matched brightness and
saturation, yellow is among the **least** pleasant hues, not the most.

### 2.2 Colour-emotion associations are universal in pattern and local in detail

Jonauskaite et al. (2020) tested 4,598 participants in 30 nations speaking 22
native languages, pairing 20 emotion concepts with 12 colour terms. Pattern
similarity across nations averaged r = .88, and a machine-learning model still
found that nation predicted associations beyond the universal pattern, with
greater similarity between linguistically or geographically close nations.
`10.1177/0956797620948810`, Psychological Science 31(10), 1245-1260.

### 2.3 But individual colour-to-emotion specificity is weak

Fugate & Franco (2019) asked English speakers to pick up to three colours for
each emotion word. In study 1, four of ten emotions showed consistency and about
a third of the colours showed specificity, with low-to-moderate agreement, and
resampling suggested the effects would not replicate with confidence. In study
2, only two of twenty emotions showed consistency and three colours showed
specificity, and **no colour-emotion pairing was both specific and consistent**.
`10.3389/fpsyg.2019.00206`, Frontiers in Psychology 10:206.

### 2.4 Colour preference has an ecological basis

Palmer & Schloss (2010) show that colour preference tracks the average affective
valence of the objects associated with a colour: blues with clear skies and
clean water, browns with faeces and rotten food.
`10.1073/pnas.0906172107`, PNAS 107(19), 8877-8882.

Elliot & Maier (2014) review the field and note that colour carries meaning and
affects affect, cognition and behaviour, while the literature remains
methodologically uneven. `10.1146/annurev-psych-010213-115035`, Annual Review of
Psychology 65, 95-120.

### 2.5 What the colour evidence does not support

- **No universal hex value per emotion.** The evidence is about hue families and
  about brightness/saturation effects, not about specific values.
- **No one-to-one emotion-colour dictionary.** Fugate & Franco could not find a
  single pairing that was both consistent and specific across participants.
- **No culture-free mapping.** Jonauskaite's local modulation is a measured
  effect, not a caveat.
- **Plutchik's coloured wheel is a design convention.** The wheel's colours are
  an illustration of the model, not a result of it. It is not evidence.

---

## 3. What the shape evidence supports

### 3.1 Curvature carries valence

Bar & Neta (2006) hypothesised that sharp transitions in contour convey threat
and trigger a negative bias; their results were consistent with it. The type of
contour, sharp-angled or curved, had a critical influence on attitude toward the
object. `10.1111/j.1467-9280.2006.01759.x`, Psychological Science 17(7), 645-648.

Larson, Aronoff & Steuer (2011) report that simple geometric shapes are
implicitly associated with affective value, i.e. the association is not a
deliberate inference. `10.1007/s11031-011-9249-2`, Motivation and Emotion 36,
404-413.

### 3.2 Angularity captures attention as threat

Larson, Aronoff & Stearns (2007) used a downward-pointing "V", the geometric
configuration of an angry face, in visual search. Downward V's were detected
faster, and in some cases more accurately, than identical shapes pointing
upward, and homogeneous fields of them slowed responses, suggesting difficulty
disengaging attention. `10.1037/1528-3542.7.3.526`, Emotion 7(3), 526-534.

### 3.3 Vertical position carries valence

Meier & Robinson (2004): positive words were evaluated faster in the up
position, negative words faster in the down position; positive evaluations
activated higher areas of visual space and negative evaluations lower areas.
`10.1111/j.0956-7976.2004.00659.x`, Psychological Science 15(4), 243-247.

### 3.4 What the shape evidence does not support

- **No shape-emotion dictionary.** The studies measure a bias (curved preferred,
  angular threatening, up positive), not a mapping from named emotions to named
  forms.
- **No arousal result as strong as the valence result.** Arousal in shape is
  inferred from edge count and elongation, which is our reasoning, not a measured
  finding.
- **Nothing about abstract compositions.** Every study uses single simple
  shapes. Our images are ten to twenty overlapping forms with a painterly pass,
  which no study covers.

---

## 4. What this means for the six grammars

The grammars we have are `blob`, `field`, `twist` (curved) and `torn`, `shard`,
`band` (angular or linear). The evidence gives two axes, so the mapping is built
on two axes and stated as a rule rather than as a lookup:

| Axis | Rule | Basis |
| --- | --- | --- |
| Valence | positive moods draw only curved grammars; negative moods draw at least two angular grammars | Bar & Neta 2006; Larson et al. 2007 |
| Arousal | higher arousal raises the share of angular and elongated grammars and lowers the share of `field` | Larson et al. 2007 (attention capture), V&M saturation term |
| Vertical | positive moods bias anchors upward, negative downward | Meier & Robinson 2004 |

The vertical rule is **not implemented**: anchors are shuffled by the seed, and
the seed must not carry meaning. It is recorded here as a known gap, not as a
feature.

---

## 5. The palette, computed

Using the V&M regressions with HSL lightness as a stand-in for Munsell brightness
and HSL saturation for chroma. This is an **approximation**: their measurement
used Munsell chips and standardised variables, so these numbers **order** colours
and are not measured V&M values. Script: `design-notes/score_palette.py` and
`score_variants.py`.

| Mood | Taxonomy | Hex | Pleasure | Arousal | Intended position | Fits? |
| --- | --- | --- | --- | --- | --- | --- |
| rain | sadness | `#4a6478` | 0.315 | 0.024 | low P, low A | yes |
| conflict | anger | `#8a2b21` | 0.366 | 0.264 | low P, high A | yes |
| empty | neutral | `#c3b9a4` | 0.531 | -0.095 | mid P, lowest A | yes |
| warmth | contentment | `#d9bf9a` | 0.602 | 0.046 | high P, low A | yes |
| wins | joy, pride | `#c88a1c` | 0.474 | 0.314 | high P, high A | yes |
| growth | anticipation | `#7fae5a` | 0.432 | 0.044 | mid P, low-mid A | yes, after change |
| fear | fear | `#3a1f2b` | 0.187 | 0.128 | lowest P, high A | partly |
| surprise | surprise | `#f5c518` | 0.566 | 0.387 | mid P, highest A | yes |
| disgust | disgust | `#6f6a2e` | 0.303 | 0.153 | low P, mid A | yes |

**Two findings from the arithmetic.**

1. **Growth was in the wrong quadrant.** The month-one green `#5e8547` scored
   P = 0.343, A = 0.058: dark and desaturated, which is the sadness quadrant, not
   the growth quadrant. Raised to `#7fae5a` (P = 0.432, A = 0.044). The original
   colour stays in the record as palette version 1.
2. **Sadness and anger are separated by arousal, not by pleasure.** Both are dark
   (L = 0.38 and 0.34) so both sit low on pleasure, and their P values are close
   (0.315 vs 0.366). What separates them is saturation: the blue is desaturated
   (S = 0.24), the red is saturated (S = 0.61), and V&M's arousal term is
   dominated by saturation. This is consistent with the model, not a defect.

**Fear does not fit cleanly.** Under V&M, darkness lowers arousal, so a near-black
fear colour scores A = 0.128 while anger scores 0.264. Fear's high arousal comes
from the situation, not from the colour. This is why fear is stored inactive.

---

## 6. Decisions

| # | Decision | Why |
| --- | --- | --- |
| 1 | Keep six active moods | The diary counts six, the UI shows six, and Ekman's six is the most cited six. Changing the count is a product decision, not a research one |
| 2 | Store the taxonomy label and the two coordinates per mood | Makes each row traceable to a model instead of being a bare colour |
| 3 | Add fear, surprise, disgust as **inactive** rows with weight 0 | Plutchik's eight primaries are then complete, and the allocator ignores the inactive rows |
| 4 | Re-derive the shape families from the valence/arousal rule | The first mapping put `shard` on wins, which the curvature evidence contradicts |
| 5 | Change growth from `#5e8547` to `#7fae5a` | It was in the sadness quadrant |
| 6 | Keep version 1 rows, write version 2 | Our own rule: any change to colour or shape bumps the version |
| 7 | Do not implement the vertical-position bias yet | It would put meaning into the seed, which the seed must not carry |

### 6.1 Shape families per mood (version 2)

| Mood | Families | Reason |
| --- | --- | --- |
| rain | `band`, `torn`, `field` | low energy (field), horizontal streaks (band), damage (torn) |
| warmth | `blob`, `field`, `twist` | all curved, all soft: positive, low arousal |
| wins | `twist`, `blob`, `band` | curved, dynamic: positive, high arousal |
| growth | `twist`, `field`, `band` | curved, forward-moving: positive, low-mid arousal |
| empty | `field`, `band`, `blob` | lowest arousal: the mass dominates |
| conflict | `torn`, `shard`, `twist` | angular, plus one arc to hold them together |
| fear | `shard`, `torn`, `band` | all angular, all high-attention |
| surprise | `shard`, `twist`, `blob` | a burst plus curves: high arousal, neutral valence |
| disgust | `torn`, `band`, `field` | angular with a dull mass: low approach |

### 6.2 The honest limit of this table

With six grammars, six moods cannot have disjoint three-family sets: there are
only 20 ways to choose three from six, and each family would have to appear in
three moods on average. Overlap is therefore structural, and **the moods are
separated mainly by colour and by how many forms each gets, not by shape
vocabulary**. If that turns out to be too little, the fix is to add grammars, not
to re-shuffle the table: each new grammar adds 805 forms to the 4,830-form
library (161 families x 5 variants), and requires a matching draw function.

### 6.3 What the render check actually showed

Six moods x three seeds were rendered with the palette above, after fixing the
single-mood composition (see below). Contact sheet:
`output/mood-palette-check/contact_sheet.jpg`.

| Question | Answer |
| --- | --- |
| Do the six moods read as six different pictures? | **By colour, yes.** Blue, beige, amber, green, grey and dark red are unmistakable at a glance. |
| Does the shape vocabulary separate them? | **Only on the valence axis.** `conflict` reads sharper and more jagged than `warmth`, which is what Bar & Neta (2006) and Larson et al. (2007) predict. Arousal does not show: `wins` and `growth` have the same visual energy. |
| Are any two moods too close? | **warmth vs empty.** `#d9bf9a` and `#c3b9a4` are 35 and 41 degrees of hue and both low saturation. They are distinguishable side by side and probably not in isolation. |
| Is the composition stable across seeds? | Yes, after the fixes below. Before them, one seed in three filled the whole canvas. |

**Three renderer defects the check found.** None of them are palette problems.
All three were fixed first in the test renderer, then carried into
`server/src/lib/image/render.ts` (15 Nov), where the area rule replaced the
post-hoc normalisation described below.

1. **Density.** Ten to twenty forms at radius 120-460 cover the canvas several
   times over, so two seeds in three came out as one flat mass. Fixed by
   normalising: scale every radius by `min(1, sqrt(1.15 * W * H / sum(pi r^2)))`.
2. **Alpha.** Three offset copies at 0.58-0.86 each made every form opaque, so
   overlap was invisible. Lowered to 0.34-0.56.
3. **`torn` was a sea urchin.** Jitter of -0.24 to +0.30 r produced spikes that
   read as a nameable symbol, which the method forbids. Clamped to -0.12 to
   +0.14 r.

**One thing the check could not test.** The month image draws six moods at once,
so its placement uses six fixed anchors. A single-mood entry image needs a
different rule: the test renderer spreads forms over a jittered 3x3 grid and lets
about a third overlap an existing form. That rule is now part of the method, not
an implementation detail, because with one anchor the picture collapses.

### 6.4 Version 3: eight groups, three levels, and mixtures

Version 2 stored one colour per mood, which cannot express what an entry is: a
day, or a minute, holds several emotions at once and each has a strength. Version
3 replaces it with a wheel of **8 groups x 3 intensity levels = 24 states**, each
holding a **pool of 5 colours** the seed draws from.

The model is an **adaptation inspired by Plutchik's wheel**, not a claim about the
structure of emotion. The 8-group x 3-ring layout follows Plutchik (1980 chapter,
`10.1016/b978-0-12-558701-3.50007-7`; 2001, `10.1511/2001.28.344`), but the level
names are ours (**weak / moderate / strong**) because the primary figures could
not be opened to verify the conventional terms.

**How the colours were computed.** Not by solving the Valdez & Mehrabian
equations for a target pleasure/arousal pair: that was tried first and pushed
saturation to the limit, producing neon (`#47ff75`, `#06deff`). Instead each
state gets a lightness/saturation envelope, the colour is computed from it, and
the achieved P/A is measured:

| group | hue | arousal 1 -> 2 -> 3 | pleasure 1 -> 2 -> 3 |
| --- | --- | --- | --- |
| anger | 4 | -0.05 -> +0.05 -> +0.22 | 0.49 -> 0.40 -> 0.33 |
| fear | 285 | -0.06 -> +0.04 -> +0.22 | 0.49 -> 0.40 -> 0.34 |
| disgust | 78 | -0.06 -> +0.03 -> +0.21 | 0.52 -> 0.42 -> 0.36 |
| sadness | 218 | -0.06 -> +0.04 -> +0.21 | 0.50 -> 0.41 -> 0.35 |
| joy | 52 | -0.09 -> -0.04 -> +0.13 | 0.60 -> 0.61 -> 0.53 |
| trust | 135 | -0.07 -> -0.01 -> +0.16 | 0.55 -> 0.55 -> 0.47 |
| anticipation | 24 | -0.08 -> -0.02 -> +0.15 | 0.58 -> 0.58 -> 0.50 |
| surprise | 188 | -0.07 -> -0.00 -> +0.15 | 0.59 -> 0.54 -> 0.52 |

Two checks pass for every group: arousal rises with intensity, and at every
level the negative groups sit below the positive ones on pleasure.

**The one compromise, stated plainly.** Strong positive emotions cannot be both
bright and vivid: the V&M plane makes brightness the pleasure term and saturation
the arousal term, so a colour high on both needs extreme values. Level 3 for
positive groups therefore sits at mid lightness (0.54-0.60) rather than at the
top, which costs a little pleasure (0.61 -> 0.53 for joy) and buys the contrast a
painting needs. Bright-yellow-on-cream was tried and looked washed out.

**Mixtures.** An entry stores up to three states with weights:

```json
[{"mood":"sadness","intensity":2,"w":0.45},
 {"mood":"anger","intensity":3,"w":0.30},
 {"mood":"trust","intensity":1,"w":0.25}]
```

The allocator splits the 10-20 forms by weight, each form takes a colour from its
own state's pool, and the three translucent copies per form (alpha 0.34-0.56)
make overlapping colours mix on the canvas. `output/mood-palette-check/mixes_contact_sheet.jpg`
shows three mixtures x two seeds.

**What the mixture renders showed.** Two of the three mixtures read well. The
light-positive mixture (joy / surprise / anticipation) is soft: a pale yellow on
cream paper has little value contrast, so the forms are faint. That is a property
of the palette, not a bug, and the options are a darker paper for light mixtures
or accepting a quieter picture.

---

## 7. Source log

| # | Reference | DOI | DOI resolves | Quartile | Type | Retracted | Checked | OA | Local file |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Ekman 1992, Cognition and Emotion 6(3), 169-200 | `10.1080/02699939208411068` | yes, redirects to tandfonline | UNVERIFIED | primary | no (Crossref update flag) | 14 Nov 2026 | no | - |
| 2 | Ekman & Cordaro 2011, Emotion Review 3(4), 364-370 | `10.1177/1754073911410740` | yes, redirects to sagepub | UNVERIFIED | review | no | 14 Nov 2026 | no | - |
| 3 | Plutchik 1980, *Emotion: A psychoevolutionary synthesis* (book) | none | n/a | n/a | book | n/a | 14 Nov 2026 | no | - |
| 4 | Russell 1980, JPSP 39(6), 1161-1178 | `10.1037/h0077714` | yes, redirects to doi.apa.org | UNVERIFIED | primary | no | 14 Nov 2026 | no | - |
| 5 | Scherer 2005, Social Science Information 44(4), 695-729 | `10.1177/0539018405058216` | yes, redirects to sagepub | UNVERIFIED | primary | no | 14 Nov 2026 | no | - |
| 6 | Cowen & Keltner 2017, PNAS 114(38), E7900-E7909 | `10.1073/pnas.1702247114` | yes, redirects to pnas.org | UNVERIFIED | primary | no | 14 Nov 2026 | yes (PMC5617253) | - |
| 7 | Barrett 2017, SCAN 12(1), 1-23 | `10.1093/scan/nsw154` | yes, redirects to academic.oup.com | UNVERIFIED | review | no | 14 Nov 2026 | yes | - |
| 8 | Valdez & Mehrabian 1994, JEP: General 123(4), 394-409 | `10.1037/0096-3445.123.4.394` | yes, redirects to doi.apa.org | UNVERIFIED | primary | no | 14 Nov 2026 | no | - |
| 9 | Jonauskaite et al. 2020, Psychological Science 31(10), 1245-1260 | `10.1177/0956797620948810` | yes, redirects to sagepub | UNVERIFIED | primary | no | 14 Nov 2026 | yes | - |
| 10 | Fugate & Franco 2019, Frontiers in Psychology 10:206 | `10.3389/fpsyg.2019.00206` | yes, 200 | UNVERIFIED | primary | no | 14 Nov 2026 | yes | - |
| 11 | Palmer & Schloss 2010, PNAS 107(19), 8877-8882 | `10.1073/pnas.0906172107` | yes, redirects to pnas.org | UNVERIFIED | primary | no | 14 Nov 2026 | no | - |
| 12 | Elliot & Maier 2014, Annual Review of Psychology 65, 95-120 | `10.1146/annurev-psych-010213-115035` | yes, redirects to annualreviews.org | UNVERIFIED | review | no | 14 Nov 2026 | no | - |
| 13 | Bar & Neta 2006, Psychological Science 17(7), 645-648 | `10.1111/j.1467-9280.2006.01759.x` | yes, redirects to sagepub | UNVERIFIED | primary | no | 14 Nov 2026 | no | - |
| 14 | Larson, Aronoff & Steuer 2011, Motivation and Emotion 36, 404-413 | `10.1007/s11031-011-9249-2` | yes, 200 | UNVERIFIED | primary | no | 14 Nov 2026 | yes | - |
| 15 | Larson, Aronoff & Stearns 2007, Emotion 7(3), 526-534 | `10.1037/1528-3542.7.3.526` | yes, redirects to doi.apa.org | UNVERIFIED | primary | no | 14 Nov 2026 | no | - |
| 16 | Meier & Robinson 2004, Psychological Science 15(4), 243-247 | `10.1111/j.0956-7976.2004.00659.x` | yes, redirects to sagepub | UNVERIFIED | primary | no | 14 Nov 2026 | no | - |

**How the checks were made.** DOIs were resolved through `api.crossref.org`
(metadata: title, journal, year, authors, volume, pages) and then through
`https://doi.org/<doi>` (redirect target). Publisher landing pages return 403 to
automated clients (bot protection), so the title on the landing page could not be
read for most entries; the redirect host plus the Crossref record is what was
verified. Abstracts were read from OpenAlex and, for Cowen & Keltner, from PMC.
Retraction status was checked through the Crossref `update-to` / `updated-by`
fields, which is a proxy, not a Retraction Watch lookup.

**Quartile is UNVERIFIED for every row.** Scimago returns HTTP 403 to automated
requests, so the Q1-Q2 gate could not be applied. All 15 journals are standard
peer-reviewed outlets in psychology and neuroscience, but that is a description,
not a verified quartile. Treat every claim above as directional evidence.

---

## 8. Limitations

1. **The mapping is not derived from the literature; it is designed with the
   literature as a constraint.** No study maps named emotions to abstract forms.
2. **The pleasure and arousal numbers are approximations.** HSL is not Munsell,
   and the regressions were fitted on standardised variables.
3. **Culture is not modelled.** Our palette is a Western-leaning, muted,
   low-saturation set chosen for one person's diary. Jonauskaite's local
   modulation means a different audience would associate differently.
4. **Individual specificity is weak.** Fugate & Franco found no pairing that was
   both consistent and specific, so a user may not read the intended emotion from
   the colour at all.
5. **The shape rule is about single shapes.** Compositions of 10-20 overlapping
   forms with a painterly pass have no evidence behind them at all.
6. **Three inactive moods are untested.** fear, surprise and disgust have never
   been rendered.
