/**
 * HkAvatarGlyph - the canvas-drawn avatar initial.
 *
 * Two layers are pinned:
 *
 * 1. THE MATH (avatarInk.drawAvatarInk / avatarInkBaseline) against a
 *    recording stub context: the backing store is sized at the
 *    supersampled ratio, the alphabetic baseline lands the glyph's
 *    MEASURED ink box exactly on the disc centre (the whole point - the
 *    CSS anatomy could not do this because cap height is unreadable), and
 *    the horizontal ink centre corrects for side bearings.
 * 2. THE STRUCTURE (happy-dom, no layout): the mounted glyph carries the
 *    grammar's fallback class via fallthrough, keeps the initial in a
 *    visually-hidden span (textContent parity for hosts and AT), renders
 *    the canvas aria-hidden, and NEVER paints at zero size (the
 *    happy-dom rect is 0x0 - the draw guard must bail, not divide).
 *
 * (Repo test convention: raw createApp + container queries, no
 * @vue/test-utils dependency.)
  */

import { afterEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h } from "vue";

import { avatarInkBaseline, drawAvatarInk } from "./avatarInk";
import HkAvatarGlyph from "./HkAvatarGlyph";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mount(node: ReturnType<typeof h>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => node });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

afterEach(() => {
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
  width?: number;
  height?: number;
}

/**
 * A plain-object canvas + recording context. happy-dom's real 2d context
 * implements fillText/measureText but NOT setTransform, so overriding
 * getContext on a real element silently half-applies - the fake is a
 * whole-cloth object instead, which is all drawAvatarInk touches.
 */
function fakeCanvas(metrics: { asc: number; desc: number; left: number; right: number }) {
  const ops: RecordedOp[] = [];
  const state: RecordedState = {};
  const ctx = {
    setTransform(...args: number[]) { ops.push({ op: "setTransform", args }); },
    clearRect(...args: number[]) { ops.push({ op: "clearRect", args }); },
    fillText(text: string, x: number, y: number) {
      ops.push({ op: "fillText", args: [text, x, y] });
    },
    measureText() {
      return { actualBoundingBoxAscent: metrics.asc, actualBoundingBoxDescent: metrics.desc,
               actualBoundingBoxLeft: metrics.left, actualBoundingBoxRight: metrics.right };
    },
    set letterSpacing(v: string) { state.letterSpacing = v; },
    set font(v: string) { state.font = v; },
    set fillStyle(v: string) { state.fillStyle = v; },
    set textAlign(v: string) { state.textAlign = v; },
    set textBaseline(v: string) { state.textBaseline = v; },
  };
  const canvas = {
    getContext(kind: string) {
      return kind === "2d" ? ctx : null;
    },
    width: 0,
    height: 0,
  };
  return { ops, state, canvas: canvas as unknown as HTMLCanvasElement };
}

describe("avatarInk ink-box centring math", () => {
  it("lands the measured ink box exactly on the disc centre", () => {
    // A glyph whose ink box is 20 up / 4 down of the baseline: ink centre
    // sits 8px ABOVE the baseline, so the baseline must sit 8px BELOW the
    // disc centre for the INK to read centred.
    const { ops, canvas } = fakeCanvas({ asc: 20, desc: 4, left: 1, right: 9 });
    drawAvatarInk(canvas, {
      text: "D", cssWidth: 28, cssHeight: 28, ratio: 2,
      fontWeight: "700", fontSize: "12px", fontFamily: "TestFace", color: "#123456",
    });
    const fill = ops.find((o) => o.op === "fillText");
    expect(fill).toBeTruthy();
    expect(fill!.args[0]).toBe("D");
    // disc centre 14; ink centre 8 above baseline -> baseline 22.
    expect(fill!.args[2]).toBeCloseTo(22, 5);
    // horizontal: ink centre (right - left) / 2 = 4 right of the align
    // point, so the align point shifts 4 LEFT of the disc centre.
    expect(fill!.args[1]).toBeCloseTo(10, 5);
  });

  it("sizes the backing store at the supersampled ratio", () => {
    const { ops, state, canvas } = fakeCanvas({ asc: 9, desc: 0, left: 0, right: 9 });
    drawAvatarInk(canvas, {
      text: "D", cssWidth: 28, cssHeight: 28, ratio: 3.5,
      fontSize: "12px", fontFamily: "TestFace",
    });
    expect(canvas.width).toBe(98);  // 28 * 3.5
    expect(canvas.height).toBe(98);
    const st = ops.find((o) => o.op === "setTransform");
    expect(st!.args).toEqual([3.5, 0, 0, 3.5, 0, 0]);
  });

  it("keeps the baseline centred for a symmetric ink box", () => {
    expect(avatarInkBaseline(28, 9, 0)).toBe(18.5);
    expect(avatarInkBaseline(28, 10, 10)).toBe(14);
  });
});

describe("HkAvatarGlyph structure", () => {
  it("keeps the initial as accessible text and the canvas aria-hidden", () => {
    const c = mount(h(HkAvatarGlyph, { class: "s-user-avatar", text: "D" }));
    const sr = c.querySelector(".hk-avatar-ink-sr-only");
    expect(sr?.textContent).toBe("D");
    const canvas = c.querySelector("canvas");
    expect(canvas?.getAttribute("aria-hidden")).toBe("true");
    expect(c.querySelector(".s-user-avatar")).toBeTruthy();
  });

  it("never paints at zero size (happy-dom rect is 0x0)", () => {
    // drawAvatarInk guards on the CSS size; with a 0x0 rect it must bail
    // before touching the backing store (no divide-by-ratio garbage).
    const { canvas } = fakeCanvas({ asc: 9, desc: 0, left: 0, right: 9 });
    // rv: the zero-size guard lives INSIDE drawAvatarInk - a hidden disc
    // (happy-dom 0x0 rect) must never touch the backing store.
    drawAvatarInk(canvas, { text: "D", cssWidth: 0, cssHeight: 0, ratio: 2, fontSize: "12px" });
    expect(canvas.width, "a zero-size disc must not size the backing store").toBe(0);
  });

  it("falls back to null-context tolerance (getContext null -> no throw)", () => {
    const canvas = {
      getContext: () => null,
      width: 0,
      height: 0,
    } as unknown as HTMLCanvasElement;
    expect(() =>
      drawAvatarInk(canvas, { text: "D", cssWidth: 28, cssHeight: 28, ratio: 2 }),
    ).not.toThrow();
  });
});
