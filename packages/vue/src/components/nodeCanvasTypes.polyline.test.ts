// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.
import { describe, expect, it } from "vitest";

import {
  edgeHitWidth,
  edgePath,
  edgeRoutePolyline,
  ROUTE_CURVE_ERROR,
  ROUTE_CURVE_MAX_STEPS,
  type EdgeGeomInput,
} from "./nodeCanvasTypes";

/** A point list in the same absolute `M`/`L` form the path writers emit. */
function pathOf(points: readonly { x: number; y: number }[]): string {
  return points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
}

/** How far the cubic at `t` sits from the nearest chord of `points`, in the
 *  same units — the deviation `edgeRoutePolyline` is sized against. */
function chordDeviation(
  points: readonly { x: number; y: number }[],
  from: { x: number; y: number },
  cp1: { x: number; y: number },
  cp2: { x: number; y: number },
  to: { x: number; y: number },
  t: number,
): number {
  const u = 1 - t;
  const x = u * u * u * from.x + 3 * u * u * t * cp1.x + 3 * u * t * t * cp2.x + t * t * t * to.x;
  const y = u * u * u * from.y + 3 * u * u * t * cp1.y + 3 * u * t * t * cp2.y + t * t * t * to.y;
  let best = Infinity;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const len2 = abx * abx + aby * aby;
    let s = len2 === 0 ? 0 : ((x - a.x) * abx + (y - a.y) * aby) / len2;
    s = Math.max(0, Math.min(1, s));
    best = Math.min(best, Math.hypot(x - a.x - s * abx, y - a.y - s * aby));
  }
  return best;
}

/**
 * edgeRoutePolyline — the polyline form of a routing, which is what a hit
 * test needs when there is no DOM stroke to enter. Contract under test:
 *
 *  1. `direct` is the two anchors;
 *  2. `orthogonal` is the corner run `edgePath` writes, so the polyline and
 *     the drawn elbow describe one shape;
 *  3. `bezier` starts and ends on the anchors and samples the same cubic;
 *  4. the sample count is a parameter, with the module's own default behind it;
 *  5. the anchor route is what comes back — an edge's authored `subpaths`
 *     stay the caller's geometry.
 */
describe("edgeRoutePolyline", () => {
  it("routes `direct` as the two anchors", () => {
    const edge: EdgeGeomInput = { from: { x: 0, y: 0 }, to: { x: 100, y: 60 } };
    expect(edgeRoutePolyline(edge, "direct")).toEqual([{ x: 0, y: 0 }, { x: 100, y: 60 }]);
  });

  it("routes the unsided `orthogonal` elbow through the horizontal midpoint", () => {
    const edge: EdgeGeomInput = { from: { x: 0, y: 0 }, to: { x: 200, y: 100 } };
    const points = edgeRoutePolyline(edge, "orthogonal");
    expect(points).toEqual([
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
      { x: 200, y: 100 },
    ]);
    // The drawn path is these points joined: one run, two readers.
    expect(edgePath(edge, "orthogonal")).toBe(pathOf(points));
  });

  it("routes a sided `orthogonal` run out of its anchor's normal", () => {
    // MUT:route-polyline-reuses-first-corner — reusing the first corner
    // for the second reds the assertions below: the elbow loses its far
    // column and the run collapses onto one side.
    const edge: EdgeGeomInput = {
      from: { x: 0, y: 0 },
      to: { x: 200, y: 100 },
      fromSide: "S",
      toSide: "N",
    };
    const points = edgeRoutePolyline(edge, "orthogonal");
    expect(points).toEqual([
      { x: 0, y: 0 },
      { x: 0, y: 24 },
      { x: 0, y: 50 },
      { x: 200, y: 50 },
      { x: 200, y: 76 },
      { x: 200, y: 100 },
    ]);
    expect(edgePath(edge, "orthogonal")).toBe(pathOf(points));
  });

  it("samples the `bezier` cubic from one anchor to the other", () => {
    const edge: EdgeGeomInput = { from: { x: 0, y: 0 }, to: { x: 200, y: 200 } };
    const points = edgeRoutePolyline(edge, "bezier");
    expect(points[0]).toEqual({ x: 0, y: 0 });
    expect(points[points.length - 1]).toEqual({ x: 200, y: 200 });
    // Every sample sits ON the cubic: the walk is uniform in t, so sample i is
    // the curve at t = i / (count). Handles are 80 units along each anchor's
    // normal (an unsided run exits east and arrives west), which makes
    // t = 0.25 the point (53.75, 31.25) — 22.5 units off the chord.
    const count = points.length - 1;
    expect(count).toBeGreaterThanOrEqual(16);
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const u = 1 - t;
      const x = u * u * u * 0 + 3 * u * u * t * 80 + 3 * u * t * t * 120 + t * t * t * 200;
      const y = u * u * u * 0 + 3 * u * u * t * 0 + 3 * u * t * t * 200 + t * t * t * 200;
      expect(points[i].x).toBeCloseTo(x);
      expect(points[i].y).toBeCloseTo(y);
    }
  });

  it("sizes the bezier walk from the curve, keeping a floor and a ceiling", () => {
    // MUT:route-polyline-fixed-steps — a fixed chord count reds the sweep in
    // the next case: one number cannot hold the error on both a 200-unit curve
    // and a 10000-unit one.
    const probe = (span: number, steps?: number) => edgeRoutePolyline(
      { from: { x: 0, y: 0 }, to: { x: span, y: span } },
      "bezier",
      steps,
    ).length - 1;
    // The count follows the curve: a longer one asks for more chords, and no
    // two spans of this sweep share a count by accident.
    expect(probe(200)).toBeLessThan(probe(2000));
    expect(probe(2000)).toBeLessThan(probe(10000));
    // A caller's count is a FLOOR: `probe(200, 4)` matches the curve's own
    // count, so asking for fewer chords than the curve needs changes
    // nothing. The ceiling holds the other end — a floor past it is clamped
    // rather than obeyed.
    expect(probe(200, 4)).toBe(probe(200));
    expect(probe(200, 200)).toBe(200);
    expect(probe(200, 400)).toBe(ROUTE_CURVE_MAX_STEPS);
    // A count that is not a chord count at all falls back to the default
    // floor, so the polyline is still a route rather than an empty list.
    for (const bad of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(probe(200, bad)).toBe(probe(200));
    }
    // The ceiling holds even for a curve that would ask for far more.
    expect(probe(1e9)).toBe(ROUTE_CURVE_MAX_STEPS);
    expect(probe(200, 4000)).toBe(ROUTE_CURVE_MAX_STEPS);
  });

  it("holds the flattening error under the radius on every span, zoom and width", () => {
    // MUT:route-polyline-fixed-steps — 16 chords on the 10000-unit curve below
    // are 27.99 units off the drawn cubic, and this sweep is what says so.

    // THE INVARIANT IS THE RADIUS, not the constant: the failure mode this
    // pins is a radius that shrinks with zoom or stroke width, which a test
    // against `ROUTE_CURVE_ERROR` alone would not see. `HkNodeCanvas` sizes the
    // walk against `radius / 4`, so the deviation must stay inside the radius
    // with room to spare, and the margin must hold at every combination below.
    for (const span of [200, 800, 1400, 2000, 3000, 4000, 10000, 21400]) {
      const from = { x: 0, y: 0 };
      const to = { x: span, y: span };
      // The routing's own handles for an unsided run, recomputed here so each
      // deviation is taken against the cubic the SVG actually draws.
      const extent = Math.max(span * 0.4, 40);
      const cp1 = { x: extent, y: 0 };
      const cp2 = { x: span - extent, y: span };
      for (const k of [1, 2, 4]) {
        for (const width of [1.5, 3]) {
          const radius = edgeHitWidth({ width }, k) / 2;
          const points = edgeRoutePolyline({ from, to, toSide: undefined }, "bezier", undefined, radius / 4);
          for (let i = 0; i <= 200; i++) {
            const at = chordDeviation(points, from, cp1, cp2, to, i / 200);
            // The walk is sized against a quarter of the radius, and the bound
            // is an upper bound, so a quarter is the most it may cost.
            expect(at).toBeLessThanOrEqual(radius / 4 + 1e-9);
          }
        }
      }
    }
  });

  it("keeps the default budget under the default stroke's radius", () => {
    // MUT:route-curve-budget-ignored
    // The default-budget path (no deviation passed) is what a caller with no
    // radius in hand gets; it is only safe while the radius is the default
    // stroke's, and this case says where that is true and where it is not.
    const span = 3000;
    const from = { x: 0, y: 0 };
    const to = { x: span, y: span };
    const points = edgeRoutePolyline({ from, to }, "bezier");
    const extent = Math.max(span * 0.4, 40);
    const cp1 = { x: extent, y: 0 };
    const cp2 = { x: span - extent, y: span };
    let worst = 0;
    for (let i = 0; i <= 400; i++) {
      worst = Math.max(worst, chordDeviation(points, from, cp1, cp2, to, i / 400));
    }
    expect(worst).toBeLessThanOrEqual(ROUTE_CURVE_ERROR);
    // …and that default budget is under the radius of the default stroke at any
    // zoom the shipped `maxZoom` allows, which is why it is a usable default.
    expect(worst).toBeLessThanOrEqual(edgeHitWidth({ width: 1.5 }, 4) / 2);
  });

  it("sizes the walk against the budget it is given, not the constant", () => {
    // MUT:route-curve-budget-ignored
    // A thin stroke at deep zoom asks for a budget BELOW `ROUTE_CURVE_ERROR`
    // (0.125 against 0.25): the radius it will be judged by is small, so the
    // walk has to be finer than the world constant would make it.
    const span = 3000;
    const from = { x: 0, y: 0 };
    const to = { x: span, y: span };
    const k = 10;
    const width = 0.2;
    const radius = edgeHitWidth({ width }, k) / 2;
    expect(radius).toBe(0.5);
    const budget = radius / 4;
    expect(budget).toBeLessThan(ROUTE_CURVE_ERROR);
    const points = edgeRoutePolyline({ from, to }, "bezier", undefined, budget);
    const extent = Math.max(span * 0.4, 40);
    const cp1 = { x: extent, y: 0 };
    const cp2 = { x: span - extent, y: span };
    let worst = 0;
    for (let i = 0; i <= 400; i++) {
      worst = Math.max(worst, chordDeviation(points, from, cp1, cp2, to, i / 400));
    }
    // The walk honoured the caller's budget rather than the 0.25 default.
    expect(worst).toBeLessThanOrEqual(budget);
  });

  it("clamps an extreme span to the ceiling and degrades rather than failing", () => {
    // MUT:route-curve-no-ceiling
    // A span past the ceiling: the walk stays at ROUTE_CURVE_MAX_STEPS, the
    // documented 0.25 bound no longer holds, and the deviation is still inside
    // the smallest hit radius maxZoom 4 can produce — so a pointer on the
    // drawn curve resolves, just against a coarser walk.
    const span = 100000;
    const from = { x: 0, y: 0 };
    const to = { x: span, y: span };
    const points = edgeRoutePolyline({ from, to }, "bezier");
    expect(points.length - 1).toBe(ROUTE_CURVE_MAX_STEPS);
    const extent = Math.max(span * 0.4, 40);
    const cp1 = { x: extent, y: 0 };
    const cp2 = { x: span - extent, y: span };
    const at = (t: number) => {
      const u = 1 - t;
      return {
        x: u * u * u * from.x + 3 * u * u * t * cp1.x + 3 * u * t * t * cp2.x + t * t * t * to.x,
        y: u * u * u * from.y + 3 * u * u * t * cp1.y + 3 * u * t * t * cp2.y + t * t * t * to.y,
      };
    };
    let worst = 0;
    for (let i = 0; i <= 200; i++) {
      const p = at(i / 200);
      let best = Infinity;
      for (let j = 1; j < points.length; j++) {
        const a = points[j - 1];
        const b = points[j];
        const abx = b.x - a.x;
        const aby = b.y - a.y;
        const len2 = abx * abx + aby * aby;
        let s = len2 === 0 ? 0 : ((p.x - a.x) * abx + (p.y - a.y) * aby) / len2;
        s = Math.max(0, Math.min(1, s));
        best = Math.min(best, Math.hypot(p.x - a.x - s * abx, p.y - a.y - s * aby));
      }
      worst = Math.max(worst, best);
    }
    // The bound no longer holds at this span …
    expect(worst).toBeGreaterThan(ROUTE_CURVE_ERROR);
    // … and the degraded walk is still inside the smallest radius the shipped
    // zoom range can produce, so the pointer still lands on the edge.
    const smallestRadius = edgeHitWidth({ width: 0.5 }, 4) / 2;
    expect(worst).toBeLessThanOrEqual(smallestRadius);
  });

  it("answers the anchor route for an edge with authored subpaths", () => {
    const bus: EdgeGeomInput = {
      from: { x: 0, y: 0 },
      to: { x: 200, y: 0 },
      subpaths: [{ d: "M 0 20 L 200 20", width: 5 }],
    };
    // The written path is the authored run …
    expect(edgePath(bus, "direct")).toBe("M 0 20 L 200 20");
    // … while the polyline is the anchor route.
    expect(edgeRoutePolyline(bus, "direct")).toEqual([{ x: 0, y: 0 }, { x: 200, y: 0 }]);
  });
});
