import { afterEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h } from "vue";

import HkActionTileGrid, { type HkActionTileItem } from "./HkActionTileGrid";

/**
 * HkActionTileGrid contract tests: a labelled group of pressable action
 * tiles with fixed or adaptive columns, danger tone hook, native button
 * keyboard activation, and disabled forwarding.
 *
 * MUT:tilegrid-disabled — dropping the disabled attribute or the click guard
 * reddens the disabled case while every enabled tile case stays green.
 */
const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mount(node: ReturnType<typeof h>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => node });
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

const StubIcon = defineComponent({
  name: "StubIcon",
  setup() {
    return () => h("i", { class: "stub-tile-icon" });
  },
});

const ITEMS: HkActionTileItem[] = [
  { key: "rotate", label: "Switch orientation", description: "Landscape" },
  { key: "windows", label: "Show all windows" },
  { key: "desktop", label: "Show desktop", tone: "danger" },
];

function tiles(container: HTMLElement): HTMLButtonElement[] {
  return Array.from(container.querySelectorAll<HTMLButtonElement>(".hk-action-tile"));
}

function gridEl(container: HTMLElement): HTMLElement {
  return container.querySelector<HTMLElement>(".hk-action-tile-grid__grid")!;
}

describe("HkActionTileGrid", () => {
  it("renders a labelled group with icon, label and optional description per tile", () => {
    const items: HkActionTileItem[] = [
      { key: "a", label: "With icon", icon: StubIcon, description: "Supporting line" },
      { key: "b", label: "Plain" },
    ];
    const c = mount(h(HkActionTileGrid, { items, label: "Remote actions" }));
    const root = c.querySelector(".hk-action-tile-grid")!;
    expect(root.getAttribute("role")).toBe("group");
    expect(root.getAttribute("aria-label")).toBe("Remote actions");
    const buttons = tiles(c);
    expect(buttons.length).toBe(2);
    expect(buttons[0].querySelector(".stub-tile-icon")).not.toBeNull();
    expect(buttons[0].querySelector(".hk-action-tile__label")?.textContent).toBe("With icon");
    expect(buttons[0].querySelector(".hk-action-tile__description")?.textContent).toBe(
      "Supporting line",
    );
    expect(buttons[1].querySelector(".hk-action-tile__description")).toBeNull();
  });

  it("renders a VNode icon as decorative", () => {
    const c = mount(
      h(HkActionTileGrid, {
        label: "Actions",
        items: [{ key: "a", label: "A", icon: h("i", { class: "vnode-tile-icon" }) }],
      }),
    );
    expect(c.querySelector(".vnode-tile-icon")).not.toBeNull();
    expect(c.querySelector(".hk-action-tile__icon")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("defaults to two fixed columns and honours columns 3 and 4", () => {
    const two = mount(h(HkActionTileGrid, { items: ITEMS, label: "Actions" }));
    expect(gridEl(two).getAttribute("data-cols")).toBe("2");
    expect(gridEl(two).hasAttribute("data-fluid")).toBe(false);
    const three = mount(h(HkActionTileGrid, { items: ITEMS, label: "Actions", columns: 3 }));
    expect(gridEl(three).getAttribute("data-cols")).toBe("3");
    const four = mount(h(HkActionTileGrid, { items: ITEMS, label: "Actions", columns: 4 }));
    expect(gridEl(four).getAttribute("data-cols")).toBe("4");
  });

  it("switches to adaptive floor mode with minItemWidth and drops data-cols", () => {
    const c = mount(
      h(HkActionTileGrid, {
        items: ITEMS,
        label: "Actions",
        columns: 4,
        minItemWidth: 160,
      }),
    );
    const grid = gridEl(c);
    expect(grid.hasAttribute("data-fluid")).toBe(true);
    expect(grid.hasAttribute("data-cols")).toBe(false);
    expect(grid.style.getPropertyValue("--hk-action-tile-grid-item-min")).toBe("160px");
    expect(tiles(c).length).toBe(ITEMS.length);
  });

  it("ignores floors that cannot form a track minimum (0 / negative / NaN)", () => {
    for (const bad of [0, -160, Number.NaN]) {
      const c = mount(
        h(HkActionTileGrid, { items: ITEMS, label: "Actions", columns: 3, minItemWidth: bad }),
      );
      const grid = gridEl(c);
      expect(grid.hasAttribute("data-fluid")).toBe(false);
      expect(grid.getAttribute("data-cols")).toBe("3");
    }
  });

  it("marks dense grids", () => {
    const c = mount(h(HkActionTileGrid, { items: ITEMS, label: "Actions", dense: true }));
    expect(gridEl(c).hasAttribute("data-dense")).toBe(true);
    const plain = mount(h(HkActionTileGrid, { items: ITEMS, label: "Actions" }));
    expect(gridEl(plain).hasAttribute("data-dense")).toBe(false);
  });

  it("emits action with the clicked item", () => {
    const seen: HkActionTileItem[] = [];
    const c = mount(
      h(HkActionTileGrid, {
        items: ITEMS,
        label: "Actions",
        onAction: (item: HkActionTileItem) => seen.push(item),
      }),
    );
    tiles(c)[1].click();
    expect(seen.length).toBe(1);
    expect(seen[0].key).toBe("windows");
    expect(seen[0]).toBe(ITEMS[1]);
  });

  it("forwards disabled to the native button and suppresses the action", () => {
    const seen: string[] = [];
    const items: HkActionTileItem[] = [
      { key: "rotate", label: "Switch orientation" },
      { key: "desktop", label: "Show desktop", disabled: true },
    ];
    const c = mount(
      h(HkActionTileGrid, {
        items,
        label: "Actions",
        onAction: (item: HkActionTileItem) => seen.push(item.key),
      }),
    );
    const buttons = tiles(c);
    expect(buttons[0].disabled).toBe(false);
    expect(buttons[1].disabled).toBe(true);
    buttons[1].dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(seen).toEqual([]);
    // Drop the native attribute too: the click guard must still refuse a
    // synthetic dispatch that reaches the handler (MUT:tilegrid-disabled).
    buttons[1].removeAttribute("disabled");
    buttons[1].dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(seen).toEqual([]);
    buttons[0].click();
    expect(seen).toEqual(["rotate"]);
  });

  it("marks the danger tone with data-tone and leaves default untoned", () => {
    const c = mount(h(HkActionTileGrid, { items: ITEMS, label: "Actions" }));
    const buttons = tiles(c);
    expect(buttons[0].hasAttribute("data-tone")).toBe(false);
    expect(buttons[2].getAttribute("data-tone")).toBe("danger");
  });

  it("keeps every tile a native type=button so keyboard activation comes from the platform", () => {
    const seen: string[] = [];
    const c = mount(
      h(HkActionTileGrid, {
        items: ITEMS,
        label: "Actions",
        onAction: (item: HkActionTileItem) => seen.push(item.key),
      }),
    );
    const button = tiles(c)[0];
    expect(button.tagName).toBe("BUTTON");
    expect(button.getAttribute("type")).toBe("button");
    expect(button.tabIndex).toBe(0);
    expect(button.getAttribute("aria-pressed")).toBeNull();
    button.focus();
    expect(document.activeElement).toBe(button);
    // No custom keydown handler: the native Enter/Space click is the only
    // activation path, so a keydown never double-emits the action.
    button.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
    expect(seen).toEqual([]);
    button.click();
    expect(seen).toEqual(["rotate"]);
  });

  it("renders nothing when the item list is empty", () => {
    const c = mount(h(HkActionTileGrid, { items: [], label: "Actions" }));
    expect(c.querySelector(".hk-action-tile-grid")).toBeNull();
  });
});
