/**
 * Claims and the mutation each pins (PR body mutation table):
 *  - the instance exposes reposition() and two calls schedule exactly one
 *    frame-coalesced positioning pass — MUT:popover-reposition-expose (drop
 *    the expose) reddens the typeof check;
 *  - the exposed call is the scheduler, not the synchronous compute —
 *    MUT:popover-reposition-sync (expose computePosition) reddens the frame
 *    count: the synchronous form positions inline and schedules no frame.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref } from "vue";

import HkPopover from "./HkPopover";

const apps: ReturnType<typeof createApp>[] = [];

let originalRect: typeof HTMLElement.prototype.getBoundingClientRect | null = null;

afterEach(() => {
  if (originalRect) HTMLElement.prototype.getBoundingClientRect = originalRect;
  originalRect = null;
  vi.unstubAllGlobals();
  for (const app of apps.splice(0)) app.unmount();
  document.body
    .querySelectorAll(".hk-popover-panel, .hk-popover-scrim, .hk-popover-backdrop")
    .forEach((el) => el.remove());
});

describe("HkPopover reposition()", () => {
  it("is exposed and schedules one coalesced positioning pass per call", async () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback): number => {
      frames.push(cb);
      return frames.length;
    });
    vi.stubGlobal("cancelAnimationFrame", () => {});
    // happy-dom lays nothing out; give the anchor and the panel real boxes
    // so a positioning pass completes instead of re-scheduling on a 0×0
    // panel (which would mask a synchronous compute behind the same frame
    // count the scheduler produces).
    originalRect = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      const panel = this.classList.contains("hk-popover-panel");
      const w = panel ? 120 : 40;
      const h = panel ? 60 : 20;
      return { x: 0, y: 0, top: 0, left: 0, right: w, bottom: h, width: w, height: h, toJSON() {} } as DOMRect;
    };
    const container = document.createElement("div");
    document.body.appendChild(container);
    const anchor = document.createElement("button");
    container.appendChild(anchor);
    const open = ref(false);
    const popover = ref<{ reposition?: () => void } | null>(null);
    const app = createApp({
      setup() {
        return () =>
          h(
            HkPopover,
            {
              ref: popover,
              modelValue: open.value,
              "onUpdate:modelValue": (v: boolean) => { open.value = v; },
              anchorRef: anchor,
              title: "probe",
            },
            () => h("div", { class: "probe-body" }, "content"),
          );
      },
    });
    apps.push(app);
    app.mount(container);
    open.value = true;
    await nextTick();
    expect(typeof popover.value?.reposition, "the instance exposes reposition()").toBe("function");
    frames.length = 0;
    popover.value!.reposition!();
    popover.value!.reposition!();
    // Exactly one frame for two calls: the scheduler coalesces. A
    // synchronous compute would schedule no frame (0) — the count tells the
    // two apart without any layout.
    expect(frames.length, "two calls coalesce into one scheduled frame").toBe(1);
  });
});
