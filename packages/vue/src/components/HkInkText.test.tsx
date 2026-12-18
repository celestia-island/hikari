/**
 * HkInkText - the timeline step-number canvas.
 *
 * The shared avatarInk math (MEASURE_SCALE division, centre-aligned
 * measurement, supersample floor) is pinned in HkAvatarGlyph.test.tsx;
 * this file pins what HkInkText itself owns:
 * 1. the paint loop targets the PARENT box (the 24px indicator disc)
 *    and draws the digit there,
 * 2. structure: sr-only text parity + aria-hidden canvas + attr
 *    fallthrough (data-el="num" keeps the grammar selector),
 * 3. a status flip on the step ROW (an ancestor data-status write, how
 *    HkTimeline marks active/completed) repaints,
 * 4. teardown releases the dpr listener and the ResizeObserver.
 *
 * (Repo test convention: raw createApp + container queries; the disc
 * rect and the 2d context are stubbed - happy-dom has no layout and a
 * real canvas needs the wasm-free path.)
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick } from "vue";

import HkInkText from "./HkInkText";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mountInDisc(text: string, attrs: Record<string, unknown> = {}) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const disc = document.createElement("div");
  disc.className = "ink-disc";
  container.appendChild(disc);
  const app = createApp({
    render: () => h(HkInkText, { class: "step-num", text, ...attrs }),
  });
  app.mount(disc);
  mounts.push({ app, container });
  return { app, container, disc };
}

function stubEnvironment() {
  const rect = { width: 24, height: 24, x: 0, y: 0, top: 0, left: 0, right: 24, bottom: 24, toJSON() { return {}; } } as DOMRect;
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
  const fills: Array<[string, number, number]> = [];
  const spy = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((kind: string) => {
    if (kind !== "2d") return null;
    return {
      setTransform() {},
      clearRect() {},
      fillText(text: string, x: number, y: number) { fills.push([text, x, y]); },
      set textAlign(_v: string) {},
      set textBaseline(_v: string) {},
      measureText() {
        return { actualBoundingBoxAscent: 40, actualBoundingBoxDescent: 8, actualBoundingBoxLeft: 12, actualBoundingBoxRight: 12 };
      },
    } as unknown as CanvasRenderingContext2D;
  });
  return { rectSpy, mqAdded, mqRemoved, roObserved, roDisconnected, fills, spy };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

describe("HkInkText", () => {
  it("paints the digit over the parent disc at the 2x supersample floor", async () => {
    // rv1995-mut ratio-floor parity: 24 css x max(dpr=1, 2) = 48 backing.
    const rt = stubEnvironment();
    const { container } = mountInDisc("1");
    await nextTick();
    const canvas = container.querySelector("canvas") as HTMLCanvasElement;
    expect(canvas).toBeTruthy();
    expect(canvas.width).toBe(48);
    expect(canvas.height).toBe(48);
    expect(rt.fills.length).toBe(1);
    expect(rt.fills[0][0]).toBe("1");
    expect(rt.rectSpy).toHaveBeenCalled();
  });

  it("keeps the number as accessible text and the canvas aria-hidden", () => {
    stubEnvironment();
    const { container } = mountInDisc("3", { "data-el": "num" });
    const sr = container.querySelector(".hk-ink-text-sr-only");
    expect(sr?.textContent).toBe("3");
    const canvas = container.querySelector("canvas");
    expect(canvas?.getAttribute("aria-hidden")).toBe("true");
    // Attr fallthrough: the grammar selector survives on the root.
    const root = container.querySelector(".hk-ink-text");
    expect(root?.getAttribute("data-el")).toBe("num");
  });

  it("repaints when the step row flips data-status (ancestor write)", async () => {
    // HkTimeline marks active/completed with data-status on the step row -
    // an ANCESTOR of the host. The disc observer must catch it.
    // MUT:hk-ink-text-disc-observer - dropping the disc MutationObserver
    // (or its data-status filter) turns this exact assertion red.
    const rt = stubEnvironment();
    const { container, disc } = mountInDisc("1");
    await nextTick();
    const canvas = container.querySelector("canvas") as HTMLCanvasElement;
    const ctxSpy = vi.spyOn(canvas, "getContext").mockImplementation((kind: string) => {
      if (kind !== "2d") return null;
      return {
        setTransform() {},
        clearRect() {},
        fillText(text: string, x: number, y: number) { rt.fills.push([text, x, y]); },
        set textAlign(_v: string) {},
        set textBaseline(_v: string) {},
        measureText() {
          return { actualBoundingBoxAscent: 40, actualBoundingBoxDescent: 8, actualBoundingBoxLeft: 12, actualBoundingBoxRight: 12 };
        },
      } as unknown as CanvasRenderingContext2D;
    });
    void ctxSpy;
    const before = rt.fills.length;
    disc.setAttribute("data-status", "active");
    await new Promise((r2) => setTimeout(r2, 0));
    await nextTick();
    expect(rt.fills.length).toBeGreaterThan(before);
  });

  it("tears the dpr listener and the ResizeObserver down on unmount", async () => {
    const rt = stubEnvironment();
    const { app } = mountInDisc("2");
    await nextTick();
    const mqBefore = rt.mqRemoved.length;
    const roBefore = rt.roDisconnected.length;
    app.unmount();
    expect(rt.mqRemoved.length, "dpr listener must be removed").toBeGreaterThan(mqBefore);
    expect(rt.roDisconnected.length, "ResizeObserver must be disconnected").toBeGreaterThan(roBefore);
  });
});

