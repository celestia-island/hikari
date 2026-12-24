import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, type Component } from "vue";
import { Filter, Search, Wrench } from "lucide-vue-next";

/**
 * HkAdminHeader overflow integration: the page-owned action VNodes fold into
 * the shared action-cluster "…" trigger, the theme-toggle slot stays fixed
 * after it, and the menu rows carry the registered actions' own labels and
 * glyphs (fold order). Layout is mocked at the resolved grid tracks.
 */

interface MenuStubItem {
  key: string;
  label: string;
  icon?: Component;
  disabled?: boolean;
}

function isStubItem(value: unknown): value is MenuStubItem {
  return typeof value === "object" && value !== null && "key" in value && "label" in value;
}

vi.mock("./HkMenu", async () => {
  const { defineComponent, h } = await import("vue");
  const HMenuStub = defineComponent({
    name: "HkMenu",
    props: {
      open: { type: Boolean, default: false },
      items: { type: Array, default: () => [] },
    },
    setup(props, { attrs, slots }) {
      return () => {
        if (!props.open) return null;
        const items = props.items.filter(isStubItem);
        const onSelect = attrs.onSelect;
        return h("div", { class: "menu-stub" }, [
          ...(slots.header?.() ?? []),
          ...items.map((item) =>
            h(
              "button",
              {
                key: item.key,
                class: "menu-stub-row",
                "data-key": item.key,
                disabled: item.disabled,
                onClick: () => {
                  if (typeof onSelect === "function") void onSelect(item.key);
                },
              },
              [
                item.icon ? h("span", { class: "menu-stub-icon" }, [h(item.icon, { size: 16 })]) : null,
                h("span", { class: "menu-stub-label" }, item.label),
              ],
            ),
          ),
        ]);
      };
    },
  });
  return { default: HMenuStub };
});

import { HkAdminHeader } from "./HkAdminHeader";
import HkIconButton from "./HkIconButton";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];
const originalGetComputedStyle = window.getComputedStyle.bind(window);

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  vi.restoreAllMocks();
});

function mount(node: ReturnType<typeof h>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => node });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

function must<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) throw new Error(`missing ${what}`);
  return value;
}

async function settle(): Promise<void> {
  for (let i = 0; i < 12; i += 1) {
    await nextTick();
    await Promise.resolve();
  }
}

/** Mock the resolved balanced-header tracks from the rendered row: every
 *  action wrapper / overflow trigger / fixed theme node = 30px. */
function mockTracks(startPx: number, unitPx: number): void {
  vi.spyOn(window, "getComputedStyle").mockImplementation((el: Element) => {
    const original = originalGetComputedStyle(el);
    return new Proxy(original, {
      get(target, prop, receiver) {
        if (prop === "gridTemplateColumns" && el instanceof HTMLElement) {
          const rows = el.querySelectorAll(
            ".s-admin-header-action, .hk-action-cluster-overflow, .s-theme-fixed",
          ).length;
          return `${startPx}px 100px ${rows * unitPx}px`;
        }
        return Reflect.get(target, prop, receiver);
      },
    });
  });
}

function action(label: string, icon: Component, onClick?: () => void) {
  return h(
    HkIconButton,
    {
      size: 28,
      variant: "ghost",
      "aria-label": label,
      title: label,
      onClick,
    },
    { icon: () => h(icon, { size: 16 }) },
  );
}

function mountHeader(actions: ReturnType<typeof action>[]) {
  return mount(
    h(
      HkAdminHeader,
      {
        username: "alice",
        title: "Providers",
        actions,
      },
      {
        "theme-toggle": () => [h("span", { class: "s-theme-fixed" }, "gear")],
      },
    ),
  );
}

describe("HkAdminHeader action cluster overflow", () => {
  it("folds page actions into one overflow trigger and keeps the theme slot fixed", async () => {
    // 3 actions + theme = 4 rows × 30px = 120; start wing 60px.
    // fold 1 → still 4 rows; fold 2 → 3 rows = 90; fold 3 → 2 rows = 60. ✓
    mockTracks(60, 30);
    const calls: string[] = [];
    const container = mountHeader([
      action("First", Filter, () => calls.push("first")),
      action("Second", Search, () => calls.push("second")),
      action("Third", Wrench, () => calls.push("third")),
    ]);
    await settle();

    expect(container.querySelectorAll(".s-admin-header-action")).toHaveLength(0);
    const trigger = must(
      container.querySelector<HTMLButtonElement>(".hk-action-cluster-overflow button"),
      "overflow trigger",
    );
    expect(trigger.getAttribute("aria-label")).toBe("More actions");
    // Fixed chrome stays rendered after the trigger, never inside the menu.
    const fixed = must(container.querySelector<HTMLElement>(".s-theme-fixed"), "theme slot");
    expect(fixed.textContent).toBe("gear");
    expect(
      container.querySelector(".s-admin-header-actions .hk-action-cluster-overflow")
        ?.compareDocumentPosition(fixed) ?? 0,
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);

    trigger.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle();
    const rows = Array.from(container.querySelectorAll(".menu-stub-row"));
    expect(rows.map((row) => row.textContent)).toEqual(["Third", "Second", "First"]);
    expect(container.querySelectorAll(".menu-stub-icon svg")).toHaveLength(3);

    const thirdRow = must(rows[0], "third row");
    thirdRow.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle();
    expect(calls).toEqual(["third"]);
    expect(container.querySelector(".menu-stub")).toBeNull();
  });

  it("renders every action inline when the header has no resolved grid tracks", async () => {
    // The happy-dom default: gridTemplateColumns is empty → the composable
    // stays inert and the header renders exactly as it did before.
    const container = mountHeader([
      action("First", Filter),
      action("Second", Search),
    ]);
    await settle();
    expect(container.querySelectorAll(".s-admin-header-action")).toHaveLength(2);
    expect(container.querySelector(".hk-action-cluster-overflow")).toBeNull();
    expect(container.querySelector(".s-theme-fixed")).not.toBeNull();
  });
});
