/**
 * Pure model + geometry helpers for image annotations.
 *
 * Coordinates are IMAGE PIXELS (origin top-left, x right, y down) — the
 * coordinate frame `HkImageViewer` hands its `overlay` slot. A shape's
 * stroke width is stored in image pixels too, so the same shape renders
 * identically on screen (zoomed) and in the exported bitmap.
 *
 * Everything here is pure: the Vue editor and the canvas exporter both
 * import this module, so screen geometry and exported pixels cannot drift.
 */

export type HkImageAnnotationTool = "select" | "rect" | "ellipse" | "arrow";
export type HkImageAnnotationKind = Exclude<HkImageAnnotationTool, "select">;
export type HkImageAnnotationHandle = "nw" | "ne" | "sw" | "se" | "start" | "end";

export interface HkImageAnnotationPoint {
  x: number;
  y: number;
}

export interface HkImageAnnotationBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface HkImageAnnotationShapeBase {
  /** Stable identity; the shapes array order defines the printed 1..N. */
  id: string;
  /** Stroke colour; missing means the host default. */
  color?: string;
  /** Stroke width in IMAGE PIXELS; missing means the host default. */
  strokeWidth?: number;
  /** Free-text note attached to the shape (the marker body, H3). */
  note?: string;
}

export interface HkImageAnnotationRect extends HkImageAnnotationShapeBase {
  kind: "rect";
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface HkImageAnnotationEllipse extends HkImageAnnotationShapeBase {
  kind: "ellipse";
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface HkImageAnnotationArrow extends HkImageAnnotationShapeBase {
  kind: "arrow";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export type HkImageAnnotationShape =
  | HkImageAnnotationRect
  | HkImageAnnotationEllipse
  | HkImageAnnotationArrow;

export const DEFAULT_ANNOTATION_COLOR = "#e11d48";
export const DEFAULT_ANNOTATION_STROKE_WIDTH = 3;

/**
 * The preset stroke colours a host offers in its annotation toolbar
 * (user direction 2026-12-30: red / green / blue / yellow / black / white).
 * Six 600-weight tones that stay legible over photos; the first IS the
 * default, so a fresh stroke always matches one swatch. Order is the
 * toolbar order; a host maps each to a localized name.
 */
export const ANNOTATION_COLOR_PRESETS = [
  "#e11d48",
  "#16a34a",
  "#2563eb",
  "#eab308",
  "#111111",
  "#ffffff",
] as const;
export type HkAnnotationColorPreset = (typeof ANNOTATION_COLOR_PRESETS)[number];

/** A finite value clamped to `[min, max]`; non-finite values become `min`. */
export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(Math.max(value, min), max);
}

export function annotationBounds(shape: HkImageAnnotationShape): HkImageAnnotationBounds {
  if (shape.kind === "arrow") {
    const x = Math.min(shape.x1, shape.x2);
    const y = Math.min(shape.y1, shape.y2);
    return {
      x,
      y,
      width: Math.abs(shape.x2 - shape.x1),
      height: Math.abs(shape.y2 - shape.y1),
    };
  }
  return { x: shape.x, y: shape.y, width: shape.width, height: shape.height };
}

export function cloneAnnotationShapes(
  shapes: readonly HkImageAnnotationShape[],
): HkImageAnnotationShape[] {
  return shapes.map((shape) => ({ ...shape }));
}

function shapeKey(shape: HkImageAnnotationShape): string {
  const style = `${shape.id}|${shape.kind}|${shape.color ?? ""}|${shape.strokeWidth ?? ""}|${shape.note ?? ""}`;
  if (shape.kind === "arrow") {
    return `${style}|${shape.x1},${shape.y1},${shape.x2},${shape.y2}`;
  }
  return `${style}|${shape.x},${shape.y},${shape.width},${shape.height}`;
}

/** Field-wise equality (independent of object key order). */
export function annotationShapesEqual(
  a: HkImageAnnotationShape | undefined,
  b: HkImageAnnotationShape | undefined,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return shapeKey(a) === shapeKey(b);
}

export function shapeIsRenderable(shape: HkImageAnnotationShape, minSize: number): boolean {
  if (shape.kind === "arrow") {
    return Math.hypot(shape.x2 - shape.x1, shape.y2 - shape.y1) >= minSize;
  }
  return shape.width >= minSize && shape.height >= minSize;
}

/** Build a shape from a drag gesture (start → end); box kinds normalise. */
export function createAnnotationShape(
  kind: HkImageAnnotationKind,
  start: HkImageAnnotationPoint,
  end: HkImageAnnotationPoint,
  id: string,
  style: { color?: string; strokeWidth?: number; note?: string } = {},
): HkImageAnnotationShape {
  const base = {
    id,
    color: style.color ?? DEFAULT_ANNOTATION_COLOR,
    strokeWidth: style.strokeWidth ?? DEFAULT_ANNOTATION_STROKE_WIDTH,
    ...(style.note !== undefined ? { note: style.note } : {}),
  };
  if (kind === "arrow") {
    return { ...base, kind: "arrow", x1: start.x, y1: start.y, x2: end.x, y2: end.y };
  }
  const x = Math.min(start.x, end.x);
  const y = Math.min(start.y, end.y);
  return {
    ...base,
    kind,
    x,
    y,
    width: Math.abs(end.x - start.x),
    height: Math.abs(end.y - start.y),
  };
}

/** Translate a shape by (dx, dy), stopping at the image bounds. */
export function moveAnnotationShape(
  shape: HkImageAnnotationShape,
  dx: number,
  dy: number,
  imageWidth: number,
  imageHeight: number,
): HkImageAnnotationShape {
  const bounds = annotationBounds(shape);
  const minDx = -bounds.x;
  const maxDx = imageWidth - (bounds.x + bounds.width);
  const minDy = -bounds.y;
  const maxDy = imageHeight - (bounds.y + bounds.height);
  const ddx = clampNumber(dx, Math.min(minDx, maxDx), Math.max(minDx, maxDx));
  const ddy = clampNumber(dy, Math.min(minDy, maxDy), Math.max(minDy, maxDy));
  if (shape.kind === "arrow") {
    return { ...shape, x1: shape.x1 + ddx, y1: shape.y1 + ddy, x2: shape.x2 + ddx, y2: shape.y2 + ddy };
  }
  return { ...shape, x: shape.x + ddx, y: shape.y + ddy };
}

/**
 * Resize a shape by dragging one of its handles to `point`. Box handles
 * keep the opposite edge fixed; arrow handles move one endpoint. All
 * coordinates clamp into the image and box dimensions never fall below
 * `minSize`.
 */
export function resizeAnnotationShape(
  shape: HkImageAnnotationShape,
  handle: HkImageAnnotationHandle,
  point: HkImageAnnotationPoint,
  imageWidth: number,
  imageHeight: number,
  minSize = 1,
): HkImageAnnotationShape {
  if (shape.kind === "arrow") {
    // An endpoint drags freely inside the image but never onto the other
    // endpoint: a zero-length arrow is invisible and the exporter would
    // still badge it. Below `minSize` the drag is ignored.
    const moveEndpoint = (
      moving: "start" | "end",
      px: number,
      py: number,
      ox: number,
      oy: number,
    ): HkImageAnnotationShape => {
      const x = clampNumber(px, 0, imageWidth);
      const y = clampNumber(py, 0, imageHeight);
      if (Math.hypot(x - ox, y - oy) < Math.max(0, minSize)) return shape;
      return moving === "start" ? { ...shape, x1: x, y1: y } : { ...shape, x2: x, y2: y };
    };
    if (handle === "start") return moveEndpoint("start", point.x, point.y, shape.x2, shape.y2);
    if (handle === "end") return moveEndpoint("end", point.x, point.y, shape.x1, shape.y1);
    return shape;
  }
  if (handle !== "nw" && handle !== "ne" && handle !== "sw" && handle !== "se") return shape;
  const min = Math.max(0, minSize);
  const px = clampNumber(point.x, 0, imageWidth);
  const py = clampNumber(point.y, 0, imageHeight);
  let left = shape.x;
  let top = shape.y;
  let right = shape.x + shape.width;
  let bottom = shape.y + shape.height;
  switch (handle) {
    case "nw":
      left = clampNumber(px, 0, Math.max(0, right - min));
      top = clampNumber(py, 0, Math.max(0, bottom - min));
      break;
    case "ne":
      right = clampNumber(px, Math.min(imageWidth, left + min), imageWidth);
      top = clampNumber(py, 0, Math.max(0, bottom - min));
      break;
    case "sw":
      left = clampNumber(px, 0, Math.max(0, right - min));
      bottom = clampNumber(py, Math.min(imageHeight, top + min), imageHeight);
      break;
    case "se":
      right = clampNumber(px, Math.min(imageWidth, left + min), imageWidth);
      bottom = clampNumber(py, Math.min(imageHeight, top + min), imageHeight);
      break;
  }
  return { ...shape, x: left, y: top, width: right - left, height: bottom - top };
}

/** The draggable handles a selected shape shows: box corners or arrow ends. */
export function annotationHandlePoints(
  shape: HkImageAnnotationShape,
): Array<{ handle: HkImageAnnotationHandle; x: number; y: number }> {
  if (shape.kind === "arrow") {
    return [
      { handle: "start", x: shape.x1, y: shape.y1 },
      { handle: "end", x: shape.x2, y: shape.y2 },
    ];
  }
  return [
    { handle: "nw", x: shape.x, y: shape.y },
    { handle: "ne", x: shape.x + shape.width, y: shape.y },
    { handle: "sw", x: shape.x, y: shape.y + shape.height },
    { handle: "se", x: shape.x + shape.width, y: shape.y + shape.height },
  ];
}

/**
 * The point a shape's number badge centres on: the top-left corner of a
 * box, the tail of an arrow, clamped so a badge of `radius` stays inside
 * the image. Shared by the exporter and the interactive markers (H3).
 */
export function annotationBadgeCenter(
  shape: HkImageAnnotationShape,
  imageWidth: number,
  imageHeight: number,
  radius: number,
): HkImageAnnotationPoint {
  const anchorX = shape.kind === "arrow" ? shape.x1 : shape.x;
  const anchorY = shape.kind === "arrow" ? shape.y1 : shape.y;
  const r = Math.max(0, radius);
  const clampAxis = (value: number, max: number): number => {
    if (max <= r * 2) return max / 2;
    return clampNumber(value, r, max - r);
  };
  return { x: clampAxis(anchorX, imageWidth), y: clampAxis(anchorY, imageHeight) };
}

/** Default badge radius (image px) that scales with the image's short edge. */
export function defaultAnnotationNumberRadius(width: number, height: number): number {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return 8;
  return Math.min(48, Math.max(8, Math.round(Math.min(width, height) * 0.015)));
}

/**
 * The arrowhead triangle for an arrow shape: [tip, flank, flank] in image
 * coordinates, or `null` for a zero-length arrow. The head never exceeds
 * the shaft length. Shared by the SVG overlay and the canvas exporter.
 */
export function arrowHeadPolygon(
  shape: HkImageAnnotationArrow,
  headLength?: number,
): Array<[number, number]> | null {
  const dx = shape.x1 - shape.x2;
  const dy = shape.y1 - shape.y2;
  const length = Math.hypot(dx, dy);
  if (!(length > 0)) return null;
  const wanted = headLength ?? Math.max(8, (shape.strokeWidth ?? DEFAULT_ANNOTATION_STROKE_WIDTH) * 4);
  const head = Math.min(Math.max(0, wanted), length);
  if (!(head > 0)) return null;
  const angle = Math.atan2(dy, dx);
  const spread = Math.PI / 7;
  return [
    [shape.x2, shape.y2],
    [shape.x2 + Math.cos(angle - spread) * head, shape.y2 + Math.sin(angle - spread) * head],
    [shape.x2 + Math.cos(angle + spread) * head, shape.y2 + Math.sin(angle + spread) * head],
  ];
}

let annotationSeq = 0;

/**
 * An id for a new shape that no existing shape carries (order in the
 * array = the printed number). The counter is process-wide; a host that
 * remounts with persisted `hk-annotation-N` shapes could collide with it,
 * so the taken ids are skipped.
 */
export function nextAnnotationId(taken: readonly string[] = []): string {
  const used = new Set(taken);
  for (;;) {
    annotationSeq += 1;
    const id = `hk-annotation-${annotationSeq}`;
    if (!used.has(id)) return id;
  }
}
