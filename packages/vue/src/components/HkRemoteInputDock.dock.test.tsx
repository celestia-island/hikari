/**
 * The dock-bar shape of HkRemoteInputDock (the `items` prop) and the
 * milled `collapsed` edge handle.
 *
 * Two laws are pinned here on purpose:
 *
 * - ONE popover at a time, each anchored above its own seat and filled
 *   by the item's named slot — the dock knows nothing about the panel;
 * - a milled dock NEVER expands from an unrelated interaction. Only a
 *   press on the bottom-edge handle or keyboard focus on it opens the
 *   dock; hovering the handle is an affordance only (the remote
 *   machine's taskbar shares that edge). Escape and an outside
 *   pointerdown close the grab again. MUT:handle-hover-no-expand,
 *   MUT:handle-press-expands and MUT:dock-expand-only-from-bottom-edge
 *   pin these laws below.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, ref } from "vue";

import HkPopover from "./HkPopover";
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

function rect(x: number, y: number, w: number, h: number): DOMRect {
  return {
    x, y, width: w, height: h, top: y, left: x, right: x + w, bottom: y + h,
    toJSON: () => ({}),
  } as DOMRect;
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
    .querySelectorAll(".hk-popover-panel, .hk-popover-scrim, .hk-popover-backdrop, .hk-tooltip-popup")
    .forEach((el) => el.remove());
  vi.restoreAllMocks();
});

describe("HkRemoteInputDock dock bar", () => {
  it("composes the bar itself from the family's dock and icon-button chrome", () => {
    const mounted = mountDock({ items: [seat("mouse"), seat("keys")] });
    const carrier = need<HTMLElement>(mounted.container, ".hk-dock-bar[data-anchor='plane']");
    expect(carrier.querySelector(".hk-dock-bar-surface .hk-remote-input-dock__bar")).not.toBeNull();
    const seats = [...mounted.container.querySelectorAll(".hk-remote-input-dock__item-btn")];
    expect(seats.every((seat) => seat.classList.contains("hk-icon-button"))).toBe(true);
    expect(seats.map((seat) => seat.getAttribute("aria-label"))).toEqual(["mouse tools", "keys tools"]);
    // Every seat rides the standard HkTooltip wrapper (the same pattern
    // HkIconButtonGroup builds in), not a bare aria-label or title.
    expect(mounted.container.querySelectorAll(".hk-remote-input-dock__item > .hk-tooltip-wrapper")).toHaveLength(2);
    expect(seats.every((seat) => seat.closest(".hk-tooltip-wrapper") !== null)).toBe(true);
    expect(seats.every((seat) => seat.getAttribute("title") === null)).toBe(true);
  });

  it("shows the seat label in the standard HkTooltip", async () => {
    vi.useFakeTimers();
    try {
      const mounted = mountDock({ items: [seat("mouse"), seat("keys")] });
      const wrapper = need<HTMLElement>(mounted.container, ".hk-remote-input-dock__item > .hk-tooltip-wrapper");
      expect(wrapper.getAttribute("data-position")).toBe("top");
      wrapper.dispatchEvent(new MouseEvent("mouseenter", { bubbles: true }));
      await vi.advanceTimersByTimeAsync(320);
      await nextTick();
      await nextTick();
      const popup = document.querySelector(".hk-tooltip-popup");
      expect(popup, "the standard tooltip bubble must render").not.toBeNull();
      expect(popup?.querySelector(".hk-tooltip-content")?.textContent).toBe("mouse tools");
    } finally {
      vi.useRealTimers();
    }
  });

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
    expect(seats[0]?.classList.contains("hk-icon-button-secondary")).toBe(true);
    expect(panel("mouse")).toBeNull();

    seats[0]?.click();
    await nextTick();
    expect(seats[0]?.getAttribute("aria-expanded")).toBe("true");
    expect(seats[0]?.classList.contains("hk-icon-button-primary")).toBe(true);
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

  it("never expands from an unrelated interaction", async () => {
    // MUT:dock-expand-only-from-bottom-edge — wiring an unrelated input (a
    // pointer move over the dock root) to the expander reddens this test.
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
  });

  it("a hovering pointer entering the handle does not expand the mill", async () => {
    // MUT:handle-hover-no-expand — restoring the pointerenter expansion
    // reddens this test: the bar renders and the handle disappears.
    const mounted = mountDock({ collapsed: true, items: [seat("mouse")] });
    const handle = () => need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__handle");
    handle().dispatchEvent(new PointerEvent("pointerenter", { bubbles: false, pointerType: "mouse" }));
    await nextTick();
    expect(mounted.container.querySelector(".hk-remote-input-dock__handle"), "the handle stays").not.toBeNull();
    expect(mounted.container.querySelector(".hk-remote-input-dock__bar")).toBeNull();
    expect(mounted.container.querySelector("[data-collapsed]"), "still the collapsed shape").not.toBeNull();
    expect(mounted.container.querySelector("[data-dock]")).toBeNull();
    expect(mounted.collapsedEmits).toEqual([]);
  });

  it("a press on the milled handle expands the dock (mouse, pen and touch alike)", async () => {
    // MUT:handle-press-expands — removing the handle's pointerdown expansion
    // reddens this test (the bar never renders).
    for (const pointerType of ["mouse", "pen", "touch"]) {
      const mounted = mountDock({ collapsed: true, items: [seat("mouse")] });
      need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__handle")
        .dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType }));
      await nextTick();
      expect(
        mounted.container.querySelector(".hk-remote-input-dock__bar"),
        `${pointerType} press expands`,
      ).not.toBeNull();
      expect(mounted.container.querySelector(".hk-remote-input-dock__handle")).toBeNull();
      expect(mounted.collapsedEmits).toEqual([false]);
    }
  });

  it("a touch enter alone does not expand; the touch press does", async () => {
    const mounted = mountDock({ collapsed: true, items: [seat("mouse")] });
    const handle = () => need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__handle");
    handle().dispatchEvent(new PointerEvent("pointerenter", { bubbles: false, pointerType: "touch" }));
    await nextTick();
    expect(mounted.container.querySelector(".hk-remote-input-dock__bar"), "a touch enter is not the touch").toBeNull();
    expect(mounted.container.querySelector(".hk-remote-input-dock__handle")).not.toBeNull();
    handle().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
    await nextTick();
    expect(mounted.container.querySelector(".hk-remote-input-dock__bar")).not.toBeNull();
    expect(mounted.collapsedEmits).toEqual([false]);
  });

  it("Escape collapses the grabbed dock again", async () => {
    const mounted = mountDock({ collapsed: true, items: [seat("mouse")] });
    need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__handle")
      .dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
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
      .dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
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
      .dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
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
      .dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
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

describe("HkRemoteInputDock keyboard accessibility", () => {
  /** The popover leaves through its leave transition; the panel is only
   *  gone after it settles (the HkPopover suites wait the same way). */
  async function settle(): Promise<void> {
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 40));
    await nextTick();
  }

  function assemble(mounted: Mounted): void {
    const handle = need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__handle");
    handle.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
  }

  it("closes the open seat with Escape from the TRIGGER and keeps the dock expanded", async () => {
    const mounted = mountDock(
      { collapsed: true, items: [seat("mouse")] },
      { "mouse-panel": () => h("div", { "data-probe": "mouse" }, "mouse panel") },
    );
    assemble(mounted);
    await nextTick();
    const trigger = need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__item-btn");
    trigger.click();
    await nextTick();
    expect(panel("mouse")).not.toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBeTruthy();
    // Real browsers leave focus on the clicked trigger.
    trigger.focus();
    const esc = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    trigger.dispatchEvent(esc);
    await settle();
    expect(panel("mouse"), "the panel must close from the trigger").toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(esc.defaultPrevented, "a dock-aimed Escape is swallowed").toBe(true);
    expect(mounted.container.querySelector(".hk-remote-input-dock__bar"), "the dock stays expanded").not.toBeNull();
  });

  it("closes the open seat from an Escape aimed elsewhere without swallowing it", async () => {
    const mounted = mountDock(
      { collapsed: true, items: [seat("mouse")] },
      { "mouse-panel": () => h("div", { "data-probe": "mouse" }, "mouse panel") },
    );
    assemble(mounted);
    await nextTick();
    need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__item-btn").click();
    await nextTick();
    expect(panel("mouse")).not.toBeNull();
    const esc = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    document.body.dispatchEvent(esc);
    await settle();
    expect(panel("mouse")).toBeNull();
    expect(esc.defaultPrevented, "a key pressed outside the dock is delegated").toBe(false);
  });

  it("does not swallow Escape from a focused remote surface while grabbed", async () => {
    const mounted = mountDock({ collapsed: true, items: [seat("mouse")] });
    assemble(mounted);
    await nextTick();
    const remote = document.createElement("button");
    remote.className = "remote-surface";
    document.body.appendChild(remote);
    containers.push(remote);
    let remoteSawEscape = 0;
    remote.addEventListener("keydown", (e: KeyboardEvent) => {
      if (e.key === "Escape") remoteSawEscape += 1;
    });
    remote.focus();
    const esc = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    remote.dispatchEvent(esc);
    await nextTick();
    expect(mounted.container.querySelector(".hk-remote-input-dock__bar"), "the grab still collapses").toBeNull();
    expect(esc.defaultPrevented, "the remote keeps its Esc").toBe(false);
    expect(remoteSawEscape).toBe(1);
  });

  it("swallows Escape when focus is inside the dock", async () => {
    const mounted = mountDock({ collapsed: true, items: [seat("mouse")] });
    assemble(mounted);
    await nextTick();
    const trigger = need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__item-btn");
    trigger.focus();
    const esc = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    trigger.dispatchEvent(esc);
    await nextTick();
    expect(mounted.container.querySelector(".hk-remote-input-dock__bar")).toBeNull();
    expect(esc.defaultPrevented, "a dock-aimed Escape is swallowed").toBe(true);
  });

  it("focusing the handle expands the dock and moves focus to the first seat", async () => {
    const mounted = mountDock({ collapsed: true, items: [seat("mouse"), seat("keys")] });
    const handle = need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__handle");
    handle.focus();
    await nextTick();
    const first = need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__item-btn");
    expect(document.activeElement, "focus follows the dock into its first control").toBe(first);
  });
});

describe("HkRemoteInputDock delta regressions", () => {
  async function settle(): Promise<void> {
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 40));
    await nextTick();
  }

  it("closes the seat with Escape on an UNMILLED dock bar", async () => {
    // The default shape: items set, collapsed at its default false, no grab.
    const mounted = mountDock(
      { items: [seat("mouse")] },
      { "mouse-panel": () => h("div", { "data-probe": "mouse" }, "mouse panel") },
    );
    const trigger = need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__item-btn");
    trigger.click();
    await nextTick();
    expect(panel("mouse")).not.toBeNull();
    trigger.focus();
    const esc = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    trigger.dispatchEvent(esc);
    await settle();
    expect(panel("mouse"), "the panel must close without any mill/grab").toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(mounted.container.querySelector(".hk-remote-input-dock__bar")).not.toBeNull();
  });

  it("keeps the seat panel when a NESTED popover consumes the Escape", async () => {
    const nestedOpen = ref(true);
    const mounted = mountDock(
      { items: [seat("mouse")] },
      {
        "mouse-panel": () =>
          h(
            HkPopover,
            {
              modelValue: nestedOpen.value,
              "onUpdate:modelValue": (open: boolean) => { nestedOpen.value = open; },
              title: "nested",
            },
            () => h("button", { class: "nested-control", "data-probe": "nested" }, "nested"),
          ),
      },
    );
    need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__item-btn").click();
    await nextTick();
    const nested = need<HTMLButtonElement>(document.body, ".nested-control");
    nested.focus();
    const esc = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    nested.dispatchEvent(esc);
    await settle();
    expect(panel("nested"), "the inner layer closes").toBeNull();
    expect(
      need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__item-btn").getAttribute("aria-expanded"),
      "the seat panel survives an inner Escape",
    ).toBe("true");
  });

  it("keyboard focus expands after a press grab collapsed again", async () => {
    const mounted = mountDock({ collapsed: true, items: [seat("mouse"), seat("keys")] });
    let handle = need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__handle");
    handle.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
    await nextTick();
    expect(mounted.container.querySelector(".hk-remote-input-dock__bar"), "press expanded").not.toBeNull();
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await nextTick();
    handle = need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__handle");
    handle.focus();
    await nextTick();
    await nextTick();
    expect(mounted.container.querySelector(".hk-remote-input-dock__bar"), "the keyboard path still works").not.toBeNull();
    expect(document.activeElement?.className, "and still hands focus on").toContain("item-btn");
  });

  it("a pointer expansion does not steal focus", async () => {
    const mounted = mountDock({ collapsed: true, items: [seat("mouse"), seat("keys")] });
    const handle = need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__handle");
    // The real pointer flow: pointerdown expands; a browser may then focus
    // the (still-mounted, render is async) handle. That focus must NOT run
    // the keyboard path — it would jump focus into the bar the pointer
    // user never asked for. MUT:focus-no-steal.
    handle.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 5 }));
    handle.focus();
    await nextTick();
    await nextTick();
    expect(mounted.container.querySelector(".hk-remote-input-dock__bar")).not.toBeNull();
    const first = need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__item-btn");
    expect(document.activeElement, "the pointer flow keeps focus out of the bar").not.toBe(first);
  });
});

describe("HkRemoteInputDock escape ownership (delta-2)", () => {
  async function settle(): Promise<void> {
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 40));
    await nextTick();
  }

  it("closes the seat before an ancestor layer can claim the Escape", async () => {
    // The regression: a document-level decision loses to an ancestor that
    // handles Escape in its own bubble phase and stops propagation.
    const wrapper = document.createElement("div");
    wrapper.className = "ancestor-modal";
    document.body.appendChild(wrapper);
    containers.push(wrapper);
    let ancestorSaw = 0;
    wrapper.addEventListener("keydown", (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      ancestorSaw += 1;
      e.stopPropagation();
    });
    const container = document.createElement("div");
    wrapper.appendChild(container);
    const app = createApp({
      render: () =>
        h(
          HkRemoteInputDock,
          { items: [seat("mouse")] },
          { "mouse-panel": () => h("div", { "data-probe": "mouse" }, "mouse panel") },
        ),
    });
    mounts.push(app);
    app.mount(container);
    const trigger = need<HTMLButtonElement>(container, ".hk-remote-input-dock__item-btn");
    trigger.click();
    await nextTick();
    expect(panel("mouse")).not.toBeNull();
    trigger.focus();
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await settle();
    expect(panel("mouse"), "the dock wins before the ancestor").toBeNull();
    expect(ancestorSaw, "the ancestor never sees a dock-aimed Escape").toBe(0);
  });

  it("clears the pointer-expansion flag when the HOST re-mills the dock", async () => {
    const collapsed = ref(true);
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const app = createApp({
      render: () =>
        h(HkRemoteInputDock, {
          collapsed: collapsed.value,
          items: [seat("mouse"), seat("keys")],
        }),
    });
    mounts.push(app);
    app.mount(container);
    need<HTMLButtonElement>(container, ".hk-remote-input-dock__handle").dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }),
    );
    await nextTick();
    expect(container.querySelector(".hk-remote-input-dock__bar"), "press expanded").not.toBeNull();
    // The host drives the mill closed and open again without any Escape.
    collapsed.value = false;
    await nextTick();
    collapsed.value = true;
    await nextTick();
    const handle = need<HTMLButtonElement>(container, ".hk-remote-input-dock__handle");
    handle.focus();
    await nextTick();
    await nextTick();
    expect(container.querySelector(".hk-remote-input-dock__bar"), "the keyboard opener survives a host re-mill").not.toBeNull();
    expect(document.activeElement?.className, "and hands focus on").toContain("item-btn");
  });

  it("clears the pointer-expansion flag when hidden drops the grab", async () => {
    const hidden = ref(false);
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const app = createApp({
      render: () =>
        h(HkRemoteInputDock, {
          hidden: hidden.value,
          collapsed: true,
          items: [seat("mouse"), seat("keys")],
        }),
    });
    mounts.push(app);
    app.mount(container);
    need<HTMLButtonElement>(container, ".hk-remote-input-dock__handle").dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }),
    );
    await nextTick();
    hidden.value = true;
    await nextTick();
    expect(container.querySelector(".hk-remote-input-dock"), "hidden renders nothing").toBeNull();
    hidden.value = false;
    await nextTick();
    need<HTMLButtonElement>(container, ".hk-remote-input-dock__handle").focus();
    await nextTick();
    await nextTick();
    expect(container.querySelector(".hk-remote-input-dock__bar"), "the keyboard opener survives a hidden cycle").not.toBeNull();
  });
});

describe("HkRemoteInputDock escape ownership (delta-3)", () => {
  it("keeps the seat open when a lead-slot control consumed the Escape", async () => {
    const mounted = mountDock(
      { items: [seat("mouse")] },
      {
        default: () =>
          h("input", {
            class: "lead-control",
            onKeydown: (e: KeyboardEvent) => {
              if (e.key === "Escape") e.preventDefault();
            },
          }),
        "mouse-panel": () => h("div", { "data-probe": "mouse" }, "mouse panel"),
      },
    );
    const trigger = need<HTMLButtonElement>(mounted.container, ".hk-remote-input-dock__item-btn");
    trigger.click();
    await nextTick();
    expect(panel("mouse")).not.toBeNull();
    const lead = need<HTMLInputElement>(mounted.container, ".lead-control");
    lead.focus();
    const esc = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    lead.dispatchEvent(esc);
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 40));
    await nextTick();
    expect(panel("mouse"), "a lead-slot consumer owns its Escape").not.toBeNull();
    expect(trigger.getAttribute("aria-expanded"), "the seat stays open").toBe("true");
  });
});

describe("HkRemoteInputDock seat state (active, badge and controlled open)", () => {
  async function settle(): Promise<void> {
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 40));
    await nextTick();
  }

  function seatsOf(container: HTMLElement): HTMLButtonElement[] {
    return [...container.querySelectorAll<HTMLButtonElement>(".hk-remote-input-dock__item-btn")];
  }

  it("marks a persistent active seat primary with data-active and aria-current", () => {
    // MUT:dock-active-seat — dropping item.active from the seat highlight
    // (variant, data-active or aria-current) reddens this pin.
    const mounted = mountDock({ items: [seat("mouse", { active: true }), seat("keys")] });
    const [active, idle] = seatsOf(mounted.container);
    expect(active!.classList.contains("hk-icon-button-primary")).toBe(true);
    expect(active!.getAttribute("data-active")).toBe("true");
    expect(active!.getAttribute("aria-current")).toBe("true");
    expect(active!.getAttribute("aria-expanded"), "active is not the open state").toBe("false");
    expect(idle!.classList.contains("hk-icon-button-secondary")).toBe(true);
    expect(idle!.hasAttribute("data-active")).toBe(false);
    expect(idle!.hasAttribute("aria-current")).toBe(false);
    // A seat without a badge carries no HkCornerBadge anchor wrapper.
    expect(mounted.container.querySelector(".hk-corner-badge-anchor")).toBeNull();
  });

  it("counts an open seat as active and keeps a persistent seat active after closing", async () => {
    const mounted = mountDock(
      { items: [seat("mouse"), seat("keys", { active: true })] },
      {
        "mouse-panel": () => h("div", { "data-probe": "mouse" }, "mouse panel"),
        "keys-panel": () => h("div", { "data-probe": "keys" }, "keys panel"),
      },
    );
    const seats = () => seatsOf(mounted.container);
    seats()[0]!.click();
    await nextTick();
    expect(seats()[0]!.getAttribute("data-active")).toBe("true");
    expect(seats()[0]!.getAttribute("aria-current")).toBe("true");
    // Closing the popover drops the open seat back to idle.
    seats()[0]!.click();
    await nextTick();
    expect(seats()[0]!.classList.contains("hk-icon-button-secondary")).toBe(true);
    expect(seats()[0]!.hasAttribute("data-active")).toBe(false);
    expect(seats()[0]!.hasAttribute("aria-current")).toBe(false);
    // A persistent active seat keeps its highlight when its panel closes.
    seats()[1]!.click();
    await nextTick();
    seats()[1]!.click();
    await nextTick();
    expect(seats()[1]!.classList.contains("hk-icon-button-primary")).toBe(true);
    expect(seats()[1]!.getAttribute("data-active")).toBe("true");
    expect(seats()[1]!.getAttribute("aria-current")).toBe("true");
  });

  it("renders the item badge through HkCornerBadge, decorative unless labelled", () => {
    const mounted = mountDock({
      items: [
        seat("mouse", { badge: { count: 12, max: 9 } }),
        seat("keys", { badge: { count: 2, label: "2 pending" } }),
      ],
    });
    const badges = [...mounted.container.querySelectorAll<HTMLElement>(".hk-corner-badge")];
    expect(badges).toHaveLength(2);
    expect(badges[0]!.textContent).toBe("9+");
    expect(badges[0]!.getAttribute("aria-hidden")).toBe("true");
    expect(badges[0]!.getAttribute("aria-label")).toBeNull();
    expect(badges[1]!.textContent).toBe("2");
    expect(badges[1]!.getAttribute("aria-hidden")).toBeNull();
    expect(badges[1]!.getAttribute("role")).toBe("img");
    expect(badges[1]!.getAttribute("aria-label")).toBe("2 pending");
    // The mark anchors on the seat button itself (the HkCornerBadge
    // wrapper sits inside the tooltip wrapper).
    expect(
      mounted.container.querySelector(
        ".hk-remote-input-dock__item .hk-corner-badge-anchor .hk-remote-input-dock__item-btn",
      ),
    ).not.toBeNull();
  });

  it("follows a host-owned open prop and emits update:open on user actions", async () => {
    // MUT:dock-controlled-open — ignoring the open prop (internal state
    // only) reddens the auto-open assertion; mutating internal state
    // instead of emitting reddens the emit assertions.
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const open = ref<string | null>(null);
    const emits: Array<string | null> = [];
    const app = createApp({
      setup: () => () =>
        h(
          HkRemoteInputDock,
          {
            items: [seat("mouse"), seat("keys")],
            open: open.value,
            "onUpdate:open": (next: string | null) => {
              emits.push(next);
              open.value = next;
            },
          },
          {
            "mouse-panel": () => h("div", { "data-probe": "mouse" }, "mouse panel"),
            "keys-panel": () => h("div", { "data-probe": "keys" }, "keys panel"),
          },
        ),
    });
    mounts.push(app);
    app.mount(container);

    // The host auto-opens a seat without any seat press.
    open.value = "keys";
    await nextTick();
    expect(panel("keys")?.textContent).toBe("keys panel");
    const seats = () => seatsOf(container);
    expect(seats()[1]!.getAttribute("aria-expanded")).toBe("true");
    expect(seats()[1]!.getAttribute("data-active")).toBe("true");
    expect(emits).toEqual([]);

    // A seat press emits the next key instead of mutating the prop.
    // (The open panel's own outside-click dismissal runs first and emits
    // null; the pressed seat then emits its key.)
    seats()[0]!.click();
    await nextTick();
    expect(emits).toEqual([null, "mouse"]);
    expect(open.value).toBe("mouse");
    expect(panel("mouse")?.textContent).toBe("mouse panel");
    expect(panel("keys")).toBeNull();

    // Pressing the open seat again closes it by emitting null.
    seats()[0]!.click();
    await settle();
    expect(emits).toEqual([null, "mouse", null]);
    expect(open.value).toBeNull();
    expect(panel("mouse")).toBeNull();
    expect(seats()[0]!.getAttribute("aria-expanded")).toBe("false");
  });

  it("a host that ignores update:open keeps the prop in charge", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const emits: Array<string | null> = [];
    const app = createApp({
      setup: () => () =>
        h(
          HkRemoteInputDock,
          {
            items: [seat("mouse")],
            open: null,
            "onUpdate:open": (next: string | null) => emits.push(next),
          },
          { "mouse-panel": () => h("div", { "data-probe": "mouse" }, "mouse panel") },
        ),
    });
    mounts.push(app);
    app.mount(container);
    need<HTMLButtonElement>(container, ".hk-remote-input-dock__item-btn").click();
    await nextTick();
    expect(emits).toEqual(["mouse"]);
    expect(panel("mouse"), "the controlled prop still says closed").toBeNull();
    expect(container.querySelector(".hk-remote-input-dock__item-btn")?.getAttribute("aria-expanded")).toBe("false");
  });

  it("keeps Escape and outside-click closing in controlled mode (emits update:open(null))", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const open = ref<string | null>(null);
    const emits: Array<string | null> = [];
    const app = createApp({
      setup: () => () =>
        h(
          HkRemoteInputDock,
          {
            items: [seat("mouse")],
            open: open.value,
            "onUpdate:open": (next: string | null) => {
              emits.push(next);
              open.value = next;
            },
          },
          { "mouse-panel": () => h("div", { "data-probe": "mouse" }, "mouse panel") },
        ),
    });
    mounts.push(app);
    app.mount(container);

    // Escape aimed at the open seat closes it in controlled mode.
    open.value = "mouse";
    await nextTick();
    expect(panel("mouse")).not.toBeNull();
    const trigger = need<HTMLButtonElement>(container, ".hk-remote-input-dock__item-btn");
    trigger.focus();
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await settle();
    expect(panel("mouse")).toBeNull();
    expect(emits).toEqual([null]);
    expect(open.value).toBeNull();

    // An outside click (the popover's own backdrop dismissal) closes it.
    open.value = "mouse";
    await nextTick();
    expect(panel("mouse")).not.toBeNull();
    document.body.click();
    await settle();
    expect(panel("mouse")).toBeNull();
    expect(emits).toEqual([null, null]);
    expect(open.value).toBeNull();
  });

  it("arms dismissal listeners and positions the panel when mounted with a controlled open seat", async () => {
    // MUT:dock-controlled-open-mount — dropping the immediate arming of the
    // seat-open listener sync leaves Escape on document.body silent.
    // MUT:dock-mount-anchor — a plain (non-reactive) anchor map leaves the
    // first-frame popover without its anchor prop, so the host carries no
    // left/bottom positioning after nextTick.
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains("hk-remote-input-dock__item")) return rect(100, 700, 36, 36);
      if (this.classList.contains("hk-popover-panel")) return rect(0, 0, 200, 100);
      return rect(0, 0, 0, 0);
    });
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const open = ref<string | null>("keys");
    const emits: Array<string | null> = [];
    const app = createApp({
      setup: () => () =>
        h(
          HkRemoteInputDock,
          {
            items: [seat("mouse"), seat("keys")],
            open: open.value,
            "onUpdate:open": (next: string | null) => {
              emits.push(next);
              open.value = next;
            },
          },
          {
            "mouse-panel": () => h("div", { "data-probe": "mouse" }, "mouse panel"),
            "keys-panel": () => h("div", { "data-probe": "keys" }, "keys panel"),
          },
        ),
    });
    mounts.push(app);
    app.mount(container);

    await nextTick();
    expect(panel("keys"), "the mounted-open panel renders on the first frame").not.toBeNull();
    const host = need<HTMLElement>(document.body, "[data-hk-popout-layer]");
    expect(host.style.position, "the panel host is fixed-positioned").toBe("fixed");
    expect(host.style.left, "the mounted-open panel receives its anchor left").not.toBe("");
    expect(host.style.bottom, "the mounted-open panel receives its anchor bottom").not.toBe("");

    // Escape aimed OUTSIDE the dock (document.body, never the trigger) must
    // reach the document listener armed at mount.
    // MUT:dock-controlled-open-mount — dropping the mount-time arming leaves
    // this document-level Escape unheard (emits stays empty).
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await settle();
    expect(emits).toEqual([null]);
    expect(open.value).toBeNull();
    expect(panel("keys")).toBeNull();
  });

  it("keeps the mounted-open seat's outside dismissal on the popover backdrop", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const open = ref<string | null>("keys");
    const emits: Array<string | null> = [];
    const app = createApp({
      setup: () => () =>
        h(
          HkRemoteInputDock,
          {
            items: [seat("keys")],
            open: open.value,
            "onUpdate:open": (next: string | null) => {
              emits.push(next);
              open.value = next;
            },
          },
          { "keys-panel": () => h("div", { "data-probe": "keys" }, "keys panel") },
        ),
    });
    mounts.push(app);
    app.mount(container);
    await nextTick();
    expect(panel("keys")).not.toBeNull();
    // A bare outside pointerdown belongs to the popover backdrop's click
    // dismissal (the dock's document pointerdown listener stands down while
    // a seat panel is open); the outside click then closes and emits null.
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await nextTick();
    expect(emits).toEqual([]);
    document.body.click();
    await settle();
    expect(emits).toEqual([null]);
    expect(open.value).toBeNull();
    expect(panel("keys")).toBeNull();
  });

  it("follows a controlled open prop change while mounted (listeners and anchoring)", async () => {
    // MUT:dock-open-watch — deleting the seatOpenKey watch leaves a prop
    // change after mount with no document listeners armed.
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains("hk-remote-input-dock__item")) return rect(100, 700, 36, 36);
      if (this.classList.contains("hk-popover-panel")) return rect(0, 0, 200, 100);
      return rect(0, 0, 0, 0);
    });
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const open = ref<string | null>(null);
    const emits: Array<string | null> = [];
    const app = createApp({
      setup: () => () =>
        h(
          HkRemoteInputDock,
          {
            items: [seat("keys")],
            open: open.value,
            "onUpdate:open": (next: string | null) => {
              emits.push(next);
              open.value = next;
            },
          },
          { "keys-panel": () => h("div", { "data-probe": "keys" }, "keys panel") },
        ),
    });
    mounts.push(app);
    app.mount(container);
    await nextTick();
    expect(panel("keys")).toBeNull();
    open.value = "keys";
    await nextTick();
    expect(panel("keys")).not.toBeNull();
    const host = need<HTMLElement>(document.body, "[data-hk-popout-layer]");
    expect(host.style.left, "the opened-on-change panel is positioned").not.toBe("");
    expect(host.style.bottom).not.toBe("");
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await settle();
    expect(emits).toEqual([null]);
    expect(open.value).toBeNull();
    expect(panel("keys")).toBeNull();
  });

  it("forwards popPadding to every seat popover and leaves the default pad unset", async () => {
    // MUT:dock-pop-padding — dropping the padding forward reddens the
    // --hk-pad assertion; forcing a default pad reddens the unset check.
    const plain = mountDock(
      { items: [seat("mouse")] },
      { "mouse-panel": () => h("div", { "data-probe": "mouse" }, "mouse panel") },
    );
    need<HTMLButtonElement>(plain.container, ".hk-remote-input-dock__item-btn").click();
    await nextTick();
    const plainPanel = document.body.querySelector<HTMLElement>(".hk-popover-panel");
    expect(plainPanel).not.toBeNull();
    expect(plainPanel!.style.getPropertyValue("--hk-pad"), "default keeps HkPopover's own pad").toBe("");
    while (mounts.length) mounts.pop()?.unmount();
    while (containers.length) containers.pop()?.remove();
    document.body
      .querySelectorAll(".hk-popover-panel, .hk-popover-scrim, .hk-popover-backdrop")
      .forEach((el) => el.remove());

    const padded = mountDock(
      { items: [seat("mouse")], popPadding: "md" },
      { "mouse-panel": () => h("div", { "data-probe": "mouse" }, "mouse panel") },
    );
    need<HTMLButtonElement>(padded.container, ".hk-remote-input-dock__item-btn").click();
    await nextTick();
    const panelEl = document.body.querySelector<HTMLElement>(".hk-popover-panel");
    expect(panelEl).not.toBeNull();
    expect(panelEl!.style.getPropertyValue("--hk-pad")).toBe("var(--space-12, 0.75rem)");
  });
});
