// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4); human-directed.
import { createApp, defineComponent, h, nextTick, ref, type App, type VNode } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import { setLocale } from "../i18n/context";
import { provideActionBar, useActionBar } from "./useActionBar";
import { usePageCreateAction } from "./usePageCreateAction";
import { usePageRefresh } from "./usePageRefresh";

/**
 * The refresh contract of the page-chrome grammar (`design/page-chrome.md`):
 * THE refresh button of a page is a ghost `HkIconButton` in the Refresh slot
 * of the header's top-right cluster — right of the create, left of custom
 * actions — on the chrome action ladder, named by the hikari bundle, and
 * DISABLED while the page's fetch is in flight.
 *
 * Same harness as usePageCreateAction.test.ts: real mounts under a
 * stand-in for HkAdminShell (no mock of the modules under test), the
 * cluster mirrored into `.probe-actions`.
 */

const mounts: Array<{ app: App; container: HTMLElement }> = [];

async function settle(): Promise<void> {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 20));
}

/** Drive the REAL breakpoint ladder: `useBreakpoint` reads `window.innerWidth`
 *  on `resize`. */
async function setViewport(width: number): Promise<void> {
  Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: width });
  window.dispatchEvent(new Event("resize"));
  await settle();
}

/** Mount `content` under a stand-in for HkAdminShell; the page component is
 *  built ONCE by the caller (see usePageCreateAction.test.ts). */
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
  return mountRoot(() => h(Shell));
}

function mountRoot(content: () => VNode): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ setup: () => content });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

function actionButtons(container: HTMLElement): HTMLButtonElement[] {
  return Array.from(container.querySelectorAll<HTMLButtonElement>(".probe-actions button"));
}

/** The cluster read left to right, by accessible name. */
function labels(container: HTMLElement): Array<string | null> {
  return actionButtons(container).map((button) => button.getAttribute("aria-label"));
}

/** A page whose ONLY action is the refresh. */
function refreshPage(options?: Parameters<typeof usePageRefresh>[1]) {
  return defineComponent({
    name: "RefreshPage",
    setup() {
      usePageRefresh(() => {}, options);
      return () => h("div", { class: "page-body" }, "page");
    },
  });
}

afterEach(async () => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  await setViewport(1280);
});

describe("usePageRefresh", () => {
  it("takes the Refresh slot — right of a create registered after it, left of a custom registered before it", async () => {
    // Call order: the custom action, then the refresh, then the create
    // LAST. The rank table seats the cluster [create][refresh][custom]
    // whatever the order. MUT:refresh-in-create-slot
    const view = defineComponent({
      name: "OrderedPage",
      setup() {
        const bar = useActionBar();
        bar.setActions(() => [h("button", { "aria-label": "Export" }, "Export")], "export");
        usePageRefresh(() => {});
        usePageCreateAction({ label: "Add", onCreate: () => {} });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(labels(container)).toEqual(["Add", "Refresh", "Export"]);
  });

  it("is a ghost HkIconButton on the chrome ladder — 28 narrow, 32 wide — with a 16px refresh glyph", async () => {
    // The button size is never a flat constant: it is the ladder's rung
    // for the CURRENT viewport, read inside the renderer. The glyph is the
    // cluster's fixed 16px.
    // MUT:size-hardcoded-28 MUT:glyph-size-20
    const view = refreshPage();
    const container = mountUnderShell(() => h(view));
    await setViewport(800);
    const narrow = actionButtons(container)[0]!;
    expect(narrow.classList.contains("hk-icon-button")).toBe(true);
    expect(narrow.classList.contains("hk-icon-button-28")).toBe(true);
    expect(narrow.classList.contains("hk-icon-button-ghost")).toBe(true);
    const glyph = narrow.querySelector("svg")!;
    expect(glyph.classList.contains("lucide-refresh-cw")).toBe(true);
    expect(glyph.getAttribute("width")).toBe("16");

    // Only the wide rung tells a frozen 28 apart from the ladder.
    await setViewport(1280);
    const wide = actionButtons(container)[0]!;
    expect(wide.classList.contains("hk-icon-button-32")).toBe(true);
    expect(wide.querySelector("svg")!.getAttribute("width")).toBe("16");
  });

  it("is named by the hikari bundle and follows a runtime locale switch", async () => {
    // The label is resolved inside the renderer, so switching the locale
    // re-labels the mounted button without a re-registration.
    // MUT:refresh-label-pinned-english
    const view = refreshPage();
    const container = mountUnderShell(() => h(view));
    await settle();
    const button = actionButtons(container)[0]!;
    expect(button.getAttribute("aria-label")).toBe("Refresh");
    expect(button.getAttribute("title")).toBe("Refresh");

    try {
      await setLocale("zh-Hans");
      await settle();
      expect(labels(container)).toEqual(["刷新"]);
      expect(actionButtons(container)[0]!.getAttribute("title")).toBe("刷新");
    } finally {
      await setLocale("en");
    }
  });

  it("lets the page override the label", async () => {
    // MUT:refresh-label-override-ignored
    const view = refreshPage({ label: "Reload rows" });
    const container = mountUnderShell(() => h(view));
    await settle();
    const button = actionButtons(container)[0]!;
    expect(button.getAttribute("aria-label")).toBe("Reload rows");
    expect(button.getAttribute("title")).toBe("Reload rows");
  });

  it("runs the page's refresh on click", async () => {
    // MUT:refresh-click-dropped
    const onRefresh = vi.fn();
    const view = defineComponent({
      name: "ClickPage",
      setup() {
        usePageRefresh(onRefresh);
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    actionButtons(container)[0]!.click();
    await settle();
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("DISABLES while loading is true and re-enables when the fetch clears", async () => {
    // MUT:loading-ignored
    const loading = ref(false);
    const view = refreshPage({ loading });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(actionButtons(container)[0]!.disabled).toBe(false);

    loading.value = true;
    await settle();
    expect(actionButtons(container)[0]!.disabled).toBe(true);

    loading.value = false;
    await settle();
    expect(actionButtons(container)[0]!.disabled).toBe(false);
  });

  it("emits nothing while visible() is false and shows again when it flips", async () => {
    // The closed gate emits NOTHING: the cluster is empty, not disabled —
    // the refresh never renders behind a closed gate.
    // MUT:refresh-visible-ignored
    const staged = ref(false);
    const view = refreshPage({ visible: () => staged.value });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(actionButtons(container)).toHaveLength(0);

    staged.value = true;
    await settle();
    expect(labels(container)).toEqual(["Refresh"]);
  });

  it("clears its registration when the view unmounts", async () => {
    // MUT:dispose-dropped
    const view = refreshPage();
    const show = ref(true);
    const container = mountUnderShell(() =>
      show.value ? h(view) : h("div", { class: "page-filler" }, "next"),
    );
    await settle();
    expect(actionButtons(container)).toHaveLength(1);

    show.value = false;
    await settle();
    expect(actionButtons(container)).toHaveLength(0);
  });

  it("is a silent no-op outside any action-bar provider", async () => {
    // A view mounted with no shell above it does not throw, and registers
    // nothing. MUT:no-provider-throws
    const view = refreshPage();
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({ setup: () => () => h(view) });
    mounts.push({ app, container });
    expect(() => app.mount(container)).not.toThrow();
    await settle();
    expect(container.querySelector(".page-body")).not.toBeNull();
    expect(container.querySelector("button")).toBeNull();
  });
});
