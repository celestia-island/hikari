// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.
/**
 * The public barrel guard for the graph layer's port/anchor algebra.
 *
 * `portAnchors.test.ts` reaches the module through "./portAnchors", so a
 * dropped line in `index.ts` is invisible to it and to every host of this
 * repo — it would only surface as a deep import in the first consumer, whose
 * renderer lives in another repository entirely (that `../../lib/…` import is
 * exactly the fork this layer exists to prevent). The five types ride the same
 * file: each is imported from the BARREL and used below, so a dropped
 * `export type` turns vue-tsc red here.
 */
import { describe, expect, it } from "vitest";

import * as barrel from "../index";
import type { AnchorRequest, PortAnchor, PortDeclaration, PortSide, SeparationResult } from "../index";
import * as direct from "./portAnchors";

const rect = { x: 0, y: 0, w: 100, h: 60 };
const sides: PortSide[] = ["top", "bottom", "left", "right"];
const declarations: PortDeclaration[] = [{ name: "drain", side: "bottom" }];
const requests: AnchorRequest[] = [{ key: "drain", nodeId: "a", port: "drain" }];
const anchor: PortAnchor = direct.borderSlot(rect, "bottom", 0, 1);
const swept: SeparationResult = direct.separateRects(new Map([["a", rect]]));

describe("the public barrel", () => {
  it("exports the anchor algebra from the package root", () => {
    // MUT:barrel-port-anchors-alias — a consumer must never deep-import the
    // graph layer; the barrel is the one entry it is allowed to use, so each
    // name there has to BE the module's own function.
    expect(barrel.mkAnchor).toBe(direct.mkAnchor);
    expect(barrel.borderSlot).toBe(direct.borderSlot);
    expect(barrel.facingSide).toBe(direct.facingSide);
    expect(barrel.planAnchors).toBe(direct.planAnchors);
    expect(barrel.separateRects).toBe(direct.separateRects);
    expect(barrel.unionRect).toBe(direct.unionRect);
  });

  it("pins the legibility floor a host budgets its own gutters against", () => {
    // A host sizing its own grid against this number needs the literal value
    // as well as the module binding: a silent drift changes which authored
    // scenes read as one blob after an upgrade.
    // MUT:min-gap-drift
    expect(barrel.MIN_NODE_GAP).toBe(24);
    expect(barrel.MIN_NODE_GAP).toBe(direct.MIN_NODE_GAP);
  });

  it("answers through the barrel exactly as through the module", () => {
    const plan = barrel.planAnchors(new Map([["a", rect]]), new Map([["a", declarations]]), requests);
    expect(plan.get("drain")).toEqual(anchor);
    expect(barrel.separateRects(new Map([["a", rect]])).settled).toBe(swept.settled);
    for (const side of sides) {
      expect(barrel.borderSlot(rect, side, 0, 1)).toEqual(direct.borderSlot(rect, side, 0, 1));
    }
  });
});
