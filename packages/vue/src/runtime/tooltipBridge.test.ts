import { afterEach, describe, expect, it, vi } from "vitest";

const positionSpy = vi.hoisted(() => vi.fn());

vi.mock("./tooltipPosition", () => ({
  applyTooltipPosition: positionSpy,
}));

import { TOP_ROOT_SELECTOR, ensureTopRoot } from "../overlay/topRoot";
import { installHkTooltipBridge, type HkTooltipBridgeOptions } from "./tooltipBridge";
import { usePopupManager } from "./usePopupManager";
import { CHROME_OWNER_ATTR } from "./windowChrome";

/**
 * installHkTooltipBridge contract tests:
 * - engage: hovering/focusing a [title] element REMOVES the attribute
 *   (native tooltip cannot appear), stashes it in data-hk-title, and
 *   shows the shared `.hk-tooltip-popup` after the delay with the text
 *   + aria-describedby on the trigger
 * - disengage: the title attribute is restored exactly when WE removed
 *   it; fresher writers (host re-set, HkPopover's `title=""` blanking,
 *   Vue undefined-removal) always win
 * - escape hatches: empty titles, [data-hk-tooltip-native], elements
 *   inside an HkTooltip wrapper — never engage; a pointerover with
 *   pointerType "touch" never engages either (the touch hint bar in
 *   runtime/touchHint.ts owns touch pointers)
 * - pointerdown hides but stays engaged; scroll/resize and Esc disengage
 * - the popup mounts inside #hk-overlay-root (same home as the component
 *   tooltip's teleported popup) — at body level its in-root ordinal z
 *   would land under the root's document-space elevation and every
 *   overlay-hosted surface (the filter panel popover) clipped it
 * - idempotent install per document; uninstall tears everything down
 */

const manager = usePopupManager();

function install(options: HkTooltipBridgeOptions = {}) {
  const uninstall = installHkTooltipBridge(options);
  uninstalls.push(uninstall);
  return uninstall;
}

const uninstalls: Array<() => void> = [];

function trigger(title: string): HTMLElement {
  const el = document.createElement("button");
  el.setAttribute("title", title);
  el.textContent = "probe";
  document.body.appendChild(el);
  return el;
}

function hover(el: Element) {
  el.dispatchEvent(new MouseEvent("pointerover", { bubbles: true }));
}

function unhover(el: Element) {
  el.dispatchEvent(new MouseEvent("pointerout", { bubbles: true }));
}

function bridgePopup(): HTMLElement | null {
  return document.querySelector<HTMLElement>(".hk-tooltip-popup.hk-tooltip-bridge");
}

afterEach(() => {
  vi.useRealTimers();
  document.documentElement.removeAttribute(CHROME_OWNER_ATTR);
  document.documentElement.style.removeProperty("--hk-chrome-band-inset");
  vi.restoreAllMocks();
  positionSpy.mockClear();
  for (const u of uninstalls.splice(0)) u();
  for (const entry of [...manager.registry.value.values()]) {
    manager.unregister(entry.id);
  }
  document.querySelectorAll(".hk-tooltip-popup").forEach((el) => el.remove());
  document.querySelectorAll<HTMLElement>("[data-hk-title]").forEach((el) => {
    delete el.dataset.hkTitle;
  });
});

describe("installHkTooltipBridge", () => {
  it("engages on hover: removes the title, shows the popup after the delay", () => {
    vi.useFakeTimers();
    install({ delay: 300 });
    const el = trigger("Hello world");
    hover(el);
    expect(el.hasAttribute("title")).toBe(false);
    expect(el.dataset.hkTitle).toBe("Hello world");
    expect(bridgePopup()?.classList.contains("hk-tooltip-visible")).toBe(false);
    vi.advanceTimersByTime(300);
    const popup = bridgePopup()!;
    expect(popup.classList.contains("hk-tooltip-visible")).toBe(true);
    expect(popup.querySelector(".hk-tooltip-content")?.textContent).toBe("Hello world");
    expect(el.getAttribute("aria-describedby")).toBe(popup.id);
  });

  it("restores the title and hides the popup on leave", () => {
    vi.useFakeTimers();
    install();
    const el = trigger("Back soon");
    hover(el);
    vi.advanceTimersByTime(300);
    unhover(el);
    expect(el.getAttribute("title")).toBe("Back soon");
    expect(el.hasAttribute("aria-describedby")).toBe(false);
    expect(el.dataset.hkTitle).toBeUndefined();
    expect(bridgePopup()?.classList.contains("hk-tooltip-visible")).toBe(false);
  });

  it("cancels a pending show when the pointer leaves before the delay", () => {
    vi.useFakeTimers();
    install();
    const el = trigger("Never shown");
    hover(el);
    unhover(el);
    vi.advanceTimersByTime(1000);
    expect(bridgePopup()?.classList.contains("hk-tooltip-visible")).toBe(false);
    expect(el.getAttribute("title")).toBe("Never shown");
  });

  it("engages on keyboard focus too and disengages on blur", () => {
    vi.useFakeTimers();
    install();
    const el = trigger("Focused");
    // A real focus: the element becomes the active element, which is what
    // :focus-visible keys on (this environment dispatches focusin from
    // focus() itself; the explicit event is the modelled bubble).
    el.focus();
    el.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    vi.advanceTimersByTime(300);
    expect(bridgePopup()?.classList.contains("hk-tooltip-visible")).toBe(true);
    el.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    expect(el.getAttribute("title")).toBe("Focused");
    expect(bridgePopup()?.classList.contains("hk-tooltip-visible")).toBe(false);
  });

  it("never engages on empty titles, native escape hatches or HkTooltip-managed triggers", () => {
    vi.useFakeTimers();
    install();
    const blank = trigger("");
    hover(blank);
    expect(blank.hasAttribute("title")).toBe(true);
    const native = trigger("Native");
    native.setAttribute("data-hk-tooltip-native", "");
    hover(native);
    expect(native.getAttribute("title")).toBe("Native");
    const wrapped = trigger("Managed");
    const wrapper = document.createElement("span");
    wrapper.className = "hk-tooltip-wrapper";
    wrapper.appendChild(wrapped);
    document.body.appendChild(wrapper);
    hover(wrapped);
    expect(wrapped.getAttribute("title")).toBe("Managed");
    vi.advanceTimersByTime(1000);
    expect(bridgePopup()?.classList.contains("hk-tooltip-visible")).toBe(false);
  });

  it("never focus-engages after a touch pointer (per-modality strategy)", () => {
    // 2026-11-15 field report: tapping a title-carrying button focused
    // it, and the focus path — unmodality-gated — stuck the gray popup
    // on screen with nothing on a touch page ever blurring it. The
    // strategy split: touch taps own titles via the hint bar; the
    // focus path engages only after a mouse/pen pointer.
    vi.useFakeTimers();
    install();
    const el = trigger("Touch focused");
    el.dispatchEvent(
      new PointerEvent("pointerover", { pointerType: "touch", bubbles: true }),
    );
    el.dispatchEvent(
      new PointerEvent("pointerdown", { pointerType: "touch", bubbles: true }),
    );
    el.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(el.hasAttribute("title")).toBe(true);
    vi.advanceTimersByTime(1000);
    expect(bridgePopup()?.classList.contains("hk-tooltip-visible")).toBe(false);
  });

  it("a touch pointerdown fully disconnects a stale mouse hold", () => {
    vi.useFakeTimers();
    install();
    const el = trigger("Stale hold");
    hover(el);
    vi.advanceTimersByTime(400);
    expect(el.hasAttribute("title")).toBe(false);
    // Modality switch: the finger tap must RESTORE the title (the
    // hide-only mouse path would leave the attribute stripped while the
    // pointer rests — the touch hint bar reads title ?? data-hk-title,
    // but view-source/AT expect the real attribute back).
    el.dispatchEvent(
      new PointerEvent("pointerdown", { pointerType: "touch", bubbles: true }),
    );
    expect(el.hasAttribute("title")).toBe(true);
    expect(bridgePopup()?.classList.contains("hk-tooltip-visible")).toBe(false);
    // The described-by relationship drops with the popup: a dangling
    // aria-describedby to a hidden node would be announced by AT with
    // no visible source (round-2 review, PR #1338).
    expect(el.hasAttribute("aria-describedby")).toBe(false);
  });

  it("typing restores the keyboard modality after a finger tap (sticky-modality pin)", () => {
    vi.useFakeTimers();
    install();
    const el = trigger("Hybrid keyboard");
    el.dispatchEvent(
      new PointerEvent("pointerover", { pointerType: "touch", bubbles: true }),
    );
    el.dispatchEvent(
      new PointerEvent("pointerdown", { pointerType: "touch", bubbles: true }),
    );
    el.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(el.hasAttribute("title")).toBe(true);
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    el.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    el.focus();
    el.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(el.hasAttribute("title")).toBe(false);
    vi.advanceTimersByTime(400);
    expect(bridgePopup()?.classList.contains("hk-tooltip-visible")).toBe(true);
  });

  it("never engages for a caret a window seated after a pointer gesture", () => {
    // The browser's real shape for "a script seated this caret after a
    // pointer gesture" (a mouse-opened window focusing a title-carrying
    // control): focus is HERE, :focus-visible is false. happy-dom
    // equates the pseudo-class with "is the active element", so the
    // pseudo-class is what gets modelled — installed BEFORE focus(), which
    // this environment dispatches focusin from. MUT:bridge-focus-visible —
    // dropping the gate in the bridge's focusin handler turns this red.
    vi.useFakeTimers();
    install();
    const el = trigger("Seated");
    const nativeMatches = el.matches.bind(el);
    const spy = vi
      .spyOn(el, "matches")
      .mockImplementation((selector: string) =>
        selector === ":focus-visible" ? false : nativeMatches(selector),
      );
    el.focus();
    el.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    spy.mockRestore();
    // The title was never even taken.
    expect(el.getAttribute("title")).toBe("Seated");
    vi.advanceTimersByTime(1000);
    expect(bridgePopup()?.classList.contains("hk-tooltip-visible")).toBe(false);
  });

  it("keeps a focus hold through a pointerover on the trigger's own child", () => {
    // MUT:bridge-yield-containment — the yield's containment test is a
    // CONTAINMENT test, not an identity test: the wave of pointerover a
    // real hover emits while crossing the trigger's own label must not
    // retire the hold (contains → === turns this red).
    vi.useFakeTimers();
    install();
    const el = trigger("Child hold");
    const child = document.createElement("span");
    el.appendChild(child);
    el.focus();
    el.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    vi.advanceTimersByTime(300);
    expect(bridgePopup()?.classList.contains("hk-tooltip-visible")).toBe(true);
    child.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    expect(el.hasAttribute("title")).toBe(false);
    expect(bridgePopup()?.classList.contains("hk-tooltip-visible")).toBe(true);
  });

  it("retires a focus-shown hold on the next pointer movement elsewhere", () => {
    // MUT:bridge-pointer-yield — dropping the yield branch from the
    // pointerover handler leaves the popup up here (the caret never left
    // the trigger, so no focusout / pointerout is coming).
    vi.useFakeTimers();
    install();
    const el = trigger("Focus hold");
    el.focus();
    el.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    vi.advanceTimersByTime(300);
    expect(bridgePopup()?.classList.contains("hk-tooltip-visible")).toBe(true);

    const elsewhere = document.createElement("div");
    document.body.appendChild(elsewhere);
    hover(elsewhere);
    expect(el.getAttribute("title")).toBe("Focus hold");
    expect(bridgePopup()?.classList.contains("hk-tooltip-visible")).toBe(false);
    // …and a hover hold is NOT yield-prone: it is pointerout's to retire,
    // so foreign pointer motion alone leaves it up.
    const held = trigger("Hover hold");
    hover(held);
    vi.advanceTimersByTime(300);
    hover(elsewhere);
    expect(bridgePopup()?.classList.contains("hk-tooltip-visible")).toBe(true);
  });

  it("never engages a touch pointerover (the touch hint bar owns touch)", () => {
    vi.useFakeTimers();
    install();
    const el = trigger("Touch owned");
    el.dispatchEvent(
      new PointerEvent("pointerover", { pointerType: "touch", bubbles: true }),
    );
    // Title untouched: engaging here would strip the attribute for an
    // anchored popup the touch mode never shows, and break the touch
    // bar's own title/data-hk-title fallback chain.
    expect(el.hasAttribute("title")).toBe(true);
    vi.advanceTimersByTime(1000);
    expect(bridgePopup()?.classList.contains("hk-tooltip-visible")).toBe(false);
  });

  it("honors the exclude option", () => {
    vi.useFakeTimers();
    install({ exclude: ".quiet" });
    const el = trigger("Excluded");
    el.className = "quiet";
    hover(el);
    expect(el.getAttribute("title")).toBe("Excluded");
  });

  it("never restores over a fresher writer while engaged", () => {
    vi.useFakeTimers();
    install();
    const el = trigger("Old");
    hover(el);
    // The host (or a Vue binding) re-set the title mid-hover.
    el.setAttribute("title", "New");
    unhover(el);
    expect(el.getAttribute("title")).toBe("New");
  });

  it("leaves a blanked title alone (HkPopover open-state suppression)", () => {
    vi.useFakeTimers();
    install();
    const el = trigger("Suppressed");
    hover(el);
    // HkPopover blanks titles via `title=""` while a popover is open.
    el.setAttribute("title", "");
    unhover(el);
    expect(el.getAttribute("title")).toBe("");
  });

  it("hides on pointerdown but stays engaged until the pointer leaves", () => {
    vi.useFakeTimers();
    install();
    const el = trigger("Stays");
    hover(el);
    vi.advanceTimersByTime(300);
    el.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    expect(bridgePopup()?.classList.contains("hk-tooltip-visible")).toBe(false);
    expect(el.hasAttribute("title")).toBe(false); // still engaged — no native flash
    unhover(el);
    expect(el.getAttribute("title")).toBe("Stays");
  });

  it("disengages on Escape", () => {
    vi.useFakeTimers();
    install();
    const el = trigger("Escaped");
    hover(el);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(el.getAttribute("title")).toBe("Escaped");
  });

  it("disengages on scroll and resize (restores the title, drops the hold)", () => {
    vi.useFakeTimers();
    install();
    const el = trigger("Scrolled");
    hover(el);
    document.dispatchEvent(new Event("scroll"));
    expect(el.getAttribute("title")).toBe("Scrolled");
    expect(bridgePopup()?.classList.contains("hk-tooltip-visible")).toBe(false);
    hover(el);
    window.dispatchEvent(new Event("resize"));
    expect(el.getAttribute("title")).toBe("Scrolled");
  });

  it("mounts the popup inside the overlay root", () => {
    install();
    const root = document.querySelector("#hk-overlay-root");
    expect(root).not.toBeNull();
    expect(bridgePopup()?.parentElement).toBe(root);
  });

  it("is idempotent per document and uninstallable", () => {
    vi.useFakeTimers();
    install();
    const second = installHkTooltipBridge();
    // The duplicate install reuses the first bridge: still one popup.
    expect(document.querySelectorAll(".hk-tooltip-bridge").length).toBe(1);
    second();
    const el = trigger("After uninstall");
    hover(el);
    expect(el.getAttribute("title")).toBe("After uninstall");
  });
});


/**
 * The caption-band avoidance (2026-11-12 user direction): a bridge
 * tooltip never pins over the host caption strip by default — the popup
 * frame floors at band + 4px (popupBounds), so a caption-hugging trigger
 * flips below the strip instead. The EXEMPTION is explicit: the
 * data-hk-tooltip-band-overlap marker on the trigger (HkTitleBar's own
 * buttons) or the install-level allowBandOverlap option puts the bubble
 * back over the strip.
 */

describe("tooltipBridge caption-band avoidance", () => {
  function bandTrigger(title: string, marker?: string): HTMLElement {
    const el = trigger(title);
    if (marker !== undefined) el.setAttribute("data-hk-tooltip-band-overlap", marker);
    return el;
  }

  function claimBand(): void {
    document.documentElement.setAttribute(CHROME_OWNER_ATTR, "app");
    document.documentElement.style.setProperty("--hk-chrome-band-inset", "48px");
    vi.spyOn(window, "getComputedStyle").mockReturnValue({
      getPropertyValue: (name: string) =>
        name === "--hk-chrome-band-inset" ? "48px" : "",
    } as never);
  }

  it("places an unmarked trigger with the band-overlap avoidance default", () => {
    vi.useFakeTimers();
    claimBand();
    install({ delay: 0 });
    const el = bandTrigger("Band test");
    hover(el);
    vi.advanceTimersByTime(0);
    // The placement pass ran with NO exemption: the frame is the
    // chrome-band-floored viewport (band + 4px, popupBounds) and the
    // bubble lands below the strip.
    expect(positionSpy).toHaveBeenCalledTimes(1);
    expect(positionSpy.mock.calls[0]?.[3]).toBeUndefined();
    expect(positionSpy.mock.calls[0]?.[4]).toEqual({ allowBandOverlap: false });
  });

  it("lets a marked trigger pin over the strip (the explicit exemption)", () => {
    vi.useFakeTimers();
    claimBand();
    install({ delay: 0 });
    const el = bandTrigger("Band test", "true");
    hover(el);
    vi.advanceTimersByTime(0);
    // The marker opts the trigger IN: the placement pass drops to the
    // raw-window frame and may cover the strip.
    expect(positionSpy.mock.calls[0]?.[4]).toEqual({ allowBandOverlap: true });
  });

  it("honors an explicit marker false over an overlap-by-default install", () => {
    vi.useFakeTimers();
    claimBand();
    install({ delay: 0, allowBandOverlap: true });
    const el = bandTrigger("Band test", "false");
    hover(el);
    vi.advanceTimersByTime(0);
    // The per-trigger marker wins BOTH ways: an explicit "false" keeps
    // the avoidance even on an overlap-by-default install.
    expect(positionSpy.mock.calls[0]?.[4]).toEqual({ allowBandOverlap: false });
  });

  it("carries the install-level exemption to unmarked triggers", () => {
    vi.useFakeTimers();
    claimBand();
    install({ delay: 0, allowBandOverlap: true });
    const el = bandTrigger("Band test");
    hover(el);
    vi.advanceTimersByTime(0);
    expect(positionSpy.mock.calls[0]?.[4]).toEqual({ allowBandOverlap: true });
  });

  it("lets a marked ANCESTOR band govern every trigger inside it", () => {
    // 2026-11-17: a host that draws its own caption band declares the
    // exemption ONCE on the band row; every button inside inherits it
    // (the chest header case — one native-gated marker instead of a
    // per-button attribute on each icon button).
    vi.useFakeTimers();
    claimBand();
    install({ delay: 0 });
    const band = document.createElement("div");
    band.setAttribute("data-hk-tooltip-band-overlap", "true");
    document.body.appendChild(band);
    const el = trigger("Band test");
    band.appendChild(el);
    hover(el);
    vi.advanceTimersByTime(0);
    expect(positionSpy.mock.calls[0]?.[4]).toEqual({ allowBandOverlap: true });
  });

  it("keeps a descendant's explicit false over its marked ancestor", () => {
    vi.useFakeTimers();
    claimBand();
    install({ delay: 0 });
    const band = document.createElement("div");
    band.setAttribute("data-hk-tooltip-band-overlap", "true");
    document.body.appendChild(band);
    const el = trigger("Band test");
    el.setAttribute("data-hk-tooltip-band-overlap", "false");
    band.appendChild(el);
    hover(el);
    vi.advanceTimersByTime(0);
    expect(positionSpy.mock.calls[0]?.[4]).toEqual({ allowBandOverlap: false });
  });

  it("joins the above-titlebar root for a trigger INSIDE that layer", () => {
    // Round-1 verification finding (2026-11-17): a title on a row of the
    // notification panel (or any caption-menu entry) must share its
    // parent surface's root — a bubble parked in the overlay root would
    // be painted under the panel it annotates.
    vi.useFakeTimers();
    claimBand();
    install({ delay: 0 });
    const root = ensureTopRoot();
    expect(root).not.toBeNull();
    const el = trigger("Row title");
    root!.appendChild(el);
    hover(el);
    vi.advanceTimersByTime(0);
    expect(positionSpy.mock.calls[0]?.[4]).toEqual({ allowBandOverlap: true });
    const popup = bridgePopup();
    expect(popup).not.toBeNull();
    expect(popup!.closest(TOP_ROOT_SELECTOR)).toBe(root);
  });

  it("relocates an exempted bubble above the titlebar only while it shows", () => {
    // The exemption is not just geometry: a bubble allowed to pin over
    // the strip must PAINT over it, so the shared popup moves to the
    // above-titlebar root for the show and returns on hide.
    vi.useFakeTimers();
    claimBand();
    install({ delay: 0 });
    const el = bandTrigger("Band test", "true");
    hover(el);
    vi.advanceTimersByTime(0);
    const popup = bridgePopup();
    expect(popup).not.toBeNull();
    expect(popup!.closest("#hk-top-root")).not.toBeNull();
    unhover(el);
    expect(popup!.closest("#hk-overlay-root")).not.toBeNull();
    expect(popup!.closest("#hk-top-root")).toBeNull();
  });
});
