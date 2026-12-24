/**
 * HkRemoteInputDock's `sheetOnMobile` pass-through: each seat's HkPopover
 * receives the dock prop, so an opted-in dock opens its seat panels as
 * bottom sheets on mobile-width viewports while the default stays the
 * anchored popover (and desktop keeps the anchored shape either way).
 *
 * Mutation: dropping the `sheetOnMobile` prop from the seat HkPopover
 * leaves the mobile test with an anchored panel and no scrim.
 */
import { afterEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h, nextTick } from "vue";

import HkRemoteInputDock from "./HkRemoteInputDock";
import type { HkRemoteDockItem } from "./remoteInputTypes";

const mounts: ReturnType<typeof createApp>[] = [];
const containers: HTMLElement[] = [];

/** A stand-in seat icon (the dock only forwards the component). */
const FakeIcon = defineComponent({
  name: "FakeIcon",
  render: () => h("svg", { class: "fake-icon" }),
});

function seat(key: string): HkRemoteDockItem {
  return { key, icon: FakeIcon, label: `${key} tools`, popover: `${key}-panel` };
}

function setViewport(width: number) {
  window.innerWidth = width;
  window.dispatchEvent(new Event("resize"));
}

function mountDock(
  props: Record<string, unknown>,
  slotMap: Record<string, () => ReturnType<typeof h>> = {},
) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);
  const app = createApp({
    render: () => h(HkRemoteInputDock, props, slotMap),
  });
  mounts.push(app);
  app.mount(container);
  return container;
}

function openSeat(container: HTMLElement) {
  const button = container.querySelector<HTMLButtonElement>(".hk-remote-input-dock__item-btn");
  if (!button) throw new Error("missing seat button");
  button.click();
}

function popoverPanel(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>(".hk-popover-panel");
}

afterEach(() => {
  for (const app of mounts.splice(0)) app.unmount();
  for (const el of containers.splice(0)) el.remove();
  // happy-dom leaves transitionend unfired: strip the teleported layers.
  document.body
    .querySelectorAll(".hk-popover-panel, .hk-popover-scrim, .hk-popover-backdrop")
    .forEach((el) => el.remove());
  setViewport(1200);
});

describe("HkRemoteInputDock sheetOnMobile", () => {
  it("renders the seat popover as a bottom sheet on mobile when opted in", async () => {
    // MUT:sheet-on-mobile-opt-in — without the sheetOnMobile pass-through the
    // panel does not turn into the sheet (it stays anchored and carries no
    // scrim).
    setViewport(375);
    const container = mountDock(
      { items: [seat("mouse")], sheetOnMobile: true },
      { "mouse-panel": () => h("div", { "data-probe": "mouse" }, "mouse panel") },
    );
    openSeat(container);
    await nextTick();

    const panel = popoverPanel();
    expect(panel, "the seat popover panel must render").not.toBeNull();
    expect(panel!.classList.contains("hk-is-sheet")).toBe(true);
    expect(panel!.getAttribute("aria-modal")).toBe("true");
    expect(panel!.querySelector(".hk-popover-sheet-grabber")).not.toBeNull();
    expect(panel!.querySelector(".hk-popover-sheet-title")?.textContent).toBe("mouse tools");
    expect(panel!.querySelector("[data-probe='mouse']")?.textContent).toBe("mouse panel");
    // The sheet's scrim is a real, clickable dismissal layer.
    expect(document.body.querySelector(".hk-popover-scrim")).not.toBeNull();
  });

  it("keeps the anchored popover on mobile by default", async () => {
    setViewport(375);
    const container = mountDock(
      { items: [seat("mouse")] },
      { "mouse-panel": () => h("div", { "data-probe": "mouse" }, "mouse panel") },
    );
    openSeat(container);
    await nextTick();

    const panel = popoverPanel();
    expect(panel, "the seat popover panel must render").not.toBeNull();
    expect(panel!.classList.contains("hk-is-sheet")).toBe(false);
    expect(panel!.className).toMatch(/hk-popover-(top|bottom|left|right)/);
    expect(panel!.getAttribute("aria-modal")).toBeNull();
    expect(document.body.querySelector(".hk-popover-scrim")).toBeNull();
  });

  it("keeps the anchored popover on desktop even when opted in", async () => {
    setViewport(1200);
    const container = mountDock(
      { items: [seat("mouse")], sheetOnMobile: true },
      { "mouse-panel": () => h("div", { "data-probe": "mouse" }, "mouse panel") },
    );
    openSeat(container);
    await nextTick();

    const panel = popoverPanel();
    expect(panel, "the seat popover panel must render").not.toBeNull();
    expect(panel!.classList.contains("hk-is-sheet")).toBe(false);
    expect(document.body.querySelector(".hk-popover-scrim")).toBeNull();
  });
});
