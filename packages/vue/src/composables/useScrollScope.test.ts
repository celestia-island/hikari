import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createApp,
  defineComponent,
  effectScope,
  h,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  type App,
  type VNode,
} from "vue";

import {
  arbitrateWheel,
  installScrollScopeArbitration,
  provideScrollScope,
  SCROLL_WHEEL_LINE_PX,
  useScrollScope,
  wheelDeltaPixels,
  type ScrollRole,
  type ScrollScope,
  type WheelArbitration,
  type WheelEventLike,
} from "./useScrollScope";
import { attachOverlayScrollbars, type OverlayScrollbarHandle } from "./useOverlayScrollbar";
import HkScrollContainer from "../components/HkScrollContainer";
import HkModal from "../components/HkModal";

/**
 * useScrollScope — the scroll CONTEXT + natural-scrolling ARBITER.
 *
 * What this file pins:
 *   1. THE DELTA CONVERSION (`wheelDeltaPixels`): deltaMode 0 passes
 *      through, 1 (Firefox lines) scales by the shared 40px/line constant,
 *      2 (pages) scales by the page height with a pass-through fallback
 *      when no page is measurable.
 *   2. THE PURE DECISION TABLE (`arbitrateWheel`) — every "native" branch
 *      (zoom chord, horizontal intent, unregistered target, non-panel
 *      role, missing/unscrollable primary) and the exhaustion fallback
 *      (≤ 0.5px of remaining range — NOT the retired ±1px window that
 *      swallowed the viewport's last pixel), plus the redirect verdict
 *      carrying the deepest hit panel. Runs on plain objects — no DOM
 *      event synthesis.
 *   3. THE REGISTRY LIFECYCLE — manual unregister (idempotent), in-place
 *      role update, effect-scope death, component unmount through the
 *      REAL production path (attachOverlayScrollbars called from
 *      onMounted — the inject must resolve there), and the primary ref
 *      auto-derivation.
 *   4. THE DOM SHELL (`installScrollScopeArbitration`) — the redirect is
 *      CLAMPED to the primary's remaining range and the residual flows
 *      into the same panel within the SAME event, itself clamped to the
 *      panel's own range (a rested direction drops the residual — no
 *      no-op calls); every native case leaves both scrollers and the
 *      event untouched; the uninstaller removes the listener; the
 *      provider's root getter keeps the listener on the CURRENT root.
 */

// ── pure-function fakes ──────────────────────────────────────────────────
// arbitrateWheel reads only Map identity + three geometry numbers, so a
// plain object is an honest HTMLElement stand-in here.

function fakeEl(geom: Partial<{ scrollTop: number; scrollHeight: number; clientHeight: number }> = {}): HTMLElement {
  return {
    scrollTop: geom.scrollTop ?? 0,
    scrollHeight: geom.scrollHeight ?? 0,
    clientHeight: geom.clientHeight ?? 0,
  } as unknown as HTMLElement;
}

function fakeWheel(opts: {
  deltaX?: number;
  deltaY?: number;
  deltaMode?: number;
  ctrlKey?: boolean;
  metaKey?: boolean;
  path?: EventTarget[];
} = {}): WheelEventLike {
  const path = opts.path ?? [];
  return {
    deltaX: opts.deltaX ?? 0,
    deltaY: opts.deltaY ?? 0,
    deltaMode: opts.deltaMode ?? 0,
    ctrlKey: opts.ctrlKey ?? false,
    metaKey: opts.metaKey ?? false,
    composedPath: () => path,
  };
}

type Registry = Map<HTMLElement, ScrollRole>;

function reg(entries: Array<[HTMLElement, ScrollRole]>): Registry {
  return new Map(entries);
}

/** A mid-range scrollable primary: 500px window over 1000px content. */
const SCROLLABLE = { scrollTop: 100, scrollHeight: 1000, clientHeight: 500 };

describe("wheelDeltaPixels (deltaMode conversion)", () => {
  it("deltaMode 0 passes both axes through untouched", () => {
    expect(wheelDeltaPixels({ deltaMode: 0, deltaX: -12, deltaY: 100 }, 480)).toEqual({ x: -12, y: 100 });
  });

  it("deltaMode 1 (lines) scales both axes by the 40px/line constant", () => {
    expect(SCROLL_WHEEL_LINE_PX).toBe(40);
    expect(wheelDeltaPixels({ deltaMode: 1, deltaX: 2, deltaY: 3 }, 480)).toEqual({ x: 80, y: 120 });
  });

  it("deltaMode 2 (pages) scales by the page height", () => {
    expect(wheelDeltaPixels({ deltaMode: 2, deltaX: 0, deltaY: 1 }, 480)).toEqual({ x: 0, y: 480 });
  });

  it("deltaMode 2 with no measurable page passes through instead of zeroing", () => {
    expect(wheelDeltaPixels({ deltaMode: 2, deltaX: 0, deltaY: 1 }, 0)).toEqual({ x: 0, y: 1 });
  });
});

describe("arbitrateWheel — the pure decision table", () => {
  /** A panel and a registry that REGISTER that same instance — the
   *  registry is keyed by object identity, so the helper hands both sides
   *  of the lookup out together. */
  function table(): { registry: Registry; panel: HTMLElement } {
    const panel = fakeEl();
    return { registry: reg([[panel, "panel"]]), panel };
  }

  function wheelOver(over: HTMLElement, opts: Parameters<typeof fakeWheel>[0] = {}): WheelEventLike {
    return fakeWheel({ path: [over], ...opts });
  }

  const primary = () => fakeEl(SCROLLABLE);

  const NATIVE: WheelArbitration = { action: "native" };
  const redirect = (panel: HTMLElement): WheelArbitration => ({ action: "redirect", panel });

  it("redirects a vertical gesture over a panel toward a scrollable primary, carrying the panel", () => {
    const { registry, panel } = table();
    expect(arbitrateWheel(registry, primary(), wheelOver(panel, { deltaY: 100 }))).toEqual(redirect(panel));
    expect(arbitrateWheel(registry, primary(), wheelOver(panel, { deltaY: -100 }))).toEqual(redirect(panel));
  });

  it("falls back to native at the primary's TOP edge on an up gesture", () => {
    const { registry, panel } = table();
    const atTop = fakeEl({ ...SCROLLABLE, scrollTop: 0 });
    expect(arbitrateWheel(registry, atTop, wheelOver(panel, { deltaY: -100 }))).toEqual(NATIVE);
  });

  it("falls back to native at the primary's BOTTOM edge on a down gesture", () => {
    const { registry, panel } = table();
    const atBottom = fakeEl({ scrollTop: 500, scrollHeight: 1000, clientHeight: 500 });
    expect(arbitrateWheel(registry, atBottom, wheelOver(panel, { deltaY: 100 }))).toEqual(NATIVE);
  });

  it("keeps the fallback direction-specific: bottom edge + UP gesture still redirects", () => {
    const { registry, panel } = table();
    const atBottom = fakeEl({ scrollTop: 500, scrollHeight: 1000, clientHeight: 500 });
    expect(arbitrateWheel(registry, atBottom, wheelOver(panel, { deltaY: -100 }))).toEqual(redirect(panel));
  });

  it("exhaustion is ≤ 0.5px of remaining range — NOT the old ±1px window", () => {
    const { registry, panel } = table();
    // 0.5px left is the epsilon boundary itself: exhausted → panel.
    const half = fakeEl({ scrollTop: 499.5, scrollHeight: 1000, clientHeight: 500 });
    expect(arbitrateWheel(registry, half, wheelOver(panel, { deltaY: 100 }))).toEqual(NATIVE);
    // A fraction below it: still exhausted.
    const crumbs = fakeEl({ scrollTop: 499.8, scrollHeight: 1000, clientHeight: 500 });
    expect(arbitrateWheel(registry, crumbs, wheelOver(panel, { deltaY: 100 }))).toEqual(NATIVE);
    // 1px left IS travelable range (the R1 fix: the old ±1px window read
    // this as at-edge and swallowed the viewport's last pixel).
    const oneLeft = fakeEl({ scrollTop: 499, scrollHeight: 1000, clientHeight: 500 });
    expect(arbitrateWheel(registry, oneLeft, wheelOver(panel, { deltaY: 100 }))).toEqual(redirect(panel));
    // Mirror on the top edge: 1px below the top still redirects upward.
    const nearlyTop = fakeEl({ ...SCROLLABLE, scrollTop: 1 });
    expect(arbitrateWheel(registry, nearlyTop, wheelOver(panel, { deltaY: -100 }))).toEqual(redirect(panel));
  });

  it("the exhaustion criterion covers an UNSCROLLABLE primary (former step 5 was its subset)", () => {
    const { registry, panel } = table();
    // Zero range: remaining = 0 ≤ ε → native. (R2-c: the former separate
    // "not scrollable" criterion is deleted — M13-proven zero behavior
    // difference, since exhaustion already covers it.)
    const fits = fakeEl({ scrollTop: 0, scrollHeight: 500, clientHeight: 500 });
    expect(arbitrateWheel(registry, fits, wheelOver(panel, { deltaY: 100 }))).toEqual(NATIVE);
    // 0.5px of total range is the ε boundary — exhausted → native.
    const halfRange = fakeEl({ scrollTop: 0, scrollHeight: 500.5, clientHeight: 500 });
    expect(arbitrateWheel(registry, halfRange, wheelOver(panel, { deltaY: 100 }))).toEqual(NATIVE);
  });

  it("1px of remaining range still redirects (the retired +1 ruler wrongly refused it)", () => {
    const { registry, panel } = table();
    const oneRange = fakeEl({ scrollTop: 0, scrollHeight: 501, clientHeight: 500 });
    expect(arbitrateWheel(registry, oneRange, wheelOver(panel, { deltaY: 100 }))).toEqual(redirect(panel));
    // And 0.6px — above ε, below the old +1 window — travels too.
    const crumbsRange = fakeEl({ scrollTop: 0, scrollHeight: 500.6, clientHeight: 500 });
    expect(arbitrateWheel(registry, crumbsRange, wheelOver(panel, { deltaY: 100 }))).toEqual(redirect(panel));
  });

  it("leaves the panel alone when the scope has no primary", () => {
    const { registry, panel } = table();
    expect(arbitrateWheel(registry, null, wheelOver(panel, { deltaY: 100 }))).toEqual(NATIVE);
  });

  it("never arbitrates overlay- or primary-role elements", () => {
    const other = fakeEl();
    expect(arbitrateWheel(reg([[other, "overlay"]]), primary(), fakeWheel({ path: [other], deltaY: 100 }))).toEqual(NATIVE);
    expect(arbitrateWheel(reg([[other, "primary"]]), primary(), fakeWheel({ path: [other], deltaY: 100 }))).toEqual(NATIVE);
  });

  it("passes wheel events over unregistered subtrees through", () => {
    const { registry } = table();
    const stranger = fakeEl();
    expect(arbitrateWheel(registry, primary(), fakeWheel({ path: [stranger], deltaY: 100 }))).toEqual(NATIVE);
    expect(arbitrateWheel(new Map(), primary(), fakeWheel({ path: [stranger], deltaY: 100 }))).toEqual(NATIVE);
  });

  it("passes horizontal-dominant gestures through", () => {
    const { registry, panel } = table();
    expect(arbitrateWheel(registry, primary(), wheelOver(panel, { deltaX: 120, deltaY: 100 }))).toEqual(NATIVE);
    expect(arbitrateWheel(registry, primary(), wheelOver(panel, { deltaX: 100, deltaY: 0 }))).toEqual(NATIVE);
  });

  it("treats an exact diagonal as vertical intent (a tie is not horizontal-dominant)", () => {
    const { registry, panel } = table();
    expect(arbitrateWheel(registry, primary(), wheelOver(panel, { deltaX: 100, deltaY: 100 }))).toEqual(redirect(panel));
  });

  it("ignores a zero vertical delta", () => {
    const { registry, panel } = table();
    expect(arbitrateWheel(registry, primary(), wheelOver(panel, { deltaY: 0 }))).toEqual(NATIVE);
  });

  it("never touches the zoom chords (ctrl / meta)", () => {
    const { registry, panel } = table();
    expect(arbitrateWheel(registry, primary(), wheelOver(panel, { deltaY: 100, ctrlKey: true }))).toEqual(NATIVE);
    expect(arbitrateWheel(registry, primary(), wheelOver(panel, { deltaY: 100, metaKey: true }))).toEqual(NATIVE);
  });

  it("decides identically in line mode — delta scaling is per-event, so dominance is scale-invariant", () => {
    const { registry, panel } = table();
    expect(arbitrateWheel(registry, primary(), wheelOver(panel, { deltaY: 3, deltaMode: 1 }))).toEqual(redirect(panel));
    expect(
      arbitrateWheel(registry, fakeEl({ ...SCROLLABLE, scrollTop: 0 }), wheelOver(panel, { deltaY: -3, deltaMode: 1 })),
    ).toEqual(NATIVE);
  });

  it("hears the DEEPEST registered element: inner panel beats outer overlay, inner overlay beats outer panel", () => {
    const outerHost = fakeEl();
    const innerPanel = fakeEl();
    const innerOverlay = fakeEl();
    // Inner panel registered alongside an outer overlay → the panel's
    // gesture arbitrates, and the verdict names the INNER panel (the
    // residual's recipient).
    const mixed = reg([[outerHost, "overlay"], [innerPanel, "panel"]]);
    expect(arbitrateWheel(mixed, primary(), fakeWheel({ path: [innerPanel, outerHost], deltaY: 100 }))).toEqual(redirect(innerPanel));
    // Inner overlay registered alongside an outer panel → the popup wins.
    const inverted = reg([[outerHost, "panel"], [innerOverlay, "overlay"]]);
    expect(arbitrateWheel(inverted, primary(), fakeWheel({ path: [innerOverlay, outerHost], deltaY: 100 }))).toEqual(NATIVE);
  });

  it("re-registers the same element in place (the role follows the LAST registration)", () => {
    const el = fakeEl();
    const registry = reg([[el, "overlay"]]);
    registry.set(el, "panel");
    expect(arbitrateWheel(registry, primary(), fakeWheel({ path: [el], deltaY: 100 }))).toEqual(redirect(el));
  });
});

// ── runtime harnesses ────────────────────────────────────────────────────

const mounts: Array<{ app: App; container: HTMLElement }> = [];

function mountHarness(setupBody: (captured: { scope: ScrollScope | null }) => void, render: () => VNode) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const captured = { scope: null as ScrollScope | null };
  const Root = defineComponent({
    name: "ScrollScopeHarness",
    setup() {
      setupBody(captured);
      return () => render();
    },
  });
  const app = createApp(Root);
  app.mount(container);
  mounts.push({ app, container });
  return { app, container, captured };
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

/** A child component that joins the scope the production way: the overlay
 *  engine attaches from its onMounted hook — the exact call-site shape
 *  every hikari scroll surface uses. */
const Attacher = defineComponent({
  name: "ScopeAttacher",
  props: { role: { type: String, default: undefined } },
  setup(props) {
    const host = ref<HTMLElement>();
    let handle: OverlayScrollbarHandle | null = null;
    onMounted(() => {
      handle = attachOverlayScrollbars(host.value!, { axis: "vertical", scopeRole: props.role as ScrollRole | undefined });
    });
    onBeforeUnmount(() => {
      handle?.detach();
      handle = null;
    });
    return () => h("div", { ref: host, "data-attacher": props.role ?? "default" });
  },
});

describe("registry lifecycle", () => {
  it("manual unregister is idempotent and the element may re-register", () => {
    const registryEl = document.createElement("div");
    const { captured } = mountHarness(
      (cap) => {
        cap.scope = provideScrollScope({ id: "lifecycle" });
      },
      () => h("div"),
    );
    const scope = captured.scope!;
    const off = scope.register(registryEl, "panel");
    expect(scope.debugState().counts).toEqual({ primary: 0, panel: 1, overlay: 0 });
    off();
    off();
    expect(scope.debugState().counts).toEqual({ primary: 0, panel: 0, overlay: 0 });
    scope.register(registryEl, "overlay");
    expect(scope.debugState().counts.overlay).toBe(1);
  });

  it("auto-unregisters when the registering effect scope dies", () => {
    const registryEl = document.createElement("div");
    const { captured } = mountHarness(
      (cap) => {
        cap.scope = provideScrollScope({ id: "scope-death" });
      },
      () => h("div"),
    );
    const scope = captured.scope!;
    const esc = effectScope();
    esc.run(() => {
      scope.register(registryEl, "panel");
    });
    expect(scope.debugState().counts.panel).toBe(1);
    esc.stop();
    expect(scope.debugState().counts.panel).toBe(0);
  });

  it("registers through the REAL attach path from onMounted — overlay by default", () => {
    const { captured } = mountHarness(
      (cap) => {
        cap.scope = provideScrollScope({ id: "attach-default" });
      },
      () => h(Attacher),
    );
    expect(captured.scope!.debugState().counts).toEqual({ primary: 0, panel: 0, overlay: 1 });
  });

  it("a component unmount removes its registration (detach unregisters)", () => {
    const { captured, app } = mountHarness(
      (cap) => {
        cap.scope = provideScrollScope({ id: "unmount" });
      },
      () => h(Attacher, { role: "panel" }),
    );
    expect(captured.scope!.debugState().counts.panel).toBe(1);
    app.unmount();
    expect(captured.scope!.debugState().counts.panel).toBe(0);
  });

  it("the primary ref auto-fills from a 'primary' registration, last one wins, and clears when it leaves", () => {
    const first = document.createElement("div");
    const second = document.createElement("div");
    const { captured } = mountHarness(
      (cap) => {
        cap.scope = provideScrollScope({ id: "primary-derivation" });
      },
      () => h("div"),
    );
    const scope = captured.scope!;
    expect(scope.primary.value).toBeNull();
    const offFirst = scope.register(first, "primary");
    expect(scope.primary.value).toBe(first);
    scope.register(second, "primary");
    expect(scope.primary.value).toBe(second);
    offFirst();
    expect(scope.primary.value).toBe(second);
    // Retire the last primary through a scope death.
    const esc = effectScope();
    esc.run(() => {
      scope.register(second, "primary");
    });
    esc.stop();
    expect(scope.primary.value).toBeNull();
    expect(scope.debugState().primary).toBeNull();
  });

  it("useScrollScope injects the nearest scope inside the provider, and reads null outside any", () => {
    let injected: ScrollScope | null | undefined;
    mountHarness(
      (cap) => {
        cap.scope = provideScrollScope({ id: "inject" });
      },
      () =>
        h(
          defineComponent({
            name: "Injector",
            setup() {
              injected = useScrollScope();
              return () => h("div");
            },
          }),
        ),
    );
    expect(injected).not.toBeNull();
    expect(injected!.id).toBe("inject");
    // Outside any component instance the read is a silent null.
    expect(useScrollScope()).toBeNull();
  });
});

describe("HkScrollContainer scopeRole forwarding", () => {
  it("a 'primary' scopeRole mounts the container's viewport as the scope's primary", () => {
    const { captured, container } = mountHarness(
      (cap) => {
        cap.scope = provideScrollScope({ id: "container-primary" });
      },
      () => h(HkScrollContainer, { scopeRole: "primary" }),
    );
    const viewport = container.querySelector(".hk-scroll-container-viewport");
    expect(viewport, "the container rendered its viewport").toBeTruthy();
    expect(captured.scope!.debugState().primary).toBe(viewport);
    expect(captured.scope!.debugState().counts.primary).toBe(1);
  });

  it("without a scopeRole the container still joins the scope, as a never-arbitrated overlay", () => {
    const { captured, container } = mountHarness(
      (cap) => {
        cap.scope = provideScrollScope({ id: "container-overlay" });
      },
      () => h(HkScrollContainer),
    );
    const viewport = container.querySelector(".hk-scroll-container-viewport")!;
    expect(captured.scope!.debugState().counts.overlay).toBe(1);
    expect(captured.scope!.debugState().primary).toBeNull();
    // …and a gesture over the overlay viewport never drives the primary.
    const onWheel = fakeWheel({ path: [viewport], deltaY: 100 });
    expect(arbitrateWheel(captured.scope!.registry, captured.scope!.primary.value, onWheel)).toEqual({ action: "native" });
  });

  it("passing a scope value through the ARIA scrollRole warns in dev AND silently does not register (the documented trap)", () => {
    // R2-c: `scrollRole="primary"` is a one-character misfire of
    // `scopeRole="primary"` — the ARIA prop accepts the string, the ARIA
    // role becomes invalid, and the viewport never becomes the redirect
    // target. The dev guard warns; the degradation itself is pinned here
    // as the documented behaviour a host would observe.
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { captured, container } = mountHarness(
      (cap) => {
        cap.scope = provideScrollScope({ id: "aria-trap" });
      },
      () => h(HkScrollContainer, { scrollRole: "primary" }),
    );
    try {
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining("scrollRole is the ARIA attribute; did you mean scopeRole?"),
      );
      // The silent degradation, pinned: never the redirect target…
      expect(captured.scope!.debugState().primary).toBeNull();
      // …and registered only as a never-arbitrated overlay.
      expect(captured.scope!.debugState().counts).toEqual({ primary: 0, panel: 0, overlay: 1 });
      expect(container.querySelector(".hk-scroll-container-viewport")!.getAttribute("role")).toBe("primary");
    } finally {
      warnSpy.mockRestore();
    }
  });

  it("a genuine ARIA role through scrollRole does not warn", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = mountHarness(
      () => {},
      () => h(HkScrollContainer, { scrollRole: "region" }),
    );
    try {
      expect(warnSpy).not.toHaveBeenCalled();
      expect(container.querySelector(".hk-scroll-container-viewport")!.getAttribute("role")).toBe("region");
    } finally {
      warnSpy.mockRestore();
    }
  });

  // MUT:aria-trap-scope-role-set — the guard is a CONJUNCTION: it fires only
  // when the ARIA prop carries a scope value AND the scopeRole slot is left
  // empty. Deleting that second half (a widened guard that also warns when
  // the host did pass `scopeRole`) must red THIS test — the twin above only
  // pins the "fires" direction, so without this case the conjunction is
  // half-unpinned (1791d-r2 M14b survived exactly that way).
  it("a host that DID set scopeRole never sees the misfire warning", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { captured, container } = mountHarness(
      (cap) => {
        cap.scope = provideScrollScope({ id: "aria-trap-cleared" });
      },
      () => h(HkScrollContainer, { scrollRole: "primary", scopeRole: "panel" }),
    );
    try {
      expect(warnSpy).not.toHaveBeenCalled();
      // The scope side won: the viewport joined as the requested panel…
      expect(captured.scope!.debugState().counts).toEqual({ primary: 0, panel: 1, overlay: 0 });
      // …while the ARIA attribute still carries what the host typed.
      expect(container.querySelector(".hk-scroll-container-viewport")!.getAttribute("role")).toBe("primary");
    } finally {
      warnSpy.mockRestore();
    }
  });
});

// ── the DOM shell ────────────────────────────────────────────────────────

/** Geometry overrides for happy-dom (no layout engine): pin the numbers
 *  the arbiter reads, and hand scrollBy to a spy. */
function pinGeometry(el: HTMLElement, geom: { scrollTop?: number; scrollHeight?: number; clientHeight?: number }) {
  for (const key of ["scrollTop", "scrollHeight", "clientHeight"] as const) {
    if (geom[key] !== undefined) Object.defineProperty(el, key, { configurable: true, value: geom[key] });
  }
}

/** Dispatch a REAL WheelEvent through the happy-dom capture path; the
 *  event must be cancelable or preventDefault cannot stick. */
function dispatchWheel(target: HTMLElement, init: { deltaX?: number; deltaY?: number; deltaMode?: number; ctrlKey?: boolean; metaKey?: boolean }): WheelEvent {
  const event = new WheelEvent("wheel", {
    bubbles: true,
    cancelable: true,
    deltaX: init.deltaX ?? 0,
    deltaY: init.deltaY ?? 0,
    deltaMode: init.deltaMode ?? 0,
    ctrlKey: init.ctrlKey ?? false,
    metaKey: init.metaKey ?? false,
  });
  target.dispatchEvent(event);
  return event;
}

describe("installScrollScopeArbitration (the capture-phase shell)", () => {
  /** A real DOM view: root > primary + panel > row + overlay, a REAL
   *  provided scope, and the shell installed on the root. */
  function buildView() {
    const root = document.createElement("div");
    const primary = document.createElement("div");
    const panel = document.createElement("div");
    const row = document.createElement("div");
    const overlay = document.createElement("div");
    root.appendChild(primary);
    panel.appendChild(row);
    root.appendChild(panel);
    root.appendChild(overlay);
    document.body.appendChild(root);

    const { captured } = mountHarness(
      (cap) => {
        cap.scope = provideScrollScope({ id: "shell" });
      },
      () => h("div"),
    );
    const scope = captured.scope!;
    scope.register(primary, "primary");
    scope.register(panel, "panel");
    scope.register(overlay, "overlay");
    pinGeometry(primary, { scrollTop: 100, scrollHeight: 1000, clientHeight: 500 });
    const scrollBy = vi.fn();
    (primary as { scrollBy?: unknown }).scrollBy = scrollBy;
    const panelScrollBy = vi.fn();
    (panel as { scrollBy?: unknown }).scrollBy = panelScrollBy;
    const off = installScrollScopeArbitration(root, scope);
    return {
      root,
      primary,
      panel,
      row,
      overlay,
      scope,
      scrollBy,
      panelScrollBy,
      off,
      cleanup() {
        off();
        root.remove();
      },
    };
  }

  it("redirects: preventDefault + primary.scrollBy by the converted pixel distance", () => {
    const view = buildView();
    try {
      // remaining = 400 > the 120px gesture: the primary absorbs it all
      // and the panel gets no residual.
      const event = dispatchWheel(view.row, { deltaY: 120 });
      expect(event.defaultPrevented).toBe(true);
      expect(view.scrollBy).toHaveBeenCalledWith({ top: 120, behavior: "auto" });
      expect(view.panelScrollBy).not.toHaveBeenCalled();
    } finally {
      view.cleanup();
    }
  });

  it("ONE gesture crosses the boundary: clamp to the primary's remaining range, feed the panel the residual", () => {
    const view = buildView();
    try {
      // The panel has room below (its own range 500): the residual lands.
      pinGeometry(view.panel, { scrollTop: 0, scrollHeight: 1000, clientHeight: 500 });
      // remaining (down) = 1000 − 500 − 100 = 400; the gesture wants 600.
      const event = dispatchWheel(view.row, { deltaY: 600 });
      expect(event.defaultPrevented).toBe(true);
      expect(view.scrollBy).toHaveBeenCalledWith({ top: 400, behavior: "auto" });
      expect(view.panelScrollBy).toHaveBeenCalledWith({ top: 200, behavior: "auto" });
    } finally {
      view.cleanup();
    }
  });

  it("the upward crossing mirrors: clamp to scrollTop, residual flows up into the panel", () => {
    const view = buildView();
    try {
      // The panel has room above (scrollTop 600): the residual lands whole.
      pinGeometry(view.panel, { scrollTop: 600, scrollHeight: 1000, clientHeight: 500 });
      // remaining (up) = scrollTop = 100; the gesture wants 600 up.
      const event = dispatchWheel(view.row, { deltaY: -600 });
      expect(event.defaultPrevented).toBe(true);
      expect(view.scrollBy).toHaveBeenCalledWith({ top: -100, behavior: "auto" });
      expect(view.panelScrollBy).toHaveBeenCalledWith({ top: -500, behavior: "auto" });
    } finally {
      view.cleanup();
    }
  });

  it("the panel's OWN range clamps the residual (a rested direction drops it, no no-op call)", () => {
    const view = buildView();
    try {
      // Panel at scrollTop 0: room below exists (down), but this gesture
      // flows UP — the panel cannot travel up from rest, so the residual
      // drops and no scrollBy fires on it.
      pinGeometry(view.panel, { scrollTop: 0, scrollHeight: 1000, clientHeight: 500 });
      const event = dispatchWheel(view.row, { deltaY: -600 });
      expect(event.defaultPrevented, "the primary's share still applies").toBe(true);
      expect(view.scrollBy).toHaveBeenCalledWith({ top: -100, behavior: "auto" });
      expect(view.panelScrollBy).not.toHaveBeenCalled();
    } finally {
      view.cleanup();
    }
  });

  it("a partial panel room splits the residual (80px left → panel gets exactly 80)", () => {
    const view = buildView();
    try {
      // Panel room below = 1000 − 500 − 420 = 80; residual 200 clamps to 80.
      pinGeometry(view.panel, { scrollTop: 420, scrollHeight: 1000, clientHeight: 500 });
      dispatchWheel(view.row, { deltaY: 600 });
      expect(view.scrollBy).toHaveBeenCalledWith({ top: 400, behavior: "auto" });
      expect(view.panelScrollBy).toHaveBeenCalledWith({ top: 80, behavior: "auto" });
    } finally {
      view.cleanup();
    }
  });

  it("0.5px of panel room is no room at all — the residual call is clamped away", () => {
    const view = buildView();
    try {
      // Panel room below = 0.5px (the ε boundary): the feed is dropped.
      pinGeometry(view.panel, { scrollTop: 499.5, scrollHeight: 1000, clientHeight: 500 });
      dispatchWheel(view.row, { deltaY: 600 });
      expect(view.scrollBy).toHaveBeenCalledWith({ top: 400, behavior: "auto" });
      expect(view.panelScrollBy).not.toHaveBeenCalled();
    } finally {
      view.cleanup();
    }
  });

  it("the ε boundary: 0.5px of remaining range is exhausted — the panel keeps the event whole", () => {
    const view = buildView();
    try {
      pinGeometry(view.primary, { scrollTop: 499.5, scrollHeight: 1000, clientHeight: 500 });
      const event = dispatchWheel(view.row, { deltaY: 100 });
      expect(event.defaultPrevented).toBe(false);
      expect(view.scrollBy).not.toHaveBeenCalled();
      expect(view.panelScrollBy).not.toHaveBeenCalled();
    } finally {
      view.cleanup();
    }
  });

  it("a fully exhausted primary leaves the event and both scrollers untouched", () => {
    const view = buildView();
    try {
      pinGeometry(view.primary, { scrollTop: 500, scrollHeight: 1000, clientHeight: 500 });
      const event = dispatchWheel(view.row, { deltaY: 100 });
      expect(event.defaultPrevented).toBe(false);
      expect(view.scrollBy).not.toHaveBeenCalled();
      expect(view.panelScrollBy).not.toHaveBeenCalled();
    } finally {
      view.cleanup();
    }
  });

  it("converts line mode on the way in (3 lines × 40px = 120)", () => {
    const view = buildView();
    try {
      dispatchWheel(view.row, { deltaY: 3, deltaMode: 1 });
      expect(view.scrollBy).toHaveBeenCalledWith({ top: 120, behavior: "auto" });
      expect(view.panelScrollBy).not.toHaveBeenCalled();
    } finally {
      view.cleanup();
    }
  });

  it("an overlay-role target is never arbitrated even inside the shell", () => {
    const view = buildView();
    try {
      const event = dispatchWheel(view.overlay, { deltaY: 100 });
      expect(event.defaultPrevented).toBe(false);
      expect(view.scrollBy).not.toHaveBeenCalled();
      expect(view.panelScrollBy).not.toHaveBeenCalled();
    } finally {
      view.cleanup();
    }
  });

  it("the uninstaller removes the listener", () => {
    const view = buildView();
    try {
      view.off();
      const event = dispatchWheel(view.row, { deltaY: 100 });
      expect(event.defaultPrevented).toBe(false);
      expect(view.scrollBy).not.toHaveBeenCalled();
      expect(view.panelScrollBy).not.toHaveBeenCalled();
    } finally {
      view.cleanup();
    }
  });
});

describe("the production watcher path (representative: HkModal's Teleport body)", () => {
  it("a modal opened at runtime registers its body through the captured scope", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const open = ref(false);
    let captured: ScrollScope | null = null;
    const Root = defineComponent({
      name: "ModalScopeHarness",
      setup() {
        captured = provideScrollScope({ id: "modal-watcher" });
        return () =>
          h(HkModal, { modelValue: open.value }, { default: () => h("div", "content") });
      },
    });
    const app = createApp(Root);
    app.mount(container);
    mounts.push({ app, container });
    // Closed: the modal has not attached, nothing is registered.
    expect(captured!.debugState().counts).toEqual({ primary: 0, panel: 0, overlay: 0 });
    // Open: the attach fires INSIDE machine.mounted's watcher callback —
    // no component instance, so inject returns null there. The
    // registration must come from the scope the modal captured at setup
    // and passed explicitly to the engine.
    open.value = true;
    await nextTick();
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 10));
    await nextTick();
    const body = document.querySelector(".hk-modal-body-scroll");
    expect(body, "the modal body rendered through the Teleport").toBeTruthy();
    expect(captured!.registry.get(body as HTMLElement)).toBe("overlay");
    expect(captured!.debugState().counts.overlay).toBe(1);
  });
});

describe("provideScrollScope root installer", () => {  it("follows the root getter: installs when the element resolves, redirects, moves off on null", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    let captured: ScrollScope | null = null;
    // The getter reads a REF — the documented contract. The installer is a
    // watchEffect: a plain (non-reactive) getter that flips later would
    // never re-run it.
    const rootEl = ref<HTMLElement | null>(null);
    const Root = defineComponent({
      name: "RootGetterHarness",
      setup() {
        captured = provideScrollScope({ id: "root-getter", root: () => rootEl.value });
        return () => h("div");
      },
    });
    const app = createApp(Root);
    app.mount(container);
    try {
      // No root yet → a gesture inside a registered panel stays native.
      const primary = document.createElement("div");
      const panel = document.createElement("div");
      const row = document.createElement("div");
      panel.appendChild(row);
      container.append(primary, panel);
      captured!.register(primary, "primary");
      captured!.register(panel, "panel");
      pinGeometry(primary, { scrollTop: 100, scrollHeight: 1000, clientHeight: 500 });
      const scrollBy = vi.fn();
      (primary as { scrollBy?: unknown }).scrollBy = scrollBy;

      const before = dispatchWheel(row, { deltaY: 50 });
      expect(before.defaultPrevented).toBe(false);
      expect(scrollBy).not.toHaveBeenCalled();

      // The root resolves (the template-ref moment) — the listener moves on.
      rootEl.value = container;
      await nextTick();
      await nextTick();

      const after = dispatchWheel(row, { deltaY: 50 });
      expect(after.defaultPrevented).toBe(true);
      expect(scrollBy).toHaveBeenCalledWith({ top: 50, behavior: "auto" });

      // The root goes away — the listener leaves with it.
      rootEl.value = null;
      await nextTick();
      await nextTick();
      const end = dispatchWheel(row, { deltaY: 50 });
      expect(end.defaultPrevented).toBe(false);
      expect(scrollBy).toHaveBeenCalledTimes(1);
    } finally {
      app.unmount();
      container.remove();
    }
  });
});
