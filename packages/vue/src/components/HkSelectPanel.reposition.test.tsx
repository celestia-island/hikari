/**
 * HkSelectPanel live re-placement (2026-12-12 chest field report — the
 * bottom-centred platform menu on a phone face).
 *
 * Before this change the popout was measured once per opening and on window
 * resize. A consumer that swaps the panel's CONTENT while it is already up
 * (cascade "back" to the full list, paging, a live filter widening the
 * result set) kept the geometry the OLD content produced (MUT:panel-observe,
 * MUT:no-observer): placed against
 * 142px of rows the host sat at top=731, the list then grew to 461px and
 * the host kept that top, so the bottom edge (1192) ran ~280px past a
 * 912px viewport and the rows below the fold could not be clicked.
 *
 * The contract these tests pin: while the DESKTOP popout is open, a change
 * in the panel's own box re-runs the placement pass, and the rest of the
 * surface's lifecycle stays as it was (no observer on the mobile sheet,
 * none after close, none accumulated across reopen cycles). Mutation table:
 * the PR body, MUT:panel-observe / MUT:sheet-guard / MUT:close-teardown /
 * MUT:unmount-teardown / MUT:frame-guard / MUT:arm-idempotent.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h, nextTick, ref } from "vue";
import type { ComponentPublicInstance } from "vue";

import HkSelectPanel from "./HkSelectPanel";

/**
 * Injectable ResizeObserver: happy-dom's own observer is inert (no layout
 * engine), so the callback is captured here and fired by the test exactly
 * like a real box change would. Same harness as HkAuthCard.test.tsx /
 * useSizeMorph.test.ts; the mutations behind these tests are listed in the
 * PR's mutation table.
 */
class FakeResizeObserver implements ResizeObserver {
  static instances: FakeResizeObserver[] = [];
  callback: () => void;
  observed: Element[] = [];
  disconnected = false;

  constructor(callback: (...args: never[]) => void) {
    this.callback = callback;
    FakeResizeObserver.instances.push(this);
  }
  observe(el: Element): void {
    this.observed.push(el);
  }
  unobserve(): void {}
  disconnect(): void {
    this.disconnected = true;
  }
}

const originalRO = globalThis.ResizeObserver;

/** The prototype that actually defines `offsetHeight` in this DOM
 *  implementation, so the stub below is portable across environments. */
function offsetHeightOwner(): object {
  let proto: object | null = Object.getPrototypeOf(document.createElement("div"));
  while (proto) {
    if (Object.getOwnPropertyDescriptor(proto, "offsetHeight")) return proto;
    proto = Object.getPrototypeOf(proto);
  }
  return HTMLElement.prototype;
}

const originalOffsetHeight = Object.getOwnPropertyDescriptor(
  offsetHeightOwner(),
  "offsetHeight",
);

/** Panel height every element reports for `offsetHeight` in a test. The
 *  positioning pass reads the popout's own box and nothing else, so one
 *  number is the whole layout model these tests need. */
let panelHeight = 0;

const originalInnerHeight = window.innerHeight;
const originalInnerWidth = window.innerWidth;

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

/** The chest rig: a trigger near the bottom of a 912px viewport, with a
 *  top-centred popout (the placement the report named). */
const CHEST_ANCHOR = { top: 873, bottom: 897, left: 40, right: 140, width: 100, height: 20 };
const VIEWPORT_H = 912;
const VIEWPORT_W = 1200;
const GUTTER = 16;

function setViewport(width: number, height: number): void {
  window.innerWidth = width;
  window.innerHeight = height;
  window.dispatchEvent(new Event("resize"));
}

function mountPanel(
  props: Record<string, unknown> = {},
  rect: Record<string, number> = CHEST_ANCHOR,
) {
  const container = document.createElement("div");
  document.body.appendChild(container);

  const open = ref(false);
  const anchorEl = ref<HTMLElement | null>(null);
  const Wrapper = defineComponent({
    setup() {
      return () =>
        h("div", [
          h(
            "button",
            {
              ref: (el: Element | ComponentPublicInstance | null) => {
                anchorEl.value = el instanceof HTMLElement ? el : null;
              },
              type: "button",
            },
            "platform",
          ),
          h(
            HkSelectPanel,
            {
              open: open.value,
              "onUpdate:open": (v: boolean) => { open.value = v; },
              anchorRef: anchorEl.value,
              title: "Platform",
              ...props,
            },
            { default: () => h("div", { class: "rows" }, "row") },
          ),
        ]);
    },
  });
  const app = createApp(Wrapper);
  mounts.push({ app, container });
  app.mount(container);

  const anchor = container.querySelector<HTMLButtonElement>("button");
  if (!anchor) throw new Error("the rig anchor failed to mount");
  anchor.getBoundingClientRect = () =>
    new DOMRect(rect.left, rect.top, rect.width, rect.height);
  return { open, container };
}

function popoutHost(): HTMLElement {
  const hosts = document.body.querySelectorAll<HTMLElement>(".hk-select-popout-host");
  const host = hosts[hosts.length - 1];
  if (!host) throw new Error("the desktop popout host did not mount");
  return host;
}

function popoutPanel(): HTMLElement {
  const panel = popoutHost().querySelector<HTMLElement>(".hk-select-popout");
  if (!panel) throw new Error("the desktop popout did not mount");
  return panel;
}

/** The observers a real box change would fire: only those that actually
 *  OBSERVE this element — one constructed but not pointed at the node is
 *  silent, exactly like the browser's (mutation table in the PR body). */
function observersWatching(el: Element): FakeResizeObserver[] {
  return FakeResizeObserver.instances.filter(
    (o) => !o.disconnected && o.observed.includes(el),
  );
}

/** Deliver one box change to every live watcher of `el` (a real
 *  ResizeObserver would deliver the same batch to both the placement
 *  observer and the overlay rail's), and report how many received it. */
function fireResizeOn(el: Element): number {
  const watchers = observersWatching(el);
  for (const o of watchers) o.callback();
  return watchers.length;
}

/** Let the coalesced placement frame run: the callback lands on the next
 *  animation frame, and its reactive write paints on the microtask after
 *  that. Two frames also absorb a callback queued by the same frame's
 *  write. */
async function settleFrame(): Promise<void> {
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  await nextTick();
}

/**
 * Wait until `predicate` holds, letting animation frames run. The surface
 * schedules its placement on a rAF, and a loaded CI box can deliver frames
 * later than the two frames {@link settleFrame} waits for; the wait is
 * bounded so a missing placement still fails the assertion that follows it
 * instead of hanging.
 */
async function until(predicate: () => boolean, frames = 20): Promise<void> {
  for (let i = 0; i < frames && !predicate(); i += 1) {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    await nextTick();
  }
}

async function openPanel(open: ReturnType<typeof ref<boolean>>): Promise<void> {
  await nextTick();
  open.value = true;
  await nextTick();
  await nextTick();
}

function topOf(host: HTMLElement): number {
  return Number.parseInt(host.style.top, 10);
}

beforeEach(() => {
  FakeResizeObserver.instances = [];
  panelHeight = 142;
  globalThis.ResizeObserver = FakeResizeObserver;
  Object.defineProperty(offsetHeightOwner(), "offsetHeight", {
    configurable: true,
    get: () => panelHeight,
  });
  setViewport(VIEWPORT_W, VIEWPORT_H);
});

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  globalThis.ResizeObserver = originalRO;
  if (originalOffsetHeight) {
    Object.defineProperty(offsetHeightOwner(), "offsetHeight", originalOffsetHeight);
  } else {
    Reflect.deleteProperty(offsetHeightOwner(), "offsetHeight");
  }
  window.innerWidth = originalInnerWidth;
  window.innerHeight = originalInnerHeight;
  document.body
    .querySelectorAll(
      ".hk-popover-panel, .hk-popover-scrim, .hk-select-popout, .hk-select-popout-host, .hk-select-sheet-panel, .hk-select-sheet-scrim",
    )
    .forEach((el) => el.remove());
});

describe("HkSelectPanel popout re-placement on content size change", () => {
  it("moves an open popout back into the viewport when its content grows", async () => {
    const { open } = mountPanel({ placement: "top-center" });
    await openPanel(open);

    const host = popoutHost();
    const panel = popoutPanel();
    // Short content: 873 - 4 - 142 = 727, and 727 + 142 = 869 fits.
    expect(topOf(host)).toBe(727);

    panelHeight = 461;
    // MUT:panel-observe: without an observer watching the live popout, this
    // delivery reaches nobody and the assertions below read the stale 727
    // (727 + 461 = 1188 runs past the 912px viewport).
    expect(
      fireResizeOn(panel),
      "the open popout must be watched for box changes",
    ).toBeGreaterThan(0);
    // The placement lands on an animation frame; wait for the write rather
    // than a fixed frame count.
    await until(() => topOf(host) !== 727);

    const top = topOf(host);
    expect(top).toBe(408);
    expect(top + 461).toBeLessThanOrEqual(VIEWPORT_H - GUTTER);
    // The placed side is unchanged: the clamp absorbed the growth instead of
    // flipping a panel that already sits above its trigger.
    expect(host.dataset.side).toBe("top");
  });

  it("leaves the geometry alone when nothing reports a size change", async () => {
    const { open } = mountPanel({ placement: "top-center" });
    await openPanel(open);

    const host = popoutHost();
    expect(topOf(host)).toBe(727);

    // The negative control for the test above: the box grew, but no observer
    // delivery happened, so the placement that ran on open is what is on
    // screen. MUT:panel-observe: this stays green under that mutation by
    // design — it exists so the reposition above cannot be read out of a
    // repaint that would have happened anyway.
    panelHeight = 461;
    await settleFrame();

    expect(topOf(host)).toBe(727);
    expect(topOf(host) + 461).toBeGreaterThan(VIEWPORT_H - GUTTER);
  });

  it("stops watching the popout once it closes", async () => {
    const { open } = mountPanel({ placement: "top-center" });
    await openPanel(open);
    const panel = popoutPanel();
    const watchersAtClose = observersWatching(panel);
    expect(watchersAtClose.length).toBeGreaterThan(0);

    open.value = false;
    await nextTick();

    const host = popoutHost();
    const before = topOf(host);
    // MUT:close-teardown: dropping the stop from the close edge leaves this
    // watcher connected.
    expect(
      observersWatching(panel),
      "a closed panel must not keep a live watcher",
    ).toHaveLength(0);
    // A delivery that was already in flight when the panel closed still
    // reaches the callback (disconnect() clears the observation targets, not
    // a batch the browser had already scheduled), and the coalesced frame
    // carries its own open guard. The frame is flushed by hand: letting the
    // real clock run walks the leave transition to `closed`, which detaches
    // the host and would make "the host did not move" true for the wrong
    // reason. MUT:frame-guard: without the open check this delivery re-places
    // the dying panel and writes the 461px geometry over `before`.
    const queued: FrameRequestCallback[] = [];
    const realRaf = globalThis.requestAnimationFrame;
    globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => {
      queued.push(cb);
      return queued.length;
    };
    try {
      panelHeight = 461;
      for (const o of watchersAtClose) o.callback();
      // Two callbacks are queued: ours, and the overlay rail's own frame
      // (both observers watch the popout node). Either way no more than one
      // frame per source, so the batch cannot fan out.
      expect(queued.length, "the delivery must queue a frame").toBeGreaterThan(0);
      for (const cb of queued.splice(0)) cb(0);
      await nextTick();
    } finally {
      globalThis.requestAnimationFrame = realRaf;
    }

    expect(host.isConnected, "the leave window must still hold the host").toBe(true);
    expect(topOf(host)).toBe(before);
  });

  it("drops the watcher when an open panel unmounts", async () => {
    const { open } = mountPanel({ placement: "top-center" });
    await openPanel(open);
    const panel = popoutPanel();
    expect(observersWatching(panel).length).toBeGreaterThan(0);

    // A route change unmounts the surface without ever walking its close
    // edge, so the unmount teardown is the only thing that can drop the
    // watcher. MUT:unmount-teardown: removing the stop from
    // onBeforeUnmount leaves it connected to a node that is gone.
    const entry = mounts.pop();
    if (!entry) throw new Error("the rig app was already torn down");
    entry.app.unmount();
    entry.container.remove();

    expect(observersWatching(panel)).toHaveLength(0);
  });

  it("does not observe the mobile sheet's panel", async () => {
    setViewport(375, VIEWPORT_H);
    const { open } = mountPanel({ placement: "top-center" });
    await openPanel(open);

    const sheet = document.body.querySelector(".hk-select-sheet-panel");
    if (!sheet) throw new Error("the mobile sheet did not mount");
    // The sheet already morphs its own height (useSizeMorph watches its
    // CONTENT); the placement pass is a desktop-popout concern and is not
    // wired to the sheet panel at all.
    // MUT:sheet-guard: observing panelRef unconditionally puts the sheet
    // panel in this list.
    expect(observersWatching(sheet)).toHaveLength(0);
  });

  it("does not accumulate watchers across reopen cycles", async () => {
    const { open } = mountPanel({ placement: "top-center" });
    await openPanel(open);
    const firstCycle = observersWatching(popoutPanel()).length;
    expect(firstCycle).toBeGreaterThan(0);

    open.value = false;
    await nextTick();
    await openPanel(open);

    // MUT:arm-idempotent: re-arming without dropping the previous observer
    // leaves an extra live watcher on the same node, so this count climbs by
    // one per reopen.
    expect(observersWatching(popoutPanel()).length).toBe(firstCycle);
  });
});
