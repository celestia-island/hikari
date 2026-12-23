/* HkSlider vertical mode: the same inset rail turned 90° — values climb
 * bottom→top, positions move from `left` to `top`, and the pointer maps off
 * the track's bottom edge. The horizontal output is pinned UNCHANGED by the
 * sibling suite (HkSlider.test.tsx) and re-asserted here for the two
 * attributes this feature could have leaked into it. */

import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, nextTick, ref } from "vue";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import HkSlider from "./HkSlider";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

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

/** An upright 18×200 track pinned at the origin so the drag math is exact
 *  (md inset 7 ⇒ a 186 px drawable rail). */
function pinUprightRect(slider: HTMLElement) {
  Object.defineProperty(slider, "getBoundingClientRect", {
    configurable: true,
    value: () =>
      ({ left: 0, width: 18, height: 200, top: 0, right: 18, bottom: 200, x: 0, y: 0 }) as DOMRect,
  });
}

function pointer(type: string, clientX: number, clientY: number) {
  return new PointerEvent(type, {
    bubbles: true,
    clientX,
    clientY,
    pointerId: 1,
    pointerType: "touch",
  });
}

const styleOf = (c: HTMLElement, selector: string) =>
  (c.querySelector(selector) as HTMLElement).style;

describe("HkSlider vertical", () => {
  it("announces the orientation and moves every inline position to `top`", () => {
    const c = mount(() =>
      h(HkSlider, { modelValue: 200, min: 100, max: 300, step: 25, vertical: true }),
    );
    const root = c.querySelector(".hk-slider") as HTMLElement;
    expect(root.getAttribute("class")).toBe("hk-slider is-vertical");
    expect(root.getAttribute("role")).toBe("slider");
    expect(root.getAttribute("aria-orientation")).toBe("vertical");
    expect(root.getAttribute("aria-valuenow")).toBe("200");
    expect(root.style.getPropertyValue("--hk-slider-rail-inset")).toBe("7px");
    // The thumb rides `top` (mirrored: half way up is still the middle).
    const thumb = styleOf(c, ".hk-slider-thumb");
    expect(thumb.top).toBe("calc(50% + 0px)");
    expect(thumb.left).toBe("");
    // The fill is an upright bar: its EXTENT is the height, not the width.
    const fill = styleOf(c, ".hk-slider-fill");
    expect(fill.height).toBe("calc(50% - 7px)");
    expect(fill.width).toBe("");
  });

  it("parks the thumb on the rail at both ends — low end at the bottom", () => {
    const low = mount(() =>
      h(HkSlider, { modelValue: 100, min: 100, max: 300, step: 25, vertical: true }),
    );
    expect(styleOf(low, ".hk-slider-thumb").top).toBe("calc(100% - 7px)");
    // The fill is the covered RAIL LENGTH (rounded cap at the bottom edge):
    // nothing at the low end, the whole inset rail at the high end.
    expect(styleOf(low, ".hk-slider-fill").height).toBe("calc(0% - 0px)");
    const high = mount(() =>
      h(HkSlider, { modelValue: 300, min: 100, max: 300, step: 25, vertical: true }),
    );
    expect(styleOf(high, ".hk-slider-thumb").top).toBe("calc(0% + 7px)");
    expect(styleOf(high, ".hk-slider-fill").height).toBe("calc(100% - 14px)");
  });

  it("uses the small size's inset when upright", () => {
    // 65 is the exact middle of 10..120.
    const c = mount(() =>
      h(HkSlider, { modelValue: 65, min: 10, max: 120, size: "sm", vertical: true }),
    );
    const root = c.querySelector(".hk-slider") as HTMLElement;
    expect(root.getAttribute("data-size")).toBe("sm");
    expect(root.style.getPropertyValue("--hk-slider-rail-inset")).toBe("6px");
    expect(styleOf(c, ".hk-slider-thumb").top).toBe("calc(50% + 0px)");
    expect(styleOf(c, ".hk-slider-fill").height).toBe("calc(50% - 6px)");
  });

  it("stacks the tick dots bottom→top", () => {
    const c = mount(() =>
      h(HkSlider, {
        modelValue: 100,
        min: 100,
        max: 300,
        step: 25,
        showTicks: true,
        vertical: true,
      }),
    );
    const ticks = c.querySelectorAll<HTMLElement>(".hk-slider-tick");
    // The first stop sits at the rail's BOTTOM edge, the last at its top.
    expect(ticks[0].style.top).toBe("calc(100% - 8px)");
    expect(ticks[ticks.length - 1].style.top).toBe("calc(0% + 8px)");
    for (const tick of ticks) expect(tick.style.left).toBe("");
  });

  it("maps the pointer off the bottom edge, on press and while dragging", async () => {
    const seen: number[] = [];
    const value = ref(100);
    const c = mount(() =>
      h(HkSlider, {
        modelValue: value.value,
        min: 100,
        max: 300,
        step: 25,
        vertical: true,
        "onUpdate:modelValue": (v: number) => {
          value.value = v;
          seen.push(v);
        },
      }),
    );
    const slider = c.querySelector(".hk-slider") as HTMLElement;
    pinUprightRect(slider);
    // x is irrelevant for an upright rail: only the height decides.
    slider.dispatchEvent(pointer("pointerdown", 999, 100)); // exact middle → 200
    await nextTick(); // the controlled parent feeds the value back
    expect(seen).toEqual([200]);
    window.dispatchEvent(pointer("pointermove", 0, 0)); // top edge → 300
    await nextTick();
    expect(seen).toEqual([200, 300]);
    window.dispatchEvent(pointer("pointermove", 18, 200)); // bottom edge → 100
    await nextTick();
    expect(seen).toEqual([200, 300, 100]);
    // A quarter up the rail: 100 + 0.25·200 = 150.
    window.dispatchEvent(pointer("pointermove", 9, 150));
    expect(seen).toEqual([200, 300, 100, 150]);
    window.dispatchEvent(pointer("pointerup", 9, 150));
    window.dispatchEvent(pointer("pointermove", 9, 0)); // released: no further emit
    expect(seen).toEqual([200, 300, 100, 150]);
  });

  it("keeps the keyboard contract upright: ArrowUp is more, ArrowDown less", async () => {
    const seen: number[] = [];
    const value = ref(150);
    const c = mount(() =>
      h(HkSlider, {
        modelValue: value.value,
        min: 100,
        max: 300,
        step: 25,
        vertical: true,
        "onUpdate:modelValue": (v: number) => {
          value.value = v;
          seen.push(v);
        },
      }),
    );
    const slider = c.querySelector(".hk-slider") as HTMLElement;
    slider.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    await nextTick();
    slider.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await nextTick();
    slider.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await nextTick();
    expect(seen).toEqual([175, 150, 125]);
    slider.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    await nextTick();
    expect(seen.at(-1)).toBe(300);
  });

  it("stays inert while disabled, upright too", () => {
    const seen: number[] = [];
    const c = mount(() =>
      h(HkSlider, {
        modelValue: 150,
        min: 100,
        max: 300,
        vertical: true,
        disabled: true,
        "onUpdate:modelValue": (v: number) => seen.push(v),
      }),
    );
    const slider = c.querySelector(".hk-slider") as HTMLElement;
    expect(slider.getAttribute("class")).toBe("hk-slider is-vertical is-disabled");
    expect(slider.getAttribute("aria-disabled")).toBe("true");
    expect(slider.getAttribute("tabindex")).toBe("-1");
    pinUprightRect(slider);
    slider.dispatchEvent(pointer("pointerdown", 9, 0));
    slider.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    expect(seen).toEqual([]);
  });

  it("leaves the horizontal output exactly as it was", () => {
    const c = mount(() => h(HkSlider, { modelValue: 200, min: 100, max: 300, step: 25 }));
    const root = c.querySelector(".hk-slider") as HTMLElement;
    expect(root.getAttribute("class")).toBe("hk-slider");
    expect(root.hasAttribute("aria-orientation")).toBe(false);
    const thumb = styleOf(c, ".hk-slider-thumb");
    expect(thumb.left).toBe("calc(50% + 0px)");
    expect(thumb.top).toBe("");
    const fill = styleOf(c, ".hk-slider-fill");
    expect(fill.width).toBe("calc(50% - 7px)");
    expect(fill.height).toBe("");
  });

  it("ships the upright rail in the sheet, with the hover scale de-translated", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const scss = readFileSync(join(here, "HkSlider.scss"), "utf-8");
    const block = (selector: string) => scss.match(new RegExp(`${selector}\\s*{[^}]*}`))?.[0] ?? "";
    expect(block("\\.hk-slider\\.is-vertical")).toContain("height: 100%");
    expect(block("\\.hk-slider\\.is-vertical::before")).toContain("height: auto");
    expect(block("\\.hk-slider\\.is-vertical \\.hk-slider-fill")).toContain(
      "border-radius: var(--radius-full, 9999px);",
    );
    expect(block("\\.hk-slider\\.is-vertical \\.hk-slider-fill")).not.toContain(
      "border-radius: var(--radius-full, 9999px) 0 0",
    );
    const thumb = block("\\.hk-slider\\.is-vertical \\.hk-slider-thumb");
    expect(thumb).toContain("transform: none");
    // The upright thumb is centered by margins, not by the horizontal rule's
    // translateY — and the hover rule must not reintroduce it.
    expect(thumb).toContain("margin-top: -7px");
    const hover = scss.match(
      /\.hk-slider\.is-vertical:not\(\.is-disabled\):hover \.hk-slider-thumb,\s*\.hk-slider\.is-vertical:not\(\.is-disabled\):active \.hk-slider-thumb\s*{[^}]*}/,
    )?.[0];
    expect(hover, "the vertical hover/press rule exists").toBeTruthy();
    expect(hover).toContain("transform: scale(1.15)");
    expect(hover).not.toContain("translateY");
  });
});
