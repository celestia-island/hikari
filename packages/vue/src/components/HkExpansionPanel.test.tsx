import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";

import HExpansionPanel from "./HkExpansionPanel";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mountPanel(props: Record<string, unknown> = {}, slots: Record<string, () => unknown> = {}) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({
    render: () => h(HExpansionPanel, props, slots),
  });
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

function panelOf(container: HTMLElement): HTMLElement {
  const panel = container.querySelector<HTMLElement>(".hk-expansion-panel");
  expect(panel).toBeTruthy();
  return panel!;
}

function headerOf(panel: HTMLElement): HTMLElement {
  const header = panel.querySelector<HTMLElement>(".hk-expansion-panel-header");
  expect(header).toBeTruthy();
  return header!;
}

describe("HkExpansionPanel", () => {
  it("renders closed by default with aria-expanded=false and collapsed body", () => {
    const container = mountPanel({ title: "Electrical power" }, { default: () => h("p", "body") });
    const panel = panelOf(container);
    expect(panel.getAttribute("data-open")).toBeNull();
    expect(headerOf(panel).getAttribute("aria-expanded")).toBe("false");
    expect(panel.querySelector(".hk-expansion-panel-title")!.textContent).toBe("Electrical power");
    // The collapsed body stays in the DOM but carries the closed state
    // (CSS hides it; happy-dom does not cascade stylesheets).
    expect(panel.querySelector(".hk-expansion-panel-content")).toBeTruthy();
    expect(panel.textContent).toContain("body");
  });

  it("opens on header click, emits update:modelValue + toggle, and reflects aria-expanded", async () => {
    const onUpdate = vi.fn();
    const onToggle = vi.fn();
    const container = mountPanel(
      { title: "T", "onUpdate:modelValue": onUpdate, onToggle },
      { default: () => h("p", "body") },
    );
    const panel = panelOf(container);
    headerOf(panel).click();
    await nextTick();
    expect(panel.getAttribute("data-open")).not.toBeNull();
    expect(headerOf(panel).getAttribute("aria-expanded")).toBe("true");
    expect(onUpdate).toHaveBeenCalledWith(true);
    expect(onToggle).toHaveBeenCalledWith(true);
    headerOf(panel).click();
    await nextTick();
    expect(panel.getAttribute("data-open")).toBeNull();
    expect(onUpdate).toHaveBeenLastCalledWith(false);
  });

  it("respects a controlled modelValue", () => {
    const container = mountPanel({ title: "T", modelValue: true }, { default: () => h("p", "body") });
    expect(panelOf(container).getAttribute("data-open")).not.toBeNull();
  });

  it("starts open with defaultOpen in uncontrolled mode", () => {
    const container = mountPanel({ title: "T", defaultOpen: true }, { default: () => h("p", "x") });
    expect(panelOf(container).getAttribute("data-open")).not.toBeNull();
  });

  it("does not toggle when disabled", async () => {
    const onToggle = vi.fn();
    const container = mountPanel({ title: "T", disabled: true, onToggle }, { default: () => h("p", "x") });
    const panel = panelOf(container);
    expect(panel.getAttribute("data-disabled")).not.toBeNull();
    expect(headerOf(panel).getAttribute("aria-disabled")).toBe("true");
    headerOf(panel).click();
    await nextTick();
    expect(panel.getAttribute("data-open")).toBeNull();
    expect(onToggle).not.toHaveBeenCalled();
  });

  it("renders subtitle and action slot; action clicks do not toggle", async () => {
    const onToggle = vi.fn();
    const container = mountPanel(
      { title: "T", subtitle: "9 colors", onToggle },
      {
        default: () => h("p", "body"),
        action: () => h("button", { class: "act", onClick: () => {} }, "act"),
      },
    );
    const panel = panelOf(container);
    expect(panel.querySelector(".hk-expansion-panel-subtitle")!.textContent).toBe("9 colors");
    panel.querySelector<HTMLElement>(".act")!.click();
    await nextTick();
    expect(panel.getAttribute("data-open")).toBeNull();
    expect(onToggle).not.toHaveBeenCalled();
  });
});

describe("HkExpansionPanel body padding contract (2026-11-19, relocated 2026-11-21)", () => {
  // The BODY padding belongs to the panel (user direction 2026-11-19: a
  // flush expanded body read as a host bug, and hosts that hand-padded
  // doubled once the panel grew its own). The stylesheet contract keeps
  // the inset from being dropped again.
  //
  // 2026-11-21 (user report: a residual band below the collapsed DPI
  // card): the padding MOVED from the clipped grid item to an inner
  // wrapper. Vertical padding on the clipped item cannot collapse with
  // the 0fr track — the track goes to zero but the padding block
  // survives as a ~20px dead band under the header of every closed
  // panel. Both halves are pinned: the inset still exists (inner), and
  // the clip itself carries none.
  it("owns the body inset on the inner wrapper (header-aligned inline + bottom)", () => {
    const scss = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "HkExpansionPanel.scss"), "utf8");
    expect(scss).toMatch(
      /\.hk-expansion-panel-content-inner\s*{[^}]*padding:\s*var\(--space-8\)\s+var\(--space-12\)\s+var\(--space-12\)/,
    );
  });

  it("keeps the clipped grid item padding-free so a closed panel collapses to zero", () => {
    const scss = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "HkExpansionPanel.scss"), "utf8");
    // Anchor to the rule's OWN selector line: the sheet also carries
    // `details.hk-expansion-panel[open] .hk-expansion-panel-content {…}`
    // (the native-fold mirror rule), and an unanchored match grabbed that
    // descendant rule first — the padding-free pin then read the wrong
    // block (adv W297 S1-1).
    const content =
      scss.match(/^\.hk-expansion-panel-content\s*{([^}]*)}/m)?.[1] ?? "";
    // Strip comments first — the prose explains the rule and mentions the
    // word; only the declarations count.
    const declarations = content.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    expect(declarations).not.toMatch(/padding/);
    // The collapse machinery stays on the clip: the 0fr track + the
    // min-height/overflow pair are what make the closed body actually
    // disappear rather than shrink to its padding.
    expect(declarations).toContain("min-height: 0");
    expect(declarations).toContain("overflow: hidden");
  });

  it("renders the inner wrapper between the clip and the slot content", () => {
    const container = mountPanel({ title: "T" }, { default: () => h("p", "body") });
    const content = panelOf(container).querySelector<HTMLElement>(".hk-expansion-panel-content")!;
    expect(content).toBeTruthy();
    const inner = content.querySelector<HTMLElement>(":scope > .hk-expansion-panel-content-inner");
    expect(inner).toBeTruthy();
    expect(inner!.textContent).toBe("body");
  });
});
