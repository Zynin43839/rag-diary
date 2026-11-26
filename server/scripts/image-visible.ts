/**
 * Visible-area measurement (E3): after the paint dries, how much of the canvas
 * does each emotion actually cover?
 *
 * The stats from `render` measure geometric area, which ignores overlap. This
 * script renders a mask instead: each emotion is painted as one flat opaque
 * colour, one copy, no painterly pass. Counting those colours gives the visible
 * area exactly, with no classification guesswork.
 *
 * Run: bun run scripts/image-visible.ts [--seeds 3]
 */
import { join } from "path";
import { PAPER_JPEG_BASE64 } from "../src/lib/image/paper.data";
import { render } from "../src/lib/image/render";
import { STATES } from "../src/lib/image/palette";
import type { MixEntry } from "../src/lib/image/types";

const argv = process.argv.slice(2);
const i = argv.indexOf("--seeds");
const SEEDS = i >= 0 && argv[i + 1] ? Number(argv[i + 1]) : 3;
const PAPER_PATH = Buffer.from(PAPER_JPEG_BASE64, "base64");

// Must match the MASK array in render.ts.
const MASK: [number, number, number][] = [
  [255, 0, 0],
  [0, 160, 0],
  [0, 0, 255],
  [200, 160, 0],
  [160, 0, 160],
  [0, 160, 160],
];

const MOODS = [...new Set(STATES.map((s) => s.mood))];
const GOLDEN: { name: string; mix: MixEntry[] }[] = [];
for (const mood of MOODS) GOLDEN.push({ name: `${mood}/2`, mix: [{ mood, intensity: 2, w: 1 }] });
for (let k = 0; k < MOODS.length; k++) {
  GOLDEN.push({
    name: `${MOODS[k]}/2 + ${MOODS[(k + 3) % 8]}/2`,
    mix: [
      { mood: MOODS[k], intensity: 2, w: 0.6 },
      { mood: MOODS[(k + 3) % 8], intensity: 2, w: 0.4 },
    ],
  });
}

console.log(`seeds=${SEEDS}  tolerance 22 pp  (exact mask counting)`);
console.log(`${"mixture".padEnd(30)} ${"worst error".padStart(11)} ${"painted".padStart(8)}`);

let worst = 0;
const rows: { name: string; err: number; painted: number }[] = [];

for (const g of GOLDEN) {
  const sumW = g.mix.reduce((a, m) => a + m.w, 0);
  let err = 0;
  let paintedShare = 0;

  for (let seed = 0; seed < SEEDS; seed++) {
    const { pixels } = await render({
      mix: g.mix,
      seed,
      width: 960,
      height: 540,
      paper: PAPER_PATH,
      maskMode: true,
    });
    if (!pixels) throw new Error("no pixels");

    const counts = new Map<number, number>();
    let painted = 0;
    for (let off = 0; off < pixels.length; off += 4) {
      for (let m = 0; m < MASK.length; m++) {
        const [r, gg, b] = MASK[m];
        if (pixels[off] === r && pixels[off + 1] === gg && pixels[off + 2] === b) {
          counts.set(m, (counts.get(m) ?? 0) + 1);
          painted++;
          break;
        }
      }
    }
    const total = 960 * 540;
    paintedShare += painted / total;
    for (let mi = 0; mi < g.mix.length; mi++) {
      const share = (counts.get(mi) ?? 0) / (painted || 1);
      err = Math.max(err, Math.abs(share - g.mix[mi].w / sumW));
    }
  }

  const row = { name: g.name, err: err * 100, painted: (paintedShare / SEEDS) * 100 };
  rows.push(row);
  worst = Math.max(worst, row.err);
  console.log(`${row.name.padEnd(30)} ${(row.err.toFixed(1) + " pp").padStart(11)} ${(row.painted.toFixed(0) + "%").padStart(8)}`);
}

console.log();
console.log(`worst visible-share error: ${worst.toFixed(1)} pp`);
const ok = worst <= 22;
console.log(`${ok ? "PASS" : "FAIL"}  T4 visible share within 22 pp`);
console.log(`RESULT: ${ok ? "PASS" : "FAIL"}`);
process.exit(ok ? 0 : 1);
