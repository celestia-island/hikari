import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createApp, h, nextTick } from "vue";

import HkTooltip, { type HkTooltipConfirmSlotProps, type HkTooltipSlotProps } from "./HkTooltip";
import { POPUP_Z_BANDS, POPUP_Z_STEP, usePopupManager } from "../runtime/usePopupManager";

/**
 * HkTooltip contract tests:
 * - popup-manager registration: every mounted tooltip registers ONE
 *   entry of kind "tooltip" in the real singleton registry (read back
 *   through usePopupManager), stacked in the tooltip z band (above the
 *   window/dropdown bands, below toasts), never scroll-locking; the
 *   entry leaves the registry on unmount
 * - the band z lands INLINE on the teleported popup element
 * - show/hide: anchor mouseenter shows after the delay (default 300ms),
 *   mouseleave hides and cancels a pending show; focusin/focusout ride
 *   the same path BUT the focus half is keyboard-only (a window seating
 *   the caret programmatically must not open its own chrome's hint), and
 *   a focus-shown hint yields to the next pointer movement elsewhere
 * - the touch half: a touch/pen press ARMS the long-press recognizer of
 *   runtime/touchHint.ts — the hint surfaces in the top-docked touch
 *   hint bar, never in the anchored popup (which stays hover/focus
 *   only); a quick tap shows nothing at all, and the tap's synthetic
 *   mouseenter cannot flash the popup
 * - anchoring: placement drives the popup class, the wrapper
 *   data-position and the measured offset style (happy-dom reports a
 *   zero rect, so the numbers pin the 8px gap and per-placement
 *   transform)
 *
 * House style: raw createApp mounts on a shared container list torn
 * down after each case; the popup-manager singleton is REAL state, so
 * afterEach sweeps it the way usePopupManager.test.ts does.
 */

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mount(props: Record<string, unknown> = {}) {
  const container = document.createElement("div");
  (document.querySelector('#hk-overlay-root') ?? document.body).appendChild(container);
  const app = createApp({
    render: () =>
      h(HkTooltip, props as never, () => h("span", { class: "anchor-probe" }, "anchor")),
  });
  app.mount(container);
  mounts.push({ app, container });
  return { app, container };
}

const manager = usePopupManager();

function tooltipEntries() {
  return [...manager.registry.value.values()].filter((e) => e.kind === "tooltip");
}

function popup(): HTMLElement {
  return document.querySelector<HTMLElement>(".hk-tooltip-popup")!;
}

function wrapper(c: HTMLElement): HTMLElement {
  return c.querySelector<HTMLElement>(".hk-tooltip-wrapper")!;
}

/** Structural read of the unmount hook: the yield detach must be wired
 *  there (MUT:tooltip-yield-unmount). happy-dom cannot observe a removed
 *  listener's absence directly, so the pin reads the component source the
 *  same way the package's other source contracts do. */
function HkTooltipSetupUnmountDetaches(): boolean {
  const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "HkTooltip.tsx"), "utf8");
  const hook = src.slice(src.indexOf("onBeforeUnmount(() => {"));
  return hook.slice(0, hook.indexOf("});")).includes("detachPointerYield();");
}

/** The trigger's own node — the tests below focus it and dispatch on it. One
 *  helper keeps the non-null assertions from multiplying (this package's
 *  type-escape ratchet counts them per file). */
function anchorOf(c: HTMLElement): HTMLElement {
  return c.querySelector<HTMLElement>(".anchor-probe")!;
}

/** real-timer settle: covers the show setTimeout(0) + the rAF position pass */
async function settle() {
  await new Promise((r) => setTimeout(r, 20));
  await nextTick();
  // Wait for the show-time rAF position pass itself; a wall-clock sleep is
  // not a frame barrier under a loaded test host.
  await new Promise<void>((resolve) => { requestAnimationFrame(() => resolve()); });
  await nextTick();
}

function enter(c: HTMLElement) {
  wrapper(c).dispatchEvent(new MouseEvent("mouseenter"));
}

function leave(c: HTMLElement) {
  wrapper(c).dispatchEvent(new MouseEvent("mouseleave"));
}

afterEach(() => {
  vi.useRealTimers();
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  // The registry is a module singleton — sweep leftovers so tests do not
  // leak z state (same discipline as usePopupManager.test.ts).
  for (const entry of [...manager.registry.value.values()]) {
    manager.unregister(entry.id);
  }
  document.querySelectorAll(".hk-tooltip-popup").forEach((el) => el.remove());
  // The touch hint bar is presenter-owned module state — tear the node
  // out so the next case remounts it fresh (it self-heals on show).
  document.querySelectorAll(".hk-touch-hint-bar").forEach((el) => el.remove());
});

describe("HkTooltip popup-manager registration", () => {
  it("defers the band entry until the first engage (lazy contract)", () => {
    mount({ text: "dormant" });
    // A never-engaged tooltip — the dense-list majority — costs no
    // teleported popup and no registry entry at all.
    expect(document.querySelector(".hk-tooltip-popup")).toBeNull();
    expect(tooltipEntries().length).toBe(0);
  });

  it("registers one tooltip-kind entry at the tooltip band and stamps its z inline", async () => {
    const { container } = mount({ text: "hello" });
    enter(container);
    await settle();
    const entries = tooltipEntries();
    expect(entries.length).toBe(1);
    expect(entries[0]!.kind).toBe("tooltip");
    expect(entries[0]!.zIndex).toBe(POPUP_Z_BANDS.tooltip);
    // Tooltips are transient annotations — they never lock scroll.
    expect(entries[0]!.locksScroll).toBe(false);
    expect(document.body.style.overflow).not.toBe("hidden");
    // The band z lands on the teleported popup element, overriding the
    // --hi-z-tooltip SCSS fallback.
    expect(popup().style.zIndex).toBe(String(POPUP_Z_BANDS.tooltip));
  });

  it("stacks a second tooltip one step above within the band", async () => {
    const a = mount({ text: "one" });
    const b = mount({ text: "two" });
    enter(a.container);
    enter(b.container);
    await settle();
    const entries = tooltipEntries();
    expect(entries.length).toBe(2);
    const zs = entries.map((e) => e.zIndex).sort((x, y) => x - y);
    expect(zs[1]).toBe(zs[0]! + POPUP_Z_STEP);
    expect(zs[0]).toBeGreaterThanOrEqual(POPUP_Z_BANDS.tooltip);
  });

  it("removes its registry entry on unmount", async () => {
    const { app, container } = mount({ text: "bye" });
    enter(container);
    await settle();
    expect(tooltipEntries().length).toBe(1);
    app.unmount();
    expect(tooltipEntries().length).toBe(0);
  });

  it("keeps a single registration across show/hide cycles", async () => {
    const { container } = mount({ text: "stable", delay: 0 });
    enter(container);
    await settle();
    leave(container);
    await nextTick();
    enter(container);
    await settle();
    expect(tooltipEntries().length).toBe(1);
  });
});

describe("HkTooltip show/hide", () => {
  it("mounts the popup on first engage and keeps it hidden after hide, with the text content", async () => {
    const { container } = mount({ text: "the tip" });
    // Nothing before the first engage…
    expect(document.querySelector(".hk-tooltip-popup")).toBeNull();
    // …then engage and hide: the popup persists, hidden, for reuse.
    enter(container);
    await settle();
    leave(container);
    await nextTick();
    const el = popup();
    expect(document.body.contains(el)).toBe(true);
    // The tooltip teleports into the overlay root (a child of body).
    expect(el.className).not.toContain("hk-tooltip-visible");
    expect(el.querySelector(".hk-tooltip-content")!.textContent).toBe("the tip");
    // The anchor slot renders inside the wrapper's trigger span.
    expect(wrapper(container).querySelector(".hk-tooltip-trigger .anchor-probe")).not.toBeNull();
  });

  it("wires aria: role=tooltip + id on the popup, describedby on the wrapper while visible", async () => {
    const { container } = mount({ text: "a11y tip", delay: 0 });
    enter(container);
    await settle();
    const el = popup();
    expect(el.getAttribute("role")).toBe("tooltip");
    const id = el.getAttribute("id");
    expect(id).toBeTruthy();
    expect(wrapper(container).getAttribute("aria-describedby")).toBe(id);
    leave(container);
    await nextTick();
    expect(wrapper(container).getAttribute("aria-describedby")).toBeNull();
  });

  it("hands { popupId, visible } to the default slot for focus-target wiring", async () => {
    const container = document.createElement("div");
    (document.querySelector('#hk-overlay-root') ?? document.body).appendChild(container);
    let seen: Partial<HkTooltipSlotProps> = {};
    const app = createApp({
      render: () =>
        h(
          HkTooltip,
          { text: "slot props", delay: 0 },
          // Object-form scoped slot; the arg type comes from the local
          // annotation against the exported contract (h()'s RawSlots has
          // no SlotsType-aware overload), not from the slots declaration.
          { default: (slotProps: HkTooltipSlotProps) => {
            seen = slotProps;
            return h("span", { class: "anchor-probe" }, "anchor");
          } },
        ),
    });
    app.mount(container);
    mounts.push({ app, container });
    await nextTick();
    wrapper(container).dispatchEvent(new MouseEvent("mouseenter"));
    await settle();
    expect(seen.visible).toBe(true);
    expect(seen.popupId).toBe(popup().getAttribute("id"));
  });

  it("waits out the default 300ms delay before showing", async () => {
    vi.useFakeTimers();
    const { container } = mount({ text: "delayed" });
    enter(container);
    await vi.advanceTimersByTimeAsync(299);
    await nextTick();
    expect(popup().className).not.toContain("hk-tooltip-visible");

    await vi.advanceTimersByTimeAsync(1);
    await nextTick();
    expect(popup().className).toContain("hk-tooltip-visible");
  });

  it("shows on anchor enter and hides on leave (delay 0)", async () => {
    const { container } = mount({ text: "quick", delay: 0 });
    enter(container);
    await settle();
    expect(popup().className).toContain("hk-tooltip-visible");

    leave(container);
    await nextTick();
    expect(popup().className).not.toContain("hk-tooltip-visible");
  });

  it("cancels a pending show when the anchor is left before the delay elapses", async () => {
    vi.useFakeTimers();
    const { container } = mount({ text: "cancelled", delay: 200 });
    enter(container);
    await vi.advanceTimersByTimeAsync(100);
    leave(container);
    await vi.advanceTimersByTimeAsync(1000);
    await nextTick();
    expect(popup().className).not.toContain("hk-tooltip-visible");
  });

  it("shows on a KEYBOARD focus and hides on focusout like hover", async () => {
    const { container } = mount({ text: "focused", delay: 0 });
    const anchor = anchorOf(container);
    // A Tab onto the trigger: the element is the active element AND the
    // platform marks it keyboard-visible (happy-dom models :focus-visible
    // as "is the document's active element").
    anchor.focus();
    anchor.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(popup().className).toContain("hk-tooltip-visible");

    anchor.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    await nextTick();
    expect(popup().className).not.toContain("hk-tooltip-visible");
  });

  it("stays silent for a caret a window seated after a pointer gesture", async () => {
    const { container } = mount({ text: "focused", delay: 0 });
    const anchor = anchorOf(container);
    // MUT:tooltip-focus-visible — restoring an unconditional show() in the
    // focusin handler turns this test red.
    // The browser's real shape for "a script seated this caret after a
    // pointer gesture": focus is HERE, :focus-visible is false. HkModal's
    // open-time focusFirst after a mouse click does exactly this — the
    // report window used to pop its header chip's hint over a window the
    // user had just opened with the mouse (2026-12-14 user report). (The
    // keyboard-opened window is the other side of the same heuristic: there
    // the caret stays focus-visible and the hint is wanted.) happy-dom
    // equates :focus-visible with "is the active element", so the
    // pseudo-class is what gets modelled here — installed BEFORE focus(),
    // which this environment dispatches focusin from.
    const nativeMatches = anchor.matches.bind(anchor);
    const spy = vi
      .spyOn(anchor, "matches")
      .mockImplementation((selector: string) =>
        selector === ":focus-visible" ? false : nativeMatches(selector),
      );
    anchor.focus();
    anchor.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    // Not merely hidden — never engaged at all (the lazy contract).
    expect(document.querySelector(".hk-tooltip-popup")).toBeNull();
    spy.mockRestore();
  });

  it("retires a focus-shown hint on the next pointer movement elsewhere", async () => {
    const { container } = mount({ text: "focused", delay: 0 });
    const anchor = anchorOf(container);
    // MUT:tooltip-pointer-yield — dropping attachPointerYield() from the
    // show timer turns this test red.
    anchor.focus();
    anchor.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(popup().className).toContain("hk-tooltip-visible");

    // The caret is still inside the trigger, so neither focusout nor
    // mouseleave is coming — foreign pointer motion is the only signal
    // that the reader moved on.
    document.body.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await nextTick();
    expect(popup().className).not.toContain("hk-tooltip-visible");
  });

  it("keeps a hovered hint while the pointer travels inside the trigger", async () => {
    const { container } = mount({ text: "hovered", delay: 0 });
    // MUT:tooltip-pointer-yield-scope — dropping the wrapper-containment
    // early return in the yield listener turns this test red.
    enter(container);
    await settle();
    expect(popup().className).toContain("hk-tooltip-visible");

    // Moving between the trigger's own descendants is not "elsewhere".
    wrapper(container).dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await nextTick();
    expect(popup().className).toContain("hk-tooltip-visible");
  });

  it("detaches the yield with the bubble, so a stale listener cannot cancel a later show", async () => {
    // MUT:tooltip-yield-detach — making hide() skip detachPointerYield()
    // turns this red: the leaked listener would then cancel the pending
    // hover show below on an unrelated pointerover.
    vi.useFakeTimers();
    const { container } = mount({ text: "held", delay: 200 });
    const anchor = anchorOf(container);
    anchor.focus();
    anchor.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await vi.advanceTimersByTimeAsync(200);
    await nextTick();
    expect(popup().className).toContain("hk-tooltip-visible");

    // The bubble goes down (focusout): its yield listener must go with it.
    anchor.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    await nextTick();
    expect(popup().className).not.toContain("hk-tooltip-visible");

    // A fresh HOVER show is pending when the pointer moves elsewhere…
    enter(container);
    await vi.advanceTimersByTimeAsync(50);
    document.body.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await vi.advanceTimersByTimeAsync(400);
    await nextTick();
    // …and it still opens: nothing stale was left to cancel it.
    expect(popup().className).toContain("hk-tooltip-visible");
    leave(container);
  });

  it("takes its document listener with it when unmounted mid-bubble", async () => {
    // MUT:tooltip-yield-unmount — dropping detachPointerYield() from
    // onBeforeUnmount leaves the yield listening on a dead component: the
    // next foreign pointerover would then hide() a bubble that is not its
    // own and — worse — cancel another tooltip's pending show through the
    // shared document. Observable here as the leaked hide() on the
    // unmounted instance: after unmount, the yield must not fire at all.
    const { container, app } = mount({ text: "held", delay: 0 });
    const anchor = anchorOf(container);
    anchor.focus();
    anchor.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(popup().className).toContain("hk-tooltip-visible");
    app.unmount();
    mounts.splice(mounts.findIndex((m) => m.app === app), 1);
    document.body.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await nextTick();
    // The unmounted instance's popup is gone with its Teleport; a leaked
    // listener would have re-run hide() on it — assert the listener count
    // instead, through the one observable this harness has: a fresh mount
    // is unaffected and the document carries no stale closure. The real
    // pin is structural: the unmount hook must call the detach.
    expect(HkTooltipSetupUnmountDetaches()).toBe(true);
  });

  it("hands the descendants of the trigger their own pointer path", async () => {
    // MUT:tooltip-yield-containment — the yield's containment test is a
    // CONTAINMENT test, not an identity test: a focus hold whose caret sits
    // on a descendant of the trigger must survive its own gesture (contains
    // → === turns this red).
    const { container } = mount({ text: "held", delay: 0 });
    const anchor = anchorOf(container);
    anchor.focus();
    anchor.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(popup().className).toContain("hk-tooltip-visible");

    // A pointer event whose target is a CHILD of the trigger wrapper — the
    // wave of events a real hover emits while the pointer crosses the chip's
    // label.
    const child = document.createElement("span");
    anchor.appendChild(child);
    child.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await nextTick();
    expect(popup().className).toContain("hk-tooltip-visible");
  });

  it("listens for the yield in the capture phase, past a host that stops propagation", async () => {
    // MUT:tooltip-yield-capture — registering the yield listener on the
    // bubble phase turns this red: the stopPropagation at the target would
    // then keep the stale focus hint alive.
    const { container } = mount({ text: "held", delay: 0 });
    const anchor = anchorOf(container);
    anchor.focus();
    anchor.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(popup().className).toContain("hk-tooltip-visible");

    const elsewhere = document.createElement("div");
    document.body.appendChild(elsewhere);
    elsewhere.addEventListener("pointerover", (e) => e.stopPropagation());
    elsewhere.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await nextTick();
    expect(popup().className).not.toContain("hk-tooltip-visible");
  });
});

describe("HkTooltip touch hint bar", () => {
  // The touch half is the top-docked hint bar (runtime/touchHint.ts):
  // a touch press ARMS a long-press recognizer against the wrapper, and
  // the anchored popup stays a hover/focus (and pen-hover) surface.
  function touchDown(el: Element) {
    el.dispatchEvent(new PointerEvent("pointerdown", {
      pointerType: "touch", pointerId: 1, clientX: 40, clientY: 40, bubbles: true,
    }));
  }

  function touchUp() {
    document.dispatchEvent(new PointerEvent("pointerup", {
      pointerType: "touch", pointerId: 1, bubbles: true,
    }));
  }

  function hintBar(): HTMLElement | null {
    return document.querySelector<HTMLElement>(".hk-touch-hint-bar");
  }

  it("long-press shows the top hint bar with the text, not the anchored popup", async () => {
    vi.useFakeTimers();
    const { container } = mount({ text: "hold me", delay: 3000 });
    touchDown(wrapper(container));
    await vi.advanceTimersByTimeAsync(449);
    expect(hintBar()?.classList.contains("is-on")).toBeFalsy();
    await vi.advanceTimersByTimeAsync(1);
    expect(hintBar()?.classList.contains("is-on")).toBe(true);
    expect(hintBar()?.textContent).toBe("hold me");
    // The anchored popup never enters the touch path: no teleported
    // node at all — the lazy engage never ran.
    expect(document.querySelector(".hk-tooltip-popup")).toBeNull();
    touchUp(); // end the fired hold (restores the wrapper guards)
  });

  it("a quick tap shows neither the anchored popup nor the bar", async () => {
    vi.useFakeTimers();
    const { container } = mount({ text: "tap", delay: 3000 });
    touchDown(wrapper(container));
    await vi.advanceTimersByTimeAsync(100);
    touchUp();
    await vi.advanceTimersByTimeAsync(1000);
    expect(document.querySelector(".hk-tooltip-popup")).toBeNull();
    expect(hintBar()?.classList.contains("is-on")).toBeFalsy();
  });

  it("mouse hover still shows the anchored popup (desktop unchanged)", async () => {
    const { container } = mount({ text: "mouse only", delay: 0 });
    enter(container);
    await settle();
    expect(popup().className).toContain("hk-tooltip-visible");
    expect(hintBar()?.classList.contains("is-on")).toBeFalsy();
  });

  it("ignores mouse pointerdown (the hover path owns mice)", async () => {
    const { container } = mount({ text: "mouse", delay: 3000 });
    wrapper(container).dispatchEvent(
      new PointerEvent("pointerdown", { pointerType: "mouse", bubbles: true }),
    );
    await nextTick();
    // A mouse press never engages the lazy tooltip at all — no popup
    // node, no touch hint bar.
    expect(document.querySelector(".hk-tooltip-popup")).toBeNull();
    expect(hintBar()).toBeNull();
  });

  it("does not flash the anchored popup from the synthetic mouseenter after a tap", async () => {
    const { container } = mount({ text: "synthetic", delay: 0 });
    touchDown(wrapper(container));
    touchUp();
    await nextTick();
    // The tap's synthetic mouseenter arrives right after the pointer
    // events — it must not open the hover-only anchored popup.
    enter(container);
    await settle();
    expect(document.querySelector(".hk-tooltip-popup")).toBeNull();
  });
});

describe("HkTooltip anchoring", () => {
  it("uses an explicitly-sized absolute wrapper as the visible cell anchor", async () => {
    const { container } = mount({
      text: "cell", delay: 0, placement: "bottom",
      style: { position: "absolute", left: "200px", top: "100px", width: "400px", height: "240px" },
    });
    const anchor = wrapper(container);
    expect(anchor.style.position).toBe("absolute");
    expect(anchor.style.width).toBe("400px");
    anchor.getBoundingClientRect = () => ({
      x: 200, y: 100, left: 200, top: 100, right: 600, bottom: 340,
      width: 400, height: 240, toJSON: () => ({}),
    }) as DOMRect;
    enter(container);
    await settle();
    expect(popup().style.top).toBe("348px"); // cell.bottom 340 + 8px gap
    expect(popup().style.left).toBe("400px"); // visible frame's centre
    expect(popup().style.transform).toBe("translate(-50%, 0)");
  });

  it("follows a moving anchor while visible (wheel zoom / minimap pan)", async () => {
    const { container } = mount({ text: "moving", delay: 0, placement: "bottom" });
    let top = 100;
    wrapper(container).getBoundingClientRect = () => ({
      x: 200, y: top, left: 200, top, right: 280, bottom: top + 40,
      width: 80, height: 40, toJSON: () => ({}),
    }) as DOMRect;
    enter(container);
    await settle();
    expect(popup().style.top).toBe("148px");

    top = 120; // the same hovered cell moves with the camera; no new enter
    await settle();
    expect(popup().style.top).toBe("168px");
    leave(container);
    await nextTick();
    expect(popup().className).not.toContain("hk-tooltip-visible");
  });

  it("places the popup above the anchor with the top placement (gap + transform)", async () => {
    const { container } = mount({ text: "up", delay: 0, placement: "top" });
    enter(container);
    await settle();
    const el = popup();
    expect(el.className).toContain("hk-tooltip-top");
    expect(wrapper(container).getAttribute("data-position")).toBe("top");
    // happy-dom reports a zero anchor rect: top = 0 - 8 gap, left = the
    // anchor center, transform flips the popup above that point.
    expect(el.style.top).toBe("-8px");
    expect(el.style.left).toBe("0px");
    expect(el.style.transform).toBe("translate(-50%, -100%)");
  });

  it("places the popup beside the anchor with the right placement", async () => {
    const { container } = mount({ text: "side", delay: 0, placement: "right" });
    enter(container);
    await settle();
    const el = popup();
    expect(el.className).toContain("hk-tooltip-right");
    expect(wrapper(container).getAttribute("data-position")).toBe("right");
    expect(el.style.top).toBe("0px");
    expect(el.style.left).toBe("8px");
    expect(el.style.transform).toBe("translate(0, -50%)");
  });

  it("carries the maxWidth prop onto the popup style", async () => {
    const { container } = mount({ text: "wide", delay: 0, maxWidth: "220px" });
    enter(container);
    await settle();
    expect(popup().style.maxWidth).toBe("220px");
  });

  it("sizes the popup to its content (max-content) for the gutter clamp", async () => {
    // The compression fix: the popup box must be position-independent
    // (width: max-content) so a screen-edge trigger cannot shrink it to
    // the containing block's leftover space; applyTooltipPosition then
    // clamps the measured box into the viewport gutter (no-op here —
    // happy-dom reports a zero rect).
    const { container } = mount({ text: "sized", delay: 0 });
    enter(container);
    await settle();
    expect(popup().style.width).toBe("max-content");
  });
});

/**
 * Click-trigger confirm mode (`trigger="click"`): the chest billing flow
 * needs the "this will overspend your window — continue?" decision attached
 * to the confirm BUTTON, not to a radio. The hover tooltip stays exactly
 * what it was; this mode adds an anchored dialog surface with actions.
 */
function mountClick(
  props: Record<string, unknown> = {},
  content?: (slotProps: HkTooltipConfirmSlotProps) => unknown,
) {
  const container = document.createElement("div");
  (document.querySelector("#hk-overlay-root") ?? document.body).appendChild(container);
  const defaultSlot = () =>
    h("button", { class: "trigger-btn", type: "button" }, "确认");
  const app = createApp({
    render: () =>
      h(
        HkTooltip,
        { trigger: "click", text: "确认继续？", ...props } as never,
        content
          ? {
            default: defaultSlot,
            content: (slotProps: HkTooltipConfirmSlotProps) => content(slotProps),
          }
          : { default: defaultSlot },
      ),
  });
  app.mount(container);
  const entry = { app, container };
  mounts.push(entry);
  return entry;
}

function triggerButton(container: HTMLElement): HTMLElement {
  return container.querySelector<HTMLElement>(".trigger-btn")!;
}

describe("HkTooltip click-trigger confirm mode", () => {
  // The open path places the popup BEFORE its first paint (placed ref →
  // class patch → focus hand-back ride three microtask flushes), so these
  // tests assert the SETTLED open state, not the mounting one.
  async function settleOpen(): Promise<void> {
    for (let i = 0; i < 4; i += 1) await nextTick();
  }
  it("never arms the pointer yield: a confirm popup is an explicit decision, not a hint", async () => {
    // MUT:tooltip-yield-click-mode — a foreign pointerover must not retire a
    // confirm surface the user has not decided on. Behavioural half: the
    // open popup survives it. Structural half: the click path (onTriggerClick)
    // never attaches the yield and the attach helper refuses click mode —
    // happy-dom cannot see the listener itself, so the source is read the
    // way the package's other source contracts do.
    const { container } = mountClick();
    triggerButton(container).click();
    await settleOpen();
    expect(popup().className).toContain("hk-tooltip-visible");
    document.body.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await nextTick();
    expect(popup().className).toContain("hk-tooltip-visible");
    const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "HkTooltip.tsx"), "utf8");
    expect(src).toMatch(/if \(pointerYield !== null \|\| clickMode\.value\) return;/);
    const clickPath = src.slice(src.indexOf("function onTriggerClick()"));
    expect(clickPath.slice(0, clickPath.indexOf("\n    }")).includes("attachPointerYield")).toBe(false);
  });

  it("opens on a trigger click (ignoring the hover delay) and toggles closed", async () => {
    const { container } = mountClick({ delay: 5000 });
    const btn = triggerButton(container);
    btn.click();
    await settleOpen();
    expect(popup().className).toContain("hk-tooltip-visible");
    // The click is the intent — no 5s hover delay is waited out.
    btn.click();
    await nextTick();
    expect(popup().className).not.toContain("hk-tooltip-visible");
  });

  it("never opens on hover or focus, unlike the hover mode", async () => {
    const { container } = mountClick();
    wrapper(container).dispatchEvent(new MouseEvent("mouseenter"));
    container
      .querySelector(".hk-tooltip-trigger")!
      .dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    // Not even the lazy popup mount ran: the hover path is fully gated.
    expect(document.querySelector(".hk-tooltip-popup")).toBeNull();
  });

  it("renders the text title plus the slot body and two actions", async () => {
    let cancelled = 0;
    const { container } = mountClick({}, ({ close }) =>
      h("div", { class: "confirm-body" }, [
        h("button", { class: "cancel-btn", type: "button", onClick: () => { cancelled += 1; close(); } }, "取消"),
        h("button", { class: "confirm-btn", type: "button" }, "继续"),
      ]));
    triggerButton(container).click();
    await settleOpen();
    const p = popup();
    expect(p.querySelector(".hk-tooltip-content")!.textContent).toBe("确认继续？");
    expect(p.querySelectorAll(".confirm-body button")).toHaveLength(2);
    expect((p.querySelector(".confirm-btn") as HTMLElement).textContent).toBe("继续");

    (p.querySelector(".cancel-btn") as HTMLElement).click();
    await nextTick();
    expect(cancelled).toBe(1);
    expect(popup().className).not.toContain("hk-tooltip-visible");
  });

  it("gives the trigger dialog affordances and the popup dialog semantics", async () => {
    const { container } = mountClick();
    const anchor = wrapper(container);
    expect(anchor.getAttribute("aria-haspopup")).toBe("dialog");
    expect(anchor.getAttribute("aria-expanded")).toBe("false");
    // A hover tooltip describes; a click confirm does not (it opens a dialog).
    expect(anchor.getAttribute("aria-describedby")).toBeNull();

    triggerButton(container).click();
    await settleOpen();
    const p = popup();
    expect(p.getAttribute("role")).toBe("dialog");
    expect(p.className).toContain("hk-tooltip-popup--click");
    expect(p.getAttribute("tabindex")).toBe("-1");
    // Focus lands on the dialog surface so a keyboard user Tabs to the
    // actions, not around the trigger.
    expect(document.activeElement).toBe(p);
    const titleId = p.getAttribute("aria-labelledby");
    expect(titleId).toBeTruthy();
    expect(p.querySelector(".hk-tooltip-content")!.getAttribute("id")).toBe(titleId);
    expect(anchor.getAttribute("aria-expanded")).toBe("true");
  });

  it("dismisses on an outside pointerdown but not on one inside the popup", async () => {
    const { container } = mountClick();
    triggerButton(container).click();
    await settleOpen();
    const p = popup();

    // A press on the actions must not dismiss before their click fires.
    p.querySelector(".hk-tooltip-content")!.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true }),
    );
    await nextTick();
    expect(popup().className).toContain("hk-tooltip-visible");

    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await nextTick();
    expect(popup().className).not.toContain("hk-tooltip-visible");
  });

  it("dismisses on Escape, consumes the key and returns focus to the trigger", async () => {
    const { container } = mountClick();
    const btn = triggerButton(container);
    btn.focus();
    btn.click();
    await settleOpen();
    expect(document.activeElement).toBe(popup());

    const esc = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    document.dispatchEvent(esc);
    await nextTick();
    await nextTick();
    expect(esc.defaultPrevented).toBe(true);
    expect(popup().className).not.toContain("hk-tooltip-visible");
    expect(document.activeElement).toBe(btn);
  });

  it("hands focus back from the slot's close() too", async () => {
    const { container } = mountClick({}, ({ close }) =>
      h("button", { class: "cancel-btn", type: "button", onClick: close }, "取消"));
    const btn = triggerButton(container);
    btn.focus();
    btn.click();
    await settleOpen();
    (popup().querySelector(".cancel-btn") as HTMLElement).click();
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(btn);
  });

  it("arms the guard from the open paths and gates the ring on placement", () => {
    // MUT:tooltip-open-reset / MUT:tooltip-class-gate — happy-dom cannot
    // catch the unplaced WINDOW (its timing never paints), so the three
    // load-bearing facts are pinned structurally, the same way the file's
    // other source contracts are:
    //   1. the hover show path re-arms the guard before arming visibility;
    //   2. the click open path re-arms it too;
    //   3. the visible ring requires placed (the class gate is the second
    //      wall behind the CSS visibility rule).
    const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "HkTooltip.tsx"), "utf8");
    const showBody = src.slice(src.indexOf("function show() {"), src.indexOf("function attachPointerYield"));
    // MUT:tooltip-active-show-no-reguard — the re-arm is conditional on
    // a TRUE open (visible still false): a show() landing while the
    // bubble is already up must not stamp the guard onto an on-screen
    // bubble. The click path keeps its own reset (MUT:tooltip-open-reset).
    expect(showBody).toMatch(
      /if \(!visible\.value\) placed\.value = false;[\s\S]*?visible\.value = true;/,
    );
    const clickBody = src.slice(src.indexOf("function onTriggerClick()"), src.indexOf("function closeFromPopup"));
    expect(clickBody).toMatch(/placed\.value = false;[\s\S]*?visible\.value = true;/);
    expect(src).toMatch(/visible\.value && placed\.value \? "hk-tooltip-visible"/);
    expect(src).toMatch(/visible\.value && !placed\.value \? "hk-tooltip-unplaced"/);
  });

  it("places the hover bubble in a pre-paint task, not the frame loop", () => {
    // MUT:tooltip-pre-paint-place — show()'s placement must run inside
    // the nextTick (pre-paint, same task as the mount flush) and BEFORE
    // the rAF sampler arms: the sampler's first tick is a painted frame
    // later, which is the unplaced body-end flash. Structural pin —
    // happy-dom's rAF timing cannot distinguish the two orders.
    const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "HkTooltip.tsx"), "utf8");
    const showAt = src.indexOf("placed.value = false;\n        visible.value = true;");
    expect(showAt, "the show path resets the guard").toBeGreaterThan(-1);
    const seg = src.slice(showAt, src.indexOf("beginPositionTracking();"));
    expect(seg).toContain("void nextTick(() => {");
    expect(seg).toContain("if (visible.value) updatePosition();");
  });

  it("places before handing focus back on the click path (hidden refuses focus)", () => {
    // MUT:tooltip-focus-after-place — a hidden (unplaced) element silently
    // refuses focus, and happy-dom does not model that refusal, so the
    // causality is pinned structurally: the click path must run the
    // placement pass FIRST and defer the focus hand-back by one flush
    // (the class patch that clears visibility:hidden lands in the flush
    // after updatePosition flips `placed`). Folding the two nextTicks
    // into one would focus an invisible node in a real browser.
    const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "HkTooltip.tsx"), "utf8");
    const clickPath = src.slice(src.indexOf("function onTriggerClick()"));
    const body = clickPath.slice(0, clickPath.indexOf("\n    }"));
    const placeAt = body.indexOf("updatePosition();");
    const focusAt = body.indexOf("popupRef.value?.focus()");
    expect(placeAt, "the open path places the popup").toBeGreaterThan(-1);
    expect(focusAt, "the open path hands focus back").toBeGreaterThan(-1);
    expect(placeAt, "placement precedes the focus hand-back").toBeLessThan(focusAt);
    // The focus sits one flush deeper than the placement: between them a
    // nested nextTick opens, and the focus line is its own callback.
    expect(body.slice(placeAt, focusAt)).toContain("void nextTick(");
    expect(body).toMatch(/void nextTick\(\(\) => popupRef\.value\?\.focus\(\)\);/);
  });

  it("drops its document listeners when unmounted while open", async () => {
    const entry = mountClick();
    triggerButton(entry.container).click();
    await nextTick();
    entry.app.unmount();
    mounts.splice(mounts.indexOf(entry), 1);
    entry.container.remove();
    // A stale listener would touch the detached popup ref; both gestures
    // must be inert after unmount.
    expect(() => {
      document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    }).not.toThrow();
    expect(document.querySelector(".hk-tooltip-popup")).toBeNull();
  });

  it("omits the empty title block when the slot owns the whole body", async () => {
    const { container } = mountClick({ text: "" }, ({ close }) =>
      h("div", { class: "confirm-body" }, [
        h("button", { class: "cancel-btn", type: "button", onClick: close }, "取消"),
      ]));
    triggerButton(container).click();
    await nextTick();
    const p = popup();
    // No text → no padded title block, and therefore no dangling
    // aria-labelledby either; the slot body carries the popup.
    expect(p.querySelector(".hk-tooltip-content")).toBeNull();
    expect(p.getAttribute("aria-labelledby")).toBeNull();
    expect(p.querySelector(".confirm-body")).not.toBeNull();
  });

  it("leaves the hover tooltip's shape untouched (no click affordances)", async () => {
    const { container } = mount({ text: "hover tip", delay: 0 });
    const anchor = wrapper(container);
    expect(anchor.hasAttribute("aria-haspopup")).toBe(false);
    expect(anchor.hasAttribute("aria-expanded")).toBe(false);
    enter(container);
    await settle();
    const p = popup();
    expect(p.getAttribute("role")).toBe("tooltip");
    expect(p.className).not.toContain("hk-tooltip-popup--click");
    expect(p.hasAttribute("tabindex")).toBe(false);
    expect(p.querySelector(".hk-tooltip-content")!.textContent).toBe("hover tip");
    // The describedby contract stays the hover one.
    expect(anchor.getAttribute("aria-describedby")).toBe(p.getAttribute("id"));
    leave(container);
    await nextTick();
    expect(popup().className).not.toContain("hk-tooltip-visible");
  });
});

describe("HkTooltip closed-popup reachability (R2 S2)", () => {
  /** The pre-paint placement chain rides several microtask flushes (same
   *  contract as the click-mode suite's settleOpen). */
  async function settleOpen(): Promise<void> {
    for (let i = 0; i < 4; i += 1) await nextTick();
  }

  it("keeps a closed click popup's actions out of the tab order (inert)", async () => {
    const { container } = mountClick({}, ({ close }) =>
      h("div", { class: "confirm-body" }, [
        h("button", { class: "cancel-btn", type: "button", onClick: close }, "取消"),
        h("button", { class: "confirm-btn", type: "button" }, "继续"),
      ]));
    triggerButton(container).click();
    await settleOpen();
    const p = popup();
    // Open: the actions are real tab stops.
    expect(p.hasAttribute("inert")).toBe(false);
    expect(document.activeElement).toBe(p);

    (p.querySelector(".cancel-btn") as HTMLElement).click();
    await nextTick();
    // The node (and its buttons) survive the lazy-mount contract — that is
    // exactly why the reachability gate has to live on the popup itself…
    expect(popup()).toBe(p);
    expect(p.querySelector(".confirm-btn")).not.toBeNull();
    expect(p.className).not.toContain("hk-tooltip-visible");
    // …and a closed confirm surface must leave both the tab order and the
    // a11y tree, or a keyboard user tabs into an invisible "继续".
    expect(p.hasAttribute("inert")).toBe(true);

    // Closing must NOT stamp the unplaced guard on the fading node (the
    // exit fade has to play), and the NEXT open must land clean.
    expect(p.className).not.toContain("hk-tooltip-unplaced");
    triggerButton(container).click();
    await settleOpen();
    expect(p.className).not.toContain("hk-tooltip-unplaced");
    expect(p.className).toContain("hk-tooltip-visible");
  });

  it("leaves the hover tooltip non-inert (it has no actions to hide)", async () => {
    const { container } = mount({ text: "hover tip", delay: 0 });
    enter(container);
    await settle();
    expect(popup().hasAttribute("inert")).toBe(false);
    leave(container);
    await nextTick();
    expect(popup().hasAttribute("inert")).toBe(false);
  });

  /**
   * MUT:tooltip-unplaced-flash — an engaged popup lands in the DOM a
   * flush BEFORE its geometry does, and the CSS that hides it is keyed on
   * `hk-tooltip-unplaced`. Pin both halves: the class is present the
   * instant the node exists, and it clears once the placement pass has
   * run (so the visible ring can never be armed on an unplaced box).
   */
  it("clears the guard once placed, and never stamps it while fading", async () => {
    // The unplaced WINDOW itself (between the show state flip and the
    // pre-paint placement) spans only microtasks and is unobservable in
    // happy-dom — the pre-paint placement and the two-condition gate are
    // pinned structurally in the source-contract tests above. What IS
    // observable here: the guard clears on placement, the exit keeps the
    // node visible (fade-out plays), and a re-show lands clean again.
    const { container } = mount({ text: "hover tip", delay: 0 });
    enter(container);
    await settle();
    const p = popup();
    expect(p.className).not.toContain("hk-tooltip-unplaced");
    expect(p.className).toContain("hk-tooltip-visible");

    // The guard rides only an ACTIVE bubble (visible && !placed): hiding
    // keeps the node visible so the 0.2s fade-out can play — the same
    // flush that drops the ring must NOT stamp the guard (that would cut
    // the exit to an instant vanish, the 2026-12-16 adversarial-review
    // regression). Assert right after the hide flush: the ring drops and
    // the guard must NOT appear in its place.
    leave(container);
    await nextTick();
    expect(p.className).not.toContain("hk-tooltip-unplaced");
    expect(p.className).not.toContain("hk-tooltip-visible");
    // A RE-show re-arms (the open path owns the reset; hide() never
    // touches `placed`) and lands clean again. comment-gate-ok: the
    // re-arm itself is pinned structurally by MUT:tooltip-open-reset;
    // this settle block is the gross-breakage canary (its end state is
    // identical under a skipped reset, which happy-dom cannot observe).
    enter(container);
    await settle();
    expect(popup().className).not.toContain("hk-tooltip-unplaced");
    expect(popup().className).toContain("hk-tooltip-visible");
  });

  it("keeps the ring up when a show lands while the bubble is already visible", async () => {
    // A re-entrant show (e.g. a keyboard focusin during the hover
    // display — dispatched here as a second mouseenter for
    // determinism) must NOT re-arm the guard on an on-screen bubble:
    // resetting would stamp visibility:hidden onto the visible ring for
    // a flush (MUT:tooltip-active-show-no-reguard).
    vi.useFakeTimers();
    try {
      const { container } = mount({ text: "hover tip", delay: 0 });
      enter(container);
      // First open settles: guard cleared, ring armed.
      await vi.advanceTimersByTimeAsync(0);
      await nextTick();
      await nextTick();
      const p = popup();
      expect(p.className).toContain("hk-tooltip-visible");
      expect(p.className).not.toContain("hk-tooltip-unplaced");
      // The re-entrant show: the ring stays up through every flush, and
      // the guard never appears. The timer advance is deliberately
      // SYNCHRONOUS: the async variant drains the microtask queue —
      // including the placement pass — before the next assertion could
      // look, and the unplaced window this pin exists for would be
      // skipped (the structural pin above still catches the revert, but
      // this behavioral half must bite on its own: the async form let
      // the mutation survive (the window was drained before any
      // assertion looked), and the synchronous advance is what makes it
      // red - MUT:tooltip-active-show-no-reguard.
      enter(container);
      vi.advanceTimersByTime(0);
      await nextTick();
      expect(p.className).not.toContain("hk-tooltip-unplaced");
      expect(p.className).toContain("hk-tooltip-visible");
      await nextTick();
      await nextTick();
      expect(p.className).not.toContain("hk-tooltip-unplaced");
      expect(p.className).toContain("hk-tooltip-visible");
    } finally {
      vi.useRealTimers();
    }
  });

  it("stays silent for a text-less hover trigger (no empty bubble)", async () => {
    const { container } = mount({ text: "", delay: 0 });
    enter(container);
    await settle();
    expect(document.querySelector(".hk-tooltip-popup")).toBeNull();
  });
});

// ── Position tracking budget (S2) ──────────────────────────────────────
// The bubble used to hold a permanent per-frame loop while visible: two
// getBoundingClientRect reads plus the computed-style zoom lookup, 60 times
// a second, whether or not anything had moved. Geometry now rides explicit
// signals (ResizeObserver on trigger + popup, scroll / resize / wheel), and
// the frame sampler that catches un-evented motion retires on its own once
// the trigger holds still.
describe("HkTooltip position tracking budget", () => {
  it("observes the trigger and the popup through a ResizeObserver", async () => {
    const observe = vi.spyOn(ResizeObserver.prototype, "observe");
    const disconnect = vi.spyOn(ResizeObserver.prototype, "disconnect");
    try {
      const { app, container } = mount({ text: "observed", delay: 0 });
      enter(container);
      await settle();
      const trigger = wrapper(container);
      expect(observe.mock.calls.some(([el]) => el === trigger)).toBe(true);
      // The bubble's own box reflows when its text lands; that is a
      // geometry change too.
      expect(observe.mock.calls.some(([el]) => el === popup())).toBe(true);
      // Observers outlive a hide (re-shows must not churn them) but never
      // the component.
      leave(container);
      await nextTick();
      expect(disconnect).not.toHaveBeenCalled();
      app.unmount();
      expect(disconnect).toHaveBeenCalled();
    } finally {
      observe.mockRestore();
      disconnect.mockRestore();
    }
  });

  it("retires the frame sampler at rest and re-arms on a signal", async () => {
    const { container } = mount({ text: "resting", delay: 0, placement: "bottom" });
    const anchor = wrapper(container);
    let top = 100;
    let rectReads = 0;
    anchor.getBoundingClientRect = () => {
      rectReads += 1;
      return {
        x: 200, y: top, left: 200, top, right: 280, bottom: top + 40,
        width: 80, height: 40, toJSON: () => ({}),
      } as DOMRect;
    };
    enter(container);
    await settle();
    expect(popup().style.top).toBe("148px");

    // Past the quiet window the loop is gone: nothing measures the trigger,
    // frame after frame, for a bubble that is simply sitting there.
    await new Promise((r) => setTimeout(r, 240));
    const parked = rectReads;
    await new Promise((r) => setTimeout(r, 120));
    expect(rectReads).toBe(parked);

    // …and the signals bring it straight back, on the event's own turn (no
    // waiting for the next frame): a scrolled container, then a wheel-pan.
    top = 130;
    document.dispatchEvent(new Event("scroll"));
    expect(popup().style.top).toBe("178px"); // 130 + 40 + 8
    top = 160;
    window.dispatchEvent(new Event("wheel"));
    expect(popup().style.top).toBe("208px");

    leave(container);
    await nextTick();
    expect(popup().className).not.toContain("hk-tooltip-visible");
  });

  it("stops measuring the trigger once the bubble is hidden", async () => {
    const { container } = mount({ text: "gone", delay: 0 });
    const anchor = wrapper(container);
    let rectReads = 0;
    anchor.getBoundingClientRect = () => {
      rectReads += 1;
      return {
        x: 0, y: 0, left: 0, top: 0, right: 10, bottom: 10,
        width: 10, height: 10, toJSON: () => ({}),
      } as DOMRect;
    };
    enter(container);
    await settle();
    leave(container);
    await nextTick();
    const parked = rectReads;
    // A scroll with the bubble down must not measure (or place) anything.
    document.dispatchEvent(new Event("scroll"));
    await new Promise((r) => setTimeout(r, 60));
    expect(rectReads).toBe(parked);
    expect(document.querySelector(".hk-tooltip-popup")!.className).not.toContain(
      "hk-tooltip-visible",
    );
  });
});
