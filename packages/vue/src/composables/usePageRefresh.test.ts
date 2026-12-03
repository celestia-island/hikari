// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4); human-directed.
import { createApp, defineComponent, h, nextTick, ref, type App, type VNode } from "vue";
import { afterEach, describe, expect, it } from "vitest";

import { provideActionBar, useActionBar } from "./useActionBar";
import { usePageRefresh } from "./usePageRefresh";

/**
 * The RETIREMENT contract of the page-chrome grammar (2026-12-03 ruling):
 * the per-page refresh button is gone family-wide. `usePageRefresh` stays
 * exported so half-migrated hosts keep compiling, and it registers NOTHING —
 * a page either polls (`useAutoRefresh`) or shows the data it loaded.
 *
 * The pin is behavioural, not just "the module exists": a page that still
 * calls `usePageRefresh` must leave the cluster EMPTY, because a leftover
 * refresh button is exactly what the ruling retired.
 */

const mounts: Array<{ app: App; container: HTMLElement }> = [];

async function settle(): Promise<void> {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 20));
}

function mountUnderShell(content: () => VNode): HTMLElement {
  const Shell = defineComponent({
    name: "ProbeShell",
    setup() {
      const bar = provideActionBar();
      return () => [
        h("div", { class: "probe-view" }, content()),
        h("div", { class: "probe-actions" }, bar.actions.value.flatMap((render) => render())),
      ];
    },
  });
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ setup: () => () => h(Shell) });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

function actionButtons(container: HTMLElement): HTMLButtonElement[] {
  return Array.from(container.querySelectorAll<HTMLButtonElement>(".probe-actions button"));
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

describe("usePageRefresh (retired)", () => {
  it("registers NOTHING — the cluster stays empty", async () => {
    // MUT:refresh-registers-again — re-adding the icon button to the
    // Refresh slot turns this red.
    const view = defineComponent({
      name: "RetiredRefreshPage",
      setup() {
        usePageRefresh(() => {});
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(actionButtons(container)).toHaveLength(0);
    expect(container.querySelector(".page-body")).not.toBeNull();
  });

  it("is a no-op even when it reports its loading state and a custom label", async () => {
    // The old options must not resurrect the button through a side door.
    // MUT:refresh-options-side-door
    const loading = ref(true);
    const view = defineComponent({
      name: "OptionsRefreshPage",
      setup() {
        usePageRefresh(() => {}, { loading, label: "Reload rows", visible: () => true });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(actionButtons(container)).toHaveLength(0);
  });

  it("leaves the rest of the cluster alone", async () => {
    // A page that still calls the retired composable beside a real custom
    // action reads exactly [custom]. comment-gate-ok: this case is a
    // non-claim — the rank table's own shape lives in useActionBar.test.ts,
    // and a rank for a slot that registers nothing has nothing to observe
    // from this harness, so no mutation is named here on purpose.
    const view = defineComponent({
      name: "MixedPage",
      setup() {
        usePageRefresh(() => {});
        useActionBar().setActions(() => [h("button", { "aria-label": "Export" }, "Export")], "export");
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(actionButtons(container).map((button) => button.getAttribute("aria-label"))).toEqual([
      "Export",
    ]);
  });

  it("is a silent no-op outside any action-bar provider", async () => {
    // MUT:no-provider-throws
    const view = defineComponent({
      name: "LooseRefreshPage",
      setup() {
        usePageRefresh(() => {});
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({ setup: () => () => h(view) });
    mounts.push({ app, container });
    expect(() => app.mount(container)).not.toThrow();
    await settle();
    expect(container.querySelector(".page-body")).not.toBeNull();
  });
});
