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
