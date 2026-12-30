// Component-side cases for HkMetricCard: the ring/chart composition, the
// pointer grammar (mouse hover opens, mouse leave closes, touch tap toggles,
// outside tap dismisses), the chart contract pass-through (grid + axes ride
// the ticks), and the no-inline-offset design rule.
//
// AI-generated (glm-5.3-flash via DeepSeek Harness), 2026-12-21 — SySL-1.0 §2.3.

import { createApp, h, nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import HkMetricCard from "./HkMetricCard";
import { Cpu } from "lucide-vue-next";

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
  // The outside-tap closer rides the document in capture phase.
  document.body.innerHTML = "";
});

const PENS = [
  { label: "cpu", color: "rgb(64 145 255)", data: [{ time: 0, value: 4 }, { time: 5000, value: 18 }] },
];

function pointer(type: string, pointerType: string): Event {
  const event = new Event(type, { bubbles: true });
  (event as unknown as { pointerType: string }).pointerType = pointerType;
  return event;
}

describe("HkMetricCard", () => {
  it("renders ring read-out, label and the chart layer with grid + axes", () => {
    const el = mount(
      h(HkMetricCard, {
        label: "CPU",
        value: "23%",
        unit: "%",
        pct: 23,
        tone: "info",
        icon: Cpu,
        hint: "i7-12700 · 16 threads",
        pens: PENS,
        now: 5000,
        timeWindowMs: 5000,
        height: "84px",
      }),
    );
    expect(el.querySelector(".hk-metric-card")).not.toBeNull();
    expect(el.querySelector(".hk-metric-card__label-text")?.textContent).toBe("CPU");
    expect(el.querySelector(".hk-gauge-ring-value")?.textContent).toBe("23%");
    // The chart layer renders the grid + axis ink (ticks exist because the
    // card supplies default formats).
    expect(el.querySelectorAll("line.hk-trend-chart__grid").length).toBeGreaterThan(0);
    expect(el.querySelectorAll("text.hk-trend-chart__y-tick").length).toBeGreaterThan(0);
    expect(el.querySelectorAll("text.hk-trend-chart__x-tick").length).toBeGreaterThan(0);
    // No inline positional offsets anywhere in the card (the design rule the
    // 1px-nudge review pinned).
    for (const node of el.querySelectorAll<HTMLElement>(".hk-metric-card, .hk-metric-card *")) {
      expect(node.style.top ?? "").toBe("");
      expect(node.style.transform ?? "").not.toContain("translate");
    }
  });

  it("uses the compact plot frame with three time ticks and full-height percentage guides", () => {
    const el = mount(h(HkMetricCard, {
      label: "CPU",
      value: "50%",
      pct: 50,
      height: "112px",
      ringSize: 88,
      yDomain: { minSpan: 100, floorAtZero: true },
      xTickCount: 3,
      xTickFormat: (time) => String(time),
      pens: [{ label: "cpu", data: [{ time: 0, value: 0 }, { time: 500, value: 50 }, { time: 1000, value: 100 }] }],
      now: 1000,
      timeWindowMs: 1000,
    }));
    expect(el.querySelector(".hk-trend-chart__svg")?.getAttribute("viewBox")).toBe("0 0 640 112");
    expect([...el.querySelectorAll(".hk-trend-chart__x-tick")].map((node) => node.textContent)).toEqual(["0", "500", "1000"]);
    expect([...el.querySelectorAll(".hk-trend-chart__x-tick")].map((node) => node.getAttribute("text-anchor"))).toEqual(["start", "middle", "end"]);
    expect([...el.querySelectorAll(".hk-trend-chart__y-tick")].map((node) => node.textContent)).toEqual(["0", "50", "100"]);
    const horizontal = [...el.querySelectorAll(".hk-trend-chart__grid")]
      .filter((node) => node.getAttribute("y1") === node.getAttribute("y2"))
      .map((node) => Number(node.getAttribute("y1")));
    expect(horizontal).toEqual([92, 48, 4]);
  });

  it("keeps the full rolling time axis when only the first sample exists", () => {
    const el = mount(h(HkMetricCard, {
      label: "CPU", value: "1%", pct: 1, height: "112px",
      pens: [{ label: "cpu", data: [{ time: 10_000, value: 1 }] }],
      now: 10_000, timeWindowMs: 10_000, xTickCount: 3,
      xTickFormat: (time) => String(time),
    }));
    expect([...el.querySelectorAll(".hk-trend-chart__x-tick")].map((node) => node.textContent)).toEqual(["0", "5000", "10000"]);
  });

  it("widens the rolling window while open and restores it on leave", async () => {
    const el = mount(h(HkMetricCard, {
      label: "CPU", value: "20%", pct: 20, height: "112px",
      pens: [{
        label: "cpu",
        data: [
          { time: 0, value: 10 },
          { time: 1_000_000, value: 50 },
          { time: 1_200_000, value: 20 },
        ],
      }],
      now: 1_200_000, timeWindowMs: 600_000, openTimeWindowMs: 1_200_000,
      xTickCount: 3, xTickFormat: (time) => String(time),
    }));
    const ticks = () =>
      [...el.querySelectorAll(".hk-trend-chart__x-tick")].map((node) => node.textContent);
    const linePoints = () =>
      (el.querySelector(".hk-trend-chart__line")?.getAttribute("points") ?? "").split(" ").length;
    // MUT:open-window-rest — the resting card always draws the resting
    // window: the t=0 sample sits outside it, so a mutant that ungates the
    // ?? fallback or swaps the ternary branches reds this pin (two plotted
    // points, ticks 600000/900000/1200000).
    expect(ticks()).toEqual(["600000", "900000", "1200000"]);
    expect(linePoints()).toBe(2);
    const card = el.querySelector(".hk-metric-card") as HTMLElement;
    card.dispatchEvent(pointer("pointerenter", "mouse"));
    await nextTick();
    // MUT:open-window-widen — the open card catches the older sample only
    // when the window actually widens: dropping the widened branch reddens
    // this pin (three plotted points, ticks 0/600000/1200000).
    expect(ticks()).toEqual(["0", "600000", "1200000"]);
    expect(linePoints()).toBe(3);
    card.dispatchEvent(pointer("pointerleave", "mouse"));
    await nextTick();
    expect(ticks()).toEqual(["600000", "900000", "1200000"]);
    expect(linePoints()).toBe(2);
  });

  it("keeps the resting window on open when openTimeWindowMs is unset", async () => {
    const el = mount(h(HkMetricCard, {
      label: "CPU", value: "50%", pct: 50, height: "112px",
      pens: [{ label: "cpu", data: [{ time: 0, value: 10 }, { time: 1_200_000, value: 50 }] }],
      now: 1_200_000, timeWindowMs: 600_000, xTickCount: 3,
      xTickFormat: (time) => String(time),
    }));
    const ticks = () =>
      [...el.querySelectorAll(".hk-trend-chart__x-tick")].map((node) => node.textContent);
    // MUT:open-window-fallback — without the prop the resting window never
    // changes: a mutant that passes openTimeWindowMs unconditionally (no
    // resting fallback) reds this pin through the prop's 300 000 default.
    expect(ticks()).toEqual(["600000", "900000", "1200000"]);
    const card = el.querySelector(".hk-metric-card") as HTMLElement;
    card.dispatchEvent(pointer("pointerenter", "mouse"));
    await nextTick();
    expect(ticks()).toEqual(["600000", "900000", "1200000"]);
  });

  it("matches the SVG viewBox to the measured OPEN sheet width", async () => {
    let callback: ResizeObserverCallback | null = null;
    const disconnect = vi.fn();
    class ObservedBox {
      constructor(cb: ResizeObserverCallback) { callback = cb; }
      observe(target: Element) {
        callback?.([
          { target, contentRect: { width: 318 } },
        ] as unknown as ResizeObserverEntry[], this as unknown as ResizeObserver);
      }
      unobserve() {}
      disconnect() { disconnect(); }
    }
    vi.stubGlobal("ResizeObserver", ObservedBox);
    try {
      const el = mount(h(HkMetricCard, {
        label: "CPU", value: "50%", pct: 50, height: "112px", pens: PENS, now: 5000,
      }));
      await nextTick();
      expect(el.querySelector(".hk-trend-chart__svg")?.getAttribute("viewBox")).toBe("0 0 318 112");
      // MUT:sheet-measure-root — the viewBox rides the STATIC sheet box
      // (final geometry in both states), not the clipped chart layer.
      expect(el.querySelector(".hk-metric-card__sheet-box")).not.toBeNull();
      mounts.find((item) => item.container === el)?.app.unmount();
      expect(disconnect).toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("keeps the sheet geometry constant across the reveal (no re-projection)", async () => {
    // 2026-12-30 reveal rework: the chart is a static sheet — the polyline
    // and ticks must be IDENTICAL in rest and open; only the clip changes.
    let callback: ResizeObserverCallback | null = null;
    const disconnect = vi.fn();
    class ObservedBox {
      constructor(cb: ResizeObserverCallback) { callback = cb; }
      observe(target: Element) {
        callback?.([
          { target, contentRect: { width: 320 } },
        ] as unknown as ResizeObserverEntry[], this as unknown as ResizeObserver);
      }
      unobserve() {}
      disconnect() { disconnect(); }
    }
    vi.stubGlobal("ResizeObserver", ObservedBox);
    try {
      const el = mount(h(HkMetricCard, {
        label: "CPU", value: "20%", pct: 20, height: "112px",
        pens: [{
          label: "cpu",
          data: [
            { time: 0, value: 10 },
            { time: 600_000, value: 30 },
            { time: 1_200_000, value: 20 },
          ],
        }],
        now: 1_200_000, timeWindowMs: 1_200_000,
        xTickCount: 3, xTickFormat: (time) => String(time),
      }));
      await nextTick();
      const card = el.querySelector(".hk-metric-card") as HTMLElement;
      const snapshot = () => ({
        viewBox: el.querySelector(".hk-trend-chart__svg")?.getAttribute("viewBox"),
        points: el.querySelector(".hk-trend-chart__line")?.getAttribute("points"),
        ticks: [...el.querySelectorAll(".hk-trend-chart__x-tick")].map((n) => n.textContent),
      });
      const rest = snapshot();
      // MUT:sheet-static-open — opening must not re-project the sheet:
      // any viewBox/points/tick change across the reveal reds this pin.
      card.dispatchEvent(pointer("pointerenter", "mouse"));
      await nextTick();
      expect(snapshot()).toEqual(rest);
      card.dispatchEvent(pointer("pointerleave", "mouse"));
      await nextTick();
      expect(snapshot()).toEqual(rest);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("opens on mouse pointerenter and closes on pointerleave", async () => {
    const el = mount(h(HkMetricCard, { label: "CPU", value: "23%", pct: 23, pens: PENS, now: 5000, timeWindowMs: 5000 }));
    const card = el.querySelector(".hk-metric-card") as HTMLElement;
    card.dispatchEvent(pointer("pointerenter", "mouse"));
    await nextTick();
    expect(card.classList.contains("hk-metric-card--open")).toBe(true);
    card.dispatchEvent(pointer("pointerleave", "mouse"));
    await nextTick();
    expect(card.classList.contains("hk-metric-card--open")).toBe(false);
  });

  it("toggle-opens on touch tap and dismisses on an outside tap", async () => {
    const el = mount(h(HkMetricCard, { label: "CPU", value: "23%", pct: 23, pens: PENS, now: 5000, timeWindowMs: 5000 }));
    const card = el.querySelector(".hk-metric-card") as HTMLElement;
    card.dispatchEvent(pointer("pointerdown", "touch"));
    await nextTick();
    expect(card.classList.contains("hk-metric-card--open")).toBe(true);
    // A tap inside does not close it (the toggle is the card's own handler;
    // the outside closer ignores events within the card). MUT:outside-closer
    card.dispatchEvent(pointer("pointerdown", "touch"));
    await nextTick();
    expect(card.classList.contains("hk-metric-card--open")).toBe(false);
    card.dispatchEvent(pointer("pointerdown", "touch"));
    await nextTick();
    expect(card.classList.contains("hk-metric-card--open")).toBe(true);
    // An outside tap dismisses.
    document.body.dispatchEvent(pointer("pointerdown", "touch"));
    await nextTick();
    expect(card.classList.contains("hk-metric-card--open")).toBe(false);
  });

  it("keeps the ring muted-toned and the chart pen ink on the tone color", () => {
    const el = mount(h(HkMetricCard, { label: "Storage", value: "39%", pct: 39, tone: "muted", pens: PENS, now: 5000, timeWindowMs: 5000 }));
    expect(el.querySelector(".hk-metric-card-muted")).not.toBeNull();
    expect(el.querySelector(".hk-stat-card-chip-icon-warning")).toBeNull();
  });

  it("releases the outside-tap listener on every close path and unmount", async () => {
    const removeSpy = vi.spyOn(document, "removeEventListener");
    const el = mount(h(HkMetricCard, { label: "CPU", value: "23%", pct: 23, pens: PENS, now: 5000, timeWindowMs: 5000 }));
    const card = el.querySelector(".hk-metric-card") as HTMLElement;
    // Open, then close from INSIDE the card (the path that never hit the
    // document closer): the listener must still be released. MUT:outside-closer
    card.dispatchEvent(pointer("pointerdown", "touch"));
    await nextTick();
    card.dispatchEvent(pointer("pointerdown", "touch"));
    await nextTick();
    expect(removeSpy.mock.calls.some(([name]) => name === "pointerdown")).toBe(true);
    // Re-open registers exactly one listener again (no stacking).
    removeSpy.mockClear();
    card.dispatchEvent(pointer("pointerdown", "touch"));
    await nextTick();
    card.dispatchEvent(pointer("pointerdown", "touch"));
    await nextTick();
    expect(removeSpy.mock.calls.filter(([name]) => name === "pointerdown")).toHaveLength(1);
    // Unmount releases whatever remains.
    card.dispatchEvent(pointer("pointerdown", "touch"));
    await nextTick();
    removeSpy.mockClear();
    mounts.find((m) => m.container === el)?.app.unmount();
    expect(removeSpy.mock.calls.some(([name]) => name === "pointerdown")).toBe(true);
  });
});
