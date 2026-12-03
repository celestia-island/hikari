// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4); human-directed.
import { createApp, defineComponent, h, nextTick, ref, type App, type VNode } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import { provideActionBar } from "./useActionBar";
import { usePageCreateAction } from "./usePageCreateAction";
import { usePageRefresh } from "./usePageRefresh";

/**
 * The create-action contract of the page-chrome grammar
 * (`design/page-chrome.md`, the create rule): a page's primary create
 * action is a plus ICON button in the header's top-right cluster, seated by
 * its slot LEFT of the refresh — not a standalone button inside the page
 * body — and the page's label is its accessible name and tooltip.
 *
 * Exercised through real mounts with a stand-in for the shell (repo
 * convention: raw createApp + container queries, no mock of the modules
 * under test). The stand-in calls `provideActionBar()` exactly as
 * HkAdminShell does and mirrors the cluster into `.probe-actions`, so every
 * assertion reads real DOM.
 */

const mounts: Array<{ app: App; container: HTMLElement }> = [];

async function settle(): Promise<void> {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 20));
}

/** Drive the REAL breakpoint ladder (the useChromeActionSize.test shape):
 *  `useBreakpoint` reads `window.innerWidth` on `resize`. */
async function setViewport(width: number): Promise<void> {
  Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: width });
  window.dispatchEvent(new Event("resize"));
  await settle();
}

/**
 * Mount `content` under a stand-in for HkAdminShell. The registering view
 * renders as a CHILD of the provider (injection resolves downward, from
 * the provider to its descendants), and a page component is built ONCE by
 * the caller, outside this render function: one built per render would
 * remount (and re-register) on every shell update.
 */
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

afterEach(async () => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  await setViewport(1280);
});

describe("usePageCreateAction", () => {
  it("takes the Create slot — the plus lands LEFT of a refresh registered before it", async () => {
    // The REFRESH registers first and the create action second: with a
    // position taken from call order the plus would land right of the
    // refresh; the slot rank seats it instead.
    // MUT:create-in-refresh-slot MUT:refresh-in-create-slot
    const view = defineComponent({
      name: "CreatePage",
      setup() {
        usePageRefresh(() => {});
        usePageCreateAction({ label: "Create client", onCreate: () => {} });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(labels(container)).toEqual(["Create client", "Refresh"]);
    const [create, refresh] = actionButtons(container);
    expect(create!.compareDocumentPosition(refresh!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("is a ghost HkIconButton on the chrome ladder — 28 narrow, 32 wide — with a 16px plus glyph", async () => {
    // The button size is never a flat constant: it is the ladder's rung
    // for the CURRENT viewport, read inside the renderer. The glyph is the
    // cluster's fixed 16px.
    // MUT:size-hardcoded-24 MUT:glyph-size-20
    const view = defineComponent({
      name: "LadderPage",
      setup() {
        usePageCreateAction({ label: "Add", onCreate: () => {} });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await setViewport(800);
    const narrow = actionButtons(container)[0]!;
    expect(narrow.classList.contains("hk-icon-button")).toBe(true);
    expect(narrow.classList.contains("hk-icon-button-28")).toBe(true);
    expect(narrow.classList.contains("hk-icon-button-ghost")).toBe(true);
    const glyph = narrow.querySelector("svg")!;
    expect(glyph.classList.contains("lucide-plus")).toBe(true);
    expect(glyph.getAttribute("width")).toBe("16");
    expect(glyph.getAttribute("height")).toBe("16");

    // MUT:size-hardcoded-28 — only the wide rung tells a frozen 28 apart.
    await setViewport(1280);
    const wide = actionButtons(container)[0]!;
    expect(wide.classList.contains("hk-icon-button-32")).toBe(true);
    expect(wide.querySelector("svg")!.getAttribute("width")).toBe("16");
  });

  it("names the button with the page's label — accessible name and tooltip, no visible caption", async () => {
    // The visible caption the in-page button printed is demoted to
    // aria-label + title. MUT:label-not-aria-label MUT:label-not-tooltip
    const view = defineComponent({
      name: "LabelledPage",
      setup() {
        usePageCreateAction({ label: "Create client", onCreate: () => {} });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    const [create] = actionButtons(container);
    expect(create!.getAttribute("aria-label")).toBe("Create client");
    expect(create!.getAttribute("title")).toBe("Create client");
    expect(create!.textContent?.trim()).toBe("");
  });

  it("re-resolves a FUNCTION label on every header render, under one registration", async () => {
    // A page whose create action follows its sub-tab (or its locale) keeps
    // a single registration; the label is read inside the renderer.
    // MUT:function-label-captured-once
    const caption = ref("Add webhook");
    const view = defineComponent({
      name: "RelabelledPage",
      setup() {
        usePageCreateAction({ label: () => caption.value, onCreate: () => {} });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(labels(container)).toEqual(["Add webhook"]);

    caption.value = "Add schedule";
    await settle();
    expect(labels(container)).toEqual(["Add schedule"]);
    expect(actionButtons(container)).toHaveLength(1);
  });

  it("opens the page's own create flow on click", async () => {
    // MUT:create-click-dropped
    const onCreate = vi.fn();
    const view = defineComponent({
      name: "ClickPage",
      setup() {
        usePageCreateAction({ label: "Add webhook", onCreate });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    actionButtons(container)[0]!.click();
    await settle();
    expect(onCreate).toHaveBeenCalledTimes(1);
  });

  it("renders a custom glyph in place of the plus", async () => {
    const view = defineComponent({
      name: "GlyphPage",
      setup() {
        usePageCreateAction({
          label: "Import keys",
          onCreate: () => {},
          icon: () => h("svg", { "data-fake-glyph": "" }),
        });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    const button = actionButtons(container)[0]!;
    expect(button.getAttribute("aria-label")).toBe("Import keys");
    expect(button.querySelector("svg[data-fake-glyph]")).not.toBeNull();
    expect(button.querySelector(".lucide-plus")).toBeNull();
  });

  it("hides while visible() is false and comes back when it flips", async () => {
    // The closed gate emits NOTHING — the cluster holds only the refresh.
    // MUT:create-visible-ignored
    const allowed = ref(false);
    const view = defineComponent({
      name: "GatedPage",
      setup() {
        usePageCreateAction({
          label: "Create client",
          onCreate: () => {},
          visible: () => allowed.value,
        });
        usePageRefresh(() => {});
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(labels(container)).toEqual(["Refresh"]);

    allowed.value = true;
    await settle();
    expect(labels(container)).toEqual(["Create client", "Refresh"]);
  });

  it("disables while the page reports an in-flight save — ref or function", async () => {
    // MUT:disabled-ignored
    const busy = ref(true);
    const byRef = defineComponent({
      name: "BusyRefPage",
      setup() {
        usePageCreateAction({ label: "Add", onCreate: () => {}, disabled: busy });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const byFunction = defineComponent({
      name: "BusyFnPage",
      setup() {
        usePageCreateAction({ label: "Add", onCreate: () => {}, disabled: () => busy.value });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const refContainer = mountUnderShell(() => h(byRef));
    const fnContainer = mountUnderShell(() => h(byFunction));
    await settle();
    expect(actionButtons(refContainer)[0]!.disabled).toBe(true);
    expect(actionButtons(fnContainer)[0]!.disabled).toBe(true);

    busy.value = false;
    await settle();
    expect(actionButtons(refContainer)[0]!.disabled).toBe(false);
    expect(actionButtons(fnContainer)[0]!.disabled).toBe(false);
  });

  it("clears its own registration when the view unmounts", async () => {
    // MUT:dispose-dropped
    const view = defineComponent({
      name: "LeavingPage",
      setup() {
        usePageCreateAction({ label: "Add", onCreate: () => {} });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const show = ref(true);
    const container = mountUnderShell(() =>
      show.value ? h(view) : h("div", { class: "page-filler" }, "next"),
    );
    await settle();
    expect(actionButtons(container)).toHaveLength(1);

    show.value = false;
    await settle();
    expect(container.querySelector(".page-body")).toBeNull();
    expect(actionButtons(container)).toHaveLength(0);
  });

  it("is a silent no-op outside any action-bar provider", async () => {
    // A view mounted with no shell above it (a bare test mount, an
    // embedded widget) does not throw, and registers nothing.
    // MUT:no-provider-throws
    const view = defineComponent({
      name: "BarePage",
      setup() {
        usePageCreateAction({ label: "Add", onCreate: () => {} });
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
    expect(container.querySelector("button")).toBeNull();
  });
});
