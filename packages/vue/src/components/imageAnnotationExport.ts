/**
 * Canvas export for image annotations: the annotated bitmap sent beside
 * the original image. The shape geometry comes from
 * `imageAnnotationGeometry` — the same helpers the live SVG overlay uses —
 * so what the user drew and what the model receives agree.
 */
import {
  annotationBadgeCenter,
  arrowHeadPolygon,
  defaultAnnotationNumberRadius,
  DEFAULT_ANNOTATION_COLOR,
  DEFAULT_ANNOTATION_STROKE_WIDTH,
  type HkImageAnnotationPoint,
  type HkImageAnnotationShape,
} from "./imageAnnotationGeometry";

export interface HkAnnotatedImageOptions {
  /** MIME type handed to `canvas.toBlob` (default `image/png`). */
  type?: string;
  /** Encoder quality for lossy types. */
  quality?: number;
  /** Fallback stroke colour for shapes without their own `color`. */
  color?: string;
  /** Fallback stroke width in IMAGE PIXELS for shapes without `strokeWidth`. */
  strokeWidth?: number;
  /** Number badge radius in IMAGE PIXELS; default scales with the image. */
  numberRadius?: number;
  /** Number badge fill; default is the shape's own colour. */
  numberBackground?: string;
  /** Number badge ink (text + ring); default white. */
  numberColor?: string;
  /** Set on the `Image` before `src` for a cross-origin source. */
  crossOrigin?: string | null;
  /** The number the FIRST shape's badge carries (default 1). A host that
   *  numbers annotations across several images of one send passes the
   *  running total here, so the badges agree with its text. */
  numberOffset?: number;
}

function imageSize(image: HTMLImageElement): { width: number; height: number } {
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (!(width > 0 && height > 0)) {
    throw new Error("HkImageAnnotation: the image has no intrinsic size");
  }
  return { width, height };
}

function drawAnnotationShape(
  ctx: CanvasRenderingContext2D,
  shape: HkImageAnnotationShape,
  options: HkAnnotatedImageOptions,
): void {
  const color = shape.color ?? options.color ?? DEFAULT_ANNOTATION_COLOR;
  const lineWidth = Math.max(0, shape.strokeWidth ?? options.strokeWidth ?? DEFAULT_ANNOTATION_STROKE_WIDTH);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (shape.kind === "rect") {
    ctx.strokeRect(shape.x, shape.y, shape.width, shape.height);
  } else if (shape.kind === "ellipse") {
    ctx.beginPath();
    ctx.ellipse(
      shape.x + shape.width / 2,
      shape.y + shape.height / 2,
      Math.max(0.01, shape.width / 2),
      Math.max(0.01, shape.height / 2),
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(shape.x1, shape.y1);
    ctx.lineTo(shape.x2, shape.y2);
    ctx.stroke();
    const head = arrowHeadPolygon(shape, Math.max(8, lineWidth * 4));
    if (head) {
      ctx.beginPath();
      ctx.moveTo(head[0][0], head[0][1]);
      ctx.lineTo(head[1][0], head[1][1]);
      ctx.lineTo(head[2][0], head[2][1]);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawAnnotationNumber(
  ctx: CanvasRenderingContext2D,
  shape: HkImageAnnotationShape,
  number: number,
  width: number,
  height: number,
  radius: number,
  options: HkAnnotatedImageOptions,
): void {
  if (!(radius > 0)) return;
  const center: HkImageAnnotationPoint = annotationBadgeCenter(shape, width, height, radius);
  const background = options.numberBackground ?? shape.color ?? options.color ?? DEFAULT_ANNOTATION_COLOR;
  const ink = options.numberColor ?? "#ffffff";
  ctx.save();
  ctx.beginPath();
  ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = background;
  ctx.fill();
  ctx.lineWidth = Math.max(1, radius * 0.18);
  ctx.strokeStyle = ink;
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${Math.max(9, Math.round(radius * 1.25))}px sans-serif`;
  ctx.fillText(String(number), center.x, center.y);
  ctx.restore();
}

/**
 * Draw the original bitmap plus every shape and its number onto a fresh
 * canvas at the natural size. The input image is drawn first; shapes follow
 * in array order; numbers are drawn last so a later shape never covers an
 * earlier badge. Numbers run from `numberOffset` (1 by default).
 */
export function renderAnnotatedImageCanvas(
  image: HTMLImageElement,
  shapes: readonly HkImageAnnotationShape[],
  options: HkAnnotatedImageOptions = {},
): HTMLCanvasElement {
  const { width, height } = imageSize(image);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("HkImageAnnotation: a 2d canvas context is unavailable");
  ctx.drawImage(image, 0, 0, width, height);
  for (const shape of shapes) drawAnnotationShape(ctx, shape, options);
  const radius = Math.max(0, options.numberRadius ?? defaultAnnotationNumberRadius(width, height));
  // Badges run from the offset: a host numbering shapes across several
  // images of one send keeps the picture and its text in agreement.
  const offset = Math.max(0, Math.floor(options.numberOffset ?? 1));
  shapes.forEach((shape, index) => drawAnnotationNumber(ctx, shape, offset + index, width, height, radius, options));
  return canvas;
}

function loadImage(src: string, crossOrigin: string | null): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (typeof Image === "undefined") {
      reject(new Error("HkImageAnnotation: Image is unavailable in this environment"));
      return;
    }
    const image = new Image();
    if (crossOrigin) image.crossOrigin = crossOrigin;
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("HkImageAnnotation: the image failed to load"));
    image.src = src;
  });
}

/**
 * Load `src`, composite the shapes over the bitmap and resolve the
 * encoded blob (PNG by default). The original image is never modified —
 * callers send the original and this annotated copy side by side.
 */
export async function exportAnnotatedImage(
  src: string,
  shapes: readonly HkImageAnnotationShape[],
  options: HkAnnotatedImageOptions = {},
): Promise<Blob> {
  const image = await loadImage(src, options.crossOrigin ?? null);
  const canvas = renderAnnotatedImageCanvas(image, shapes, options);
  const type = options.type ?? "image/png";
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("HkImageAnnotation: canvas.toBlob returned null"));
      },
      type,
      options.quality,
    );
  });
}
