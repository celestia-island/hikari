/**
 * HkAvatarGlyph - the canvas-drawn avatar initial.
 *
 * Three layers are pinned:
 *
 * 1. THE MATH (avatarInk.drawAvatarInk / avatarInkBaseline) against a
 *    recording fake canvas: the ink box is measured at MEASURE_SCALE x   comment-gate-ok: pinned by MUT:avatar-ink-measure-scale in the math describe below
 *    the target size and divided back down (quantization cancellation -
 *    MUT:avatar-ink-measure-scale pins this centring claim; the 4x measure
 *    and the division are bitten by the fake-canvas tests in this file)
 *    rv1995-mut), the alphabetic baseline lands that divided ink box
 *    exactly on the disc centre, the horizontal centre corrects side
 *    bearings, the ratio clamps to a 1x floor, letterSpacing forwards,
 *    a throwing letterSpacing setter is tolerated, colour defaults to
 *    opaque black, and the PAINT font is restored after the 4x measure
 *    pass (the restore bug was caught by this very test: fillText used
 *    to inherit the 48px measure font and overflow the 28px disc).
 * 2. THE RUNTIME (component wiring, with a stubbed disc rect and global
 *    matchMedia / ResizeObserver): the backing store sizes at
 *    max(devicePixelRatio, 2) - the 2x floor is the supersample the user
 *    asked for and the reason a dpr-1 desktop still gets a smooth
 *    downscale; a theme flip (data-theme attr) repaints - the ink is
 *    BAKED into the bitmap and attribute writes fire no resize/mq event
 *    (rv2004-adv S0); a text-prop change repaints; unmount tears the dpr
 *    listener and the ResizeObserver down.
 * 3. THE STRUCTURE (happy-dom, no layout): the mounted glyph carries the
 *    grammar class via fallthrough, keeps the initial in a
 *    visually-hidden span (textContent parity for hosts and AT), renders
 *    the canvas aria-hidden.
 *
 * (Repo test convention: raw createApp + container queries, no
 * @vue/test-utils dependency.)
 */

import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, ref } from "vue";

import { avatarInkBaseline, drawAvatarInk } from "./avatarInk";
import HkAvatarGlyph from "./HkAvatarGlyph";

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
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

interface RecordedOp {
  op: string;
  args: Array<number | string>;
}

interface RecordedState {
  font?: string;
  letterSpacing?: string;
  fillStyle?: string;
  textAlign?: string;
  textBaseline?: string;
}

function fakeCanvas(metrics: { asc: number; desc: number; left?: number; right?: number }, opts: { throwingLetterSpacing?: boolean } = {}) {
  const ops: RecordedOp[] = [];
  const state: RecordedState = {};
  let alignAtMeasure = "(unset)";
  let align = "start";
  const ctx = {
    setTransform(...args: number[]) { ops.push({ op: "setTransform", args }); },
    clearRect(...args: number[]) { ops.push({ op: "clearRect", args }); },
    fillText(text: string, x: number, y: number) { ops.push({ op: "fillText", args: [text, x, y] }); },
    set textAlign(v: string) { align = v; },
    get textAlign() { return align; },
    measureText() {
      // actualBoundingBoxLeft/Right are ANCHOR-RELATIVE (spec): they flip
      // meaning with textAlign. The fixture models one glyph whose ink is
      // 28 units wide inside a 32-unit advance, left side bearing 2:
      // anchor-relative values for the three alignments that matter.
      alignAtMeasure = align;
      const table: Record<string, { left: number; right: number }> = {
        start: { left: -2, right: 30 },
        left: { left: -2, right: 30 },
        center: { left: 14, right: 14 },
        right: { left: 30, right: -2 },
      };
      const rel = table[align] ?? table.start;
      return { actualBoundingBoxAscent: metrics.asc, actualBoundingBoxDescent: metrics.desc,
               actualBoundingBoxLeft: metrics.left ?? rel.left, actualBoundingBoxRight: metrics.right ?? rel.right };
    },
    get alignAtMeasureValue() { return alignAtMeasure; },
    set letterSpacing(v: string) {
      if (opts.throwingLetterSpacing) throw new Error("no letterSpacing on this engine");
      state.letterSpacing = v;
    },
    set font(v: string) { state.font = v; },
    set fillStyle(v: string) { state.fillStyle = v; },
    set textBaseline(v: string) { state.textBaseline = v; },
  };
  const canvas = {
    getContext(kind: string) { return kind === "2d" ? ctx : null; },
    width: 0,
    height: 0,
  };
  return { ops, state, canvas: canvas as unknown as HTMLCanvasElement, alignAtMeasure: () => alignAtMeasure };
}

describe("avatarInk ink-box centring math", () => {
  // MUT:avatar-ink-measure-scale - pins the 4x measurement, the
  // MEASURE_SCALE division, the ratio floor, and the colour default.
  // The fake metrics are 4x values (MEASURE_SCALE semantics): the measurer
  // reads the ink box at 4x the target size and divides back down, so
  // asc 80 / desc 16 at the measure size mean asc 20 / desc 4 at 12px.
  // Vertical ink only: the horizontal side comes from the fixture glyph
  // model (28-unit ink in a 32-unit advance, anchor-relative in the fake).
  const M4 = { asc: 80, desc: 16 };

  it("measures at MEASURE_SCALE and lands the divided ink box on the centre", () => {
    const { ops, state, canvas, alignAtMeasure } = fakeCanvas(M4);
    drawAvatarInk(canvas, {
      text: "D", cssWidth: 28, cssHeight: 28, ratio: 2,
      fontWeight: "700", fontSize: "12px", fontFamily: "TestFace", color: "#123456",
      letterSpacing: "0.24px",
    });
    // 4x measure 80 -> 20 target; desc 16 -> 4; baseline = 14 + (20 - 4) / 2 = 22.
    // (Without the /MEASURE_SCALE division the baseline would run to 46:
    //  the division IS pinned - rv1995-mut quantization cancellation.)
    const fill = ops.find((o) => o.op === "fillText");
    expect(fill).toBeTruthy();
    expect(fill!.args[0]).toBe("D");
    expect(fill!.args[2]).toBeCloseTo(22, 5);
    // The ink lands ON the disc centre: the fake models centre-relative
    // metrics (abL 14 / abR 14 at 4x -> 3.5 / 3.5 at 1x), so the anchor is
    // 14 - (3.5 - 3.5) / 2 = 14 and the ink centre rides back to 14.
    expect(fill!.args[1]).toBeCloseTo(14, 5);
    // 2026-12-19 device regression: the measurer once ran under the canvas
    // default "start" alignment, whose anchor-relative (right - left) is the
    // whole ink width; applied to the centre-anchored correction it shoved
    // every initial ~half an ink width LEFT of the disc (measured ~4.7 css
    // px on the deployed demo face). The measure pass must run under the
    // SAME centre alignment the paint uses.
    // MUT:avatar-ink-measure-align - dropping the measure-time align set
    // turns this exact assertion red (the fake reports start-anchored
    // values and the anchor drifts back off the disc centre).
    expect(alignAtMeasure()).toBe("center");
    // The PAINT font is restored to the target size after the 4x measure
    // pass (the restore bug: fillText used to inherit the 48px measure
    // font and overflow the 28px disc).
    expect(state.font).toBe("700 12px TestFace");
    expect(state.letterSpacing).toBe("0.24px");
    expect(state.fillStyle).toBe("#123456");
  });

  it("tolerates a throwing letterSpacing setter (old engines)", () => {
    const { canvas } = fakeCanvas(M4, { throwingLetterSpacing: true });
    expect(() =>
      drawAvatarInk(canvas, { text: "D", cssWidth: 28, cssHeight: 28, ratio: 2, letterSpacing: "0.24px" }),
    ).not.toThrow();
  });

  it("clamps the supersample ratio to a 1x floor (ratio 0.5 -> canvas 28)", () => {
    // rv1995-mut clamp-floor-drop: max(ratio, 1) with ratio 0.5 must land
    // on 28 backing px, not 14 (an unpinned floor lets a fractional dpr
    // shrink the backing store below the CSS box).
    const { canvas } = fakeCanvas(M4);
    drawAvatarInk(canvas, { text: "D", cssWidth: 28, cssHeight: 28, ratio: 0.5 });
    expect(canvas.width).toBe(28);
  });

  it("sizes the backing store at the supersampled ratio", () => {
    const { canvas } = fakeCanvas(M4);
    drawAvatarInk(canvas, { text: "D", cssWidth: 28, cssHeight: 28, ratio: 3.5 });
    expect(canvas.width).toBe(98);  // 28 * 3.5
    expect(canvas.height).toBe(98);
  });

  it("defaults the colour to opaque black when the host has none", () => {
    // MUT:avatar-ink-color-default - rv1995-mut: the ink must never inherit a
    // transparent or missing colour and silently vanish.
    const { state, canvas } = fakeCanvas(M4);
    drawAvatarInk(canvas, { text: "D", cssWidth: 28, cssHeight: 28, ratio: 2 });
    expect(state.fillStyle).toBe("#000");
  });

  it("bails untouched on a zero-size disc", () => {
    const { canvas } = fakeCanvas(M4);
    drawAvatarInk(canvas, { text: "D", cssWidth: 0, cssHeight: 0, ratio: 2 });
    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);
  });

  it("keeps the baseline centred for a symmetric ink box", () => {
    expect(avatarInkBaseline(28, 9, 0)).toBe(18.5);
    expect(avatarInkBaseline(28, 10, 10)).toBe(14);
  });
});

describe("HkAvatarGlyph runtime wiring", () => {
  /** Stub the disc rect (28x28) and the globals the paint loop touches. */
  function stubRuntime() {
    const rect = { width: 28, height: 28, x: 0, y: 0, top: 0, left: 0, right: 28, bottom: 28, toJSON() { return {}; } } as DOMRect;
    const rectSpy = vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(rect);
    const mqAdded: Array<[string, () => void]> = [];
    const mqRemoved: Array<[string, () => void]> = [];
    const mq = {
      addEventListener(q: string, l: () => void) { mqAdded.push([q, l]); },
      removeEventListener(q: string, l: () => void) { mqRemoved.push([q, l]); },
    };
    vi.stubGlobal("matchMedia", () => mq);
    const roObserved: unknown[] = [];
    const roDisconnected: number[] = [];
    class FakeRO {
      observe(t: unknown) { roObserved.push(t); }
      disconnect() { roDisconnected.push(1); }
    }
    vi.stubGlobal("ResizeObserver", FakeRO);
    return { rectSpy, mqAdded, mqRemoved, roObserved, roDisconnected };
  }

  /** Route every canvas 2d context through a recording fake, prototype-wide,
   *  BEFORE the component mounts (rv2004-adv S0 regression coverage). */
  function spyCanvas2d() {
    const fills: Array<[string, number, number]> = [];
    const transforms: number[][] = [];
    const spy = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((kind: string) => {
      if (kind !== "2d") return null;
      return {
        setTransform(...args: number[]) { transforms.push(args); },
        clearRect() {},
        fillText(text: string, x: number, y: number) { fills.push([text, x, y]); },
        measureText() {
          return { actualBoundingBoxAscent: 80, actualBoundingBoxDescent: 16,
                   actualBoundingBoxLeft: 4, actualBoundingBoxRight: 36 };
        },
      } as unknown as CanvasRenderingContext2D;
    });
    return { fills, transforms, spy };
  }

  it("paints through the runtime at the 2x supersample floor", async () => {
    // rv1995-mut ratio-floor-drop: happy-dom devicePixelRatio is 1, so the
    // max(dpr, 2) floor is the ONLY thing between a 28px and a 56px backing
    // store - without this test the supersample the user asked for is
    // unobservable.
    const rt = stubRuntime();
    const { fills, spy } = spyCanvas2d();
    const { container } = mount(h(HkAvatarGlyph, { class: "s-user-avatar", text: "D" }));
    await nextTick();
    const canvas = container.querySelector("canvas") as HTMLCanvasElement;
    expect(canvas).toBeTruthy();
    expect(canvas.width).toBe(56);   // 28 css x max(dpr=1, 2)
    expect(canvas.height).toBe(56);
    expect(fills.length).toBe(1);    // exactly one paint on mount
    expect(rt.roObserved.length).toBeGreaterThanOrEqual(1);
    expect(rt.mqAdded.length).toBeGreaterThanOrEqual(1);
    spy.mockRestore();
  });

  it("repaints on a theme flip (rv2004-adv S0), a host class change, a text change, and rebuilds the dpr mq", async () => {
    // rv1995-mut S3-3: the mq stub records {query, listener} pairs, so the
    // dprMq REBUILD (listenDpr inside paint) is observable as a new
    // (resolution: ...) registration after the stubbed dpr changes.
    const rt = stubRuntime();
    const { fills, spy } = spyCanvas2d();
    const text = ref("D");
    const { app, container } = mount(h(() => h(HkAvatarGlyph, { class: "s-user-avatar", text: text.value })));
    await nextTick();
    const beforeTheme = fills.length;
    document.documentElement.setAttribute("data-theme", "dark");
    await new Promise((r2) => setTimeout(r2, 0));
    await nextTick();
    const afterTheme = fills.length;
    expect(afterTheme).toBeGreaterThan(beforeTheme);   // rv2004-adv S0
    // rv1995-mut S3-2: the HOST class/style observer must repaint too.
    const beforeHost = fills.length;
    const inkHost = container.querySelector(".hk-avatar-ink") as HTMLElement;
    inkHost.classList.add("s-user-avatar-lg");
    await new Promise((r3) => setTimeout(r3, 0));
    await nextTick();
    expect(fills.length).toBeGreaterThan(beforeHost);
    text.value = "M";
    await nextTick();
    await nextTick();
    expect(fills.length).toBeGreaterThan(afterTheme);  // watch repaint
    // rv1995-mut S3-3: after the text-change repaint the component
    // re-registered its dpr mq for the CURRENT devicePixelRatio (1 in
    // happy-dom) - assert the rebuilt query string is present.
    // happy-dom's devicePixelRatio is opaque to this assertion; what is
    // pinned is the REBUILD itself: every paint re-registers the mq
    // (remove old + add new), so two paints must have produced two
    // registrations.
    expect(rt.mqAdded.length).toBeGreaterThanOrEqual(2);
    app.unmount();
    spy.mockRestore();
    void rt;
  });

  it("tears the dpr listener and the ResizeObserver down on unmount", async () => {
    const rt = stubRuntime();
    const { app } = mount(h(HkAvatarGlyph, { class: "s-user-avatar", text: "D" }));
    await nextTick();
    // rv1995-mut S3-1: the SUM hides a single-sided drop - assert each.
    const mqBefore = rt.mqRemoved.length;
    const roBefore = rt.roDisconnected.length;
    app.unmount();
    expect(rt.mqRemoved.length, "dpr listener must be removed").toBeGreaterThan(mqBefore);
    expect(rt.roDisconnected.length, "ResizeObserver must be disconnected").toBeGreaterThan(roBefore);
  });
});  it("falls back to null-context tolerance (getContext null -> no throw)", () => {
    const canvas = {
      getContext: () => null,
      width: 0,
      height: 0,
    } as unknown as HTMLCanvasElement;
    expect(() =>
      drawAvatarInk(canvas, { text: "D", cssWidth: 28, cssHeight: 28, ratio: 2 }),
    ).not.toThrow();
  });
describe("HkAvatarGlyph structure", () => {
  it("keeps the initial as accessible text and the canvas aria-hidden", () => {
    const { container } = mount(h(HkAvatarGlyph, { class: "s-user-avatar", text: "D" }));
    const sr = container.querySelector(".hk-avatar-ink-sr-only");
    expect(sr?.textContent).toBe("D");
    const canvas = container.querySelector("canvas");
    expect(canvas?.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector(".s-user-avatar")).toBeTruthy();
  });
});
