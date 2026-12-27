import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref } from "vue";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

vi.mock("../i18n/context", () => ({
  useI18n: () => ({
    t: (key: string, fallback?: string) => ({ "hikari::mediaSlider.start": "Anfang", "hikari::mediaSlider.end": "Ende" } as Record<string, string>)[key] ?? fallback ?? key,
    locale: { value: "en" },
  }),
}));

import HkMediaSlider from "./HkMediaSlider";

/**
 * HkMediaSlider contract (the seek/volume primitive): the 2026-11-11
 * rail-inset geometry — thumb parked on 0/1 rests ON the rail, buffered and
 * fill widths anchor at the rail start (rounded pill caps), presses map
 * into the inset rail. The nested precision editor this shares visual
 * language with is pinned in hikari's HkSlider suite.
 *
 * Repo test convention: raw createApp + document queries.
 */

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mountSlider(ratio: number, buffered = 0) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const seen: Array<number> = [];
  const app = createApp({
    setup: () => () =>
      h(HkMediaSlider, {
        ratio,
        buffered,
        ariaLabel: "Seek",
        "onUpdate:ratio": (v: number) => seen.push(v),
      }),
  });
  app.mount(container);
  mounts.push({ app, container });
  const slider = container.querySelector(".hk-media-slider") as HTMLElement;
  return { slider, seen };
}

function pinRect(slider: HTMLElement) {
  Object.defineProperty(slider, "getBoundingClientRect", {
    configurable: true,
    value: () =>
      ({ left: 0, width: 200, height: 6, top: 0, right: 200, bottom: 6, x: 0, y: 0 }) as DOMRect,
  });
}

function pointer(type: string, clientX: number) {
  return new PointerEvent(type, { bubbles: true, clientX, pointerId: 1, pointerType: "mouse" });
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

describe("HkMediaSlider — the inset rail", () => {
  it("keeps endpoint thumbs ON the rail with pill fills", () => {
    // Source contract: fill and buffered caps are rounded like the track's
    // left cap (2026-12-23 user report: a flat start squared it off).
    const here = dirname(fileURLToPath(import.meta.url));
    const scss = readFileSync(join(here, "HkMediaSlider.scss"), "utf-8");
    const fill = scss.match(/\.hk-media-slider-fill\s*{[^}]*}/)?.[0] ?? "";
    expect(fill).toContain("border-radius: var(--radius-full, 9999px);");
    expect(fill).not.toContain("border-radius: 0 ");
    expect(fill).toContain("inset: 0 auto 0 var(--hk-media-slider-rail-inset, 6px)");
    const buffered = scss.match(/\.hk-media-slider-buffered\s*{[^}]*}/)?.[0] ?? "";
    expect(buffered).toContain("border-radius: var(--radius-full, 9999px);");
    expect(buffered).not.toContain("border-radius: 0 ");

    const atEnd = mountSlider(1);
    expect(
      (atEnd.slider.querySelector(".hk-media-slider-thumb") as HTMLElement).style.left,
    ).toBe("calc(100% - 6px)");
    expect(
      (atEnd.slider.querySelector(".hk-media-slider-fill") as HTMLElement).style.width,
    ).toBe("calc(100% - 12px)");
    expect(atEnd.slider.style.getPropertyValue("--hk-media-slider-rail-inset")).toBe("6px");

    const atStart = mountSlider(0);
    expect(
      (atStart.slider.querySelector(".hk-media-slider-thumb") as HTMLElement).style.left,
    ).toBe("calc(0% + 6px)");
    expect(
      (atStart.slider.querySelector(".hk-media-slider-fill") as HTMLElement).style.width,
    ).toBe("calc(0% - 0px)");
  });

  it("anchors the buffered bar at the rail start ahead of the fill", () => {
    const { slider } = mountSlider(0.25, 0.5);
    expect(
      (slider.querySelector(".hk-media-slider-buffered") as HTMLElement).style.width,
    ).toBe("calc(50% - 6px)");
    expect(
      (slider.querySelector(".hk-media-slider-fill") as HTMLElement).style.width,
    ).toBe("calc(25% - 3px)");
    expect(
      (slider.querySelector(".hk-media-slider-thumb") as HTMLElement).style.left,
    ).toBe("calc(25% + 3px)");
  });

  it("omits the buffered bar when nothing is buffered", () => {
    const { slider } = mountSlider(0.5);
    expect(slider.querySelector(".hk-media-slider-buffered")).toBeNull();
    expect(
      (slider.querySelector(".hk-media-slider-fill") as HTMLElement).style.width,
    ).toBe("calc(50% - 6px)");
  });

  it("maps presses into the inset rail and saturates outside", () => {
    const { slider, seen } = mountSlider(0);
    pinRect(slider);
    // 200px rect, 6px insets → a 188px rail: the rail start/mid/end land on
    // clientX 6/100/194; presses outside saturate.
    slider.dispatchEvent(pointer("pointerdown", 6));
    expect(seen).toEqual([0]);
    slider.dispatchEvent(pointer("pointerdown", 100));
    expect(seen).toEqual([0, 0.5]);
    slider.dispatchEvent(pointer("pointerdown", 194));
    expect(seen).toEqual([0, 0.5, 1]);
    // Presses before the rail start clamp (the old full-width mapping would
    // emit 3/200 instead of 0).
    slider.dispatchEvent(pointer("pointerdown", 3));
    expect(seen).toEqual([0, 0.5, 1, 0]);
  });

  // A rail too thin to measure reports no position at all — the Rust
  // mirror's None → no-emit parity, and the only rule that keeps a RANGE
  // from collapsing when its track hides mid-drag —
  // MUT:slider-degenerate-reassert (fall back to props.ratio) reddens it.
  it("emits nothing from a rail too thin to measure", () => {
    const { slider, seen } = mountSlider(0.5);
    // 10px rect is thinner than both insets (12px).
    pinRect(slider);
    Object.defineProperty(slider, "getBoundingClientRect", {
      configurable: true,
      value: () =>
        ({ left: 0, width: 10, height: 6, top: 0, right: 10, bottom: 6, x: 0, y: 0 }) as DOMRect,
    });
    slider.dispatchEvent(pointer("pointerdown", 5));
    expect(seen).toEqual([]);
  });
});

/**
 * Range mode claims and the mutation each pins:
 *  - a present `ratioEnd` renders two focusable thumbs and a selection band
 *    instead of the fill — MUT:range-no-band (render the fill) reddens it;
 *  - the start thumb cannot cross the end and vice versa —
 *    MUT:range-no-clamp (emit the raw ratio) reddens both;
 *  - a press on the track grabs the NEARER end — MUT:range-grab-far
 *    (always grab the start) reddens it;
 *  - arrow keys step the focused end — MUT:range-no-key (ignore keys)
 *    reddens it;
 *  - without `ratioEnd` the single-track contract is untouched —
 *    MUT:range-mode-unconditional (treat every track as a range) reddens it.
 */
describe("HkMediaSlider — range mode", () => {
  // The family focus halo on the range thumbs, in both the Vue sheet and
  // its vendored mirror — MUT:range-no-focus-ring (drop the rule) reddens
  // both halves.
  it("gives the range thumbs the family focus ring", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const vue = readFileSync(join(here, "HkMediaSlider.scss"), "utf8");
    const mirror = readFileSync(join(here, "../../../../packages/components/src/styles/vue-mirror/components/HkMediaSlider.scss"), "utf8");
    const rule = /\.hk-media-slider--range \.hk-media-slider-thumb:focus-visible\s*\{\s*outline: none;\s*box-shadow: 0 0 0 2px rgb\(var\(--color-primary\) \/ 40%\);\s*\}/;
    expect(vue).toMatch(rule);
    expect(mirror).toMatch(rule);
  });


  function mountRange(start: number, end: number) {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const seen: Array<[string, number]> = [];
    const startRef = ref(start);
    const endRef = ref(end);
    const app = createApp({
      setup: () => () =>
        h(HkMediaSlider, {
          ratio: startRef.value,
          ratioEnd: endRef.value,
          ariaLabel: "Segment",
          "onUpdate:ratio": (v: number) => {
            seen.push(["start", v]);
            startRef.value = v;
          },
          "onUpdate:ratioEnd": (v: number) => {
            seen.push(["end", v]);
            endRef.value = v;
          },
        }),
    });
    app.mount(container);
    mounts.push({ app, container });
    const slider = container.querySelector(".hk-media-slider") as HTMLElement;
    pinRect(slider);
    return { slider, seen };
  }

  it("renders two focusable thumbs and a selection band instead of the fill", () => {
    const { slider } = mountRange(0.25, 0.75);
    expect(slider.classList.contains("hk-media-slider--range")).toBe(true);
    expect(slider.getAttribute("role")).toBe("group");
    expect(slider.querySelector(".hk-media-slider-fill")).toBeNull();
    const band = slider.querySelector(".hk-media-slider-selection") as HTMLElement;
    expect(band.style.left).toBe("calc(25% + 3px)");
    expect(band.style.width).toBe("calc(50% - 6px)");
    const thumbs = [...slider.querySelectorAll('[role="slider"]')];
    expect(thumbs).toHaveLength(2);
    expect(thumbs.map((t) => t.getAttribute("tabindex"))).toEqual(["0", "0"]);
    expect(thumbs.map((t) => t.getAttribute("aria-valuenow"))).toEqual(["25", "75"]);
    expect(thumbs[1].getAttribute("aria-valuemin")).toBe("25");
    // The end words are localized, never bare English —
    // MUT:range-label-english (hardcode start/end) reddens this.
    expect(thumbs.map((t) => t.getAttribute("aria-label"))).toEqual(["Segment Anfang", "Segment Ende"]);
  });

  it("keeps the start from crossing the end and the end from crossing the start", async () => {
    const { slider, seen } = mountRange(0.2, 0.8);
    const [startThumb, endThumb] = [...slider.querySelectorAll('[role="slider"]')];
    // Press the start thumb and drag it past the end (clientX 194 → 1.0):
    // it pins to the end instead of crossing it.
    startThumb!.dispatchEvent(pointer("pointerdown", 50));
    window.dispatchEvent(pointer("pointermove", 194));
    expect(seen.at(-1)).toEqual(["start", 0.8]);
    window.dispatchEvent(pointer("pointerup", 194));
    // The host writes the new start back before the next gesture (one
    // render between the two drags, as a real pointer sequence has).
    await nextTick();
    // The other way round.
    endThumb!.dispatchEvent(pointer("pointerdown", 160));
    window.dispatchEvent(pointer("pointermove", 6));
    expect(seen.at(-1)).toEqual(["end", 0.8]);
    window.dispatchEvent(pointer("pointerup", 6));
    await nextTick();
    const now = [...slider.querySelectorAll('[role="slider"]')].map((t) => t.getAttribute("aria-valuenow"));
    // The start pinned to 0.8 and the end, dragged to 0, pinned to the
    // start's CURRENT value — 0.8 — rather than crossing it.
    expect(now).toEqual(["80", "80"]);
  });

  // A track that becomes unmeasurable MID-DRAG must not collapse the range:
  // the drag emits nothing rather than re-asserting one end —
  // MUT:range-collapse-on-hide (re-assert the start on a degenerate rail)
  // reddens this.
  it("keeps the range when the track hides mid-drag", () => {
    const { slider, seen } = mountRange(0.2, 0.8);
    const [, endThumb] = [...slider.querySelectorAll('[role="slider"]')];
    endThumb!.dispatchEvent(pointer("pointerdown", 160));
    Object.defineProperty(slider, "getBoundingClientRect", {
      configurable: true,
      value: () =>
        ({ left: 0, width: 0, height: 0, top: 0, right: 0, bottom: 0, x: 0, y: 0 }) as DOMRect,
    });
    window.dispatchEvent(pointer("pointermove", 6));
    expect(seen).toEqual([]);
    window.dispatchEvent(pointer("pointerup", 6));
  });

  // A thumb press reaches its OWN end even when the two overlap (a fresh
  // segment starts collapsed) — MUT:range-overlap-grabs-start (bubbling to
  // the track's nearest-end rule) reddens this.
  it("grabs the end thumb when both overlap", () => {
    const { slider, seen } = mountRange(0.5, 0.5);
    const [, endThumb] = [...slider.querySelectorAll('[role="slider"]')];
    endThumb!.dispatchEvent(pointer("pointerdown", 100));
    window.dispatchEvent(pointer("pointermove", 160));
    expect(seen.at(-1)?.[0]).toBe("end");
    expect(seen.at(-1)?.[1]).toBeCloseTo(0.8, 1);
    window.dispatchEvent(pointer("pointerup", 160));
  });

  // An EXACT tie (0.5 between 0.25 and 0.75 — equal distances in f64,
  // unlike 0.2/0.8 which differ by an ulp) goes to the START on both
  // runtimes — MUT:range-tie-to-end (flip the comparison) reddens this.
  it("breaks an exact mid-rail tie toward the start", () => {
    const { slider, seen } = mountRange(0.25, 0.75);
    slider.dispatchEvent(pointer("pointerdown", 100));
    expect(seen).toEqual([["start", 0.5]]);
    slider.dispatchEvent(pointer("pointerup", 100));
  });

  // The arrow keys land on values the cross-end clamp accepts, and a
  // disabled range keeps its thumbs out of the Tab order —
  // MUT:range-tabindex-always (tabindex 0 even when disabled) reddens the
  // last. The 0..1 clamp itself is EQUIVALENT here (emitAt already pins
  // each end to the other, both inside 0..1), so no MUT id claims it on
  // this side; the Rust mirror's pure function pins the saturation.
  it("saturates on the arrow keys and drops the Tab stop when disabled", () => {
    const { slider, seen } = mountRange(0.98, 0.99);
    const [startThumb, endThumb] = [...slider.querySelectorAll('[role="slider"]')];
    startThumb!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    endThumb!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", shiftKey: true, bubbles: true }));
    expect(seen).toEqual([["start", 0.99], ["end", 0.98]]);
    const disabledContainer = document.createElement("div");
    document.body.appendChild(disabledContainer);
    const app = createApp({
      setup: () => () => h(HkMediaSlider, { ratio: 0.2, ratioEnd: 0.8, disabled: true, ariaLabel: "Locked" }),
    });
    app.mount(disabledContainer);
    mounts.push({ app, container: disabledContainer });
    const locked = [...disabledContainer.querySelectorAll<HTMLElement>('[role="slider"]')];
    expect(locked.map((t) => t.getAttribute("tabindex"))).toEqual([null, null]);
    expect(locked.map((t) => t.getAttribute("aria-label"))).toEqual(["Locked Anfang", "Locked Ende"]);
  });

  // No track label: the thumb names are the bare localized words, with no
  // leading space — MUT:range-label-leading-space (the `${ariaLabel ?? ""} ${word}`
  // form) reddens this.
  it("names the thumbs with the bare end words when the track has no label", () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({
      setup: () => () => h(HkMediaSlider, { ratio: 0.2, ratioEnd: 0.8 }),
    });
    app.mount(container);
    mounts.push({ app, container });
    expect([...container.querySelectorAll('[role="slider"]')].map((t) => t.getAttribute("aria-label"))).toEqual(["Anfang", "Ende"]);
  });

  it("grabs the nearer end on a track press", () => {
    const { slider, seen } = mountRange(0.2, 0.8);
    // Mid-rail (clientX 100 → 0.5) is exactly between 0.2 and 0.8: the
    // start wins the tie (Vue's `<=`, the Rust mirror the same).
    slider.dispatchEvent(pointer("pointerdown", 100));
    expect(seen).toEqual([["start", 0.5]]);
    slider.dispatchEvent(pointer("pointerup", 100));
    slider.dispatchEvent(pointer("pointerdown", 194));
    expect(seen.at(-1)).toEqual(["end", 1]);
  });

  it("steps the focused end with the arrow keys", () => {
    const { slider, seen } = mountRange(0.2, 0.8);
    const [startThumb, endThumb] = [...slider.querySelectorAll('[role="slider"]')];
    startThumb!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(seen.at(-1)).toEqual(["start", 0.25]);
    endThumb!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", shiftKey: true, bubbles: true }));
    expect(seen.at(-1)).toEqual(["end", 0.79]);
    // Other keys are left alone.
    startThumb!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(seen).toHaveLength(2);
  });

  it("leaves the single-track contract untouched without ratioEnd", () => {
    const { slider } = mountSlider(0.3);
    expect(slider.classList.contains("hk-media-slider--range")).toBe(false);
    expect(slider.getAttribute("role")).toBe("slider");
    expect(slider.querySelectorAll('[role="slider"]')).toHaveLength(0);
    expect(slider.querySelector(".hk-media-slider-selection")).toBeNull();
  });
});
