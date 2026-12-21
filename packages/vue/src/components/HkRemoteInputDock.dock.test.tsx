/**
 * The dock-bar shape of HkRemoteInputDock (the `items` prop) and the
 * milled `collapsed` edge handle.
 *
 * Two laws are pinned here on purpose:
 *
 * - ONE popover at a time, each anchored above its own seat and filled
 *   by the item's named slot — the dock knows nothing about the panel;
 * - a milled dock NEVER expands from an unrelated interaction. Only the
 *   bottom edge opens it (pointer entering the handle, or a touch on
 *   it); Escape and an outside pointerdown close the grab again.
 */
import { afterEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h, nextTick, ref } from "vue";

import HkRemoteInputDock from "./HkRemoteInputDock";
import type { HkRemoteDockItem } from "./remoteInputTypes";

const mounts: ReturnType<typeof createApp>[] = [];
const containers: HTMLElement[] = [];

/** A stand-in seat icon (the dock only forwards the component). */
const FakeIcon = defineComponent({
  name: "FakeIcon",
  render: () => h("svg", { class: "fake-icon" }),
});

function seat(key: string, extra: Partial<HkRemoteDockItem> = {}): HkRemoteDockItem {
  return { key, icon: FakeIcon, label: `${key} tools`, popover: `${key}-panel`, ...extra };
}

function need<T extends Element>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`missing ${selector}`);
  return el;
}

interface Mounted {
  container: HTMLElement;
  collapsedEmits: boolean[];
}

/** Mount the dock through a wrapper app; slots are the host panels. */
function mountDock(
  props: Record<string, unknown>,
  slotMap: Record<string, () => ReturnType<typeof h>> = {},
): Mounted {
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);
  const collapsedEmits: boolean[] = [];
  const app = createApp({
    render: () =>
      h(
        HkRemoteInputDock,
        {
          ...props,
          "onUpdate:collapsed": (v: boolean) => collapsedEmits.push(v),
        },
        slotMap,
      ),
  });
  mounts.push(app);
  app.mount(container);
  return { container, collapsedEmits };
}

function panel(key: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-probe="${key}"]`);
}

afterEach(() => {
  while (mounts.length) mounts.pop()?.unmount();
  while (containers.length) containers.pop()?.remove();
  document.body
    .querySelectorAll(".hk-popover-panel, .hk-popover-scrim, .hk-popover-backdrop")
    .forEach((el) => el.remove());
});

describe("HkRemoteInputDock dock bar", () => {
  it("renders one seat per item and opens the named slot in an anchored popover", async () => {
    const mounted = mountDock(
      { items: [seat("mouse"), seat("keys")] },
      {
        "mouse-panel": () => h("div", { "data-probe": "mouse" }, "mouse panel"),
        "keys-panel": () => h("div", { "data-probe": "keys" }, "keys panel"),
      },
    );
    const seats = [...mounted.container.querySelectorAll<HTMLButtonElement>(".hk-remote-input-dock__item-btn")];
    expect(seats).toHaveLength(2);
    expect(seats[0]?.getAttribute("aria-label")).toBe("mouse tools");
    expect(seats[0]?.getAttribute("aria-haspopup")).toBe("dialog");
    expect(seats[0]?.getAttribute("aria-expanded")).toBe("false");
    expect(panel("mouse")).toBeNull();

    seats[0]?.click();
    await nextTick();
    expect(seats[0]?.getAttribute("aria-expanded")).toBe("true");
    expect(panel("mouse")?.textContent).toBe("mouse panel");
    expect(panel("keys")).toBeNull();
  });

  it("keeps one popover open at a time across seats", async () => {
    const mounted = mountDock(
      { items: [seat("mouse"), seat("keys")] },
      {
        "mouse-panel": () => h("div", { "data-probe": "mouse" }, "mouse panel"),
        "keys-panel": () => h("div", { "data-probe": "keys" }, "keys panel"),
      },
    );
    const seats = () => [...mounted.container.querySelectorAll<HTMLButtonElement>(".hk-remote-input-dock__item-btn")];
    seats()[0]?.click();
    await nextTick();
    seats()[1]?.click();
    await nextTick();
    expect(seats()[0]?.getAttribute("aria-expanded")).toBe("false");
    expect(seats()[1]?.getAttribute("aria-expanded")).toBe("true");
    expect(panel("mouse")).toBeNull();
    expect(panel("keys")?.textContent).toBe("keys panel");
  });

  it("a disabled seat neither renders enabled nor opens a popover", async () => {
    const mounted = mountDock(
      { items: [seat("mouse", { disabled: true })] },
      { "mouse-panel": () => h("div", { "data-probe": "mouse" }, "mouse panel") },
    );
    const button = need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__item-btn");
    expect(button.disabled).toBe(true);
    button.click();
    await nextTick();
    expect(panel("mouse")).toBeNull();
  });

  it("renders the host view controls inside the bar (the lead lane)", async () => {
    const mounted = mountDock(
      { items: [seat("mouse")] },
      {
        default: () => h("button", { class: "host-ctl" }, "FIT"),
        "mouse-panel": () => h("div", { "data-probe": "mouse" }, "mouse panel"),
      },
    );
    expect(mounted.container.querySelector(".hk-remote-input-dock__lead .host-ctl")).not.toBeNull();
  });

  it("names the bar and keeps the v1 dial out of the bar shape", async () => {
    const mounted = mountDock({ items: [seat("mouse")] });
    const bar = need<HTMLElement>(mounted.container, ".hk-remote-input-dock__bar");
    expect(bar.getAttribute("role")).toBe("group");
    expect(bar.getAttribute("aria-label")).toBe("Remote tools");
    expect(mounted.container.querySelector(".hk-remote-input-dock__dial")).toBeNull();
  });
});

describe("HkRemoteInputDock collapsed handle", () => {
  it("mills to a 6px full-width handle with the documented label", () => {
    const mounted = mountDock({ collapsed: true, items: [seat("mouse")] });
    const handle = need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__handle");
    expect(handle.getAttribute("aria-label")).toBe("Show remote tools");
    expect(handle.getAttribute("aria-expanded")).toBe("false");
    expect(mounted.container.querySelector(".hk-remote-input-dock__bar")).toBeNull();
    expect(mounted.container.querySelector(".hk-remote-input-dock__dial")).toBeNull();
  });

  it("never expands without a bottom-edge interaction (mutation: unrelated input)", async () => {
    const mounted = mountDock({ collapsed: true, items: [seat("mouse")] });
    const root = need<HTMLElement>(mounted.container, ".hk-remote-input-dock");
    // Unrelated interactions a milled dock must ignore: a document
    // press, a click elsewhere, a key press, a move over the app.
    document.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    document.dispatchEvent(new Event("click", { bubbles: true }));
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    root.dispatchEvent(new Event("pointermove", { bubbles: true }));
    await nextTick();
    expect(mounted.container.querySelector(".hk-remote-input-dock__handle")).not.toBeNull();
    expect(mounted.container.querySelector(".hk-remote-input-dock__bar")).toBeNull();
    expect(mounted.collapsedEmits).toEqual([]);

    // The bottom edge: a hovering pointer entering the handle opens it.
    need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__handle")
      .dispatchEvent(new PointerEvent("pointerenter", { bubbles: false, pointerType: "mouse" }));
    await nextTick();
    expect(mounted.container.querySelector(".hk-remote-input-dock__bar")).not.toBeNull();
    expect(mounted.container.querySelector(".hk-remote-input-dock__handle")).toBeNull();
    expect(mounted.collapsedEmits).toEqual([false]);
  });

  it("a touch on the handle expands it; a touch enter alone does not", async () => {
    const mounted = mountDock({ collapsed: true, items: [seat("mouse")] });
    const handle = () => need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__handle");
    handle().dispatchEvent(new PointerEvent("pointerenter", { bubbles: false, pointerType: "touch" }));
    await nextTick();
    expect(mounted.container.querySelector(".hk-remote-input-dock__bar"), "a touch enter is not the touch").toBeNull();
    handle().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
    await nextTick();
    expect(mounted.container.querySelector(".hk-remote-input-dock__bar")).not.toBeNull();
    expect(mounted.collapsedEmits).toEqual([false]);
  });

  it("Escape collapses the grabbed dock again", async () => {
    const mounted = mountDock({ collapsed: true, items: [seat("mouse")] });
    need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__handle")
      .dispatchEvent(new PointerEvent("pointerenter", { bubbles: false, pointerType: "mouse" }));
    await nextTick();
    expect(mounted.container.querySelector(".hk-remote-input-dock__bar")).not.toBeNull();
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
    await nextTick();
    expect(mounted.container.querySelector(".hk-remote-input-dock__bar")).toBeNull();
    expect(mounted.container.querySelector(".hk-remote-input-dock__handle")).not.toBeNull();
    expect(mounted.collapsedEmits).toEqual([false, true]);
  });

  it("an outside pointerdown collapses the grabbed dock; an inside one does not", async () => {
    const mounted = mountDock({ collapsed: true, items: [seat("mouse")] });
    need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__handle")
      .dispatchEvent(new PointerEvent("pointerenter", { bubbles: false, pointerType: "mouse" }));
    await nextTick();
    // Inside the dock: the press belongs to a seat, the dock stays open.
    need<HTMLElement>(mounted.container, ".hk-remote-input-dock__bar")
      .dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await nextTick();
    expect(mounted.container.querySelector(".hk-remote-input-dock__bar")).not.toBeNull();
    // Outside: collapse.
    document.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await nextTick();
    expect(mounted.container.querySelector(".hk-remote-input-dock__bar")).toBeNull();
    expect(mounted.collapsedEmits).toEqual([false, true]);
  });

  it("mills the v1 dial too, and the grab restores it", async () => {
    const mounted = mountDock({ collapsed: true });
    expect(mounted.container.querySelector(".hk-remote-input-dock__dial")).toBeNull();
    need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__handle")
      .dispatchEvent(new PointerEvent("pointerenter", { bubbles: false, pointerType: "mouse" }));
    await nextTick();
    expect(mounted.container.querySelector(".hk-remote-input-dock__dial")).not.toBeNull();
  });

  it("a host that owns collapsed stays in charge (v-model:collapsed)", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const collapsed = ref(true);
    const app = createApp({
      setup: () => () =>
        h(HkRemoteInputDock, {
          collapsed: collapsed.value,
          items: [seat("mouse")],
          "onUpdate:collapsed": (v: boolean) => { collapsed.value = v; },
        }),
    });
    mounts.push(app);
    app.mount(container);
    need<HTMLButtonElement>(container, ".hk-remote-input-dock__handle")
      .dispatchEvent(new PointerEvent("pointerenter", { bubbles: false, pointerType: "mouse" }));
    await nextTick();
    expect(collapsed.value, "the host dropped its mill state").toBe(false);
    expect(container.querySelector(".hk-remote-input-dock__bar")).not.toBeNull();
    // Escape sends the mill state back and the host re-mills the dock.
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
    await nextTick();
    expect(collapsed.value).toBe(true);
    expect(container.querySelector(".hk-remote-input-dock__handle")).not.toBeNull();
  });
});
