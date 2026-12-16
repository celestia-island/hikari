/**
 * nodeCanvasTypes.ts — Shared types for the HkNodeCanvas rendering base.
 *
 * These types are consumed by views (network topology, ladder diagram,
 * mind map) that build on HkNodeCanvas. They are framework-agnostic
 * (no Vue imports) so they can be used in pure computation modules too.
 */

// ── Camera & Bounds (re-exported from the main component) ────────────────

export interface NodeCanvasCamera {
  /** Zoom factor (1 = 1:1). */
  k: number;
  /** Translation of the content origin, in screen pixels. */
  x: number;
  /** Translation of the content origin, in screen pixels. */
  y: number;
}

export interface NodeCanvasBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface NodeCanvasSlotProps {
  camera: NodeCanvasCamera;
  viewport: { width: number; height: number };
  contentBounds: NodeCanvasBounds | null;
}

// ── Level of Detail ──────────────────────────────────────────────────────

/** Level of detail, derived from the camera zoom factor. */
export type LodLevel = "high" | "medium" | "low";

/** Zoom thresholds: at or above `medium` shows full detail, at or above
 *  `low` shows outlines + labels, below `low` shows outlines only. */
export interface LodThresholds {
  medium: number;
  low: number;
}

export const LOD_DEFAULTS: LodThresholds = {
  medium: 0.45,
  low: 0.18,
};

/** Compute the LOD level from a zoom factor and thresholds. */
export function computeLod(k: number, t: LodThresholds): LodLevel {
  if (k >= t.medium) return "high";
  if (k >= t.low) return "medium";
  return "low";
}

// ── Canvas Painter ───────────────────────────────────────────────────────

/** Context passed to canvas painters and the onFrame callback each frame. */
export interface NodeCanvasFrameContext {
  camera: NodeCanvasCamera;
  viewport: { width: number; height: number };
  /** Milliseconds since the last frame (for animations). */
  dt: number;
  /** Current LOD level. */
  lod: LodLevel;
  /** The Canvas2D context, already transformed to world coordinates. */
  ctx: CanvasRenderingContext2D;
}

/** A canvas painter: called every frame while mounted. Painters draw
 *  strokes, grids, pipes, edges — anything that benefits from Canvas2D
 *  performance. They draw in WORLD coordinates (the camera transform
 *  is already applied to the context). */
export interface NodeCanvasPainter {
  /** Unique identifier for registration/removal. */
  id: string;
  /** Called every frame. Draw in world coordinates. */
  draw: (frame: NodeCanvasFrameContext) => void;
  /** Painters with smaller z are drawn first (default 0). */
  z?: number;
}

// ── Edges ────────────────────────────────────────────────────────────────

/** How an edge is routed from source to target. */
export type EdgeRouting = "bezier" | "orthogonal" | "direct";

/** The side of a node an edge anchor sits on (compass short-hand). */
export type EdgeSide = "N" | "S" | "E" | "W";

/**
 * One explicit subpath of an edge's visible geometry. Hosts that compute
 * their own geometry (a bundled bus: thin stubs + one thick trunk) hand
 * the renderer ready-made path data instead of a from/to pair; the
 * renderer draws each subpath with its own stroke, and (when the edge
 * layer is interactive) puts a fat hit stroke over every one of them so
 * hovering any part of the bundle lights the whole edge.
 */
export interface EdgeSubpath {
  /** SVG path data, in world coordinates. MUST start with an absolute
   *  `M` command — subpaths are concatenated into ONE element for hit
   *  testing, where a relative `m` would chain off the previous
   *  subpath's endpoint instead of its own origin. */
  d: string;
  /** Stroke width in world units (defaults to the edge's `width`). */
  width?: number;
  /** Dashed override (defaults to the edge's `dashed`). */
  dashed?: boolean;
}

/** An edge between two points (or two nodes, resolved by the host). */
export interface NodeCanvasEdge {
  id: string;
  /** Source point in world coordinates. */
  from: { x: number; y: number };
  /** Target point in world coordinates. */
  to: { x: number; y: number };
  /** Semantic type — views can use this for styling. */
  type?: string;
  /** Label rendered at the edge midpoint. */
  label?: string;
  /** Override the global routing strategy for this edge. */
  routing?: EdgeRouting;
  /** Stroke color (CSS color value or CSS variable name). */
  color?: string;
  /** Stroke width in world units. */
  width?: number;
  /** Dashed line. */
  dashed?: boolean;
  /** Side of the source the edge leaves from. When set, the routing's
   *  control geometry extends along that side's normal (a `fromSide: "S"`
   *  edge drops DOWN out of the anchor) instead of guessing from dx. */
  fromSide?: EdgeSide;
  /** Side of the target the edge arrives on (see `fromSide`). */
  toSide?: EdgeSide;
  /** Explicit visible geometry override (bus trunk + stubs, hand-routed
   *  runs, …). `from`/`to` remain authoritative for the label midpoint
   *  and any hit fallback. */
  subpaths?: EdgeSubpath[];
}

// ── Edge Geometry (pure functions) ───────────────────────────────────────

/** The subset of an edge the geometry helpers actually read. */
export type EdgeGeomInput = Pick<NodeCanvasEdge, "from" | "to"> &
  Partial<Pick<NodeCanvasEdge, "fromSide" | "toSide" | "routing" | "subpaths">>;

const SIDE_NORMALS: Record<EdgeSide, { x: number; y: number }> = {
  N: { x: 0, y: -1 },
  S: { x: 0, y: 1 },
  E: { x: 1, y: 0 },
  W: { x: -1, y: 0 },
};

/** Point `d` world units from `p` along a side's outward normal. */
export function sideOffset(
  p: { x: number; y: number },
  side: EdgeSide,
  d: number,
): { x: number; y: number } {
  const n = SIDE_NORMALS[side];
  return { x: p.x + n.x * d, y: p.y + n.y * d };
}

/** The entry side opposite an exit side (an `E` exit pairs with a `W` entry). */
export function oppositeSide(side: EdgeSide): EdgeSide {
  switch (side) {
    case "N": return "S";
    case "S": return "N";
    case "E": return "W";
    case "W": return "E";
  }
}

/** Compute an SVG path string for an edge using the given routing. */
export function edgePath(
  edge: EdgeGeomInput,
  routing: EdgeRouting,
): string {
  // An explicit geometry override wins over any routing.
  if (edge.subpaths && edge.subpaths.length > 0) return edge.subpaths[0].d;
  const { from, to } = edge;
  switch (routing) {
    case "direct":
      return `M ${from.x} ${from.y} L ${to.x} ${to.y}`;
    case "orthogonal":
      return orthogonalPath(from, to, edge.fromSide, edge.toSide);
    case "bezier":
    default:
      return bezierPath(from, to, edge.fromSide, edge.toSide);
  }
}

/** Control-point extension along the flow axis, in world units. */
function sideExtent(
  from: { x: number; y: number },
  to: { x: number; y: number },
  fromSide: EdgeSide,
): number {
  const vertical = fromSide === "N" || fromSide === "S";
  const span = vertical ? Math.abs(to.y - from.y) : Math.abs(to.x - from.x);
  return Math.max(span * 0.4, 40);
}

/** The two sides a bezier run leaves and arrives along. An absent entry side
 *  is the classic horizontal exit, and an absent arrival side is the opposite
 *  of the exit — which is what keeps an unsided run's geometry byte-for-byte
 *  where it was. */
function resolvedSides(
  fromSide: EdgeSide | undefined,
  toSide: EdgeSide | undefined,
): { from: EdgeSide; to: EdgeSide } {
  const from = fromSide ?? "E";
  return { from, to: toSide ?? oppositeSide(from) };
}

/** The two control points of the cubic the bezier routing draws, handles
 *  extending along the anchor side normals. Shared by the path writer and the
 *  polyline reader so the drawn curve and the hit-tested one are one curve. */
function bezierHandles(
  from: { x: number; y: number },
  to: { x: number; y: number },
  fromSide?: EdgeSide,
  toSide?: EdgeSide,
): { cp1: { x: number; y: number }; cp2: { x: number; y: number } } {
  const sides = resolvedSides(fromSide, toSide);
  const d = sideExtent(from, to, sides.from);
  return {
    cp1: sideOffset(from, sides.from, d),
    cp2: sideOffset(to, sides.to, d),
  };
}

/** Cubic bezier. Control points extend along the anchor side normals
 *  (default: the classic horizontal 40% offsets — identical geometry for
 *  unsided edges, so existing canvases do not move by a pixel). */
function bezierPath(
  from: { x: number; y: number },
  to: { x: number; y: number },
  fromSide?: EdgeSide,
  toSide?: EdgeSide,
): string {
  const { cp1, cp2 } = bezierHandles(from, to, fromSide, toSide);
  return `M ${from.x} ${from.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${to.x} ${to.y}`;
}

/** How far an orthogonal stub leaves its anchor along the side normal. */
export const ORTHO_STUB = 24;

/** A fresh copy of a caller's point: every polyline this module answers with
 *  holds its own points, so a caller writing to one cannot reach the edge it
 *  asked about. */
function copyPoint(p: { x: number; y: number }): { x: number; y: number } {
  return { x: p.x, y: p.y };
}

/** Corner points of the Manhattan run `orthogonalPath` writes. Without sides:
 *  the classic horizontal → vertical → horizontal elbow. With a vertical exit
 *  side the run drops out of the anchor first and elbows through the vertical
 *  midpoint instead — the shape a top-down layered graph reads best. */
function orthogonalPoints(
  from: { x: number; y: number },
  to: { x: number; y: number },
  fromSide?: EdgeSide,
  toSide?: EdgeSide,
): { x: number; y: number }[] {
  const verticalFirst =
    fromSide === "N" || fromSide === "S" || toSide === "N" || toSide === "S";
  if (!verticalFirst) {
    const midX = (from.x + to.x) / 2;
    return [copyPoint(from), { x: midX, y: from.y }, { x: midX, y: to.y }, copyPoint(to)];
  }
  const a = fromSide ? sideOffset(from, fromSide, ORTHO_STUB) : from;
  const b = toSide ? sideOffset(to, toSide, ORTHO_STUB) : to;
  const midY = (a.y + b.y) / 2;
  const points = [copyPoint(from)];
  if (fromSide) points.push(a);
  points.push({ x: a.x, y: midY }, { x: b.x, y: midY });
  if (toSide) points.push(b);
  points.push(copyPoint(to));
  return points;
}

/** Manhattan routing (see `orthogonalPoints`). */
function orthogonalPath(
  from: { x: number; y: number },
  to: { x: number; y: number },
  fromSide?: EdgeSide,
  toSide?: EdgeSide,
): string {
  return pathFromPoints(orthogonalPoints(from, to, fromSide, toSide));
}

/** Write a polyline as absolute `M`/`L` path data — the format every routing
 *  above emits, so a polyline and the stroke drawn from it stay one shape. */
function pathFromPoints(points: readonly { x: number; y: number }[]): string {
  return points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
    .join(" ");
}

/** Default FLOOR on the chords `edgeRoutePolyline` spends on one cubic. It is
 *  a floor, not the count: a curve is sampled as finely as `ROUTE_CURVE_ERROR`
 *  requires, and this only keeps a nearly straight one from collapsing to a
 *  two-chord walk (which would make a terminus read on a chord rather than on
 *  the curve near it). */
const ROUTE_CURVE_STEPS = 16;

/**
 * Hard ceiling on the chords one cubic may cost, caller's floor included.
 *
 * The adaptive count is `ceil(√((3/4)·d₂ / budget))` — the code below, with
 * `budget` the caller's radius quarter — so at the 0.25 default 256 chords
 * hold the bound while `d₂ ≤ 4·budget·256²/3 ≈ 21845`, which the shipped
 * routing reaches at a span of about 21400 world units (a diagonal run;
 * measured with the formula in `ROUTE_CURVE_ERROR`). PAST THAT SPAN THE
 * CEILING BINDS AND THE BOUND NO LONGER HOLDS: the walk stays 256 chords and
 * the deviation grows linearly with the span again — measured through the
 * walk at 0.350 units at span 30000, 1.167 at 100000, 11.671 at 1000000.
 * What that costs, exactly:
 *
 *  - the smallest hit radius `maxZoom` 4 can produce is 1.25 world units (the
 *    10-screen-pixel floor over `k` = 4, halved; any stroke 1.0 wide or less
 *    lands there), and the default 1.5 stroke's is 1.875;
 *  - so the clamped walk still lands inside the radius for a long way past the
 *    crossing — measured through `edgeAt`, radii 1.25 and 1.875 still resolve
 *    a point on the curve at spans past 80000, while the thin-stroke radii
 *    0.125 and 0.25 lose it at about 12000 and 40000;
 *  - past that span a pointer ON the curve can resolve to `null` at high zoom
 *    — degradation, not a hang: the walk is bounded, the answer is a miss.
 *
 * The trade is deliberate: a pointer event never walks an unbounded point
 * list. `nodeCanvasTypes.polyline.test.ts` pins both sides of it — the bound
 * up to the crossing, and the clamped walk at an extreme span.
 */
export const ROUTE_CURVE_MAX_STEPS = 256;

/**
 * DEFAULT error budget for `edgeRoutePolyline`'s bezier walk, in world units:
 * how far the flattened line may sit from the cubic it stands for.
 *
 * A uniform-t chord walk of a cubic is off by at most (3/4)·d₂/n², where d₂ is
 * the second difference `max(|P₀−2P₁+P₂|, |P₁−2P₂+P₃|)` and `n` the chord
 * count. This module does not prove that bound (a review round of its own is
 * the wrong place to re-derive a known one); it takes it as the design
 * number, and `nodeCanvasTypes.polyline.test.ts` measures the deviation of
 * the actual shipped curves against it instead of trusting it.
 *
 * THIS NUMBER IS A DEFAULT, NOT THE INVARIANT. It is a world constant, while
 * the radius a pointer resolves against is not: `edgeHitWidth({width}, k)/2
 * = max(2.5·width, 10/k)/2`, which falls to `1.25·width` once zoom passes
 * the screen-pixel floor. For the default 1.5 stroke that floor is 1.875
 * world units and never shrinks, but a hairline stroke is another matter —
 * at width 0.2 the radius is 0.25, i.e. exactly this budget, and below that
 * the error would exceed it. Zoom alone does not do it (`maxZoom` is a host
 * setting, and the stroke term holds the radius up); a thin STROKE does.
 *
 * So the invariant that matters belongs to the caller that has a radius:
 * pass `deviation = radius / 4` and the walk is sized against the radius it
 * will be judged by. `HkNodeCanvas.edgeAt` does exactly that. This constant
 * is what a caller with no radius in hand gets, and the module documents the
 * regime it is safe in rather than pretending it is universal.
 */
export const ROUTE_CURVE_ERROR = 0.25;

/** The geometric inputs a routing reads. `subpaths` is deliberately outside
 *  this pick: explicit path data is the host's own geometry, and no anchor
 *  pair re-derives it, so a polyline here describes the anchor-to-anchor
 *  route only. */
export type EdgeRouteInput = Pick<EdgeGeomInput, "from" | "to" | "fromSide" | "toSide">;

/** The second difference of a cubic's control polygon: the length term the
 *  flattening error is proportional to (see `ROUTE_CURVE_ERROR`). */
function secondDifference(
  from: { x: number; y: number },
  cp1: { x: number; y: number },
  cp2: { x: number; y: number },
  to: { x: number; y: number },
): number {
  const a = Math.hypot(from.x - 2 * cp1.x + cp2.x, from.y - 2 * cp1.y + cp2.y);
  const b = Math.hypot(cp1.x - 2 * cp2.x + to.x, cp1.y - 2 * cp2.y + to.y);
  return Math.max(a, b);
}

/** Sample the cubic the bezier routing draws, as `steps` chords. */
function bezierPolyline(
  from: { x: number; y: number },
  to: { x: number; y: number },
  fromSide: EdgeSide | undefined,
  toSide: EdgeSide | undefined,
  steps: number,
  deviation: number,
): { x: number; y: number }[] {
  const { cp1, cp2 } = bezierHandles(from, to, fromSide, toSide);
  // The chord count comes from the curve's own second difference rather than
  // from its span: a long, gentle curve needs few chords and a short, sharply
  // bent one needs many, and only d₂ separates them. A NaN / infinite /
  // negative argument is not a chord count at all and falls back to the
  // default floor, so a degenerate call still returns a route; a NaN in the
  // COORDINATES makes `needed` NaN too and the floor answers the same way
  // rather than producing an empty walk.
  const floor = Number.isFinite(steps) && steps >= 1 ? Math.floor(steps) : ROUTE_CURVE_STEPS;
  // The budget is a caller's number, not the constant: a hit test passes the
  // radius it will judge against, so the walk stays inside the radius it is
  // actually used with instead of inside a world constant that a thin stroke
  // or a deep zoom can undercut.
  const budget = Number.isFinite(deviation) && deviation > 0 ? deviation : ROUTE_CURVE_ERROR;
  const needed = Math.ceil(Math.sqrt((0.75 * secondDifference(from, cp1, cp2, to)) / budget));
  const wanted = Number.isFinite(needed) && needed > floor ? needed : floor;
  const count = Math.min(wanted, ROUTE_CURVE_MAX_STEPS);
  const points: { x: number; y: number }[] = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const u = 1 - t;
    points.push({
      x: u * u * u * from.x + 3 * u * u * t * cp1.x + 3 * u * t * t * cp2.x + t * t * t * to.x,
      y: u * u * u * from.y + 3 * u * u * t * cp1.y + 3 * u * t * t * cp2.y + t * t * t * to.y,
    });
  }
  return points;
}

/**
 * The route the edge layer draws, as a world-space polyline — the geometry a
 *  pointer hit test needs when the surface has no DOM stroke to enter.
 *
 * It is the same route `edgePath` writes for `direct` and `orthogonal` (the
 * elbows are the same corner points; the path is those points joined), and a
 * flattening of the same cubic for `bezier`. Nothing here re-invents the
 * routing: the point builders are shared with the path writers, so the drawn
 * geometry and the hit-tested geometry cannot drift into two different
 * curves.
 *
 * The bezier walk is adaptive, and `curveSteps` is a FLOOR rather than the
 * chord count: the walk takes whichever is larger, the caller's floor or the
 * count the curve's own second difference needs to stay within
 * `ROUTE_CURVE_ERROR`. A fixed count cannot do that job — the deviation of a
 * uniform-t walk grows with the square of the chord length, so one number
 * that is generous on a short edge is several units off on a long one, and a
 * pointer on the drawn line then resolves to no edge at all.
 * `ROUTE_CURVE_MAX_STEPS` caps the walk, caller's floor included, so a
 * pointer event never walks an unbounded point list.
 *
 * `deviation` is the error budget the walk is sized against, in caller
 * units, and `ROUTE_CURVE_ERROR` only its default. A CALLER THAT JUDGES
 * AGAINST A HIT RADIUS SHOULD PASS ITS OWN: `ROUTE_CURVE_ERROR` is a world
 * constant while a hit radius is not — `edgeHitWidth({ width }, k) / 2`
 * shrinks to `1.25 · width` at high zoom, which for a hairline stroke is
 * below 0.25 and would let the flattening error outgrow the radius it is
 * measured against. `HkNodeCanvas` passes `radius / 4` for exactly that
 * reason (`edgeAt`), so its guarantee is a fraction of the radius rather
 * than a fraction of a world unit.
 *
 * SEMANTIC CHANGE for a caller that passes a count: `curveSteps` used to BE
 * the number of chords; it is now a lower bound. `curveSteps: 8` yields AT
 * LEAST 8 chords — on a curve that needs 96 it yields 96, and on one that
 * needs 25 it yields 25, so the "exactly 8" a caller used to get is gone.
 * Values below 1 (zero, negative) and non-finite ones are not a chord count
 * at all and fall back to the default floor of 16, so a degenerate argument
 * still returns a route; a positive count is taken as given. Nothing inside
 * this repo passes one today — the component uses the default and the tests
 * pass a floor deliberately.
 *
 * An edge carrying `subpaths` is NOT described here: `edgePath` emits the
 * host's own path data for it, which this function does not read back. A
 * surface that authored those runs owns their points (see `EdgeSubpath`) and
 * hit-tests them itself; this function answers the anchor-to-anchor route.
 */
export function edgeRoutePolyline(
  edge: EdgeRouteInput,
  routing: EdgeRouting,
  curveSteps: number = ROUTE_CURVE_STEPS,
  deviation: number = ROUTE_CURVE_ERROR,
): { x: number; y: number }[] {
  const { from, to } = edge;
  switch (routing) {
    case "direct":
      return [copyPoint(from), copyPoint(to)];
    case "orthogonal":
      return orthogonalPoints(from, to, edge.fromSide, edge.toSide);
    case "bezier":
    default:
      return bezierPolyline(from, to, edge.fromSide, edge.toSide, curveSteps, deviation);
  }
}

/**
 * Invisible hit-stroke width (world units) for an edge at camera zoom
 * `k`: never thinner than 2.5× the visible stroke, and never thinner
 * than ~10 SCREEN pixels once the camera zooms out (the SVG layer is
 * inside the camera transform, so world widths shrink on screen).
 */
export function edgeHitWidth(
  edge: Pick<NodeCanvasEdge, "width">,
  k: number,
): number {
  return Math.max((edge.width ?? 1.5) * 2.5, 10 / Math.max(k, 0.01));
}

/** Compute the midpoint of an edge (for label placement). */
export function edgeMidpoint(
  edge: Pick<NodeCanvasEdge, "from" | "to">,
  routing: EdgeRouting,
): { x: number; y: number } {
  const { from, to } = edge;
  if (routing === "orthogonal") {
    const midX = (from.x + to.x) / 2;
    return { x: midX, y: (from.y + to.y) / 2 };
  }
  return { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
}

// ── Camera bounds clamp ──────────────────────────────────────────────────

/** How far past the content hull the camera may push it, as a fraction of
 *  the viewport size per axis (0.5 = the hull may leave at most half a
 *  viewport of itself past the visible edge — no farther). */
export const CANVAS_BOUNDS_MARGIN = 0.5;

/** Clamp a camera so the content cannot be dragged out of reach.
 *
 *  The binding geometry is the content hull — the axis-aligned envelope of
 *  every component on the canvas (the hull's x/y extremes are exactly what
 *  a pure translation can bind against). The camera is clamped so the
 *  viewport's world window keeps intersecting that hull expanded by
 *  `marginFactor` viewport sizes per axis: at the limit the hull itself
 *  sits exactly `marginFactor` of a viewport outside the visible edge, and
 *  past that the outward drag is refused.
 *
 *  Degenerate inputs pass the camera through unchanged: no bounds (the
 *  host gave none), a non-finite or empty hull, an unmeasured viewport, a
 *  non-finite zoom, or a coordinate combination whose clamp range is not
 *  finite (an astronomically placed hull) — a clamped camera is only ever
 *  returned finite, because the browser drops the whole transform
 *  otherwise. */
export function clampCameraToBounds(
  camera: NodeCanvasCamera,
  bounds: NodeCanvasBounds | null,
  viewport: { width: number; height: number },
  marginFactor: number = CANVAS_BOUNDS_MARGIN,
): NodeCanvasCamera {
  if (
    !bounds ||
    !(bounds.width > 0) ||
    !(bounds.height > 0) ||
    !Number.isFinite(bounds.x) ||
    !Number.isFinite(bounds.y) ||
    !(viewport.width > 0) ||
    !(viewport.height > 0)
  ) {
    return camera;
  }
  const { k } = camera;
  if (!Number.isFinite(k) || k <= 0) return camera;
  if (!Number.isFinite(camera.x) || !Number.isFinite(camera.y)) return camera;
  // The viewport's world window is [-x/k, (W-x)/k]; "keep intersecting the
  // hull expanded by (f·W/k, f·H/k) world units" solves to these
  // translation ranges. The viewport fraction cancels the zoom — the
  // margin is a SCREEN distance (half a viewport) at any k.
  const xLow = -k * (bounds.x + bounds.width) - marginFactor * viewport.width;
  const xHigh = viewport.width - k * bounds.x + marginFactor * viewport.width;
  const yLow = -k * (bounds.y + bounds.height) - marginFactor * viewport.height;
  const yHigh = viewport.height - k * bounds.y + marginFactor * viewport.height;
  // bounds.width/height > 0 keeps both intervals non-empty (dust aside);
  // the finiteness guard refuses a hull so far out the range overflows —
  // a non-finite translation would drop the whole transform.
  if (!(xLow <= xHigh) || !(yLow <= yHigh)) return camera;
  if (
    !Number.isFinite(xLow) || !Number.isFinite(xHigh)
    || !Number.isFinite(yLow) || !Number.isFinite(yHigh)
  ) {
    return camera;
  }
  return {
    k,
    x: Math.min(xHigh, Math.max(xLow, camera.x)),
    y: Math.min(yHigh, Math.max(yLow, camera.y)),
  };
}

// ── Print ────────────────────────────────────────────────────────────────

export type PrintPaper = "a4-landscape" | "a3-landscape" | "auto";

/** Paper dimensions in CSS pixels at 96 DPI. */
export const PAPER_SIZES: Record<PrintPaper, { width: number; height: number } | null> = {
  "a4-landscape": { width: 1122.5, height: 793.7 },
  "a3-landscape": { width: 1587.4, height: 1122.5 },
  auto: null,
};
