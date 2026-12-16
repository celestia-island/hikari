// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.
/**
 * portAnchors.test.ts — the port/anchor algebra and the spacing rules.
 *
 * The module is pure geometry, so the tests pin the RULES (slot arithmetic, the
 * facing heuristic, tee identity, reading order, the legibility floor) rather
 * than a tableau of coordinates.
 */

import { describe, expect, it } from "vitest";

import {
  borderSlot,
  facingSide,
  MIN_NODE_GAP,
  mkAnchor,
  planAnchors,
  separateRects,
  unionRect,
  type PortDeclaration,
} from "./portAnchors";

const box = (x: number, y: number, w: number, h: number) => ({ x, y, w, h });

/** Declarations keyed by node id — the shape a layout passes in. */
const declarations = (entries: Record<string, PortDeclaration[]>) => new Map(Object.entries(entries));

/** The LARGER of a pair's two axis gaps: the legibility floor is stated per
 *  axis, so a pair is legible once either gap clears it. */
const maxAxisGap = (
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
): number =>
  Math.max(
    Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w),
    Math.max(a.y, b.y) - Math.min(a.y + a.h, b.y + b.h),
  );

describe("mkAnchor", () => {
  it("keeps the side as a named property beside the point", () => {
    expect(mkAnchor(10, 20, "top")).toEqual({ x: 10, y: 20, side: "top" });
  });
});

describe("borderSlot", () => {
  const rect = box(0, 0, 100, 60);

  it("puts a lone occupant on the border midpoint of every side", () => {
    // MUT:slot-midpoint — the divisor is `n + 1`, not the side's endpoints.
    expect(borderSlot(rect, "top", 0, 1)).toEqual({ x: 50, y: 0, side: "top" });
    expect(borderSlot(rect, "bottom", 0, 1)).toEqual({ x: 50, y: 60, side: "bottom" });
    expect(borderSlot(rect, "left", 0, 1)).toEqual({ x: 0, y: 30, side: "left" });
    expect(borderSlot(rect, "right", 0, 1)).toEqual({ x: 100, y: 30, side: "right" });
  });

  it("spreads occupants at (i + 1) / (n + 1) of the side", () => {
    // Two on the left border of a 60-tall card land at 20 and 40.
    expect(borderSlot(rect, "left", 0, 2).y).toBe(20);
    expect(borderSlot(rect, "left", 1, 2).y).toBe(40);
    // Three on the top border of a 100-wide card: 25 / 50 / 75.
    expect(borderSlot(rect, "top", 0, 3).x).toBe(25);
    expect(borderSlot(rect, "top", 1, 3).x).toBe(50);
    expect(borderSlot(rect, "top", 2, 3).x).toBe(75);
  });

  it("never puts a slot on a corner, however many occupants there are", () => {
    for (let count = 1; count <= 8; count += 1) {
      for (let index = 0; index < count; index += 1) {
        const horizontal = borderSlot(rect, "top", index, count);
        expect(horizontal.x).toBeGreaterThan(0);
        expect(horizontal.x).toBeLessThan(100);
        const vertical = borderSlot(rect, "left", index, count);
        expect(vertical.y).toBeGreaterThan(0);
        expect(vertical.y).toBeLessThan(60);
      }
    }
  });

  it("refuses an occupant index outside the count it is given", () => {
    // MUT:slot-domain — without the check an out-of-range INTEGER index lands
    // on a CORNER (t = 0 or t = 1), the one point this module promises never to
    // return, and a corner still looks like a plausible anchor on screen.
    expect(() => borderSlot(rect, "top", 0, 0)).toThrow(RangeError);
    expect(() => borderSlot(rect, "top", 1, 0)).toThrow(RangeError);
    expect(() => borderSlot(rect, "top", 2, 2)).toThrow(RangeError);
    expect(() => borderSlot(rect, "top", -1, 2)).toThrow(RangeError);
    expect(() => borderSlot(rect, "top", 0.5, 2)).toThrow(RangeError);
  });
});

describe("facingSide", () => {
  const square = box(0, 0, 100, 100);

  it("picks the side the other end lies beyond", () => {
    expect(facingSide(square, { x: 90, y: 50 })).toBe("right");
    expect(facingSide(square, { x: 10, y: 50 })).toBe("left");
    expect(facingSide(square, { x: 50, y: 90 })).toBe("bottom");
    expect(facingSide(square, { x: 50, y: 10 })).toBe("top");
  });

  it("normalises the offset by the carrier's half-extents", () => {
    // A 200x20 card, other end 20px right of its centre and 6px below. A raw
    // `|dx| >= |dy|` test answers "right"; normalised by the half-extents
    // (20 * 20 = 400 against 6 * 200 = 1200) the offset is mostly BELOW a
    // centre whose long border runs horizontally.
    expect(facingSide(box(0, 0, 200, 20), { x: 120, y: 16 })).toBe("bottom");
  });

  it("answers right when the other end is the carrier's own centre", () => {
    expect(facingSide(square, { x: 50, y: 50 })).toBe("right");
  });
});

describe("planAnchors", () => {
  const A = box(0, 0, 96, 96);
  const B = box(400, 0, 96, 96);
  const rects = new Map([
    ["a", A],
    ["b", B],
  ]);

  it("keeps a declared port on its own side whatever the other end does", () => {
    const ports = declarations({ a: [{ name: "feed", side: "left" }] });
    // The other end sits to the RIGHT, so the facing heuristic answers
    // "right"; the declared port says "left" and the declaration wins.
    // MUT:declared-side
    const plan = planAnchors(rects, ports, [
      { key: "a.feed", nodeId: "a", port: "feed", towards: { x: 450, y: 48 } },
    ]);
    expect(plan.get("a.feed")).toEqual({ x: 0, y: 48, side: "left" });
  });

  it("slots a port among the ports of ITS OWN side, ignoring other sides", () => {
    // a declares `vent` on top FIRST, then two bottom ports. `drain` is the first
    // BOTTOM port, so its slot is index 0 of the TWO bottom ports (1/3 of the
    // side, x = 32) — not index 1 of the three declared ports (x = 48). Filtering
    // the side before taking the index is what keeps a port on another side from
    // shifting this one.
    // MUT:same-side-pool
    const ports = declarations({
      a: [
        { name: "vent", side: "top" },
        { name: "drain", side: "bottom" },
        { name: "fill", side: "bottom" },
      ],
    });
    const plan = planAnchors(rects, ports, [
      { key: "drain-end", nodeId: "a", port: "drain" },
      { key: "fill-end", nodeId: "a", port: "fill" },
      { key: "vent-end", nodeId: "a", port: "vent" },
    ]);
    expect(plan.get("drain-end")).toEqual({ x: 32, y: 96, side: "bottom" });
    expect(plan.get("fill-end")).toEqual({ x: 64, y: 96, side: "bottom" });
    expect(plan.get("vent-end")).toEqual({ x: 48, y: 0, side: "top" });
  });

  it("gives each declared port of one side its declaration slot", () => {
    const ports = declarations({
      a: [
        { name: "drain", side: "bottom" },
        { name: "vent", side: "bottom" },
      ],
    });
    const plan = planAnchors(rects, ports, [
      { key: "drain-end", nodeId: "a", port: "drain" },
      { key: "vent-end", nodeId: "a", port: "vent" },
    ]);
    expect(plan.get("drain-end")).toEqual({ x: 32, y: 96, side: "bottom" });
    expect(plan.get("vent-end")).toEqual({ x: 64, y: 96, side: "bottom" });
  });

  it("lands every edge naming one port on that ONE point (a tee)", () => {
    const shared = declarations({
      a: [
        { name: "drain", side: "bottom" },
        { name: "vent", side: "bottom" },
      ],
    });
    const teed = planAnchors(rects, shared, [
      { key: "pipe-1", nodeId: "a", port: "drain" },
      { key: "pipe-2", nodeId: "a", port: "drain" },
      { key: "pipe-3", nodeId: "a", port: "vent" },
    ]);
    expect(teed.get("pipe-1")).toEqual(teed.get("pipe-2"));
    expect(teed.get("pipe-1")).toEqual({ x: 32, y: 96, side: "bottom" });
    expect(teed.get("pipe-3")).toEqual({ x: 64, y: 96, side: "bottom" });
  });

  it("keeps a declared port put when a bare wire joins its side", () => {
    const ports = declarations({ a: [{ name: "drain", side: "bottom" }] });
    const plan = planAnchors(rects, ports, [
      { key: "pipe", nodeId: "a", port: "drain" },
      { key: "bare", nodeId: "a", towards: { x: 0, y: 400 } },
    ]);
    // The bare wire is alone in the auto pool, so it too lands on the
    // midpoint: spread is per POOL, and a declared port is not in that pool.
    expect(plan.get("pipe")).toEqual({ x: 48, y: 96, side: "bottom" });
    expect(plan.get("bare")).toEqual({ x: 48, y: 96, side: "bottom" });
  });

  it("lets an AUTO slot land on a declared port's point", () => {
    // One declared port on the bottom (the midpoint) plus THREE bare ends on
    // that side: their slots are 1/4, 1/2 and 3/4 of the border, so the middle
    // one spreads onto exactly the port's point. The two pools are independent
    // on purpose (see planAnchors) — two endpoints sharing a point is not a
    // tee, and a consumer keys a tee on the port name. The reading-order key
    // of a top/bottom side is the far end's X, so the three bare ends are
    // ordered by the x of what they point AT.
    const ports = declarations({ a: [{ name: "drain", side: "bottom" }] });
    const plan = planAnchors(rects, ports, [
      { key: "pipe", nodeId: "a", port: "drain" },
      { key: "near", nodeId: "a", towards: { x: 10, y: 400 } },
      { key: "mid", nodeId: "a", towards: { x: 48, y: 400 } },
      { key: "far", nodeId: "a", towards: { x: 90, y: 400 } },
    ]);
    expect(plan.get("pipe")).toEqual({ x: 48, y: 96, side: "bottom" });
    expect(plan.get("mid")).toEqual({ x: 48, y: 96, side: "bottom" });
    expect(plan.get("near")?.x).toBe(24);
    expect(plan.get("far")?.x).toBe(72);
  });

  it("orders auto endpoints by where the other end is, not by key", () => {
    // Two bare wires leave `a`'s right border. Their far ends are above and
    // below; reading order puts the UPPER one (smaller y) in the first slot,
    // even though its key sorts last.
    // MUT:auto-reading-order
    const plan = planAnchors(rects, new Map(), [
      { key: "aaa", nodeId: "a", towards: { x: 450, y: 90 } },
      { key: "zzz", nodeId: "a", towards: { x: 450, y: 10 } },
    ]);
    expect(plan.get("zzz")).toEqual({ x: 96, y: 32, side: "right" });
    expect(plan.get("aaa")).toEqual({ x: 96, y: 64, side: "right" });
  });

  it("answers the same points whatever order the requests arrive in", () => {
    const ports = declarations({ a: [{ name: "feed", side: "top" }] });
    const requests = [
      { key: "p1", nodeId: "a", port: "feed" },
      { key: "p2", nodeId: "a", port: "feed" },
      { key: "a1", nodeId: "a", towards: { x: 0, y: 400 } },
      // The same `along` as a1: only `key` separates the two, so this pair is
      // the one that reaches bySlot's tie-break. Without it every request here
      // has a distinct `along` and cutting the key clause leaves 29/29 green.
      // MUT:auto-tie-break — drop the key clause and a0 / a1 swap slots
      // forward but not backward, so the two plans disagree.
      { key: "a0", nodeId: "a", towards: { x: 0, y: 400 } },
      { key: "a2", nodeId: "b", towards: { x: 0, y: 0 } },
    ];
    const forward = planAnchors(rects, ports, requests);
    const backward = planAnchors(rects, ports, [...requests].reverse());
    for (const req of requests) expect(backward.get(req.key)).toEqual(forward.get(req.key));
  });

  it("falls back to the facing side for an undeclared port name", () => {
    const ports = declarations({ a: [{ name: "feed", side: "top" }] });
    const plan = planAnchors(rects, ports, [
      { key: "ghost", nodeId: "a", port: "nope", towards: { x: 450, y: 48 } },
    ]);
    expect(plan.get("ghost")).toEqual({ x: 96, y: 48, side: "right" });
  });

  it("refuses a request naming a carrier the layout does not have", () => {
    expect(() => planAnchors(rects, new Map(), [{ key: "x", nodeId: "nope" }])).toThrow(/unknown node 'nope'/);
  });
});

describe("separateRects", () => {
  it("leaves an already-legible pair exactly where it was", () => {
    // 40px apart on X, so the pair is legible on one axis and must not move.
    // MUT:separation-diagonal — legible on ONE axis is legible, full stop.
    const rects = new Map([
      ["a", box(0, 0, 100, 40)],
      ["b", box(140, 0, 100, 40)],
    ]);
    const { rects: out, settled, conflicts } = separateRects(rects);
    expect(out.get("a")).toEqual({ x: 0, y: 0, w: 100, h: 40 });
    expect(out.get("b")).toEqual({ x: 140, y: 0, w: 100, h: 40 });
    expect(settled).toBe(true);
    expect(conflicts).toEqual([]);
  });

  it("pushes an overlapping pair apart to exactly the floor", () => {
    const rects = new Map([
      ["a", box(0, 0, 100, 60)],
      ["b", box(104, 0, 100, 60)],
    ]);
    const { rects: out, settled } = separateRects(rects);
    expect(out.get("a")).toEqual({ x: 0, y: 0, w: 100, h: 60 });
    expect(out.get("b")).toEqual({ x: 100 + MIN_NODE_GAP, y: 0, w: 100, h: 60 });
    expect(settled).toBe(true);
  });

  it("moves the grid rect and leaves the pinned one alone", () => {
    const rects = new Map([
      ["grid", box(0, 0, 100, 60)],
      ["pinned", box(10, 0, 100, 60)],
    ]);
    const { rects: out } = separateRects(rects, new Set(["pinned"]));
    expect(out.get("pinned")).toEqual({ x: 10, y: 0, w: 100, h: 60 });
    expect(out.get("grid")).not.toEqual({ x: 0, y: 0, w: 100, h: 60 });
    const grid = out.get("grid");
    const pinned = out.get("pinned");
    if (!grid || !pinned) throw new Error("unreachable");
    expect(maxAxisGap(grid, pinned)).toBeGreaterThanOrEqual(MIN_NODE_GAP);
  });

  it("lets the later of two pinned rects yield", () => {
    // Both rects pinned and overlapping: something has to move for the pair to
    // separate at all, so the LATER one yields and the earlier author position
    // survives untouched. Pins are a preference here, not a promise.
    // MUT:dual-pinned-yield — reverting the mover choice to `pinned.has(b) ? a : b`
    // makes the EARLIER pin yield instead, which this test sees.
    const rects = new Map([
      ["a", box(0, 0, 100, 60)],
      ["b", box(10, 0, 100, 60)],
    ]);
    const { rects: out } = separateRects(rects, new Set(["a", "b"]));
    expect(out.get("a")).toEqual({ x: 0, y: 0, w: 100, h: 60 });
    expect(out.get("b")).not.toEqual({ x: 10, y: 0, w: 100, h: 60 });
  });

  it("returns a fresh map and leaves the input alone", () => {
    const rects = new Map([
      ["a", box(0, 0, 100, 60)],
      ["b", box(4, 0, 100, 60)],
    ]);
    const { rects: out } = separateRects(rects);
    expect(out).not.toBe(rects);
    expect(rects.get("b")).toEqual({ x: 4, y: 0, w: 100, h: 60 });
    expect(out.get("b")).not.toEqual({ x: 4, y: 0, w: 100, h: 60 });
  });

  it("settles a cluster of mutually close cards inside the pass bound", () => {
    const rects = new Map<string, { x: number; y: number; w: number; h: number }>();
    for (let i = 0; i < 6; i += 1) {
      rects.set(`pin${i}`, box(20 * (i % 3), 20 * Math.floor(i / 3), 90, 50));
    }
    const { rects: out, settled, conflicts } = separateRects(rects);
    expect(settled).toBe(true);
    expect(conflicts).toEqual([]);
    const boxes = [...out.values()];
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        expect(maxAxisGap(boxes[i], boxes[j])).toBeGreaterThanOrEqual(MIN_NODE_GAP);
      }
    }
  });

  it("settles a cluster that needs more than one pass", () => {
    // MUT:pass-bound — three cards in a small box: ONE pass leaves a pair still
    // in conflict (the last push re-opens an earlier pair), and the bound settles
    // them. Dropping `SEPARATION_PASSES` to 1 reds this case while every
    // single-pair case above stays green — which is what makes the bound
    // observable at all. What the number IS (12, chest's own bound) is not
    // pinned: any bound above 1 passes the suite.
    const rects = new Map([
      ["c0", box(59, 6, 78, 86)],
      ["c1", box(95, 83, 161, 113)],
      ["c2", box(43, 39, 213, 80)],
    ]);
    const { rects: out, settled, conflicts } = separateRects(rects);
    expect(conflicts).toEqual([]);
    expect(settled).toBe(true);
    // `settled` is DERIVED from `conflicts`, so the two assertions above are one
    // fact; re-measuring the boxes directly is the independent check.
    const boxes = [...out.values()];
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        expect(maxAxisGap(boxes[i], boxes[j])).toBeGreaterThanOrEqual(MIN_NODE_GAP);
      }
    }
  });

  it("reports what the pass bound could not settle instead of claiming success", () => {
    // MUT:settled-flag — eight mixed-size cards (widest 232 px) whose union box
    // is 242x187 cannot be separated by ANY pass count: each push trades one
    // pair's conflict for another's. Twelve passes end with pairs still below the
    // floor, and the result says so; every pair it reports is re-measured below,
    // so the flag cannot rot into decoration.
    const rects = new Map([
      ["c0", box(9, 15, 181, 136)],
      ["c1", box(2, 15, 213, 124)],
      ["c2", box(1, 26, 150, 114)],
      ["c3", box(24, 33, 148, 158)],
      ["c4", box(34, 13, 202, 123)],
      ["c5", box(9, 4, 128, 106)],
      ["c6", box(5, 28, 190, 110)],
      ["c7", box(11, 30, 232, 94)],
    ]);
    const { rects: out, settled, conflicts } = separateRects(rects);
    expect(settled).toBe(false);
    expect(conflicts.length).toBeGreaterThan(0);
    for (const pair of conflicts) {
      const a = out.get(pair.a);
      const b = out.get(pair.b);
      if (!a || !b) throw new Error(`reported a pair the result does not hold: ${pair.a}/${pair.b}`);
      expect(maxAxisGap(a, b)).toBeLessThan(MIN_NODE_GAP);
    }
  });
});

describe("unionRect", () => {
  it("is the union of the laid-out rects", () => {
    expect(
      unionRect([
        box(10, 20, 100, 60),
        box(150, 0, 40, 30),
      ]),
    ).toEqual({ x: 10, y: 0, w: 180, h: 80 });
  });

  it("answers nothing at all for an empty layout", () => {
    expect(unionRect([])).toBeNull();
  });

  it("covers every card once the separation sweep has run", () => {
    const rects = new Map([
      ["a", box(0, 0, 100, 60)],
      ["b", box(104, 0, 100, 60)],
    ]);
    const { rects: out } = separateRects(rects);
    const boxed = unionRect(out.values());
    const moved = out.get("b");
    if (!boxed || !moved) throw new Error("unreachable");
    expect(boxed.x).toBeLessThanOrEqual(moved.x);
    expect(boxed.x + boxed.w).toBeGreaterThanOrEqual(moved.x + moved.w);
    expect(boxed.y + boxed.h).toBeGreaterThanOrEqual(moved.y + moved.h);
  });
});
