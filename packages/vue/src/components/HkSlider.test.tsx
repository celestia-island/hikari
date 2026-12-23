import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, nextTick, ref } from "vue";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import HkSlider from "./HkSlider";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

/** Mount with a reactive render closure so controlled updates flow back. */
function mount(renderNode: () => ReturnType<typeof h>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: renderNode });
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

/** Pin a 200px-wide, left-0 rect on the track so drag math is exact. */
function pinRect(slider: HTMLElement) {
  Object.defineProperty(slider, "getBoundingClientRect", {
    configurable: true,
    value: () =>
      ({ left: 0, width: 200, height: 18, top: 0, right: 200, bottom: 18, x: 0, y: 0 }) as DOMRect,
  });
}

function pointer(type: string, clientX: number) {
  return new PointerEvent(type, { bubbles: true, clientX, pointerId: 1, pointerType: "touch" });
}

describe("HkSlider", () => {
  it("renders the slider role with stepped aria values", () => {
    const c = mount(() => h(HkSlider, { modelValue: 150, min: 100, max: 300, step: 25, ariaLabel: "DPI" }));
    const el = c.querySelector(".hk-slider") as HTMLElement;
    expect(el.getAttribute("role")).toBe("slider");
    expect(el.getAttribute("aria-label")).toBe("DPI");
    expect(el.getAttribute("aria-valuemin")).toBe("100");
    expect(el.getAttribute("aria-valuemax")).toBe("300");
    expect(el.getAttribute("aria-valuenow")).toBe("150");
  });

  it("snaps an off-grid value onto the step grid", () => {
    const c = mount(() => h(HkSlider, { modelValue: 137, min: 100, max: 300, step: 25 }));
    expect((c.querySelector(".hk-slider") as HTMLElement).getAttribute("aria-valuenow")).toBe("125");
  });

  it("keeps the thumb visible without hover gating and themed by --color-primary", () => {
    // Source contract (the HkMediaSlider defect this variant exists for):
    // the thumb is always visible and always follows the theme color.
    const here = dirname(fileURLToPath(import.meta.url));
    const scss = readFileSync(join(here, "HkSlider.scss"), "utf-8");
    const thumb = scss.match(/\.hk-slider-thumb\s*{[^}]*}/)?.[0] ?? "";
    expect(thumb).toContain("background: rgb(var(--color-primary))");
    expect(thumb).not.toContain("opacity");
  });

  it("sizes the fill and thumb from the snapped value percentage", () => {
    const c = mount(() => h(HkSlider, { modelValue: 200, min: 100, max: 300, step: 25 }));
    // The rail is inset by the thumb radius (md: 7px → 14px span) and the
    // fill/thumb ride that span (2026-11-11 rail-inset geometry); the
    // linear calc form is the cssstyle-parseable expansion.
    expect((c.querySelector(".hk-slider-fill") as HTMLElement).style.width).toBe(
      "calc(50% - 7px)",
    );
    expect((c.querySelector(".hk-slider-thumb") as HTMLElement).style.left).toBe(
      "calc(50% + 0px)",
    );
    expect(
      (c.querySelector(".hk-slider") as HTMLElement).style.getPropertyValue(
        "--hk-slider-rail-inset",
      ),
    ).toBe("7px");
  });

  it("keeps the endpoint ticks inside the rail caps", () => {
    const c = mount(() => h(HkSlider, {
      modelValue: 100, min: 100, max: 300, step: 25, showTicks: true,
    }));
    const ticks = c.querySelectorAll(".hk-slider-tick");
    const first = (ticks[0] as HTMLElement).style.left;
    const last = (ticks[ticks.length - 1] as HTMLElement).style.left;
    // Dot centers sit one dot-radius (1px) further inside the rail, so the
    // endpoint dots never clear the rail caps.
    expect(first).toBe("calc(0% + 8px)");
    expect(last).toBe("calc(100% - 8px)");
  });

  it("draws the fill as a pill matching the rail caps at both ends", () => {
    // Source contract: the fill's start cap is rounded like the track's
    // left cap (2026-12-23 user report: a flat start squared it off).
    // MUT:slider-fill-radius — the fill is a pill at both ends and never a flat-start bar.
    const here = dirname(fileURLToPath(import.meta.url));
    const scss = readFileSync(join(here, "HkSlider.scss"), "utf-8");
    const fill = scss.match(/\.hk-slider-fill\s*{[^}]*}/)?.[0] ?? "";
    expect(fill).toContain("border-radius: var(--radius-full, 9999px);");
    expect(fill).not.toContain("border-radius: 0 ");
    expect(fill).toContain("left: var(--hk-slider-rail-inset, 7px)");
  });

  it("emits a snapped value when the track is pressed and dragged", () => {
    const seen: number[] = [];
    const value = ref(100);
    const c = mount(() => h(HkSlider, {
      modelValue: value.value,
      min: 100,
      max: 300,
      step: 25,
      "onUpdate:modelValue": (v: number) => { value.value = v; seen.push(v); },
    }));
    const slider = c.querySelector(".hk-slider") as HTMLElement;
    pinRect(slider);
    slider.dispatchEvent(pointer("pointerdown", 100)); // exact middle → 200
    expect(seen).toEqual([200]);
    window.dispatchEvent(pointer("pointermove", 200)); // right edge → 300
    window.dispatchEvent(pointer("pointerup", 200));
    expect(seen).toEqual([200, 300]);
    window.dispatchEvent(pointer("pointermove", 0)); // released: no further emit
    expect(seen).toEqual([200, 300]);
  });

  it("steps from the keyboard and clamps at the bounds", async () => {
    const seen: number[] = [];
    const value = ref(275);
    const c = mount(() => h(HkSlider, {
      modelValue: value.value,
      min: 100,
      max: 300,
      step: 25,
      "onUpdate:modelValue": (v: number) => { value.value = v; seen.push(v); },
    }));
    const slider = c.querySelector(".hk-slider") as HTMLElement;
    slider.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await nextTick(); // let the controlled parent feed the new value back
    expect(seen).toEqual([300]);
    slider.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await nextTick();
    // Clamped at max: ArrowRight again emits nothing.
    expect(seen).toEqual([300]);
    slider.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    await nextTick();
    expect(seen).toEqual([300, 100]);
  });

  it("ignores pointers and keys while disabled", () => {
    const seen: number[] = [];
    const c = mount(() => h(HkSlider, {
      modelValue: 100,
      min: 100,
      max: 300,
      step: 25,
      disabled: true,
      "onUpdate:modelValue": (v: number) => seen.push(v),
    }));
    const slider = c.querySelector(".hk-slider") as HTMLElement;
    pinRect(slider);
    slider.dispatchEvent(pointer("pointerdown", 200));
    slider.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(seen).toEqual([]);
    expect(slider.getAttribute("aria-disabled")).toBe("true");
    expect(slider.getAttribute("tabindex")).toBe("-1");
  });

  it("renders one tick per stop when showTicks is set", () => {
    const c = mount(() => h(HkSlider, { modelValue: 200, min: 100, max: 300, step: 25, showTicks: true }));
    expect(c.querySelectorAll(".hk-slider-tick").length).toBe(9);
    // 100..200 inclusive sit at or left of the value.
    expect(c.querySelectorAll(".hk-slider-tick[data-active]").length).toBe(5);
    const bare = mount(() => h(HkSlider, { modelValue: 200, min: 100, max: 300, step: 25 }));
    expect(bare.querySelectorAll(".hk-slider-tick").length).toBe(0);
  });

  it("formats the aria value text through formatValue", () => {
    const c = mount(() => h(HkSlider, {
      modelValue: 175,
      min: 100,
      max: 300,
      step: 25,
      formatValue: (v: number) => `${v}%`,
    }));
    expect((c.querySelector(".hk-slider") as HTMLElement).getAttribute("aria-valuetext")).toBe("175%");
  });
});
