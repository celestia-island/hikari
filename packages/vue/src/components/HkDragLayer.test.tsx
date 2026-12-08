import { afterEach, describe, expect, it } from "vitest";
import { createApp, h } from "vue";

import HkDragLayer from "./HkDragLayer";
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

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

const ITEM = { id: "task-42", label: "Refactor the billing adapter", itemType: "Task" };

describe("HkDragLayer", () => {
  it("renders nothing at all while isDragging is false", () => {
    const c = mount(h(HkDragLayer, { dragItem: ITEM, isDragging: false }));
    expect(c.querySelector(".hk-drag-layer")).toBeNull();
  });

  it("renders nothing by default (every prop has its off default)", () => {
    const c = mount(h(HkDragLayer, {}));
    expect(c.querySelector(".hk-drag-layer")).toBeNull();
  });

  it("renders the preview card with label and type while dragging", () => {
    const c = mount(h(HkDragLayer, { dragItem: ITEM, isDragging: true }));
    const root = c.querySelector(".hk-drag-layer") as HTMLElement;
    expect(root).not.toBeNull();
    expect(
      (c.querySelector(".hk-drag-layer-drag-preview-label") as HTMLElement).textContent,
    ).toBe("Refactor the billing adapter");
    expect(
      (c.querySelector(".hk-drag-layer-drag-preview-type") as HTMLElement).textContent,
    ).toBe("Task");
  });

  it("writes the position pair into the preview's left/top", () => {
    const c = mount(
      h(HkDragLayer, { dragItem: ITEM, isDragging: true, position: [24, 64] }),
    );
    const preview = c.querySelector(".hk-drag-layer-drag-preview") as HTMLElement;
    expect(preview.style.left).toBe("24px");
    expect(preview.style.top).toBe("64px");
  });

  it("omits the preview when dragItem is absent", () => {
    const c = mount(h(HkDragLayer, { isDragging: true }));
    expect(c.querySelector(".hk-drag-layer-drag-preview")).toBeNull();
  });

  it("showDropZones renders the centred Drop here hint", () => {
    const c = mount(
      h(HkDragLayer, { dragItem: ITEM, isDragging: true, showDropZones: true }),
    );
    const zone = c.querySelector(".hk-drag-layer-drop-zone") as HTMLElement;
    expect(zone).not.toBeNull();
    expect(zone.textContent).toBe("Drop here");
    expect(zone.style.top).toBe("50%");
    // The default keeps the overlay out of the tree.
    const plain = mount(h(HkDragLayer, { dragItem: ITEM, isDragging: true }));
    expect(plain.querySelector(".hk-drag-layer-drop-zone-overlay")).toBeNull();
  });

  it("appends the class prop to the overlay root", () => {
    const c = mount(h(HkDragLayer, { isDragging: true, class: "host-layer" }));
    const root = c.querySelector(".hk-drag-layer") as HTMLElement;
    expect(root.className).toContain("host-layer");
    expect(root.className).toContain("hk-drag-layer");
  });

  it("renders the drop hint from the hikari::dragLayer.dropHere key", async () => {
    // The hint must come from the locale bundle, not a hard-coded literal:
    // under ja the key resolves to the bundle's value, which differs from
    // the English fallback a typo would silently render.
    await setLocale("ja");
    const c = mount(
      h(HkDragLayer, { dragItem: ITEM, isDragging: true, showDropZones: true }),
    );
    const zone = c.querySelector(".hk-drag-layer-drop-zone") as HTMLElement;
    expect(zone.textContent).toBe(jaBundle["hikari::dragLayer.dropHere"]);
    // setLocale mutates module-global i18n state — restore the default.
    await setLocale("en");
  });
});
