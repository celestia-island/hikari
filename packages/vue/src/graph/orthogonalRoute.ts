// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.
/**
 * orthogonalRoute.ts — obstacle-aware orthogonal routing for graph edges.
 *
 * The board family's edge geometry is shape-fixed: an elbow is whatever the two
 * anchors and their side normals say, and nothing in between is consulted. When
 * the natural elbow runs through an obstacle rect, the wire visibly cuts
 * through it — and where the host paints those rects ABOVE the wire layer the
 * wire disappears under them. This module adds the missing awareness while
 * PRESERVING the clean look of an unobstructed scene:
 *
 *   1. FAST PATH — the plain elbow shape (`routeBetween`) is generated first
 *      and tested against the obstacle set. In a clean scene that shape is
 *      already clear, so the output is identical to the shape-only router's.
 *   2. SLOW PATH — a Hanan-style routing graph over candidate X/Y rails
 *      (obstacle borders inflated by margin M, anchor/stub coordinates,
 *      everything clamped into a bbox grown by at least 120 px on each side so
 *      detours have room OUTSIDE the grid). Vertices strictly inside an
 *      inflated obstacle are dropped; grid edges are the axis-aligned runs
 *      between adjacent vertices whose segment stays clear of the INFLATED
 *      obstacles. Endpoints join through VIRTUAL CONNECTION HOPS: the anchor
 *      reaches every free vertex whose axis-aligned hop clears all obstacles
 *      that do not CONTAIN the anchor itself (escape out of the endpoint's own
 *      obstacle is legal; foreign territory is strictly blocked). Dijkstra over (vertex,
 *      incoming-direction) states with a bend penalty prefers few bends; every
 *      enumeration and the priority queue tie-break deterministically ((cost,
 *      vertex id, direction order E/N/W/S)), so identical inputs ALWAYS produce
 *      identical output — no randomness anywhere.
 *
 * Touching policy: segments that merely GRAZE an obstacle border (zero-overlap
 * contact) do not count as crossings — "crossing" means entering with positive
 * length. Obstacles containing an endpoint EXEMPT that endpoint's connection
 * hops, and only those, by exception; every other segment is tested against
 * every obstacle at full strictness.
 *
 * Escape policy: a wire leaving its own obstacle must be able to reach its own
 * attachment point without the router fighting it, and must not be able to use
 * that as permission to tunnel. The exemption is split by WHERE the endpoint
 * sits:
 *
 *   - STRICTLY INSIDE the obstacle → the endpoint is a small rect the wire
 *     terminates AT (its centre) → the whole terminal segment is exempt; a wire
 *     that vanished under its own terminal rect would be unreadable.
 *   - ON THE BORDER → the endpoint sits on a border it shares with other wires →
 *     at most BORDER_ESCAPE px of overlap, i.e. one outward stub. Leaving is
 *     legal; tunnelling is not.
 *
 * Joint pass: a caller may route several wires in one loop, handing each call
 * the rails the earlier wires already took (`railsOf` produces them from a
 * routed polyline). What this module guarantees about those rails depends on a
 * flag:
 *
 *   - `forbidOccupied = true` — a hard gate. Segments and hops that would run
 *     along an occupied rail are refused, so the call returns an alternative
 *     lane or `null`; covering an earlier wire is not an option.
 *   - `forbidOccupied = false` (default) — a SOFT cost (`RAIL_PENALTY` per
 *     shared pixel plus the parallel lanes beside each occupied rail as extra
 *     candidates). The search prefers any clear alternative, and still returns
 *     a collinear run when the input leaves no rail-free way through.
 *
 * The separation LOOP itself — placing the wires in one deterministic order and
 * shifting a conflicting run perpendicular until it is clear — is the caller's
 * (the first host called it `routeJoint`; it is not part of this module).
 * Nothing here is random: the same input always yields the same rails.
 *
 * Contract: `routeOrthogonal` returns `null` when no detour exists (e.g. a
 * fully enclosed target) instead of throwing — the caller keeps its own shape.
 * All functions are world-px pure; endpoints stay exactly on their anchors.
 *
 * Ported from the first host's `avoidRouter.ts` (plus the two geometry
 * helpers it calls, `stubOut` / `routeBetween`): the algorithm and every
 * constant are ported line for line, so the host that shipped it gets the same
 * polylines back from the same inputs. The edits are the types (`Point2`,
 * `Rect` and `Anchor` here instead of the source's scene types), four
 * equivalence-preserving rewrites the local lint requires (both heap pops
 * replace a non-null assertion with an explicit guard, the direction loop walks
 * an `as const` tuple instead of casting its index, and `routeBetween` drops
 * a cast on its own return value), and this prose.
 * No domain vocabulary in the API: obstacles are rects, endpoints are anchor
 * points, and the module knows nothing about what a node means.
 */

/**
 * A world-px point, in the pair form the axis-aligned math indexes directly.
 *
 * READONLY, deliberately: a returned polyline is data, and no caller may move a
 * vertex of a route it was handed. The one consequence a host has to know about
 * is that `readonly [number, number]` is NOT assignable to a MUTABLE
 * `[number, number]` slot, so a host whose own model declares
 * `points: [number, number][]` copies the polylines in (a spread of each pair,
 * `pts.map((p) => [p[0], p[1]])`) rather than storing this module's return
 * value directly. Reading a point, indexing it and passing it back in are all
 * unaffected — `Anchor` and `Rect` are structural, and every argument that
 * takes a `Point2` accepts this shape as-is.
 */
export type Point2 = readonly [number, number];

/**
 * A world-px axis-aligned rect. Field-for-field the board's `BoardNodeRect`,
 * so a node's own rect travels in without an adapter.
 */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The four node borders an edge can leave through. */
export type AnchorSide = "N" | "E" | "S" | "W";

/**
 * One routing endpoint: the world-px point an edge attaches to, plus the border
 * it leaves through. Structural, so a host's own anchor (a point pair carrying
 * a `side`) is assignable unchanged.
 */
export interface Anchor {
  0: number;
  1: number;
  side: AnchorSide;
}

/** Clearance kept around obstacles when DETOURING (slow path only). */
const MARGIN = 10;
/** Cost added per direction change — prefers few bends over raw shortest. */
const BEND_PENALTY = 14;
/** Room reserved outside the content bbox for detours (each side, min). */
const BBOX_PAD = 120;
/** Safety valve: refuse Dijkstra above this vertex count (fallback legacy). */
const MAX_VERTICES = 40000;
/** Cost multiplier for running ALONG a rail another wire already occupies.
 *  One overlap pixel therefore costs as much as RAIL_PENALTY clear pixels:
 *  the search prefers a long way round over drawing two wires on top of
 *  each other, but still returns the shorter way when that is the only way
 *  through (never a silent failure). */
const RAIL_PENALTY = 25;
/** Shared escape allowed at the very terminus of a wire (two wires leaving the
 *  same attachment point share one stub — a junction, drawn as one line).
 *  Measured from either of the two anchor points of the wire being routed. */
export const SHARED_END = 36;

/** How far every wire exits its anchor along the side normal before turning. */
const STUB = 18;
/** Extra drop for two opposing horizontal runs (a feedback wire). */
const FEEDBACK_DROP = 44;

const EPS = 1e-9;
/** Microscopic shrink applied to rects during hit tests so that travel
 *  exactly ALONG an inflated border stays legal (graze != crossing). */
const SHRINK = 1e-6;

/** Own-obstacle overlap tolerated when an endpoint sits ON the border: one
 *  outward stub (STUB = 18) plus slack. Tunnelling through one's own node is
 *  longer than this for every rect a layout can express. */
const BORDER_ESCAPE = 20;

const DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0], // E
  [0, -1], // N
  [-1, 0], // W
  [0, 1], // S
];

/** The same order as a literal tuple, so the direction loop stays typed
 *  without a cast. */
const DIRECTION_ORDER = [0, 1, 2, 3] as const;

const inflate = (r: Rect, by: number): Rect => ({
  x: r.x - by,
  y: r.y - by,
  w: r.w + by * 2,
  h: r.h + by * 2,
});

/**
 * Parametric [t0, t1] span where segment p->q lies inside rect r, or null.
 * Per-axis Liang-Barsky clipping (segments here are axis-aligned); the rect is
 * shrunk microscopically so border grazing doesn't count as a hit.
 */
function clipSpan(p: Point2, q: Point2, r: Rect): [number, number] | null {
  const rr: Rect = {
    x: r.x + SHRINK,
    y: r.y + SHRINK,
    w: Math.max(0, r.w - SHRINK * 2),
    h: Math.max(0, r.h - SHRINK * 2),
  };
  let t0 = 0;
  let t1 = 1;
  const axes = [
    { d: q[0] - p[0], v: p[0], lo: rr.x, hi: rr.x + rr.w },
    { d: q[1] - p[1], v: p[1], lo: rr.y, hi: rr.y + rr.h },
  ];
  for (const ax of axes) {
    if (Math.abs(ax.d) < EPS) {
      if (ax.v < ax.lo || ax.v > ax.hi) return null;
      continue;
    }
    let ta = (ax.lo - ax.v) / ax.d;
    let tb = (ax.hi - ax.v) / ax.d;
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta);
    t1 = Math.min(t1, tb);
    if (t0 >= t1) return null;
  }
  return [t0, t1];
}

/** Positive-length overlap between segment p->q and rect r (closed test). */
function segHitsRect(p: Point2, q: Point2, r: Rect): boolean {
  const span = clipSpan(p, q, r);
  if (!span) return false;
  const segLen = Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]);
  return (span[1] - span[0]) * segLen > EPS;
}

/**
 * Like `segHitsRect`, but overlap within `exemptPx` arc-length of p is
 * tolerated. Pass `Infinity` for obstacles that contain the anchor itself
 * (escape out of the endpoint's own obstacle), 0 otherwise.
 */
function segHitsRectExempt(
  p: Point2,
  q: Point2,
  r: Rect,
  exemptPx = 0,
): boolean {
  const span = clipSpan(p, q, r);
  if (!span) return false;
  const segLen = Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]);
  return (span[1] - span[0]) * segLen - exemptPx > EPS;
}

/**
 * True when no polyline segment crosses any obstacle inflated by `margin`.
 * Border grazing does NOT count (see the module doc); degenerate zero-length
 * segments are ignored.
 */
export function clearPath(points: Point2[], obstacles: Rect[], margin = 0): boolean {
  const obs = margin > 0 ? obstacles.map((r) => inflate(r, margin)) : obstacles;
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1];
    const q = points[i];
    if (p[0] === q[0] && p[1] === q[1]) continue;
    for (const r of obs) {
      if (segHitsRect(p, q, r)) return false;
    }
  }
  return true;
}

/** Closed-rect containment (anchors sit ON borders -> they count as inside). */
const containsPt = (r: Rect, p: Point2): boolean =>
  p[0] >= r.x && p[0] <= r.x + r.w && p[1] >= r.y && p[1] <= r.y + r.h;

/** STRICTLY inside: the endpoint is a terminal rect's centre, not a shared
 *  border. Kept separate from `containsPt` because the two get different
 *  escape allowances (see BORDER_ESCAPE). */
const insidePt = (r: Rect, p: Point2): boolean =>
  p[0] > r.x && p[0] < r.x + r.w && p[1] > r.y && p[1] < r.y + r.h;

/**
 * Clearance check used to ACCEPT a full fast-path route shape: like
 * `clearPath`, but an obstacle that CONTAINS an endpoint tolerates the escape
 * out of it — leaving one's own node is legal, touching anything foreign is
 * not. Messenger: how much of that own obstacle the terminal segment may cover
 * (Infinity for a rect the endpoint sits inside, BORDER_ESCAPE for the one whose
 * border it sits on).
 */
function pathClearForRoute(pts: Point2[], obstacles: Rect[]): boolean {
  if (pts.length < 2) return true;
  const start = pts[0];
  const end = pts[pts.length - 1];
  const allowance = (o: Rect, pt: Point2): number =>
    insidePt(o, pt) ? Infinity : containsPt(o, pt) ? BORDER_ESCAPE : 0;
  const startAllow = new Map<Rect, number>();
  const endAllow = new Map<Rect, number>();
  for (const o of obstacles) {
    startAllow.set(o, allowance(o, start));
    endAllow.set(o, allowance(o, end));
  }
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1];
    const q = pts[i];
    if (p[0] === q[0] && p[1] === q[1]) continue;
    const startSeg = i === 1;
    const endSeg = i === pts.length - 1;
    for (const r of obstacles) {
      // The endpoint's own obstacle: tolerated for the allowed escape;
      // everything else stays fully blocking.
      const own = Math.max(
        startSeg ? startAllow.get(r) ?? 0 : 0,
        endSeg ? endAllow.get(r) ?? 0 : 0,
      );
      if (segHitsRectExempt(p, q, r, own)) return false;
    }
  }
  return true;
}

/** Merge duplicate consecutive points, then drop redundant collinear ones. */
function simplifyPolyline(pts: Point2[]): Point2[] {
  const deduped = pts.filter(
    (p, i) => i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1],
  );
  if (deduped.length < 3) return deduped;
  const out: Point2[] = [deduped[0]];
  for (let i = 1; i < deduped.length - 1; i++) {
    const a = out[out.length - 1];
    const b = deduped[i];
    const c = deduped[i + 1];
    const cross =
      (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(cross) > EPS) out.push(b);
  }
  out.push(deduped[deduped.length - 1]);
  return out;
}

const uniqSorted = (vals: number[]): number[] =>
  [...new Set(vals.filter(Number.isFinite))].sort((a, b) => a - b);

const dedupePoints = (pts: Point2[]): Point2[] =>
  pts.filter((p, i) => i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]);

/**
 * Extend an anchor point along its side normal. The fast path and the
 * connection hops share this stub concept, so a host that changes one changes
 * both.
 */
export function stubOut(a: Anchor, d = STUB): Point2 {
  switch (a.side) {
    case "N": return [a[0], a[1] - d];
    case "S": return [a[0], a[1] + d];
    case "W": return [a[0] - d, a[1]];
    default: return [a[0] + d, a[1]];
  }
}

/**
 * Strict-orthogonal shape-only router: every leg of a multi-segment run is
 * axis-aligned. One deliberate exception comes from the source and is kept:
 * two facing horizontal anchors whose rows differ by LESS THAN ONE PX take the
 * straight branch (`Math.abs(a[1] - b[1]) < 1`) and come out as a single
 * two-point run that is very slightly oblique. Treating that sub-pixel pair as
 * a straight line is the normalised behaviour a clean scene relies on.
 * This is the fast path's first attempt: whatever it returns is what a clean
 * scene keeps, so a host switching to `routeOrthogonal` sees no visual change
 * where nothing blocked the wire.
 */
export function routeBetween(a: Anchor, b: Anchor): Point2[] {
  const ao = stubOut(a);
  const bo = stubOut(b);
  const horiz = (s: AnchorSide): boolean => s === "E" || s === "W";
  const pts: Point2[] = [];

  if (horiz(a.side) && horiz(b.side)) {
    const forward =
      (a.side === "E" && b[0] > a[0] && b.side === "W") ||
      (a.side === "W" && b[0] < a[0] && b.side === "E");
    if (forward && Math.abs(a[1] - b[1]) < 1) {
      pts.push([a[0], a[1]], [b[0], b[1]]);
    } else if (forward) {
      const mx = (ao[0] + bo[0]) / 2;
      pts.push([a[0], a[1]], [ao[0], ao[1]], [mx, ao[1]], [mx, bo[1]], [bo[0], bo[1]], [b[0], b[1]]);
    } else {
      // Feedback / opposing runs: drop below both, then across.
      const yU = Math.max(ao[1], bo[1]) + FEEDBACK_DROP;
      pts.push([a[0], a[1]], [ao[0], ao[1]], [ao[0], yU], [bo[0], yU], [bo[0], bo[1]], [b[0], b[1]]);
    }
  } else if (horiz(a.side)) {
    // a horizontal, b vertical: corner at (bo.x, ao.y).
    pts.push([a[0], a[1]], [ao[0], ao[1]], [bo[0], ao[1]], [bo[0], bo[1]], [b[0], b[1]]);
  } else if (horiz(b.side)) {
    pts.push([a[0], a[1]], [ao[0], ao[1]], [ao[0], bo[1]], [bo[0], bo[1]], [b[0], b[1]]);
  } else {
    const my = (ao[1] + bo[1]) / 2;
    pts.push([a[0], a[1]], [ao[0], ao[1]], [ao[0], my], [bo[0], my], [bo[0], bo[1]], [b[0], b[1]]);
  }
  return dedupePoints(pts);
}

/** True when no segment of `pts` shares a rail with an earlier wire. */
function railFree(pts: Point2[], occupied: Rail[]): boolean {
  if (!occupied.length) return true;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1];
    const q = pts[i];
    if (p[0] === q[0] && p[1] === q[1]) continue;
    if (railCost(p, q, occupied, pts[0], pts[pts.length - 1]) > 0) return false;
  }
  return true;
}

/** A rail another wire already occupies: one axis-aligned segment plus the
 *  stretch of that wire that is SHARED territory (the terminal stubs). */
export interface Rail {
  axis: "h" | "v";
  fixed: number;
  lo: number;
  hi: number;
  /** Whole-wire endpoints; used to ensure a junction exemption applies only
   *  when the other wire actually shares that terminus. */
  from?: Point2;
  to?: Point2;
  /** Absolute axis interval + the terminus that owns it. A one-segment wire
   *  can have TWO disjoint windows, one at either end. */
  exempt: Array<[number, number, Point2]>;
}

/** Collect the occupied rails of already-placed wires. Overlaps inside a
 *  wire's own terminal stubs are marked exempt: two wires that leave the SAME
 *  attachment point share ONE stub (a junction), and forcing them apart there
 *  would be dishonest about the attachment the caller gave them. */
export function railsOf(points: Point2[], sharedEnd = SHARED_END): Rail[] {
  const out: Rail[] = [];
  if (points.length < 2) return out;
  // Arc length along the polyline, so the exempt windows are per position.
  const arc: number[] = [0];
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i - 1];
    const [x2, y2] = points[i];
    arc.push(arc[i - 1] + Math.abs(x2 - x1) + Math.abs(y2 - y1));
  }
  const total = arc[arc.length - 1];
  // Never exempt a whole short wire: duplicate connections remain visible
  // to the router even when their two terminal windows would meet.
  const allowTerminals = total > sharedEnd * 2;
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i - 1];
    const [x2, y2] = points[i];
    if (x1 === x2 && y1 === y2) continue;
    const axis: "h" | "v" = y1 === y2 ? "h" : "v";
    const fixed = axis === "h" ? y1 : x1;
    const lo = axis === "h" ? Math.min(x1, x2) : Math.min(y1, y2);
    const hi = axis === "h" ? Math.max(x1, x2) : Math.max(y1, y2);
    const length = hi - lo;
    const segStart = arc[i - 1];
    const forward = axis === "h" ? x2 >= x1 : y2 >= y1;
    // Work in distance-from-segment-START coordinates first. Reversed
    // segments put the wire's start at the geometric HI end, so converting
    // only after clipping keeps both directions correct.
    const offset = (distance: number): number => forward ? lo + distance : hi - distance;
    const windows: Array<[number, number, Point2]> = [];
    const startEnd = Math.min(length, Math.max(0, sharedEnd - segStart));
    if (allowTerminals && startEnd > 0) {
      const a = offset(0);
      const b = offset(startEnd);
      windows.push([Math.min(a, b), Math.max(a, b), points[0]]);
    }
    const endStart = Math.min(length, Math.max(0, total - sharedEnd - segStart));
    if (allowTerminals && endStart < length) {
      const a = offset(endStart);
      const b = offset(length);
      windows.push([Math.min(a, b), Math.max(a, b), points[points.length - 1]]);
    }
    windows.sort((a, b) => a[0] - b[0]);
    out.push({
      axis,
      fixed,
      lo,
      hi,
      from: points[0],
      to: points[points.length - 1],
      exempt: windows,
    });
  }
  return out;
}

/** Positive-length collinear overlap between two rails, ignoring the
 *  terminal windows. Returns the overlap length (0 = clear). */
export function railOverlap(a: Rail, b: Rail): number {
  if (a.axis !== b.axis || Math.abs(a.fixed - b.fixed) > 1e-9) return 0;
  const lo = Math.max(a.lo, b.lo);
  const hi = Math.min(a.hi, b.hi);
  // Subtract a terminal window ONLY when the other wire shares its owning
  // endpoint. A free endpoint near a rail is not a shared junction.
  const windows: Array<[number, number]> = [];
  const same = (p: Point2, q: Point2): boolean => p[0] === q[0] && p[1] === q[1];
  for (const [rail, other] of [[a, b], [b, a]] as const) {
    if (!other.from || !other.to) continue;
    for (const [wlo, whi, terminus] of rail.exempt) {
      if (same(terminus, other.from) || same(terminus, other.to)) windows.push([wlo, whi]);
    }
  }
  windows.sort((p, q) => p[0] - q[0]);
  let best = 0;
  let cursor = lo;
  for (const [wlo, whi] of windows) {
    if (wlo > cursor) best = Math.max(best, Math.min(wlo, hi) - cursor);
    cursor = Math.max(cursor, whi);
    if (cursor >= hi) break;
  }
  if (cursor < hi) best = Math.max(best, hi - cursor);
  return best > 1e-6 ? best : 0;
}

/** Cost of running a candidate segment along already-occupied rails. */
function railCost(
  p: Point2,
  q: Point2,
  rails: Rail[],
  wireFrom?: Point2,
  wireTo?: Point2,
): number {
  if (!rails.length) return 0;
  const axis: "h" | "v" = p[1] === q[1] ? "h" : "v";
  const fixed = axis === "h" ? p[1] : p[0];
  const lo = Math.min(axis === "h" ? p[0] : p[1], axis === "h" ? q[0] : q[1]);
  const hi = Math.max(axis === "h" ? p[0] : p[1], axis === "h" ? q[0] : q[1]);
  let cost = 0;
  for (const r of rails) {
    if (r.axis !== axis || Math.abs(r.fixed - fixed) > 1e-9) continue;
    cost += railOverlap(r, { axis, fixed, lo, hi, from: wireFrom, to: wireTo, exempt: [] });
  }
  return cost * RAIL_PENALTY;
}

/**
 * Obstacle-aware strict-orthogonal router.
 *
 * Returns an axis-aligned polyline from exactly `a` to exactly `b`, or
 * `null` when no detour could be found (the caller keeps its own shape — this
 * function does not throw). A clean input resolves through the fast path and
 * comes back identical to the plain `routeBetween` result.
 */
export function routeOrthogonal(
  a: Anchor,
  b: Anchor,
  obstacles: Rect[],
  bbox?: Rect,
  /** Rails already taken by wires placed earlier in the joint pass. The
   *  search pays RAIL_PENALTY per shared pixel; the fast path is only kept
   *  when it does not reuse one. */
  occupied: Rail[] = [],
  /** Try the no-overlap lane first. The caller may still retry with the
   *  finite soft penalty for genuinely enclosed, hand-authored scenes. */
  forbidOccupied = false,
): Point2[] | null {
  // Fast path: the shape-only result stays identical where nothing blocks it.
  const legacy = routeBetween(a, b);
  if (pathClearForRoute(legacy, obstacles) && railFree(legacy, occupied)) {
    return legacy;
  }

  // Slow path: Hanan-style rail grid + state-space Dijkstra.
  const ao = stubOut(a);
  const bo = stubOut(b);

  // Content bounds (obstacles | anchors | stubs).
  let cMinX = Infinity;
  let cMinY = Infinity;
  let cMaxX = -Infinity;
  let cMaxY = -Infinity;
  const grow = (x: number, y: number): void => {
    cMinX = Math.min(cMinX, x);
    cMaxX = Math.max(cMaxX, x);
    cMinY = Math.min(cMinY, y);
    cMaxY = Math.max(cMaxY, y);
  };
  for (const o of obstacles) {
    grow(o.x, o.y);
    grow(o.x + o.w, o.y + o.h);
  }
  for (const p of [a, b, ao, bo]) grow(p[0], p[1]);

  const rngX0 = Math.min(bbox?.x ?? Infinity, cMinX) - BBOX_PAD;
  const rngX1 = Math.max(bbox ? bbox.x + bbox.w : -Infinity, cMaxX) + BBOX_PAD;
  const rngY0 = Math.min(bbox?.y ?? Infinity, cMinY) - BBOX_PAD;
  const rngY1 = Math.max(bbox ? bbox.y + bbox.h : -Infinity, cMaxY) + BBOX_PAD;

  const candXs: number[] = [];
  const candYs: number[] = [];
  for (const o of obstacles) {
    candXs.push(o.x - MARGIN, o.x + o.w + MARGIN);
    candYs.push(o.y - MARGIN, o.y + o.h + MARGIN);
  }
  // Parallel lanes beside occupied rails make a zero-overlap detour
  // representable instead of merely charging more for the same collision.
  for (const rail of occupied) {
    const target = rail.axis === "v" ? candXs : candYs;
    target.push(rail.fixed - MARGIN, rail.fixed + MARGIN);
  }
  candXs.push(a[0], ao[0], b[0], bo[0]);
  candYs.push(a[1], ao[1], b[1], bo[1]);
  const xs = uniqSorted(candXs).filter((v) => v >= rngX0 && v <= rngX1);
  const ys = uniqSorted(candYs).filter((v) => v >= rngY0 && v <= rngY1);

  const nx = xs.length;
  const ny = ys.length;
  if (!nx || !ny || nx * ny > MAX_VERTICES) return null;

  // Free vertices: not strictly inside any inflated obstacle.
  const inflated = obstacles.map((o) => inflate(o, MARGIN));
  const free = new Uint8Array(nx * ny).fill(1);
  for (let ix = 0; ix < nx; ix++) {
    for (let iy = 0; iy < ny; iy++) {
      const x = xs[ix];
      const y = ys[iy];
      for (const o of inflated) {
        if (x > o.x && x < o.x + o.w && y > o.y && y < o.y + o.h) {
          free[ix * ny + iy] = 0;
          break;
        }
      }
    }
  }

  const keepRailsClear = occupied.length > 0;
  const aPt: Point2 = [a[0], a[1]];
  const bPt: Point2 = [b[0], b[1]];
  // The endpoint's own obstacle — exempt during ITS connection hops, by the
  // same split the fast-path check uses: a rect the endpoint sits INSIDE is
  // exempt for the whole segment (the wire has to reach that centre), a rect
  // whose BORDER it sits on only for one outward stub.
  const aBlockers = new Map<Rect, number>();
  const bBlockers = new Map<Rect, number>();
  for (const o of obstacles) {
    aBlockers.set(o, insidePt(o, aPt) ? Infinity : containsPt(o, aPt) ? BORDER_ESCAPE : 0);
    bBlockers.set(o, insidePt(o, bPt) ? Infinity : containsPt(o, bPt) ? BORDER_ESCAPE : 0);
  }

  /** Escape-hop legality: the endpoint's own obstacle exempt as far as its
   *  allowance reaches, everything else strict. */
  const hopClear = (
    p: Point2,
    q: Point2,
    blockers: Map<Rect, number>,
  ): boolean => {
    for (const r of obstacles) {
      if (segHitsRectExempt(p, q, r, blockers.get(r) ?? 0)) {
        return false;
      }
    }
    return true;
  };

  // State-space Dijkstra over (vertex, incoming direction). One extra
  // pseudo-vertex — the a-endpoint as virtual source — realizes the source
  // escape hops; the b-endpoint drains implicitly: every settled vertex
  // aligned with b offers an axis-aligned terminal hop (cheapest wins), so
  // packing of small terminal rects (whose inflation zones fuse into walls)
  // still finds exits a single stub ray would miss.
  const NV = nx * ny;
  const NS = (NV + 2) * 4;
  const VA = NV; // pseudo-id of the a-endpoint
  const dist = new Float64Array(NS).fill(Infinity);
  const settled = new Uint8Array(NS);
  const prevV = new Int32Array(NS).fill(-1);

  // Min-heap keyed lexicographically on [cost, vertexId, dir] — total
  // order, so pop order (and hence relaxation outcome) is deterministic.
  const heap: number[][] = [];
  const heapLess = (A: number[], B: number[]): boolean =>
    A[0] !== B[0]
      ? A[0] < B[0]
      : A[1] !== B[1]
        ? A[1] < B[1]
        : A[2] < B[2];
  const heapPush = (item: number[]): void => {
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (heapLess(heap[i], heap[parent])) {
        [heap[i], heap[parent]] = [heap[parent], heap[i]];
        i = parent;
      } else break;
    }
  };
  const heapPop = (): number[] | null => {
    const top = heap[0];
    const last = heap.pop();
    if (last === undefined || top === undefined) return null;
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && heapLess(heap[l], heap[m])) m = l;
        if (r < heap.length && heapLess(heap[r], heap[m])) m = r;
        if (m === i) break;
        [heap[i], heap[m]] = [heap[m], heap[i]];
        i = m;
      }
    }
    return top;
  };

  // Best known finish: cheapest (state settled at a free vertex) +
  // axis-aligned drain hop into b, tie-broken by (cost, vid, dir).
  let bestEndState = -1;
  let bestEndCost = Infinity;
  let bestEndVid = -1;

  dist[VA * 4 + 3] = 0; // virtual start slot (sentinel dir slot 3)
  heapPush([0, VA, 3]);

  while (heap.length) {
    const top = heapPop();
    if (top === null) break;
    const state = top[1] * 4 + top[2];
    if (settled[state]) continue;
    settled[state] = 1;
    const vid = top[1];
    const here = dist[state];

    if (vid === VA) {
      // Source escape hops: try EVERY free vertex whose axis-aligned hop
      // from the a anchor is legal (enumerated in deterministic index
      // order). The hop's axis becomes the incoming direction of its
      // landing state, feeding the bend penalty correctly.
      for (let nix = 0; nix < nx; nix++) {
        for (let niy = 0; niy < ny; niy++) {
          const nvid = nix * ny + niy;
          if (!free[nvid]) continue;
          const vx = xs[nix];
          const vy = ys[niy];
          // Axis-aligned hop required: share one coordinate with a.
          let hopDir = -1;
          if (vy === aPt[1]) hopDir = vx > aPt[0] ? 0 : vx < aPt[0] ? 2 : -1;
          else if (vx === aPt[0]) hopDir = vy > aPt[1] ? 3 : vy < aPt[1] ? 1 : -1;
          if (hopDir < 0) continue;
          if (!hopClear(aPt, [vx, vy], aBlockers)) continue;
          const len = Math.abs(vx - aPt[0]) + Math.abs(vy - aPt[1]);
          const hopCost = keepRailsClear ? railCost(aPt, [vx, vy], occupied, aPt, bPt) : 0;
          if (forbidOccupied && hopCost > 0) continue;
          const nstate = nvid * 4 + hopDir;
          if (here + len + hopCost < dist[nstate]) {
            dist[nstate] = here + len + hopCost;
            prevV[nstate] = VA * 4 + 3;
            heapPush([here + len + hopCost, nvid, hopDir]);
          }
        }
      }
      continue;
    }

    // Drain candidate: settling any free vertex aligned with b offers an
    // axis-aligned terminal hop into it; remember the cheapest such finish
    // (ties broken by vertex id, then natural settle order).
    {
      const vidX = xs[Math.floor(vid / ny)];
      const vidY = ys[vid % ny];
      if (vidX === bPt[0] || vidY === bPt[1]) {
        const vpt: Point2 = [vidX, vidY];
        if (hopClear(vpt, bPt, bBlockers)) {
          const drainCost = keepRailsClear ? railCost([vidX, vidY], bPt, occupied, aPt, bPt) : 0;
          if (forbidOccupied && drainCost > 0) {
            // This aligned drain would cover an earlier wire; another vertex
            // may still offer a clear terminal hop.
          } else {
            const endCost =
              here +
              Math.abs(vidX - bPt[0]) +
              Math.abs(vidY - bPt[1]) +
              drainCost;
            if (
              endCost < bestEndCost ||
              (endCost === bestEndCost &&
                (bestEndVid < 0 || vid < bestEndVid))
            ) {
              bestEndCost = endCost;
              bestEndState = state;
              bestEndVid = vid;
            }
          }
        }
      }
    }

    const ix = Math.floor(vid / ny);
    const iy = vid % ny;
    const ux = xs[ix];
    const uy = ys[iy];
    for (const d of DIRECTION_ORDER) {
      const nix = ix + DIRS[d][0];
      const niy = iy + DIRS[d][1];
      if (nix < 0 || nix >= nx || niy < 0 || niy >= ny) continue;
      const nvid = nix * ny + niy;
      if (!free[nvid]) continue;
      const vx = xs[nix];
      const vy = ys[niy];
      let blocked = false;
      for (const o of inflated) {
        if (segHitsRect([ux, uy], [vx, vy], o)) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      const len = Math.abs(vx - ux) + Math.abs(vy - uy);
      const turn = top[2] < 3 && top[2] !== d ? BEND_PENALTY : 0;
      // Rail reuse is a SOFT cost (unlike the hard obstacle gate): the
      // search may still use an occupied rail when the input leaves no other
      // way through, it just prefers any clear alternative first.
      const reuse = keepRailsClear ? railCost([ux, uy], [vx, vy], occupied, aPt, bPt) : 0;
      if (forbidOccupied && reuse > 0) continue;
      const nd = here + len + turn + reuse;
      const nstate = nvid * 4 + d;
      // Strict `<`: ties keep the earlier (deterministically better-keyed)
      // path — relaxation outcome is fixed by the heap's total order.
      if (nd < dist[nstate]) {
        dist[nstate] = nd;
        prevV[nstate] = state;
        heapPush([nd, nvid, d]);
      }
    }
  }

  if (bestEndState < 0) return null; // enclosed / unreachable -> fall back

  // Reconstruct the vertex chain back to the virtual source.
  const chain: number[] = [];
  let s = bestEndState;
  while (s >= 0) {
    const vid = Math.floor(s / 4);
    if (vid < NV) chain.push(vid);
    const pv = prevV[s];
    if (pv < 0) break;
    s = pv;
  }
  chain.reverse();

  const pts: Point2[] = [aPt];
  for (const vid of chain) {
    pts.push([xs[Math.floor(vid / ny)], ys[vid % ny]]);
  }
  pts.push(bPt);

  return simplifyPolyline(pts);
}
