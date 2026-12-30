import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { compile } from "sass";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createApp, defineComponent, h, nextTick, ref } from "vue";

import HkImageAnnotator, { annotationColorSwatch } from "./HkImageAnnotator";
import type {
  HkImageAnnotationShape,
  HkImageAnnotationTool,
} from "./imageAnnotationGeometry";

/**
 * Claims and the mutations each pins (PR body mutation table):
 *  - pointer coordinates map through the rendered rect: MUT:annotation-rect-scale
 *    (ignore the rect ratio and always divide by zoom) reddens "maps a scaled
 *    and offset canvas back into image pixels";
 *  - a draft shorter than the screen-pixel threshold is discarded:
 *    MUT:annotation-min-draw (drop the renderable check) reddens "discards a
 *    draft shorter than the minimum";
 *  - a gesture pushes one history entry: MUT:annotation-move-history (skip
 *    pushPast in the move branch) reddens "moves a shape, then undoes and
 *    redoes".
 */
const here = dirname(fileURLToPath(import.meta.url));
const mounted: ReturnType<typeof createApp>[] = [];
const containers: HTMLElement[] = [];

afterEach(() => {
  for (const app of mounted.splice(0)) app.unmount();
  for (const el of containers.splice(0)) el.remove();
});

interface MountOptions {
  width?: number;
  height?: number;
  zoom?: number;
  tool?: HkImageAnnotationTool;
  readonly?: boolean;
  shapes?: HkImageAnnotationShape[];
  /** Counts every update:modelValue the component emits. */
  updates?: { count: number };
}

function mountAnnotator(options: MountOptions = {}) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);
  const shapes = ref<HkImageAnnotationShape[]>(
    options.shapes ? options.shapes.map((shape) => ({ ...shape })) : [],
  );
  const tool = ref<HkImageAnnotationTool>(options.tool ?? "rect");
  const selected: Array<string | null> = [];
  const annot = ref<unknown>(null);
  const Host = defineComponent({
    setup() {
      return () =>
        h(HkImageAnnotator, {
          ref: annot,
          width: options.width ?? 400,
          height: options.height ?? 300,
          zoom: options.zoom ?? 1,
          tool: tool.value,
          modelValue: shapes.value,
          readonly: options.readonly ?? false,
          "onUpdate:modelValue": (next: HkImageAnnotationShape[]) => {
            if (options.updates) options.updates.count += 1;
            shapes.value = next;
          },
          onSelect: (id: string | null) => {
            selected.push(id);
          },
        });
    },
  });
  const app = createApp(Host);
  mounted.push(app);
  app.mount(container);
  const svg = () =>
    container.querySelector<SVGSVGElement>("svg.hk-image-annotator") as SVGSVGElement;
  return {
    container,
    shapes,
    tool,
    selected,
    svg,
    annot: () => annot.value as {
      undo: () => boolean;
      redo: () => boolean;
      deleteSelected: () => boolean;
      setSelectedColor: (color: string) => boolean;
      clearSelection: () => void;
      canUndo: boolean;
      canRedo: boolean;
    },
  };
}

function pEvent(type: string, id: number, x: number, y: number, extra: PointerEventInit = {}): PointerEvent {
  return new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    pointerId: id,
    pointerType: "mouse",
    button: 0,
    clientX: x,
    clientY: y,
    ...extra,
  });
}

function drag(target: EventTarget, from: [number, number], to: [number, number], id = 1) {
  target.dispatchEvent(pEvent("pointerdown", id, from[0], from[1]));
  target.dispatchEvent(pEvent("pointermove", id, to[0], to[1]));
  target.dispatchEvent(pEvent("pointerup", id, to[0], to[1]));
}

const baseRect: HkImageAnnotationShape = {
  id: "s1",
  kind: "rect",
  x: 10,
  y: 20,
  width: 50,
  height: 50,
  color: "#e11d48",
  strokeWidth: 3,
};

const baseArrow: HkImageAnnotationShape = {
  id: "a1",
  kind: "arrow",
  x1: 10,
  y1: 10,
  x2: 100,
  y2: 50,
  color: "#e11d48",
  strokeWidth: 3,
};

describe("HkImageAnnotator drawing", () => {
  it("draws a rectangle in image pixels and renders it with an annotation id", async () => {
    const s = mountAnnotator({ tool: "rect" });
    s.svg().dispatchEvent(pEvent("pointerdown", 1, 10, 20));
    s.svg().dispatchEvent(pEvent("pointermove", 1, 110, 80));
    await nextTick();
    expect(s.svg().querySelector(".hk-image-annotator-shape.is-draft")).not.toBeNull();
    s.svg().dispatchEvent(pEvent("pointerup", 1, 110, 80));
    await nextTick();
    expect(s.shapes.value).toHaveLength(1);
    const shape = s.shapes.value[0];
    expect(shape).toMatchObject({
      kind: "rect",
      x: 10,
      y: 20,
      width: 100,
      height: 60,
      color: "#e11d48",
      strokeWidth: 3,
    });
    const node = s.svg().querySelector('[data-annotation-id="' + shape.id + '"]');
    expect(node).not.toBeNull();
    expect(node?.getAttribute("data-kind")).toBe("rect");
    expect(s.selected.at(-1)).toBe(shape.id);
  });

  it("draws an ellipse and an arrow, with an arrowhead polygon", async () => {
    const s = mountAnnotator({ tool: "ellipse" });
    drag(s.svg(), [20, 30], [60, 70]);
    await nextTick();
    s.tool.value = "arrow";
    await nextTick();
    drag(s.svg(), [10, 10], [110, 60]);
    await nextTick();
    expect(s.shapes.value.map((shape) => shape.kind)).toEqual(["ellipse", "arrow"]);
    expect(s.shapes.value[0]).toMatchObject({ x: 20, y: 30, width: 40, height: 40 });
    expect(s.shapes.value[1]).toMatchObject({ x1: 10, y1: 10, x2: 110, y2: 60 });
    expect(s.svg().querySelector(".hk-image-annotator-shape[data-kind=arrow] polygon")).not.toBeNull();
    expect(s.svg().querySelector(".hk-image-annotator-shape[data-kind=ellipse] ellipse")).not.toBeNull();
  });

  it("discards a draft shorter than the minimum", async () => {
    const s = mountAnnotator({ tool: "rect" });
    drag(s.svg(), [10, 10], [11, 11]);
    await nextTick();
    expect(s.shapes.value).toEqual([]);
  });

  it("cancels a draft on Escape and on a tool change", async () => {
    const s = mountAnnotator({ tool: "rect" });
    s.svg().dispatchEvent(pEvent("pointerdown", 1, 10, 10));
    s.svg().dispatchEvent(pEvent("pointermove", 1, 100, 100));
    await nextTick();
    expect(s.svg().querySelector(".is-draft")).not.toBeNull();
    s.svg().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await nextTick();
    expect(s.svg().querySelector(".is-draft")).toBeNull();
    s.svg().dispatchEvent(pEvent("pointerup", 1, 100, 100));
    await nextTick();
    expect(s.shapes.value).toEqual([]);

    s.svg().dispatchEvent(pEvent("pointerdown", 2, 10, 10));
    s.svg().dispatchEvent(pEvent("pointermove", 2, 90, 90));
    await nextTick();
    s.tool.value = "select";
    await nextTick();
    expect(s.svg().querySelector(".is-draft")).toBeNull();
    s.svg().dispatchEvent(pEvent("pointerup", 2, 90, 90));
    await nextTick();
    expect(s.shapes.value).toEqual([]);
  });

  it("maps a scaled and offset canvas back into image pixels", async () => {
    const s = mountAnnotator({ tool: "rect", width: 400, height: 300, zoom: 1 });
    s.svg().getBoundingClientRect = () =>
      ({ left: 50, top: 30, right: 850, bottom: 630, width: 800, height: 600, x: 50, y: 30, toJSON: () => ({}) }) as DOMRect;
    drag(s.svg(), [70, 70], [170, 130]);
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 10, y: 20, width: 50, height: 30 });
  });

  it("converts screen reference lengths through the zoom", async () => {
    const s = mountAnnotator({ tool: "rect", width: 400, height: 300, zoom: 2 });
    drag(s.svg(), [20, 40], [220, 140]);
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({
      x: 10,
      y: 20,
      width: 100,
      height: 50,
      strokeWidth: 1.5,
    });
    expect(s.selected.at(-1)).toBe(s.shapes.value[0].id);
  });

  // The minimum draft size follows the zoom: four SCREEN pixels —
  // MUT:annotation-min-zoom (pin it to four image pixels) reddens this case.
  it("accepts a draft whose screen drag exceeds four pixels at high zoom", async () => {
    const s = mountAnnotator({ tool: "rect", width: 400, height: 300, zoom: 2 });
    drag(s.svg(), [20, 20], [26, 26]);
    await nextTick();
    expect(s.shapes.value).toHaveLength(1);
    expect(s.shapes.value[0]).toMatchObject({ width: 3, height: 3 });
  });

  // Handles stay ten SCREEN pixels — MUT:annotation-handle-zoom (pin the
  // size, drop the zoom divisor) reddens this case.
  it("keeps selection handles at ten screen pixels regardless of zoom", async () => {
    const s = mountAnnotator({ tool: "select", zoom: 2, shapes: [baseRect] });
    const node = s.svg().querySelector('[data-annotation-id="s1"]')!;
    node.dispatchEvent(pEvent("pointerdown", 1, 10, 20));
    node.dispatchEvent(pEvent("pointerup", 1, 10, 20));
    await nextTick();
    expect(s.svg().querySelector('[data-handle="se"]')?.getAttribute("width")).toBe("5");
  });

  it("clamps pointer coordinates to the image rectangle", async () => {
    const s = mountAnnotator({ tool: "rect" });
    drag(s.svg(), [-100, -100], [900, 900]);
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 0, y: 0, width: 400, height: 300 });
  });

  it("ignores non-primary mouse buttons and does nothing while readonly", async () => {
    const s = mountAnnotator({ tool: "rect" });
    s.svg().dispatchEvent(pEvent("pointerdown", 1, 10, 10, { button: 2 }));
    s.svg().dispatchEvent(pEvent("pointermove", 1, 100, 100));
    s.svg().dispatchEvent(pEvent("pointerup", 1, 100, 100));
    await nextTick();
    expect(s.shapes.value).toEqual([]);

    // The readonly guard must hold on the SHAPE node itself —
    // MUT:annotation-readonly-guard (drop the pointer guard) reddens this
    // case; the class is what keeps the pointer off the picture —
    // MUT:annotation-readonly-class (drop is-readonly) reddens it too.
    const ro = mountAnnotator({ tool: "select", readonly: true, shapes: [baseRect] });
    expect(ro.svg().getAttribute("class")).toContain("is-readonly");
    // Every explicit pointer-events below the root must be switched off too —
    // an inherited none loses to a child's own value (MUT:annotation-readonly-subtree:
    // drop the descendant rule) reddens this case.
    const sheet = readFileSync(join(here, "HkImageAnnotator.scss"), "utf-8");
    const readonlyBlock = sheet.match(/&\.is-readonly\s*{[\s\S]*?\n  \}/)?.[0] ?? "";
    expect(readonlyBlock).toContain("pointer-events: none !important;");
    expect(readonlyBlock).toContain("cursor: default;");
    const roNode = ro.svg().querySelector('[data-annotation-id="s1"]')!;
    roNode.dispatchEvent(pEvent("pointerdown", 1, 30, 40));
    ro.svg().dispatchEvent(pEvent("pointermove", 1, 60, 70));
    ro.svg().dispatchEvent(pEvent("pointerup", 1, 60, 70));
    ro.svg().dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true, cancelable: true }));
    await nextTick();
    expect(ro.shapes.value).toEqual([baseRect]);
    expect(ro.annot().canUndo).toBe(false);
    expect(ro.svg().querySelector("[data-handle]")).toBeNull();
    expect(ro.svg().hasAttribute("tabindex")).toBe(false);
  });
});

describe("HkImageAnnotator select tool and the viewer pass-through", () => {
  it("hands the empty picture back to the viewer under the select tool only", async () => {
    const sel = mountAnnotator({ tool: "select" });
    const hit = sel.svg().querySelector(".hk-image-annotator-hit")!;
    expect(hit.hasAttribute("data-hk-viewer-pan")).toBe(true);
    // The press is left to the viewer: not cancelled, not captured —
    // MUT:hit-pan-capture (capture or preventDefault on the empty press)
    // reddens both lines and the picture stops following the hand.
    const capture = vi.fn();
    Object.defineProperty(sel.svg(), "setPointerCapture", { configurable: true, value: capture });
    const press = pEvent("pointerdown", 1, 200, 150);
    hit.dispatchEvent(press);
    await nextTick();
    expect(press.defaultPrevented).toBe(false);
    expect(capture).not.toHaveBeenCalled();

    // A drawing tool owns the whole surface instead — MUT:hit-pan-draw
    // (mark the hit rect under `rect` too) reddens this line: the viewer
    // would pan under every stroke.
    const draw = mountAnnotator({ tool: "rect" });
    expect(draw.svg().querySelector(".hk-image-annotator-hit")!.hasAttribute("data-hk-viewer-pan")).toBe(false);
    // So does a readonly overlay, which offers no pointer at all.
    const ro = mountAnnotator({ tool: "select", readonly: true });
    expect(ro.svg().querySelector(".hk-image-annotator-hit")!.hasAttribute("data-hk-viewer-pan")).toBe(false);
  });

  it("lets the select cursor come from the viewer (inherit), never a flat default", () => {
    // MUT:hit-select-cursor — reverting the select rule to `cursor: default`
    // reddens this sheet pin: the hand over empty space must read as the
    // viewer's own grab / grabbing / zoom-in.
    const sheet = readFileSync(join(here, "HkImageAnnotator.scss"), "utf-8");
    const selectBlock = sheet.match(/&\.is-select\s*{[\s\S]*?\n  \}/)?.[0] ?? "";
    expect(selectBlock).toContain("cursor: inherit;");
    expect(selectBlock).not.toContain("cursor: default;");
    // A shape is the consumer's gesture (it moves, it never pans), so it
    // says `move` over the inherited hand — MUT:hit-shape-cursor (drop
    // the shape rule) reddens this pin: the hand would read over a shape.
    const shapeBlock = sheet.match(/&\.is-select \.hk-image-annotator-shape\s*{[^}]*}/)?.[0] ?? "";
    expect(shapeBlock).toContain("cursor: move;");
  });
});

describe("HkImageAnnotator selection, history and editing", () => {
  it("moves a shape, then undoes and redoes, preserving its note", async () => {
    const withNote = { ...baseRect, note: "keep me" };
    const s = mountAnnotator({ tool: "select", shapes: [withNote] });
    const shapeNode = s.svg().querySelector('[data-annotation-id="s1"]')!;
    shapeNode.dispatchEvent(pEvent("pointerdown", 1, 10, 20));
    s.svg().dispatchEvent(pEvent("pointermove", 1, 25, 35));
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 25, y: 35, note: "keep me" });
    s.svg().dispatchEvent(pEvent("pointerup", 1, 25, 35));
    await nextTick();
    expect(s.selected).toContain("s1");
    expect(s.annot().canUndo).toBe(true);

    s.annot().undo();
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 10, y: 20, note: "keep me" });
    expect(s.annot().canRedo).toBe(true);
    s.annot().redo();
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 25, y: 35, note: "keep me" });
    expect(withNote.x).toBe(10);
  });

  it("supports keyboard undo, redo, delete and escape on a focused canvas", async () => {
    const s = mountAnnotator({ tool: "select", shapes: [baseRect] });
    const node = s.svg().querySelector('[data-annotation-id="s1"]')!;
    node.dispatchEvent(pEvent("pointerdown", 1, 10, 20));
    s.svg().dispatchEvent(pEvent("pointermove", 1, 30, 40));
    s.svg().dispatchEvent(pEvent("pointerup", 1, 30, 40));
    await nextTick();
    s.svg().dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true, cancelable: true }));
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 10, y: 20 });
    s.svg().dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true }));
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 30, y: 40 });
    s.svg().dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true, cancelable: true }));
    await nextTick();
    expect(s.shapes.value).toEqual([]);
    expect(s.selected.at(-1)).toBeNull();
    s.svg().dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true, cancelable: true }));
    await nextTick();
    expect(s.shapes.value).toHaveLength(1);
    s.svg().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await nextTick();
    expect(s.selected.at(-1)).toBeNull();
  });

  // A new stroke after an undo retires the redo stack —
  // MUT:annotation-redo-reset (stop clearing future) reddens this case.
  it("retires the redo stack when a new shape is drawn after an undo", async () => {
    const s = mountAnnotator({ tool: "rect" });
    drag(s.svg(), [10, 10], [110, 110]);
    await nextTick();
    s.tool.value = "select";
    await nextTick();
    s.annot().undo();
    await nextTick();
    expect(s.annot().canRedo).toBe(true);
    s.tool.value = "rect";
    await nextTick();
    drag(s.svg(), [20, 20], [120, 120]);
    await nextTick();
    expect(s.annot().canRedo).toBe(false);
    expect(s.annot().redo()).toBe(false);
    expect(s.shapes.value).toHaveLength(1);
    expect(s.shapes.value[0]).toMatchObject({ x: 20, y: 20 });
  });

  // History keeps the last fifty snapshots —
  // MUT:annotation-history-cap (drop the cap) reddens this case.
  it("caps undo history at fifty entries", async () => {
    const s = mountAnnotator({ tool: "rect" });
    for (let i = 0; i < 51; i += 1) {
      drag(s.svg(), [10 + i, 10], [60 + i, 60], 1 + i);
      await nextTick();
    }
    expect(s.shapes.value).toHaveLength(51);
    let undones = 0;
    while (s.annot().undo()) {
      undones += 1;
      await nextTick();
    }
    expect(undones).toBe(50);
    expect(s.shapes.value).toHaveLength(1);
  });

  // Ctrl+Y is the documented redo alias —
  // MUT:annotation-ctrl-y (drop the branch) reddens this case.
  it("redoes with the bare Ctrl+Y alias", async () => {
    const s = mountAnnotator({ tool: "select", shapes: [baseRect] });
    const node = s.svg().querySelector('[data-annotation-id="s1"]')!;
    node.dispatchEvent(pEvent("pointerdown", 1, 10, 20));
    s.svg().dispatchEvent(pEvent("pointermove", 1, 30, 40));
    s.svg().dispatchEvent(pEvent("pointerup", 1, 30, 40));
    await nextTick();
    s.svg().dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true, cancelable: true }));
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 10, y: 20 });
    s.svg().dispatchEvent(new KeyboardEvent("keydown", { key: "y", ctrlKey: true, bubbles: true, cancelable: true }));
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 30, y: 40 });
  });

  it("resizes a selected box from its corner handle", async () => {
    const s = mountAnnotator({ tool: "select", shapes: [baseRect] });
    const node = s.svg().querySelector('[data-annotation-id="s1"]')!;
    node.dispatchEvent(pEvent("pointerdown", 1, 10, 20));
    node.dispatchEvent(pEvent("pointerup", 1, 10, 20));
    await nextTick();
    const handle = s.svg().querySelector('[data-handle="se"]')!;
    expect(handle).not.toBeNull();
    handle.dispatchEvent(pEvent("pointerdown", 1, 60, 70));
    s.svg().dispatchEvent(pEvent("pointermove", 1, 100, 120));
    s.svg().dispatchEvent(pEvent("pointerup", 1, 100, 120));
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 10, y: 20, width: 90, height: 100 });
    s.annot().undo();
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 10, y: 20, width: 50, height: 50 });
  });

  it("resizes an arrow from its endpoint handles", async () => {
    const s = mountAnnotator({ tool: "select", shapes: [baseArrow] });
    const node = s.svg().querySelector('[data-annotation-id="a1"]')!;
    node.dispatchEvent(pEvent("pointerdown", 1, 10, 10));
    node.dispatchEvent(pEvent("pointerup", 1, 10, 10));
    await nextTick();
    const handles = s.svg().querySelectorAll("[data-handle]");
    expect(handles).toHaveLength(2);
    const end = s.svg().querySelector('[data-handle="end"]')!;
    end.dispatchEvent(pEvent("pointerdown", 1, 100, 50));
    s.svg().dispatchEvent(pEvent("pointermove", 1, 150, 80));
    s.svg().dispatchEvent(pEvent("pointerup", 1, 150, 80));
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x1: 10, y1: 10, x2: 150, y2: 80 });
  });

  it("selects on shape press and deselects on empty-canvas press", async () => {
    const s = mountAnnotator({ tool: "select", shapes: [baseRect] });
    const node = s.svg().querySelector('[data-annotation-id="s1"]')!;
    node.dispatchEvent(pEvent("pointerdown", 1, 10, 20));
    node.dispatchEvent(pEvent("pointerup", 1, 10, 20));
    await nextTick();
    expect(s.selected.at(-1)).toBe("s1");
    s.svg().dispatchEvent(pEvent("pointerdown", 2, 300, 250));
    s.svg().dispatchEvent(pEvent("pointerup", 2, 250, 250));
    await nextTick();
    expect(s.selected.at(-1)).toBeNull();
    expect(s.svg().querySelector("[data-handle]")).toBeNull();
  });

  it("reverts an in-flight move on pointercancel and discards a cancelled draft", async () => {
    const s = mountAnnotator({ tool: "select", shapes: [baseRect] });
    const node = s.svg().querySelector('[data-annotation-id="s1"]')!;
    node.dispatchEvent(pEvent("pointerdown", 1, 10, 20));
    s.svg().dispatchEvent(pEvent("pointermove", 1, 30, 40));
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 30, y: 40 });
    s.svg().dispatchEvent(pEvent("pointercancel", 1, 30, 40));
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 10, y: 20 });
    expect(s.annot().canUndo).toBe(false);

    s.tool.value = "rect";
    await nextTick();
    s.svg().dispatchEvent(pEvent("pointerdown", 3, 50, 50));
    s.svg().dispatchEvent(pEvent("pointermove", 3, 150, 150));
    await nextTick();
    expect(s.svg().querySelector(".is-draft")).not.toBeNull();
    s.svg().dispatchEvent(pEvent("pointercancel", 3, 150, 150));
    await nextTick();
    expect(s.shapes.value).toHaveLength(1);
    expect(s.svg().querySelector(".is-draft")).toBeNull();
  });

  it("deletes the selected shape through the exposed method", async () => {
    const s = mountAnnotator({ tool: "select", shapes: [baseRect] });
    const node = s.svg().querySelector('[data-annotation-id="s1"]')!;
    node.dispatchEvent(pEvent("pointerdown", 1, 10, 20));
    node.dispatchEvent(pEvent("pointerup", 1, 10, 20));
    await nextTick();
    expect(s.annot().deleteSelected()).toBe(true);
    await nextTick();
    expect(s.shapes.value).toEqual([]);
    expect(s.annot().deleteSelected()).toBe(false);
  });

  // The recolour half of a host's colour picker (user direction 2026-12-30:
  // red / green / blue / yellow / black / white). MUT:annotation-recolor
  // (leave the shape's colour) reddens the first case;
  // MUT:annotation-recolor-history (skip pushPast) reddens its undo;
  // MUT:annotation-recolor-noop (push history for an unchanged colour)
  // reddens the no-op case; MUT:annotation-recolor-unselected (recolour the
  // first shape instead of the selection) reddens the last;
  // MUT:annotation-recolor-gesture (drop the in-flight guard) reddens the
  // gesture case below.
  it("recolours the selected shape as one undo step and leaves history alone otherwise", async () => {
    const other: HkImageAnnotationShape = { ...baseArrow, id: "a1" };
    const s = mountAnnotator({ tool: "select", shapes: [baseRect, other] });
    expect(s.annot().setSelectedColor("#2563eb")).toBe(false);
    expect(s.annot().canUndo).toBe(false);

    const node = s.svg().querySelector('[data-annotation-id="s1"]')!;
    node.dispatchEvent(pEvent("pointerdown", 1, 10, 20));
    node.dispatchEvent(pEvent("pointerup", 1, 10, 20));
    await nextTick();
    expect(s.annot().setSelectedColor("#e11d48")).toBe(false);
    expect(s.annot().canUndo).toBe(false);

    expect(s.annot().setSelectedColor("#2563eb")).toBe(true);
    await nextTick();
    expect(s.shapes.value[0].color).toBe("#2563eb");
    expect(s.shapes.value[1]).toEqual(other);
    expect(s.annot().canUndo).toBe(true);
    expect(s.annot().undo()).toBe(true);
    await nextTick();
    expect(s.shapes.value[0].color).toBe("#e11d48");

    expect(s.annot().redo()).toBe(true);
    await nextTick();
    expect(s.shapes.value[0].color).toBe("#2563eb");
  });

  it("refuses to recolour underneath an in-flight gesture and leaves history alone", async () => {
    // A move gesture emits its live frame every pointermove; a recolour
    // on that frame would push an uncommitted shape into history and be
    // clobbered by the release. The keyboard path waits the same way.
    // MUT:annotation-recolor-gesture (drop the guard) reddens every line.
    const s = mountAnnotator({ tool: "select", shapes: [baseRect] });
    const node = s.svg().querySelector('[data-annotation-id="s1"]')!;
    node.dispatchEvent(pEvent("pointerdown", 1, 10, 20));
    s.svg().dispatchEvent(pEvent("pointermove", 1, 30, 40));
    expect(s.annot().setSelectedColor("#2563eb")).toBe(false);
    expect(s.annot().canUndo).toBe(false);
    s.svg().dispatchEvent(pEvent("pointerup", 1, 30, 40));
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 30, y: 40, color: "#e11d48" });
    expect(s.annot().canUndo).toBe(true);
  });

  it("refuses to recolour underneath an in-flight drawing draft", async () => {
    // A drawing tool's drag keeps a DRAFT, not a gesture, until the release
    // commits it — and the selection SURVIVES the tool switch (the tool
    // watcher only abandons gestures; nothing clears the selection on a
    // drawing press), so a recolour during the draft would repaint the
    // previously selected shape under the user's hand.
    // MUT:annotation-recolor-draft (`if (gesture) return false` only —
    // the draft half dropped) reddens the first assertion.
    const s = mountAnnotator({ tool: "select", shapes: [baseRect] });
    const node = s.svg().querySelector('[data-annotation-id="s1"]')!;
    node.dispatchEvent(pEvent("pointerdown", 1, 10, 20));
    node.dispatchEvent(pEvent("pointerup", 1, 10, 20));
    await nextTick();
    s.tool.value = "rect";
    await nextTick();
    s.svg().dispatchEvent(pEvent("pointerdown", 1, 200, 200));
    await nextTick();
    s.svg().dispatchEvent(pEvent("pointermove", 1, 260, 260));
    await nextTick();
    expect(s.svg().querySelector(".is-draft")).not.toBeNull();
    expect(s.annot().setSelectedColor("#2563eb")).toBe(false);
    expect(s.annot().canUndo).toBe(false);
    s.svg().dispatchEvent(pEvent("pointerup", 1, 260, 260));
    await nextTick();
    expect(s.shapes.value).toHaveLength(2);
    expect(s.shapes.value[0]).toMatchObject({ color: "#e11d48" });
  });

  // The picker swatch is a host-facing building block; its class carries
  // the geometry. Pinned on the COMPILED sheet because Vitest stubs CSS —
  // a renamed class left every DOM test green (review R2 extra mutation).
  // MUT:annotation-swatch-class (rename the VNode's class or the sheet's
  // selector) reddens this case.
  it("renders a picker swatch whose class the compiled sheet styles", () => {
    const sheet = compile(resolve(here, "HkImageAnnotator.scss"), { style: "expanded" }).css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(sheet).toMatch(/\.hk-annotation-swatch\s*\{[^}]*background: var\(--hk-swatch, transparent\)/);
    const root = document.createElement("div");
    document.body.appendChild(root);
    containers.push(root);
    const app = createApp({ render: () => annotationColorSwatch("#2563eb") });
    mounted.push(app);
    app.mount(root);
    const el = root.querySelector<HTMLElement>(".hk-annotation-swatch");
    expect(el, "the VNode wears the class the sheet styles").not.toBeNull();
    expect(el!.style.getPropertyValue("--hk-swatch")).toBe("#2563eb");
    expect(el!.getAttribute("aria-hidden")).toBe("true");
  });

  // A tool change or Escape in the middle of a move puts the shape back —
  // MUT:annotation-abandon (make abandonGesture a no-op) reddens both.
  it("abandons an in-flight move on a tool change and on Escape", async () => {
    const s = mountAnnotator({ tool: "select", shapes: [baseRect] });
    const node = s.svg().querySelector('[data-annotation-id="s1"]')!;
    node.dispatchEvent(pEvent("pointerdown", 1, 10, 20));
    s.svg().dispatchEvent(pEvent("pointermove", 1, 40, 50));
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 40, y: 50 });
    s.tool.value = "rect";
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 10, y: 20 });
    expect(s.annot().canUndo).toBe(false);
    s.svg().dispatchEvent(pEvent("pointerup", 1, 40, 50));
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 10, y: 20 });

    s.tool.value = "select";
    await nextTick();
    node.dispatchEvent(pEvent("pointerdown", 2, 10, 20));
    s.svg().dispatchEvent(pEvent("pointermove", 2, 60, 70));
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 60, y: 70 });
    s.svg().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 10, y: 20 });
    expect(s.annot().canUndo).toBe(false);
  });

  // A press that only selects emits nothing, and a drag that returns to its
  // start commits nothing on release — the live preview moves during the
  // drag, but the release re-emits no unchanged shape and pushes no history.
  // MUT:annotation-noop-emit (re-emit on every pointerup) reddens this.
  it("emits no model update for a press or a drag that moves nothing", async () => {
    const updates = { count: 0 };
    const s = mountAnnotator({ tool: "select", shapes: [baseRect], updates });
    const node = s.svg().querySelector('[data-annotation-id="s1"]')!;
    node.dispatchEvent(pEvent("pointerdown", 1, 10, 20));
    node.dispatchEvent(pEvent("pointerup", 1, 10, 20));
    await nextTick();
    expect(s.selected.at(-1)).toBe("s1");
    // Sampled right after the very first press: a liveShape that starts
    // empty would emit once here and slip into the baseline below —
    // MUT:annotation-live-init (initialise liveShape to null) reddens this.
    expect(updates.count).toBe(0);
    node.dispatchEvent(pEvent("pointerdown", 2, 10, 20));
    s.svg().dispatchEvent(pEvent("pointermove", 2, 50, 60));
    s.svg().dispatchEvent(pEvent("pointermove", 2, 10, 20));
    await nextTick();
    const beforeRelease = updates.count;
    expect(beforeRelease).toBeGreaterThan(0);
    s.svg().dispatchEvent(pEvent("pointerup", 2, 10, 20));
    await nextTick();
    expect(updates.count).toBe(beforeRelease);
    expect(s.annot().canUndo).toBe(false);

    // The same contract through a corner handle: a pure press on the handle
    // re-emits nothing (the resize branch's liveShape starts at the shape).
    const handle = s.svg().querySelector('[data-handle="se"]')!;
    handle.dispatchEvent(pEvent("pointerdown", 3, 60, 70));
    handle.dispatchEvent(pEvent("pointerup", 3, 60, 70));
    await nextTick();
    expect(updates.count).toBe(beforeRelease);
    expect(s.annot().canUndo).toBe(false);
  });

  // History and deletion wait while a draft is in flight —
  // MUT:annotation-draft-guard (drop the draft guard) reddens this case.
  it("does not undo or delete underneath an in-flight draft", async () => {
    const s = mountAnnotator({ tool: "rect" });
    drag(s.svg(), [10, 10], [110, 110]);
    await nextTick();
    s.svg().dispatchEvent(pEvent("pointerdown", 2, 20, 20));
    s.svg().dispatchEvent(pEvent("pointermove", 2, 120, 120));
    await nextTick();
    s.svg().dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true, cancelable: true }));
    await nextTick();
    expect(s.shapes.value).toHaveLength(1);
    expect(s.annot().canUndo).toBe(true);
    s.svg().dispatchEvent(pEvent("pointerup", 2, 120, 120));
    await nextTick();
    expect(s.shapes.value).toHaveLength(2);
  });

  // A drag that leaves and comes back settles on its start: the release
  // commits the final shape even when the preview showed something else —
  // MUT:annotation-release-settle (drop the liveShape comparison) reddens this.
  it("settles a move that returns to its start instead of freezing on the last frame", async () => {
    const updates = { count: 0 };
    const s = mountAnnotator({ tool: "select", shapes: [baseRect], updates });
    const node = s.svg().querySelector('[data-annotation-id="s1"]')!;
    node.dispatchEvent(pEvent("pointerdown", 1, 10, 20));
    s.svg().dispatchEvent(pEvent("pointermove", 1, 40, 50));
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 40, y: 50 });
    s.svg().dispatchEvent(pEvent("pointerup", 1, 10, 20));
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 10, y: 20 });
    expect(s.annot().canUndo).toBe(false);

    // The same path through a corner handle: back to the original box.
    node.dispatchEvent(pEvent("pointerdown", 2, 60, 70));
    node.dispatchEvent(pEvent("pointerup", 2, 60, 70));
    await nextTick();
    const handle = s.svg().querySelector('[data-handle="se"]')!;
    handle.dispatchEvent(pEvent("pointerdown", 3, 60, 70));
    s.svg().dispatchEvent(pEvent("pointermove", 3, 100, 120));
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ width: 90, height: 100 });
    s.svg().dispatchEvent(pEvent("pointerup", 3, 60, 70));
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ width: 50, height: 50 });
    expect(s.annot().canUndo).toBe(false);
  });

  // Delete and undo wait while a move/resize gesture is in flight, not only
  // during a draft — MUT:annotation-gesture-guard (revert to the draft-only
  // guard) reddens this case.
  it("does not delete or undo underneath an in-flight gesture", async () => {
    const s = mountAnnotator({ tool: "select", shapes: [baseRect] });
    const node = s.svg().querySelector('[data-annotation-id="s1"]')!;
    node.dispatchEvent(pEvent("pointerdown", 1, 10, 20));
    s.svg().dispatchEvent(pEvent("pointermove", 1, 30, 50));
    await nextTick();
    s.svg().dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true, cancelable: true }));
    // Observed BEFORE the release: an ungated delete empties the model here
    // and the next pointer frame resurrects the shape, so the final state
    // alone cannot tell the two apart.
    await nextTick();
    expect(s.shapes.value).toHaveLength(1);
    expect(s.annot().canUndo).toBe(false);
    s.svg().dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true, cancelable: true }));
    await nextTick();
    expect(s.shapes.value).toHaveLength(1);
    expect(s.annot().canUndo).toBe(false);
    s.svg().dispatchEvent(pEvent("pointermove", 1, 50, 60));
    s.svg().dispatchEvent(pEvent("pointerup", 1, 50, 60));
    await nextTick();
    expect(s.shapes.value[0]).toMatchObject({ x: 50, y: 60 });
    expect(s.annot().canUndo).toBe(true);
  });

  // The annotator flags the root while handles are showing, so a sibling
  // marker layer can yield the corner hit to the handles —
  // MUT:annotator-has-selection (drop the class) reddens this case.
  it("flags the root while a selection shows handles", async () => {
    const s = mountAnnotator({ tool: "select", shapes: [baseRect] });
    expect(s.svg().classList.contains("is-selecting")).toBe(false);
    const node = s.svg().querySelector('[data-annotation-id="s1"]')!;
    node.dispatchEvent(pEvent("pointerdown", 1, 10, 20));
    node.dispatchEvent(pEvent("pointerup", 1, 10, 20));
    await nextTick();
    expect(s.svg().classList.contains("is-selecting")).toBe(true);
    s.svg().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await nextTick();
    expect(s.svg().classList.contains("is-selecting")).toBe(false);
  });
});
