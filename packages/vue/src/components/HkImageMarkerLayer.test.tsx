import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createApp, defineComponent, h, nextTick, ref } from "vue";

import HkImageMarkerLayer from "./HkImageMarkerLayer";
import { annotationBadgeCenter, defaultAnnotationNumberRadius, type HkImageAnnotationShape } from "./imageAnnotationGeometry";

/**
 * Claims and the mutation each pins (PR body mutation table):
 *  - a shape without a note never gets a marker — MUT:marker-note-filter
 *    (drop the note filter) reddens "draws a dot only for shapes with a note";
 *  - the dot stays a constant screen size through zoom —
 *    MUT:marker-dot-zoom (drop the zoom divisor) reddens the same case;
 *  - a vanished or cleared shape closes an open marker (the single close
 *    path — a cleared note reaches it once the host writes it back) —
 *    MUT:marker-vanish-close (drop the shapes watcher) reddens both
 *    "closes when its shape vanishes" and "closes when the note is cleared".
 */
const here = dirname(fileURLToPath(import.meta.url));
const mounted: ReturnType<typeof createApp>[] = [];
const containers: HTMLElement[] = [];

afterEach(() => {
  vi.useRealTimers();
  for (const app of mounted.splice(0)) app.unmount();
  for (const el of containers.splice(0)) el.remove();
  document.body.querySelectorAll(".hk-popover-panel, .hk-popover-scrim, .hk-popover-backdrop").forEach((n) => n.remove());
});

interface MountOptions {
  zoom?: number;
  dotSize?: number;
  maxNoteLength?: number;
  openOnHover?: boolean;
  withEditor?: boolean;
}

function shape(over: Partial<HkImageAnnotationShape> & { id: string }): HkImageAnnotationShape {
  return { kind: "rect", x: 10, y: 20, width: 100, height: 50, color: "#e11d48", strokeWidth: 3, ...over } as HkImageAnnotationShape;
}

function mountLayer(initial: HkImageAnnotationShape[], options: MountOptions = {}) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);
  const shapes = ref<HkImageAnnotationShape[]>(initial.map((s) => ({ ...s })));
  const width = ref(800);
  const height = ref(600);
  const updates: Array<[string, string]> = [];
  const opens: Array<string | null> = [];
  const layer = ref<unknown>(null);
  const Host = defineComponent({
    setup() {
      return () =>
        h(HkImageMarkerLayer, {
          ref: layer,
          width: width.value,
          height: height.value,
          zoom: options.zoom ?? 1,
          dotSize: options.dotSize,
          maxNoteLength: options.maxNoteLength,
          openOnHover: options.openOnHover,
          shapes: shapes.value,
          onUpdate: (id: string, note: string) => {
            updates.push([id, note]);
            shapes.value = shapes.value.map((s) => (s.id === id ? { ...s, note } : s));
          },
          onOpen: (id: string | null) => opens.push(id),
        },
        options.withEditor
          ? {
              editor: ({ note, commit, close }: { note: string; commit: (n: string) => void; close: () => void }) =>
                h("div", { class: "test-editor" }, [
                  h("span", { class: "test-editor-note" }, note),
                  h("button", { class: "test-commit", onClick: () => commit("edited") }),
                  h("button", { class: "test-clear", onClick: () => commit("   ") }),
                  h("button", { class: "test-close", onClick: close }),
                ]),
            }
          : undefined);
    },
  });
  const app = createApp(Host);
  mounted.push(app);
  app.mount(container);
  const dots = () => [...container.querySelectorAll<SVGCircleElement>(".hk-image-marker")];
  const dot = (id: string) => dots().find((d) => d.dataset.markerId === id);
  return {
    container,
    shapes,
    width,
    height,
    updates,
    opens,
    dots,
    dot,
    layer: () => layer.value as { open: (id: string) => void; close: () => void; openId: string | null },
    panel: () => document.querySelector<HTMLElement>(".hk-image-marker-note") as HTMLElement | null,
  };
}

describe("HkImageMarkerLayer rendering", () => {
  it("draws a dot only for shapes with a note, at the exporter's badge point, sized through zoom", () => {
    const s = mountLayer([shape({ id: "a", note: "look here" }), shape({ id: "b" }), shape({ id: "c", note: "   " })], { zoom: 2, dotSize: 14 });
    expect(s.dots().map((d) => d.dataset.markerId)).toEqual(["a"]);
    const r = defaultAnnotationNumberRadius(800, 600);
    const c = annotationBadgeCenter(s.shapes.value[0], 800, 600, r);
    const dot = s.dot("a")!;
    expect(Number(dot.getAttribute("cx"))).toBeCloseTo(c.x, 6);
    expect(Number(dot.getAttribute("cy"))).toBeCloseTo(c.y, 6);
    // 14 screen px at zoom 2 = 7 image px diameter.
    expect(Number(dot.getAttribute("r"))).toBeCloseTo(3.5, 6);
    expect(dot.getAttribute("role")).toBe("button");
    expect(dot.getAttribute("aria-label")).toBe("look here");
    expect(s.container.querySelector("svg")?.getAttribute("role")).toBe("group");
  });

  // The open-state dot also stays a constant screen size through zoom —
  // MUT:marker-open-dot-zoom (pin the open radius in image units) reddens
  // this case; at a fit zoom below one a fixed image-unit radius would
  // SHRINK the dot when it opens.
  it("keeps the open-state dot a constant screen size through zoom", async () => {
    const s = mountLayer([shape({ id: "a", note: "n" })], { zoom: 0.5, dotSize: 14 });
    const closed = Number(s.dot("a")!.getAttribute("r")) * 2 * 0.5;
    s.layer().open("a");
    await nextTick();
    const opened = Number(s.dot("a")!.getAttribute("r")) * 2 * 0.5;
    expect(closed).toBeCloseTo(14, 6);
    expect(opened).toBeCloseTo(18, 6);
    expect(opened).toBeGreaterThan(closed);
    const sheet = document.querySelector(".hk-popover-panel");
    void sheet;
  });

  it("refuses to open a shape without a note", async () => {
    const s = mountLayer([shape({ id: "a" }), shape({ id: "b", note: "m" })]);
    s.layer().open("a");
    await nextTick();
    expect(s.opens).toEqual([]);
    expect(s.panel()).toBeNull();
    s.layer().open("missing");
    await nextTick();
    expect(s.opens).toEqual([]);
  });

  it("follows shape edits: a new note grows a dot, a cleared note drops it", async () => {
    const s = mountLayer([shape({ id: "a" }), shape({ id: "b", note: "keep" })]);
    expect(s.dots().map((d) => d.dataset.markerId)).toEqual(["b"]);
    s.shapes.value = [shape({ id: "a", note: "added" }), shape({ id: "b" })];
    await nextTick();
    expect(s.dots().map((d) => d.dataset.markerId)).toEqual(["a"]);
  });
});

describe("HkImageMarkerLayer open and close", () => {
  it("toggles on click, opens the popover anchored to the dot with the printed number", async () => {
    const s = mountLayer([shape({ id: "a" }), shape({ id: "b", note: "second note" })]);
    const dot = s.dot("b")!;
    dot.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(s.opens).toEqual(["b"]);
    expect(s.dot("b")!.classList.contains("is-open")).toBe(true);
    const panel = s.panel()!;
    expect(panel).not.toBeNull();
    expect(panel.dataset.markerId).toBe("b");
    expect(panel.querySelector(".hk-image-marker-note__index")?.textContent).toBe("2");
    expect(panel.querySelector(".hk-image-marker-note__text")?.textContent).toBe("second note");
    expect(panel.querySelector(".hk-image-marker-note__body")).not.toBeNull();

    s.dot("b")!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(s.opens).toEqual(["b", null]);
    expect(s.panel()).toBeNull();
    expect(s.dot("b")!.classList.contains("is-open")).toBe(false);
  });

  it("opens on Enter and Space and closes on Escape from the dot", async () => {
    const s = mountLayer([shape({ id: "a", note: "n" })]);
    const dot = s.dot("a")!;
    dot.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    await nextTick();
    expect(s.opens).toEqual(["a"]);
    dot.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await nextTick();
    expect(s.opens).toEqual(["a", null]);
    dot.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }));
    await nextTick();
    expect(s.opens).toEqual(["a", null, "a"]);
  });

  it("opens on hover after a delay and cancels when the pointer leaves first", async () => {
    vi.useFakeTimers();
    const s = mountLayer([shape({ id: "a", note: "n" })]);
    const dot = s.dot("a")!;
    dot.dispatchEvent(new MouseEvent("mouseenter"));
    vi.advanceTimersByTime(100);
    expect(s.opens).toEqual([]);
    vi.advanceTimersByTime(100);
    expect(s.opens).toEqual(["a"]);
    s.layer().close();
    await nextTick();
    expect(s.opens.at(-1)).toBeNull();

    // Leaving before the delay cancels the pending open —
    // MUT:marker-hover-cancel (drop onMouseleave) reddens this half.
    const dot2 = s.dot("a")!;
    dot2.dispatchEvent(new MouseEvent("mouseenter"));
    vi.advanceTimersByTime(100);
    dot2.dispatchEvent(new MouseEvent("mouseleave"));
    vi.advanceTimersByTime(200);
    expect(s.opens.at(-1)).toBeNull();
    expect(s.opens).toEqual(["a", null]);

    const quiet = mountLayer([shape({ id: "q", note: "n" })], { openOnHover: false });
    quiet.dot("q")!.dispatchEvent(new MouseEvent("mouseenter"));
    vi.advanceTimersByTime(500);
    expect(quiet.opens).toEqual([]);
    // Leave no fake-timer popover pending for the suites that follow.
    vi.useRealTimers();
    await nextTick();
  });

  it("closes when its shape vanishes or loses its note while open", async () => {
    const s = mountLayer([shape({ id: "a", note: "n" }), shape({ id: "b", note: "m" })]);
    s.layer().open("a");
    await nextTick();
    expect(s.opens).toEqual(["a"]);
    s.shapes.value = [shape({ id: "b", note: "m" })];
    await nextTick();
    expect(s.opens.at(-1)).toBeNull();
    expect(s.panel()).toBeNull();

    s.layer().open("b");
    await nextTick();
    expect(s.opens.at(-1)).toBe("b");
    s.shapes.value = [shape({ id: "b" })];
    await nextTick();
    expect(s.opens.at(-1)).toBeNull();
  });

  // An outside press reaches HkPopover's document shield (its
  // closeOnBackdrop defaults to true) and closes the marker. The shield is
  // the popover's own; this pin guards the wiring — that the layer does
  // not opt out of it.
  it("closes on an outside press through the popover backdrop", async () => {
    const s = mountLayer([shape({ id: "a", note: "n" })]);
    s.layer().open("a");
    await nextTick();
    expect(s.panel()).not.toBeNull();
    document.body.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    document.body.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(s.opens.at(-1)).toBeNull();
    expect(s.panel()).toBeNull();
  });

  it("closes the layer when the image size changes", async () => {
    const s = mountLayer([shape({ id: "a", note: "n" })]);
    s.layer().open("a");
    await nextTick();
    s.width.value = 400;
    await nextTick();
    expect(s.opens.at(-1)).toBeNull();
  });
});

describe("HkImageMarkerLayer popover form", () => {
  // A phone-width viewport docks the popover as a bottom sheet —
  // MUT:marker-sheet-mobile (drop sheetOnMobile) reddens this case.
  it("docks as a bottom sheet on a phone-width viewport", async () => {
    const innerWidth = vi.spyOn(window, "innerWidth", "get").mockReturnValue(390);
    try {
      const s = mountLayer([shape({ id: "a", note: "n" })]);
      window.dispatchEvent(new Event("resize"));
      await nextTick();
      s.layer().open("a");
      await nextTick();
      const sheet = document.querySelector(".hk-popover-panel.hk-is-sheet");
      expect(sheet, "the panel carries the sheet modifier").not.toBeNull();
      expect(document.querySelector(".hk-popover-scrim")).not.toBeNull();
      // The sheet scrolls as one: the body's desktop cap is lifted there —
      // MUT:marker-sheet-body-cap (drop the sheet override) reddens this.
      const css = readFileSync(join(here, "HkImageMarkerLayer.scss"), "utf-8");
      expect(css).toMatch(/\.hk-popover-panel\.hk-is-sheet \.hk-image-marker-note__body\s*{\s*max-height: none;/);
    } finally {
      innerWidth.mockRestore();
    }
  });

  // The popover's accessible name is the printed number —
  // MUT:marker-title (pass the note instead) reddens this case.
  it("names the popover by the printed number", async () => {
    const s = mountLayer([shape({ id: "a" }), shape({ id: "b", note: "n" })]);
    s.layer().open("b");
    await nextTick();
    const panel = document.querySelector<HTMLElement>(".hk-popover-panel")!;
    expect(panel.getAttribute("aria-label")).toBe("2");
  });

  // Enter and Space are consumed so the page never scrolls —
  // MUT:marker-kbd-prevent (drop preventDefault) reddens this case.
  it("consumes Enter and Space on the dot", async () => {
    const s = mountLayer([shape({ id: "a", note: "n" })]);
    const enter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    s.dot("a")!.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
    const space = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true });
    s.dot("a")!.dispatchEvent(space);
    expect(space.defaultPrevented).toBe(true);
  });

  // The dot never collapses below a usable size —
  // MUT:marker-dot-floor (drop the lower bound) reddens this case.
  it("keeps a floor on the dot diameter", () => {
    const s = mountLayer([shape({ id: "a", note: "n" })], { dotSize: 2 });
    expect(Number(s.dot("a")!.getAttribute("r"))).toBeCloseTo(2, 6);
  });

  // A programmatic open anchors to the shape's own dot —
  // MUT:marker-anchor-root (anchor to the layer root instead) reddens it.
  it("anchors a programmatic open to the shape's dot", async () => {
    const s = mountLayer([shape({ id: "a", note: "n" }), shape({ id: "b", note: "m" })]);
    // expose() unwraps the ref: `anchor` reads back as the element itself.
    const layer = s.layer() as unknown as { open: (id: string) => void; anchor: HTMLElement | null };
    layer.open("b");
    await nextTick();
    expect(layer.anchor).toBe(s.dot("b"));
    layer.open("a");
    await nextTick();
    expect(layer.anchor).toBe(s.dot("a"));
  });
});

describe("HkImageMarkerLayer editor slot", () => {
  it("hands the editor the shape, note and commit, and commits through update", async () => {
    const s = mountLayer([shape({ id: "a", note: "before" })], { withEditor: true });
    s.layer().open("a");
    await nextTick();
    const panel = s.panel()!;
    expect(panel.querySelector(".test-editor-note")?.textContent).toBe("before");
    (panel.querySelector(".test-commit") as HTMLElement).click();
    await nextTick();
    expect(s.updates).toEqual([["a", "edited"]]);
    expect(s.shapes.value[0].note).toBe("edited");
    expect(s.dot("a")!.getAttribute("aria-label")).toBe("edited");
    // Still open after a non-empty commit.
    expect(s.panel()).not.toBeNull();
    (panel.querySelector(".test-close") as HTMLElement).click();
    await nextTick();
    expect(s.opens.at(-1)).toBeNull();
  });

  it("closes when the note is cleared from the editor", async () => {
    const s = mountLayer([shape({ id: "a", note: "before" })], { withEditor: true });
    s.layer().open("a");
    await nextTick();
    (s.panel()!.querySelector(".test-clear") as HTMLElement).click();
    await nextTick();
    expect(s.updates).toEqual([["a", "   "]]);
    expect(s.opens.at(-1)).toBeNull();
    expect(s.panel()).toBeNull();
    expect(s.dots()).toHaveLength(0);
  });

  it("truncates a note longer than maxNoteLength with an ellipsis", async () => {
    const s = mountLayer([shape({ id: "a", note: "x".repeat(50) })], { maxNoteLength: 10 });
    s.layer().open("a");
    await nextTick();
    const text = s.panel()!.querySelector(".hk-image-marker-note__text")!;
    expect(text.textContent).toBe("x".repeat(10) + "…");
    expect(text.querySelector(".hk-image-marker-note__more")).not.toBeNull();
  });
});