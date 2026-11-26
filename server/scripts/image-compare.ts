/**
 * Render the same mixture in both area modes, so the choice can be seen as well
 * as measured.
 *
 * Run: bun run scripts/image-compare.ts [seed]
 */
import { join } from "path";
import { PAPER_JPEG_BASE64 } from "../src/lib/image/paper.data";
import { writeFileSync } from "fs";
import { render } from "../src/lib/image/render";
import type { MixEntry } from "../src/lib/image/types";

const seed = Number(process.argv[2] ?? 0);
const PAPER = Buffer.from(PAPER_JPEG_BASE64, "base64");
const OUT = join(import.meta.dir, "..", "..", "output", "mood-palette-check");

// Month one: 30 entries, weighted by how many days each emotion carried.
const MONTH1: MixEntry[] = [
  { mood: "sadness", intensity: 2, w: 7 },
  { mood: "trust", intensity: 1, w: 5 },
  { mood: "joy", intensity: 2, w: 5 },
  { mood: "anticipation", intensity: 2, w: 5 },
  { mood: "sadness", intensity: 1, w: 4 },
  { mood: "anger", intensity: 2, w: 4 },
];

for (const mode of ["solve", "scale"] as const) {
  const { buf, strokes, stats } = await render({
    mix: MONTH1,
    seed,
    width: 960,
    height: 540,
    paper: PAPER,
    areaMode: mode,
  });
  const file = join(OUT, `month1_${mode}_s${seed}.jpg`);
  writeFileSync(file, buf as Buffer);
  const worst = Math.max(...stats.moods.map((m) => Math.abs(m.areaShare / 0.55 - m.weight / 30)));
  console.log(
    `${mode}: strokes=${strokes} maxForm=${(stats.maxFormShare * 100).toFixed(1)}% ` +
      `coverage=${(stats.totalAreaShare * 100).toFixed(0)}% worstShareError=${(worst * 100).toFixed(1)}pp`,
  );
  console.log(`  ${file}`);
}
