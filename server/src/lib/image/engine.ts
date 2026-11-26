/**
 * Drawing primitives for the mood painting.
 *
 * Ported from the prototype that proved skia-canvas works on Bun. Only the parts
 * the renderer uses are here: a seeded RNG, colour helpers, and the brush stroke
 * (a centre line with a width profile plus dry-brush bristles).
 */

import { AsyncLocalStorage } from "node:async_hooks";

export type Pt = [number, number];

export type StrokeOptions = {
  rough?: number;
  prof?: "brush" | "leaf" | "even" | "tip" | "trunk";
  a?: number;
  nb?: number;
  rib?: number;
};

type Bristle = { off: number; bw: number; a: number; end: number; dash: number[] };

export type Stroke = {
  pts: Pt[];
  ws: number[];
  nx: number[];
  ny: number[];
  col: string;
  a: number;
  rib: number;
  br: Bristle[] | null;
};

export const PAPER = "#f1e9da";

function mulberry(seed: number): () => number {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * One generator per render, not one per process.
 *
 * `withSeed` used to swap a module-level generator, which is correct only while one
 * render runs at a time. Two requests in one instance interleaved and produced
 * different pictures for the same seed: measured on 26 Nov, four concurrent renders
 * all differed from their sequential results. AsyncLocalStorage keeps the generator in
 * the async context of the call, so concurrent renders cannot see each other.
 */
const rngContext = new AsyncLocalStorage<() => number>();
const fallbackRng = mulberry(20260924);

export const rnd = (a = 0, b = 1): number => a + (b - a) * (rngContext.getStore() ?? fallbackRng)();

export function withSeed<T>(seed: number, fn: () => T): T {
  return rngContext.run(mulberry(seed), fn);
}

export const clamp = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

const hash = (n: number): number => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export const vnoise = (x: number): number => {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash(i), hash(i + 1), u);
};

const rgbCache = new Map<string, [number, number, number]>();

function hex2rgb(hex: string): [number, number, number] {
  const hit = rgbCache.get(hex);
  if (hit) return hit;
  const v: [number, number, number] = [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
  rgbCache.set(hex, v);
  return v;
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hex2rgb(hex);
  return `rgba(${r},${g},${b},${clamp(alpha).toFixed(3)})`;
}

/** Build one stroke: centre line, width profile, optional dry-brush bristles. */
export function mk(pts: Pt[], w: number, col: string, o: StrokeOptions = {}): Stroke {
  const n = pts.length;
  const ws: number[] = [];
  const nx: number[] = [];
  const ny: number[] = [];
  const seed = rnd(0, 1000);
  const rough = o.rough ?? 0.22;
  const prof = o.prof ?? "brush";

  for (let i = 0; i < n; i++) {
    const s = i / (n - 1);
    let f: number;
    if (prof === "leaf") f = Math.pow(Math.sin(Math.PI * (s * 0.94 + 0.03)), 0.7);
    else if (prof === "even") f = Math.min(1, s / 0.06 + 0.35) * Math.min(1, (1 - s) / 0.08 + 0.4);
    else if (prof === "tip") f = Math.pow(1 - s * 0.92, 0.85) * Math.min(1, s / 0.05 + 0.6);
    else if (prof === "trunk") f = (1 - s * 0.62) * (1 + Math.max(0, 0.06 - s) * 9);
    else f = Math.min(1, s / 0.1 + 0.3) * Math.pow(1 - s * 0.85, 0.6);

    ws.push(Math.max(0.5, w * f * (1 + rough * (vnoise(seed + i * 0.9) * 2 - 1))));

    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const L = Math.hypot(dx, dy) || 1;
    nx.push(-dy / L);
    ny.push(dx / L);
  }

  const nb = o.nb ?? (w >= 6 ? Math.min(9, Math.max(3, Math.round(w / 3.2))) : 0);
  let br: Bristle[] | null = null;
  if (nb > 0) {
    br = [];
    for (let j = 0; j < nb; j++) {
      const dash: number[] = [];
      for (let k = 0; k < 6; k++) dash.push(k % 2 ? rnd(1, w * 0.5 + 3) : rnd(18, 90));
      br.push({
        off: rnd(-0.46, 0.46),
        bw: Math.max(0.7, (w / nb) * rnd(0.6, 1.3)),
        a: rnd(0.3, 0.85),
        end: rnd(0.72, 1),
        dash,
      });
    }
  }

  return { pts, ws, nx, ny, col, a: o.a ?? 0.92, rib: o.rib ?? (nb ? 0.62 : 0.92), br };
}

/** Draw a stroke. `p` is how much of it to lay down, 0..1. */
export function drawS(
  c: any,
  s: Stroke,
  p = 1,
  col: string | null = null,
  am = 1,
): void {
  if (p <= 0) return;
  const P = s.pts;
  const n = P.length;
  const m = (n - 1) * clamp(p);
  const k = Math.floor(m);
  const f = m - k;
  const cc = col ?? s.col;
  const cnt = f > 0.001 && k < n - 1 ? k + 2 : k + 1;
  const X = (i: number) => (i <= k ? P[i][0] : lerp(P[k][0], P[k + 1][0], f));
  const Y = (i: number) => (i <= k ? P[i][1] : lerp(P[k][1], P[k + 1][1], f));

  c.beginPath();
  for (let i = 0; i < cnt; i++) {
    const j = Math.min(i, n - 1);
    const hw = (s.ws[j] / 2) * (p < 1 && i === cnt - 1 ? 0.5 : 1);
    const x = X(i) + s.nx[j] * hw;
    const y = Y(i) + s.ny[j] * hw;
    if (i) c.lineTo(x, y);
    else c.moveTo(x, y);
  }
  for (let i = cnt - 1; i >= 0; i--) {
    const j = Math.min(i, n - 1);
    const hw = (s.ws[j] / 2) * (p < 1 && i === cnt - 1 ? 0.5 : 1);
    c.lineTo(X(i) - s.nx[j] * hw, Y(i) - s.ny[j] * hw);
  }
  c.closePath();
  c.fillStyle = rgba(cc, s.a * s.rib * am);
  c.fill();

  if (s.br) {
    c.lineCap = "round";
    c.lineJoin = "round";
    for (const b of s.br) {
      const e = Math.min(m, (n - 1) * b.end);
      const kk = Math.floor(e);
      if (kk < 1) continue;
      c.beginPath();
      for (let i = 0; i <= kk; i++) {
        const hw = s.ws[i] * b.off;
        const x = P[i][0] + s.nx[i] * hw;
        const y = P[i][1] + s.ny[i] * hw;
        if (i) c.lineTo(x, y);
        else c.moveTo(x, y);
      }
      c.setLineDash(b.dash);
      c.lineWidth = b.bw;
      c.strokeStyle = rgba(cc, s.a * b.a * am);
      c.stroke();
    }
    c.setLineDash([]);
  }
}
