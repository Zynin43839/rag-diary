/** Shared types for the mood painting. */

export type PaletteState = {
  mood: string;
  intensity: number;
  /** The emotion's own word: annoyance / anger / rage. */
  name: string;
  colours: string[];
  shapes: string[];
  valence: number;
  arousal: number;
};

export type ShapeFamily = {
  family: number;
  n: number;
  rough: number;
  aspect: number;
  bend: number;
};

export type ShapeConfig = {
  version: number;
  seedSpace: number;
  formsMin: number;
  formsMax: number;
  variantsPerPair: number;
  coloursPerState: number;
  areaMode: "solve" | "scale";
  maxFormShare: number;
  coverageTarget: number;
  minAnchorDist: number;
};

/** One emotion in an entry's mixture. */
export type MixEntry = { mood: string; intensity: number; w: number };

export type MoodStats = {
  key: string;
  weight: number;
  forms: number;
  areaShare: number;
};

export type RenderStats = {
  canvas: number;
  /** Largest single form as a fraction of the canvas. */
  maxFormShare: number;
  /** Sum of every form's area as a fraction of the canvas (overlap included). */
  totalAreaShare: number;
  /** Area-weighted centre of mass, 0..1 in canvas coordinates. */
  centreOfMass: { x: number; y: number };
  /** Share of form area whose centre sits in each quadrant: TL, TR, BL, BR. */
  quadrantShare: number[];
  /** Radius of the emptiest spot as a fraction of min(W, H). */
  largestEmpty: number;
  /** Share of forms whose bounding circle crosses the canvas edge. */
  edgeClipped: number;
  moods: MoodStats[];
};

export type RenderOptions = {
  mix: MixEntry[];
  seed?: number;
  width?: number;
  height?: number;
  /**
   * The paper texture, as encoded bytes. Embedded rather than read from disk: a path
   * built at run time is not traced into the function bundle, so the host painted on a
   * flat sheet (measured 26 Nov). Pass `undefined` to render without a texture.
   */
  paper?: Buffer;
  /** Skip painting; return only the composition statistics. */
  statsOnly?: boolean;
  /** Return the composited pixels so a test can measure visible area. */
  returnPixels?: boolean;
  /**
   * Paint each emotion as one flat opaque colour and skip the painterly pass, so
   * a test can count visible area exactly instead of guessing from blends.
   */
  maskMode?: boolean;
  /** Override the config row, for tests. */
  areaMode?: "solve" | "scale";
};

export type RenderResult = {
  buf: Buffer | null;
  strokes: number;
  stats: RenderStats;
  /** RGBA bytes of the composite, only when returnPixels is set. */
  pixels?: Uint8ClampedArray;
};
