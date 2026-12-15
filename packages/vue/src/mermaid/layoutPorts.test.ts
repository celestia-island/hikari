// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.
/**
 * layoutPorts.test.ts — the OPT-IN port wiring on the layered layout.
 *
 * The invariant this file exists for: asking for a plan must not disturb the
 * geometry. ONE case compares the plan-carrying run against the portless one
 * field by field; the rest pin the anchors that plan returns (seven cases) or
 * the plan's key set (two). The accepted shapes are the module's own ones
 * (`portAnchors.test.ts` pins the slot algebra).
 */

import { describe, expect, it } from "vitest";

import type { GraphLayoutOutput } from "./layout";
import { layoutGraph } from "./layout";

const items = [
  { id: "a", w: 96, h: 96, order: 0 },
  { id: "b", w: 96, h: 96, order: 1 },
];
const edges = [{ from: "a", to: "b" }];

/** The geometry fields a plan-carrying run is compared on. */
const geometry = (out: GraphLayoutOutput) => ({
  positions: [...out.positions.entries()],
  ranks: [...out.ranks.entries()],
  lanes: out.lanes,
  backEdges: out.backEdges,
  width: out.width,
  height: out.height,
});

describe("layoutGraph without ports", () => {
  it("answers exactly the fields the portless layout always had", () => {
    // MUT:optin-shape — opting out by omission must not even ADD a key.
    const out = layoutGraph({ items, edges, direction: "TD" });
    expect(Object.keys(out).sort()).toEqual(["backEdges", "height", "lanes", "positions", "ranks", "width"]);
  });
});

describe("layoutGraph with ports", () => {
  it("leaves positions, ranks and the world box untouched", () => {
    // MUT:optin-geometry-drift — the opt-in path may add a plan, never a number.
    const portless = layoutGraph({ items, edges, direction: "TD" });
    const wired = layoutGraph({ items, edges, direction: "TD", ports: new Map() });
    expect(geometry(wired)).toEqual(geometry(portless));
  });

  it("docks a bare end on the side facing the other end", () => {
    const out = layoutGraph({ items, edges, direction: "TD", ports: new Map() });
    const plan = out.anchors;
    if (!plan) throw new Error("expected a plan");
    const ends = plan.get(0);
    if (!ends) throw new Error("expected an entry for the routed edge");
    // a sits above b in a TD stack: the wire leaves a's FOOT and lands on b's
    // HEAD, both at the border midpoint.
    expect(ends.from).toEqual({ x: 76, y: 124, side: "bottom" });
    expect(ends.to).toEqual({ x: 76, y: 180, side: "top" });
  });

  it("puts a named port on the side its declaration gives it", () => {
    const out = layoutGraph({
      items,
      edges: [{ from: "a", to: "b", fromPort: "out", toPort: "in" }],
      direction: "TD",
      ports: new Map([
        ["a", [{ name: "out", side: "right" }]],
        ["b", [{ name: "in", side: "left" }]],
      ]),
    });
    const plan = out.anchors;
    if (!plan) throw new Error("expected a plan");
    const ends = plan.get(0);
    if (!ends) throw new Error("expected an entry for the routed edge");
    expect(ends.from).toEqual({ x: 124, y: 76, side: "right" });
    expect(ends.to).toEqual({ x: 28, y: 228, side: "left" });
  });

  it("lands two wires naming one port on one point", () => {
    const out = layoutGraph({
      items,
      edges: [
        { from: "a", to: "b", fromPort: "out" },
        { from: "a", to: "b", fromPort: "out" },
      ],
      direction: "TD",
      ports: new Map([["a", [{ name: "out", side: "right" }]]]),
    });
    const plan = out.anchors;
    if (!plan) throw new Error("expected a plan");
    const first = plan.get(0);
    const second = plan.get(1);
    if (!first || !second) throw new Error("expected both entries");
    expect(first.from).toEqual(second.from);
  });

  it("answers a back edge with its geometric sides, not the board's loop side", () => {
    // The plan is pure geometry: it knows ports and the facing heuristic, not the
    // board's loop rule. So a back edge gets the two sides FACING its other end
    // (b's head toward a and a's foot toward b — collinear here because each rank
    // holds a single, centred member). The layout layer loops that same edge
    // around `layoutGraphDoc`'s
    // `backEdgeSide` (TD → "left") instead, reading same-rank siblings this plan
    // has no view of; the board layer replaces these two anchors the same way
    // today.
    const out = layoutGraph({
      items,
      edges: [{ from: "a", to: "b" }, { from: "b", to: "a" }],
      direction: "TD",
      ports: new Map(),
    });
    expect(out.backEdges).toEqual([1]);
    const plan = out.anchors;
    if (!plan) throw new Error("expected a plan");
    const back = plan.get(1);
    if (!back) throw new Error("expected an entry for the back edge");
    expect(back.from).toEqual({ x: 92, y: 180, side: "top" });
    expect(back.to).toEqual({ x: 92, y: 124, side: "bottom" });
  });

  it("puts both ends on the SAME face when both ends declare that face", () => {
    // The plan obeys declarations, so it has no "opposite faces" rule to keep: the
    // b -> a back edge below leaves b's bottom and arrives on a's bottom, because
    // that is what the two ports say. A consumer that assumes the two anchors are
    // on facing sides would draw this edge through both cards.
    const out = layoutGraph({
      items,
      edges: [{ from: "a", to: "b" }, { from: "b", to: "a", fromPort: "y", toPort: "x" }],
      direction: "TD",
      ports: new Map([
        ["a", [{ name: "x", side: "bottom" as const }]],
        ["b", [{ name: "y", side: "bottom" as const }]],
      ]),
    });
    const plan = out.anchors;
    if (!plan) throw new Error("expected a plan");
    const back = plan.get(1);
    if (!back) throw new Error("expected an entry for the routed edge");
    expect(back.from.side).toBe("bottom");
    expect(back.to.side).toBe("bottom");
    expect(back).toEqual({ from: { x: 76, y: 276, side: "bottom" }, to: { x: 76, y: 124, side: "bottom" } });
  });

  it("reads the other end's CENTRE, not a corner", () => {
    // The facing heuristic compares against the other carrier's CENTRE. A tall,
    // narrow a under a wide, short b: a's centre column is 55.5 while b's LEFT
    // edge is 28, so an edge measured corner-to-centre (or centre-to-corner)
    // answers a different side pair than the one asserted here.
    // MUT:centre-reference — passing a rect CORNER as `towards` flips these two
    // sides (bottom/top → left/top). Swapping BOTH ends to corners reds only this
    // case; swapping the target end alone also reds the back-edge case above
    // (that fixture is square, so its centre IS its corner column).
    const tall = [{ id: "a", w: 111, h: 257, order: 0 }, { id: "b", w: 170, h: 119, order: 1 }];
    const out = layoutGraph({ items: tall, edges: [{ from: "a", to: "b" }], direction: "TD", ports: new Map() });
    const plan = out.anchors;
    if (!plan) throw new Error("expected a plan");
    const ends = plan.get(0);
    if (!ends) throw new Error("expected an entry for the routed edge");
    expect(ends.from.side).toBe("bottom");
    expect(ends.to.side).toBe("top");
  });

  it("gives a lane edge an anchor entry that is NOT its route", () => {
    // A skipped-rank edge is drawn down `lanes[].points`; its `anchors` entry is
    // still produced (it is one entry per routed edge), and the two must not be
    // confused: the lane turns through a cell in the rank between, the anchor
    // pair is a straight geometric segment across it.
    // MUT:lane-anchors — dropping the lane edges from the plan reds exactly this
    // case, which is what keeps the documented "read `lanes` first" rule honest.
    const three = [
      { id: "a", w: 96, h: 64, order: 0 },
      { id: "b", w: 96, h: 64, order: 1 },
      { id: "c", w: 96, h: 64, order: 2 },
    ];
    const out = layoutGraph({
      items: three,
      edges: [{ from: "a", to: "b" }, { from: "b", to: "c" }, { from: "a", to: "c" }],
      direction: "TD",
      ports: new Map(),
    });
    const lane = out.lanes.find((l) => l.edge === 2);
    if (!lane) throw new Error("expected a lane for the skipped-rank edge");
    expect(lane.points.length).toBeGreaterThan(0);
    const plan = out.anchors;
    if (!plan) throw new Error("expected a plan");
    const ends = plan.get(2);
    if (!ends) throw new Error("expected an anchor entry for the lane edge");
    for (const point of lane.points) {
      expect(ends.from).not.toEqual(point);
      expect(ends.to).not.toEqual(point);
    }
  });

  it("plans only the edges the ranker actually routed", () => {
    const out = layoutGraph({
      items,
      edges: [
        { from: "a", to: "b" },
        { from: "a", to: "a" },
        { from: "a", to: "ghost" },
      ],
      direction: "TD",
      ports: new Map(),
    });
    const plan = out.anchors;
    if (!plan) throw new Error("expected a plan");
    // A self-loop and an edge to an unknown id are not routed, so they get no
    // anchors; the indexes stay the caller's own.
    expect([...plan.keys()]).toEqual([0]);
  });
});
