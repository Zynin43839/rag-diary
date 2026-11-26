/**
 * Render one mood painting.
 *
 * Two ways to hit the target area share, chosen by render_config.area_mode:
 *
 *   solve - compute every radius from the target area before placing anything.
 *   scale - draw with the old size rule, then scale each emotion's forms to the
 *           target. Keeps the composition that was drawn, but can push forms off
 *           the canvas and over each other.
 *
 * Both are kept so the choice can be made on measurements instead of taste.
 */
/**
 * skia-canvas ships a native binary, and importing it at module scope means a host
 * that cannot resolve that binary fails to start at all: on 26 Nov the whole API
 * answered 500 because of an optional feature. The import is deferred to the first
 * render, so auth, notes, search, chat and /health keep working and only the image
 * route reports its own failure.
 */
type SkiaModule = typeof import("skia-canvas");
let skia: SkiaModule | null = null;
let Canvas!: SkiaModule["Canvas"];
let loadImage!: SkiaModule["loadImage"];
let paperWarned = false;

async function loadSkia(): Promise<SkiaModule> {
  if (skia) return skia;
  try {
    skia = await import("skia-canvas");
    return skia;
  } catch (err) {
    const failure = new Error(
      `image renderer unavailable: ${(err as Error).message?.slice(0, 140)}`
    ) as Error & { code?: string };
    failure.code = "image_unavailable";
    throw failure;
  }
}

import { mk, drawS, rgba, rnd, withSeed, PAPER } from "./engine.js";
import { STATES } from "./palette.js";
import { KINDS, FAMILIES, CONFIG } from "./shapes.js";
import type { MixEntry, PaletteState, RenderOptions, RenderResult, RenderStats } from "./types.js";

type Form = { kind: string; n: number; rough: number; aspect: number; bend: number; seed: number };

/** The library, built once: families x kinds x variants. */
const FORMS: Form[] = (() => {
  const out: Form[] = [];
  for (const fam of FAMILIES) {
    for (let k = 0; k < KINDS.length; k++) {
      for (let v = 0; v < CONFIG.variantsPerPair; v++) {
        out.push({
          kind: KINDS[k],
          n: fam.n,
          rough: fam.rough,
          aspect: fam.aspect,
          bend: fam.bend,
          seed: fam.family * 1009 + k * 137 + v * 17 + 1,
        });
      }
    }
  }
  return out;
})();

export const LIBRARY_SIZE = FORMS.length;

const gauss = (): number => {
  const u = Math.max(1e-9, rnd(0, 1));
  const v = rnd(0, 1);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

/** Largest-remainder split of `total` across weights. */
function allocate(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map((w) => (total * w) / sum);
  const base = raw.map((v) => Math.floor(v));
  let left = total - base.reduce((a, b) => a + b, 0);
  const order = raw.map((v, i) => [v - Math.floor(v), i] as [number, number]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; left > 0; k = (k + 1) % order.length, left--) base[order[k][1]] += 1;
  return base;
}

/**
 * Split a target area into `n` unequal parts, then cap each at `maxPart` and
 * hand the overflow to the parts that still have room.
 */
function splitArea(target: number, n: number, maxPart: number): number[] {
  const raw = Array.from({ length: n }, () => Math.exp(gauss() * 0.35));
  const sum = raw.reduce((a, b) => a + b, 0);
  const parts = raw.map((v) => (target * v) / sum);
  for (let pass = 0; pass < 8; pass++) {
    const over = parts.reduce((a, v) => a + Math.max(0, v - maxPart), 0);
    if (over < 1) break;
    let room = 0;
    for (let i = 0; i < n; i++) if (parts[i] < maxPart) room += parts[i];
    if (room <= 0) break;
    for (let i = 0; i < n; i++) {
      if (parts[i] > maxPart) parts[i] = maxPart;
      else parts[i] += over * (parts[i] / room);
    }
  }
  return parts;
}

function stateOf(mood: string, intensity: number): PaletteState | null {
  return STATES.find((s) => s.mood === mood && s.intensity === intensity) ?? null;
}

export async function render(options: RenderOptions): Promise<RenderResult> {
  // Every random draw in this render must come from this render's generator. Both the
  // composition-level draws and the per-form draws sit inside this context, so two
  // concurrent renders cannot advance each other's sequence.
  return withSeed(options.seed ?? 0, () => renderInSeed(options));
}

async function renderInSeed(options: RenderOptions): Promise<RenderResult> {
  const mod = await loadSkia();
  Canvas = mod.Canvas;
  loadImage = mod.loadImage;

  const W = options.width ?? 1920;
  const H = options.height ?? 1080;
  const seed = options.seed ?? 0;
  const areaMode = options.areaMode ?? CONFIG.areaMode;

  const mix = options.mix.map((m: MixEntry) => {
    const st = stateOf(m.mood, m.intensity);
    if (!st) throw new Error(`unknown state ${m.mood}/${m.intensity}`);
    return { ...st, w: m.w ?? 1 };
  });
  if (!mix.length) throw new Error("mix is empty");

  const canvasArea = W * H;
  const targetTotal = CONFIG.coverageTarget * canvasArea;
  const sumW = mix.reduce((a, m) => a + m.w, 0);

  const src = new Canvas(W, H);
  const sc = src.getContext("2d") as any;
  sc.fillStyle = PAPER;
  sc.fillRect(0, 0, W, H);

  const formPath = (c: any, cx: number, cy: number, r: number, f: Form, s: number): void => {
    c.beginPath();
    withSeed(s, () => {
      const rot = rnd(0, Math.PI * 2);
      const ca = Math.cos(rot);
      const sa = Math.sin(rot);
      const P = (x: number, y: number): [number, number] => [
        cx + x * ca - y * sa,
        cy + x * sa + y * ca,
      ];
      const put = (pts: [number, number][]): void => {
        const p0 = P(pts[0][0], pts[0][1]);
        c.moveTo(p0[0], p0[1]);
        for (let i = 1; i < pts.length; i++) {
          const p = P(pts[i][0], pts[i][1]);
          c.lineTo(p[0], p[1]);
        }
        c.closePath();
      };

      if (f.kind === "shard") {
        const pts: [number, number][] = [];
        for (let i = 0; i < f.n; i++) {
          const a = (i / f.n) * Math.PI * 2;
          const rr = r * (0.45 + rnd(0.35, 1.0));
          pts.push([Math.cos(a) * rr, Math.sin(a) * rr * f.aspect]);
        }
        put(pts);
      } else if (f.kind === "band") {
        const N = 26;
        const half = r * f.aspect;
        const pts: [number, number][] = [];
        for (let i = 0; i <= N; i++) {
          const t = i / N;
          pts.push([-r + 2 * r * t, -half * (0.7 + 0.3 * Math.sin(t * Math.PI * 3 + 1.1))]);
        }
        for (let i = N; i >= 0; i--) {
          const t = i / N;
          pts.push([-r + 2 * r * t, half * (0.7 + 0.3 * Math.sin(t * Math.PI * 3 + 2.4))]);
        }
        put(pts);
      } else if (f.kind === "twist") {
        const a1 = Math.PI * (0.9 + f.bend);
        const N = 26;
        const outer: [number, number][] = [];
        const inner: [number, number][] = [];
        for (let i = 0; i <= N; i++) {
          const t = i / N;
          const a = a1 * t;
          const w = r * (0.55 + 0.35 * Math.sin(Math.PI * t));
          outer.push([Math.cos(a) * (r + w), Math.sin(a) * (r + w) * f.aspect]);
          inner.push([Math.cos(a) * (r - w), Math.sin(a) * (r - w) * f.aspect]);
        }
        put(outer.concat(inner.reverse()));
      } else if (f.kind === "torn") {
        const pts: [number, number][] = [];
        const n = 40 + f.n * 7;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const rr = r * (0.82 + rnd(-0.12, 0.14));
          pts.push([Math.cos(a) * rr, Math.sin(a) * rr * f.aspect]);
        }
        put(pts);
      } else if (f.kind === "field") {
        const pts: [number, number][] = [];
        for (let i = 0; i < 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          const n = 1 + f.rough * 0.7 * Math.sin(a * 2) + f.rough * 0.5 * Math.sin(a * 3 + 1.7);
          pts.push([Math.cos(a) * r * n, Math.sin(a) * r * n * f.aspect]);
        }
        put(pts);
      } else {
        const pts: [number, number][] = [];
        for (let i = 0; i < 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          const n = 1 + f.rough * Math.sin(a * f.n) + f.rough * 0.55 * Math.sin(a * (f.n + 3));
          pts.push([Math.cos(a) * r * n, Math.sin(a) * r * n * f.aspect]);
        }
        put(pts);
      }
    });
  };

  let stats: RenderStats = {
    canvas: canvasArea,
    maxFormShare: 0,
    totalAreaShare: 0,
    centreOfMass: { x: 0.5, y: 0.5 },
    quadrantShare: [0, 0, 0, 0],
    largestEmpty: 0,
    edgeClipped: 0,
    moods: [],
  };

  withSeed(5101 + seed * 977, () => {
    const span = CONFIG.formsMax - CONFIG.formsMin + 1;
    const N = CONFIG.formsMin + Math.floor(rnd(0, span));
    const counts = allocate(N, mix.map((m) => m.w));

    // Each form is painted three times with a scale of up to 1.05, so the cap
    // has to bound what is painted, not the centre radius. Without this the
    // largest form reached 11% of the canvas while the stats claimed 10%.
    const COPY_MAX = 1.05;
    const maxPart = (CONFIG.maxFormShare * canvasArea) / (COPY_MAX * COPY_MAX);

    type Placement = { m: typeof mix[number]; form: Form; col: string; cx: number; cy: number; r: number };
    const placements: Placement[] = [];

    // anchors: jittered 3x3 grid, plus a distance test so two forms do not land
    // on the same spot. The old version picked a free cell at random, which left
    // dead zones and clumps; this one samples candidates and keeps the one
    // furthest from what is already placed.
    const anchors: [number, number][] = [];
    for (let gy = 0; gy < 3; gy++) {
      for (let gx = 0; gx < 3; gx++) {
        anchors.push([
          W * 0.172 + ((W * 0.656) * gx) / 2 + rnd(-110, 110),
          H * 0.194 + ((H * 0.611) * gy) / 2 + rnd(-90, 90),
        ]);
      }
    }
    const minGap = CONFIG.minAnchorDist * Math.min(W, H);
    const pickAnchor = (r: number): [number, number] => {
      const margin = r * 0.55;
      let best: [number, number] = [W / 2, H / 2];
      let bestScore = -Infinity;
      for (let attempt = 0; attempt < 110; attempt++) {
        let x: number;
        let y: number;
        if (rnd(0, 1) < 0.72) {
          // uniform, so an empty region can be filled instead of only the nine
          // anchor clusters
          x = rnd(margin, Math.max(margin, W - margin));
          y = rnd(margin, Math.max(margin, H - margin));
        } else {
          const a = anchors[Math.floor(rnd(0, anchors.length))];
          x = a[0] + rnd(-200, 200);
          y = a[1] + rnd(-160, 160);
        }
        if (x < margin || x > W - margin || y < margin || y > H - margin) continue;
        let nearest = Infinity;
        for (const p of drawn) {
          // edge-to-edge, so a big neighbour does not look far away
          const d = Math.hypot(p.cx - x, p.cy - y) - (p.r + r);
          if (d < nearest) nearest = d;
        }
        const score = nearest + rnd(0, minGap * 0.2);
        if (score > bestScore) {
          bestScore = score;
          best = [x, y];
        }
      }
      return best;
    };
    const libFor = (m: PaletteState): Form[] => FORMS.filter((f) => m.shapes.includes(f.kind));

    // --- radii -------------------------------------------------------------
    const radii: number[] = [];
    if (areaMode === "solve") {
      mix.forEach((m, i) => {
        const target = (m.w / sumW) * targetTotal;
        const parts = splitArea(target, counts[i], maxPart);
        for (const a of parts) radii.push(Math.sqrt(a / Math.PI));
      });
    } else {
      const scale = W / 1920;
      for (let i = 0; i < counts.length; i++) {
        for (let k = 0; k < counts[i]; k++) {
          radii.push((120 + Math.pow(rnd(0, 1), 1.7) * 280) * scale);
        }
      }
      // scale each emotion's forms so its total area hits the target
      let cursor = 0;
      mix.forEach((m, i) => {
        const target = (m.w / sumW) * targetTotal;
        let actual = 0;
        for (let k = 0; k < counts[i]; k++) actual += Math.PI * radii[cursor + k] ** 2;
        const factor = actual > 0 ? Math.sqrt(target / actual) : 1;
        const maxR = Math.sqrt(maxPart / Math.PI);
        for (let k = 0; k < counts[i]; k++) {
          radii[cursor + k] = Math.min(maxR, radii[cursor + k] * factor);
        }
        cursor += counts[i];
      });
    }

    // --- place -------------------------------------------------------------
    let cursor = 0;
    const drawn: { cx: number; cy: number; r: number }[] = [];
    mix.forEach((m, i) => {
      const lib = libFor(m);
      for (let k = 0; k < counts[i]; k++) {
        const r = radii[cursor++];
        let cx: number;
        let cy: number;
        if (drawn.length && rnd(0, 1) < 0.35) {
          const p = drawn[Math.floor(rnd(0, drawn.length))];
          const a = rnd(0, Math.PI * 2);
          const d = (p.r + r) * rnd(0.45, 0.85);
          cx = p.cx + Math.cos(a) * d;
          cy = p.cy + Math.sin(a) * d;
          // an overlap that lands off the canvas is no overlap at all: fall back
          const margin = r * 0.55;
          if (cx < margin || cx > W - margin || cy < margin || cy > H - margin) {
            [cx, cy] = pickAnchor(r);
          }
        } else {
          [cx, cy] = pickAnchor(r);
        }
        const form = lib[Math.floor(rnd(0, lib.length))];
        const col = m.colours[Math.floor(rnd(0, m.colours.length))];
        placements.push({ m, form, col, cx, cy, r });
        drawn.push({ cx, cy, r });
      }
    });

    // --- paint -------------------------------------------------------------
    // Order matters: the last form drawn sits on top. A plain shuffle left the
    // visible share up to 24 pp off the weights, because with 10-20 forms the
    // top layer can end up almost all one emotion. Interleaving proportionally
    // (stratified order) spreads the top slots the way the weights do.
    const byMoodKey = new Map<string, typeof placements>();
    for (const p of placements) {
      const key = `${p.m.mood}/${p.m.intensity}`;
      const list = byMoodKey.get(key) ?? [];
      list.push(p);
      byMoodKey.set(key, list);
    }
    const ordered: typeof placements = [];
    for (const list of byMoodKey.values()) {
      list.forEach((p, i) => {
        (p as unknown as { zKey: number }).zKey = (i + 0.5) / list.length + rnd(-0.02, 0.02);
        ordered.push(p);
      });
    }
    ordered.sort((a, b) => (a as unknown as { zKey: number }).zKey - (b as unknown as { zKey: number }).zKey);

    const MASK = ["#ff0000", "#00a000", "#0000ff", "#c8a000", "#a000a0", "#00a0a0"];
    for (const p of ordered) {
      const idx = mix.findIndex((m) => m.mood === p.m.mood && m.intensity === p.m.intensity);
      const maskCol = MASK[idx % MASK.length];
      const base = 0.34 + rnd(0, 0.22);
      withSeed(p.form.seed + seed * 7, () => {
        const copies = options.maskMode ? 1 : 3;
        for (let k = 0; k < copies; k++) {
          const jx = p.cx + rnd(-p.r * 0.025, p.r * 0.025);
          const jy = p.cy + rnd(-p.r * 0.025, p.r * 0.025);
          const scale = 1 + rnd(-0.035, 0.05);
          formPath(sc, jx, jy, p.r * scale, p.form, p.form.seed + k * 17);
          if (options.maskMode) {
            sc.fillStyle = maskCol;
            sc.fill("evenodd");
            continue;
          }
          const g = sc.createLinearGradient(p.cx - p.r, p.cy - p.r, p.cx + p.r, p.cy + p.r);
          g.addColorStop(0, rgba(p.col, base * 0.72));
          g.addColorStop(1, rgba(p.col, base));
          sc.fillStyle = g;
          sc.fill("evenodd");
        }
      });
    }

    // --- stats -------------------------------------------------------------
    const byMood = new Map<string, { key: string; weight: number; forms: number; area: number }>();
    let maxForm = 0;
    let areaSum = 0;
    let comX = 0;
    let comY = 0;
    const quad = [0, 0, 0, 0];
    let clipped = 0;
    for (const p of placements) {
      const area = Math.PI * p.r * p.r;
      const key = `${p.m.mood}/${p.m.intensity}`;
      const cur = byMood.get(key) ?? { key, weight: p.m.w, forms: 0, area: 0 };
      cur.forms += 1;
      cur.area += area;
      byMood.set(key, cur);
      if (area > maxForm) maxForm = area;
      areaSum += area;
      comX += p.cx * area;
      comY += p.cy * area;
      quad[(p.cx >= W / 2 ? 1 : 0) + (p.cy >= H / 2 ? 2 : 0)] += area;
      // A form bleeding a little over the edge is a painting; a form with more
      // than half of itself outside is a mistake. Count the second kind only.
      let inside = 0;
      let sampled = 0;
      for (let sy2 = 0; sy2 < 12; sy2++) {
        for (let sx2 = 0; sx2 < 12; sx2++) {
          const px = p.cx - p.r + ((sx2 + 0.5) * 2 * p.r) / 12;
          const py = p.cy - p.r + ((sy2 + 0.5) * 2 * p.r) / 12;
          sampled++;
          if (Math.hypot(px - p.cx, py - p.cy) > p.r) continue;
          if (px >= 0 && px <= W && py >= 0 && py <= H) inside++;
        }
      }
      if (sampled && inside / sampled < 0.5) clipped++;
    }
    const denom = areaSum || 1;

    // Largest empty circle inside the central 80% of the canvas. The border band
    // is excluded on purpose: a painting is allowed to breathe at its edges, and
    // counting the margin as a hole made T7 and T8 contradict each other.
    let largestEmpty = 0;
    const sx = (W * 0.8) / 40;
    const sy = (H * 0.8) / 24;
    for (let gy = H * 0.1 + sy / 2; gy < H * 0.9; gy += sy) {
      for (let gx = W * 0.1 + sx / 2; gx < W * 0.9; gx += sx) {
        let d = Infinity;
        for (const p of placements) {
          const dd = Math.hypot(p.cx - gx, p.cy - gy) - p.r;
          if (dd < d) d = dd;
        }
        if (d > largestEmpty) largestEmpty = d;
      }
    }

    stats = {
      canvas: canvasArea,
      maxFormShare: maxForm / canvasArea,
      totalAreaShare: areaSum / canvasArea,
      centreOfMass: { x: comX / denom / W, y: comY / denom / H },
      quadrantShare: quad.map((v) => v / denom),
      largestEmpty: largestEmpty / Math.min(W, H),
      edgeClipped: placements.length ? clipped / placements.length : 0,
      moods: [...byMood.values()].map((v) => ({
        key: v.key,
        weight: v.weight,
        forms: v.forms,
        areaShare: v.area / canvasArea,
      })),
    };
  });

  if (options.statsOnly) return { buf: null, strokes: 0, stats };

  if (options.maskMode) {
    const data = (sc.getImageData(0, 0, W, H) as { data: Uint8ClampedArray }).data as Uint8ClampedArray;
    return { buf: null, strokes: 0, stats, pixels: data };
  }

  // --- painterly pass ------------------------------------------------------
  const pc = new Canvas(W, H);
  const px = pc.getContext("2d") as any;
  px.fillStyle = PAPER;
  px.fillRect(0, 0, W, H);

  const hex = (d: Uint8ClampedArray, i: number): string => {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  };
  const lum = (d: Uint8ClampedArray, i: number): number =>
    0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];

  const sobel = (d: Uint8ClampedArray, x: number, y: number): [number, number] => {
    const at = (xx: number, yy: number): number => {
      const cx2 = Math.min(W - 1, Math.max(0, xx | 0));
      const cy2 = Math.min(H - 1, Math.max(0, yy | 0));
      return lum(d, (cy2 * W + cx2) * 4);
    };
    const gx =
      at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) -
      (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
    const gy =
      at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) -
      (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
    return [gx, gy];
  };

  const dist = (a: string, b: string): number =>
    Math.abs(parseInt(a.slice(1, 3), 16) - parseInt(b.slice(1, 3), 16)) +
    Math.abs(parseInt(a.slice(3, 5), 16) - parseInt(b.slice(3, 5), 16)) +
    Math.abs(parseInt(a.slice(5, 7), 16) - parseInt(b.slice(5, 7), 16));

  const scale = W / 1920;
  const LAYERS = [
    { r: 30 * scale, thr: 120, min: 8, max: 16 },
    { r: 14 * scale, thr: 80, min: 6, max: 13 },
    { r: 6 * scale, thr: 55, min: 4, max: 10 },
  ];

  let strokes = 0;

  LAYERS.forEach((L, li) => {
    const ref = new Canvas(W, H);
    const rx = ref.getContext("2d") as any;
    rx.filter = `blur(${Math.max(1, L.r * 0.45)}px)`;
    rx.drawImage(src, 0, 0);
    const refD = (rx.getImageData(0, 0, W, H) as { data: Uint8ClampedArray }).data;
    const paintD = (px.getImageData(0, 0, W, H) as { data: Uint8ClampedArray }).data;

    const cellError = (cx: number, cy: number, size: number): number => {
      let sum = 0;
      let n = 0;
      const half = size / 2;
      for (let y = cy - half; y < cy + half; y += 2) {
        for (let x = cx - half; x < cx + half; x += 2) {
          if (x < 0 || x >= W || y < 0 || y >= H) continue;
          const i = ((y | 0) * W + (x | 0)) * 4;
          sum += Math.abs(refD[i] - paintD[i]) + Math.abs(refD[i + 1] - paintD[i + 1]) + Math.abs(refD[i + 2] - paintD[i + 2]);
          n++;
        }
      }
      return n ? sum / n : 0;
    };

    const stroke = (x0: number, y0: number): void => {
      let x = x0;
      let y = y0;
      const i0 = ((y0 | 0) * W + (x0 | 0)) * 4;
      const col = hex(refD, i0);
      const pts: [number, number][] = [[x, y]];
      let lastDx = 0;
      let lastDy = 0;

      for (let s = 1; s < L.max; s++) {
        const [gx, gy] = sobel(refD, x, y);
        const mag = Math.hypot(gx, gy);
        let dx: number;
        let dy: number;
        if (mag < 1.2) {
          if (lastDx === 0 && lastDy === 0) {
            const a = Math.PI * 2 * (0.5 + 0.5 * Math.sin(x * 0.0016 + y * 0.0016));
            dx = Math.cos(a);
            dy = Math.sin(a);
          } else {
            dx = lastDx;
            dy = lastDy;
          }
        } else {
          dx = -gy / mag;
          dy = gx / mag;
          if (lastDx * dx + lastDy * dy < 0) {
            dx = -dx;
            dy = -dy;
          }
          dx = 0.75 * dx + 0.25 * lastDx;
          dy = 0.75 * dy + 0.25 * lastDy;
          const m2 = Math.hypot(dx, dy) || 1;
          dx /= m2;
          dy /= m2;
        }
        x += L.r * dx;
        y += L.r * dy;
        if (x < 2 || x >= W - 2 || y < 2 || y >= H - 2) break;
        const ic = ((y | 0) * W + (x | 0)) * 4;
        if (s > L.min && dist(hex(refD, ic), col) > 90) break;
        pts.push([x, y]);
        lastDx = dx;
        lastDy = dy;
      }
      if (pts.length < 2) return;
      drawS(px, mk(pts, L.r * 2, col, {
        rough: 0.4,
        prof: "brush",
        a: 0.94,
        nb: Math.min(7, Math.max(2, Math.round(L.r / 4))),
      }), 1);
      strokes++;
    };

    const grid = Math.round(L.r * 1.15);
    withSeed(4000 + seed * 977 + li * 41, () => {
      for (let gy = grid / 2; gy < H; gy += grid) {
        for (let gx = grid / 2; gx < W; gx += grid) {
          const jx = gx + rnd(-grid * 0.3, grid * 0.3);
          const jy = gy + rnd(-grid * 0.3, grid * 0.3);
          if (cellError(jx, jy, grid) > L.thr) stroke(jx, jy);
        }
      }
    });
  });

  // --- composite -----------------------------------------------------------
  const out = new Canvas(W, H);
  const oc = out.getContext("2d") as any;
  oc.fillStyle = PAPER;
  oc.fillRect(0, 0, W, H);

  const paper = await loadImage(options.paperPath).catch(() => null);
  if (!paper && options.paperPath && !paperWarned) {
    // The texture path is built at run time, so the bundler has no reason to include
    // the file. One warning is enough to tell us whether the host shipped it; silence
    // here would mean every entry on that host is painted on a flat sheet.
    paperWarned = true;
    console.warn("[image] paper texture missing, painting on a flat sheet:", options.paperPath);
  }
  if (paper) oc.drawImage(paper, 0, 0, W, H);
  oc.drawImage(pc, 0, 0);

  oc.globalCompositeOperation = "multiply";
  withSeed(4101, () => {
    for (let i = 0; i < 9000; i++) {
      oc.fillStyle = rgba("#4a3c2c", rnd(0.02, 0.05));
      oc.fillRect(rnd(0, W), rnd(0, H), rnd(1, 3), rnd(1, 3));
    }
  });
  oc.globalCompositeOperation = "source-over";

  const v = oc.createRadialGradient(W / 2, H / 2, W * 0.29, W / 2, H / 2, W * 0.7);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(30,24,18,0.18)");
  oc.fillStyle = v;
  oc.fillRect(0, 0, W, H);

  const buf = (await out.toBuffer("image/jpeg", { quality: 0.92 })) as Buffer;
  const pixels = options.returnPixels
    ? ((oc.getImageData(0, 0, W, H) as { data: Uint8ClampedArray }).data as Uint8ClampedArray)
    : undefined;
  return { buf, strokes, stats, pixels };
}
