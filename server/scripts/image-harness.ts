/**
 * Composition harness: does the painting follow the weights, and is it balanced?
 *
 * Runs the renderer with statsOnly, so no pixels are produced and hundreds of
 * seeds are cheap. Every check prints a number, so a failure says how far off it
 * is rather than just "fail".
 *
 * Run: bun run scripts/image-harness.ts [--seeds N] [--mode solve|scale]
 */
import { join } from "path";
import { PAPER_JPEG_BASE64 } from "../src/lib/image/paper.data";
import { render, LIBRARY_SIZE } from "../src/lib/image/render";
import { CONFIG } from "../src/lib/image/shapes";
import { STATES } from "../src/lib/image/palette";
import { deltaE76 } from "../src/lib/image/colour";
import type { MixEntry } from "../src/lib/image/types";

const argv = process.argv.slice(2);
const arg = (name: string, fallback: string): string => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};

const SEEDS = Number(arg("seeds", "50"));
const MODE = arg("mode", CONFIG.areaMode) as "solve" | "scale";
const PAPER = Buffer.from(PAPER_JPEG_BASE64, "base64");

const MOODS = [...new Set(STATES.map((s) => s.mood))];

/** 24 mixtures: 8 single, 8 pairs, 8 triples. */
const GOLDEN: { name: string; mix: MixEntry[] }[] = [];
for (const mood of MOODS) {
  GOLDEN.push({ name: `${mood}/2`, mix: [{ mood, intensity: 2, w: 1 }] });
}
for (let i = 0; i < MOODS.length; i++) {
  const a = MOODS[i];
  const b = MOODS[(i + 3) % MOODS.length];
  GOLDEN.push({
    name: `${a}/2 + ${b}/2`,
    mix: [{ mood: a, intensity: 2, w: 0.6 }, { mood: b, intensity: 2, w: 0.4 }],
  });
}
for (let i = 0; i < MOODS.length; i++) {
  const a = MOODS[i];
  const b = MOODS[(i + 2) % MOODS.length];
  const c = MOODS[(i + 5) % MOODS.length];
  GOLDEN.push({
    name: `${a}/2 + ${b}/1 + ${c}/3`,
    mix: [
      { mood: a, intensity: 2, w: 0.45 },
      { mood: b, intensity: 1, w: 0.3 },
      { mood: c, intensity: 3, w: 0.25 },
    ],
  });
}

type Row = {
  name: string;
  maxDev: number;
  spread: number;
  maxForm: number;
  coverage: number;
  comDev: number;
  minQuad: number;
  maxEmpty: number;
  maxClipped: number;
};

const rows: Row[] = [];

for (const g of GOLDEN) {
  const sumW = g.mix.reduce((a, m) => a + m.w, 0);
  const perMood = new Map<string, number[]>();
  let maxForm = 0;
  let coverage = 0;
  let comDev = 0;
  let minQuad = 1;
  let maxEmpty = 0;
  let maxClipped = 0;

  for (let seed = 0; seed < SEEDS; seed++) {
    const { stats } = await render({
      mix: g.mix,
      seed,
      width: 960,
      height: 540,
      paper: PAPER,
      statsOnly: true,
      areaMode: MODE,
    });
    maxForm = Math.max(maxForm, stats.maxFormShare);
    coverage += stats.totalAreaShare;
    comDev = Math.max(comDev, Math.abs(stats.centreOfMass.x - 0.5), Math.abs(stats.centreOfMass.y - 0.5));
    minQuad = Math.min(minQuad, ...stats.quadrantShare);
    maxEmpty = Math.max(maxEmpty, stats.largestEmpty);
    maxClipped = Math.max(maxClipped, stats.edgeClipped);
    for (const m of stats.moods) {
      const arr = perMood.get(m.key) ?? [];
      arr.push(m.areaShare);
      perMood.set(m.key, arr);
    }
  }

  let maxDev = 0;
  let spread = 0;
  for (const m of g.mix) {
    const key = `${m.mood}/${m.intensity}`;
    const arr = perMood.get(key) ?? [];
    if (!arr.length) continue;
    const want = (m.w / sumW) * CONFIG.coverageTarget;
    const sorted = [...arr].sort((a, b) => a - b);
    for (const v of arr) maxDev = Math.max(maxDev, Math.abs(v - want));
    spread = Math.max(spread, sorted[Math.floor(sorted.length * 0.95)] - sorted[Math.floor(sorted.length * 0.05)]);
  }

  rows.push({
    name: g.name,
    maxDev: maxDev * 100,
    spread: spread * 100,
    maxForm: maxForm * 100,
    coverage: (coverage / SEEDS) * 100,
    comDev: comDev * 100,
    minQuad: minQuad * 100,
    maxEmpty: maxEmpty * 100,
    maxClipped: maxClipped * 100,
  });
}

const pad = (s: string, n: number): string => s.padEnd(n);
console.log(`mode=${MODE} seeds=${SEEDS} library=${LIBRARY_SIZE} states=${STATES.length}`);
console.log(
  `${pad("mixture", 30)} ${pad("dev", 6)} ${pad("spread", 8)} ${pad("form", 6)} ${pad("cov", 5)} ${pad("CoM", 6)} ${pad("minQ", 6)} ${pad("empty", 7)} ${pad("clip", 6)}`,
);
for (const r of rows) {
  console.log(
    `${pad(r.name, 30)} ${pad(r.maxDev.toFixed(1), 6)} ${pad(r.spread.toFixed(1), 8)} ${pad(r.maxForm.toFixed(1), 6)} ${pad(r.coverage.toFixed(0), 5)} ${pad(r.comDev.toFixed(1), 6)} ${pad(r.minQuad.toFixed(1), 6)} ${pad(r.maxEmpty.toFixed(1), 7)} ${pad(r.maxClipped.toFixed(0), 6)}`,
  );
}

const worst = (f: (r: Row) => number): number => Math.max(...rows.map(f));
const mean = (f: (r: Row) => number): number => rows.reduce((a, r) => a + f(r), 0) / rows.length;

// --- colour separation (T22-T25) -------------------------------------------
const FAMILIES = [...new Set(STATES.map((s) => s.mood))];
const at = (mood: string, intensity: number) => {
  const s = STATES.find((x) => x.mood === mood && x.intensity === intensity);
  if (!s) throw new Error(`missing state ${mood}/${intensity}`);
  return s;
};
let worstWithin = Infinity;
for (const f of FAMILIES) {
  worstWithin = Math.min(
    worstWithin,
    deltaE76(at(f, 1).colours[0], at(f, 2).colours[0]),
    deltaE76(at(f, 2).colours[0], at(f, 3).colours[0]),
  );
}
let worstAcrossHigh = Infinity;
let worstAcrossLow = Infinity;
for (const lvl of [1, 2, 3]) {
  const row = FAMILIES.map((f) => at(f, lvl));
  for (let i = 0; i < row.length; i++) {
    for (let j = i + 1; j < row.length; j++) {
      const d = deltaE76(row[i].colours[0], row[j].colours[0]);
      if (lvl === 1) worstAcrossLow = Math.min(worstAcrossLow, d);
      else worstAcrossHigh = Math.min(worstAcrossHigh, d);
    }
  }
}
const distinctNames = new Set(STATES.map((s) => s.name)).size;
const distinctColours = new Set(STATES.flatMap((s) => s.colours)).size;

const checks = [
  { id: "T1 share within 3 pp", ok: worst((r) => r.maxDev) <= 3, detail: `${worst((r) => r.maxDev).toFixed(1)} pp` },
  { id: "T2 seed spread <= 6 pp", ok: worst((r) => r.spread) <= 6, detail: `${worst((r) => r.spread).toFixed(1)} pp` },
  { id: "T3 largest form <= 10%", ok: worst((r) => r.maxForm) <= 10, detail: `${worst((r) => r.maxForm).toFixed(1)}%` },
  { id: "T5 coverage 40-70%", ok: mean((r) => r.coverage) >= 40 && mean((r) => r.coverage) <= 70, detail: `${mean((r) => r.coverage).toFixed(0)}%` },
  { id: "T6a centre of mass within 15% of centre", ok: worst((r) => r.comDev) <= 15, detail: `worst ${worst((r) => r.comDev).toFixed(1)}%` },
  { id: "T6b every quadrant >= 8% of area", ok: rows.every((r) => r.minQuad >= 8), detail: `worst ${Math.min(...rows.map((r) => r.minQuad)).toFixed(1)}%` },
  { id: "T7 forms more than half outside <= 20%", ok: worst((r) => r.maxClipped) <= 20, detail: `worst ${worst((r) => r.maxClipped).toFixed(0)}%` },
  { id: "T8 empty spot in centre 80% <= 25%", ok: worst((r) => r.maxEmpty) <= 25, detail: `worst ${worst((r) => r.maxEmpty).toFixed(1)}%` },
  { id: "T21 library size 4,830", ok: LIBRARY_SIZE === 4830, detail: `${LIBRARY_SIZE}` },
  { id: "T22 levels within a family >= 15 dE", ok: worstWithin >= 15, detail: `${worstWithin.toFixed(1)}` },
  { id: "T23 families at level 2-3 >= 20 dE", ok: worstAcrossHigh >= 20, detail: `${worstAcrossHigh.toFixed(1)}` },
  { id: "T23b families at level 1 >= 15 dE", ok: worstAcrossLow >= 15, detail: `${worstAcrossLow.toFixed(1)}` },
  { id: "T24 at least 20 named states", ok: distinctNames >= 20, detail: `${distinctNames}` },
  { id: "T25 120 distinct colours", ok: distinctColours === 120, detail: `${distinctColours}` },
];

console.log();
for (const c of checks) console.log(`${c.ok ? "PASS" : "FAIL"}  ${c.id}  (${c.detail})`);
const failed = checks.filter((c) => !c.ok).length;
console.log(`RESULT: ${failed === 0 ? "PASS" : "FAIL"} (${checks.length - failed}/${checks.length})`);
process.exit(failed === 0 ? 0 : 1);
