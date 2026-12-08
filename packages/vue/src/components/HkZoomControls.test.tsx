import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, nextTick } from "vue";

import HkZoomControls from "./HkZoomControls";
import { setLocale } from "../i18n/context";
import jaBundle from "../i18n/locales/ja/components.json";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mount(node: ReturnType<typeof h>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => node });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

function cluster(props: Record<string, unknown> = {}) {
  return mount(h(HkZoomControls, props)) as HTMLElement;
}

function buttons(c: HTMLElement): HTMLButtonElement[] {
  return [...c.querySelectorAll("button")] as HTMLButtonElement[];
}

function readout(c: HTMLElement): HTMLElement {
  return c.querySelector(".hk-zoom-controls-percentage") as HTMLElement;
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

describe("HkZoomControls", () => {
  it("renders out, readout, in and reset on one row at 100%", () => {
    const c = cluster();
    const bs = buttons(c);
    expect(bs.length).toBe(3);
    expect(readout(c).textContent).toBe("100%");
    // Native disabled states at the resting level: both step buttons live.
    expect(bs[0].disabled).toBe(false);
    expect(bs[1].disabled).toBe(false);
    expect(bs[2].disabled).toBe(false);
    expect(bs[2].title).toBe("Reset to 100%");
  });

  it("clamps the step buttons at the bands, deriving from the current value", async () => {
    const c = cluster({ zoom: 400, maxZoom: 400 });
    const [out, inn, reset] = buttons(c);
    // Seeded at the ceiling: zoom-in renders disabled while reset stays enabled.
    expect(inn.disabled).toBe(true);
    expect(inn.className).toContain("hk-zoom-controls-button-disabled");
    expect(reset.disabled).toBe(false);
    // ...and zoom-out steps back down, which re-enables zoom-in.
    out.click();
    await nextTick();
    expect(readout(c).textContent).toBe("375%");
    expect(inn.disabled).toBe(false);

    const floor = cluster({ zoom: 25, minZoom: 25 });
    expect((floor.querySelectorAll("button")[0] as HTMLButtonElement).disabled).toBe(true);
  });

  it("applies the step to each direction", async () => {
    const c = cluster({ zoom: 100, step: 10 });
    buttons(c)[1].click(); // zoom in
    await Promise.resolve();
    expect(readout(c).textContent).toBe("110%");
    buttons(c)[0].click(); // zoom out
    await Promise.resolve();
    expect(readout(c).textContent).toBe("100%");
  });

  it("reset writes 100 unconditionally, even outside the bands", async () => {
    const c = cluster({ zoom: 150, step: 25, minZoom: 120, maxZoom: 140 });
    buttons(c)[2].click();
    await Promise.resolve();
    // 100 is below minZoom 120 — the reset lands there anyway (both halves).
    expect(readout(c).textContent).toBe("100%");
  });

  it("reports the clamped new value through onZoomChange after the write", async () => {
    const seen: number[] = [];
    const c = cluster({
      zoom: 90,
      step: 25,
      minZoom: 50,
      onZoomChange: (z: number) => seen.push(z),
    });
    buttons(c)[0].click(); // 90 - 25 = 65, above the floor of 50
    await nextTick();
    buttons(c)[2].click(); // reset -> 100
    await nextTick();
    expect(seen).toEqual([65, 100]);
  });

  it("does not write the prop back: the internal copy wins", async () => {
    const c = cluster({ zoom: 200 });
    buttons(c)[0].click();
    await Promise.resolve();
    expect(readout(c).textContent).toBe("175%");
    // The component re-renders from its own signal; a host that keeps its
    // prop at 200 cannot pull the level back.
    expect(readout(c).textContent).toBe("175%");
  });

  it("showPercentage: false removes the readout", () => {
    const c = cluster({ showPercentage: false });
    expect(c.querySelector(".hk-zoom-controls-percentage")).toBeNull();
    expect(buttons(c).length).toBe(3);
  });

  it("showSlider is declared but renders nothing (both halves)", () => {
    const c = cluster({ showSlider: true });
    expect(c.querySelector(".hk-zoom-controls-slider")).toBeNull();
    expect(c.querySelectorAll("input").length).toBe(0);
  });

  it("appends the host class after the container class", () => {
    const c = cluster({ class: "host-zoom-cluster" });
    expect(c.firstElementChild!.className).toBe("hk-zoom-controls host-zoom-cluster");
  });

  it("the reset tooltip reads the hikari::zoomControls.reset key", async () => {
    // The tooltip must come from the locale bundle, not a hard-coded
    // literal: under ja the key resolves to the bundle's value, which
    // differs from the English fallback a typo would silently render.
    await setLocale("ja");
    const c = cluster();
    expect(buttons(c)[2].title).toBe(jaBundle["hikari::zoomControls.reset"]);
    await setLocale("en");
  });
});
