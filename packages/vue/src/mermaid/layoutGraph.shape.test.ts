// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.
/**
 * layoutGraph.shape.test.ts — the DEFAULT path's shape, pinned coordinate by
 * coordinate.
 *
 * `__golden.test.ts` pins the wasm PARSER's JSON, not the layout, so it cannot
 * see a geometry change at all; `hkMermaidLayout.test.ts` asserts structural
 * invariants (no overlap inside a rank, rank monotonicity along edges) that a
 * drift can satisfy while every pixel moves. This file pins the default path's
 * NUMBERS — the 28px margin, the 56px rank gap, the cross-axis centring, a
 * skipped-rank lane's points and the back-edge index — so a FUTURE drift lands as
 * a diff instead of as a quietly different board.
 *
 * Scope note: it guards geometry that PREDATES this slice (the same two cases are
 * green against master's `layout.ts`), so it is not evidence that the port work
 * left the default path alone — that is `layoutPorts.test.ts`'s job (ONE case
 * compares a plan-carrying run against the portless one field by field; the
 * other nine pin the anchors that plan returns — seven — and its key set — two).
 */
import { describe, expect, it } from "vitest";

import { layoutGraph, type GraphLayoutOutput } from "./layout";

const items = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ id: String.fromCharCode(97 + index), w: 96, h: 64, order: index }));

/** The output as plain data. Map iteration order is insertion order and the
 *  layout fixes both, so this comparison is exact rather than set-like. */
const shape = (out: GraphLayoutOutput) => ({
  positions: [...out.positions.entries()],
  ranks: [...out.ranks.entries()],
  lanes: out.lanes,
  backEdges: out.backEdges,
  width: out.width,
  height: out.height,
});

describe("layoutGraph's default shape", () => {
  it("pins a top-down graph with a lane, a back edge and an isolated node", () => {
    // MUT:default-shape — any change to the margin, the rank gap, the cross
    // footprint of a lane cell or the cycle breaker shows up here.
    const out = layoutGraph({
      items: items(4),
      edges: [
        { from: "a", to: "b" },
        { from: "b", to: "c" },
        { from: "a", to: "c" },
        { from: "c", to: "b" },
      ],
      direction: "TD",
    });
    expect(shape(out)).toEqual({
      // Rank 0 holds a and d side by side: 28 margin, 96 + 28 gap, 96 wide.
      positions: [
        ["a", { x: 28, y: 28 }],
        ["d", { x: 152, y: 28 }],
        // Rank 1 holds b AND the a -> c lane cell (12 wide, 16 clearance),
        // which is why b sits at 76 and not at the rank's centred 90.
        ["b", { x: 76, y: 148 }],
        ["c", { x: 90, y: 268 }],
      ],
      ranks: [
        ["a", 0],
        ["b", 1],
        ["c", 2],
        ["d", 0],
      ],
      // The lane's cell centre: main axis at the middle of its own band
      // (148 + 64 / 2), cross axis at the slot's centre.
      lanes: [{ edge: 2, points: [{ x: 194, y: 180 }] }],
      // c -> b closes the cycle, so the ranker reads it backwards instead.
      backEdges: [3],
      // 152 + 96 + 28 margin, and 268 + 64 + 28 margin.
      width: 276,
      height: 360,
    });
  });

  it("pins the left-to-right axis swap", () => {
    const out = layoutGraph({ items: items(2), edges: [{ from: "a", to: "b" }], direction: "LR" });
    expect(shape(out)).toEqual({
      positions: [
        ["a", { x: 28, y: 28 }],
        ["b", { x: 180, y: 28 }],
      ],
      ranks: [
        ["a", 0],
        ["b", 1],
      ],
      lanes: [],
      backEdges: [],
      width: 304,
      height: 120,
    });
  });
});
