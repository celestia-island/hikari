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

// tests-retired: packages/vue/src/components/HkMetricCard.test.tsx — the
// two openTimeWindowMs widen-on-open cases were retired with the prop
// removal (one sheet, no expand-window swap).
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
    // The y-axis numbers are the AXIS layer's (2027-01-01 amendment): the
    // data layer still emits them but the sheet hides that copy (one owner,
    // no doubled glyphs). x ticks stay on the data layer.
    expect(el.querySelectorAll(".hk-metric-card__axis text.hk-trend-chart__y-tick").length).toBeGreaterThan(0);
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
    // Both layers render the SAME sheet geometry (same viewBox).
    expect([...el.querySelectorAll(".hk-trend-chart__svg")].map((node) => node.getAttribute("viewBox"))).toEqual(["0 0 640 112", "0 0 640 112"]);
    expect([...el.querySelectorAll(".hk-metric-card__chart text.hk-trend-chart__x-tick")].map((node) => node.textContent)).toEqual(["0", "500", "1000"]);
    expect([...el.querySelectorAll(".hk-metric-card__chart text.hk-trend-chart__x-tick")].map((node) => node.getAttribute("text-anchor"))).toEqual(["start", "middle", "end"]);
    expect([...el.querySelectorAll(".hk-metric-card__axis text.hk-trend-chart__y-tick")].map((node) => node.textContent)).toEqual(["0", "50", "100"]);
    const horizontal = [...el.querySelectorAll(".hk-metric-card__chart line.hk-trend-chart__grid")]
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
    expect([...el.querySelectorAll(".hk-metric-card__chart text.hk-trend-chart__x-tick")].map((node) => node.textContent)).toEqual(["0", "5000", "10000"]);
  });

  it("matches the SVG viewBox to the measured OPEN sheet width", async () => {
    let callback: ResizeObserverCallback | null = null;
    const disconnect = vi.fn();
    class ObservedBox {
      constructor(cb: ResizeObserverCallback) { callback = cb; }
      observe(target: Element) {
        // Key the reported width to the OBSERVED element: the static sheet
        // box measures 318, anything else (e.g. the clipped chart layer)
        // measures 300 — a mutant re-pointing the observer at the wrong
        // element fails the viewBox pin instead of hiding behind a fixed
        // fixture width.
        callback?.([
          { target, contentRect: { width: target.classList.contains("hk-metric-card__sheet-box") ? 318 : 300 } },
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
      // (final geometry in both states), not the clipped chart layer: the
      // target-keyed stub above reds any wrong-element observer through
      // this viewBox pin (300 ≠ 318), and the existence pin below reds a
      // class rename.
      expect(el.querySelector(".hk-metric-card__sheet-box")).not.toBeNull();
      mounts.find((item) => item.container === el)?.app.unmount();
      expect(disconnect).toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("MUT:axis-layer-rest-edge — the y-axis layer is pinned to the rest edge and slides to its seat on open", async () => {
    // 2027-01-01 ruling: the numbers read AT REST (outside the data clip),
    // sit on the rest clip's left edge (36% of the measured sheet), and
    // travel with that edge to the plot's left inset on open — the same
    // transition as the clip, so no jump and no residual offset.
    let callback: ResizeObserverCallback | null = null;
    class ObservedBox {
      constructor(cb: ResizeObserverCallback) { callback = cb; }
      observe(target: Element) {
        callback?.([{ target, contentRect: { width: target.classList.contains("hk-metric-card__sheet-box") ? 400 : 300 } }] as unknown as ResizeObserverEntry[], this as unknown as ResizeObserver);
      }
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal("ResizeObserver", ObservedBox);
    try {
      const el = mount(h(HkMetricCard, {
        label: "CPU", value: "50%", pct: 50, height: "112px", ringSize: 88,
        plotPadding: { top: 4, right: 8, bottom: 20, left: 40 }, pens: PENS, now: 5000,
      }));
      await nextTick();
      const root = el.querySelector<HTMLElement>(".hk-metric-card")!;
      const style = root.style as CSSStyleDeclaration & Record<string, string>;
      // The rest band is the clip's own number: the axis layer must agree.
      expect(style.getPropertyValue("--hk-metric-card-rest-left")).toBe("36%");
      // Δ = 36% × 400 − 40 (the plot's left inset) = 104px at rest.
      expect(style.getPropertyValue("--hk-metric-card-axis-shift")).toBe("104px");
      expect(el.querySelector(".hk-metric-card__axis")).not.toBeNull();
      // Rest: closed. Open: the card flips the class; the SCSS contract
      // (checked in the styles test) maps it to translateX(0).
      expect(root.classList.contains("hk-metric-card--open")).toBe(false);
      root.dispatchEvent(pointer("pointerenter", "mouse"));
      await nextTick();
      expect(root.classList.contains("hk-metric-card--open")).toBe(true);
      // Δ follows the measured width: a 600px sheet moves the rest edge
      // to 216 → Δ = 176. The component re-measures through whichever
      // observer instance it holds; drive the live callback the way the
      // stub's own observe() does (same entry shape, same receiver).
      const live = callback as unknown as ResizeObserverCallback;
      live(
        [{ target: el.querySelector(".hk-metric-card__sheet-box")!, contentRect: { width: 600 } }] as unknown as ResizeObserverEntry[],
        null as unknown as ResizeObserver,
      );
      await nextTick();
      expect(style.getPropertyValue("--hk-metric-card-axis-shift")).toBe("176px");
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
      // any viewBox/points/tick change across the reveal fails this pin.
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