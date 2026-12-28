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
 *   2. THE PURE DECISION TABLE (`arbitrateWheel`) — the 2026-12-28
 *      pointer-surface-first ruling: the PANEL under the pointer takes a
 *      vertical gesture while it has range toward it and names the primary
 *      as its relay ({action:"scroll", first: panel, second: primary}); a
 *      panel EXHAUSTED toward the gesture (≤ 0.5px of remaining range — NOT
 *      the retired ±1px window) hands the whole gesture to the primary
 *      ({first: primary, second: null}); ANY verdict needs a usable
 *      primary — present with more than ε of range toward the gesture —
 *      and without one the event is native; every other "native" branch
 *      (zoom chord, horizontal intent, unregistered target, non-panel
 *      role) is unchanged. Runs on plain objects — no DOM event synthesis.
 *   3. THE REGISTRY LIFECYCLE — manual unregister (idempotent), in-place
 *      role update, effect-scope death, component unmount through the
 *      REAL production path (attachOverlayScrollbars called from
 *      onMounted — the inject must resolve there), and the primary ref
 *      auto-derivation.
 *   4. THE DOM SHELL (`installScrollScopeArbitration`) — the FIRST scroller
 *      is clamped to its own remaining range and the residual flows into
 *      the SECOND within the SAME event, itself clamped to that scroller's
 *      remaining range (the ≤ ε floor keeps a no-op call off the wire); every
 *      native case leaves both scrollers and the event untouched; the
 *      uninstaller removes the listener; the provider's root getter keeps
 *      the listener on the CURRENT root.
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
  /** A mid-range scrollable panel: a 300px window over 1000px content,
   *  parked mid-way — 200px of upward range, 500px of downward range. */
  const PANEL_MID = { scrollTop: 200, scrollHeight: 1000, clientHeight: 300 };

  /** A panel and a registry that REGISTER that same instance — the
   *  registry is keyed by object identity, so the helper hands both sides
   *  of the lookup out together. Geometry defaults to all-zero, which is an
   *  exhausted panel (zero remaining range). */
  function table(panelGeom: Parameters<typeof fakeEl>[0] = {}): { registry: Registry; panel: HTMLElement } {
    const panel = fakeEl(panelGeom);
    return { registry: reg([[panel, "panel"]]), panel };
  }

  function wheelOver(over: HTMLElement, opts: Parameters<typeof fakeWheel>[0] = {}): WheelEventLike {
    return fakeWheel({ path: [over], ...opts });
  }

  const primary = () => fakeEl(SCROLLABLE);

  const NATIVE: WheelArbitration = { action: "native" };
  const scroll = (first: HTMLElement, second: HTMLElement | null): WheelArbitration => ({
    action: "scroll",
    first,
    second,
  });

  // MUT:panel-first — the #1791 primary-first table returned {action:"redirect"}
  // for this gesture; only the 2026-12-28 pointer-surface-first table names the
  // panel as `first` with the primary as its relay, so restoring the old
  // decision table reds this test.
  it("the pointer's panel takes a gesture it can travel, naming the primary as the relay", () => {
    const { registry, panel } = table(PANEL_MID);
    const prim = primary();
    expect(arbitrateWheel(registry, prim, wheelOver(panel, { deltaY: 100 }))).toEqual(scroll(panel, prim));
    expect(arbitrateWheel(registry, prim, wheelOver(panel, { deltaY: -100 }))).toEqual(scroll(panel, prim));
  });

  // MUT:exhausted-panel-takes-primary — the #1791 table redirected a panel
  // gesture to the primary without ever looking at the panel's range, and only
  // while the primary had range; the new table hands an EXHAUSTED panel's
  // gesture to the primary with NO relay, so restoring the old table reds this
  // test in both directions.
  it("an exhausted panel hands the whole gesture to the primary — first=primary, no relay", () => {
    const { registry, panel } = table();
    const prim = primary();
    expect(arbitrateWheel(registry, prim, wheelOver(panel, { deltaY: 100 }))).toEqual(scroll(prim, null));
    expect(arbitrateWheel(registry, prim, wheelOver(panel, { deltaY: -100 }))).toEqual(scroll(prim, null));
  });

  it("the panel's edge is direction-specific: bottom edge + UP still scrolls the panel first", () => {
    const { registry, panel } = table({ scrollTop: 700, scrollHeight: 1000, clientHeight: 300 });
    const prim = primary();
    expect(arbitrateWheel(registry, prim, wheelOver(panel, { deltaY: -100 }))).toEqual(scroll(panel, prim));
    expect(arbitrateWheel(registry, prim, wheelOver(panel, { deltaY: 100 }))).toEqual(scroll(prim, null));
  });

  it("a panel with range and no usable primary stays native — nobody can take the relay", () => {
    const { registry, panel } = table(PANEL_MID);
    expect(arbitrateWheel(registry, null, wheelOver(panel, { deltaY: 100 }))).toEqual(NATIVE);
    const exhaustedPrimary = fakeEl({ scrollTop: 500, scrollHeight: 1000, clientHeight: 500 });
    expect(arbitrateWheel(registry, exhaustedPrimary, wheelOver(panel, { deltaY: 100 }))).toEqual(NATIVE);
    // Direction-specific: the same bottom-edge primary has room UP, so an
    // upward gesture still has its relay partner.
    expect(arbitrateWheel(registry, exhaustedPrimary, wheelOver(panel, { deltaY: -100 }))).toEqual(
      scroll(panel, exhaustedPrimary),
    );
  });

  it("an exhausted panel with no usable primary is native (the panel keeps the event)", () => {
    const { registry, panel } = table();
    expect(arbitrateWheel(registry, null, wheelOver(panel, { deltaY: 100 }))).toEqual(NATIVE);
    const atBottom = fakeEl({ scrollTop: 500, scrollHeight: 1000, clientHeight: 500 });
    expect(arbitrateWheel(registry, atBottom, wheelOver(panel, { deltaY: 100 }))).toEqual(NATIVE);
    // An UNSCROLLABLE primary (zero range) lands on the same criterion.
    const fits = fakeEl({ scrollTop: 0, scrollHeight: 500, clientHeight: 500 });
    expect(arbitrateWheel(registry, fits, wheelOver(panel, { deltaY: 100 }))).toEqual(NATIVE);
  });

  it("ε on the PANEL side: ≤ 0.5px left is exhausted (primary takes over), 0.6px/1px is still the panel's", () => {
    const prim = primary();
    // Panel down room = 0.5px: the ε boundary itself → exhausted → primary first.
    const half = table({ scrollTop: 699.5, scrollHeight: 1000, clientHeight: 300 });
    expect(arbitrateWheel(half.registry, prim, wheelOver(half.panel, { deltaY: 100 }))).toEqual(scroll(prim, null));
    // 0.6px and 1px are travelable range → the panel goes first with its relay.
    const crumbs = table({ scrollTop: 699.4, scrollHeight: 1000, clientHeight: 300 });
    expect(arbitrateWheel(crumbs.registry, prim, wheelOver(crumbs.panel, { deltaY: 100 }))).toEqual(
      scroll(crumbs.panel, prim),
    );
    const oneLeft = table({ scrollTop: 699, scrollHeight: 1000, clientHeight: 300 });
    expect(arbitrateWheel(oneLeft.registry, prim, wheelOver(oneLeft.panel, { deltaY: 100 }))).toEqual(
      scroll(oneLeft.panel, prim),
    );
    // Top-edge mirror: 1px below the top still owns an upward gesture…
    const nearlyTop = table({ ...PANEL_MID, scrollTop: 1 });
    expect(arbitrateWheel(nearlyTop.registry, prim, wheelOver(nearlyTop.panel, { deltaY: -100 }))).toEqual(
      scroll(nearlyTop.panel, prim),
    );
    // …while 0px is exhausted upward → primary first.
    const top = table({ ...PANEL_MID, scrollTop: 0 });
    expect(arbitrateWheel(top.registry, prim, wheelOver(top.panel, { deltaY: -100 }))).toEqual(scroll(prim, null));
  });

  it("ε on the PRIMARY side: a 0.5px primary is no relay partner (native), 0.6px is", () => {
    const { registry, panel } = table(PANEL_MID);
    const half = fakeEl({ scrollTop: 499.5, scrollHeight: 1000, clientHeight: 500 });
    expect(arbitrateWheel(registry, half, wheelOver(panel, { deltaY: 100 }))).toEqual(NATIVE);
    const crumbs = fakeEl({ scrollTop: 499.4, scrollHeight: 1000, clientHeight: 500 });
    expect(arbitrateWheel(registry, crumbs, wheelOver(panel, { deltaY: 100 }))).toEqual(scroll(panel, crumbs));
    // The same criterion governs the taker of an exhausted panel's gesture.
    const exhaustedPanel = table();
    expect(arbitrateWheel(exhaustedPanel.registry, half, wheelOver(exhaustedPanel.panel, { deltaY: 100 }))).toEqual(NATIVE);
    expect(arbitrateWheel(exhaustedPanel.registry, crumbs, wheelOver(exhaustedPanel.panel, { deltaY: 100 }))).toEqual(
      scroll(crumbs, null),
    );
    // Top-edge mirror: 0.6px below the top is travelable upward.
    const nearTop = fakeEl({ scrollTop: 0.6, scrollHeight: 1000, clientHeight: 500 });
    expect(arbitrateWheel(registry, nearTop, wheelOver(panel, { deltaY: -100 }))).toEqual(scroll(panel, nearTop));
  });

  it("never arbitrates overlay- or primary-role elements", () => {
    const other = fakeEl();
    expect(arbitrateWheel(reg([[other, "overlay"]]), primary(), fakeWheel({ path: [other], deltaY: 100 }))).toEqual(NATIVE);
    expect(arbitrateWheel(reg([[other, "primary"]]), primary(), fakeWheel({ path: [other], deltaY: 100 }))).toEqual(NATIVE);
  });

  it("passes wheel events over unregistered subtrees through", () => {
    const { registry } = table(PANEL_MID);
    const stranger = fakeEl();
    expect(arbitrateWheel(registry, primary(), fakeWheel({ path: [stranger], deltaY: 100 }))).toEqual(NATIVE);
    expect(arbitrateWheel(new Map(), primary(), fakeWheel({ path: [stranger], deltaY: 100 }))).toEqual(NATIVE);
  });

  it("passes horizontal-dominant gestures through", () => {
    const { registry, panel } = table(PANEL_MID);
    const prim = primary();
    expect(arbitrateWheel(registry, prim, wheelOver(panel, { deltaX: 120, deltaY: 100 }))).toEqual(NATIVE);
    expect(arbitrateWheel(registry, prim, wheelOver(panel, { deltaX: 100, deltaY: 0 }))).toEqual(NATIVE);
  });

  it("treats an exact diagonal as vertical intent (a tie is not horizontal-dominant)", () => {
    const { registry, panel } = table(PANEL_MID);
    const prim = primary();
    expect(arbitrateWheel(registry, prim, wheelOver(panel, { deltaX: 100, deltaY: 100 }))).toEqual(scroll(panel, prim));
  });

  it("ignores a zero vertical delta", () => {
    const { registry, panel } = table(PANEL_MID);
    const prim = primary();
    expect(arbitrateWheel(registry, prim, wheelOver(panel, { deltaY: 0 }))).toEqual(NATIVE);
  });

  it("never touches the zoom chords (ctrl / meta)", () => {
    const { registry, panel } = table(PANEL_MID);
    const prim = primary();
    expect(arbitrateWheel(registry, prim, wheelOver(panel, { deltaY: 100, ctrlKey: true }))).toEqual(NATIVE);
    expect(arbitrateWheel(registry, prim, wheelOver(panel, { deltaY: 100, metaKey: true }))).toEqual(NATIVE);
  });

  it("decides identically in line mode — delta scaling is per-event, so dominance is scale-invariant", () => {
    const { registry, panel } = table(PANEL_MID);
    const prim = primary();
    expect(arbitrateWheel(registry, prim, wheelOver(panel, { deltaY: 3, deltaMode: 1 }))).toEqual(scroll(panel, prim));
    // Line mode changes no decision: exhausted panel + exhausted primary → native.
    const top = table({ ...PANEL_MID, scrollTop: 0 });
    const primTop = fakeEl({ ...SCROLLABLE, scrollTop: 0 });
    expect(arbitrateWheel(top.registry, primTop, wheelOver(top.panel, { deltaY: -3, deltaMode: 1 }))).toEqual(NATIVE);
  });

  it("hears the DEEPEST registered element: inner panel beats outer overlay, inner overlay beats outer panel", () => {
    const outerHost = fakeEl();
    const innerPanel = fakeEl(PANEL_MID);
    const innerOverlay = fakeEl();
    const prim = primary();
    // Inner panel registered alongside an outer overlay → the panel's gesture
    // arbitrates, and the verdict names the INNER panel as the first scroller.
    const mixed = reg([[outerHost, "overlay"], [innerPanel, "panel"]]);
    expect(arbitrateWheel(mixed, prim, fakeWheel({ path: [innerPanel, outerHost], deltaY: 100 }))).toEqual(
      scroll(innerPanel, prim),
    );
    // Inner overlay registered alongside an outer panel → the popup wins.
    const inverted = reg([[outerHost, "panel"], [innerOverlay, "overlay"]]);
    expect(arbitrateWheel(inverted, prim, fakeWheel({ path: [innerOverlay, outerHost], deltaY: 100 }))).toEqual(NATIVE);
  });

  it("re-registers the same element in place (the role follows the LAST registration)", () => {
    const el = fakeEl(PANEL_MID);
    const registry = reg([[el, "overlay"]]);
    const prim = primary();
    expect(arbitrateWheel(registry, prim, fakeWheel({ path: [el], deltaY: 100 }))).toEqual(NATIVE);
    registry.set(el, "panel");
    expect(arbitrateWheel(registry, prim, fakeWheel({ path: [el], deltaY: 100 }))).toEqual(scroll(el, prim));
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
    // …and a gesture over the overlay viewport stays native (never scrolled)
    // (MUT:overlay-role-native: deleting the deepest-hit role check reds this).
    const onWheel = fakeWheel({ path: [viewport], deltaY: 100 });
    expect(arbitrateWheel(captured.scope!.registry, captured.scope!.primary.value, onWheel)).toEqual({ action: "native" });
  });

  it("passing a scope value through the ARIA scrollRole warns in dev AND silently does not register (the documented trap)", () => {
    // R2-c: `scrollRole="primary"` is a one-character misfire of
    // `scopeRole="primary"` — the ARIA prop accepts the string, the ARIA
    // role becomes invalid, and the viewport never becomes the scope's
    // primary (MUT:scrollrole-trap-no-primary: a registration that ignored
    // the prop distinction reds the assertions below). The dev guard
    // warns; the degradation itself is pinned here as the documented
    // behaviour a host would observe.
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
      // The silent degradation, pinned: never the scope's primary…
      // (MUT:scrollrole-trap-overlay-only)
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
   *  provided scope, and the shell installed on the root. The panel starts
   *  with 500px of downward room and 200px upward (a 300px window parked
   *  mid-way over 1000px of content); the primary has 400px down / 100px up. */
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
    pinGeometry(panel, { scrollTop: 200, scrollHeight: 1000, clientHeight: 300 });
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

  // MUT:shell-panel-first — under the #1791 primary-first table this gesture
  // landed on the primary with the panel untouched; only the 2026-12-28 table
  // drives the pointer's panel, so restoring the old table reds this test.
  it("drives the pointer's panel first: preventDefault + panel.scrollBy by the converted pixels", () => {
    const view = buildView();
    try {
      // The panel's downward room is 500 > the 120px gesture: the panel
      // absorbs it all, and the primary gets no residual.
      const event = dispatchWheel(view.row, { deltaY: 120 });
      expect(event.defaultPrevented).toBe(true);
      expect(view.panelScrollBy).toHaveBeenCalledWith({ top: 120, behavior: "auto" });
      expect(view.scrollBy).not.toHaveBeenCalled();
    } finally {
      view.cleanup();
    }
  });

  it("ONE gesture crosses the boundary: clamp to the panel's room, feed the primary the residual", () => {
    const view = buildView();
    try {
      // Panel down room = 1000 − 300 − 420 = 280; the gesture wants 600:
      // the panel gets its exact 280, the primary's relay swallows the 320.
      pinGeometry(view.panel, { scrollTop: 420, scrollHeight: 1000, clientHeight: 300 });
      const event = dispatchWheel(view.row, { deltaY: 600 });
      expect(event.defaultPrevented).toBe(true);
      expect(view.panelScrollBy).toHaveBeenCalledWith({ top: 280, behavior: "auto" });
      expect(view.scrollBy).toHaveBeenCalledWith({ top: 320, behavior: "auto" });
    } finally {
      view.cleanup();
    }
  });

  it("the upward crossing mirrors: clamp to the panel's scrollTop, residual flows up into the primary", () => {
    const view = buildView();
    try {
      // Panel up room = scrollTop 500 (max 700); the gesture wants 600 up:
      // the panel gets 500, the primary relay its 100.
      pinGeometry(view.panel, { scrollTop: 500, scrollHeight: 1000, clientHeight: 300 });
      const event = dispatchWheel(view.row, { deltaY: -600 });
      expect(event.defaultPrevented).toBe(true);
      expect(view.panelScrollBy).toHaveBeenCalledWith({ top: -500, behavior: "auto" });
      expect(view.scrollBy).toHaveBeenCalledWith({ top: -100, behavior: "auto" });
    } finally {
      view.cleanup();
    }
  });

  it("a partial panel room splits the gesture exactly (80px left → the panel gets 80)", () => {
    const view = buildView();
    try {
      // Panel down room = 1000 − 300 − 620 = 80; gesture 300 → panel 80, primary 220.
      pinGeometry(view.panel, { scrollTop: 620, scrollHeight: 1000, clientHeight: 300 });
      dispatchWheel(view.row, { deltaY: 300 });
      expect(view.panelScrollBy).toHaveBeenCalledWith({ top: 80, behavior: "auto" });
      expect(view.scrollBy).toHaveBeenCalledWith({ top: 220, behavior: "auto" });
    } finally {
      view.cleanup();
    }
  });

  it("the relay's own range clamps the residual (80px of primary room takes exactly 80, the rest is dropped)", () => {
    const view = buildView();
    try {
      // Panel down room = 500 (scrollTop 200, max 700): gesture 600 → panel
      // takes 500, residual 100. Primary down room = 500 − 420 = 80.
      pinGeometry(view.primary, { scrollTop: 420, scrollHeight: 1000, clientHeight: 500 });
      const event = dispatchWheel(view.row, { deltaY: 600 });
      expect(event.defaultPrevented).toBe(true);
      expect(view.panelScrollBy).toHaveBeenCalledWith({ top: 500, behavior: "auto" });
      expect(view.scrollBy).toHaveBeenCalledWith({ top: 80, behavior: "auto" });
    } finally {
      view.cleanup();
    }
  });

  it("a sub-ε residual is dropped (the ε floor keeps a no-op scrollBy off the wire)", () => {
    const view = buildView();
    try {
      // Panel down room = 0.75px (above ε → it owns the gesture); a 1px
      // gesture leaves a 0.25px residual — below ε → no primary call.
      pinGeometry(view.panel, { scrollTop: 699.25, scrollHeight: 1000, clientHeight: 300 });
      const event = dispatchWheel(view.row, { deltaY: 1 });
      expect(event.defaultPrevented).toBe(true);
      expect(view.panelScrollBy).toHaveBeenCalledWith({ top: 0.75, behavior: "auto" });
      expect(view.scrollBy).not.toHaveBeenCalled();
    } finally {
      view.cleanup();
    }
  });

  it("0.5px of panel room is exhausted: the primary takes the WHOLE gesture, the panel is untouched", () => {
    const view = buildView();
    try {
      // Panel down room = 0.5px (the ε boundary) → exhausted → the primary
      // takes the whole converted 600px clamped to its own 400px room; a
      // remainder past the primary's end is discarded (second = null).
      pinGeometry(view.panel, { scrollTop: 699.5, scrollHeight: 1000, clientHeight: 300 });
      const event = dispatchWheel(view.row, { deltaY: 600 });
      expect(event.defaultPrevented).toBe(true);
      expect(view.panelScrollBy).not.toHaveBeenCalled();
      expect(view.scrollBy).toHaveBeenCalledWith({ top: 400, behavior: "auto" });
    } finally {
      view.cleanup();
    }
  });

  it("a fully exhausted panel hands the gesture to the primary (nothing goes back to the panel)", () => {
    const view = buildView();
    try {
      pinGeometry(view.panel, { scrollTop: 700, scrollHeight: 1000, clientHeight: 300 });
      const event = dispatchWheel(view.row, { deltaY: 100 });
      expect(event.defaultPrevented).toBe(true);
      expect(view.scrollBy).toHaveBeenCalledWith({ top: 100, behavior: "auto" });
      expect(view.panelScrollBy).not.toHaveBeenCalled();
    } finally {
      view.cleanup();
    }
  });

  it("a primary that cannot travel in the gesture's direction turns a roomy panel native", () => {
    const view = buildView();
    try {
      // Primary at its bottom: 0.5px down is the ε boundary (no relay), and
      // the panel has range DOWN — nobody can take the residual → native.
      pinGeometry(view.primary, { scrollTop: 499.5, scrollHeight: 1000, clientHeight: 500 });
      const event = dispatchWheel(view.row, { deltaY: 100 });
      expect(event.defaultPrevented).toBe(false);
      expect(view.panelScrollBy).not.toHaveBeenCalled();
      expect(view.scrollBy).not.toHaveBeenCalled();
      // 1px of primary room makes the relay exist again: panel first, relay last.
      pinGeometry(view.primary, { scrollTop: 499, scrollHeight: 1000, clientHeight: 500 });
      const relay = dispatchWheel(view.row, { deltaY: 600 });
      expect(relay.defaultPrevented).toBe(true);
      expect(view.panelScrollBy).toHaveBeenCalledWith({ top: 500, behavior: "auto" });
      expect(view.scrollBy).toHaveBeenCalledWith({ top: 1, behavior: "auto" });
    } finally {
      view.cleanup();
    }
  });

  it("a gesture over the primary itself stays native (only a panel is ever arbitrated)", () => {
    const view = buildView();
    try {
      const event = dispatchWheel(view.primary, { deltaY: 100 });
      expect(event.defaultPrevented).toBe(false);
      expect(view.scrollBy).not.toHaveBeenCalled();
      expect(view.panelScrollBy).not.toHaveBeenCalled();
    } finally {
      view.cleanup();
    }
  });

  it("converts line mode against the panel (3 lines × 40px = 120)", () => {
    const view = buildView();
    try {
      dispatchWheel(view.row, { deltaY: 3, deltaMode: 1 });
      expect(view.panelScrollBy).toHaveBeenCalledWith({ top: 120, behavior: "auto" });
      expect(view.scrollBy).not.toHaveBeenCalled();
    } finally {
      view.cleanup();
    }
  });

  // MUT:page-mode-primary-basis — the conversion basis is the PRIMARY's
  // height (500), stable across the hand-off; a basis following `first`
  // makes one page 300px on the panel branch and jumps at the ε boundary
  // (adv R1 S2-1). Restoring that basis reds both tests below.
  it("converts page mode against the PRIMARY's height (one page = 500px)", () => {
    const view = buildView();
    try {
      // The panel's downward room is 500 ≥ the 500px page: the panel
      // absorbs it all.
      dispatchWheel(view.row, { deltaY: 1, deltaMode: 2 });
      expect(view.panelScrollBy).toHaveBeenCalledWith({ top: 500, behavior: "auto" });
      expect(view.scrollBy).not.toHaveBeenCalled();
    } finally {
      view.cleanup();
    }
  });

  it("page mode keeps ONE basis across the ε hand-off (0.5px of panel room still converts 500px)", () => {
    const view = buildView();
    try {
      // Exhausted side: panel down room exactly 0.5px → the primary takes
      // the whole 500px page, clamped to its own 400px room.
      pinGeometry(view.panel, { scrollTop: 699.5, scrollHeight: 1000, clientHeight: 300 });
      dispatchWheel(view.row, { deltaY: 1, deltaMode: 2 });
      expect(view.scrollBy).toHaveBeenCalledWith({ top: 400, behavior: "auto" });
      expect(view.panelScrollBy).not.toHaveBeenCalled();
      // The second dispatch must be judged on its OWN calls: clear the
      // first dispatch's records, or a regression that stops relaying in
      // step 6 would pass on the exhausted step's identical {top: 400}.
      view.scrollBy.mockClear();
      view.panelScrollBy.mockClear();
      // Panel-first side: 0.6px of room — the SAME 500px request (the basis
      // did not jump): the panel takes 0.6 and the primary relays its 400.
      pinGeometry(view.panel, { scrollTop: 699.4, scrollHeight: 1000, clientHeight: 300 });
      dispatchWheel(view.row, { deltaY: 1, deltaMode: 2 });
      // 700 - 699.4 carries binary-fraction noise (0.6000000000000227); the
      // pin asserts the DECISION (0.6px of room → panel first), not the ULP.
      expect(view.panelScrollBy).toHaveBeenCalledWith({ top: expect.closeTo(0.6, 6), behavior: "auto" });
      expect(view.scrollBy).toHaveBeenCalledTimes(1);
      expect(view.scrollBy).toHaveBeenLastCalledWith({ top: 400, behavior: "auto" });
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
