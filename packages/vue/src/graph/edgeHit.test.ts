// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.
import { describe, expect, it } from "vitest";

import {
  edgeById,
  edgeDistance,
  nearestEdge,
  nearestTerminus,
  type EdgePolyline,
} from "./edgeHit";

/**
 * edgeHit — the pointer geometry behind wire hover / context menus /
 * re-wire step 1, carried over from the upstream test that judges it (its
 * fixture-driven cases become explicit polylines here, because this module's
 * edge is an id plus points rather than a routed scene record).
 * Contract under test:
 *
 *  1. a point ON the polyline sits at distance ~0 from it;
 *  2. the nearest polyline within the inclusive tolerance wins;
 *  3. a point past an end is that end's distance away, not an infinite line's;
 *  4. hidden kinds are skipped, and an edge naming no kind is in no hidden set;
 *  5. a terminus answers with its end index, optionally within one edge;
 *  6. ids resolve back to the record they name, and a degenerate polyline is
 *     out of reach of every hit.
 */
describe("edgeHit", () => {
  it("sits at distance ~0 from a polyline the point is on", () => {
    const turn: EdgePolyline = { id: "turn", points: [[0, 0], [100, 0], [100, 60]] };
    // On the SECOND segment: the loop reads every segment, not just the first.
    expect(edgeDistance(turn, [100, 30])).toBeCloseTo(0);
    expect(edgeDistance(turn, [40, 0])).toBeCloseTo(0);
    // Off the wire, the answer is the perpendicular distance.
    expect(edgeDistance(turn, [40, 12])).toBeCloseTo(12);
  });

  it("finds the edge a pointer sits on, within tolerance", () => {
    const wire: EdgePolyline = { id: "wire", points: [[0, 0], [100, 0]] };
    expect(nearestEdge([wire], [50, 2], 2)?.id).toBe("wire");
    // A point far from every wire misses.
    expect(nearestEdge([wire], [50, 4000], 2)).toBeNull();
  });

  it("puts a pointer past an end at that end's distance", () => {
    // MUT:edge-distance-off-polyline — reading a projection parameter
    // outside [0, 1] as a point on the segment's own line reds both lines
    // below: a pointer past the end lands on the wire it is nowhere near.
    const stub: EdgePolyline = { id: "stub", points: [[0, 0], [10, 0]] };
    // A projection parameter outside [0, 1] belongs to the end, on both
    // sides: (20, 0) is 10 past the far end and (-20, 0) is 20 before the
    // near one. Reading either one as a point on the segment's own line turns
    // a pointer nowhere near the wire into a hit.
    expect(edgeDistance(stub, [20, 0])).toBeCloseTo(10);
    expect(edgeDistance(stub, [-20, 0])).toBeCloseTo(20);
    expect(nearestEdge([stub], [20, 0], 1)).toBeNull();
    expect(nearestEdge([stub], [-20, 0], 1)).toBeNull();
  });

  it("keeps the tolerance inclusive at its boundary", () => {
    // MUT:edge-hit-tolerance-inclusive — a strict `<` reds the first
    // assertion below: a pointer exactly on the tolerance boundary stops
    // resolving to the wire under it.
    const wire: EdgePolyline = { id: "wire", points: [[0, 0], [100, 0]] };
    expect(nearestEdge([wire], [50, 5], 5)?.id).toBe("wire");
    expect(nearestEdge([wire], [50, 5], 4.99)).toBeNull();
  });

  it("picks the nearer of two candidates", () => {
    // MUT:nearest-keeps-farthest — keeping the farther candidate reds
    // the two assertions below: a pointer between two wires resolves to
    // the one it is farther from.
    const above: EdgePolyline = { id: "above", points: [[0, 10], [100, 10]] };
    const below: EdgePolyline = { id: "below", points: [[0, 20], [100, 20]] };
    // (50, 18) is 2 from `below` and 8 from `above`; both are inside the
    // tolerance, so the answer is the closer one rather than the first or the
    // last in the roster.
    expect(nearestEdge([above, below], [50, 18], 15)?.id).toBe("below");
    expect(nearestEdge([above, below], [50, 18], 15)?.dist).toBeCloseTo(2);
  });

  it("skips hidden kinds and keeps an edge that names none", () => {
    // MUT:hidden-kind-not-skipped — inverting the kind test reds the first
    // assertion below: a wire whose kind the caller hid still wins the hit.
    const pipe: EdgePolyline = { id: "pipe", points: [[0, 0], [100, 0]], kind: "pipe" };
    const plain: EdgePolyline = { id: "plain", points: [[0, 40], [100, 40]] };
    const hidden = new Set(["pipe"]);
    expect(nearestEdge([pipe], [50, 0], 4, hidden)).toBeNull();
    expect(nearestEdge([pipe], [50, 0], 4)?.id).toBe("pipe");
    // An edge that names no kind belongs to no hidden set.
    expect(nearestEdge([plain], [50, 40], 4, hidden)?.id).toBe("plain");
  });

  it("answers the terminus near a pointer with its end index", () => {
    // MUT:terminus-end-order — reporting both ends as the from-end reds
    // the far-end assertion below: a reconnect grab at the to-end gets 0.
    const turn: EdgePolyline = { id: "turn", points: [[0, 0], [100, 0], [100, 60]] };
    const start = nearestTerminus([turn], [0, 0], 3, "turn");
    expect(start?.id).toBe("turn");
    expect(start?.end).toBe(0);
    expect(start?.at).toEqual([0, 0]);
    const end = nearestTerminus([turn], [100, 60], 3, "turn");
    expect(end?.end).toBe(1);
    expect(end?.at).toEqual([100, 60]);
    // Away from both ends there is nothing to reconnect.
    expect(nearestTerminus([turn], [45, 45], 3, "turn")).toBeNull();
  });

  it("restricts a terminus search to one edge when asked", () => {
    const a: EdgePolyline = { id: "a", points: [[0, 0], [10, 0]] };
    const b: EdgePolyline = { id: "b", points: [[0, 2], [10, 2]] };
    // (0, 1.8) is 0.2 from b's start and 1.8 from a's start.
    expect(nearestTerminus([a, b], [0, 1.8], 5)?.id).toBe("b");
    expect(nearestTerminus([a, b], [0, 1.8], 5, "a")?.id).toBe("a");
    expect(nearestTerminus([a, b], [0, 1.8], 5, "a")?.end).toBe(0);
  });

  it("resolves ids back to the record, and an unknown id to null", () => {
    // MUT:edge-lookup-ignores-id — resolving on anything but the id reds
    // both assertions below: an unknown id answers a record, and the
    // record's own id answers null.
    const wire: EdgePolyline = { id: "wire", points: [[0, 0], [100, 0]] };
    expect(edgeById([wire], "wire")).toBe(wire);
    expect(edgeById([wire], "no-such-wire")).toBeNull();
  });

  it("places a polyline without two ends out of reach", () => {
    const dot: EdgePolyline = { id: "dot", points: [[10, 10]] };
    const empty: EdgePolyline = { id: "empty", points: [] };
    expect(edgeDistance(dot, [10, 10])).toBe(Infinity);
    expect(edgeDistance(empty, [10, 10])).toBe(Infinity);
    // Even a tolerance wider than any real surface stays short of them.
    expect(nearestEdge([dot, empty], [10, 10], 1e9)).toBeNull();
    expect(nearestTerminus([dot], [10, 10], 1e9)).toBeNull();
  });
});
