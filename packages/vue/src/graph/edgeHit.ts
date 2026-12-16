// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.
/**
 * edgeHit.ts — pointer hit-testing for graph edges.
 *
 * A surface whose edges are drawn instead of laid out (a Canvas2D painter
 * layer, a hit-tested SVG path, a keyboard/ARIA walk) has no DOM node to
 * receive the pointer, so hover and pick targeting run as plain geometry:
 * the nearest edge whose polyline passes within a tolerance of the pointer
 * wins.
 *
 * What this module is NOT: it knows no graph. An edge here is an id plus the
 * polyline the surface actually drew — no routing, no anchors, no cascade,
 * no layers, no camera. A domain's own routed record (a product's routed
 * edge, a board edge, a laid-out mermaid run) is converted at the call site,
 * and the conversion is the point: the geometry that answers "what did the person
 * point at" has to be the geometry that was drawn, not a second model of it.
 *
 * The coordinate system is the caller's, and one unit of it is one unit of
 * `tolerance`: callers convert a screen point into the same space they drew
 * in (world units on a zoomable surface) and pass the tolerance in those
 * units, so the effective radius stays ~constant on screen at any camera
 * zoom. `HkNodeCanvas` is the shipped example: it converts with the live
 * camera and takes the radius from `edgeHitWidth` — the half-width of the fat
 * invisible stroke its own DOM hit layer draws — so a canvas that paints its
 * edges itself resolves the pointer over the same WIDTH around the same
 * drawn line as one that does. Width parity is the claim, not identical
 * answers: overlaps and host-authored `subpaths` differ by design, and
 * `HkNodeCanvas.edgeAt` spells both out.
 *
 * The algorithm is the one an upstream implementation of this same idea
 * already uses, ported with the same seams: `segDist2` private,
 * `edgeDistance` per edge, `nearestEdge` over a roster, `nearestTerminus` for
 * the reconnect step, and `edgeById` as the id resolver. The only structural
 * change is what the roster is: that implementation hands over a routed
 * SCENE and this module takes the edge list, because the scene half of that
 * type is the domain's (its routing, its layout, its layer vocabulary).
 *
 * upstream: `packages/webui/src/scada/edgeHit.ts` (103 lines). It is named by
 * PATH, not by product, so a reader can diff the two without this file
 * teaching a domain vocabulary it does not use. Each DELIBERATE deviation
 * from it is flagged here rather than left to be re-derived:
 *
 *  - `kind` is OPTIONAL and opaque; the upstream's equivalent key is a
 *    required slot on every routed edge. A caller with no kinds simply omits
 *    it, and `nearestEdge`'s hidden set then matches nothing.
 *  - a polyline without two points is out of reach (`edgeDistance` answers
 *    `Infinity`) instead of being read through a terminus list it does not
 *    have: `nearestTerminus` takes its two ends from the polyline itself, so
 *    a degenerate edge has no ends to report.
 *  - `Point2` is `readonly` (see below); the upstream's is mutable.
 *
 * Pure functions only — no Vue import, no DOM, no clock, no randomness.
 */

/** A point in the caller's own coordinate space: `[x, y]`. The same tuple
 *  shape the algorithm's source uses — kept so the two copies diff line by
 *  line — with `readonly` added here: a hit test reads these arrays and never
 *  writes them, and a caller's own array stays usable either way. */
export type Point2 = readonly [number, number];

/**
 * One edge as the pointer sees it: its id, the polyline the surface drew, and
 * optionally the kind that `nearestEdge`'s hidden set is matched against.
 *
 * `points` is a polyline in draw order — a curve is already flattened by the
 * caller, because how finely a curve is sampled is a rendering decision, not
 * a hit-testing one. A self-loop is a closed polyline: its two ends are the
 * same point.
 *
 * `kind` is deliberately opaque: a layer key, a line medium, a style tag —
 * whatever the surface groups its lines by. This module never interprets it;
 * it only compares it against the caller's own hidden set.
 */
export interface EdgePolyline {
  readonly id: string;
  readonly points: readonly Point2[];
  readonly kind?: string;
}

/** Squared distance from p to segment ab. */
function segDist2(p: Point2, a: Point2, b: Point2): number {
  const abx = b[0] - a[0];
  const aby = b[1] - a[1];
  const apx = p[0] - a[0];
  const apy = p[1] - a[1];
  const len2 = abx * abx + aby * aby;
  let t = len2 === 0 ? 0 : (apx * abx + apy * aby) / len2;
  t = Math.max(0, Math.min(1, t));
  const dx = apx - t * abx;
  const dy = apy - t * aby;
  return dx * dx + dy * dy;
}

/**
 * Distance from a point to an edge's polyline, in the caller's units.
 *
 * A polyline shorter than two points has no segment to measure against and
 * answers `Infinity` — the arithmetic's own answer, kept rather than special-
 * cased, so a degenerate edge can never win a hit.
 */
export function edgeDistance(edge: EdgePolyline, p: Point2): number {
  let best = Infinity;
  const pts = edge.points;
  for (let i = 1; i < pts.length; i++) {
    best = Math.min(best, segDist2(p, pts[i - 1], pts[i]));
  }
  return Math.sqrt(best);
}

/** The nearest edge to a pointer, and how far away it is. */
export interface EdgeHit {
  readonly id: string;
  readonly dist: number;
}

/**
 * The nearest edge under a tolerance, skipping hidden line kinds.
 *
 * Layer-inactive edges still hit (they are drawn, just faded) — the caller
 * decides whether faded lines should be interactive; the default here is yes
 * (a switched-off layer is a viewing filter, not a different drawing). The
 * tolerance is inclusive, and the nearest candidate wins outright: two edges
 * in THIS list the same distance away resolve to the earlier one in the
 * roster, so the answer is a function of the list too. A caller that buckets
 * edges by radius and keeps the first bucket's winner on a strict `<` keeps
 * the earlier BUCKET on a tie, not the earlier edge — say so where it does.
 */
export function nearestEdge(
  edges: readonly EdgePolyline[],
  p: Point2,
  tolerance: number,
  hiddenKinds?: ReadonlySet<string>,
): EdgeHit | null {
  let best: EdgeHit | null = null;
  for (const e of edges) {
    if (hiddenKinds !== undefined && e.kind !== undefined && hiddenKinds.has(e.kind)) continue;
    const d = edgeDistance(e, p);
    if (d <= tolerance && (!best || d < best.dist)) {
      best = { id: e.id, dist: d };
    }
  }
  return best;
}

/** The two ends of a polyline, in draw order: `[first, last]`. A polyline
 *  needs two POINTS to have two ends; whether they coincide is a property of
 *  the drawing, not of the test — a closed self-loop really does come back
 *  to where it started, and reporting that point as both ends is what lets a
 *  caller tell "this end" from "the other" on a loop. */
function edgeEnds(points: readonly Point2[]): readonly Point2[] {
  if (points.length < 2) return [];
  return [points[0], points[points.length - 1]];
}

/** A terminus the pointer is near: which edge, and which end of it. */
export interface TerminusHit {
  readonly id: string;
  /** 0 = the from-end (the polyline's first point), 1 = the to-end. */
  readonly end: 0 | 1;
  readonly at: Point2;
}

/**
 * The nearest edge TERMINUS under a tolerance (reconnect step 1: "which end am
 * I pulling off this edge"). `edgeId` restricts the search to one edge when
 * the caller already knows which line the person grabbed.
 *
 * The termini are the polyline's own ends, so a surface that drew a wire from
 * its first point to its last gets the from/to ends a routed record carries
 * without a second field to keep in sync.
 */
export function nearestTerminus(
  edges: readonly EdgePolyline[],
  p: Point2,
  tolerance: number,
  edgeId?: string,
): TerminusHit | null {
  let best: TerminusHit | null = null;
  let bestD = tolerance;
  for (const e of edges) {
    if (edgeId != null && e.id !== edgeId) continue;
    const ends = edgeEnds(e.points);
    for (let i = 0; i < ends.length; i++) {
      const at = ends[i];
      const d = Math.hypot(p[0] - at[0], p[1] - at[1]);
      if (d <= bestD) {
        bestD = d;
        best = { id: e.id, end: i === 0 ? 0 : 1, at };
      }
    }
  }
  return best;
}

/** Resolve an edge id back to the record the caller handed in. */
export function edgeById(
  edges: readonly EdgePolyline[],
  id: string,
): EdgePolyline | null {
  return edges.find((e) => e.id === id) ?? null;
}
