/**
 * edgeTube — the 3D edge primitive: a tube swept along a polyline (feed it
 * `createBezierEdge3D`'s samples), or a dashed line for a dashed edge.
 *
 * HkBoard draws its 2D edges as SVG paths; the library had no 3D counterpart,
 * so every 3D graph routed its own tubes privately. This is the one builder
 * to share instead. WHICH points make the edge (the routing) stays the
 * consumer's — this module only gives them thickness and ink.
 *
 * Both branches follow the same curve (a CatmullRom through the points) at
 * the same resolution, so toggling `dashed` on an edge keeps its path.
 * Imports three statically like every scene3d builder; nothing pulls it in
 * but a host that imports it.
 *
 * Ownership: the caller owns what this returns. Add it to the scene, and
 * tear it down with `disposeCardSubtree` (extrudedCard) — it frees any
 * Object3D's geometry and material exactly once, which is all this
 * builder allocates; there is no handle to keep.
 */
import * as THREE from "three";

/** A polyline point: a plain tuple or an existing Vector3. */
export type EdgePoint = readonly [number, number, number] | THREE.Vector3;

export interface EdgeTubeOptions {
  /** Tube radius in world units (solid edges). */
  radius?: number;
  /** CSS colour or hex. Unset keeps three's own white — a themed host
   *  passes its ink (and may retint `material.color` later). */
  color?: THREE.ColorRepresentation;
  /** A dashed edge: a `LineSegments` with `LineDashedMaterial` instead of
   *  a solid tube mesh. */
  dashed?: boolean;
  /** Dash and gap length in world units (dashed edges). */
  dashSize?: number;
  gapSize?: number;
  /** Segments along the curve (both branches). */
  tubularSegments?: number;
  /** Sides around the tube (solid edges). */
  radialSegments?: number;
}

// Starting points for scenes measured in the board's own units (a card is
// ~18 deep, a wiring terminal ~2.2 in radius: a wire about as thick as a
// terminal pin). Reasoned from those, not visually tuned — a host overrides.
/** Default tube radius, world units. */
export const EDGE_TUBE_DEFAULT_RADIUS = 0.8;
/** Default dash length, world units. */
export const EDGE_TUBE_DEFAULT_DASH = 8;
/** Default gap length, world units. */
export const EDGE_TUBE_DEFAULT_GAP = 6;
/** Default curve resolution — three's own TubeGeometry default. */
export const EDGE_TUBE_DEFAULT_SEGMENTS = 64;
/** Sides around the tube when unset — three's own TubeGeometry default. */
const DEFAULT_RADIAL_SEGMENTS = 8;
/** A tube needs two rings to sweep between and three sides to have an
 *  inside: a count below these is raised to them, not built. */
const MIN_TUBULAR_SEGMENTS = 2;
const MIN_RADIAL_SEGMENTS = 3;
/** Points within this distance (world units) of the first one are one
 *  spot: a tube through them is a dot, not an edge. Exact `equals` misses
 *  the float noise a sampler leaves on coincident ends (3.0000000000000004
 *  beside 3), and three then sweeps a 585-vertex nothing. */
const SPOT_EPSILON = 1e-6;

const toVector3 = (p: EdgePoint): THREE.Vector3 =>
  p instanceof THREE.Vector3 ? p : new THREE.Vector3(p[0], p[1], p[2]);

/** `v` when it is a finite number, else `fallback`. */
const finiteOr = (v: number | undefined, fallback: number): number =>
  v !== undefined && Number.isFinite(v) ? v : fallback;

/** A segment count: finite (else `fallback`), whole, and at least `min`. */
const segmentCount = (v: number | undefined, fallback: number, min: number): number =>
  Math.max(min, Math.floor(finiteOr(v, fallback)));

/**
 * Build a 3D edge through `points`.
 *
 * Returns a `Mesh` (TubeGeometry over a CatmullRomCurve3, MeshStandardMaterial
 * so the scene's lights shade it), or — with `dashed` — a `LineSegments`
 * whose LineDashedMaterial has its line distances computed (the material
 * reads that attribute; without it the line renders solid).
 *
 * Returns `null` for a polyline that has nothing to sweep — fewer than two
 * points, a non-finite point (it poisons the bounding sphere), or every
 * point on the first — rather than throwing: a host drawing thousands of
 * data-sourced edges must not lose its scene to one bad edge.
 *
 * The numeric options are sanitized on the way in, for the same reason: a
 * non-finite one is its default (NaN would poison the positions or throw
 * inside three), and a segment count is then floored and raised to its
 * minimum — 0 or a negative count threw in both branches, or built an
 * all-NaN or empty geometry.
 */
export function createEdgeTube(
  points: readonly EdgePoint[],
  opts: EdgeTubeOptions = {},
): THREE.Mesh | THREE.LineSegments | null {
  const pts = points.map(toVector3);
  if (pts.length < 2 || pts.some((p) => !Number.isFinite(p.x + p.y + p.z))) return null;
  const first = pts[0]!;
  if (pts.every((p) => p.distanceToSquared(first) <= SPOT_EPSILON * SPOT_EPSILON)) return null;

  const segments = segmentCount(opts.tubularSegments, EDGE_TUBE_DEFAULT_SEGMENTS, MIN_TUBULAR_SEGMENTS);
  const color = opts.color;
  const materialOptions = color !== undefined ? { color } : {};

  if (opts.dashed) {
    // Consecutive pairs share a vertex, so the dashed material's distance
    // accumulates ALONG the edge (per pair it would restart at zero and
    // every dash would begin together).
    const sampled = new THREE.CatmullRomCurve3(pts).getPoints(segments);
    const pairs: THREE.Vector3[] = [];
    for (let i = 1; i < sampled.length; i++) pairs.push(sampled[i - 1]!, sampled[i]!);
    const line = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(pairs),
      new THREE.LineDashedMaterial({
        ...materialOptions,
        dashSize: finiteOr(opts.dashSize, EDGE_TUBE_DEFAULT_DASH),
        gapSize: finiteOr(opts.gapSize, EDGE_TUBE_DEFAULT_GAP),
      }),
    );
    line.computeLineDistances();
    return line;
  }

  const curve = new THREE.CatmullRomCurve3(pts);
  const geometry = new THREE.TubeGeometry(
    curve,
    segments,
    finiteOr(opts.radius, EDGE_TUBE_DEFAULT_RADIUS),
    segmentCount(opts.radialSegments, DEFAULT_RADIAL_SEGMENTS, MIN_RADIAL_SEGMENTS),
    false,
  );
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial(materialOptions));
}
