import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, nextTick, type DefineComponent } from "vue";

import { CONTENT_GUTTER_FORMULA_CSS, CONTENT_GUTTER_STORAGE_KEY } from "./contentGutter";
import { HkAdminShell } from "./HkAdminShell";
import { HkFaceShell } from "./HkFaceShell";

/** Either shell under test — both take navTitle/header/content the same way. */
type ShellComponent = typeof HkFaceShell | typeof HkAdminShell;

/**
 * HkFaceShell — the responsive, drag-adjustable content gutters
 * (2026-12-28 user direction). What this file pins:
 *
 * 1. The DEFAULT shell (no `contentPadding`) renders the responsive
 *    formula through the two gutter variables and mounts ONE rail and
 *    ONE glow strip per side; an explicit `contentPadding` is the
 *    host's verdict — verbatim padding, NO chrome.
 * 2. The drag: pointerdown/move/up on a rail drives the live variable,
 *    commits to the theme storage, and the committed value hydrates on
 *    the next mount (per-device persistence).
 * 3. Double-click resets one side; the keyboard moves the focused rail.
 * 4. The inner glow (HkEdgeGlow) lights on hover AND during the drag.
 * 5. Phones and stage faces carry no chrome at all.
 *
 * happy-dom has no layout engine: `getBoundingClientRect` returns zeros,
 * so a drag at clientX is deterministic against main.left = 0 — and the
 * assertions lean on that instead of mocking rects. Pointer capture is
 * not implemented there either; the drag handlers treat capture as a
 * progressive enhancement (see the try/catch in the component). And the
 * breakpoint composable only hears resize events that fire after its
 * setup, so every width-sensitive mount sets the width AGAIN after
 * mount (the HkAdminShell suite's same idiom).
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
 *  with the same init drives the handlers identically (they read only
 *  button / clientX / currentTarget). */
type PointerCtor = new (
  type: string,
  init?: { button?: number; clientX?: number; pointerId?: number },
) => PointerEvent;
const pointerCtor = (): PointerCtor =>
  (typeof window.PointerEvent !== "undefined"
    ? window.PointerEvent
    : window.MouseEvent) as unknown as PointerCtor;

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
    // The rails are separators with a live value.
    const left = railOf(c, "left")!;
    expect(left.getAttribute("role")).toBe("separator");
    expect(left.getAttribute("aria-orientation")).toBe("vertical");
    expect(Number(left.getAttribute("aria-valuemin"))).toBe(16);
    // 10vw of the 1024px test viewport.
    expect(Number(left.getAttribute("aria-valuemax"))).toBe(102);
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

  it("a phone carries no rails; the bleed opt-in drops the side gutters with them", async () => {
    const c = await mountShell({ contentBleedOnMobile: true }, 390);
    expect(railOf(c, "left")).toBeNull();
    expect(railOf(c, "right")).toBeNull();
    expect(fxOf(c, "left")).toBeNull();
    // happy-dom mangles the parseable bleed shorthand on re-serialization
    // (it kept 'padding: 1.5rem 0px;' on this exact mount), so the loose
    // form is what pins the drop: no variable references survive.
    const paddedStyle = paddedOf(c).getAttribute("style") ?? "";
    expect(paddedStyle).toContain("0px");
    expect(paddedStyle).not.toContain("var(--s-content-gutter");
  });

  it("a drag drives the live variable, then commits it to storage on release", async () => {
    const c = await mountShell({}, 2000);
    const left = railOf(c, "left")!;
    const main = mainOf(c);
    const PE = pointerCtor();
    left.dispatchEvent(new PE("pointerdown", { button: 0, clientX: 60, pointerId: 1 }));
    await nextTick();
    // happy-dom reports zero rects, so main.left = 0: the live value IS 60.
    expect(main.style.getPropertyValue("--s-content-gutter-l")).toBe("60px");
    left.dispatchEvent(new PE("pointermove", { button: 0, clientX: 44, pointerId: 1 }));
    await nextTick();
    expect(main.style.getPropertyValue("--s-content-gutter-l")).toBe("44px");
    // The committed write happens on RELEASE, not per move.
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBeNull();
    left.dispatchEvent(new PE("pointerup", { button: 0, pointerId: 1 }));
    await nextTick();
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBe(JSON.stringify({ left: 44 }));
    expect(main.style.getPropertyValue("--s-content-gutter-l")).toBe("44px");
    // MUT:gutter-drag-persists — dropping the commit reds the storage pin.
    // MUT:gutter-live-var — not publishing the drag value reds the var pin.
  });

  it("a drag clamps into [16px, min(128px, 10vw)] live", async () => {
    // 1200 keeps the shell desktop (>= 1024) while the 10vw share (120)
    // caps below the absolute 128 — the narrow-desktop band.
    const c = await mountShell({}, 1200);
    const left = railOf(c, "left")!;
    const main = mainOf(c);
    const PE = pointerCtor();
    left.dispatchEvent(new PE("pointerdown", { button: 0, clientX: 200, pointerId: 1 }));
    await nextTick();
    // 10vw of 1200 is 120 — the share caps below the absolute 128.
    expect(main.style.getPropertyValue("--s-content-gutter-l")).toBe("120px");
    left.dispatchEvent(new PE("pointermove", { button: 0, clientX: 1, pointerId: 1 }));
    await nextTick();
    expect(main.style.getPropertyValue("--s-content-gutter-l")).toBe("16px");
    left.dispatchEvent(new PE("pointerup", { button: 0, pointerId: 1 }));
    await nextTick();
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBe(JSON.stringify({ left: 16 }));
  });

  it("the committed value hydrates on the next mount — per-device persistence", async () => {
    localStorage.setItem(CONTENT_GUTTER_STORAGE_KEY, JSON.stringify({ left: 96 }));
    const c = await mountShell({}, 2000);
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe("96px");
    const left = railOf(c, "left")!;
    expect(left.getAttribute("aria-valuenow")).toBe("96");
  });

  it("a stored value still respects the live viewport cap on read", async () => {
    localStorage.setItem(CONTENT_GUTTER_STORAGE_KEY, JSON.stringify({ right: 128 }));
    const c = await mountShell({}, 1200);
    // Saved at a wide screen; 10vw of 1200 is 120 — shrunk without a rewrite.
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe("120px");
  });

  it("double-click resets one side to the formula and drops its stored value", async () => {
    localStorage.setItem(CONTENT_GUTTER_STORAGE_KEY, JSON.stringify({ left: 96, right: 40 }));
    const c = await mountShell({}, 2000);
    const left = railOf(c, "left")!;
    left.dispatchEvent(new MouseEvent("dblclick"));
    await nextTick();
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe(CONTENT_GUTTER_FORMULA_CSS);
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe("40px");
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBe(JSON.stringify({ right: 40 }));
    // MUT:gutter-dblclick-reset — a no-op reset reds this pin.
  });

  it("the keyboard moves the focused rail and persists (arrows move, Shift steps wider)", async () => {
    const c = await mountShell({}, 2000);
    const left = railOf(c, "left")!;
    left.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
    await nextTick();
    // The formula on a 2000px viewport is 4vw = 80; ArrowRight widens to 88.
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe("88px");
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBe(JSON.stringify({ left: 88 }));
    left.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", shiftKey: true }));
    await nextTick();
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe("72px");
    // The right rail moves the OTHER way with the same key: ArrowRight
    // narrows the right gutter (80 -> 72).
    const right = railOf(c, "right")!;
    right.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
    await nextTick();
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe("72px");
    // Non-arrow keys are not resize intents.
    right.dispatchEvent(new KeyboardEvent("keydown", { key: "End" }));
    await nextTick();
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe("72px");
  });

  it("a phone never publishes the gutter variables — saved values included (M13 pin)", async () => {
    // The mutation-hygiene hole the mut lane reported: rails/fx absence on
    // a phone IS pinned, but the PUBLISHED variables were not — dropping
    // the isDesktop gate from mainGutterStyle left 25/25 green while a
    // phone with a saved desktop value would resolve the manual width.
    localStorage.setItem(CONTENT_GUTTER_STORAGE_KEY, JSON.stringify({ left: 96 }));
    const c = await mountShell({ contentBleedOnMobile: false }, 390);
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe("");
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-r")).toBe("");
    expect(railOf(c, "left")).toBeNull();
  });

  it("crossing under the breakpoint mid-drag disarms the drag (M14 pin)", async () => {
    const c = await mountShell({}, 2000);
    const left = railOf(c, "left")!;
    const PE = pointerCtor();
    left.dispatchEvent(new PE("pointerdown", { button: 0, clientX: 60, pointerId: 1 }));
    await nextTick();
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe("60px");
    // The viewport crosses under the breakpoint while the pointer is down:
    // the watch disarms the drag, the chrome unmounts, and nothing commits
    // (the commit rides the RELEASE, which now has no live state).
    setWidth(700);
    await nextTick();
    expect(mainOf(c).style.getPropertyValue("--s-content-gutter-l")).toBe("");
    expect(railOf(c, "left")).toBeNull();
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBeNull();
    // Crossing BACK above the breakpoint: the drag state must NOT have
    // survived the teardown — a stale live value would show on the
    // remounted rail (instead of the formula) and COMMIT on the release
    // (the mut lane's residual probe, delta round 2).
    setWidth(2000);
    await nextTick();
    const remounted = railOf(c, "left")!;
    expect(remounted.getAttribute("aria-valuenow")).toBe("80");
    remounted.dispatchEvent(new PE("pointerup", { button: 0, pointerId: 1 }));
    await nextTick();
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBeNull();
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

  it("the inner glow lights on hover AND during the drag, per side", async () => {
    const c = await mountShell({}, 2000);
    const left = railOf(c, "left")!;
    left.dispatchEvent(new Event("pointerenter"));
    await nextTick();
    expect(left.getAttribute("data-lit")).toBe("true");
    expect(fxOf(c, "left")!.getAttribute("data-lit")).toBe("true");
    expect(fxOf(c, "right")!.getAttribute("data-lit")).toBeNull();
    left.dispatchEvent(new Event("pointerleave"));
    await nextTick();
    expect(left.getAttribute("data-lit")).toBeNull();
    // The drag wears the same marker (and wins over a stale hover).
    const PE = pointerCtor();
    const right = railOf(c, "right")!;
    right.dispatchEvent(new PE("pointerdown", { button: 0, clientX: 0, pointerId: 1 }));
    await nextTick();
    expect(right.getAttribute("data-lit")).toBe("true");
    expect(fxOf(c, "right")!.getAttribute("data-lit")).toBe("true");
    right.dispatchEvent(new PE("pointerup", { button: 0, pointerId: 1 }));
    await nextTick();
    expect(right.getAttribute("data-lit")).toBeNull();
  });
});
