// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.
/**
 * orthogonalRoute.test.ts — the obstacle-aware orthogonal router.
 *
 * The judgements came up from the first host's `avoidRouter.test.ts` and
 * `avoidRouter.rails.test.ts`; that first file's second half drives a scene
 * compiler over its own JSON fixtures, so it stays with that host and only the
 * router's own contracts move here. The cases a domain-free module has to state
 * for itself (the bbox argument, the vertex-budget valve, the structural anchor
 * shape, the clearance margin) are added below.
 *
 * Every pinned polyline below is the shape the SOURCE implementation returned
 * for the same input — the lift is a port, so the numbers are a shared
 * measurement, not a snapshot of this file. The `MUT:` ids name the rows of
 * the PR's mutation table; each row is a source edit that reds a NAMED test in
 * this file, and its anchor sits on that same case.
 */
import { describe, expect, it } from "vitest";

import {
  SHARED_END,
  clearPath,
  railOverlap,
  railsOf,
  routeBetween,
  routeOrthogonal,
  stubOut,
  type Anchor,
  type AnchorSide,
  type Point2,
  type Rail,
  type Rect,
} from "./orthogonalRoute";

/** An endpoint in the router's own structural shape. */
const mkAnchor = (x: number, y: number, side: AnchorSide): Anchor => ({ 0: x, 1: y, side });

/** The SAME endpoint in a host's shape: a mutable pair with `side` attached
 *  (the source host builds its anchors this way). Assignable to {@link Anchor}
 *  without a cast, which is what makes the structural type worth having. */
const hostAnchor = (x: number, y: number, side: AnchorSide): Anchor => {
  const point: [number, number] = [x, y];
  return Object.assign(point, { side });
};

/** Wide enough that no detour is clipped by the bbox. */
const WIDE: Rect = { x: -600, y: -600, w: 1600, h: 1600 };

/** `routeOrthogonal`, with a null result failing on its own message. */
function mustRoute(
  a: Anchor,
  b: Anchor,
  obstacles: Rect[],
  bbox: Rect = WIDE,
  occupied: Rail[] = [],
  forbidOccupied = false,
): Point2[] {
  const out = routeOrthogonal(a, b, obstacles, bbox, occupied, forbidOccupied);
  if (out === null) throw new Error("routeOrthogonal returned null");
  return out;
}

/** Shared length between a polyline and a set of occupied rails. */
function sharedWith(points: Point2[], occupied: Rail[]): number {
  let total = 0;
  for (const mine of railsOf(points)) {
    for (const other of occupied) total += railOverlap(mine, other);
  }
  return total;
}

/** A rail's exemption windows as plain pairs (what a caller can act on). */
const windows = (rail: Rail): number[][] => rail.exempt.map(([lo, hi]) => [lo, hi]);

describe("routeOrthogonal — the fast path", () => {
  it("keeps the straight run when nothing blocks the corridor", () => {
    // A straight corridor has no intermediate vertex to lose either way, so the
    // grid happens to reproduce this shape too: this case pins the endpoint
    // arithmetic, NOT the fast path (see the anchor on the elbow case below).
    const pts = mustRoute(mkAnchor(0, 50, "E"), mkAnchor(100, 50, "W"), []);
    expect(pts).toEqual([[0, 50], [100, 50]]);
  });

  it("keeps the elbow shape of a clean scene byte for byte", () => {
    // MUT:fast-path — skipping the shape-only attempt (or refusing its clear
    // result) sends this through the grid, which drops the stub vertices and
    // the mid-lane bend and reds the pin below.
    // The whole point of the fast path: a scene with no obstacle in the way
    // gets the shape-only router's polyline, not a grid polyline that merely
    // happens to look like it.
    const a = mkAnchor(0, 50, "E");
    const b = mkAnchor(200, 150, "W");
    expect(mustRoute(a, b, [])).toEqual(routeBetween(a, b));
    expect(mustRoute(a, b, [])).toEqual([
      [0, 50],
      [18, 50],
      [100, 50],
      [100, 150],
      [182, 150],
      [200, 150],
    ]);
  });

  it("reaches a terminal-rect centre sitting strictly inside an obstacle", () => {
    // MUT:inside-escape — breaking the strictly-inside predicate takes the whole
    // inside-escape away: the shape-only run is refused and no connection hop
    // out of the rect is legal, so this call comes back null.
    const a = mkAnchor(100, 50, "E");
    const b = mkAnchor(400, 50, "W");
    const terminal: Rect = { x: 50, y: 0, w: 100, h: 100 };
    // 50 px of the terminal segment runs inside the rect: legal only because
    // the endpoint sits INSIDE it (a wire must be able to reach that centre).
    expect(mustRoute(a, b, [terminal])).toEqual([[100, 50], [400, 50]]);
    expect(mustRoute(a, b, [terminal])).toEqual(routeBetween(a, b));
  });

  it("leaves its own node border through one stub and detours instead of tunnelling", () => {
    // MUT:border-escape — an unbounded border exemption accepts the straight
    // run through the node it starts on, and this four-point detour collapses
    // back to the two-point legacy line.
    const own: Rect = { x: 90, y: 0, w: 100, h: 100 };
    const pts = mustRoute(mkAnchor(90, 50, "E"), mkAnchor(400, 50, "W"), [own]);
    expect(pts).toEqual([
      [90, 50],
      [90, 110],
      [400, 110],
      [400, 50],
    ]);
    expect(pts.length).toBeGreaterThan(2);
  });
});

describe("routeOrthogonal — the detour", () => {
  const square: Rect = { x: 70, y: 30, w: 40, h: 40 };

  it("goes around a rect parked in the corridor without crossing it", () => {
    const pts = mustRoute(mkAnchor(0, 50, "E"), mkAnchor(200, 50, "W"), [square]);
    // Endpoints stay EXACTLY on the anchors.
    expect(pts[0]).toEqual([0, 50]);
    expect(pts[pts.length - 1]).toEqual([200, 50]);
    // Every segment, interior included, clears the blocking rect.
    expect(clearPath(pts, [square])).toBe(true);
    // It went around rather than straight through.
    expect(pts).toEqual([
      [0, 50],
      [0, 80],
      [200, 80],
      [200, 50],
    ]);
  });

  it("keeps the detour margin clear of the rect it dodges", () => {
    // MUT:detour-margin — with MARGIN at 0 the grid may put its rails on the
    // rect's own border, and this inflated probe then reports a crossing.
    const pts = mustRoute(mkAnchor(0, 50, "E"), mkAnchor(200, 50, "W"), [square]);
    expect(clearPath(pts, [square], 10)).toBe(true);
  });

  it("clears both rects when the corridor holds two", () => {
    const obstacles: Rect[] = [square, { x: 130, y: -10, w: 30, h: 60 }];
    const pts = mustRoute(mkAnchor(0, 50, "E"), mkAnchor(200, 20, "W"), obstacles);
    expect(clearPath(pts, obstacles)).toBe(true);
    expect(pts).toEqual([
      [0, 50],
      [0, 80],
      [200, 80],
      [200, 20],
    ]);
  });

  it("stays axis-aligned on every segment of a detour", () => {
    const obstacles: Rect[] = [square, { x: 130, y: -10, w: 30, h: 60 }];
    const pts = mustRoute(mkAnchor(0, 50, "E"), mkAnchor(200, 20, "W"), obstacles);
    for (let i = 1; i < pts.length; i++) {
      const [x1, y1] = pts[i - 1];
      const [x2, y2] = pts[i];
      expect(x1 === x2 || y1 === y2, `segment ${i} not axis-aligned`).toBe(true);
    }
  });

  it("is deterministic: identical inputs produce identical output", () => {
    const obstacles: Rect[] = [square, { x: 130, y: -10, w: 30, h: 60 }];
    const a = mkAnchor(0, 50, "E");
    const b = mkAnchor(200, 20, "W");
    const first = routeOrthogonal(a, b, obstacles, WIDE);
    const second = routeOrthogonal(a, b, obstacles, WIDE);
    expect(first).toEqual(second);
    expect(JSON.stringify(first)).toBe(JSON.stringify(second));
  });

  it("returns null for an enclosed target instead of throwing", () => {
    // A vault CONTAINS the target (its own escape exemption applies), but four
    // slabs seal every lane out of it: each overlaps the vault with no graze
    // channel while none of them contains the target, so every hop or grid run
    // towards b enters foreign territory strictly.
    const obstacles: Rect[] = [
      { x: 100, y: 30, w: 100, h: 90 },
      { x: 190, y: -20, w: 60, h: 190 },
      { x: 50, y: -20, w: 60, h: 190 },
      { x: 50, y: -40, w: 200, h: 80 },
      { x: 50, y: 120, w: 200, h: 80 },
    ];
    expect(
      routeOrthogonal(mkAnchor(-50, 75, "E"), mkAnchor(150, 75, "W"), obstacles, WIDE),
    ).toBeNull();
  });

  it("routes the same way with no bbox argument", () => {
    // The bbox only reserves room OUTSIDE the content; without it the content
    // bounds plus BBOX_PAD are used, so the detour is unchanged.
    const a = mkAnchor(0, 50, "E");
    const b = mkAnchor(200, 50, "W");
    expect(routeOrthogonal(a, b, [square])).toEqual(routeOrthogonal(a, b, [square], WIDE));
  });

  it("refuses the grid above the vertex budget instead of routing", () => {
    // MUT:max-vertices — raising MAX_VERTICES lets this candidate grid through
    // and the call returns a polyline where the safety valve returns null.
    const fan: Rect[] = [{ x: 70, y: 30, w: 40, h: 40 }];
    for (let i = 0; i < 101; i++) fan.push({ x: i * 50, y: 1000 + i * 50, w: 10, h: 10 });
    expect(routeOrthogonal(mkAnchor(0, 50, "E"), mkAnchor(300, 50, "W"), fan, WIDE)).toBeNull();
  });
});

describe("routeOrthogonal — occupied rails", () => {
  const blocking: Rect = { x: 100, y: 200, w: 100, h: 60 };

  it("takes the clear parallel lane beside a rail an earlier wire already uses", () => {
    // MUT:rail-penalty — with the reuse penalty at 0 the shorter run along the
    // earlier wire's rail wins outright, and both the second pinned shape and
    // the zero-overlap probe below change.
    const occupied = railsOf([[0, 270], [300, 270]]);
    // Alone, this wire would squeeze past the rect on its bottom margin lane.
    expect(mustRoute(mkAnchor(0, 250, "E"), mkAnchor(300, 250, "W"), [blocking])).toEqual([
      [0, 250],
      [0, 270],
      [300, 270],
      [300, 250],
    ]);
    // With that lane already taken by an earlier wire it moves to the next one.
    const pts = mustRoute(
      mkAnchor(0, 250, "E"),
      mkAnchor(300, 250, "W"),
      [blocking],
      WIDE,
      occupied,
      true,
    );
    expect(pts).toEqual([
      [0, 250],
      [0, 280],
      [300, 280],
      [300, 250],
    ]);
    expect(sharedWith(pts, occupied)).toBe(0);
  });

  it("keeps the legacy shape when it already shares no rail", () => {
    // The positive half of the fast-path gate: an occupied rail far from the
    // corridor leaves the shape untouched.
    const a = mkAnchor(0, 50, "E");
    const b = mkAnchor(100, 50, "W");
    const elsewhere = railsOf([[0, 90], [100, 90]]);
    expect(mustRoute(a, b, [], WIDE, elsewhere)).toEqual(routeBetween(a, b));
    expect(sharedWith(mustRoute(a, b, [], WIDE, elsewhere), elsewhere)).toBe(0);
  });

  it("moves a clean legacy shape off a rail an earlier wire already covers", () => {
    // MUT:rail-free-gate — dropping `railFree` from the fast-path condition keeps
    // the two-point straight run: the shape is clear of obstacles, and only the
    // rail gate is asking it to move.
    const a = mkAnchor(0, 50, "E");
    const b = mkAnchor(100, 50, "W");
    const sameLine = railsOf([[0, 50], [100, 50]]);
    // The shape-only router would put the whole run on top of that wire.
    expect(routeBetween(a, b)).toEqual([
      [0, 50],
      [100, 50],
    ]);
    const pts = mustRoute(a, b, [], WIDE, sameLine);
    expect(pts).not.toEqual(routeBetween(a, b));
    expect(pts).toEqual([
      [0, 50],
      [0, 60],
      [100, 60],
      [100, 50],
    ]);
    expect(sharedWith(pts, sameLine)).toBe(0);
  });

  it("returns null when the caller forbids rails and every lane reuses one", () => {
    // MUT:forbid-occupied — with the three hard gates disarmed, the forbidden
    // mode degenerates into the soft one and this call returns the shared run
    // instead of null.
    const a = mkAnchor(0, 50, "E");
    const b = mkAnchor(100, 50, "W");
    // Every candidate lane the grid can reach sits on an occupied rail: the
    // content range of this input is y = -70..170 and the rails are every
    // 10 px across it, so no lane is rail-free.
    const lanes: Rail[] = [];
    for (let y = -70; y <= 170; y += 10) lanes.push(...railsOf([[0, y], [100, y]]));
    expect(lanes).toHaveLength(25);
    // The soft mode still routes (it pays the reuse penalty); the hard mode
    // refuses instead of covering an earlier wire. Both calls pass the SAME
    // bbox — here none, so the reachable lanes stay inside the rail band.
    expect(routeOrthogonal(a, b, [], undefined, lanes, false)).toEqual([
      [0, 50],
      [100, 50],
    ]);
    expect(routeOrthogonal(a, b, [], undefined, lanes, true)).toBeNull();
  });
});

describe("routeBetween — the shape-only router the fast path reuses", () => {
  it("builds the straight run for two facing horizontal anchors", () => {
    expect(routeBetween(mkAnchor(0, 50, "E"), mkAnchor(100, 50, "W"))).toEqual([[0, 50], [100, 50]]);
  });

  it("builds the mid-elbow run for two facing horizontal anchors on different rows", () => {
    expect(routeBetween(mkAnchor(0, 50, "E"), mkAnchor(200, 150, "W"))).toEqual([
      [0, 50],
      [18, 50],
      [100, 50],
      [100, 150],
      [182, 150],
      [200, 150],
    ]);
  });

  it("drops a feedback run below both stubs", () => {
    expect(routeBetween(mkAnchor(100, 50, "E"), mkAnchor(-100, 50, "W"))).toEqual([
      [100, 50],
      [118, 50],
      [118, 94],
      [-118, 94],
      [-118, 50],
      [-100, 50],
    ]);
  });

  it("builds one corner for mixed horizontal/vertical anchors", () => {
    expect(routeBetween(mkAnchor(0, 50, "E"), mkAnchor(200, 200, "N"))).toEqual([
      [0, 50],
      [18, 50],
      [200, 50],
      [200, 182],
      [200, 200],
    ]);
    expect(routeBetween(mkAnchor(0, 50, "S"), mkAnchor(200, 100, "W"))).toEqual([
      [0, 50],
      [0, 68],
      [0, 100],
      [182, 100],
      [200, 100],
    ]);
  });

  it("builds the mid-row run for two vertical anchors", () => {
    expect(routeBetween(mkAnchor(0, 0, "S"), mkAnchor(100, 200, "N"))).toEqual([
      [0, 0],
      [0, 18],
      [0, 100],
      [100, 100],
      [100, 182],
      [100, 200],
    ]);
  });

  it("accepts a host-shaped anchor without an adapter", () => {
    // Anchor is structural (`{0, 1, side}`), not a nominal class: a host's own
    // mutable pair carrying a `side` routes to exactly the same polyline.
    // The TYPE half of that contract (a host pair with `side` being assignable
    // at all) is enforced by the typecheck gate, not here; this case pins that
    // the value — `side` included — is what the router reads.
    expect(routeBetween(hostAnchor(0, 50, "E"), hostAnchor(100, 50, "W"))).toEqual([
      [0, 50],
      [100, 50],
    ]);
    expect(stubOut(hostAnchor(10, 20, "S"))).toEqual([10, 38]);
  });

  it("emits a sub-pixel same-height pair as one straight run", () => {
    // The straight branch is taken when |dy| < 1, so a half-pixel offset comes
    // back as the two-point pair — a shape both routers agree on: "strict
    // orthogonal" stops at sub-pixel pair here, and this case pins that.
    const a = mkAnchor(0, 50, "E");
    const b = mkAnchor(100, 50.5, "W");
    expect(routeBetween(a, b)).toEqual([
      [0, 50],
      [100, 50.5],
    ]);
    expect(mustRoute(a, b, [])).toEqual([
      [0, 50],
      [100, 50.5],
    ]);
  });

  it("maps every side to its outward stub", () => {
    const sides = ["N", "E", "S", "W"] as const;
    expect(sides.map((side) => stubOut(mkAnchor(10, 20, side)))).toEqual([
      [10, 2],
      [28, 20],
      [10, 38],
      [-8, 20],
    ]);
  });
});

describe("clearPath — the clearance probe", () => {
  const rect: Rect = { x: 0, y: 0, w: 100, h: 50 };

  it("treats a run exactly along a border as clear (graze is not a crossing)", () => {
    // MUT:border-shrink — without the microscopic shrink the border run counts
    // as entering the rect and this probe reports a crossing.
    expect(clearPath([[0, 0], [100, 0]], [rect])).toBe(true);
    expect(clearPath([[0, 50], [100, 50]], [rect])).toBe(true);
  });

  it("reports a segment that enters the rect", () => {
    expect(clearPath([[0, 25], [100, 25]], [rect])).toBe(false);
  });

  it("inflates the rects by the requested margin", () => {
    expect(clearPath([[0, -5], [100, -5]], [rect], 10)).toBe(false);
    expect(clearPath([[0, -15], [100, -15]], [rect], 10)).toBe(true);
  });

  it("accepts a polyline with nothing to test", () => {
    expect(clearPath([], [rect])).toBe(true);
    expect(clearPath([[10, 10]], [rect])).toBe(true);
    expect(clearPath([[10, 10], [10, 10]], [rect])).toBe(true);
  });
});

describe("railsOf / railOverlap — occupied-rail bookkeeping", () => {
  it("pins the shared escape the terminal windows are measured with", () => {
    expect(SHARED_END).toBe(36);
  });

  it("gives a middle segment no exemption window", () => {
    // MUT:rail-end-window — measuring the end window from the segment start
    // instead of the wire end exempts the whole middle rail and reopens the
    // overlap the joint pass exists to remove.
    const rails = railsOf([[0, 0], [100, 0], [100, 500], [200, 500]]);
    expect(rails).toHaveLength(3);
    expect(windows(rails[0])).toEqual([[0, SHARED_END]]);
    expect(windows(rails[1])).toEqual([]);
    expect(windows(rails[2])).toEqual([[200 - SHARED_END, 200]]);
  });

  it("exempts the geometric end of a reversed terminal segment", () => {
    const rails = railsOf([[0, 0], [100, 0], [100, 500], [0, 500]]);
    expect(windows(rails[2])).toEqual([[0, SHARED_END]]);
  });

  it("keeps two disjoint windows on a single segment, in either direction", () => {
    expect(windows(railsOf([[0, 0], [100, 0]])[0])).toEqual([
      [0, SHARED_END],
      [100 - SHARED_END, 100],
    ]);
    expect(windows(railsOf([[100, 0], [0, 0]])[0])).toEqual([
      [0, SHARED_END],
      [100 - SHARED_END, 100],
    ]);
  });

  it("keeps a short wire fully visible to the router", () => {
    // MUT:short-wire-exemption — exempting terminals on a short wire makes two
    // duplicate short connections invisible to the overlap check.
    const short = railsOf([[0, 0], [40, 0]])[0];
    expect(windows(short)).toEqual([]);
    expect(railOverlap(short, short)).toBe(40);
  });

  it("charges the full overlap on a foreign mid-run", () => {
    const occupied = railsOf([[0, 0], [1000, 0]])[0];
    expect(railOverlap(occupied, { axis: "h", fixed: 0, lo: 400, hi: 600, exempt: [] })).toBe(200);
  });

  it("exempts an overlap only when the other wire shares the terminus", () => {
    const occupied = railsOf([[0, 0], [1000, 0]])[0];
    const junction: Rail = { axis: "h", fixed: 0, lo: 0, hi: 500, from: [0, 0], to: [500, 0], exempt: [] };
    const foreign: Rail = { axis: "h", fixed: 0, lo: 0, hi: 500, from: [0, 5], to: [500, 5], exempt: [] };
    expect(railOverlap(occupied, junction)).toBe(500 - SHARED_END);
    expect(railOverlap(occupied, foreign)).toBe(500);
  });

  it("reports no overlap across axes or fixed lines", () => {
    const occupied = railsOf([[0, 0], [1000, 0]])[0];
    expect(railOverlap(occupied, { axis: "v", fixed: 0, lo: 0, hi: 500, exempt: [] })).toBe(0);
    expect(railOverlap(occupied, { axis: "h", fixed: 1, lo: 0, hi: 500, exempt: [] })).toBe(0);
  });

  it("keeps the whole rail except both terminal windows on a long self-overlap", () => {
    const occupied = railsOf([[0, 0], [1000, 0]])[0];
    expect(railOverlap(occupied, occupied)).toBe(1000 - SHARED_END * 2);
  });

  it("carries both wire endpoints on every rail, so a shared junction can be judged", () => {
    const rails = railsOf([[0, 0], [100, 0], [100, 500], [200, 500]]);
    expect(rails.map((rail) => [rail.from, rail.to])).toEqual([
      [[0, 0], [200, 500]],
      [[0, 0], [200, 500]],
      [[0, 0], [200, 500]],
    ]);
  });

  it("returns no rails for a polyline shorter than one segment", () => {
    expect(railsOf([])).toEqual([]);
    expect(railsOf([[0, 0]])).toEqual([]);
  });
});
