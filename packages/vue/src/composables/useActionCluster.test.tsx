import { afterEach, describe, expect, it, vi } from "vitest";
import { computed, createApp, defineComponent, h, nextTick, ref, type Component, type VNode } from "vue";
import { Filter, Search, Wrench } from "lucide-vue-next";

import { actionClusterItemFromVNode, useActionCluster, type HkActionClusterItem } from "./useActionCluster";
import HkButton from "../components/HkButton";
import HkFilterTrigger from "../components/HkFilterTrigger";
import HIcon from "../components/HkIcon";
import HkIconButton from "../components/HkIconButton";
import HkSearchTrigger from "../components/HkSearchTrigger";

/**
 * The action-cluster overflow contract.
 *
 * Two halves:
 * - extraction: labels come from the existing localized tooltip / aria-label
 *   strings and glyphs from the button the page already rendered (no second
 *   naming registry); an unlabeled action is never dropped and never becomes
 *   an unnamed menu row (comment-gate-ok: behaviour pinned by the
 *   "keeps an unlabeled trailing action visible" case below);
 * - folding: the resolved balanced-header tracks drive the fold count; the
 *   folded originals stay mounted (hidden) so a menu row can click the real
 *   button and popovers keep their anchor; menu order is the fold order.
 *
 * Layout is mocked at the ONE measurement boundary (getComputedStyle's
 * gridTemplateColumns) and derives from the rendered DOM, so the fold loop
 * sees real transitions instead of a canned sequence.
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

vi.mock("../components/HkMenu", async () => {
  const { defineComponent, h } = await import("vue");
  const HMenuStub = defineComponent({
    name: "HkMenu",
    props: {
      open: { type: Boolean, default: false },
      items: { type: Array, default: () => [] },
    },
    setup(props, { attrs }) {
      return () => {
        if (!props.open) return null;
        const items = props.items.filter(isStubItem);
        const onSelect = attrs.onSelect;
        return h(
          "div",
          {
            class: "menu-stub",
            "data-above-chrome": attrs.aboveChrome === true ? "true" : "false",
            "data-placement": typeof attrs.placement === "string" ? attrs.placement : "",
          },
          items.map((item) =>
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
                item.icon
                  ? h("span", { class: "menu-stub-icon" }, [h(item.icon, { size: 16 })])
                  : null,
                h("span", { class: "menu-stub-label" }, item.label),
              ],
            ),
          ),
        );
      };
    },
  });
  return { default: HMenuStub };
});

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

/** Mock the ONE layout boundary: wing tracks derived from the rendered row.
 *  Each cluster row takes UNIT px; the start wing is START px. */
function mockTracks(startPx: number, unitPx: number): void {
  vi.spyOn(window, "getComputedStyle").mockImplementation((el: Element) => {
    const original = originalGetComputedStyle(el);
    return new Proxy(original, {
      get(target, prop) {
        if (prop === "gridTemplateColumns" && el instanceof HTMLElement) {
          const rows = el.querySelectorAll(
            ".s-action, .hk-action-cluster-overflow, .s-fixed",
          ).length;
          return `${startPx}px 100px ${rows * unitPx}px`;
        }
        const value: unknown = Reflect.get(target, prop, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
  });
}

function iconButton(label: string, icon: Component, onClick?: () => void): VNode {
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

function mountCluster(actions: () => VNode[], fixed = true) {
  const Harness = defineComponent({
    name: "ClusterHarness",
    setup() {
      const clusterRoot = ref<HTMLElement | null>(null);
      const items = computed<HkActionClusterItem[]>(() =>
        actions().map((vnode, index) => actionClusterItemFromVNode(vnode, `a${index}`)),
      );
      const cluster = useActionCluster({
        rootRef: clusterRoot,
        items: () => items.value,
      });
      return () => (
        <header class="s-balanced-header">
          <div class="s-header-wing-start">start</div>
          <div class="s-header-wing-center">centre</div>
          <div ref={clusterRoot} class="s-header-wing-end">
            {cluster.visibleItems.value.map((item) => (
              <span key={item.key} class="s-action" data-hk-action-key={item.key}>
                {item.vnode}
              </span>
            ))}
            {cluster.renderOverflow()}
            {fixed ? <span class="s-fixed">fixed</span> : null}
          </div>
        </header>
      );
    },
  });
  return mount(h(Harness));
}

describe("actionClusterItemFromVNode", () => {
  it("reads the existing localized label and the button's own glyph", () => {
    const filter = actionClusterItemFromVNode(iconButton("Filter nodes", Filter), "filter");
    expect(filter.label).toBe("Filter nodes");
    expect(filter.icon).toBe(Filter);
    expect(filter.disabled).toBe(false);

    const trigger = actionClusterItemFromVNode(
      h(HkFilterTrigger, { fields: [], label: "Filters" }),
      "trigger",
    );
    expect(trigger.label).toBe("Filters");
    expect(trigger.icon).toBe(Filter);

    const defaultLabel = actionClusterItemFromVNode(h(HkFilterTrigger, { fields: [] }), "default");
    expect(defaultLabel.label).toBe("Filters");

    const search = actionClusterItemFromVNode(h(HkSearchTrigger, {}), "search");
    expect(search.label).toBe("Search");
    expect(search.icon).toBe(Search);
  });

  it("resolves an HkButton's named icon through the shared icon registry", () => {
    const action = actionClusterItemFromVNode(
      h(HkButton, { variant: "primary", size: "sm", icon: "plus", label: "New client" }),
      "create",
    );
    expect(action.label).toBe("New client");
    const icon = must(action.icon, "HkButton icon");
    const container = mount(h(icon, { size: 16 }));
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("honours a component-valued icon prop on free-form action components", () => {
    const WrenchAction = defineComponent({
      name: "WrenchAction",
      props: {
        label: { type: String, default: "" },
        icon: { type: Object, default: undefined },
      },
      setup: () => () => h("button", { type: "button" }, "deploy"),
    });
    const action = actionClusterItemFromVNode(
      h(WrenchAction, { label: "Deploy assistant", icon: Wrench }),
      "deploy",
    );
    expect(action.label).toBe("Deploy assistant");
    expect(action.icon).toBe(Wrench);
  });

  it("returns an item for an unlabeled action (never drops it; empty label blocks folding)", () => {
    const action = actionClusterItemFromVNode(
      h(HkIconButton, { size: 28, variant: "ghost" }, { icon: () => h(Filter, { size: 16 }) }),
      "bare",
    );
    expect(action.label).toBe("");
    expect(action.vnode).toBeDefined();
  });

  it("carries the disabled state into the menu row", () => {
    const action = actionClusterItemFromVNode(
      h(
        HkIconButton,
        {
          size: 28,
          variant: "ghost",
          "aria-label": "Sync",
          disabled: true,
        },
        { icon: () => h(Wrench, { size: 16 }) },
      ),
      "sync",
    );
    expect(action.disabled).toBe(true);
  });

  it("resolves an array-child icon and a named HIcon slot", () => {
    const arrayChild = actionClusterItemFromVNode(
      h(HkIconButton, { size: 28, variant: "ghost", "aria-label": "Array icon" }, [
        h(Filter, { size: 16 }),
      ]),
      "array",
    );
    expect(arrayChild.icon).toBe(Filter);

    const named = actionClusterItemFromVNode(
      h(
        HkIconButton,
        { size: 28, variant: "ghost", "aria-label": "Named icon" },
        { icon: () => h(HIcon, { name: "plus", size: 16 }) },
      ),
      "named",
    );
    const icon = must(named.icon, "named HIcon glyph");
    const container = mount(h(icon, { size: 16 }));
    expect(container.querySelector("svg")).not.toBeNull();
  });
});

describe("useActionCluster", () => {
  it("folds trailing actions until the wings balance and lists them in fold order", async () => {
    // 3 actions + fixed = 4 rows × 30px = 120 initially; start wing 60px.
    // fold 1 → still 4 rows (no gain); fold 2 → 3 rows = 90; fold 3 → 2 rows = 60. ✓
    mockTracks(60, 30);
    const calls: string[] = [];
    const actions = () => [
      iconButton("First", Filter, () => calls.push("first")),
      iconButton("Second", Search, () => calls.push("second")),
      iconButton("Third", Wrench, () => calls.push("third")),
    ];
    const container = mountCluster(actions);
    await settle();

    expect(container.querySelectorAll(".s-action")).toHaveLength(0);
    const trigger = must(
      container.querySelector<HTMLButtonElement>(".hk-action-cluster-overflow button"),
      "overflow trigger",
    );
    expect(trigger.getAttribute("aria-label")).toBe("More actions");
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    // The folded originals stay mounted (hidden host) so their popovers and
    // click handlers remain live.
    const foldedKeys = Array.from(
      container.querySelectorAll(".hk-action-cluster-folded [data-hk-action-key]"),
    ).map((el) => el.getAttribute("data-hk-action-key"));
    // The hidden host renders in folded (menu) order; menu row order follows.
    expect(foldedKeys).toEqual(["a2", "a1", "a0"]);

    trigger.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    const menu = must(container.querySelector<HTMLElement>(".menu-stub"), "menu stub");
    expect(menu.getAttribute("data-placement")).toBe("bottom-end");
    expect(menu.getAttribute("data-above-chrome")).toBe("false");
    const rows = Array.from(container.querySelectorAll(".menu-stub-row"));
    expect(rows.map((row) => row.textContent)).toEqual(["Third", "Second", "First"]);
    // Each row carries the action's own glyph.
    expect(container.querySelectorAll(".menu-stub-icon svg")).toHaveLength(3);

    const firstRow = must(rows[0], "first menu row");
    firstRow.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle();
    expect(calls).toEqual(["third"]);
    // HkMenu unmounts the focused row; focus lands on the "…" trigger
    // before the original button runs, never on <body>.
    // MUT:focus-returns-to-trigger
    expect(document.activeElement).toBe(trigger);
    expect(container.querySelector(".menu-stub")).toBeNull();
  });

  it("leaves the row untouched when the wings already balance", async () => {
    mockTracks(120, 30);
    const container = mountCluster(() => [
      iconButton("First", Filter),
      iconButton("Second", Search),
    ]);
    await settle();
    expect(container.querySelectorAll(".s-action")).toHaveLength(2);
    expect(container.querySelector(".hk-action-cluster-overflow")).toBeNull();
  });

  it("reverts a fold that never narrows the end wing", async () => {
    // start 10, every row-width variant reports 300 — folding buys nothing.
    vi.spyOn(window, "getComputedStyle").mockImplementation((el: Element) => {
      const original = originalGetComputedStyle(el);
      return new Proxy(original, {
        get(target, prop) {
          if (prop === "gridTemplateColumns") return "10px 100px 300px";
          const value: unknown = Reflect.get(target, prop, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
    });
    const container = mountCluster(() => [
      iconButton("First", Filter),
      iconButton("Second", Search),
    ]);
    await settle();
    expect(container.querySelectorAll(".s-action")).toHaveLength(2);
    expect(container.querySelector(".hk-action-cluster-overflow")).toBeNull();
  });

  it("keeps a fold that saves width (a wide labelled action into one trigger)", async () => {
    // A labelled action is wider than an icon trigger: 45px vs 30px.
    vi.spyOn(window, "getComputedStyle").mockImplementation((el: Element) => {
      const original = originalGetComputedStyle(el);
      return new Proxy(original, {
        get(target, prop, receiver) {
          if (prop === "gridTemplateColumns" && el instanceof HTMLElement) {
            const actions = el.querySelectorAll(".s-action").length;
            const overflow = el.querySelector(".hk-action-cluster-overflow") ? 1 : 0;
            const fixed = el.querySelectorAll(".s-fixed").length;
            return `60px 100px ${actions * 45 + overflow * 30 + fixed * 30}px`;
          }
          return Reflect.get(target, prop, receiver);
        },
      });
    });
    const onCreate = vi.fn();
    const container = mountCluster(() => [
      h(HkButton, {
        variant: "primary",
        size: "sm",
        icon: "plus",
        label: "New client",
        onClick: onCreate,
      }),
    ]);
    await settle();
    expect(container.querySelectorAll(".s-action")).toHaveLength(0);
    const trigger = must(
      container.querySelector<HTMLButtonElement>(".hk-action-cluster-overflow button"),
      "overflow trigger",
    );
    trigger.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle();
    const row = must(container.querySelector<HTMLButtonElement>(".menu-stub-row"), "create row");
    expect(row.textContent).toBe("New client");
    row.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle();
    expect(onCreate).toHaveBeenCalledTimes(1);
  });

  it("passes aboveChrome through and keeps disabled items disabled in the menu", async () => {
    mockTracks(30, 30);
    const Harness = defineComponent({
      name: "DisabledClusterHarness",
      setup() {
        const clusterRoot = ref<HTMLElement | null>(null);
        const items = computed<HkActionClusterItem[]>(() =>
          [
            iconButton("First", Filter),
            h(
              HkIconButton,
              {
                size: 28,
                variant: "ghost",
                "aria-label": "Paused",
                disabled: true,
              },
              { icon: () => h(Search, { size: 16 }) },
            ),
          ].map((vnode, index) => actionClusterItemFromVNode(vnode, `a${index}`)),
        );
        const cluster = useActionCluster({
          rootRef: clusterRoot,
          items: () => items.value,
          aboveChrome: () => true,
        });
        return () => (
          <header class="s-balanced-header">
            <div class="s-header-wing-start">start</div>
            <div class="s-header-wing-center">centre</div>
            <div ref={clusterRoot} class="s-header-wing-end">
              {cluster.visibleItems.value.map((item) => (
                <span key={item.key} class="s-action">
                  {item.vnode}
                </span>
              ))}
              {cluster.renderOverflow()}
            </div>
          </header>
        );
      },
    });
    const container = mount(h(Harness));
    await settle();
    const trigger = must(
      container.querySelector<HTMLButtonElement>(".hk-action-cluster-overflow button"),
      "overflow trigger",
    );
    trigger.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle();
    const menu = must(container.querySelector<HTMLElement>(".menu-stub"), "menu stub");
    expect(menu.getAttribute("data-above-chrome")).toBe("true");
    const rows = Array.from(container.querySelectorAll<HTMLButtonElement>(".menu-stub-row"));
    expect(rows.map((row) => (row.textContent ?? "").trim())).toEqual(["Paused", "First"]);
    expect(rows[0]?.disabled).toBe(true);
    expect(rows[1]?.disabled).toBe(false);
  });

  it("keeps an unlabeled trailing action visible (no unnamed overflow rows)", async () => {
    mockTracks(10, 30);
    const container = mountCluster(() => [
      iconButton("First", Filter),
      h(HkIconButton, { size: 28, variant: "ghost" }, { icon: () => h(Search, { size: 16 }) }),
    ]);
    await settle();
    expect(container.querySelectorAll(".s-action")).toHaveLength(2);
    expect(container.querySelector(".hk-action-cluster-overflow")).toBeNull();
  });

  it("reconciles again when the action list changes", async () => {
    mockTracks(60, 30);
    const actions = ref<VNode[]>([
      iconButton("First", Filter),
      iconButton("Second", Search),
    ]);
    const container = mountCluster(() => actions.value);
    await settle();
    expect(container.querySelector(".hk-action-cluster-overflow")).not.toBeNull();

    actions.value = [iconButton("First", Filter)];
    await settle();
    expect(container.querySelector(".hk-action-cluster-overflow")).toBeNull();
    expect(container.querySelectorAll(".s-action")).toHaveLength(1);
  });

  it("refits when fixed chrome inside the wing changes", async () => {
    mockTracks(60, 30);
    const extraFixed = ref(0);
    const Harness = defineComponent({
      name: "FixedChromeHarness",
      setup() {
        const clusterRoot = ref<HTMLElement | null>(null);
        const items = computed<HkActionClusterItem[]>(() =>
          [iconButton("First", Filter), iconButton("Second", Search)].map((vnode, index) =>
            actionClusterItemFromVNode(vnode, `a${index}`),
          ),
        );
        const cluster = useActionCluster({ rootRef: clusterRoot, items: () => items.value });
        return () => (
          <header class="s-balanced-header">
            <div class="s-header-wing-start">start</div>
            <div class="s-header-wing-center">centre</div>
            <div ref={clusterRoot} class="s-header-wing-end">
              {cluster.visibleItems.value.map((item) => (
                <span key={item.key} class="s-action">
                  {item.vnode}
                </span>
              ))}
              {cluster.renderOverflow()}
              {Array.from({ length: extraFixed.value }, (_, i) => (
                <span key={`fixed-${i}`} class="s-fixed">
                  fixed {i}
                </span>
              ))}
            </div>
          </header>
        );
      },
    });
    const container = mount(h(Harness));
    await settle();
    // 2 actions = 2 rows × 30 = 60 <= start 60: no fold yet.
    expect(container.querySelector(".hk-action-cluster-overflow")).toBeNull();

    extraFixed.value = 2;
    await settle();
    // Fixed chrome added: 2 actions + 2 fixed = 120 > 60; folding both leaves
    // overflow + 2 fixed = 90 (<120), so the cluster must refit and fold.
    expect(container.querySelector(".hk-action-cluster-overflow")).not.toBeNull();
    expect(container.querySelectorAll(".s-action")).toHaveLength(0);
    expect(container.querySelectorAll(".s-fixed")).toHaveLength(2);
  });
});
