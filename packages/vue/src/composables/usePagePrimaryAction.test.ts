// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4); human-directed.
import { createApp, defineComponent, h, nextTick, ref, type App, type VNode } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PageActionSlot, provideActionBar, useActionBar } from "./useActionBar";
import { usePageCreateAction } from "./usePageCreateAction";
import { usePagePrimaryAction } from "./usePagePrimaryAction";

/**
 * The PRIMARY-action contract of the page-chrome grammar
 * (`design/page-chrome.md`, the primary rule): a page whose main entry is
 * not a create — it connects, opens a session, runs something — registers
 * a SOLID, LABELLED button at the LEFT edge of the header's top-right
 * cluster, wearing the page's OWN glyph (the plus belongs to the create
 * rule). Geometry mirrors the create action: `HkButton` primary/sm on the
 * chrome ladder's rung, the label collapsing to the icon square below
 * 640px while the accessible name stays.
 *
 * Exercised through real mounts with a stand-in for the shell (repo
 * convention: raw createApp + container queries, no mock of the modules
 * under test).
 */

const mounts: Array<{ app: App; container: HTMLElement }> = [];

async function settle(): Promise<void> {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 20));
}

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

function labels(container: HTMLElement): Array<string | null> {
  return actionButtons(container).map((button) => button.getAttribute("aria-label"));
}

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

describe("usePagePrimaryAction", () => {
  it("is the LEFTMOST member of the cluster (Primary slot rank 0), whatever the call order", async () => {
    // The secondary-window opener registers FIRST and the primary SECOND.
    // What makes the mutation bite is the RANK: a primary pushed into a
    // custom slot becomes a custom, and customs stuff right of the window.
    // MUT:primary-in-custom-slot
    const view = defineComponent({
      name: "ConsolePage",
      setup() {
        useActionBar().setActions(
          () => [h("button", { "aria-label": "Deploy assistant" }, "wrench")],
          PageActionSlot.Window,
        );
        usePagePrimaryAction({ label: "Open node shell", icon: "SquareTerminal", onRun: () => {} });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(labels(container)).toEqual(["Open node shell", "Deploy assistant"]);
  });

  it("is a SOLID, labelled button with the page's OWN glyph — never the create plus", async () => {
    // The create rule's plus is the create affordance's shape; a primary
    // action names its own verb with its own glyph.
    // MUT:primary-ghost MUT:primary-glyph-forced-plus
    const view = defineComponent({
      name: "LabelledPage",
      setup() {
        usePagePrimaryAction({ label: "Open node shell", icon: "SquareTerminal", onRun: () => {} });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    const button = firstButton(container);
    expect(button.classList.contains("hk-btn")).toBe(true);
    expect(button.classList.contains("hk-btn-primary")).toBe(true);
    expect(button.classList.contains("hk-btn-sm")).toBe(true);
    expect(button.querySelector(".hk-btn-label")?.textContent).toBe("Open node shell");
    expect(button.getAttribute("aria-label")).toBe("Open node shell");
    const glyphBox = button.querySelector(".hk-btn-icon .hk-icon");
    expect(glyphBox?.classList.contains("hk-icon-16")).toBe(true);
    expect(glyphBox?.querySelector("svg")?.classList.contains("lucide-square-terminal")).toBe(true);
    expect(glyphBox?.querySelector("svg")?.classList.contains("lucide-plus")).toBe(false);
  });

  it("collapses the label below 640px and keeps the accessible name", async () => {
    // MUT:primary-collapse-dropped
    const view = defineComponent({
      name: "CollapsePage",
      setup() {
        usePagePrimaryAction({ label: "Open node shell", icon: "SquareTerminal", onRun: () => {} });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    const button = firstButton(container);
    expect(button.classList.contains("hk-btn-label-collapse-sm")).toBe(true);
    expect(button.getAttribute("aria-label")).toBe("Open node shell");
  });

  it("stands at the chrome ladder's rung height — 28 narrow, 32 wide", async () => {
    // MUT:primary-height-frozen-28
    const view = defineComponent({
      name: "LadderPage",
      setup() {
        usePagePrimaryAction({ label: "Connect", icon: "Plug", onRun: () => {} });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await setViewport(800);
    expect(firstButton(container).style.minHeight).toBe("28px");
    await setViewport(1280);
    expect(firstButton(container).style.minHeight).toBe("32px");
  });

  it("re-resolves FUNCTION label and glyph on every header render, under one registration", async () => {
    // A console whose method flips between the shell and the screen keeps
    // ONE registration; both the words and the glyph follow the method.
    // MUT:function-label-captured-once MUT:function-icon-captured-once
    const method = ref<"cli" | "desktop">("cli");
    const view = defineComponent({
      name: "DynamicConsolePage",
      setup() {
        usePagePrimaryAction({
          label: () => (method.value === "cli" ? "Open node shell" : "Watch node screen"),
          icon: () => (method.value === "cli" ? "SquareTerminal" : "Monitor"),
          onRun: () => {},
        });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(labels(container)).toEqual(["Open node shell"]);
    expect(firstButton(container).querySelector("svg")?.classList.contains("lucide-square-terminal")).toBe(true);
    method.value = "desktop";
    await settle();
    expect(labels(container)).toEqual(["Watch node screen"]);
    expect(firstButton(container).querySelector("svg")?.classList.contains("lucide-monitor")).toBe(true);
    expect(actionButtons(container)).toHaveLength(1);
  });

  it("runs the page's own action on click", async () => {
    // MUT:primary-click-dropped
    const onRun = vi.fn();
    const view = defineComponent({
      name: "ClickPage",
      setup() {
        usePagePrimaryAction({ label: "Open node shell", icon: "SquareTerminal", onRun });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    firstButton(container).click();
    await settle();
    expect(onRun).toHaveBeenCalledTimes(1);
  });

  it("carries the persistent reason as its tooltip while enabled, and the click still runs", async () => {
    // The primary rule's enabled-reason channel: the button stays ENABLED
    // with the verdict as its
    // tooltip (a natively disabled control swallows pointer events, so a
    // tooltip on it would never surface); the page's own handler toasts.
    // MUT:primary-title-dropped
    const onRun = vi.fn();
    const view = defineComponent({
      name: "ReasonPage",
      setup() {
        usePagePrimaryAction({
          label: "Open node shell",
          icon: "SquareTerminal",
          title: "Opening a session needs the global permission system.write",
          onRun,
        });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    const button = firstButton(container);
    expect(button.disabled).toBe(false);
    expect(button.getAttribute("title")).toBe("Opening a session needs the global permission system.write");
    button.click();
    await settle();
    expect(onRun).toHaveBeenCalledTimes(1);
  });

  it("refuses the click while disabled", async () => {
    // `disabled` is "nothing to do right now" (a live session): the
    // control is natively disabled and must not run the action.
    // MUT:primary-disabled-ignored
    const onRun = vi.fn();
    const view = defineComponent({
      name: "DeniedPage",
      setup() {
        usePagePrimaryAction({
          label: "Open node shell",
          icon: "SquareTerminal",
          title: "Opening a session needs the global permission system.write",
          disabled: () => true,
          onRun,
        });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    const button = firstButton(container);
    expect(button.getAttribute("title")).toBe("Opening a session needs the global permission system.write");
    expect(button.disabled).toBe(true);
    button.click();
    await settle();
    expect(onRun).not.toHaveBeenCalled();
  });

  it("shows the loading ring and stays disabled while the action is in flight", async () => {
    // MUT:primary-loading-ignored
    const inFlight = ref(false);
    const view = defineComponent({
      name: "BusyPage",
      setup() {
        usePagePrimaryAction({ label: "Connect", icon: "Plug", loading: inFlight, onRun: () => {} });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(firstButton(container).disabled).toBe(false);
    inFlight.value = true;
    await settle();
    const button = firstButton(container);
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.disabled).toBe(true);
    expect(button.querySelector(".hk-btn-icon")).toBeNull();
  });

  it("hides entirely while visible() answers false", async () => {
    // An unaddressable node (no node id) has no primary action to offer.
    // MUT:primary-visible-ignored
    const view = defineComponent({
      name: "HiddenPage",
      setup() {
        usePagePrimaryAction({
          label: "Open node shell",
          icon: "SquareTerminal",
          visible: () => false,
          onRun: () => {},
        });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(actionButtons(container)).toHaveLength(0);
  });

  it("ties with a create at the left edge by registration order (a page declares one or the other)", async () => {
    // Both seats share rank 0; the tie-break is the registration sequence,
    // pinned here so the "never both" rule has a visible consequence.
    // MUT:primary-tie-by-seq — breaking the tie on the slot string instead
    // of seq, or ranking primary to the right of create, flips this order.
    const view = defineComponent({
      name: "BothPage",
      setup() {
        usePagePrimaryAction({ label: "Connect", icon: "Plug", onRun: () => {} });
        usePageCreateAction({ label: "New target", onCreate: () => {} });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(labels(container)).toEqual(["Connect", "New target"]);
  });
});
