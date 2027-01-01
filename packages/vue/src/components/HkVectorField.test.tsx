/**
 * HkVectorField — runtime and structure pins.
 *
 * 1. STRUCTURE: the empty state is honest (no canvas, data-empty outline,
 *    "Not embedded" caption hidden from AT while the plot keeps the name);
 *    the caption names model + dimension count; all-zero / no-finite /
 *    mixed vectors get truthful aria summaries; ariaLabel and formatValue
 *    forward.
 * 2. PAINT: a recording fake canvas proves the real vector drives one arc
 *    per finite dimension, sign buckets use the token bridge colours
 *    (primary / accent / muted), non-finite entries are skipped, cube
 *    draws its 12-edge wireframe, and the backing store follows dpr.
 * 3. LIFECYCLE: vector prop, shape, size, theme attr, host class and
 *    empty→filled transitions repaint; unmount tears observers and the
 *    dpr listener down.
 *
 * (Repo test convention: raw createApp + container queries, no
 * @vue/test-utils dependency.)
 */

import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref } from "vue";

import HkVectorField from "./HkVectorField";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mount(node: ReturnType<typeof h>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => node });
  app.mount(container);
  mounts.push({ app, container });
  return { app, container };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("data-mode");
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

interface PaintRecord {
  arcs: number[];
  fills: Array<{ style: string; marks: number }>;
  strokes: string[];
  lineTo: number;
  moveTo: number;
  transforms: number[][];
  clears: number;
}

function dotArcs(record: PaintRecord): number {
  return record.fills.reduce((total, entry) => total + entry.marks, 0);
}

function stubRuntime(options: { tokens?: Record<string, string>; rectSize?: number } = {}) {
  const size = options.rectSize ?? 64;
  const rect = {
    width: size,
    height: size,
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: size,
    bottom: size,
    toJSON: () => ({}),
  } as DOMRect;
  const rectSpy = vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(rect);

  const tokens: Record<string, string> = {
    "--hk-vector-field-ink-positive": "122 162 247",
    "--hk-vector-field-ink-negative": "247 181 0",
    "--hk-vector-field-ink-zero": "108 108 108",
    "--hk-vector-field-ink-frame": "100 100 100",
    ...options.tokens,
  };
  const originalComputed = window.getComputedStyle.bind(window);
  const styleSpy = vi.spyOn(window, "getComputedStyle").mockImplementation((element: Element, pseudo?: string | null) => {
    const base = originalComputed(element, pseudo ?? undefined);
    return new Proxy(base, {
      get(target, property) {
        if (property === "getPropertyValue") {
          return (name: string): string => tokens[name] ?? target.getPropertyValue(name);
        }
        const value = Reflect.get(target, property) as unknown;
        return typeof value === "function"
          ? (value as (...args: unknown[]) => unknown).bind(target)
          : value;
      },
    });
  });

  const mqAdded: Array<[string, () => void]> = [];
  const mqRemoved: Array<[string, () => void]> = [];
  const mq = {
    addEventListener(query: string, listener: () => void) { mqAdded.push([query, listener]); },
    removeEventListener(query: string, listener: () => void) { mqRemoved.push([query, listener]); },
  };
  vi.stubGlobal("matchMedia", () => mq);

  const roObserved: unknown[] = [];
  let roDisconnects = 0;
  class FakeRO {
    observe(target: unknown) { roObserved.push(target); }
    disconnect() { roDisconnects += 1; }
  }
  vi.stubGlobal("ResizeObserver", FakeRO);

  const record: PaintRecord = {
    arcs: [],
    fills: [],
    strokes: [],
    lineTo: 0,
    moveTo: 0,
    transforms: [],
    clears: 0,
  };
  let fillStyle = "";
  let strokeStyle = "";
  let pendingArcs = 0;
  const ctx = {
    setTransform(...args: number[]) { record.transforms.push(args); },
    clearRect() { record.clears += 1; },
    beginPath() { pendingArcs = 0; },
    moveTo() { record.moveTo += 1; },
    lineTo() { record.lineTo += 1; },
    arc(...args: number[]) { record.arcs.push(args[2]); pendingArcs += 1; },
    stroke() { record.strokes.push(strokeStyle); pendingArcs = 0; },
    fill() { record.fills.push({ style: fillStyle, marks: pendingArcs }); pendingArcs = 0; },
    set fillStyle(value: string) { fillStyle = value; },
    get fillStyle() { return fillStyle; },
    set strokeStyle(value: string) { strokeStyle = value; },
    get strokeStyle() { return strokeStyle; },
    lineWidth: 1,
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((kind: string) => {
    if (kind !== "2d") return null;
    return ctx as unknown as CanvasRenderingContext2D;
  });

  return {
    record,
    mqAdded,
    mqRemoved,
    roObserved,
    roDisconnected: () => roDisconnects,
    restore: () => {
      rectSpy.mockRestore();
      styleSpy.mockRestore();
    },
  };
}

describe("HkVectorField structure and accessible summaries", () => {
  it("renders the honest empty state without a canvas or fake sites", () => {
    const { container } = mount(h(HkVectorField, { vector: null }));
    const root = container.querySelector(".hk-vector-field") as HTMLElement;
    expect(root.dataset.empty).toBe("true");
    expect(root.dataset.shape).toBe("sphere");
    expect(root.getAttribute("style")).toContain("--hk-vector-field-size: 64px");
    expect(container.querySelector("canvas")).toBeNull();
    const plot = container.querySelector(".hk-vector-field-plot") as HTMLElement;
    expect(plot.getAttribute("role")).toBe("img");
    expect(plot.getAttribute("aria-label")).toBe("Not embedded");
    const caption = container.querySelector(".hk-vector-field-caption") as HTMLElement;
    expect(caption.textContent).toBe("Not embedded");
    // The plot's aria-label already names the empty state; hide the visible
    // caption from AT so the phrase is not read twice.
    expect(caption.getAttribute("aria-hidden")).toBe("true");
  });

  it("treats [] as empty too", () => {
    const { container } = mount(h(HkVectorField, { vector: [], showCaption: false }));
    expect(container.querySelector("canvas")).toBeNull();
    expect(container.querySelector(".hk-vector-field-caption")).toBeNull();
    expect(container.querySelector(".hk-vector-field-plot")?.getAttribute("aria-label")).toBe("Not embedded");
  });

  it("captions model + dimension count and summarises min/max/mean/L2 norm", () => {
    const { container } = mount(h(HkVectorField, { vector: [1, -2, 0, 4], model: "DeepSeek Embedding" }));
    const caption = container.querySelector(".hk-vector-field-caption") as HTMLElement;
    expect(caption.textContent).toBe("DeepSeek Embedding · 4 dims");
    expect(caption.getAttribute("aria-hidden")).toBeNull();
    const plot = container.querySelector(".hk-vector-field-plot") as HTMLElement;
    expect(plot.getAttribute("aria-label")).toBe(
      "4-dim vector: min -2.000, max 4.000, mean 0.750, L2 norm 4.583",
    );
    expect(container.querySelector("canvas")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("shows the bare dimension count without a model and forwards formatValue", () => {
    const { container } = mount(
      h(HkVectorField, {
        vector: [1, -2, 0, 4],
        formatValue: (value: number) => value.toFixed(1),
      }),
    );
    expect(container.querySelector(".hk-vector-field-caption")?.textContent).toBe("4 dims");
    expect(container.querySelector(".hk-vector-field-plot")?.getAttribute("aria-label")).toBe(
      "4-dim vector: min -2.0, max 4.0, mean 0.8, L2 norm 4.6",
    );
  });

  it("honours ariaLabel override and showCaption=false without losing the name", () => {
    const { container } = mount(
      h(HkVectorField, { vector: [1, 2], ariaLabel: "Row 7 embedding", showCaption: false }),
    );
    expect(container.querySelector(".hk-vector-field-plot")?.getAttribute("aria-label")).toBe("Row 7 embedding");
    expect(container.querySelector(".hk-vector-field-caption")).toBeNull();
  });

  it("reports all-zero and no-finite vectors truthfully", () => {
    const zero = mount(h(HkVectorField, { vector: [0, 0, 0] }));
    expect(zero.container.querySelector(".hk-vector-field-plot")?.getAttribute("aria-label")).toBe(
      "3-dim all-zero vector",
    );
    expect(zero.container.querySelector(".hk-vector-field-caption")?.textContent).toBe("3 dims");
    const bad = mount(h(HkVectorField, { vector: [Number.NaN, Number.POSITIVE_INFINITY] }));
    expect(bad.container.querySelector(".hk-vector-field-plot")?.getAttribute("aria-label")).toBe(
      "2-dim vector with no finite values",
    );
    const mixed = mount(h(HkVectorField, { vector: [1, Number.NaN] }));
    expect(mixed.container.querySelector(".hk-vector-field-plot")?.getAttribute("aria-label")).toBe(
      "2-dim vector: min 1.000, max 1.000, mean 1.000, L2 norm 1.000",
    );
  });
});

describe("HkVectorField canvas paint", () => {
  it("paints one arc per finite dimension in the token-bridge colours", async () => {
    const rt = stubRuntime();
    const vector = [2, -1, 0, -0.5];
    const { container } = mount(h(HkVectorField, { vector }));
    await nextTick();
    const canvas = container.querySelector("canvas") as HTMLCanvasElement;
    expect(canvas).toBeTruthy();
    expect(canvas.width).toBe(64);
    expect(canvas.height).toBe(64);
    expect(rt.record.transforms).toContainEqual([1, 0, 0, 1, 0, 0]);
    expect(dotArcs(rt.record)).toBe(4);
    // The circle frame contributes one extra arc before the sites.
    expect(rt.record.arcs).toHaveLength(5);
    // 4 finite dimensions: one positive fill, two negative magnitude buckets
    // (-1 → bucket 4, -0.5 → bucket 2) and one zero fill; the circle frame
    // stroke precedes them.
    expect(rt.record.strokes).toHaveLength(1);
    expect(rt.record.strokes[0]).toBe("rgba(100, 100, 100, 0.55)");
    expect(rt.record.fills).toHaveLength(4);
    const styles = rt.record.fills.map((entry) => entry.style);
    expect(styles).toContain("rgba(122, 162, 247, 0.950)");
    expect(styles).toContain("rgba(247, 181, 0, 0.429)");
    expect(styles).toContain("rgba(247, 181, 0, 0.637)");
    expect(styles.some((style) => style.startsWith("rgba(108, 108, 108,"))).toBe(true);
    // Weak marks draw before strong marks within each sign group.
    const accentOrder = rt.record.fills
      .map((entry) => entry.style)
      .filter((style) => style.startsWith("rgba(247, 181, 0,"));
    expect(accentOrder).toEqual(["rgba(247, 181, 0, 0.429)", "rgba(247, 181, 0, 0.637)"]);
    rt.restore();
  });

  it("scales the backing store by devicePixelRatio (floor 1x)", async () => {
    const rt = stubRuntime({ rectSize: 40 });
    const dpr = vi.spyOn(window, "devicePixelRatio", "get").mockReturnValue(2);
    const { container } = mount(h(HkVectorField, { vector: [1, 2], size: 40 }));
    await nextTick();
    const canvas = container.querySelector("canvas") as HTMLCanvasElement;
    expect(canvas.width).toBe(80);
    expect(canvas.height).toBe(80);
    const root = container.querySelector(".hk-vector-field") as HTMLElement;
    expect(root.getAttribute("style")).toContain("--hk-vector-field-size: 40px");
    dpr.mockRestore();
    rt.restore();
  });

  it("accepts rgb() token values as well as raw channels", async () => {
    const rt = stubRuntime({
      tokens: {
        "--hk-vector-field-ink-positive": "rgb(1 2 3)",
        "--hk-vector-field-ink-negative": "rgb(4 5 6)",
        "--hk-vector-field-ink-zero": "rgb(7 8 9)",
        "--hk-vector-field-ink-frame": "rgb(10 11 12)",
      },
    });
    mount(h(HkVectorField, { vector: [1, -2, 0] }));
    await nextTick();
    const styles = rt.record.fills.map((entry) => entry.style);
    expect(styles.some((style) => style.startsWith("rgba(1, 2, 3,"))).toBe(true);
    expect(styles.some((style) => style.startsWith("rgba(4, 5, 6,"))).toBe(true);
    expect(styles.some((style) => style.startsWith("rgba(7, 8, 9,"))).toBe(true);
    expect(rt.record.strokes[0]).toBe("rgba(10, 11, 12, 0.55)");
    rt.restore();
  });

  it("skips non-finite entries instead of drawing them", async () => {
    const rt = stubRuntime();
    mount(h(HkVectorField, { vector: [1, Number.NaN, Number.POSITIVE_INFINITY, -2] }));
    await nextTick();
    expect(dotArcs(rt.record)).toBe(2);
    rt.restore();
  });

  it("paints 768 dimensions without a DOM node per dimension", async () => {
    const rt = stubRuntime();
    const vector = Array.from({ length: 768 }, (_, index) => Math.sin(index * 0.7));
    const { container } = mount(h(HkVectorField, { vector, model: "DeepSeek Embedding" }));
    await nextTick();
    expect(dotArcs(rt.record)).toBe(768);
    expect(container.querySelectorAll("canvas")).toHaveLength(1);
    expect(container.querySelectorAll(".hk-vector-field-plot > *")).toHaveLength(1);
    rt.restore();
  });

  it("draws the 12-edge cube wireframe for shape cube", async () => {
    const rt = stubRuntime();
    const { container } = mount(h(HkVectorField, { vector: [1, 2, 3], shape: "cube" }));
    await nextTick();
    expect((container.querySelector(".hk-vector-field") as HTMLElement).dataset.shape).toBe("cube");
    // 12 edges → 12 moveTo + 12 lineTo for the frame; 3 sites add 3 moveTo.
    expect(rt.record.lineTo).toBe(12);
    expect(rt.record.moveTo).toBe(12 + 3);
    expect(dotArcs(rt.record)).toBe(3);
    rt.restore();
  });

  it("skips a colour group whose token is missing instead of hard-coding a colour", async () => {
    const rt = stubRuntime({ tokens: { "--hk-vector-field-ink-positive": "" } });
    mount(h(HkVectorField, { vector: [2, -1] }));
    await nextTick();
    const styles = rt.record.fills.map((entry) => entry.style);
    expect(styles.some((style) => style.startsWith("rgba(122, 162, 247,"))).toBe(false);
    expect(styles.some((style) => style.startsWith("rgba(247, 181, 0,"))).toBe(true);
    rt.restore();
  });
});

describe("HkVectorField repaint lifecycle", () => {
  it("repaints when the vector prop changes", async () => {
    const rt = stubRuntime();
    const vector = ref<number[]>([1, -2]);
    mount(h(() => h(HkVectorField, { vector: vector.value })));
    await nextTick();
    expect(dotArcs(rt.record)).toBe(2);
    vector.value = [1, 2, 3, 4, 5];
    await nextTick();
    expect(dotArcs(rt.record)).toBe(2 + 5);
    rt.restore();
  });

  it("repaints on a theme flip and on a host class change", async () => {
    const rt = stubRuntime();
    const { container } = mount(h(HkVectorField, { vector: [1, 2] }));
    await nextTick();
    const initial = dotArcs(rt.record);
    document.documentElement.setAttribute("data-theme", "dark");
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();
    expect(dotArcs(rt.record)).toBeGreaterThan(initial);
    const afterTheme = dotArcs(rt.record);
    const root = container.querySelector(".hk-vector-field") as HTMLElement;
    root.classList.add("host-theme");
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();
    expect(dotArcs(rt.record)).toBeGreaterThan(afterTheme);
    rt.restore();
  });

  it("mounts the canvas and paints when an empty vector becomes filled", async () => {
    const rt = stubRuntime();
    const vector = ref<number[] | null>(null);
    const { container } = mount(h(() => h(HkVectorField, { vector: vector.value })));
    await nextTick();
    expect(container.querySelector("canvas")).toBeNull();
    expect((container.querySelector(".hk-vector-field") as HTMLElement).dataset.empty).toBe("true");
    vector.value = [1, 2, 3];
    await nextTick();
    await nextTick();
    expect(container.querySelector("canvas")).toBeTruthy();
    expect((container.querySelector(".hk-vector-field") as HTMLElement).dataset.empty).toBeUndefined();
    expect(dotArcs(rt.record)).toBe(3);
    rt.restore();
  });

  it("tears observers and the dpr listener down on unmount", async () => {
    const rt = stubRuntime();
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({ render: () => h(HkVectorField, { vector: [1, 2] }) });
    app.mount(container);
    await nextTick();
    expect(rt.roObserved.length).toBeGreaterThanOrEqual(1);
    expect(rt.mqAdded.length).toBeGreaterThanOrEqual(1);
    app.unmount();
    container.remove();
    expect(rt.roDisconnected()).toBe(1);
    expect(rt.mqRemoved.length).toBeGreaterThanOrEqual(1);
    rt.restore();
  });
});