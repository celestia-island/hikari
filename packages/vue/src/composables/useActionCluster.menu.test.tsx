import { afterEach, describe, expect, it, vi } from "vitest";
import {
  computed,
  createApp,
  defineComponent,
  h,
  nextTick,
  ref,
  type Component,
  type VNode,
} from "vue";
import { Filter, Search } from "lucide-vue-next";

import { actionClusterItemFromVNode, useActionCluster, type HkActionClusterItem } from "./useActionCluster";
import HkIconButton from "../components/HkIconButton";

/**
 * The REAL HkMenu seam (no HkMenu stub): the overflow trigger opens the
 * shared menu component itself, its rows carry the extracted icon + label,
 * and selecting a row proxies through to the hidden original trigger. The
 * unit suite stubs HkMenu to keep the fold tests deterministic; this file
 * pins the wiring between the composable and the real menu: open /
 * onUpdate:open, items shape, anchor, placement, and onSelect.
 */

const calls: string[] = [];
const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];
const originalGetComputedStyle = window.getComputedStyle.bind(window);

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  calls.length = 0;
  document.body.innerHTML = "";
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

function iconButton(label: string, icon: Component, key: string): VNode {
  return h(
    HkIconButton,
    {
      size: 28,
      variant: "ghost",
      "aria-label": label,
      title: label,
      onClick: () => {
        calls.push(key);
      },
    },
    { icon: () => h(icon, { size: 16 }) },
  );
}

function mockTracks(startPx: number, unitPx: number): void {
  vi.spyOn(window, "getComputedStyle").mockImplementation((el: Element) => {
    const original = originalGetComputedStyle(el);
    return new Proxy(original, {
      get(target, prop) {
        if (prop === "gridTemplateColumns" && el instanceof HTMLElement) {
          const rows = el.querySelectorAll(".s-action, .hk-action-cluster-overflow").length;
          return `${startPx}px 100px ${rows * unitPx}px`;
        }
        const value: unknown = Reflect.get(target, prop, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
  });
}

describe("useActionCluster real HkMenu seam", () => {
  it("opens the real menu, renders icon + label rows, and clicks the hidden original", async () => {
    mockTracks(30, 30);
    const Harness = defineComponent({
      name: "RealMenuHarness",
      setup() {
        const clusterRoot = ref<HTMLElement | null>(null);
        const items = computed<HkActionClusterItem[]>(() =>
          [iconButton("First", Filter, "first"), iconButton("Second", Search, "second")].map(
            (vnode, index) => actionClusterItemFromVNode(vnode, `a${index}`),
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
    trigger.click();
    await settle();

    const rows = Array.from(document.body.querySelectorAll<HTMLButtonElement>(".hk-menu-row"));
    expect(rows.map((row) => (row.textContent ?? "").trim())).toEqual(["Second", "First"]);
    expect(document.body.querySelectorAll(".hk-menu-row .hk-menu-item-icon svg")).toHaveLength(2);
    // Desktop viewport (happy-dom default): the menu renders as the anchored
    // popout, not the phone bottom sheet.
    expect(document.body.querySelector(".hk-select-sheet-panel")).toBeNull();

    rows[0]?.click();
    await settle();
    expect(calls).toEqual(["second"]);
    expect(document.activeElement).toBe(trigger);
  });
});
