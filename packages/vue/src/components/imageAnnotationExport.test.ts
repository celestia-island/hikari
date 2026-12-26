import { afterEach, describe, expect, it, vi } from "vitest";

import {
  exportAnnotatedImage,
  renderAnnotatedImageCanvas,
  type HkAnnotatedImageOptions,
} from "./imageAnnotationExport";
import type {
  HkImageAnnotationArrow,
  HkImageAnnotationEllipse,
  HkImageAnnotationRect,
  HkImageAnnotationShape,
} from "./imageAnnotationGeometry";

/**
 * Claims and the mutations each pins (PR body mutation table):
 *  - the original bitmap is drawn first, shapes in array order, numbers last:
 *    MUT:annotation-export-order (draw numbers before shapes) reddens "draws
 *    the image, every shape and the numbers in order";
 *  - option fallbacks feed shapes without their own style:
 *    MUT:annotation-export-fallback (ignore options.color/strokeWidth) reddens
 *    "falls back to the option colour and width";
 *  - the requested MIME type and quality reach canvas.toBlob:
 *    MUT:annotation-number-offset (ignore the option) reddens "starts the
 *    badges at numberOffset".
 *    MUT:annotation-export-type (drop type/quality) reddens "hands the type
 *    and quality to toBlob".
 */
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

interface Call {
  name: string;
  args: unknown[];
  strokeStyle?: string;
  fillStyle?: string;
  lineWidth?: number;
  font?: string;
  textAlign?: string;
  textBaseline?: string;
}

function makeContext(calls: Call[] = []) {
  const ctx: Record<string, unknown> = {
    strokeStyle: "",
    fillStyle: "",
    lineWidth: 0,
    lineCap: "",
    lineJoin: "",
    textAlign: "",
    textBaseline: "",
    font: "",
  };
  const record = (name: string, args: unknown[]) => {
    calls.push({
      name,
      args,
      strokeStyle: String(ctx.strokeStyle),
      fillStyle: String(ctx.fillStyle),
      lineWidth: Number(ctx.lineWidth),
      font: String(ctx.font),
      textAlign: String(ctx.textAlign),
      textBaseline: String(ctx.textBaseline),
    });
  };
  for (const name of ["save", "restore", "beginPath", "closePath", "stroke", "fill", "drawImage"] as const) {
    ctx[name] = (...args: unknown[]) => record(name, args);
  }
  ctx.strokeRect = (...args: unknown[]) => record("strokeRect", args);
  ctx.ellipse = (...args: unknown[]) => record("ellipse", args);
  ctx.moveTo = (...args: unknown[]) => record("moveTo", args);
  ctx.lineTo = (...args: unknown[]) => record("lineTo", args);
  ctx.arc = (...args: unknown[]) => record("arc", args);
  ctx.fillText = (...args: unknown[]) => record("fillText", args);
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}

function withCanvasContext(callsOut: Call[]) {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => {
    const { ctx } = makeContext(callsOut);
    return ctx as unknown as CanvasRenderingContext2D;
  });
}

const rect = (over: Partial<HkImageAnnotationRect> = {}): HkImageAnnotationRect => ({
  id: "r1",
  kind: "rect",
  x: 10,
  y: 20,
  width: 100,
  height: 50,
  color: "#ff0000",
  strokeWidth: 4,
  ...over,
});
const ellipse = (over: Partial<HkImageAnnotationEllipse> = {}): HkImageAnnotationEllipse => ({
  id: "e1",
  kind: "ellipse",
  x: 200,
  y: 100,
  width: 80,
  height: 40,
  color: "#00ff00",
  strokeWidth: 2,
  ...over,
});
const arrow = (over: Partial<HkImageAnnotationArrow> = {}): HkImageAnnotationArrow => ({
  id: "a1",
  kind: "arrow",
  x1: 20,
  y1: 200,
  x2: 120,
  y2: 260,
  color: "#0000ff",
  strokeWidth: 3,
  ...over,
});

const fakeImage = (width = 400, height = 300): HTMLImageElement =>
  ({ naturalWidth: width, naturalHeight: height } as unknown as HTMLImageElement);

class FakeImage {
  static instances: FakeImage[] = [];
  naturalWidth = 320;
  naturalHeight = 200;
  crossOrigin = "";
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  private value = "";
  constructor() {
    FakeImage.instances.push(this);
  }
  set src(next: string) {
    this.value = next;
    queueMicrotask(() => this.onload?.());
  }
  get src(): string {
    return this.value;
  }
}

class FailingImage {
  naturalWidth = 0;
  naturalHeight = 0;
  crossOrigin = "";
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  set src(_next: string) {
    queueMicrotask(() => this.onerror?.());
  }
}

describe("renderAnnotatedImageCanvas", () => {
  it("draws the image, every shape and the numbers in order", () => {
    const calls: Call[] = [];
    withCanvasContext(calls);
    const image = fakeImage();
    const canvas = renderAnnotatedImageCanvas(image, [rect(), ellipse(), arrow()]);
    expect(canvas.width).toBe(400);
    expect(canvas.height).toBe(300);

    expect(calls[0]).toMatchObject({ name: "drawImage", args: [image, 0, 0, 400, 300] });
    const strokeRect = calls.find((call) => call.name === "strokeRect");
    expect(strokeRect).toMatchObject({ args: [10, 20, 100, 50], strokeStyle: "#ff0000", lineWidth: 4 });
    const ellipseCall = calls.find((call) => call.name === "ellipse");
    expect(ellipseCall?.args.slice(0, 5)).toEqual([240, 120, 40, 20, 0]);
    expect(ellipseCall?.args[6]).toBeCloseTo(Math.PI * 2, 6);
    expect(ellipseCall).toMatchObject({ strokeStyle: "#00ff00", lineWidth: 2 });
    expect(calls.filter((call) => call.name === "moveTo").map((call) => call.args)).toEqual([[20, 200], [120, 260]]);
    expect(calls.filter((call) => call.name === "lineTo").map((call) => call.args)[0]).toEqual([120, 260]);
    expect(calls.some((call) => call.name === "fill" && call.fillStyle === "#0000ff")).toBe(true);

    const arcs = calls.filter((call) => call.name === "arc");
    expect(arcs).toHaveLength(3);
    expect(arcs[0].args.slice(0, 3)).toEqual([10, 20, 8]);
    expect(arcs[1].args.slice(0, 3)).toEqual([200, 100, 8]);
    expect(arcs[2].args.slice(0, 3)).toEqual([20, 200, 8]);
    const texts = calls.filter((call) => call.name === "fillText");
    expect(texts.map((call) => call.args)).toEqual([
      ["1", 10, 20],
      ["2", 200, 100],
      ["3", 20, 200],
    ]);
    expect(texts[0]).toMatchObject({ fillStyle: "#ffffff", textAlign: "center", textBaseline: "middle" });
    expect(texts[0].font).toBe("700 10px sans-serif");
    const firstArcIndex = calls.findIndex((call) => call.name === "arc");
    const lastShapeStroke = calls.map((call) => call.name).lastIndexOf("strokeRect");
    expect(lastShapeStroke).toBeLessThan(firstArcIndex);
  });

  // A host numbering shapes across several images of one pass hands the
  // running total as numberOffset — MUT:annotation-number-offset (ignore the
  // option) reddens this case.
  it("starts the badges at numberOffset", () => {
    const calls: Call[] = [];
    withCanvasContext(calls);
    renderAnnotatedImageCanvas(fakeImage(), [rect(), ellipse()], { numberOffset: 4 });
    expect(calls.filter((call) => call.name === "fillText").map((call) => call.args[0])).toEqual(["4", "5"]);
  });

  // The offset is a whole number clamped at zero: a fractional offset
  // rounds down and a negative one starts at 0 — MUT:annotation-number-
  // offset-raw (skip floor / clamp) reddens both lines.
  it("floors and clamps the offset", () => {
    const calls: Call[] = [];
    withCanvasContext(calls);
    const texts = (offset: number) => {
      calls.length = 0;
      renderAnnotatedImageCanvas(fakeImage(), [rect(), ellipse()], { numberOffset: offset });
      return calls.filter((call) => call.name === "fillText").map((call) => call.args[0]);
    };
    expect(texts(4.7)).toEqual(["4", "5"]);
    expect(texts(-2)).toEqual(["0", "1"]);
  });

  it("falls back to the option colour and width and honours the number options", () => {
    const calls: Call[] = [];
    withCanvasContext(calls);
    const options: HkAnnotatedImageOptions = {
      color: "#abcdef",
      strokeWidth: 5,
      numberRadius: 20,
      numberBackground: "#111111",
      numberColor: "#222222",
    };
    const unstyled = { id: "u1", kind: "rect", x: 1, y: 2, width: 10, height: 10 } as HkImageAnnotationShape;
    renderAnnotatedImageCanvas(fakeImage(), [unstyled], options);
    const strokeRect = calls.find((call) => call.name === "strokeRect");
    expect(strokeRect).toMatchObject({ strokeStyle: "#abcdef", lineWidth: 5 });
    const arc = calls.find((call) => call.name === "arc");
    expect(arc?.args.slice(0, 3)).toEqual([20, 20, 20]);
    const text = calls.find((call) => call.name === "fillText");
    expect(text).toMatchObject({ args: ["1", 20, 20], fillStyle: "#222222", font: "700 25px sans-serif" });
    const numberFill = calls.find((call) => call.name === "fill" && call.fillStyle !== "#222222");
    expect(numberFill?.fillStyle).toBe("#111111");
  });

  it("skips a zero-length arrow's head and can disable the numbers", () => {
    const calls: Call[] = [];
    withCanvasContext(calls);
    renderAnnotatedImageCanvas(
      fakeImage(),
      [arrow({ x1: 5, y1: 5, x2: 5, y2: 5 }), rect()],
      { numberRadius: 0 },
    );
    expect(calls.filter((call) => call.name === "fill")).toEqual([]);
    expect(calls.filter((call) => call.name === "fillText")).toEqual([]);
    expect(calls.find((call) => call.name === "arc")).toBeUndefined();
  });

  // The default badge radius follows the image's short edge —
  // MUT:annotation-number-radius (pin it to a constant) reddens this case.
  it("scales the default badge radius with the image when no option is given", () => {
    const calls: Call[] = [];
    withCanvasContext(calls);
    renderAnnotatedImageCanvas(fakeImage(1000, 800), [rect()]);
    // Radius 12 pushes the badge off the left edge, so x clamps to 12.
    expect(calls.find((call) => call.name === "arc")?.args.slice(0, 3)).toEqual([12, 20, 12]);
  });

  it("rejects an image with no intrinsic size and a missing context", () => {
    expect(() => renderAnnotatedImageCanvas(fakeImage(0, 0), [])).toThrow(/intrinsic size/);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    expect(() => renderAnnotatedImageCanvas(fakeImage(), [])).toThrow(/2d canvas context/);
  });
});

describe("exportAnnotatedImage", () => {
  it("loads the source, composites onto a canvas and hands the type and quality to toBlob", async () => {
    FakeImage.instances = [];
    vi.stubGlobal("Image", FakeImage);
    const calls: Call[] = [];
    withCanvasContext(calls);
    const toBlob = vi
      .spyOn(HTMLCanvasElement.prototype, "toBlob")
      .mockImplementation((callback: BlobCallback, type?: string) => {
        callback(new Blob(["x"], { type: type ?? "image/png" }));
      });
    const blob = await exportAnnotatedImage("blob:image", [rect()], {
      crossOrigin: "anonymous",
      type: "image/jpeg",
      quality: 0.8,
    });
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe("image/jpeg");
    expect(FakeImage.instances).toHaveLength(1);
    expect(FakeImage.instances[0].src).toBe("blob:image");
    expect(FakeImage.instances[0].crossOrigin).toBe("anonymous");
    expect(toBlob).toHaveBeenCalledTimes(1);
    expect(toBlob.mock.calls[0][1]).toBe("image/jpeg");
    expect(toBlob.mock.calls[0][2]).toBe(0.8);
    expect(calls[0]).toMatchObject({ name: "drawImage", args: [FakeImage.instances[0], 0, 0, 320, 200] });
  });

  it("rejects when the image errors, toBlob yields null, or Image is missing", async () => {
    vi.stubGlobal("Image", FailingImage);
    await expect(exportAnnotatedImage("blob:bad", [])).rejects.toThrow(/failed to load/);

    vi.stubGlobal("Image", FakeImage);
    const calls: Call[] = [];
    withCanvasContext(calls);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((callback: BlobCallback) => {
      callback(null);
    });
    await expect(exportAnnotatedImage("blob:image", [])).rejects.toThrow(/returned null/);

    vi.stubGlobal("Image", undefined);
    await expect(exportAnnotatedImage("blob:image", [])).rejects.toThrow(/Image is unavailable/);
  });
});
