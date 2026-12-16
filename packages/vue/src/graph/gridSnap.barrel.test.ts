// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.
/**
 * The public barrel guard for the graph layer's grid landing rule.
 *
 * `gridSnap.test.ts` reaches the module through "./gridSnap"; a dropped line
 * in `index.ts` is invisible to it and to every host of this repo, and would
 * only surface as a deep import in the first consumer (whose drag lives in
 * another repository entirely — a `../../lib/…` style import there is exactly
 * the fork this layer exists to prevent). The point type rides the same file:
 * it is imported from the BARREL and used below, so a dropped `export type`
 * turns vue-tsc red here.
 */
import { describe, expect, it } from "vitest";

import * as barrel from "../index";
import type { GridPoint } from "../index";
import * as direct from "./gridSnap";

const point: GridPoint = { x: 13, y: -13 };

describe("the public barrel", () => {
  it("exports the grid landing rule from the package root", () => {
    // MUT:barrel-grid-snap-dropped — deleting the export block leaves the
    // module green through its own path and only a consumer of the package
    // root would notice.
    expect(barrel.snapGridAxis).toBe(direct.snapGridAxis);
    expect(barrel.snapGridPoint).toBe(direct.snapGridPoint);
  });

  it("lands a point through the barrel exactly as through the module", () => {
    expect(barrel.snapGridPoint(point, 24)).toEqual(direct.snapGridPoint(point, 24));
    expect(barrel.snapGridAxis(point.y, 24)).toBe(-24);
  });
});
