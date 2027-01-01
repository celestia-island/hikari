/**
 * Vector-field geometry and statistics — pure helpers for HkVectorField.
 *
 * A single high-dimensional embedding (768, 1024, 1536, 3072, … dimensions)
 * is a list of numbers, not a multi-vector dataset. Scatter-plot projections
 * such as RadViz / star coordinates collapse one vector into a single point,
 * and PCA / SVD only make sense over a MATRIX of several vectors. This module
 * therefore lays each DIMENSION out as one site in a 3D shape and projects
 * that shape orthographically for the 2D canvas:
 *
 *  - sphere: spherical Fibonacci lattice (Vogel 1979, "A better way to
 *    construct the sunflower seed head"; Roberts 2018, "Evenly distributing
 *    points on the sphere"). Site i of n sits at z_i = 1 - (2i + 1) / n on
 *    the golden-angle spiral — equal-area latitude bands with no poles or
 *    seams, deterministic for any dimension count.
 *  - cube: 3D Halton low-discrepancy sequence (Halton 1960, "On the
 *    efficiency of certain quasi-random sequences of points in evaluating
 *    multi-dimensional integrals"), bases 2/3/5 mapped into [-1, 1]^3. Every
 *    prefix of the sequence spreads evenly through the cube, so partial
 *    fills (e.g. 768 sites in a 10×10×10 grid) never leave a lopsided layer;
 *    the sequence carries no random state and repeats identically on every
 *    render.
 *  - view: one fixed isometric ORTHOGRAPHIC view — yaw 45° about Y, then
 *    pitch atan(1/√2) about X — so no axis-aligned grazing angle can flatten
 *    the cube into a square, and a rotated sphere stays uniformly distributed.
 *    The cube is scaled by sqrt(3 / 8) = 1 / sqrt(8 / 3); with this view the
 *    cube's corners reach the unit disk exactly, so sphere and cube plots
 *    share the same framing budget.
 *
 * The numeric value of each dimension travels separately from the layout:
 * vectorFieldPoints() reports |value| / max|value| as a normalized magnitude
 * in [0, 1] for the component's size / brightness ladder, plus the sign.
 * Non-finite entries (NaN, ±Infinity) are never drawn and never counted in
 * the statistics — the empty/null path stays honest instead of guessing.
 */

export type VectorFieldShape = "sphere" | "cube";

export interface VectorFieldStats {
  /** Total entries in the input vector (including non-finite ones). */
  dimensions: number;
  /** Entries that are finite numbers and participate in the statistics. */
  finite: number;
  min: number;
  max: number;
  mean: number;
  /** L2 norm of the finite entries. */
  norm: number;
  maxAbs: number;
  /** True when every finite entry is zero (the zero vector). */
  allZero: boolean;
}

export interface VectorFieldPoint {
  /** Orthographic-projected unit coordinate (inside the unit disk). */
  x: number;
  y: number;
  /** |value| / maxAbs, clamped to [0, 1]; 0 for non-finite entries. */
  magnitude: number;
  sign: -1 | 0 | 1;
  finite: boolean;
}

export interface VectorFieldFrame {
  /** Sphere frame draws a unit circle; cube draws the projected wireframe. */
  circle: boolean;
  /** Cube wireframe edges as [x1, y1, x2, y2] in projected unit coordinates. */
  edges: ReadonlyArray<readonly [number, number, number, number]>;
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const VIEW_YAW = Math.PI / 4;
const VIEW_PITCH = Math.atan(1 / Math.SQRT2);
const CUBE_SCALE = Math.sqrt(3 / 8);

function isFiniteEntry(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Isometric orthographic projection: yaw about Y, then pitch about X. */
function project(x: number, y: number, z: number, scale: number): [number, number] {
  const yawX = x * Math.cos(VIEW_YAW) + z * Math.sin(VIEW_YAW);
  const yawZ = -x * Math.sin(VIEW_YAW) + z * Math.cos(VIEW_YAW);
  const viewY = y * Math.cos(VIEW_PITCH) - yawZ * Math.sin(VIEW_PITCH);
  return [yawX * scale, viewY * scale];
}

/** Spherical Fibonacci site (Vogel spiral) for dimension `index` of `count`. */
function sphereSite(index: number, count: number): [number, number, number] {
  const z = 1 - (2 * index + 1) / count;
  const radius = Math.sqrt(Math.max(0, 1 - z * z));
  const theta = index * GOLDEN_ANGLE;
  return [Math.cos(theta) * radius, Math.sin(theta) * radius, z];
}

function radicalInverse(index: number, base: number): number {
  let value = 0;
  let fraction = 1 / base;
  let remaining = index;
  while (remaining > 0) {
    value += (remaining % base) * fraction;
    remaining = Math.floor(remaining / base);
    fraction /= base;
  }
  return value;
}

/** Halton site (bases 2, 3, 5) for dimension `index`, inside [-1, 1]^3. */
function cubeSite(index: number): [number, number, number] {
  const i = index + 1;
  return [
    radicalInverse(i, 2) * 2 - 1,
    radicalInverse(i, 3) * 2 - 1,
    radicalInverse(i, 5) * 2 - 1,
  ];
}

export function vectorFieldStats(vector: readonly number[] | null | undefined): VectorFieldStats {
  const source = vector ?? [];
  const dimensions = source.length;
  let finite = 0;
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  let sum = 0;
  let sumSquares = 0;
  let maxAbs = 0;
  let allZero = true;
  for (const value of source) {
    if (!isFiniteEntry(value)) continue;
    finite += 1;
    if (value < min) min = value;
    if (value > max) max = value;
    sum += value;
    sumSquares += value * value;
    const abs = Math.abs(value);
    if (abs > maxAbs) maxAbs = abs;
    if (value !== 0) allZero = false;
  }
  if (finite === 0) {
    return { dimensions, finite: 0, min: 0, max: 0, mean: 0, norm: 0, maxAbs: 0, allZero: false };
  }
  return { dimensions, finite, min, max, mean: sum / finite, norm: Math.sqrt(sumSquares), maxAbs, allZero };
}

export function vectorFieldPoints(
  vector: readonly number[] | null | undefined,
  shape: VectorFieldShape = "sphere",
): VectorFieldPoint[] {
  const source = vector ?? [];
  const dimensions = source.length;
  const points: VectorFieldPoint[] = [];
  if (dimensions === 0) return points;
  const normalized: VectorFieldShape = shape === "cube" ? "cube" : "sphere";
  let maxAbs = 0;
  for (const value of source) {
    if (!isFiniteEntry(value)) continue;
    const abs = Math.abs(value);
    if (abs > maxAbs) maxAbs = abs;
  }
  const scale = normalized === "cube" ? CUBE_SCALE : 1;
  for (let index = 0; index < dimensions; index += 1) {
    const value = source[index];
    const site = normalized === "cube" ? cubeSite(index) : sphereSite(index, dimensions);
    const [x, y] = project(site[0], site[1], site[2], scale);
    const finite = isFiniteEntry(value);
    const sign: -1 | 0 | 1 = !finite || value === 0 ? 0 : value > 0 ? 1 : -1;
    const magnitude = finite && maxAbs > 0 ? Math.min(1, Math.abs(value) / maxAbs) : 0;
    points.push({ x, y, magnitude, sign, finite });
  }
  return points;
}

export function vectorFieldFrame(shape: VectorFieldShape = "sphere"): VectorFieldFrame {
  if (shape !== "cube") return { circle: true, edges: [] };
  const corners: [number, number, number][] = [];
  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      for (const z of [-1, 1]) corners.push([x, y, z]);
    }
  }
  const edges: [number, number, number, number][] = [];
  for (let i = 0; i < corners.length; i += 1) {
    for (let j = i + 1; j < corners.length; j += 1) {
      const a = corners[i];
      const b = corners[j];
      const differing =
        (a[0] !== b[0] ? 1 : 0) + (a[1] !== b[1] ? 1 : 0) + (a[2] !== b[2] ? 1 : 0);
      if (differing !== 1) continue;
      const [x1, y1] = project(a[0], a[1], a[2], CUBE_SCALE);
      const [x2, y2] = project(b[0], b[1], b[2], CUBE_SCALE);
      edges.push([x1, y1, x2, y2]);
    }
  }
  return { circle: false, edges };
}
