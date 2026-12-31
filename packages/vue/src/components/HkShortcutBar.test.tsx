import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h } from "vue";

import HkShortcutBar, { type HkShortcutBarItem } from "./HkShortcutBar";

/**
 * HkShortcutBar contract tests: the bar is a role=group of action buttons
 * (not toggle chips), the chord renders through HkKbd keycaps, disabled
 * retires items (or the whole bar), and activation emits the clicked item.
 *
 * MUT:shortcutbar-action — dropping the action emit keeps every render and
 * aria case green while the click case goes red.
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
    return () => h("i", { class: "stub-shortcut-icon" });
  },
});

const ITEMS: HkShortcutBarItem[] = [
  { key: "copy", label: "Copy", chord: "Ctrl+C" },
  { key: "paste", label: "Paste", chord: "Ctrl+V" },
  { key: "escape", label: "Escape" },
];

function itemButtons(container: HTMLElement): HTMLButtonElement[] {
  return Array.from(container.querySelectorAll<HTMLButtonElement>(".hk-shortcut-bar__item"));
}

describe("HkShortcutBar", () => {
  it("renders a labelled group with one button per item", () => {
    const c = mount(h(HkShortcutBar, { items: ITEMS, ariaLabel: "Common shortcuts" }));
    const root = c.querySelector(".hk-shortcut-bar")!;
    expect(root.getAttribute("role")).toBe("group");
    expect(root.getAttribute("aria-label")).toBe("Common shortcuts");
    const buttons = itemButtons(c);
    expect(buttons.length).toBe(3);
    expect(buttons.map((b) => b.textContent)).toEqual(["CopyCtrl+C", "PasteCtrl+V", "Escape"]);
  });

  it("does not render toggle semantics — buttons, not chips", () => {
    const c = mount(h(HkShortcutBar, { items: ITEMS, ariaLabel: "Shortcuts" }));
    for (const button of itemButtons(c)) {
      expect(button.getAttribute("aria-pressed")).toBeNull();
      expect(button.getAttribute("aria-checked")).toBeNull();
      expect(button.getAttribute("role")).toBeNull();
      expect(button.classList.contains("hk-shortcut-bar__item")).toBe(true);
    }
  });

  it("renders the chord through HkKbd keycap syntax and skips it when absent", () => {
    const c = mount(h(HkShortcutBar, { items: ITEMS, ariaLabel: "Shortcuts" }));
    const buttons = itemButtons(c);
    const kbd = buttons[0].querySelector("kbd.hk-kbd")!;
    expect(kbd).not.toBeNull();
    expect(kbd.getAttribute("aria-hidden")).toBe("true");
    expect(kbd.classList.contains("hk-kbd-sm")).toBe(true);
    expect(Array.from(kbd.querySelectorAll(".hk-kbd-key")).map((k) => k.textContent)).toEqual([
      "Ctrl",
      "C",
    ]);
    expect(kbd.querySelector(".hk-kbd-sep")?.textContent).toBe("+");
    expect(buttons[2].querySelector("kbd.hk-kbd")).toBeNull();
  });

  it("renders a component icon and a VNode icon as decorative", () => {
    const c = mount(
      h(HkShortcutBar, {
        ariaLabel: "Shortcuts",
        items: [
          { key: "a", label: "Component icon", icon: StubIcon },
          { key: "b", label: "VNode icon", icon: h("i", { class: "vnode-shortcut-icon" }) },
        ],
      }),
    );
    expect(c.querySelector(".stub-shortcut-icon")).not.toBeNull();
    expect(c.querySelector(".vnode-shortcut-icon")).not.toBeNull();
    for (const box of Array.from(c.querySelectorAll(".hk-shortcut-bar__icon"))) {
      expect(box.getAttribute("aria-hidden")).toBe("true");
    }
  });

  it("ignores invalid icon values instead of rendering an empty icon slot", () => {
    const c = mount(
      h(HkShortcutBar, {
        ariaLabel: "Shortcuts",
        items: [
          { key: "a", label: "Plain" },
          { key: "b", label: "String icon", icon: "sparkles" },
          { key: "c", label: "Number icon", icon: 42 },
          { key: "d", label: "Object icon", icon: {} },
        ],
      }),
    );
    expect(c.querySelectorAll(".hk-shortcut-bar__icon").length).toBe(0);
    expect(itemButtons(c).map((b) => b.textContent)).toEqual([
      "Plain",
      "String icon",
      "Number icon",
      "Object icon",
    ]);
  });

  it("emits action with the clicked item", () => {
    const seen: HkShortcutBarItem[] = [];
    const c = mount(
      h(HkShortcutBar, {
        items: ITEMS,
        ariaLabel: "Shortcuts",
        onAction: (item: HkShortcutBarItem) => seen.push(item),
      }),
    );
    itemButtons(c)[1].click();
    expect(seen.length).toBe(1);
    expect(seen[0].key).toBe("paste");
    expect(seen[0]).toBe(ITEMS[1]);
  });

  it("disables a single item and suppresses its action", () => {
    const seen: string[] = [];
    const items: HkShortcutBarItem[] = [
      { key: "copy", label: "Copy", chord: "Ctrl+C" },
      { key: "paste", label: "Paste", disabled: true },
    ];
    const c = mount(
      h(HkShortcutBar, {
        items,
        ariaLabel: "Shortcuts",
        onAction: (item: HkShortcutBarItem) => seen.push(item.key),
      }),
    );
    const buttons = itemButtons(c);
    expect(buttons[0].disabled).toBe(false);
    expect(buttons[1].disabled).toBe(true);
    buttons[1].dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(seen).toEqual([]);
    // Drop the native attribute too: the click guard must still refuse a
    // synthetic dispatch that reaches the handler.
    buttons[1].removeAttribute("disabled");
    buttons[1].dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(seen).toEqual([]);
    buttons[0].click();
    expect(seen).toEqual(["copy"]);
  });

  it("disables the whole bar with the bar-level disabled prop", () => {
    const seen: string[] = [];
    const c = mount(
      h(HkShortcutBar, {
        items: ITEMS,
        ariaLabel: "Shortcuts",
        disabled: true,
        onAction: (item: HkShortcutBarItem) => seen.push(item.key),
      }),
    );
    const root = c.querySelector(".hk-shortcut-bar")!;
    expect(root.getAttribute("aria-disabled")).toBe("true");
    expect(root.hasAttribute("data-disabled")).toBe(true);
    for (const button of itemButtons(c)) {
      expect(button.disabled).toBe(true);
      button.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    }
    expect(seen).toEqual([]);
    // Drop the native attribute too: the bar-level props.disabled guard
    // itself must refuse a synthetic dispatch that reaches the handler.
    const first = itemButtons(c)[0];
    first.removeAttribute("disabled");
    first.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(seen).toEqual([]);
  });

  it("keeps every item a native type=button so keyboard activation comes from the platform", () => {
    const seen: string[] = [];
    const c = mount(
      h(HkShortcutBar, {
        items: ITEMS,
        ariaLabel: "Shortcuts",
        onAction: (item: HkShortcutBarItem) => seen.push(item.key),
      }),
    );
    const button = itemButtons(c)[0];
    expect(button.tagName).toBe("BUTTON");
    expect(button.getAttribute("type")).toBe("button");
    expect(button.tabIndex).toBe(0);
    button.focus();
    expect(document.activeElement).toBe(button);
    // The component installs no custom keydown handler, so a keydown never
    // double-fires the action on top of the browser's native Enter click.
    // MUT:shortcutbar-keydown-no-double-emit — a keydown handler that also
    // emits makes the first `seen` assertion non-empty.
    button.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(seen).toEqual([]);
    button.click();
    expect(seen).toEqual(["copy"]);
  });

  it("renders nothing when the item list is empty", () => {
    const c = mount(h(HkShortcutBar, { items: [], ariaLabel: "Shortcuts" }));
    expect(c.querySelector(".hk-shortcut-bar")).toBeNull();
  });
});
