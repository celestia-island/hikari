// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.
/**
 * orthogonalRoute.barrel.test.ts — the public barrel guard for the router.
 *
 * Every other test in this slice reaches the module through its own path, so
 * deleting the export lines from `src/index.ts` leaves them passing while an
 * external consumer finds nothing. This file is the one that notices. Same
 * shape as `graph/graphDocument.barrel.test.ts`.
 */
import { describe, expect, it } from "vitest";

import * as barrel from "../index";

describe("the public barrel", () => {
  it("exports the router, the rail bookkeeping and the clearance probe", () => {
    expect(typeof barrel.routeOrthogonal).toBe("function");
    expect(typeof barrel.routeBetween).toBe("function");
    expect(typeof barrel.stubOut).toBe("function");
    expect(typeof barrel.clearPath).toBe("function");
    expect(typeof barrel.railsOf).toBe("function");
    expect(typeof barrel.railOverlap).toBe("function");
    expect(barrel.SHARED_END).toBe(36);
  });

  it("routes through the same entry point a host calls", () => {
    const pts = barrel.routeOrthogonal(
      { 0: 0, 1: 50, side: "E" },
      { 0: 200, 1: 50, side: "W" },
      [{ x: 70, y: 30, w: 40, h: 40 }],
      { x: -600, y: -600, w: 1600, h: 1600 },
    );
    expect(pts).toEqual([
      [0, 50],
      [0, 80],
      [200, 80],
      [200, 50],
    ]);
  });
});
