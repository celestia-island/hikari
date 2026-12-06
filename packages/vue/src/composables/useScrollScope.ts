// useScrollScope — the ONE scroll context of a composed view, plus the
// natural-scrolling ARBITER behind it (2026-12 slice, docs-site field
// report: with a trackpad pointer resting on HkSidebar's body, every
// vertical wheel notch was consumed by the sidebar's own
// `overflow-y: auto` — the page stood still while the nav "scrolled".
// User ruling: a vertical scroll intent feeds the scope's PRIMARY
// viewport first; only when the primary is exhausted in that direction
// does the event fall back to the panel's native behaviour. The panel
// keeps its overlay-scrollbar drag and keyboard scrolling untouched).
//
// Vocabulary:
//   - SCOPE — provided once per composed view (HkFaceShell's shell root in
//     document mode; stage mode provides NOTHING — its faces own their
//     scrolling and no arbiter may second-guess it). Carries the registry
//     of participating scrollers.
//   - PRIMARY — the view's main content viewport (HkScrollContainer's
//     viewport). The redirect TARGET. A registration with role "primary"
//     automatically becomes the scope's `primary` ref.
//   - PANEL — a side region (HkSidebar's body) whose wheel events may be
//     redirected to the primary.
//   - OVERLAY — everything else (modals, popovers, selects, tables…).
//     Registered AUTOMATICALLY by attachOverlayScrollbars — "any scroll
//     region in principle hangs on the context" — but never arbitrated:
//     a popup's wheel is the pointer's most specific intent.
//
// The arbiter itself is a PURE function (`arbitrateWheel`) over a plain
// registry snapshot and a WheelEvent-like value; the DOM listener
// (`installScrollScopeArbitration`) is a thin capture-phase shell whose
// only job beyond the decision is the redirect itself (`scrollBy`) — the
// one part a pure function cannot do. Every "native" decision is
// untouched browser behaviour, so absence of a scope is byte-identical to
// the pre-slice library.
//
// Arbiter decision table (in order — the first hit wins):
//   1. ctrl/meta held                    → native (browser zoom chord)
//   2. deltaY = 0 or |deltaX| > |deltaY| → native (horizontal intent;
//      deltaMode scaling multiplies BOTH axes by the same factor, so the
//      dominance comparison is scale-invariant and can run on raw deltas)
//   3. no registered element in composedPath → native
//   4. deepest hit's role ≠ "panel"      → native (primary/overlay are
//      already the pointer's best intent)
//   5. primary missing or not vertically
//      scrollable (scrollHeight ≤ clientHeight + 1) → native
//   6. primary AT the edge in the gesture's
//      direction                          → native (the fallback ruling:
//      an exhausted primary hands the scroll back to the panel)
//   7. otherwise                          → REDIRECT
//
// Vertical only, by construction: RTL never enters the picture (no
// horizontal delta is ever redirected), and deltaMode line/page conversion
// (`wheelDeltaPixels`) feeds only the redirect DISTANCE, never a decision.

import {
  getCurrentInstance,
  getCurrentScope,
  inject,
  onScopeDispose,
  provide,
  ref,
  watchEffect,
  type InjectionKey,
  type Ref,
} from "vue";

import { WHEEL_LINE_PX } from "./useOptionStrip";

/** A scroller's role in its scope. Only "panel" is ever arbitrated. */
export type ScrollRole = "primary" | "panel" | "overlay";

/** The minimal WheelEvent surface the pure arbiter reads — a plain
 *  object satisfies it, so the decision table is unit-testable without
 *  DOM event synthesis. */
export interface WheelEventLike {
  deltaX: number;
  deltaY: number;
  deltaMode: number;
  ctrlKey: boolean;
  metaKey: boolean;
  composedPath(): EventTarget[];
}

/** Outcome of {@link arbitrateWheel}: let the browser do its thing, or
 *  skip the panel and drive the primary. */
export type WheelArbitration = "native" | "redirect";

/** The scope's live registrations, keyed by element (a re-register of the
 *  same element updates its role in place). Readonly to consumers. */
export type ScrollScopeRegistry = ReadonlyMap<HTMLElement, ScrollRole>;

/** One line-pixel of Firefox line-mode wheel (deltaMode 1) — the same
 *  constant the option strip pans by; a second literal here would let the
 *  two drift apart silently. */
export const SCROLL_WHEEL_LINE_PX = WHEEL_LINE_PX;

/**
 * Normalize a wheel event's deltas into CSS pixels. deltaMode 0 passes
 * through; 1 (lines) scales by {@link SCROLL_WHEEL_LINE_PX}; 2 (pages —
 * effectively extinct, kept for honesty) scales by the page height in
 * pixels, passing through untouched when no measurable page height is
 * available (a zero-height primary cannot scroll anyway).
 */
export function wheelDeltaPixels(
  event: Pick<WheelEventLike, "deltaMode" | "deltaX" | "deltaY">,
  pagePx: number,
): { x: number; y: number } {
  const factor = event.deltaMode === 1
    ? SCROLL_WHEEL_LINE_PX
    : event.deltaMode === 2
      ? (pagePx > 0 ? pagePx : 1)
      : 1;
  return { x: event.deltaX * factor, y: event.deltaY * factor };
}

/** Whether `el` still has vertical scroll range: content at least a pixel
 *  beyond the box. The +1 tolerates fractional scrollHeight rounding. */
function verticallyScrollable(el: HTMLElement): boolean {
  return el.scrollHeight > el.clientHeight + 1;
}

/** Whether `el` sits at the vertical edge the gesture pushes toward: an
 *  up-gesture at scrollTop 0, or a down-gesture with the content's bottom
 *  flush against the viewport (the −1 mirrors the scrollable test's
 *  fractional tolerance). */
function atVerticalEdge(el: HTMLElement, directionDown: boolean): boolean {
  if (directionDown) {
    return el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
  }
  return el.scrollTop <= 0;
}

/**
 * The PURE arbiter. Reads only the registry snapshot, the primary's scroll
 * geometry and the event's own numbers — performs no scrolling, prevents
 * nothing. The thin shell performs the redirect this returns.
 *
 * See the module header for the full decision table.
 */
export function arbitrateWheel(
  registry: ScrollScopeRegistry,
  primary: HTMLElement | null,
  event: WheelEventLike,
): WheelArbitration {
  // 1. A ctrl/meta wheel is a zoom chord, never a scroll intent.
  if (event.ctrlKey || event.metaKey) return "native";
  // 2. Vertical intent only. (Delta scaling is per-EVENT, so both axes
  //    share one deltaMode and one factor — the raw comparison is the
  //    normalized one.)
  if (event.deltaY === 0 || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
    return "native";
  }
  // 3. Deepest registered element under the pointer: composedPath runs
  //    innermost → outermost, so the FIRST registry hit is the deepest.
  const path = event.composedPath();
  let role: ScrollRole | undefined;
  for (const node of path) {
    const hit = registry.get(node as HTMLElement);
    if (hit !== undefined) {
      role = hit;
      break;
    }
  }
  if (role === undefined) return "native";
  // 4. Only panels arbitrate — a pointer over the primary or over an
  //    overlay is already pointing at its most specific scroller.
  if (role !== "panel") return "native";
  // 5. No primary, or a primary with nothing to scroll: the panel keeps
  //    the gesture (its own native scrolling is the only scroll there is).
  if (!primary || !verticallyScrollable(primary)) return "native";
  // 6. The fallback ruling: an exhausted primary hands the event BACK to
  //    the panel, so the reader finishes a nav list instead of bouncing
  //    between two half-scrolled views.
  if (atVerticalEdge(primary, event.deltaY > 0)) return "native";
  // 7. The redirect.
  return "redirect";
}

/** A scroll scope: the registry of participating scrollers plus the
 *  primary the arbiter drives. */
export interface ScrollScope {
  id: string;
  /** The scope's main content viewport — auto-filled by the first live
   *  "primary" registration (last one wins while several exist). */
  primary: Ref<HTMLElement | null>;
  /** The live registrations. Readonly; mutate only via register. */
  registry: ScrollScopeRegistry;
  /** Join `el` to the scope. Auto-unregisters when the calling effect
   *  scope dies (a component's unmount); the returned function unregisters
   *  early and is idempotent. */
  register(el: HTMLElement, role: ScrollRole): () => void;
  /** Serializable snapshot for tests and debugging — the ONLY supported
   *  way to observe scope internals from a test. */
  debugState(): {
    id: string;
    /** The element `primary` points at (identity for assertions). */
    primary: HTMLElement | null;
    /** Live registration count per role. */
    counts: Record<ScrollRole, number>;
  };
}

const SCROLL_SCOPE_KEY: InjectionKey<ScrollScope> = Symbol("hk-scroll-scope");

export interface ProvideScrollScopeOptions {
  /** Diagnostic scope id (surfaced through debugState). */
  id?: string;
  /** The element the capture-phase arbiter listens on. Read refs inside
   *  the getter (a template ref resolves AFTER mount) — the installer
   *  re-runs on ref changes and uninstalls from a swapped-out element.
   *  Omitted = the scope exists but never intercepts wheel events (tests,
   *  bespoke hosts that install {@link installScrollScopeArbitration}
   *  themselves). */
  root?: () => HTMLElement | null;
}

/**
 * Provide the nearest scroll scope to this component subtree. Call once,
 * synchronously in setup (HkFaceShell does it for its shell root in
 * document mode; HkAdminShell composes that shell and inherits).
 */
export function provideScrollScope(opts: ProvideScrollScopeOptions = {}): ScrollScope {
  const registry = new Map<HTMLElement, ScrollRole>();
  const primary = ref<HTMLElement | null>(null);

  /** Derive `primary` from the registry: the last live "primary"
   *  registration wins; an unregistered primary clears itself. */
  const recomputePrimary = () => {
    let next: HTMLElement | null = null;
    for (const [el, role] of registry) {
      if (role === "primary") next = el;
    }
    primary.value = next;
  };

  const register = (el: HTMLElement, role: ScrollRole): (() => void) => {
    registry.set(el, role);
    recomputePrimary();
    let gone = false;
    const unregister = () => {
      if (gone) return;
      gone = true;
      if (registry.get(el) === role) registry.delete(el);
      recomputePrimary();
    };
    // Component-side cleanup: the calling component's setup scope dies on
    // unmount, taking the registration with it.
    if (getCurrentScope()) onScopeDispose(unregister);
    return unregister;
  };

  const scope: ScrollScope = {
    id: opts.id ?? "hk-scroll-scope",
    primary,
    registry,
    register,
    debugState() {
      const counts: Record<ScrollRole, number> = { primary: 0, panel: 0, overlay: 0 };
      for (const role of registry.values()) counts[role] += 1;
      return { id: scope.id, primary: primary.value, counts };
    },
  };

  provide(SCROLL_SCOPE_KEY, scope);

  if (opts.root) {
    // Keep the arbiter on the root element's CURRENT identity: a
    // ref-reading getter flips null → element after mount (flush "post",
    // the DOM exists by then) and the listener moves with it.
    let installed: { el: HTMLElement; off: () => void } | null = null;
    const sync = () => {
      const el = opts.root ? opts.root() : null;
      if (installed && installed.el === el) return;
      installed?.off();
      installed = el ? { el, off: installScrollScopeArbitration(el, scope) } : null;
    };
    const stop = watchEffect(sync, { flush: "post" });
    const teardown = () => {
      stop();
      installed?.off();
      installed = null;
    };
    if (getCurrentScope()) onScopeDispose(teardown);
  }

  return scope;
}

/** Inject the nearest provided scope — null when there is none (no scope
 *  is a supported posture: standalone sidebars keep native scrolling). */
export function useScrollScope(): ScrollScope | null {
  // inject() outside a live component instance only warns and misses; the
  // instance guard keeps direct calls (tests, plain helpers) silent-null.
  if (!getCurrentInstance()) return null;
  return inject(SCROLL_SCOPE_KEY, null);
}

/**
 * The thin DOM shell around {@link arbitrateWheel}: a capture-phase,
 * non-passive wheel listener on `root`. Capture so the decision runs
 * before any target-side default scrolling; non-passive so preventDefault
 * is honoured. On "redirect" it skips the panel under the pointer and
 * drives the primary by the same pixel distance the gesture carried
 * (`wheelDeltaPixels` against the primary's own page height).
 * Returns the uninstaller.
 */
export function installScrollScopeArbitration(
  root: HTMLElement,
  scope: ScrollScope,
): () => void {
  const onWheel = (event: WheelEvent) => {
    const primary = scope.primary.value;
    if (arbitrateWheel(scope.registry, primary, event) !== "redirect") return;
    const { y } = wheelDeltaPixels(event, primary ? primary.clientHeight : 0);
    event.preventDefault();
    primary!.scrollBy({ top: y, behavior: "auto" });
  };
  root.addEventListener("wheel", onWheel, { capture: true, passive: false });
  return () => {
    root.removeEventListener("wheel", onWheel, { capture: true });
  };
}
