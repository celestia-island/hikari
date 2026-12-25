/**
 * HkPopover root-flip repositioning (verification round 2, 2026-12-24).
 *
 * The root a panel paints from is part of its positioning frame: an
 * above-titlebar surface is clamped against the RAW window — no app-chrome
 * band floor (runtime/popupBounds, `rawWindow`). HkModalBreadcrumb passes
 * its own root decision down as `aboveChrome`, and a host can flip that
 * root while a panel is OPEN (the strip re-decides its root when its
 * header turns into a caption band). Without a watcher on the prop the
 * panel would MOVE to the new root but keep coordinates computed from the
 * OLD frame until the next resize or anchor change. The observable here
 * is the frame the next positioning pass asks for: `popupViewportRect`
 * must be re-queried with the NEW `rawWindow` value after the flip.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref } from "vue";

/** Every `rawWindow` the panel's positioning asked for, in call order. */
const frames = vi.hoisted(() => [] as boolean[]);
vi.mock("../runtime/popupBounds", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../runtime/popupBounds")>();
  return {
    ...actual,
    popupViewportRect: (win: Window | null | undefined, opts?: { rawWindow?: boolean }) => {
      frames.push(!!opts?.rawWindow);
      return actual.popupViewportRect(win, opts);
    },
  };
});

import HkPopover from "./HkPopover";

const apps: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

/** happy-dom lays nothing out: a 0×0 panel makes computePosition re-schedule
 *  forever before it ever reaches the frame query, so lend every element a
 *  box — the panel a real one, everything else a small anchor-sized one. */
const originalRect = HTMLElement.prototype.getBoundingClientRect;
function stubBoxes(): void {
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    const panel = this.classList.contains("hk-popover-panel");
    const w = panel ? 120 : 40;
    const h = panel ? 60 : 20;
    return { x: 0, y: 0, top: 0, left: 0, right: w, bottom: h, width: w, height: h, toJSON() {} } as DOMRect;
  };
}

afterEach(() => {
  HTMLElement.prototype.getBoundingClientRect = originalRect;
  for (const { app, container } of apps.splice(0)) {
    app.unmount();
    container.remove();
  }
  document.body
    .querySelectorAll(".hk-popover-panel, .hk-popover-scrim, .hk-popover-backdrop")
    .forEach((el) => el.remove());
  frames.length = 0;
});

/** Let the scheduled positioning pass (onceFrame) run. */
function settleFrames(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 60));
}

describe("HkPopover repositions when its root flips while open", () => {
  it("re-queries the viewport frame with the NEW rawWindow after aboveChrome flips", async () => {
    stubBoxes();
    const container = document.createElement("div");
    document.body.appendChild(container);
    const anchor = document.createElement("button");
    container.appendChild(anchor);
    const open = ref(false);
    const aboveChrome = ref(false);
    const app = createApp({
      render: () =>
        h(
          HkPopover as never,
          {
            modelValue: open.value,
            anchorRef: anchor,
            title: "probe",
            aboveChrome: aboveChrome.value,
            "onUpdate:modelValue": (v: boolean) => { open.value = v; },
          },
          () => h("div", { class: "probe-body" }, "content"),
        ),
    });
    app.mount(container);
    apps.push({ app, container });

    open.value = true;
    await nextTick();
    await nextTick();
    await settleFrames();
    expect(frames.length, "an open panel must have positioned itself at least once").toBeGreaterThan(0);
    expect(frames[frames.length - 1], "in the overlay root the frame is the app-chrome one").toBe(false);

    const callsBefore = frames.length;
    aboveChrome.value = true;
    await nextTick();
    await nextTick();
    await settleFrames();
    expect(frames.length, "the root flip must schedule a positioning pass").toBeGreaterThan(callsBefore);
    expect(
      frames[frames.length - 1],
      "the pass after the flip must clamp against the RAW window",
    ).toBe(true);
  });
});
