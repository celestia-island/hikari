// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4); human-directed.
import { createApp, defineComponent, h, nextTick, ref, type App, type VNode } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import { provideActionBar, useActionBar } from "./useActionBar";
import { usePageCreateAction } from "./usePageCreateAction";

/**
 * The create-action contract of the page-chrome grammar, wave 3
 * (`design/page-chrome.md`, the create rule): the page's primary create
 * action is a SOLID, LABELLED button at the LEFT edge of the header's
 * top-right cluster — `HkButton` primary/sm with the plus glyph and the
 * page's own words as the visible title, its min-height pinned to the
 * chrome ladder rung so it stands flush with its icon siblings. Below 640px
 * the label collapses to the icon square (`collapseLabel`), and the same
 * string stays the accessible name.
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

/** Drive the REAL breakpoint ladder (`useBreakpoint` reads
 *  `window.innerWidth` on `resize`). */
async function setViewport(width: number): Promise<void> {
  Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: width });
  window.dispatchEvent(new Event("resize"));
  await settle();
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

/** The first button, or a thrown failure — the ratchet forbids `!` here. */
function firstButton(container: HTMLElement): HTMLButtonElement {
  const [button] = actionButtons(container);
  if (!button) throw new Error("expected at least one action button");
  return button;
}

afterEach(async () => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  await setViewport(1280);
});

describe("usePageCreateAction", () => {
  it("is the LEFTMOST member of the cluster (Create slot rank 0), whatever the call order", async () => {
    // The create action registers FIRST and a custom action SECOND. What
    // makes the mutation bite is the RANK: a create pushed into a custom
    // slot becomes a custom, and customs stuff right-to-left by descending
    // registration, so it lands right of "Export".
    // MUT:create-in-custom-slot
    const view = defineComponent({
      name: "CreatePage",
      setup() {
        // Create FIRST, the custom action second. What makes the mutation
        // (Create → a custom slot) red is the RANK leaving the canonical
        // zone: the create is then a custom, and customs stuff right-to-
        // left by descending registration, so it lands right of "Export".
        // (The order here is only what makes that visible — with the custom
        // registered first the mutated create would tie on a higher seq and
        // still sort left.)
        usePageCreateAction({ label: "New client", onCreate: () => {} });
        useActionBar().setActions(() => [h("button", { "aria-label": "Export" }, "Export")], "export");
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(labels(container)).toEqual(["New client", "Export"]);
  });

  it("is a SOLID, labelled button — primary/sm, plus glyph, the page's words visible", async () => {
    // The 2026-12-03 ruling: the visible title rides the button (the
    // reference screenshot's solid "＋ 新建客户端"), and the glyph is the
    // plus. MUT:create-ghost-icon-only MUT:create-glyph-not-plus
    const view = defineComponent({
      name: "LabelledPage",
      setup() {
        usePageCreateAction({ label: "New client", onCreate: () => {} });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    const button = firstButton(container);
    expect(button.classList.contains("hk-btn")).toBe(true);
    expect(button.classList.contains("hk-btn-primary")).toBe(true);
    expect(button.classList.contains("hk-btn-sm")).toBe(true);
    // The visible title, not a tooltip standing in for it.
    const caption = button.querySelector(".hk-btn-label");
    expect(caption?.textContent).toBe("New client");
    expect(button.getAttribute("aria-label")).toBe("New client");
    // The glyph box is the button family's 16px step (the svg fills the
    // CSS-sized span; HIcon's size class is the geometry contract).
    const glyphBox = button.querySelector(".hk-btn-icon .hk-icon");
    expect(glyphBox?.classList.contains("hk-icon-16")).toBe(true);
    expect(glyphBox?.querySelector("svg")?.classList.contains("lucide-plus")).toBe(true);
  });

  it("collapses the label below 640px and keeps the accessible name", async () => {
    // `collapseLabel: "sm"` is the button family's own responsive form: the
    // label hides under the breakpoint, the square stays, and the name the
    // square carries is the same string.
    // MUT:create-collapse-dropped
    const view = defineComponent({
      name: "CollapsePage",
      setup() {
        usePageCreateAction({ label: "New client", onCreate: () => {} });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    const button = firstButton(container);
    expect(button.classList.contains("hk-btn-label-collapse-sm")).toBe(true);
    expect(button.getAttribute("aria-label")).toBe("New client");
  });

  it("stands at the chrome ladder's rung height — 28 narrow, 32 wide", async () => {
    // A labelled button taller than its icon siblings reads as a different
    // button family, so its min-height follows the rung.
    // MUT:create-height-frozen-28
    const view = defineComponent({
      name: "LadderPage",
      setup() {
        usePageCreateAction({ label: "Add", onCreate: () => {} });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await setViewport(800);
    expect(firstButton(container).style.minHeight).toBe("28px");
    await setViewport(1280);
    expect(firstButton(container).style.minHeight).toBe("32px");
  });

  it("re-resolves a FUNCTION label on every header render, under one registration", async () => {
    // A page whose create verb depends on its sub-tab (or its locale) keeps
    // the button labelled correctly without re-registering.
    // MUT:function-label-captured-once
    const mode = ref("client");
    const view = defineComponent({
      name: "DynamicLabelPage",
      setup() {
        usePageCreateAction({
          label: () => (mode.value === "client" ? "New client" : "New secret"),
          onCreate: () => {},
        });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(labels(container)).toEqual(["New client"]);
    mode.value = "secret";
    await settle();
    expect(labels(container)).toEqual(["New secret"]);
    expect(actionButtons(container)).toHaveLength(1);
  });

  it("opens the page's own create flow on click", async () => {
    // MUT:create-click-dropped
    const onCreate = vi.fn();
    const view = defineComponent({
      name: "ClickPage",
      setup() {
        usePageCreateAction({ label: "New client", onCreate });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    firstButton(container).click();
    await settle();
    expect(onCreate).toHaveBeenCalledTimes(1);
  });

  it("hides while visible() is false and comes back when it flips", async () => {
    // MUT:create-visible-ignored
    const shown = ref(false);
    const view = defineComponent({
      name: "GatedPage",
      setup() {
        usePageCreateAction({ label: "New client", onCreate: () => {}, visible: () => shown.value });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(actionButtons(container)).toHaveLength(0);
    shown.value = true;
    await settle();
    expect(labels(container)).toEqual(["New client"]);
  });

  it("disables while the page reports an in-flight save — ref or function", async () => {
    // MUT:create-disabled-ignored
    const busy = ref(false);
    const view = defineComponent({
      name: "BusyPage",
      setup() {
        usePageCreateAction({ label: "New client", onCreate: () => {}, disabled: busy });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(firstButton(container).disabled).toBe(false);
    busy.value = true;
    await settle();
    expect(firstButton(container).disabled).toBe(true);
    busy.value = false;
    await settle();
    expect(firstButton(container).disabled).toBe(false);
  });

  it("clears its own registration when the view unmounts", async () => {
    // MUT:dispose-dropped
    const view = defineComponent({
      name: "MountedPage",
      setup() {
        usePageCreateAction({ label: "New client", onCreate: () => {} });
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
    expect(actionButtons(container)).toHaveLength(0);
  });

  it("is a silent no-op outside any action-bar provider", async () => {
    // MUT:no-provider-throws
    const view = defineComponent({
      name: "LoosePage",
      setup() {
        usePageCreateAction({ label: "New client", onCreate: () => {} });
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
