import { afterEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h, nextTick, ref } from "vue";

import HkImageAnnotator from "./HkImageAnnotator";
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

    const ro = mountAnnotator({ tool: "select", readonly: true, shapes: [baseRect] });
    ro.svg().dispatchEvent(pEvent("pointerdown", 1, 30, 40));
    ro.svg().dispatchEvent(pEvent("pointermove", 1, 60, 70));
    ro.svg().dispatchEvent(pEvent("pointerup", 1, 60, 70));
    ro.svg().dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true, cancelable: true }));
    await nextTick();
    expect(ro.shapes.value).toEqual([baseRect]);
    expect(ro.svg().querySelector("[data-handle]")).toBeNull();
    expect(ro.svg().hasAttribute("tabindex")).toBe(false);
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
});
