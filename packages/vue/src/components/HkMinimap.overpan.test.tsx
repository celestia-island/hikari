import { afterEach, describe, expect, it } from "vitest";
import { createApp, h } from "vue";

import HkMinimap from "./HkMinimap";

/**
 * HkMinimap `overpan` contract (PR body, mutation table):
 *  - the default keeps the historical map — content inflated by half its
 *    own extent on every side (floored at 30% of the viewport) — so every
 *    other consumer's card is unchanged (MUT:overpan-default — a different
 *    default reddens the "historical" line);
 *  - `overpan={0}` removes the inflation: the picture fills the card
 *    (MUT:overpan-zero — clamping the floor back to a positive value
 *    reddens the "fills" line).
 *
 * The thumbnail's drawn width is content.w * scale, with scale =
 * min(200 / mapW, 110 / mapH): 2400×1504 content in a 1300×830 viewport
 * gives a 4800×3008 historical map (scale 110/3008) and a 2400×1504
 * no-overpan map (scale 110/1504).
 */
const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

function mountImageMap(props: Record<string, unknown>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({
    render: () =>
      h(HkMinimap, {
        imageSrc: "/pic.png",
        imageBounds: { x: 0, y: 0, w: 2400, h: 1504 },
        contentBounds: { x: 0, y: 0, w: 2400, h: 1504 },
        viewportWidth: 1300,
        viewportHeight: 830,
        zoom: 1.2,
        ...props,
      }),
  });
  app.mount(container);
  mounts.push({ app, container });
  const image = () => container.querySelector(".hk-minimap-svg image");
  return { image, width: () => parseFloat(image()!.getAttribute("width")!) };
}

describe("HkMinimap overpan", () => {
  it("keeps the historical map by default (half the content again on every side)", () => {
    const s = mountImageMap({});
    expect(s.image()).not.toBeNull();
    expect(s.width()).toBeCloseTo((2400 * 110) / 3008, 3);
  });

  it("draws the picture across the card at overpan 0", () => {
    const s = mountImageMap({ overpan: 0 });
    expect(s.width()).toBeCloseTo((2400 * 110) / 1504, 3);
  });

  it("treats a non-positive or non-finite overpan as none", () => {
    expect(mountImageMap({ overpan: -1 }).width()).toBeCloseTo((2400 * 110) / 1504, 3);
    expect(mountImageMap({ overpan: Number.NaN }).width()).toBeCloseTo((2400 * 110) / 1504, 3);
  });
});
