# Draw.io Diagram Protocol (universal, all projects)

Standard established 2026-10-24 while fixing 20+ Thai draw.io figures (RAG-Diary
project: d10/d11/d12/d13/d14 series). Applies to every .drawio figure in every
project. Read this BEFORE patching or building any diagram.

## Source of truth
- The MD document is the anchor; the .drawio file must carry the same strings.
- To VERIFY a string/geometry, never trust a rendered PNG alone. Dump the XML
  (`value=`, `source/target`, `mxGeometry`) with a small Python regex script and
  read the attributes. Rendered output can look garbled (mojibake, blur) while
  the file is 100% correct — judge strings from XML first, layout from PNG.

## Never do
- NEVER run `python -c` with nested quotes for XML work. Write a .py file into
  the OS temp dir, then run it.
- NEVER edit XML with straight-line string replace on attributes; always allow
  `\s*` between attributes in regex patches.
- NEVER judge Thai text correctness from a PNG. Fonts blur; check via XML dump.
- NEVER trust that an exported PNG is freshly rendered for the current .drawio
  — draw.io caching/overwrite traps make stale images look correct. Probe
  freshness (PIL: rightmost-ink probe, file LastWriteTime) after every export.

## Node geometry rules
1. Node height/width must fit the LONGEST Thai label it carries. Thai strings
   run wide; measure with ~6.5 px per character at fontSize 13, ~8-9 px at
   fontSize 15, then add 20-30% headroom. Wrap only by explicit `<br>`.
2. Every Thai label gets `fontFamily=Leelawadee UI` (or the project's standard
   Thai font). Wrong/absent font = garbage-stacked glyphs in PNG rendering.
3. Ellipse/plane anchors are misleading: exitX/exitY map onto the shape's own
   bounding box including curved corners — a corner fraction on an ellipse
   lands on a curve. Prefer left/right/top/bottom edge midpoints or explicit
   values chosen so the arrow leaves AWAY from the box, and route the first
   waypoint at the side, not the corner.

## Edge routing rules
1. Set exitX/exitY/entryX/entryY/exitDx/exitDy/entryDx/entryDy explicitly on
   EVERY edge. Auto-routing inside a dense graph produces overlapping lanes
   and unreadable label stacks.
2. Plan a per-edge channel/band: each edge keeps a horizontal or vertical
   corridor of its own (a y-band or x-line spacing of >= 8-12 px). Forking and
   merging points on a shared boundary keep >= 10 px apart.
3. Line-line crossings are tolerated only when brief and sparse (1-2 points,
   plain cross, no label near the knot). Label-label overlap and label-on-box
   overlap are NEVER acceptable.
4. A label sitting ON its own edge (edge's own labelBackgroundColor or BG
   behind the line segment of the same edge) is fine. A BG block that covers
   SOMEONE ELSE'S line is not.

## Label strategy
1. For long labels on short segments, or when the auto label position (middle
   of total path length) lands on a busy zone: detach the label into a plain
   text vertex floating next to the edge:
   `text;html=1;fontFamily=Cordia New;fontSize=13;align=center;fillColor=#fffdf8;strokeColor=none;`
   with id `lt-<edgeId>`. The edge itself then carries NO value.
2. Long Thai labels may be broken to two lines with `<br>` to halve width.
   Keep each floating box >= 4-6 px clear of other boxes, other lines, and
   other label boxes.
3. Whitish `fillColor` on labels reads as sticky-note style and improves
   legibility over busy corridors; plain `text;` with no fill is fine on empty
   background.

## Workflow (per figure)
1. Dump current XML (regex over `<mxCell ...>`). List nodes, edges, labels.
2. Decide: patch the file in place (small geometry fixes) or regenerate with a
   generator script when the layout needs a rebuild (preferred for dense ones:
   a rebuild script is idempotent, reviewable, and reuses the node/edge tables).
3. Apply the fix; re-dump XML to confirm both strings and geometry.
4. Export PNG with the CLI and READ the fresh PNG:
   `& "C:\Program Files\draw.io\draw.io.exe" --export --format png --scale 2 --border 0 --output <png> <drawio>`
5. Verify layout visually; for suspect zones take PIL crops and read them
   (same coordinates arithmetic as above).
6. Only then declare PASS. Then reflect any new rule learned back into THIS
   file and into the global AGENTS.md "Draw.io Diagram Protocol" section.

## Known traps
- `label` position of an orthogonal edge = middle of the FULL path length by
  default; on L-shaped or long detoured edges this never matches intuition —
  that is why floating labels exist.
- draw.io re-write may normalize your style tail; re-dump after edit, do not
  assume the file kept your exact attribute order.
- When the file was written by generator scripts, keep the generator as the
  single source of truth for content edits; layout-only fixes may still be
  patched directly.
