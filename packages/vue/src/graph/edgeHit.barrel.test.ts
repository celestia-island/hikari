// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.
/**
 * The public barrel guard for the graph layer's edge hit-testing.
 *
 * `edgeHit.test.ts` reaches the module through "./edgeHit"; a re-export
 * wired to the wrong function, or a type left out of the block, is invisible
 * to it and to every host of this repo — the failure would first surface in
 * the consumer, whose surface lives in another repository entirely (a
 * `../../lib/…` style import there is exactly the fork this layer exists to
 * prevent). The four types ride the same file: each is imported from the
 * BARREL and used below, so a dropped `export type` turns vue-tsc red here.
 */
import { describe, expect, it } from "vitest";

import * as barrel from "../index";
import type { EdgeHit, EdgePolyline, Point2, TerminusHit } from "../index";
import * as direct from "./edgeHit";

const edges: EdgePolyline[] = [{ id: "wire", points: [[0, 0], [100, 0]] }];

describe("the public barrel", () => {
  it("exports the edge hit-testing from the package root", () => {
    // MUT:barrel-edge-hit-alias-drift — a look-alike wrapper in place of
    // the module's own function reds both cases below: the identity check
    // and the pass-through stop naming one implementation.
    // A consumer reaches the graph layer through the barrel rather than by
    // deep-importing it, so the four entries below are the whole contract.
    expect(barrel.edgeDistance).toBe(direct.edgeDistance);
    expect(barrel.nearestEdge).toBe(direct.nearestEdge);
    expect(barrel.nearestTerminus).toBe(direct.nearestTerminus);
    expect(barrel.edgeById).toBe(direct.edgeById);
  });

  it("answers through the barrel exactly as through the module", () => {
    const p: Point2 = [50, 2];
    const hit: EdgeHit | null = barrel.nearestEdge(edges, p, 4);
    expect(hit?.id).toBe("wire");
    const end: TerminusHit | null = barrel.nearestTerminus(edges, [0, 0], 3, "wire");
    expect(end?.end).toBe(0);
    expect(end?.at).toEqual([0, 0]);
    expect(barrel.edgeById(edges, "wire")).toBe(edges[0]);
    expect(barrel.edgeDistance(edges[0], p)).toBeCloseTo(2);
  });
});
