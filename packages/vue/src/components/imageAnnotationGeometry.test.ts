import { describe, expect, it } from "vitest";

import {
  ANNOTATION_COLOR_PRESETS,
  annotationBadgeCenter,
  annotationBounds,
  annotationHandlePoints,
  annotationShapesEqual,
  arrowHeadPolygon,
  clampNumber,
  cloneAnnotationShapes,
  createAnnotationShape,
  defaultAnnotationNumberRadius,
  DEFAULT_ANNOTATION_COLOR,
  DEFAULT_ANNOTATION_STROKE_WIDTH,
  moveAnnotationShape,
  nextAnnotationId,
  resizeAnnotationShape,
  shapeIsRenderable,
  type HkImageAnnotationArrow,
  type HkImageAnnotationRect,
  type HkImageAnnotationShape,
} from "./imageAnnotationGeometry";

/**
 * Claims and the mutation each pins (PR body mutation table):
 *  - move never leaves the image box — MUT:annotation-move-clamp (drop the
 *    clamp in moveAnnotationShape) reddens "stops at the image bounds";
 *  - box resize never crosses past its opposite edge — MUT:annotation-resize-min
 *    (pass minSize = 0) reddens "stops at the opposite edge".
 */
const rect = (over: Partial<HkImageAnnotationRect> = {}): HkImageAnnotationRect => ({
  id: "r1",
  kind: "rect",
  x: 10,
  y: 20,
  width: 100,
  height: 60,
  color: DEFAULT_ANNOTATION_COLOR,
  strokeWidth: DEFAULT_ANNOTATION_STROKE_WIDTH,
  ...over,
});

const arrow = (over: Partial<HkImageAnnotationArrow> = {}): HkImageAnnotationArrow => ({
  id: "a1",
  kind: "arrow",
  x1: 0,
  y1: 0,
  x2: 100,
  y2: 0,
  color: DEFAULT_ANNOTATION_COLOR,
  strokeWidth: DEFAULT_ANNOTATION_STROKE_WIDTH,
  ...over,
});

describe("imageAnnotationGeometry: creation and bounds", () => {
  it("normalises a box drawn from any direction and records the style", () => {
    const shape = createAnnotationShape("rect", { x: 110, y: 90 }, { x: 10, y: 20 }, "r1");
    expect(shape).toMatchObject({
      id: "r1",
      kind: "rect",
      x: 10,
      y: 20,
      width: 100,
      height: 70,
      color: DEFAULT_ANNOTATION_COLOR,
      strokeWidth: DEFAULT_ANNOTATION_STROKE_WIDTH,
    });
  });

  it("builds ellipses and arrows from the drag endpoints and carries a note", () => {
    const ellipse = createAnnotationShape("ellipse", { x: 5, y: 6 }, { x: 45, y: 26 }, "e1", {
      color: "#123456",
      strokeWidth: 7,
      note: "check this",
    });
    expect(ellipse).toEqual({
      id: "e1",
      kind: "ellipse",
      x: 5,
      y: 6,
      width: 40,
      height: 20,
      color: "#123456",
      strokeWidth: 7,
      note: "check this",
    });
    const arrowShape = createAnnotationShape("arrow", { x: 5, y: 6 }, { x: 45, y: 26 }, "a1");
    expect(arrowShape).toMatchObject({ kind: "arrow", x1: 5, y1: 6, x2: 45, y2: 26 });
    expect("width" in arrowShape).toBe(false);
  });

  it("computes bounds for boxes and arrows", () => {
    expect(annotationBounds(rect())).toEqual({ x: 10, y: 20, width: 100, height: 60 });
    expect(annotationBounds(arrow({ x1: 80, y1: 90, x2: 20, y2: 30 }))).toEqual({
      x: 20,
      y: 30,
      width: 60,
      height: 60,
    });
  });
});

describe("imageAnnotationGeometry: moves and resizes", () => {
  it("moves a shape and stops at the image bounds", () => {
    const shape = rect();
    expect(moveAnnotationShape(shape, 5, -5, 400, 300)).toMatchObject({ x: 15, y: 15 });
    expect(moveAnnotationShape(shape, -1000, -1000, 400, 300)).toMatchObject({ x: 0, y: 0 });
    expect(moveAnnotationShape(shape, 1000, 1000, 400, 300)).toMatchObject({ x: 300, y: 240 });
    expect(shape).toMatchObject({ x: 10, y: 20 });
  });

  it("clamps an arrow's two endpoints together inside the image", () => {
    const shape = arrow({ x1: 80, y1: 80, x2: 120, y2: 90 });
    expect(moveAnnotationShape(shape, 500, 500, 200, 200)).toMatchObject({
      x1: 160,
      y1: 190,
      x2: 200,
      y2: 200,
    });
    expect(moveAnnotationShape(shape, -500, -500, 200, 200)).toMatchObject({
      x1: 0,
      y1: 0,
      x2: 40,
      y2: 10,
    });
  });

  it("resizes a box from each corner and stops at the opposite edge", () => {
    const shape = rect();
    expect(resizeAnnotationShape(shape, "se", { x: 200, y: 150 }, 400, 300)).toMatchObject({
      x: 10,
      y: 20,
      width: 190,
      height: 130,
    });
    expect(resizeAnnotationShape(shape, "nw", { x: 0, y: 0 }, 400, 300)).toMatchObject({
      x: 0,
      y: 0,
      width: 110,
      height: 80,
    });
    expect(resizeAnnotationShape(shape, "nw", { x: 500, y: 500 }, 400, 300, 20)).toMatchObject({
      x: 90,
      y: 60,
      width: 20,
      height: 20,
    });
  });

  it("clamps box handles to the image edges and ignores a mismatched handle", () => {
    const shape = rect();
    expect(resizeAnnotationShape(shape, "ne", { x: 1000, y: -50 }, 400, 300)).toMatchObject({
      x: 10,
      y: 0,
      width: 390,
      height: 80,
    });
    expect(resizeAnnotationShape(shape, "nw", { x: -50, y: -50 }, 400, 300)).toMatchObject({
      x: 0,
      y: 0,
      width: 110,
      height: 80,
    });
    expect(resizeAnnotationShape(shape, "start", { x: 0, y: 0 }, 400, 300)).toBe(shape);
  });

  it("resizes arrow endpoints and clamps them to the image", () => {
    const shape = arrow();
    expect(resizeAnnotationShape(shape, "end", { x: 150, y: 50 }, 400, 300)).toMatchObject({
      x1: 0,
      y1: 0,
      x2: 150,
      y2: 50,
    });
    expect(resizeAnnotationShape(shape, "start", { x: -10, y: 500 }, 400, 300)).toMatchObject({
      x1: 0,
      y1: 300,
      x2: 100,
      y2: 0,
    });
    expect(resizeAnnotationShape(shape, "nw", { x: 10, y: 10 }, 400, 300)).toBe(shape);
  });
});

describe("imageAnnotationGeometry: handles, badges, arrowheads and equality", () => {
  it("lists box corners and arrow endpoints as handles", () => {
    expect(annotationHandlePoints(rect())).toEqual([
      { handle: "nw", x: 10, y: 20 },
      { handle: "ne", x: 110, y: 20 },
      { handle: "sw", x: 10, y: 80 },
      { handle: "se", x: 110, y: 80 },
    ]);
    expect(annotationHandlePoints(arrow({ x1: 5, y1: 6, x2: 7, y2: 8 }))).toEqual([
      { handle: "start", x: 5, y: 6 },
      { handle: "end", x: 7, y: 8 },
    ]);
  });

  it("anchors a badge at the box corner or arrow tail and clamps it inside", () => {
    expect(annotationBadgeCenter(rect(), 400, 300, 10)).toEqual({ x: 10, y: 20 });
    expect(annotationBadgeCenter(arrow(), 400, 300, 10)).toEqual({ x: 10, y: 10 });
    expect(annotationBadgeCenter(rect({ x: 0, y: 0 }), 400, 300, 10)).toEqual({ x: 10, y: 10 });
    expect(annotationBadgeCenter(rect({ x: 400, y: 300 }), 400, 300, 10)).toEqual({ x: 390, y: 290 });
    expect(annotationBadgeCenter(rect(), 12, 30, 10)).toEqual({ x: 6, y: 20 });
  });

  it("scales the default badge radius with the short edge and stays within 8..48", () => {
    expect(defaultAnnotationNumberRadius(100, 100)).toBe(8);
    expect(defaultAnnotationNumberRadius(1000, 800)).toBe(12);
    expect(defaultAnnotationNumberRadius(4000, 3000)).toBe(45);
    expect(defaultAnnotationNumberRadius(8000, 8000)).toBe(48);
    expect(defaultAnnotationNumberRadius(0, 0)).toBe(8);
  });

  it("builds an arrowhead behind the tip, never longer than the shaft", () => {
    const head = arrowHeadPolygon(arrow({ x1: 0, y1: 0, x2: 100, y2: 0 }), 20);
    expect(head).not.toBeNull();
    expect(head![0]).toEqual([100, 0]);
    expect(head![1][0]).toBeLessThan(100);
    expect(head![2][0]).toBeLessThan(100);
    expect(Math.hypot(head![1][0] - 100, head![1][1])).toBeCloseTo(20, 5);
    // The two flanks straddle the shaft axis — MUT:annotation-arrow-flank
    // (fold the second flank onto the first) reddens this case.
    expect(head![1][1]).toBeGreaterThan(0);
    expect(head![2][1]).toBeLessThan(0);
    const shortHead = arrowHeadPolygon(arrow({ x1: 90, y1: 0, x2: 100, y2: 0 }), 50);
    expect(Math.hypot(shortHead![1][0] - 100, shortHead![1][1])).toBeCloseTo(10, 5);
    expect(arrowHeadPolygon(arrow({ x2: 0, y2: 0 }))).toBeNull();
  });

  it("compares shapes field-wise and clones without sharing objects", () => {
    const a = rect();
    const clone = cloneAnnotationShapes([a])[0];
    expect(clone).not.toBe(a);
    expect(annotationShapesEqual(a, { strokeWidth: a.strokeWidth, y: a.y, x: a.x, height: a.height, width: a.width, kind: "rect", id: "r1", color: a.color })).toBe(true);
    expect(annotationShapesEqual(a, rect({ width: 101 }))).toBe(false);
    expect(annotationShapesEqual(a, rect({ note: "x" }))).toBe(false);
    expect(annotationShapesEqual(undefined, undefined)).toBe(true);
  });

  it("checks renderability by minimum box size or arrow length", () => {
    expect(shapeIsRenderable(rect({ width: 4, height: 4 }), 4)).toBe(true);
    expect(shapeIsRenderable(rect({ width: 3.9, height: 4 }), 4)).toBe(false);
    expect(shapeIsRenderable(arrow({ x2: 3, y2: 0 }), 4)).toBe(false);
    expect(shapeIsRenderable(arrow({ x2: 3, y2: 3 }), 4)).toBe(true);
  });

  it("hands out unique annotation ids and clamps numbers", () => {
    expect(nextAnnotationId()).not.toBe(nextAnnotationId());
    expect(clampNumber(5, 0, 10)).toBe(5);
    expect(clampNumber(-1, 0, 10)).toBe(0);
    expect(clampNumber(11, 0, 10)).toBe(10);
    expect(clampNumber(Number.NaN, 0, 10)).toBe(0);
  });
});

describe("imageAnnotationGeometry: arrow and id guards", () => {
  // An endpoint never collapses onto the other —
  // MUT:annotation-arrow-min (drop the length check) reddens this case.
  it("ignores an arrow endpoint drag that would leave a zero-length arrow", () => {
    const shape = arrow({ x1: 10, y1: 10, x2: 100, y2: 10 });
    expect(resizeAnnotationShape(shape, "end", { x: 10, y: 10 }, 400, 300, 4)).toBe(shape);
    expect(resizeAnnotationShape(shape, "end", { x: 12, y: 10 }, 400, 300, 4)).toBe(shape);
    expect(resizeAnnotationShape(shape, "end", { x: 14, y: 10 }, 400, 300, 4)).toMatchObject({ x2: 14, y2: 10 });
    const mirrored = arrow({ x1: 100, y1: 10, x2: 10, y2: 10 });
    expect(resizeAnnotationShape(mirrored, "start", { x: 10, y: 10 }, 400, 300, 4)).toBe(mirrored);
    expect(resizeAnnotationShape(mirrored, "start", { x: 96, y: 10 }, 400, 300, 4)).toMatchObject({ x1: 96, y1: 10 });
  });

  // New ids skip the ones a host already carries —
  // MUT:annotation-id-taken (ignore the taken list) reddens this case.
  it("skips ids that existing shapes already use", () => {
    // Learn the counter's next value, then pre-occupy exactly the ids it is
    // about to hand out — only then does the skip branch run.
    const probe = nextAnnotationId();
    const n = Number(probe.slice("hk-annotation-".length));
    const taken = [`hk-annotation-${n + 1}`, `hk-annotation-${n + 2}`, `hk-annotation-${n + 3}`];
    const first = nextAnnotationId(taken);
    expect(first).toBe(`hk-annotation-${n + 4}`);
    expect(taken).not.toContain(first);
    expect(nextAnnotationId([])).toBe(`hk-annotation-${n + 5}`);
  });

  // The toolbar palette (user direction 2026-12-30: red / green / blue /
  // yellow / black / white). MUT:annotation-presets (drop or reorder an
  // entry, or let the default leave the set) reddens this case: a fresh
  // stroke must always match one swatch, and the order IS the toolbar's.
  it("offers six preset colours in toolbar order, led by the default", () => {
    expect([...ANNOTATION_COLOR_PRESETS]).toEqual([
      "#e11d48",
      "#16a34a",
      "#2563eb",
      "#eab308",
      "#111111",
      "#ffffff",
    ]);
    expect(ANNOTATION_COLOR_PRESETS[0]).toBe(DEFAULT_ANNOTATION_COLOR);
    expect(new Set(ANNOTATION_COLOR_PRESETS).size).toBe(ANNOTATION_COLOR_PRESETS.length);
    for (const color of ANNOTATION_COLOR_PRESETS) expect(color).toMatch(/^#[0-9a-f]{6}$/);
  });
});
