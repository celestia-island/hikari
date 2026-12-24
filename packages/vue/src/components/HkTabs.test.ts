import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, ref } from "vue";

import HkTabs, { _resetTabsWarnOnceForTests } from "./HkTabs";
import type { TabItem } from "./HkTabs";
import HkContextMenuProvider from "./HkContextMenuProvider";
import { CROSSFADE_WATCHDOG_MS } from "./HkCrossfade";
import { DEFAULT_ANIMATION_DURATION_MS } from "../composables/useAnimationLoop";

const here = dirname(fileURLToPath(import.meta.url));

const mounts: ReturnType<typeof createApp>[] = [];
const containers: HTMLElement[] = [];

interface TabsHarness {
  container: HTMLElement;
  setActive: (key: string) => void;
}

function mountTabs(props: Record<string, unknown> = {}, onAction?: (side: string) => void): TabsHarness {
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);

  const active = ref(props.modelValue as string ?? "a");
  const Wrapper = defineComponent({
    setup() {
      return () =>
        h(HkTabs, {
          ...props,
          modelValue: active.value,
          "onUpdate:modelValue": (v: string) => { active.value = v; },
          onAction: onAction,
          tabs: [
            { key: "a", label: "Alpha" },
            { key: "b", label: "Beta" },
            { key: "c", label: "Gamma" },
          ],
          renderPanels: false,
        });
    },
  });

  const app = createApp(Wrapper);
  mounts.push(app);
  app.mount(container);
  return { container, setActive: (key) => { active.value = key; } };
}

afterEach(() => {
  for (const app of mounts.splice(0)) app.unmount();
  for (const el of containers.splice(0)) el.remove();
});

describe("HkTabs scrollable", () => {
  it("wraps the list in a centered horizontal scroller by default", () => {
    const t = mountTabs();
    const tabs = t.container.querySelector<HTMLElement>(".hk-tabs[data-scrollable]");
    expect(tabs).not.toBeNull();
    const scroller = t.container.querySelector<HTMLElement>(".hk-tabs-scroller");
    expect(scroller).not.toBeNull();
    expect(scroller?.getAttribute("data-axis")).toBe("horizontal");
    expect(scroller?.getAttribute("data-align")).toBe("center");
    expect(scroller?.getAttribute("data-fade")).toBe("true");
    const aligner = scroller?.querySelector(".hk-scroll-container-aligner");
    expect(aligner).not.toBeNull();
    expect(aligner?.querySelector(".hk-tabs-list")).not.toBeNull();
  });

  it("renders a bare list with scrollable opted out", () => {
    const t = mountTabs({ scrollable: false });
    expect(t.container.querySelector(".hk-tabs[data-scrollable]")).toBeNull();
    expect(t.container.querySelector(".hk-tabs-scroller")).toBeNull();
    const list = t.container.querySelector(".hk-tabs-list");
    expect(list?.parentElement?.classList.contains("hk-scroll-container-viewport")).toBe(false);
  });

  it("keeps the pill indicator tracking the active tab inside the scroller", async () => {
    const t = mountTabs({ variant: "pill" });
    const indicator = () => t.container.querySelector<HTMLElement>(".hk-tabs-indicator");
    expect(indicator()).not.toBeNull();
    t.setActive("c");
    await nextTick();
    await nextTick();
    const activeBtn = t.container.querySelector<HTMLElement>('.hk-tabs-trigger[data-active]');
    expect(activeBtn?.textContent).toContain("Gamma");
    // offsetLeft/offsetWidth are 0 in happy-dom, so the indicator stays
    // at its last concrete values — the contract under test is that a
    // modelValue change does not break the indicator update pass.
    expect(indicator()).not.toBeNull();
  });

  it("only mounts the auto-hiding overlay scrollbar when opted in", async () => {
    const plain = mountTabs();
    await nextTick();
    expect(plain.container.querySelector(".hk-scrollbar-track[data-axis='horizontal']")).toBeNull();

    const tracked = mountTabs({ scrollbar: true });
    await nextTick();
    expect(tracked.container.querySelector(".hk-scrollbar-track[data-axis='horizontal']")).not.toBeNull();
  });

  it("drops safe centering for a block (row-filling) segmented strip", () => {
    const t = mountTabs({ variant: "segmented", block: true });
    const scroller = t.container.querySelector<HTMLElement>(".hk-tabs-scroller");
    expect(scroller).not.toBeNull();
    // align="start": no center aligner — the list stretches to the row.
    expect(scroller?.getAttribute("data-align")).toBeNull();
    expect(scroller?.querySelector(".hk-scroll-container-aligner")).toBeNull();
    const list = t.container.querySelector<HTMLElement>(".hk-tabs-list");
    expect(list?.getAttribute("data-block")).toBe("true");
  });
});

describe("HkTabs end actions", () => {
  it("renders the protruding end button with endAction and emits action('end')", async () => {
    const sides: string[] = [];
    const t = mountTabs({ endAction: { label: "Add view" } }, (side) => { sides.push(side); });

    // The strip is wrapped in the shared hover-reveal surface and the
    // button lives in its extension slot, outside the tab list.
    const wrap = t.container.querySelector<HTMLElement>(".hk-tabs-addwrap.hk-hover-reveal");
    expect(wrap).not.toBeNull();
    expect(wrap?.getAttribute("data-placement") ?? "right").toBe("right");
    expect(t.container.querySelector(".hk-tabs[data-actions='end']")).not.toBeNull();

    const addBtn = wrap!.querySelector<HTMLButtonElement>(".hk-hover-reveal-extension button");
    expect(addBtn).not.toBeNull();
    expect(addBtn!.getAttribute("aria-label")).toBe("Add view");
    expect(addBtn!.getAttribute("title")).toBe("Add view");
    // The button lives OUTSIDE the scroll viewport, so it never scrolls away.
    expect(addBtn!.closest(".hk-scroll-container")).toBeNull();
    expect(addBtn!.closest(".hk-tabs-addwrap")).not.toBeNull();

    addBtn!.click();
    await nextTick();
    expect(sides).toEqual(["end"]);
  });

  it("renders the protruding start button with startAction and emits action('start')", async () => {
    const sides: string[] = [];
    const t = mountTabs({ startAction: { label: "Collapse" } }, (side) => { sides.push(side); });

    const wrap = t.container.querySelector<HTMLElement>(".hk-tabs-addwrap.hk-hover-reveal");
    expect(wrap).not.toBeNull();
    expect(wrap?.getAttribute("data-placement")).toBe("left");
    expect(t.container.querySelector(".hk-tabs[data-actions='start']")).not.toBeNull();

    const btn = wrap!.querySelector<HTMLButtonElement>(".hk-hover-reveal-extension button");
    expect(btn).not.toBeNull();
    expect(btn!.getAttribute("aria-label")).toBe("Collapse");
    expect(btn!.closest(".hk-scroll-container")).toBeNull();

    btn!.click();
    await nextTick();
    expect(sides).toEqual(["start"]);
  });

  it("supports both ends at once with nested reveal hosts", async () => {
    const sides: string[] = [];
    const t = mountTabs(
      { startAction: { label: "Back" }, endAction: { label: "Add view" } },
      (side) => { sides.push(side); },
    );

    expect(t.container.querySelector(".hk-tabs[data-actions='both']")).not.toBeNull();
    const wraps = t.container.querySelectorAll<HTMLElement>(".hk-tabs-addwrap.hk-hover-reveal");
    expect(wraps.length).toBe(2);
    const placements = Array.from(wraps).map((w) => w.getAttribute("data-placement") ?? "right");
    expect(placements).toContain("left");
    expect(placements).toContain("right");

    const labels = Array.from(
      t.container.querySelectorAll<HTMLButtonElement>(".hk-hover-reveal-extension button"),
    ).map((b) => b.getAttribute("aria-label"));
    expect(labels).toContain("Back");
    expect(labels).toContain("Add view");
    // Both buttons live outside the scroll viewport.
    for (const b of t.container.querySelectorAll<HTMLButtonElement>(".hk-hover-reveal-extension button")) {
      expect(b.closest(".hk-scroll-container")).toBeNull();
    }

    const [first] = t.container.querySelectorAll<HTMLButtonElement>(".hk-hover-reveal-extension button");
    first!.click();
    await nextTick();
    expect(sides.length).toBe(1);
  });

  it("falls back to the shared label and stays absent without actions", async () => {
    const bare = mountTabs();
    expect(bare.container.querySelector(".hk-tabs-addwrap")).toBeNull();
    expect(bare.container.querySelector(".hk-tabs[data-actions]")).toBeNull();

    const t = mountTabs({ endAction: {} });
    const addBtn = t.container.querySelector<HTMLButtonElement>(".hk-hover-reveal-extension button");
    expect(addBtn).not.toBeNull();
    // Default i18n string (test env resolves the en locale).
    expect(addBtn!.getAttribute("aria-label")).toContain("Add");
  });
});

describe("HkTabs segmented variant", () => {
  async function settle(): Promise<void> {
    await nextTick();
    await new Promise((r) => setTimeout(r, 20));
    await nextTick();
  }

  function key(el: Element, k: string): void {
    el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
  }

  /** Mount with a live v-model and per-test tabs/slots. */
  function mountLive(
    extra: Record<string, unknown>,
    slots?: Record<string, (...args: never[]) => unknown>,
  ): { container: HTMLElement; active: ReturnType<typeof ref<string>> } {
    const active = ref("a");
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const Wrapper = defineComponent({
      setup() {
        return () =>
          h(HkTabs, {
            tabs: [
              { key: "a", label: "Alpha" },
              { key: "b", label: "Beta" },
              { key: "c", label: "Gamma", disabled: true },
            ],
            renderPanels: false,
            ...extra,
            modelValue: active.value,
            "onUpdate:modelValue": (v: string) => { active.value = v; },
          }, slots ?? {});
      },
    });
    const app = createApp(Wrapper);
    mounts.push(app);
    app.mount(container);
    return { container, active };
  }

  it("exposes radiogroup semantics and never renders panels", () => {
    const { container } = mountLive({ variant: "segmented" });
    const list = container.querySelector(".hk-tabs-list")!;
    expect(list.getAttribute("role")).toBe("radiogroup");
    expect(list.getAttribute("data-variant")).toBe("segmented");
    const trig = container.querySelectorAll(".hk-tabs-trigger");
    expect(trig[0].getAttribute("role")).toBe("radio");
    expect(trig[0].getAttribute("aria-checked")).toBe("true");
    expect(trig[0].getAttribute("tabindex")).toBeNull();
    expect(trig[1].getAttribute("tabindex")).toBe("-1");
    expect(container.querySelector(".hk-tabs-panel")).toBeNull();
  });

  it("names the track for assistive tech (ariaLabel rides the group)", () => {
    // The former HkSegmentedRadio carried its hosts' dimension names on
    // the radiogroup; the converged control must not lose that.
    const { container } = mountLive({ variant: "segmented", ariaLabel: "Node status" });
    const list = container.querySelector(".hk-tabs-list")!;
    expect(list.getAttribute("aria-label")).toBe("Node status");
    // Pill mode names its tablist the same way.
    const pill = mountLive({ ariaLabel: "Views" });
    expect(pill.container.querySelector(".hk-tabs-list")!.getAttribute("aria-label")).toBe("Views");
    // Negative pin: no ariaLabel → the attribute is absent everywhere; an
    // EMPTY string must not sneak in as a fake name either (R3 M4).
    const bare = mountLive({ variant: "segmented" });
    expect(bare.container.querySelector(".hk-tabs-list")!.getAttribute("aria-label")).toBeNull();
    expect(bare.container.querySelector("[aria-label]")).toBeNull();
    const empty = mountLive({ variant: "segmented", ariaLabel: "" });
    expect(empty.container.querySelector(".hk-tabs-list")!.getAttribute("aria-label")).toBeNull();
  });

  it("collapses duplicate tab keys to the first occurrence (one control per value)", () => {
    // Ported from the deleted HkSegmentedRadio's guard (R2 2026-10-28):
    // identical ORDERED keys never trip Vue's own duplicate-key warning,
    // so without the collapse a duplicated key renders two aria-checked
    // radios with roving tabindex broken — silently, even in DEV.
    const { container } = mountLive({
      variant: "segmented",
      tabs: [
        { key: "a", label: "Alpha" },
        { key: "a", label: "Alpha again (dup)" },
        { key: "b", label: "Beta" },
      ],
    });
    const triggers = [...container.querySelectorAll<HTMLButtonElement>(".hk-tabs-trigger")];
    expect(triggers.map((t) => t.textContent?.trim())).toEqual(["Alpha", "Beta"]);
    expect(container.querySelectorAll('[role="radio"][aria-checked="true"]')).toHaveLength(1);
    // Roving tabindex stays single.
    expect(triggers.filter((t) => t.getAttribute("tabindex") !== "-1")).toHaveLength(1);
  });

  it("keeps tab semantics for pill (the default)", () => {
    const { container } = mountLive({});
    const list = container.querySelector(".hk-tabs-list")!;
    expect(list.getAttribute("role")).toBe("tablist");
    expect(list.getAttribute("data-variant")).toBe("pill");
    const trig = container.querySelectorAll(".hk-tabs-trigger");
    expect(trig[0].getAttribute("role")).toBe("tab");
    expect(trig[0].getAttribute("aria-selected")).toBe("true");
    expect(trig[0].getAttribute("aria-checked")).toBeNull();
  });

  it("navigates with arrows and Home/End, skipping disabled tabs", async () => {
    const { container, active } = mountLive({ variant: "segmented" });
    const trig = container.querySelectorAll(".hk-tabs-trigger");
    key(trig[0], "ArrowRight");
    await settle();
    expect(active.value).toBe("b");
    // "c" disabled: wraps to "a".
    key(trig[1], "ArrowRight");
    await settle();
    expect(active.value).toBe("a");
    key(trig[0], "End");
    await settle();
    expect(active.value).toBe("b");
    // Keydowns always originate from a trigger in real browsers (the list
    // itself is not focusable) — Home from the focused trigger.
    key(trig[1], "Home");
    await settle();
    expect(active.value).toBe("a");
  });

  it("collapses mergeKeys into one merged cell with slot content", async () => {
    const { container } = mountLive(
      { variant: "segmented", mergeKeys: ["b", "c"] },
      { merged: ({ keys }: { keys: string[] }) => h("button", { type: "button", class: "strip" }, `merged:${keys.join("+")}`) },
    );
    await settle();
    const cell = container.querySelector<HTMLElement>(".hk-tabs-merged")!;
    expect(cell).not.toBeNull();
    expect(cell.getAttribute("data-keys")).toBe("b c");
    // A real flex child of the track — never an absolute cover layer.
    expect(cell.parentElement?.classList.contains("hk-tabs-list")).toBe(true);
    const strip = cell.querySelector<HTMLElement>(".strip");
    expect(strip?.textContent).toBe("merged:b+c");
    // The merged options' triggers are gone; only Alpha renders.
    const triggers = container.querySelectorAll(".hk-tabs-trigger");
    expect(triggers).toHaveLength(1);
    expect(triggers[0].textContent).toContain("Alpha");
    // The retired absolute overlay layer is gone for good.
    expect(container.querySelector(".hk-tabs-overlay")).toBeNull();
    // Clearing mergeKeys restores every trigger.
    const bare = mountLive({ variant: "segmented" },
      { merged: () => h("span", "x") });
    expect(bare.container.querySelector(".hk-tabs-merged")).toBeNull();
    expect(bare.container.querySelectorAll(".hk-tabs-trigger")).toHaveLength(3);
  });

  it("renders mergeKeys as ordinary triggers without the merged slot", () => {
    // Graceful degradation: keys listed but no slot → plain group.
    const { container } = mountLive({ variant: "segmented", mergeKeys: ["b", "c"] });
    expect(container.querySelector(".hk-tabs-merged")).toBeNull();
    const triggers = container.querySelectorAll(".hk-tabs-trigger");
    expect(triggers).toHaveLength(3);
  });

  it("degrades to plain triggers when mergeKeys are not contiguous", () => {
    // "a"+"c" skip over "b": a scattered selection would swallow the
    // middle option, so the group refuses to merge.
    const { container } = mountLive(
      { variant: "segmented", mergeKeys: ["a", "c"] },
      { merged: () => h("span", "m") },
    );
    expect(container.querySelector(".hk-tabs-merged")).toBeNull();
    expect(container.querySelectorAll(".hk-tabs-trigger")).toHaveLength(3);
  });

  it("skips merged options in keyboard navigation", async () => {
    const { container, active } = mountLive(
      {
        variant: "segmented",
        tabs: [
          { key: "a", label: "Alpha" },
          { key: "b", label: "Beta" },
          { key: "c", label: "Gamma" },
        ],
        mergeKeys: ["b"],
      },
      { merged: () => h("span", { class: "strip" }, "m") },
    );
    await settle();
    const trig = container.querySelectorAll<HTMLElement>(".hk-tabs-trigger");
    expect(trig).toHaveLength(2);
    // ArrowRight from Alpha skips the merged-away Beta and lands Gamma.
    key(trig[0], "ArrowRight");
    await settle();
    expect(active.value).toBe("c");
    key(trig[1], "ArrowRight");
    await settle();
    expect(active.value).toBe("a");
    // End/Home only consider rendered (navigable) options.
    key(trig[0], "End");
    await settle();
    expect(active.value).toBe("c");
    key(trig[1], "Home");
    await settle();
    expect(active.value).toBe("a");
    // Keydowns from merged-cell content never drive strip navigation.
    const stripEl = container.querySelector<HTMLElement>(".hk-tabs-merged .strip")!;
    key(stripEl, "ArrowRight");
    await settle();
    expect(active.value).toBe("a");
  });

  it("frames the merged cell with the indicator when the active key is merged", async () => {
    const { container, active } = mountLive(
      { variant: "segmented", mergeKeys: ["b", "c"] },
      { merged: () => h("span", { class: "strip" }, "m") },
    );
    await settle();
    const cell = container.querySelector<HTMLElement>(".hk-tabs-merged")!;
    // Stub layout: the merged cell sits at 96px, 84px wide.
    Object.defineProperty(cell, "offsetLeft", { value: 96, configurable: true });
    Object.defineProperty(cell, "offsetWidth", { value: 84, configurable: true });
    active.value = "b";
    await settle();
    const indicator = container.querySelector<HTMLElement>(".hk-tabs-indicator")!;
    // The sliding indicator measures the cell — the merged render fully
    // participates in the group's animation context.
    expect(indicator.style.left).toBe("96px");
    expect(indicator.style.width).toBe("84px");
    expect(indicator.hasAttribute("data-ready")).toBe(true);
    // With the active option merged away, the group stays keyboard
    // reachable: the first navigable trigger keeps the roving tabindex
    // slot (no tabindex attribute) and no trigger claims data-active.
    const alpha = container.querySelector<HTMLElement>(".hk-tabs-trigger")!;
    expect(alpha.hasAttribute("tabindex")).toBe(false);
    expect(container.querySelector(".hk-tabs-trigger[data-active]")).toBeNull();
  });

  it("renders a tab icon field before the label", () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const active = ref("a");
    const Icon = () => h("i", { class: "glyph" });
    const Wrapper = defineComponent({
      setup() {
        return () => h(HkTabs, {
          variant: "segmented",
          renderPanels: false,
          tabs: [{ key: "a", label: "Alpha", icon: h(Icon) }],
          modelValue: active.value,
        });
      },
    });
    const app = createApp(Wrapper);
    mounts.push(app);
    app.mount(container);
    expect(container.querySelector(".hk-tabs-trigger-icon .glyph")).not.toBeNull();
  });

  it("flags block strips with a merged run for slot-unit distribution", async () => {
    const { container } = mountLive(
      { variant: "segmented", block: true, mergeKeys: ["b", "c"] },
      { merged: () => h("span", { class: "strip" }, "m") },
    );
    await settle();
    const list = container.querySelector<HTMLElement>(".hk-tabs-list")!;
    expect(list.getAttribute("data-slots")).toBe("");
    // The strip announces its total unit count (three options, two of
    // which are replaced by the two-unit cell → still three units) and
    // the surviving trigger carries its unit weight; the merged cell
    // carries the run length — two one-unit slots become one two-unit
    // cell, so the row's division is identical before and after merging.
    expect(list.style.getPropertyValue("--hk-tabs-units")).toBe("3");
    const trig = list.querySelector<HTMLElement>(".hk-tabs-trigger")!;
    expect(trig.style.getPropertyValue("--hk-tabs-span")).toBe("1");
    const cell = list.querySelector<HTMLElement>(".hk-tabs-merged")!;
    expect(cell.style.getPropertyValue("--hk-tabs-span")).toBe("2");

    // Slot units are a block-strip layout extra: an inline strip with
    // the same merge stays content-sized and never gets the attribute.
    const inline = mountLive(
      { variant: "segmented", mergeKeys: ["b", "c"] },
      { merged: () => h("span", "m") },
    );
    const inlineList = inline.container.querySelector<HTMLElement>(".hk-tabs-list")!;
    expect(inlineList.hasAttribute("data-slots")).toBe(false);
    expect(inlineList.style.getPropertyValue("--hk-tabs-units")).toBe("");
  });

  it("keeps plain block strips off slot units", () => {
    // No merge, no spans → the content-sized block flex is untouched.
    const { container } = mountLive({ variant: "segmented", block: true });
    const list = container.querySelector<HTMLElement>(".hk-tabs-list")!;
    expect(list.hasAttribute("data-slots")).toBe(false);
    expect(list.style.getPropertyValue("--hk-tabs-units")).toBe("");
  });

  it("weights a TabItem span onto slot-unit distribution", () => {
    const { container } = mountLive({
      variant: "segmented",
      block: true,
      tabs: [
        { key: "a", label: "Alpha" },
        { key: "b", label: "Beta", span: 2 },
      ],
    });
    const list = container.querySelector<HTMLElement>(".hk-tabs-list")!;
    expect(list.getAttribute("data-slots")).toBe("");
    expect(list.style.getPropertyValue("--hk-tabs-units")).toBe("3");
    const trigs = list.querySelectorAll<HTMLElement>(".hk-tabs-trigger");
    expect(trigs[0].style.getPropertyValue("--hk-tabs-span")).toBe("1");
    expect(trigs[1].style.getPropertyValue("--hk-tabs-span")).toBe("2");
  });

  it("clamps bogus span values to sane slot units", () => {
    const { container } = mountLive({
      variant: "segmented",
      block: true,
      tabs: [
        { key: "a", label: "Alpha", span: 0 },
        { key: "b", label: "Beta", span: -3 },
        { key: "c", label: "Gamma", span: 1.9 },
      ],
    });
    const list = container.querySelector<HTMLElement>(".hk-tabs-list")!;
    // Zero/negative degrade to single slots; 1.9 rounds to 2 — the strip
    // stays a coherent slot grid (four units across three options).
    expect(list.getAttribute("data-slots")).toBe("");
    expect(list.style.getPropertyValue("--hk-tabs-units")).toBe("4");
    const spans = [...list.querySelectorAll<HTMLElement>(".hk-tabs-trigger")].map(
      (el) => el.style.getPropertyValue("--hk-tabs-span"),
    );
    expect(spans).toEqual(["1", "1", "2"]);
  });

  it("pins the slot-unit grid contract in the stylesheet source", () => {
    // happy-dom performs no layout, so the geometry itself can't be
    // asserted here; pin the declarations the layout depends on instead
    // — deleting or gutting the slot-unit rules must turn this red.
    const scss = readFileSync(join(here, "HkTabs.scss"), "utf-8");
    const listRule = scss.match(
      /\.hk-tabs-list\[data-variant="segmented"\]\[data-block="true"\]\[data-slots\]\s*\{([^}]*)\}/,
    );
    expect(listRule).toBeTruthy();
    expect(listRule![1]).toContain("display: grid");
    expect(listRule![1]).toContain(
      "repeat(var(--hk-tabs-units, 1), minmax(min-content, 1fr))",
    );
    // The item rule must place items by span and must NOT reintroduce a
    // flex distribution — flex-basis math skews the units by item padding.
    const itemRule = scss.match(
      /\[data-slots\] > \.hk-tabs-trigger[\s\S]*?\{([^}]*)\}/,
    );
    expect(itemRule).toBeTruthy();
    expect(itemRule![1]).toContain(
      "grid-column: span var(--hk-tabs-span, 1)",
    );
    expect(itemRule![1]).not.toMatch(/\bflex:/);
  });
});

describe("HkTabs panel morph (HkTransitionContainer consumption)", () => {
  /** Pill mode with panels ON (renderPanels defaults true) and a slot
   *  per tab — the surface the morph container plugs into. */
  function mountWithPanels(
    extra: Record<string, unknown> = {},
    slots?: Record<string, () => unknown>,
  ): { container: HTMLElement; active: { value: string } } {
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const active = ref("a");
    const panelSlots = slots ?? {
      a: () => h("p", { class: "body" }, "panel-alpha"),
      b: () => h("p", { class: "body" }, "panel-beta"),
      c: () => h("p", { class: "body" }, "panel-gamma"),
    };
    const Wrapper = defineComponent({
      setup() {
        return () =>
          h(HkTabs, {
            tabs: [
              { key: "a", label: "Alpha" },
              { key: "b", label: "Beta" },
              { key: "c", label: "Gamma" },
            ],
            ...extra,
            modelValue: active.value,
            "onUpdate:modelValue": (v: string) => { active.value = v; },
          }, panelSlots);
      },
    });
    const app = createApp(Wrapper);
    mounts.push(app);
    app.mount(container);
    return { container, active };
  }

  function freezeRaf(): void {
    vi.stubGlobal("requestAnimationFrame", (_cb: FrameRequestCallback) => 0);
    vi.stubGlobal("cancelAnimationFrame", () => {});
  }

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("renders the active panel inside the height-morph container and swaps it on tab change", async () => {
    vi.useFakeTimers();
    const { container, active } = mountWithPanels();
    // ONE morph host (`.hk-tabs-panels` aliasing `.hk-tc`) below the
    // strip, carrying the family height-morph transition contract.
    const host = container.querySelector<HTMLElement>(".hk-tabs-panels.hk-tc");
    expect(host).not.toBeNull();
    expect(host?.style.transitionProperty).toBe("height");
    expect(host?.style.transitionDuration).toBe(`${DEFAULT_ANIMATION_DURATION_MS}ms`);
    // It owns exactly ONE panel — the active tab's.
    const panels = container.querySelectorAll<HTMLElement>(".hk-tabs-panel");
    expect(panels).toHaveLength(1);
    expect(panels[0].hasAttribute("data-active")).toBe(true);
    expect(panels[0].getAttribute("role")).toBe("tabpanel");
    expect(container.textContent).toContain("panel-alpha");

    active.value = "b";
    await nextTick();
    // Past the watchdog budget: the dissolve settled on Beta's panel —
    // content, crossfade key and single item all moved with the tab.
    await vi.advanceTimersByTimeAsync(CROSSFADE_WATCHDOG_MS + 100);
    const settled = container.querySelectorAll<HTMLElement>(".hk-tabs-panel");
    expect(settled).toHaveLength(1);
    expect(settled[0].textContent).toContain("panel-beta");
    const item = container.querySelector<HTMLElement>(".hk-crossfade-item");
    expect(item?.dataset.crossfadeKey).toBe("b");
  });

  it("keeps both panel generations data-active mid-dissolve (no display:none pop)", async () => {
    vi.useFakeTimers();
    freezeRaf();
    const { container, active } = mountWithPanels();
    active.value = "b";
    await nextTick();
    await vi.advanceTimersByTimeAsync(100); // inside the dissolve window
    // Both generations on stage and BOTH marked active: the leaving
    // panel keeps its last-rendered data-active, so the stylesheet's
    // `:not([data-active])` hide never fires mid-dissolve — the swap
    // is HkCrossfade's stacked-grid dissolve, not an instant toggle.
    const mid = container.querySelectorAll<HTMLElement>(".hk-tabs-panel");
    expect(mid).toHaveLength(2);
    expect(mid[0].hasAttribute("data-active")).toBe(true);
    expect(mid[1].hasAttribute("data-active")).toBe(true);
    expect(mid[0].textContent).toContain("panel-alpha");
    expect(mid[1].textContent).toContain("panel-beta");
  });

  it("drops the panel area entirely while the active option is merged away", () => {
    const { container } = mountWithPanels(
      { mergeKeys: ["a"] },
      { a: () => h("p", "panel-alpha"), merged: () => h("span", "m") },
    );
    // Pill-mode merged contract: merged options' panels are not
    // rendered while merged — no host, no panel.
    expect(container.querySelector(".hk-tabs-panels")).toBeNull();
    expect(container.querySelector(".hk-tabs-panel")).toBeNull();
  });
});

describe("HkTabs trigger corner badge", () => {
  /** Mount a two-tab strip with an optional badge on the first option. */
  function mountBadge(badge: TabItem["badge"]): { container: HTMLElement } {
    const active = ref("a");
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const Wrapper = defineComponent({
      setup() {
        return () =>
          h(HkTabs, {
            variant: "segmented",
            tabs: [
              { key: "a", label: "Alpha", badge },
              { key: "b", label: "Beta" },
            ],
            renderPanels: false,
            modelValue: active.value,
            "onUpdate:modelValue": (v: string) => { active.value = v; },
          });
      },
    });
    const app = createApp(Wrapper);
    mounts.push(app);
    app.mount(container);
    return { container };
  }

  it("renders the count through HkCornerBadge BESIDE the label (side default, no hand-rolled suffix)", () => {
    const { container } = mountBadge({ count: 3, label: "3 items" });
    const trig = container.querySelectorAll<HTMLElement>(".hk-tabs-trigger")[0]!;
    // The mark is the family's pill, placed on the BUTTON-GROUP default:
    // `right` — beside the label, vertically centered, never covering
    // it (user direction 2026-11-05: the corner overlay read as "歪了/
    // 盖住了" on a tab trigger). Not a "(3)" text suffix either.
    const mark = trig.querySelector<HTMLElement>(".hk-corner-badge--pill")!;
    expect(mark).not.toBeNull();
    expect(mark.textContent).toBe("3");
    expect(mark.dataset.placement).toBe("right");
    expect(trig.querySelector(".hk-corner-badge-anchor")!.getAttribute("data-placement")).toBe("right");
    expect(trig.textContent).not.toContain("(3)");
    // Side placement needs no corner clearance: the wrapper gap is the
    // spacing, so the tab default writes no offset var.
    expect(mark.style.getPropertyValue("--hk-corner-badge-offset")).toBe("");
    // Side flow order: the label comes first, the mark after it.
    const anchor = trig.querySelector(".hk-corner-badge-anchor")!;
    expect(anchor.firstElementChild!.textContent).toBe("Alpha");
    expect(anchor.lastElementChild).toBe(mark);
    // The sibling trigger stays badge-free.
    expect(container.querySelectorAll<HTMLElement>(".hk-tabs-trigger")[1]!.querySelector(".hk-corner-badge")).toBeNull();
  });

  it("keeps the explicit corner override, with the corner clearance default", () => {
    // A host that opts back into the overlay must still get the 4px
    // clearance the scroller viewport needs (the placement-aware default),
    // without restating it.
    const { container } = mountBadge({ count: 3, label: "3 items", placement: "bottom-right" });
    const mark = container.querySelector<HTMLElement>(".hk-corner-badge--pill")!;
    expect(mark.dataset.placement).toBe("bottom-right");
    expect(mark.style.getPropertyValue("--hk-corner-badge-offset")).toBe("4px");
  });

  it("honours an explicit offset in either placement family", () => {
    const side = mountBadge({ count: 3, label: "3 items", offset: 2 });
    const mark = side.container.querySelector<HTMLElement>(".hk-corner-badge--pill")!;
    expect(mark.dataset.placement).toBe("right");
    expect(mark.style.getPropertyValue("--hk-corner-badge-offset")).toBe("2px");
  });

  it("keeps zero visible (presence count, not notification noise)", () => {
    const { container } = mountBadge({ count: 0, label: "0 items" });
    const mark = container.querySelector<HTMLElement>(".hk-corner-badge--pill")!;
    expect(mark.textContent).toBe("0");
  });

  it("collapses past max to the N+ form and names the mark for assistive tech", () => {
    const { container } = mountBadge({ count: 120, max: 99, label: "120 pending" });
    const mark = container.querySelector<HTMLElement>(".hk-corner-badge--pill")!;
    expect(mark.textContent).toBe("99+");
    expect(mark.getAttribute("role")).toBe("img");
    expect(mark.getAttribute("aria-label")).toBe("120 pending");
  });

  it("follows a live count change without a remount (presence stays current)", async () => {
    const active = ref("a");
    const tabs = ref<TabItem[]>([{ key: "a", label: "Alpha", badge: { count: 1, label: "1 item" } }]);
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const Wrapper = defineComponent({
      setup() {
        return () =>
          h(HkTabs, {
            variant: "segmented",
            tabs: tabs.value,
            renderPanels: false,
            modelValue: active.value,
            "onUpdate:modelValue": (v: string) => { active.value = v; },
          });
      },
    });
    const app = createApp(Wrapper);
    mounts.push(app);
    app.mount(container);
    const mark = () => container.querySelector<HTMLElement>(".hk-corner-badge--pill")!;
    expect(mark().textContent).toBe("1");
    tabs.value = [{ key: "a", label: "Alpha", badge: { count: 12, label: "12 items" } }];
    await nextTick();
    expect(mark().textContent).toBe("12");
  });

  it("warns in DEV when a badge lacks an accessible label", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      mountBadge({ count: 3 });
      const alarms = warn.mock.calls.filter((c) => String(c[0]).includes("badge without a label"));
      expect(alarms.length, "the a11y drift alarm must fire").toBeGreaterThan(0);
      expect(alarms[0]![1]).toBe("a");
    } finally {
      warn.mockRestore();
    }
  });

  it("leaves badgeless triggers free of the badge anchor (plain label span render)", () => {
    const { container } = mountBadge(undefined);
    expect(container.querySelector(".hk-corner-badge-anchor")).toBeNull();
    const label = container.querySelectorAll<HTMLElement>(".hk-tabs-trigger")[0]!.querySelector("span")!;
    expect(label.textContent).toBe("Alpha");
  });
});

describe("HkTabs per-option context menu", () => {
  it("opens the bound menu on right-click through the app-wide provider", async () => {
    const onPick = vi.fn();
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const Wrapper = defineComponent({
      setup() {
        return () =>
          h(HkContextMenuProvider, null, {
            default: () =>
              h(HkTabs, {
                modelValue: "a",
                renderPanels: false,
                tabs: [
                  {
                    key: "a",
                    label: "Alpha",
                    contextMenu: (point: { x: number; y: number }) => ({
                      x: point.x,
                      y: point.y,
                      title: "Alpha menu",
                      items: [{ key: "cfg", label: "Configure alpha" }],
                      onSelect: onPick,
                    }),
                  },
                  { key: "b", label: "Beta" },
                ] as TabItem[],
              }),
          });
      },
    });
    const app = createApp(Wrapper);
    mounts.push(app);
    app.mount(container);
    await nextTick();
    const trigger = container.querySelectorAll<HTMLElement>(".hk-tabs-trigger")[0]!;
    trigger.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 12, clientY: 12 }));
    await nextTick();
    expect(document.querySelector(".hk-select-popout")).toBeTruthy();
    const row = Array.from(document.querySelectorAll<HTMLButtonElement>(".hk-menu-row"))
      .find((r) => r.textContent?.includes("Configure alpha"));
    expect(row).toBeTruthy();
    row!.click();
    await nextTick();
    expect(onPick).toHaveBeenCalledTimes(1);
    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 12, clientY: 12 });
    trigger.dispatchEvent(event);
    await nextTick();
    expect(event.defaultPrevented).toBe(true);
  });

  it("defers outward when the option carries no contextMenu (event untouched)", async () => {
    const { container } = mountTabs({ variant: "segmented" });
    const trigger = container.querySelectorAll<HTMLElement>(".hk-tabs-trigger")[0]!;
    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 4, clientY: 4 });
    trigger.dispatchEvent(event);
    await nextTick();
    expect(event.defaultPrevented).toBe(false);
    expect(document.querySelector(".hk-select-popout")).toBeNull();
  });
});

describe("HkTabs caption-band drag opt-out (2026-11-12)", () => {
  // A caption-band ancestor may be a DEEP Tauri drag region, and the scroller
  // pans overflowing strips with its own pointer sweep — the two gestures
  // would fight (the window moves while the strip pans). A tab strip is
  // interactive content, never a window-drag surface: the root carries the
  // explicit "false", which blocks the ancestor walk (drag.js :62).
  it("explicitly opts the root out of any ancestor caption-band drag region", () => {
    const { container } = mountTabs();
    const root = container.querySelector<HTMLElement>(".hk-tabs")!;
    expect(root.getAttribute("data-tauri-drag-region")).toBe("false");
  });
});

describe("HkTabs attached trigger actions (2026-11-19)", () => {
  /** Mount an explicit tab list (the shared harness hardcodes its own). */
  function mountWithOptions(tabs: TabItem[], props: Record<string, unknown> = {}) {
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const active = ref((props.modelValue as string) ?? "a");
    const Wrapper = defineComponent({
      setup() {
        return () =>
          h(HkTabs, {
            ...props,
            modelValue: active.value,
            "onUpdate:modelValue": (v: string) => { active.value = v; },
            tabs,
            renderPanels: false,
          });
      },
    });
    const app = createApp(Wrapper);
    mounts.push(app);
    app.mount(container);
    return { container, setActive: (key: string) => { active.value = key; } };
  }

  it("wraps an action-carrying option in a cell whose action button is the trigger's SIBLING", () => {
    const onSelect = vi.fn();
    const { container } = mountWithOptions([
      { key: "a", label: "Alpha", actions: [{ key: "dot", label: "Configure alpha", onSelect }] },
      { key: "b", label: "Beta" },
      { key: "c", label: "Gamma" },
    ]);
    const cell = container.querySelector<HTMLElement>(".hk-tabs-cell");
    expect(cell).toBeTruthy();
    // The trigger lives INSIDE the cell (valid HTML: no button in a button).
    const trigger = cell!.querySelector<HTMLElement>(".hk-tabs-trigger")!;
    expect(trigger).toBeTruthy();
    expect(trigger.textContent).toContain("Alpha");
    // The action is a sibling of the trigger, never its child.
    const action = cell!.querySelector<HTMLElement>(".hk-tabs-trigger-action")!;
    expect(action).toBeTruthy();
    expect(trigger.contains(action)).toBe(false);
    expect(action.getAttribute("aria-label")).toBe("Configure alpha");
    expect(action.getAttribute("data-test")).toBe("hk-tabs-action-a-dot");
  });

  it("reveals the supplement on a press of the ALREADY-ACTIVE option (touch path)", async () => {
    // Pressing the active option is a no-op selection-wise; with actions
    // attached that press toggles the supplement instead — the click/tap
    // reveal path (hover is the pointer path).
    const onSelect = vi.fn();
    const { container, setActive } = mountWithOptions(
      [{ key: "a", label: "Alpha", actions: [{ key: "dot", label: "Configure alpha", onSelect }] }],
      { modelValue: "a", variant: "segmented" },
    );
    void setActive;
    await nextTick();
    const inset = container.querySelector<HTMLElement>(".hk-supplement-inset")!;
    expect(inset).toBeTruthy();
    expect(inset.hasAttribute("data-revealed")).toBe(false);
    // The option's lane is RESERVED (2026-12-24 ruling): the strip's
    // width is identical before and after the reveal, so a row of
    // hover-action options never reflows when the pointer arrives.
    // The press cycle is the reach path for `closed` on a RESERVED lane:
    // with actionLane="reserve" the lane is kept open at rest…
    expect(inset.hasAttribute("data-reserve"), "default strip collapses: no reserved lane").toBe(false);
    const trigger = container.querySelector<HTMLElement>(".hk-tabs-trigger")!;
    trigger.click();
    await nextTick();
    expect(inset.hasAttribute("data-revealed"), "the press reveals the supplement").toBe(true);
    // Press again: toggles to the CLOSED state — the attribute wiring is
    // data-closed (which the CSS lets beat hover; a mere data-revealed
    // removal would be masked by sticky hover). A revert to the old
    // set-toggle (no closed state) fails this.
    trigger.click();
    await nextTick();
    expect(inset.hasAttribute("data-revealed")).toBe(false);
    expect(inset.hasAttribute("data-closed"), "the press-off state is explicit").toBe(true);
    // Third press: re-opens.
    trigger.click();
    await nextTick();
    expect(inset.hasAttribute("data-revealed")).toBe(true);
    expect(inset.hasAttribute("data-closed")).toBe(false);
    // And the selection never moved (the active option re-selected nothing).
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("an actionLane=reserve strip keeps every action option's lane open at rest", async () => {
    // MUT:reserve-lane-dropped — removing `reserve={props.actionLane === "reserve"}`
    // reddens this; the reserved lane means the strip's width is identical
    // before and after a hover reveal (user ruling 2026-12-24).
    const { container } = mountWithOptions(
      [{ key: "list", label: "List" }, { key: "grid", label: "Grid", actions: [{ key: "more", label: "More", onSelect: vi.fn() }] }],
      { modelValue: "grid", variant: "segmented", actionLane: "reserve" },
    );
    const insets = container.querySelectorAll<HTMLElement>(".hk-supplement-inset");
    expect(insets).toHaveLength(1);
    expect(insets[0].hasAttribute("data-reserve")).toBe(true);
  });

  it("closes a click-revealed supplement when the selection moves", async () => {
    const onSelect = vi.fn();
    const { container, setActive } = mountWithOptions(
      [
        { key: "a", label: "Alpha", actions: [{ key: "dot", label: "Configure alpha", onSelect }] },
        { key: "b", label: "Beta" },
      ],
      { modelValue: "a", variant: "segmented" },
    );
    const inset = container.querySelector<HTMLElement>(".hk-supplement-inset")!;
    const trigger = container.querySelector<HTMLElement>(".hk-tabs-trigger")!;
    trigger.click();
    await nextTick();
    expect(inset.hasAttribute("data-revealed")).toBe(true);
    setActive("b");
    await nextTick();
    await nextTick();
    expect(
      container.querySelector(".hk-supplement-inset")!.hasAttribute("data-revealed"),
      "moving the selection closes the reveal",
    ).toBe(false);
  });

  it("renders plain options without a cell (no anatomy change)", () => {
    const onSelect = vi.fn();
    const { container } = mountWithOptions([
      { key: "a", label: "Alpha", actions: [{ key: "dot", label: "Configure alpha", onSelect }] },
      { key: "b", label: "Beta" },
      { key: "c", label: "Gamma" },
    ]);
    // Only option `a` carries actions — b and c render bare triggers.
    const cells = container.querySelectorAll(".hk-tabs-cell");
    expect(cells.length).toBe(1);
    const triggers = container.querySelectorAll<HTMLElement>(".hk-tabs-list > .hk-tabs-trigger");
    expect(triggers.length).toBe(2);
    expect(triggers[0]!.textContent).toContain("Beta");
  });

  it("pressing the action fires onSelect and never selects the option", () => {
    const onSelect = vi.fn();
    const { container, setActive } = mountWithOptions(
      [
        { key: "a", label: "Alpha", actions: [{ key: "dot", label: "Configure alpha", onSelect }] },
        { key: "b", label: "Beta" },
      ],
      { modelValue: "b" },
    );
    void setActive;
    const before = container.querySelector<HTMLElement>(".hk-tabs-trigger[data-active]")!.textContent;
    container.querySelector<HTMLElement>('[data-test="hk-tabs-action-a-dot"]')!.click();
    expect(onSelect).toHaveBeenCalledTimes(1);
    // The active option is unchanged (the action is not a selection).
    const after = container.querySelector<HTMLElement>(".hk-tabs-trigger[data-active]")!.textContent;
    expect(after).toBe(before);
    expect(after).not.toContain("Alpha");
  });

  it("carries the slot-unit weight on the cell (grid contract unchanged)", () => {
    const onSelect = vi.fn();
    const { container } = mountWithOptions(
      [{ key: "a", label: "Alpha", actions: [{ key: "dot", label: "Configure", onSelect }] }],
      { variant: "segmented", block: true },
    );
    const cell = container.querySelector<HTMLElement>(".hk-tabs-cell");
    expect(cell?.style.getPropertyValue("--hk-tabs-span")).toBe("1");
  });

  it("ignores actions on merged-away options (DEV alarm fires once)", () => {
    // The alarm is once-per-key module state — start from a clean slate.
    _resetTabsWarnOnceForTests();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const container = document.createElement("div");
      document.body.appendChild(container);
      containers.push(container);
      // WITH the #merged slot the run collapses for real (without it the
      // documented degradation renders plain triggers, cells included).
      const Wrapper = defineComponent({
        setup() {
          return () => h(
            HkTabs,
            {
              variant: "segmented",
              block: true,
              modelValue: "a",
              mergeKeys: ["a", "b"],
              renderPanels: false,
              tabs: [
                {
                  key: "a",
                  label: "Auto",
                  actions: [{ key: "dot", label: "Configure", onSelect: () => {} }],
                },
                { key: "b", label: "Light" },
                { key: "c", label: "Dark" },
              ] as TabItem[],
            },
            { merged: () => h("span", { class: "alt-cell" }, "altitude") },
          );
        },
      });
      const app = createApp(Wrapper);
      mounts.push(app);
      app.mount(container);
      const cells = container.querySelectorAll(".hk-tabs-cell");
      expect(cells.length).toBe(0);
      expect(container.querySelector(".alt-cell")).toBeTruthy();
      expect(warn.mock.calls.some((args) => String(args[0]).includes("merged"))).toBe(true);
    } finally {
      warn.mockRestore();
    }
  });

  it("keeps the survivor's geometry record when the option list shrinks", async () => {
    // The removed option's null ref fires with its ORIGINAL index; an
    // unconditional delete-by-index evicts the survivor's record and the
    // sliding indicator freezes at the PRE-removal geometry. happy-dom CAN
    // see this: stub the survivor's offsets, measure (indicator = first
    // stub), re-stub, then shrink — a pristine map re-measures to the new
    // stub; an evicted record keeps the first stub frozen.
    const host = document.createElement("div");
    document.body.appendChild(host);
    containers.push(host);
    const short = ref(false);
    const active = ref("a");
    const Wrapper = defineComponent({
      setup() {
        return () => h(
          HkTabs,
          {
            modelValue: active.value,
            "onUpdate:modelValue": (v: string) => { active.value = v; },
            renderPanels: false,
            tabs: (short.value
              ? [{ key: "b", label: "Beta", actions: [{ key: "dot", label: "Configure", onSelect: () => {} }] }]
              : [{ key: "a", label: "Alpha" }, { key: "b", label: "Beta", actions: [{ key: "dot", label: "Configure", onSelect: () => {} }] }]) as TabItem[],
          },
        );
      },
    });
    const app = createApp(Wrapper);
    mounts.push(app);
    app.mount(host);
    await nextTick();
    await nextTick();

    const stubTrigger = (left: number, width: number) => {
      // The survivor carries an action, so the indicator frames its CELL —
      // stub both layers (the button keeps working for action-less
      // fixtures).
      const btn = [...host.querySelectorAll<HTMLElement>(".hk-tabs-trigger")]
        .find((candidate) => candidate.textContent?.trim() === "Beta")!;
      Object.defineProperty(btn, "offsetLeft", { value: left, configurable: true });
      Object.defineProperty(btn, "offsetWidth", { value: width, configurable: true });
      const cell = btn.closest<HTMLElement>(".hk-tabs-cell");
      if (cell) {
        Object.defineProperty(cell, "offsetLeft", { value: left, configurable: true });
        Object.defineProperty(cell, "offsetWidth", { value: width, configurable: true });
      }
      return btn;
    };

    // Measure #1 with the first stub. The measure runs on a post-render
    // tick and the resulting style patch lands one tick after THAT, so the
    // assertion polls.
    stubTrigger(111, 222);
    active.value = "b";
    const indicator = host.querySelector<HTMLElement>(".hk-tabs-indicator")!;
    await vi.waitFor(() => expect(indicator.style.left).toBe("111px"));

    // Re-stub, then shrink. The survivor element is REUSED by the patch
    // (b lands on index 0), the removed option's null ref fires with its
    // original index — exactly the eviction window.
    stubTrigger(333, 444);
    short.value = true;
    await vi.waitFor(() => {
      expect(indicator.style.left, "the indicator followed the survivor").toBe("333px");
      expect(indicator.style.width).toBe("444px");
    });
  });

  it("does not alarm for merged options that carry no actions", () => {
    // The theme panel's DEFAULT auto mode merges light/dark with no
    // actions attached — that must stay silent (it alarmed once per option
    // before the guard).
    _resetTabsWarnOnceForTests();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const container = document.createElement("div");
      document.body.appendChild(container);
      containers.push(container);
      const Wrapper = defineComponent({
        setup() {
          return () => h(
            HkTabs,
            {
              variant: "segmented",
              block: true,
              modelValue: "a",
              mergeKeys: ["b", "c"],
              renderPanels: false,
              tabs: [
                { key: "a", label: "Auto" },
                { key: "b", label: "Light" },
                { key: "c", label: "Dark" },
              ] as TabItem[],
            },
            { merged: () => h("span", "altitude") },
          );
        },
      });
      const app = createApp(Wrapper);
      mounts.push(app);
      app.mount(container);
      expect(warn.mock.calls.some((args) => String(args[0]).includes("merged"))).toBe(false);
    } finally {
      warn.mockRestore();
    }
  });

  it("marks the cell as presentation (a layout wrapper around real controls)", () => {
    const onSelect = vi.fn();
    const { container } = mountWithOptions([
      { key: "a", label: "Alpha", actions: [{ key: "dot", label: "Configure", onSelect }] },
      { key: "b", label: "Beta" },
    ]);
    const cell = container.querySelector<HTMLElement>(".hk-tabs-cell")!;
    expect(cell.getAttribute("role")).toBe("presentation");
  });

  it("alarms in DEV when a trigger slot swallows the icon or badge", () => {
    _resetTabsWarnOnceForTests();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const container = document.createElement("div");
      document.body.appendChild(container);
      containers.push(container);
      const Wrapper = defineComponent({
        setup() {
          return () => h(
            HkTabs,
            {
              modelValue: "a",
              renderPanels: false,
              tabs: [{ key: "a", label: "Alpha", badge: { count: 3 } }] as TabItem[],
            },
            { "trigger-a": () => h("em", "custom") },
          );
        },
      });
      const app = createApp(Wrapper);
      mounts.push(app);
      app.mount(container);
      expect(
        warn.mock.calls.some((args) => String(args[0]).includes("replaces the icon and badge")),
      ).toBe(true);
    } finally {
      warn.mockRestore();
    }
  });

  it("exposes a per-option content slot that replaces the icon+label render", () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const Wrapper = defineComponent({
      setup() {
        return () => h(
          HkTabs,
          {
            modelValue: "a",
            renderPanels: false,
            tabs: [{ key: "a", label: "Alpha" }, { key: "b", label: "Beta" }] as TabItem[],
          },
          { "trigger-a": () => h("em", { class: "custom-cell" }, "custom content") },
        );
      },
    });
    const app = createApp(Wrapper);
    mounts.push(app);
    app.mount(container);
    const trigger = container.querySelector<HTMLElement>(".hk-tabs-trigger")!;
    expect(trigger.querySelector(".custom-cell")).toBeTruthy();
    expect(trigger.textContent).toBe("custom content");
    // The sibling option keeps the default render.
    const second = container.querySelectorAll<HTMLElement>(".hk-tabs-trigger")[1]!;
    expect(second.textContent).toContain("Beta");
  });

  it("keeps the survivor's context-menu binding when the option list shrinks", async () => {
    // Regression (S1): Vue patches the survivor into index 0 FIRST and
    // only then unmounts the removed option, whose function-ref fires
    // `null` with its ORIGINAL index. An index-keyed cleanup therefore
    // unbinds the survivor's freshly installed binding.
    const picks: string[] = [];
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const shrink = ref(false);
    const option = (key: string) => ({
      key,
      label: key.toUpperCase(),
      contextMenu: (point: { x: number; y: number }) => ({
        x: point.x,
        y: point.y,
        items: [{ key: "cfg", label: `Configure ${key}` }],
        onSelect: () => picks.push(key),
      }),
    });
    const Wrapper = defineComponent({
      setup() {
        return () =>
          h(HkContextMenuProvider, null, {
            default: () =>
              h(HkTabs, {
                modelValue: "b",
                renderPanels: false,
                tabs: (shrink.value ? [option("b")] : [option("a"), option("b")]) as TabItem[],
              }),
          });
      },
    });
    const app = createApp(Wrapper);
    mounts.push(app);
    app.mount(container);
    await nextTick();

    // Shrink: `a` unmounts, `b` is patched into index 0. The swap
    // transition's leave ghost needs a macrotask window to clear.
    shrink.value = true;
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 60));
    await nextTick();

    // The leave ghost may still be dissolving (the ref callbacks already
    // ran, which is what this test is about) — target the survivor by
    // its label rather than by position.
    const trigger = [...container.querySelectorAll<HTMLElement>(".hk-tabs-trigger")]
      .find((el) => el.textContent?.trim() === "B")!;
    expect(trigger, "the survivor is still rendered").toBeTruthy();
    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 3, clientY: 3 });
    trigger.dispatchEvent(event);
    await nextTick();
    expect(event.defaultPrevented, "the survivor still claims its right-click").toBe(true);
    const row = Array.from(document.querySelectorAll<HTMLButtonElement>(".hk-menu-row"))
      .find((r) => r.textContent?.includes("Configure b"));
    expect(row, "the survivor's menu opens").toBeTruthy();
    row!.click();
    await nextTick();
    expect(picks).toEqual(["b"]);
  });

  it("a disabled option disables its attached actions too", () => {
    // The whole option is inert, not just its label: an action on a
    // disabled tab must not stay operable.
    const onSelect = vi.fn();
    const { container } = mountWithOptions([
      { key: "a", label: "Alpha", disabled: true, actions: [{ key: "dot", label: "Configure", onSelect }] },
      { key: "b", label: "Beta" },
    ]);
    const cell = container.querySelector<HTMLElement>(".hk-tabs-cell")!;
    expect(cell.hasAttribute("data-disabled")).toBe(true);
    const action = cell.querySelector<HTMLButtonElement>(".hk-tabs-trigger-action")!;
    expect(action.disabled).toBe(true);
    action.click();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("frames the CELL, not the trigger, when the active option carries actions", async () => {
    // The cell is the trigger's POSITIONED ancestor, so the button's own
    // offsets resolve against the cell — measuring the trigger would put
    // the indicator in the wrong place (or at the wrong width) as soon as
    // an option carries an action. happy-dom has no layout engine, so the
    // geometry is stubbed per element: the two numbers must differ or the
    // test cannot tell which element was measured.
    const onSelect = vi.fn();
    const { container, setActive } = mountWithOptions(
      [
        { key: "a", label: "Alpha", actions: [{ key: "dot", label: "Configure", onSelect }] },
        { key: "b", label: "Beta" },
      ],
      { modelValue: "b", variant: "segmented", block: true },
    );
    const cell = container.querySelector<HTMLElement>(".hk-tabs-cell")!;
    const trigger = cell.querySelector<HTMLElement>(".hk-tabs-trigger")!;
    Object.defineProperty(cell, "offsetLeft", { value: 100, configurable: true });
    Object.defineProperty(cell, "offsetWidth", { value: 50, configurable: true });
    Object.defineProperty(trigger, "offsetLeft", { value: 7, configurable: true });
    Object.defineProperty(trigger, "offsetWidth", { value: 9, configurable: true });

    setActive("a");
    await nextTick();
    await nextTick();

    const indicator = container.querySelector<HTMLElement>(".hk-tabs-indicator")!;
    expect(indicator.style.left, "the cell's inline offset").toBe("100px");
    expect(indicator.style.width, "the cell's width").toBe("50px");
  });

  it("pins the supplement-inset grammar and the absent lane (off-centre fix)", () => {
    const scss = readFileSync(join(here, "HkTabs.scss"), "utf8");
    // THE OFF-CENTRE FIX holds on the TRIGGER: the lane is never padded on
    // the trigger itself — at rest under the default `collapse` lane the
    // supplement takes no space; a `reserve` strip keeps the lane open through
    // the INSET (pinned above), never through trigger padding.
    expect(scss).not.toMatch(/\.hk-tabs-cell > \.hk-tabs-trigger[^}]*padding-inline-end/);
    // The inset fills the cell; the trigger fills the main region (so the
    // push shifts its content).
    expect(scss).toMatch(/\.hk-tabs-cell > \.hk-supplement-inset\s*{[^}]*width:\s*100%/);
    expect(scss).toMatch(/\.hk-supplement-inset-main > \.hk-tabs-trigger\s*{[^}]*width:\s*100%/);
    // The cell is the slot-unit grid child (the trigger is not).
    expect(scss).toMatch(/\[data-slots\] > \.hk-tabs-cell/);
    // The cell anchors nothing anymore — the overlay grammar is gone.
    expect(scss).not.toContain("hk-tabs-trigger-actions");
  });

  it("serves the CURRENT option closure after a rebuilt option list", async () => {
    // The option arrays are rebuilt on every parent render (the theme
    // panel does exactly that), so the menu a user opens must carry the
    // CURRENT payload. The payload is CAPTURED AT RENDER TIME on purpose:
    // a lazily-read ref would print the new value from a stale closure
    // too, which is exactly how a binding that captures its option can
    // pass a badly built pin.
    const picks: string[] = [];
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const revision = ref(1);
    const Wrapper = defineComponent({
      setup() {
        return () => {
          // Reading it HERE is what makes the rebuild real.
          const snapshot = revision.value;
          return h(HkContextMenuProvider, null, {
            default: () =>
              h(HkTabs, {
                modelValue: "a",
                renderPanels: false,
                tabs: [
                  {
                    key: "a",
                    label: "Alpha",
                    contextMenu: (point: { x: number; y: number }) => ({
                      x: point.x,
                      y: point.y,
                      items: [{ key: "cfg", label: `Configure ${snapshot}` }],
                      onSelect: () => picks.push(String(snapshot)),
                    }),
                  },
                ] as TabItem[],
              }),
          });
        };
      },
    });
    const app = createApp(Wrapper);
    mounts.push(app);
    app.mount(container);
    await nextTick();

    // A real rebuild: fresh array, fresh closure, same trigger element.
    revision.value = 2;
    await nextTick();
    await nextTick();

    const trigger = container.querySelector<HTMLElement>(".hk-tabs-trigger")!;
    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 9, clientY: 9 });
    trigger.dispatchEvent(event);
    await nextTick();
    expect(event.defaultPrevented, "the rebuilt option still claims its right-click").toBe(true);
    const row = Array.from(document.querySelectorAll<HTMLButtonElement>(".hk-menu-row"))
      .find((r) => r.textContent?.includes("Configure"));
    expect(row?.textContent, "the menu carries the CURRENT render's payload").toContain("2");
    row!.click();
    await nextTick();
    expect(picks).toEqual(["2"]);
  });

  it("defers outward when the option carries no contextMenu (event untouched)", async () => {
    const { container } = mountTabs({ variant: "segmented" });
    const trigger = container.querySelectorAll<HTMLElement>(".hk-tabs-trigger")[0]!;
    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 4, clientY: 4 });
    trigger.dispatchEvent(event);
    await nextTick();
    // No binding claims it: not prevented, no menu.
    expect(event.defaultPrevented).toBe(false);
    expect(document.querySelector(".hk-select-popout")).toBeNull();
  });
});

describe("HkTabs supplement trailing inset (2026-11-21)", () => {
  // User report: the hover/press-revealed ⋯ inside a segmented option sat
  // flush on the segment's right edge — the cell has no padding of its own
  // and the sliding indicator frames the CELL, so the action's hit area
  // landed on the boundary. The fix gives the supplement column a trailing
  // inset matching the trigger's own inline padding, INSIDE the collapsing
  // column (at rest it still occupies nothing, so the label stays centred).
  const scss = readFileSync(join(here, "HkTabs.scss"), "utf8");

  it("pads the supplement column's end inside the option cell", () => {
    // Brace-walk the `.hk-tabs-cell > .hk-supplement-inset` block itself:
    // a plain whole-file regex would also match a hoisted top-level rule,
    // which would leak the inset to every HkSupplementInset consumer.
    const cellStart = scss.indexOf(".hk-tabs-cell > .hk-supplement-inset");
    expect(cellStart).toBeGreaterThan(-1);
    const open = scss.indexOf("{", cellStart);
    let depth = 0;
    let end = -1;
    for (let i = open; i < scss.length; i++) {
      if (scss[i] === "{") depth++;
      else if (scss[i] === "}") {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    expect(end).toBeGreaterThan(open);
    const cellBlock = scss.slice(open, end + 1);
    expect(cellBlock).toContain(".hk-supplement-inset-supplement-inner");
    expect(cellBlock).toContain("padding-inline-end: var(--space-12)");
    // And the nested selector really is the inner (not some other child).
    expect(cellBlock).toMatch(
      /\.hk-supplement-inset-supplement-inner\s*{[^}]*padding-inline-end:\s*var\(--space-12\)/,
    );
  });

  it("mounts the inset cell anatomy an action rides in (structure anchor)", () => {
    const onSelect = vi.fn();
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const active = ref("a");
    const Wrapper = defineComponent({
      setup() {
        return () =>
          h(HkTabs, {
            modelValue: active.value,
            "onUpdate:modelValue": (v: string) => { active.value = v; },
            renderPanels: false,
            variant: "segmented",
            tabs: [
              { key: "a", label: "Auto", actions: [{ key: "dot", label: "Configure", onSelect }] },
              { key: "b", label: "Dark" },
            ] as TabItem[],
          });
      },
    });
    const app = createApp(Wrapper);
    mounts.push(app);
    app.mount(container);
    // cell > inset > (main > trigger, supplement > inner > action): the
    // stylesheet's descendant inset rule must reach the real supplement.
    const inner = container.querySelector<HTMLElement>(
      ".hk-tabs-cell > .hk-supplement-inset .hk-supplement-inset-supplement-inner",
    );
    expect(inner).toBeTruthy();
    expect(
      inner!.querySelector(".hk-tabs-trigger-action"),
      "the action renders inside the padded inner",
    ).toBeTruthy();
  });
});
