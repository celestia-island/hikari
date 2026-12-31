import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, nextTick, reactive, type DefineComponent } from "vue";

import {
  CONTENT_GUTTER_FORMULA_CSS,
  CONTENT_GUTTER_LEGACY_STORAGE_KEY,
  CONTENT_GUTTER_STORAGE_KEY,
} from "./contentGutter";
import { HkAdminShell } from "./HkAdminShell";
import { HkFaceShell } from "./HkFaceShell";

/**
 * HkFaceShell — the responsive, drag-adjustable content gutters
 * (2026-12-28 user direction). What this file pins:
 *
 * 1. The DEFAULT shell (no `contentPadding`) renders the responsive
 *    formula through the two gutter variables and mounts ONE rail and
 *    ONE glow strip per side; an explicit `contentPadding` is the
 *    host's verdict — verbatim padding, NO chrome.
 * 2. The drag: pointerdown + MOVE + release drives the live variable and
 *    commits to the theme storage; a release WITHOUT a move (a plain
 *    click, a cancelled pointer) commits nothing (the adv lane's false
 *    endGutterDrag contract); a move with no button held (capture lost,
 *    release landed off the rail) ENDS the drag instead of resizing from
 *    a hover; a second pointer never steals the first drag (MUT:gutter-single-owner).
 * 3. The gutters are symmetric: ONE shared width drives BOTH sides, so a
 *    drag, keyboard step or reset on either rail moves both together.
 * 4. The inner glow (HkEdgeGlow) and the rail handles light as a MIRRORED
 *    PAIR: hovering, keyboard focus-visible on, or dragging EITHER rail
 *    lights both sides together (2026-12-31 user direction), and a drag
 *    moves both rails in step.
 * 5. Phones and stage faces carry no chrome; a face flipped INTO the
 *    adjustable document shape hydrates the saved shared width, and a flip
 *    OUT disarms the in-flight state (both real host behaviors).
 * 6. SSR parity: the server HTML carries NO rails (the mounted gate),
 *    so the first client pass matches and no aria number can mismatch.
 *
 * happy-dom has no layout engine: `getBoundingClientRect` returns zeros,
 * so a drag at clientX is deterministic against main.left = 0. Pointer
 * capture is not implemented there; the drag handlers treat capture as a
 * progressive enhancement (see the try/catch in the component). The
 * comment-gate-ok: capture-loss behavior is pinned by
 * MUT:gutter-hover-resize; the buttons-less-move contract is the drag
 * rule the handlers enforce.
 * breakpoint composable only hears resize events fired after its setup,
 * so every width-sensitive mount sets the width AGAIN after mount (the
 * HkAdminShell suite's same idiom). Drags dispatch `buttons: 1` on their
 * moves: a held button is the drag contract the component enforces.
 * comment-gate-ok: the mid-drag round-trip assertions (remounted
 * aria-valuenow = committed width; storage untouched) ARE the pin.
 */

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

const setWidth = (w: number) => {
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    writable: true,
    value: w,
  });
  window.dispatchEvent(new Event("resize"));
};

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  setWidth(1024);
  localStorage.clear();
});

/** PointerEvent is missing on some engines the suite runs on; a MouseEvent
 *  with the same init drives the handlers identically. */
type PointerCtor = new (
  type: string,
  init?: { button?: number; clientX?: number; pointerId?: number; buttons?: number },
) => PointerEvent;
const pointerCtor = (): PointerCtor =>
  (typeof window.PointerEvent !== "undefined"
    ? window.PointerEvent
    : window.MouseEvent) as unknown as PointerCtor;

type ShellComponent = typeof HkFaceShell | typeof HkAdminShell;

async function mountShell(
  props: Record<string, unknown> = {},
  width?: number,
  Shell: ShellComponent = HkFaceShell,
) {
  if (width !== undefined) setWidth(width);
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({
    render: () =>
      h(
        Shell as unknown as DefineComponent,
        { navTitle: "Navigation", ...props } as never,
        {
          header: () => null,
          sidebar: () => h("nav", null, "NAV"),
          content: () => h("main", null, "CONTENT"),
        } as never,
      ),
  });
  app.mount(container);
  mounts.push({ app, container });
  // The mounted instance's breakpoint composable hears THIS one.
  if (width !== undefined) {
    setWidth(width);
    await nextTick();
  }
  return container;
}

const railOf = (c: HTMLElement, side: string) =>
  c.querySelector<HTMLElement>(".s-content-gutter-rail[data-side='" + side + "']");
const fxOf = (c: HTMLElement, side: string) =>
  c.querySelector<HTMLElement>(".s-content-gutter-fx[data-side='" + side + "']");
const mainOf = (c: HTMLElement) => c.querySelector<HTMLElement>(".s-admin-shell-main")!;
/** The padded wrapper: descend through the fallback dock scope
 *  (display: contents) the way HkAdminShell.test's paddingInner does. */
const paddedOf = (c: HTMLElement) => {
  const viewport = c.querySelector<HTMLElement>(".hk-scroll-container-viewport")!;
  let inner = viewport.firstElementChild as HTMLElement;
  if (inner.classList.contains("hk-scroll-progress-dock-scope")) {
    inner = inner.firstElementChild as HTMLElement;
  }
  return inner;
};

describe("HkFaceShell content gutters", () => {
  it("the default shell renders the responsive formula and one rail + glow strip per side", async () => {
    const c = await mountShell({}, 1024);
    // The wrapper's padding is authored with var()/clamp() fallbacks —
    // happy-dom drops such a declaration whole, so the DOM side of the
    // contract is the MAIN region's variables (below) and the exact
    // string is unit-pinned on the pure helper.
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe(CONTENT_GUTTER_FORMULA_CSS);
    expect(railOf(c, "left"), "a left rail").toBeTruthy();
    expect(railOf(c, "right"), "a right rail").toBeTruthy();
    expect(fxOf(c, "left")).toBeTruthy();
    expect(fxOf(c, "right")).toBeTruthy();
    // The rails are separators with a live value, named PER SIDE.
    const left = railOf(c, "left")!;
    const right = railOf(c, "right")!;
    expect(left.getAttribute("role")).toBe("separator");
    expect(left.getAttribute("aria-orientation")).toBe("vertical");
    expect(Number(left.getAttribute("aria-valuemin"))).toBe(16);
    expect(Number(left.getAttribute("aria-valuemax"))).toBe(102); // 10vw of 1024
    const leftLabel = left.getAttribute("aria-label") ?? "";
    const rightLabel = right.getAttribute("aria-label") ?? "";
    expect(leftLabel.length, "the left rail is named").toBeGreaterThan(0);
    expect(rightLabel.length, "the right rail is named").toBeGreaterThan(0);
    expect(leftLabel).not.toBe(rightLabel); // no side-blind shared name
    // The value carries its unit for assistive tech (a whole-px number,
    // not the formula string — valuetext speaks to the OPERATOR).
    expect(left.getAttribute("aria-valuetext")).toMatch(/^\d+px$/);
    expect(right.getAttribute("aria-valuetext")).toMatch(/^\d+px$/);
    // The main region publishes the two variables the readers resolve.
    const main = mainOf(c);
    expect(main.style.getPropertyValue("--s-content-gutter-l")).toBe(CONTENT_GUTTER_FORMULA_CSS);
    expect(main.style.getPropertyValue("--s-content-gutter-r")).toBe(CONTENT_GUTTER_FORMULA_CSS);
  });

  it("an explicit contentPadding is the host's verdict: verbatim padding, no chrome", async () => {
    const c = await mountShell({ contentPadding: "2rem" }, 1024);
    expect(paddedOf(c).style.padding).toBe("2rem");
    expect(railOf(c, "left")).toBeNull();
    expect(railOf(c, "right")).toBeNull();
    expect(fxOf(c, "left")).toBeNull();
  });

  it("contentPaddingAdjustable=false strips the chrome but keeps the responsive padding", async () => {
    const c = await mountShell({ contentPaddingAdjustable: false }, 1024);
    // No variables published either — the wrapper's fallback formula is
    // what resolves (and happy-dom drops that declaration, so the pin is
    // the ABSENCE of the published vars plus the absent chrome).
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe("");
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe("");
    expect(railOf(c, "left")).toBeNull();
    expect(railOf(c, "right")).toBeNull();
  });

  it("a stage face carries no gutter chrome even on the default", async () => {
    const c = await mountShell({ contentMode: "stage" }, 1024);
    expect(railOf(c, "left")).toBeNull();
    expect(fxOf(c, "left")).toBeNull();
  });

  it("a phone never publishes the gutter variables — saved values included (M13 pin)", async () => {
    // The mutation-hygiene hole the mut lane reported: rails/fx absence on
    // a phone IS pinned, but the PUBLISHED variables were not — dropping
    // the isDesktop gate from mainGutterStyle left 25/25 green while a
    // phone with a saved desktop value would resolve the manual width.
    localStorage.setItem(CONTENT_GUTTER_STORAGE_KEY, JSON.stringify({ width: 96 }));
    const c = await mountShell({ contentBleedOnMobile: false }, 390);
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe("");
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe("");
    expect(railOf(c, "left")).toBeNull();
  });

  it("a phone carries no rails; the bleed opt-in drops the side gutters with them", async () => {
    const c = await mountShell({ contentBleedOnMobile: true }, 390);
    expect(railOf(c, "left")).toBeNull();
    expect(railOf(c, "right")).toBeNull();
    expect(fxOf(c, "left")).toBeNull();
    // happy-dom mangles the parseable bleed shorthand on re-serialization,
    // so the loose form pins the drop: no variable references survive.
    const paddedStyle = paddedOf(c).getAttribute("style") ?? "";
    expect(paddedStyle).toContain("0px");
    expect(paddedStyle).not.toContain("var(--s-content-gutter");
  });

  it("a drag drives the live variable, then commits it to storage on release", async () => {
    const c = await mountShell({}, 2000);
    const left = railOf(c, "left")!;
    const main = mainOf(c);
    const PE = pointerCtor();
    left.dispatchEvent(new PE("pointerdown", { button: 0, clientX: 60, pointerId: 1, buttons: 1 }));
    await nextTick();
    // happy-dom reports zero rects, so main.left = 0: the live value IS 60.
    // Both sides read the SAME shared value: the right gutter moves with the
    // left one instead of staying at the formula.
    expect(main.style.getPropertyValue("--s-content-gutter-l")).toBe("60px");
    expect(main.style.getPropertyValue("--s-content-gutter-r")).toBe("60px");
    left.dispatchEvent(new PE("pointermove", { clientX: 44, pointerId: 1, buttons: 1 }));
    await nextTick();
    expect(main.style.getPropertyValue("--s-content-gutter-l")).toBe("44px");
    expect(main.style.getPropertyValue("--s-content-gutter-r")).toBe("44px");
    // The committed write happens on RELEASE, not per move.
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBeNull();
    left.dispatchEvent(new PE("pointerup", { button: 0, pointerId: 1 }));
    await nextTick();
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBe(JSON.stringify({ width: 44 }));
    expect(main.style.getPropertyValue("--s-content-gutter-l")).toBe("44px");
    expect(main.style.getPropertyValue("--s-content-gutter-r")).toBe("44px");
    // MUT:gutter-drag-persists — dropping the commit reds the storage pin.
    // MUT:gutter-live-var — not publishing the drag value reds the var pin.
    // MUT:gutter-symmetric-shared — publishing the dragged side only reds
    // the paired right-gutter pin.
  });

  it("a plain click (down + up, no move) is NOT a resize and commits nothing", async () => {
    const c = await mountShell({}, 2000);
    const left = railOf(c, "left")!;
    const PE = pointerCtor();
    left.dispatchEvent(new PE("pointerdown", { button: 0, clientX: 80, pointerId: 1, buttons: 1 }));
    await nextTick();
    left.dispatchEvent(new PE("pointerup", { button: 0, pointerId: 1 }));
    await nextTick();
    // The adv lane probed the old shape persisting {"left":80} here.
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBeNull();
    // The visual width returns to what governed before the click — on both
    // sides.
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe(CONTENT_GUTTER_FORMULA_CSS);
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe(CONTENT_GUTTER_FORMULA_CSS);
    // MUT:gutter-click-commits-nothing — a down+up that pins a width reds.
  });

  it("a pointercancel writes nothing", async () => {
    const c = await mountShell({}, 2000);
    const left = railOf(c, "left")!;
    const PE = pointerCtor();
    left.dispatchEvent(new PE("pointerdown", { button: 0, clientX: 40, pointerId: 1, buttons: 1 }));
    await nextTick();
    left.dispatchEvent(new Event("pointercancel"));
    await nextTick();
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBeNull();
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe(CONTENT_GUTTER_FORMULA_CSS);
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe(CONTENT_GUTTER_FORMULA_CSS);
  });

  it("a move with no button held (capture lost) ends the drag instead of resizing from hover", async () => {
    const c = await mountShell({}, 2000);
    const left = railOf(c, "left")!;
    const main = mainOf(c);
    const PE = pointerCtor();
    left.dispatchEvent(new PE("pointerdown", { button: 0, clientX: 60, pointerId: 1, buttons: 1 }));
    await nextTick();
    expect(main.style.getPropertyValue("--s-content-gutter-l")).toBe("60px");
    expect(main.style.getPropertyValue("--s-content-gutter-r")).toBe("60px");
    // Capture was lost and the release landed elsewhere; the pointer now
    // merely HOVERS the rail (no button held).
    left.dispatchEvent(new PE("pointermove", { clientX: 100, pointerId: 1, buttons: 0 }));
    await nextTick();
    expect(main.style.getPropertyValue("--s-content-gutter-l")).toBe(CONTENT_GUTTER_FORMULA_CSS);
    expect(main.style.getPropertyValue("--s-content-gutter-r")).toBe(CONTENT_GUTTER_FORMULA_CSS);
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBeNull();
    // A subsequent genuine hover-move also resizes nothing.
    left.dispatchEvent(new PE("pointermove", { clientX: 120, pointerId: 1, buttons: 0 }));
    await nextTick();
    expect(main.style.getPropertyValue("--s-content-gutter-l")).toBe(CONTENT_GUTTER_FORMULA_CSS);
    expect(main.style.getPropertyValue("--s-content-gutter-r")).toBe(CONTENT_GUTTER_FORMULA_CSS);
    // MUT:gutter-hover-resize — the missing buttons guard reds both pins.
  });

  it("a second pointer never steals the first drag", async () => {
    const c = await mountShell({}, 2000);
    const left = railOf(c, "left")!;
    const right = railOf(c, "right")!;
    const PE = pointerCtor();
    left.dispatchEvent(new PE("pointerdown", { button: 0, clientX: 60, pointerId: 1, buttons: 1 }));
    await nextTick();
    right.dispatchEvent(new PE("pointerdown", { button: 0, clientX: 0, pointerId: 2, buttons: 1 }));
    await nextTick();
    // pointer 2 was refused: the LEFT drag still owns the state...
    left.dispatchEvent(new PE("pointermove", { clientX: 44, pointerId: 1, buttons: 1 }));
    await nextTick();
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe("44px");
    // MUT:gutter-single-owner — allowing the steal reds the left pin.
    // The seam lane's two holes: a NON-OWNER must neither end nor commit
    // the owner's IN-FLIGHT drag. (a) Its buttons-less HOVER-MOVE over
    // the rail is ignored outright...
    left.dispatchEvent(new PE("pointermove", { clientX: 10, pointerId: 2, buttons: 0 })); // non-owner, SAME rail
    await nextTick();
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe("44px");
    // ...and (b) its RELEASE commits nothing; the owner still owns it.
    // Both non-owner events aim at the OWNER'S OWN rail: the ownership
    // logic only gates same-rail events (a different rail is refused by
    // the side guard before the owner check, in every version), so the
    // pins must attack the path the fix actually added (the mut lane's
    // full pre-seam revert survived the right-rail aiming).
    left.dispatchEvent(new PE("pointermove", { clientX: 10, pointerId: 2, buttons: 0 }));
    left.dispatchEvent(new PE("pointerup", { button: 0, pointerId: 2 }));
    await nextTick();
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe("44px");
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBeNull();
    // The owner finishes normally afterwards.
    left.dispatchEvent(new PE("pointerup", { button: 0, pointerId: 1 }));
    await nextTick();
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBe(JSON.stringify({ width: 44 }));
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe("44px");
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe("44px");
  });

  it("a drag clamps into [16px, min(128px, 10vw)] live — including across a mid-drag resize", async () => {
    // 1200 keeps the shell desktop (>= 1024) while the 10vw share (120)
    // caps below the absolute 128 — the narrow-desktop band.
    const c = await mountShell({}, 1200);
    const left = railOf(c, "left")!;
    const main = mainOf(c);
    const PE = pointerCtor();
    left.dispatchEvent(new PE("pointerdown", { button: 0, clientX: 200, pointerId: 1, buttons: 1 }));
    await nextTick();
    left.dispatchEvent(new PE("pointermove", { clientX: 150, pointerId: 1, buttons: 1 }));
    await nextTick();
    // 10vw of 1200 is 120 — the share caps below the absolute 128.
    expect(main.style.getPropertyValue("--s-content-gutter-l")).toBe("120px");
    expect(main.style.getPropertyValue("--s-content-gutter-r")).toBe("120px");
    // The viewport narrows while the drag is held (still desktop): the
    // LIVE value re-clamps on read — var, aria readout and COMMIT agree
    // (a resize as the last event before release stores the CLAMPED
    // width; committing the raw live value would store the stale 120).
    setWidth(1060);
    await nextTick();
    expect(main.style.getPropertyValue("--s-content-gutter-l")).toBe("106px");
    expect(main.style.getPropertyValue("--s-content-gutter-r")).toBe("106px");
    expect(left.getAttribute("aria-valuenow")).toBe("106");
    expect(railOf(c, "right")!.getAttribute("aria-valuenow")).toBe("106");
    left.dispatchEvent(new PE("pointerup", { button: 0, pointerId: 1 }));
    await nextTick();
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBe(JSON.stringify({ width: 106 }));
    // MUT:gutter-live-reclamp — committing the RAW live value (120)
    // reds this storage pin.
    // The 16px floor bites during the drag too, and a floor drag that
    // releases without a move commits nothing.
    left.dispatchEvent(new PE("pointerdown", { button: 0, clientX: 1, pointerId: 1, buttons: 1 }));
    await nextTick();
    expect(main.style.getPropertyValue("--s-content-gutter-l")).toBe("16px");
    expect(main.style.getPropertyValue("--s-content-gutter-r")).toBe("16px");
    left.dispatchEvent(new PE("pointerup", { button: 0, pointerId: 1 }));
    await nextTick();
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBe(JSON.stringify({ width: 106 }));
  });

  it("a drag on the right rail moves BOTH gutters together", async () => {
    const c = await mountShell({}, 2000);
    const main = mainOf(c);
    main.getBoundingClientRect = () =>
      ({ left: 0, right: 2000, top: 0, bottom: 800, width: 2000, height: 800, x: 0, y: 0 }) as DOMRect;
    const right = railOf(c, "right")!;
    const PE = pointerCtor();
    right.dispatchEvent(new PE("pointerdown", { button: 0, clientX: 1900, pointerId: 1, buttons: 1 }));
    await nextTick();
    // rect.right - clientX = 2000 - 1900 = 100 on the right; the left gutter
    // follows the same shared value instead of staying at the formula.
    expect(main.style.getPropertyValue("--s-content-gutter-r")).toBe("100px");
    expect(main.style.getPropertyValue("--s-content-gutter-l")).toBe("100px");
    right.dispatchEvent(new PE("pointermove", { clientX: 1880, pointerId: 1, buttons: 1 }));
    await nextTick();
    expect(main.style.getPropertyValue("--s-content-gutter-r")).toBe("120px");
    expect(main.style.getPropertyValue("--s-content-gutter-l")).toBe("120px");
    right.dispatchEvent(new PE("pointerup", { button: 0, pointerId: 1 }));
    await nextTick();
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBe(JSON.stringify({ width: 120 }));
    expect(main.style.getPropertyValue("--s-content-gutter-l")).toBe("120px");
  });

  it("a legacy per-side payload migrates to one shared width on hydrate", async () => {
    localStorage.setItem(CONTENT_GUTTER_LEGACY_STORAGE_KEY, JSON.stringify({ left: 96, right: 40 }));
    const c = await mountShell({}, 2000);
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe("96px");
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe("96px");
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBe(JSON.stringify({ width: 96 }));
    expect(localStorage.getItem(CONTENT_GUTTER_LEGACY_STORAGE_KEY)).toBeNull();
  });

  it("a literally-keyed v1 payload migrates — the released key strings are the contract", async () => {
    // Seed the RAW literals an 0.55.648 device has on disk (not the
    // imported constants): renaming either constant must leave this red.
    localStorage.setItem("hikari:face-shell.content-gutters:v1", JSON.stringify({ left: 64 }));
    const c = await mountShell({}, 2000);
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe("64px");
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe("64px");
    expect(localStorage.getItem("hikari:face-shell.content-gutters:v2")).toBe(JSON.stringify({ width: 64 }));
    expect(localStorage.getItem("hikari:face-shell.content-gutters:v1")).toBeNull();
    // MUT:gutter-legacy-key-literal — renaming the legacy constant reds
    // this pin while every constant-mediated test stays green.
  });

  it("the committed value hydrates on the next mount — per-device persistence", async () => {
    localStorage.setItem(CONTENT_GUTTER_STORAGE_KEY, JSON.stringify({ width: 96 }));
    const c = await mountShell({}, 2000);
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe("96px");
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe("96px");
    const left = railOf(c, "left")!;
    const right = railOf(c, "right")!;
    expect(left.getAttribute("aria-valuenow")).toBe("96");
    expect(right.getAttribute("aria-valuenow")).toBe("96");
  });

  it("a stored value still respects the live viewport cap on read", async () => {
    localStorage.setItem(CONTENT_GUTTER_STORAGE_KEY, JSON.stringify({ width: 128 }));
    const c = await mountShell({}, 1200);
    // Saved at a wide screen; 10vw of 1200 is 120 — shrunk without a rewrite,
    // on both sides.
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe("120px");
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe("120px");
  });

  it("double-click resets the shared width on both sides and drops its stored value", async () => {
    localStorage.setItem(CONTENT_GUTTER_STORAGE_KEY, JSON.stringify({ width: 96 }));
    const c = await mountShell({}, 2000);
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe("96px");
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe("96px");
    const left = railOf(c, "left")!;
    left.dispatchEvent(new MouseEvent("dblclick"));
    await nextTick();
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe(CONTENT_GUTTER_FORMULA_CSS);
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe(CONTENT_GUTTER_FORMULA_CSS);
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBeNull();
    // The RIGHT rail's double-click is the same reset: resetting one edge
    // never leaves the other at the old width.
    localStorage.setItem(CONTENT_GUTTER_STORAGE_KEY, JSON.stringify({ width: 40 }));
    const c2 = await mountShell({}, 2000);
    railOf(c2, "right")!.dispatchEvent(new MouseEvent("dblclick"));
    await nextTick();
    expect(mainOf(c2).style.getPropertyValue("--s-content-gutter-l")).toBe(CONTENT_GUTTER_FORMULA_CSS);
    expect(mainOf(c2).style.getPropertyValue("--s-content-gutter-r")).toBe(CONTENT_GUTTER_FORMULA_CSS);
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBeNull();
    // MUT:gutter-dblclick-reset — a no-op reset reds this pin.
  });

  it("the keyboard moves the focused rail and persists (arrows move, Shift steps wider)", async () => {
    const c = await mountShell({}, 2000);
    const left = railOf(c, "left")!;
    left.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
    await nextTick();
    // The formula on a 2000px viewport is 4vw = 80; ArrowRight widens to 88
    // on BOTH sides.
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe("88px");
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe("88px");
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBe(JSON.stringify({ width: 88 }));
    left.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", shiftKey: true }));
    await nextTick();
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe("72px");
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe("72px");
    // The right rail moves the OTHER way with the same key: ArrowRight
    // narrows the shared gutter (72 -> 64), and the left follows.
    const right = railOf(c, "right")!;
    right.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
    await nextTick();
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe("64px");
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe("64px");
    // Non-arrow keys are not resize intents.
    right.dispatchEvent(new KeyboardEvent("keydown", { key: "End" }));
    await nextTick();
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe("64px");
    // Delete/Backspace is the keyboard twin of the double-click reset: it
    // resets the shared width on BOTH sides (the adv lane's residual:
    // keyboard-only operators could never leave the manual override).
    right.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete" }));
    await nextTick();
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe(CONTENT_GUTTER_FORMULA_CSS);
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe(CONTENT_GUTTER_FORMULA_CSS);
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBeNull();
    right.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace" }));
    await nextTick();
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe(CONTENT_GUTTER_FORMULA_CSS);
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe(CONTENT_GUTTER_FORMULA_CSS);
    // MUT:gutter-keyboard-reset — removing the Delete/Backspace branch
    // (the early arrow-only return) reds both reset assertions.
  });

  it("hovering either rail lights the mirrored pair — both rails and both glow strips", async () => {
    const c = await mountShell({}, 2000);
    const left = railOf(c, "left")!;
    const right = railOf(c, "right")!;
    const expectBothLit = () => {
      for (const side of ["left", "right"] as const) {
        expect(railOf(c, side)!.getAttribute("data-lit"), side + " rail lit").toBe("true");
        expect(fxOf(c, side)!.getAttribute("data-lit"), side + " glow lit").toBe("true");
      }
    };
    const expectBothDark = () => {
      for (const side of ["left", "right"] as const) {
        expect(railOf(c, side)!.getAttribute("data-lit"), side + " rail dark").toBeNull();
        expect(fxOf(c, side)!.getAttribute("data-lit"), side + " glow dark").toBeNull();
      }
    };
    left.dispatchEvent(new Event("pointerenter"));
    await nextTick();
    expectBothLit();
    left.dispatchEvent(new Event("pointerleave"));
    await nextTick();
    expectBothDark();
    // The right rail's hover mirrors to the left just the same.
    right.dispatchEvent(new Event("pointerenter"));
    await nextTick();
    expectBothLit();
    right.dispatchEvent(new Event("pointerleave"));
    await nextTick();
    expectBothDark();
    // MUT:gutter-mirror-hover — lighting only the hovered side reds both
    // the opposite-rail rail and glow assertions.
  });

  it("dragging either rail lights the mirrored pair and moves both sides in step", async () => {
    const c = await mountShell({}, 2000);
    const main = mainOf(c);
    main.getBoundingClientRect = () =>
      ({ left: 0, right: 2000, top: 0, bottom: 800, width: 2000, height: 800, x: 0, y: 0 }) as DOMRect;
    const PE = pointerCtor();
    const left = railOf(c, "left")!;
    left.dispatchEvent(new PE("pointerdown", { button: 0, clientX: 60, pointerId: 1, buttons: 1 }));
    await nextTick();
    for (const side of ["left", "right"] as const) {
      expect(railOf(c, side)!.getAttribute("data-lit"), side + " rail lit during drag").toBe("true");
      expect(fxOf(c, side)!.getAttribute("data-lit"), side + " glow lit during drag").toBe("true");
    }
    // Both content gutters carry the same value — the two rails and glow
    // strips resolve the same variables, so they move as one pair.
    expect(main.style.getPropertyValue("--s-content-gutter-l")).toBe("60px");
    expect(main.style.getPropertyValue("--s-content-gutter-r")).toBe("60px");
    left.dispatchEvent(new PE("pointermove", { clientX: 44, pointerId: 1, buttons: 1 }));
    await nextTick();
    expect(main.style.getPropertyValue("--s-content-gutter-l")).toBe("44px");
    expect(main.style.getPropertyValue("--s-content-gutter-r")).toBe("44px");
    left.dispatchEvent(new PE("pointerup", { button: 0, pointerId: 1 }));
    await nextTick();
    for (const side of ["left", "right"] as const) {
      expect(railOf(c, side)!.getAttribute("data-lit")).toBeNull();
      expect(fxOf(c, side)!.getAttribute("data-lit")).toBeNull();
    }
    // The right rail drags the mirrored pair too.
    const right = railOf(c, "right")!;
    right.dispatchEvent(new PE("pointerdown", { button: 0, clientX: 1900, pointerId: 2, buttons: 1 }));
    await nextTick();
    for (const side of ["left", "right"] as const) {
      expect(railOf(c, side)!.getAttribute("data-lit")).toBe("true");
      expect(fxOf(c, side)!.getAttribute("data-lit")).toBe("true");
    }
    expect(main.style.getPropertyValue("--s-content-gutter-l")).toBe("100px");
    expect(main.style.getPropertyValue("--s-content-gutter-r")).toBe("100px");
    right.dispatchEvent(new PE("pointerup", { button: 0, pointerId: 2 }));
    await nextTick();
    // MUT:gutter-mirror-drag — lighting only the dragged side reds the
    // opposite side's data-lit pins; publishing only one variable reds
    // the paired gutter pins.
  });

  it("keyboard focus-visible on either rail lights the mirrored pair; blur clears it", async () => {
    const c = await mountShell({}, 2000);
    const left = railOf(c, "left")!;
    const right = railOf(c, "right")!;
    const expectBothLit = () => {
      for (const side of ["left", "right"] as const) {
        expect(railOf(c, side)!.getAttribute("data-lit"), side + " rail lit").toBe("true");
        expect(fxOf(c, side)!.getAttribute("data-lit"), side + " glow lit").toBe("true");
      }
    };
    const expectBothDark = () => {
      for (const side of ["left", "right"] as const) {
        expect(railOf(c, side)!.getAttribute("data-lit"), side + " rail dark").toBeNull();
        expect(fxOf(c, side)!.getAttribute("data-lit"), side + " glow dark").toBeNull();
      }
    };
    left.focus();
    await nextTick();
    expect(left.matches(":focus-visible")).toBe(true);
    expectBothLit();
    // Moving focus to the other rail keeps the pair lit (the old side's
    // blur must not clear the new side's focus state).
    right.focus();
    await nextTick();
    expectBothLit();
    right.blur();
    await nextTick();
    expectBothDark();
    // A pointer click's focus (not :focus-visible) never sets the mirror
    // state — the click gesture is covered by hover/drag instead.
    const origMatches = right.matches.bind(right);
    Object.defineProperty(right, "matches", {
      configurable: true,
      value: (selector: string) =>
        selector === ":focus-visible" ? false : origMatches(selector),
    });
    right.dispatchEvent(new FocusEvent("focus"));
    await nextTick();
    expectBothDark();
    delete (right as unknown as Record<string, unknown>).matches;
    // MUT:gutter-mirror-focus — dropping the focus state (or lighting only
    // the focused side) reds the focus pins.
  });

  it("hover keeps the pair lit through a focus round-trip and a drag survives focus blur", async () => {
    const c = await mountShell({}, 2000);
    const left = railOf(c, "left")!;
    const right = railOf(c, "right")!;
    const litBoth = (want: boolean) => {
      for (const side of ["left", "right"] as const) {
        expect(railOf(c, side)!.getAttribute("data-lit")).toBe(want ? "true" : null);
        expect(fxOf(c, side)!.getAttribute("data-lit")).toBe(want ? "true" : null);
      }
    };
    left.dispatchEvent(new Event("pointerenter"));
    await nextTick();
    right.focus();
    await nextTick();
    right.blur();
    await nextTick();
    // The hover still holds both sides lit after the focus leaves.
    litBoth(true);
    left.dispatchEvent(new Event("pointerleave"));
    await nextTick();
    litBoth(false);
    // A drag keeps the pair lit after its owned pointer blurs the rail.
    const PE = pointerCtor();
    left.dispatchEvent(new PE("pointerdown", { button: 0, clientX: 60, pointerId: 1, buttons: 1 }));
    await nextTick();
    left.dispatchEvent(new Event("blur"));
    await nextTick();
    litBoth(true);
    left.dispatchEvent(new PE("pointerup", { button: 0, pointerId: 1 }));
    await nextTick();
    litBoth(false);
  });

  it("a flip out of the adjustable shape clears the keyboard-focus lighting too", async () => {
    const props = reactive<Record<string, unknown>>({ navTitle: "Navigation" });
    setWidth(2000);
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({
      render: () =>
        h(
          HkFaceShell as unknown as DefineComponent,
          props as never,
          { header: () => null, content: () => h("main", null, "C") } as never,
        ),
    });
    app.mount(container);
    mounts.push({ app, container });
    setWidth(2000);
    await nextTick();
    const left = railOf(container, "left")!;
    left.focus();
    await nextTick();
    expect(railOf(container, "right")!.getAttribute("data-lit")).toBe("true");
    (props as { contentMode: string }).contentMode = "stage";
    await nextTick();
    (props as { contentMode: string }).contentMode = "document";
    await nextTick();
    for (const side of ["left", "right"] as const) {
      expect(railOf(container, side)!.getAttribute("data-lit")).toBeNull();
      expect(fxOf(container, side)!.getAttribute("data-lit")).toBeNull();
    }
    // MUT:gutter-flip-disarm-focus — not clearing focusGutter in
    // disarmGutters reds these stale-lit pins.
  });

  it("a face flipped INTO the adjustable document shape hydrates the saved shared width", async () => {
    // chest AdminLayout drives contentMode from the view: a stage-first
    // mount must hydrate when the host flips it to document mid-session.
    localStorage.setItem(CONTENT_GUTTER_STORAGE_KEY, JSON.stringify({ width: 96 }));
    const props = reactive<Record<string, unknown>>({ navTitle: "Navigation", contentMode: "stage" });
    setWidth(2000);
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({
      render: () =>
        h(
          HkFaceShell as unknown as DefineComponent,
          props as never,
          { header: () => null, content: () => h("main", null, "C") } as never,
        ),
    });
    app.mount(container);
    mounts.push({ app, container });
    setWidth(2000);
    await nextTick();
    (props as { contentMode: string }).contentMode = "document";
    await nextTick();
    expect(mainOf(container).style.getPropertyValue("--s-content-gutter-l")).toBe("96px");
    expect(mainOf(container).style.getPropertyValue("--s-content-gutter-r")).toBe("96px");
    expect(railOf(container, "left")).toBeTruthy();
    // MUT:gutter-late-hydrate — the single-shot onMounted reds this pin.
  });

  it("a flip OUT of the adjustable shape disarms the in-flight drag state", async () => {
    const props = reactive<Record<string, unknown>>({ navTitle: "Navigation" });
    setWidth(2000);
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({
      render: () =>
        h(
          HkFaceShell as unknown as DefineComponent,
          props as never,
          { header: () => null, content: () => h("main", null, "C") } as never,
        ),
    });
    app.mount(container);
    mounts.push({ app, container });
    setWidth(2000);
    await nextTick();
    const left = railOf(container, "left")!;
    const PE = pointerCtor();
    left.dispatchEvent(new PE("pointerdown", { button: 0, clientX: 60, pointerId: 1, buttons: 1 }));
    await nextTick();
    // Flip to stage mid-drag and back: the stale live value must not
    // resurface (the adv lane probed var 60px + data-lit stuck here).
    (props as { contentMode: string }).contentMode = "stage";
    await nextTick();
    (props as { contentMode: string }).contentMode = "document";
    await nextTick();
    expect(mainOf(container).style.getPropertyValue("--s-content-gutter-l")).toBe(
      CONTENT_GUTTER_FORMULA_CSS,
    );
    expect(mainOf(container).style.getPropertyValue("--s-content-gutter-r")).toBe(
      CONTENT_GUTTER_FORMULA_CSS,
    );
    expect(railOf(container, "left")!.getAttribute("data-lit")).toBeNull();
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBeNull();
    // The OTHER disarm call site — the breakpoint crossing — must also
    // hold after a below->above round trip: the remounted rail reads the
    // formula (80 @2000px), never the stale live value, and a late // MUT:gutter-flip-disarm
    // release commits nothing (the mut lane's residual probe, round 2).
    setWidth(700);
    await nextTick();
    setWidth(2000);
    await nextTick();
    const remounted = railOf(container, "left")!;
    expect(remounted.getAttribute("aria-valuenow")).toBe("80");
    remounted.dispatchEvent(new PE("pointerup", { button: 0, pointerId: 1 }));
    await nextTick();
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBeNull();
    // MUT:gutter-flip-disarm — keeping the stale state reds all three.
  });

  it("HkAdminShell forwards the adjustable-gutter gate (default on, opt-out strips)", async () => {
    // The mut lane's third hole: the wrapper's forwarding of
    // contentPaddingAdjustable had no behavioral pin — an admin host's
    // opt-out would silently keep the rails. Mounted through the WRAPPER
    // (HkAdminShell -> HkFaceShell) so the forward itself is what is pinned.
    const withRails = await mountShell({}, 1440, HkAdminShell);
    // Default mounts the drag rails.
    expect(withRails.querySelector(".s-content-gutter-rail")).toBeTruthy();
    const without = await mountShell({ contentPaddingAdjustable: false }, 1440, HkAdminShell);
    expect(without.querySelector(".s-content-gutter-rail")).toBeNull();
  });

  it("SSR parity rides the mounted gate: no rails exist before mount (source pin)", () => {
    // The adv lane's hydration probe: the aria numbers are computed from a
    // viewport the server cannot know, so rails in server HTML mismatch on
    // the first client pass. The fix is the mounted gate on the chrome —
    // the server AND the client's first (pre-mount) pass render no rails,
    // and the rails arrive as a data arrival, not a mismatch. This tree
    // has no SSR harness (@vue/server-renderer is not a declared dep), so
    // the gate itself is pinned at source: dropping mounted.value reds.
    const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "HkFaceShell.tsx"), "utf-8");
    expect(src).toMatch(/adjustableGutters\.value && mounted\.value && isDesktop\.value/);
    // MUT:gutter-ssr-no-rails — rendering rails before mount reds this pin.
  });
});
