// useScrollScope — the ONE scroll context of a composed view, plus the
// natural-scrolling ARBITER behind it (2026-12 slice, docs-site field
// report: with a trackpad pointer resting on HkSidebar's body, every
// vertical wheel notch was consumed by the sidebar's own
// `overflow-y: auto` — the page stood still while the nav "scrolled".
// The #1791 ruling that followed — primary viewport first, the panel only
// once the primary was exhausted — was reported as a defect in turn
// (2026-12-28: "the sidebar has to wait for the content to scroll to its
// end"). The 2026-12-28 USER RULING supersedes it: the POINTER'S surface
// goes first, with a same-event hand-off. The panel under the pointer keeps
// the gesture while it still has range; when it runs out, the primary takes
// the event, and a gesture that runs past the panel's end feeds its residual
// straight on to the primary inside the SAME event. The panel keeps its
// overlay-scrollbar drag and keyboard scrolling untouched).
//
// Vocabulary:
//   - SCOPE — provided once per composed view (HkFaceShell's shell root in
//     document mode; stage mode provides NOTHING — its faces own their
//     scrolling and no arbiter may second-guess it). Carries the registry
//     of participating scrollers.
//   - PRIMARY — the view's main content viewport (HkScrollContainer's
//     viewport). The RELAY target: the arbiter feeds it the gesture once the
//     pointer's panel is exhausted toward it, or the residual of a gesture
//     the panel could not absorb. A registration with role "primary"
//     automatically becomes the scope's `primary` ref.
//   - PANEL — a side region (HkSidebar's body), the pointer's own surface:
//     its wheel events may be driven by the arbiter while it has range and
//     handed off to the primary when it does not.
//   - OVERLAY — everything else (modals, popovers, selects, tables…).
//     Registered AUTOMATICALLY by attachOverlayScrollbars — "any scroll
//     region in principle hangs on the context" — but never arbitrated:
//     a popup's wheel is the pointer's most specific intent.
//
// The arbiter itself is a PURE function (`arbitrateWheel`) over a plain
// registry snapshot and a WheelEvent-like value; the DOM listener
// (`installScrollScopeArbitration`) is a thin capture-phase shell whose
// only job beyond the decision is the scroll it performs (`scrollBy`) — the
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
//   5. the deepest hit is a panel, and it is EXHAUSTED toward the gesture
//      (remaining range ≤ 0.5px) → SCROLL{first: primary, second: null}
//      when a primary exists with range toward the gesture: the WHOLE
//      converted pixel distance goes to the primary (a remainder past the
//      primary's own end is dropped). Otherwise → native — the panel keeps
//      the event, and its `overscroll-behavior: contain` already blocks
//      chaining. (An unscrollable panel lands here too: its range is 0 ≤ ε.)
//   6. the deepest hit is a panel with range toward the gesture (> 0.5px)
//      → SCROLL{first: panel, second: primary} when a primary exists with
//      range toward the gesture: the shell drives the panel by the gesture's
//      pixel distance CLAMPED to the panel's remaining range, and feeds the
//      residual (what the panel could not absorb) straight into the primary
//      within the SAME event — itself clamped to the primary's remaining
//      range, so a continuous gesture crosses the nav→viewport boundary
//      without waiting for the next wheel notch. Otherwise → native — the
//      panel scrolls natively and nobody can take the residual.
//
// Steps 5 and 6 are the 2026-12-28 inversion of #1791, which sent the panel
// native until the primary was exhausted: the pointer's panel takes the
// gesture while it has range, the primary takes it WHOLE once the panel is
// exhausted toward the gesture, and a residual relays only while the
// primary still has more than ε of room. A gesture with no usable primary
// is native — the panel keeps it, and its `overscroll-behavior: contain`
// stops the chain at its edge.
//
// Known boundary (accepted for this slice, R1): step 2 lets only a
// vertical-dominant (or tied) gesture arbitrate. A diagonal gesture whose
// |deltaX| DOMINATES goes native — the panel scrolls it natively (the
// ruling's own outcome for the panel), but the hand-off never runs for that
// form. Today's panels are vertical-only scrollers, so the dominant-x form
// is out of the ruling's scope; feeding the dx component into the hand-off
// would be the follow-up if a horizontally-scrolling panel ever needs it.
//
// Teleport note: registration follows the VUE tree (provide/inject), the
// arbiter follows the DOM. A panel rendered through a Teleport — the mobile
// HkDrawer surface, for one — still REGISTERS (the component tree is
// intact) but the arbiter never HEARS it: its wheel events travel the
// teleport target's DOM path and never cross the scope root. That is
// correct by coincidence today (the drawer is the pointer's most specific
// intent anyway); a future policy that must cover teleport surfaces has to
// install the arbiter with an explicit root on the teleport target —
// provideScrollScope's `root` getter cannot reach there on its own.
//
// Vertical only, by construction: RTL never enters the picture (no
// horizontal delta is ever arbitrated), and deltaMode line/page conversion
// (`wheelDeltaPixels`) feeds only the scrolled DISTANCE, never a decision.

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

/** Outcome of {@link arbitrateWheel}. "native" is untouched browser
 *  behaviour; a scroll verdict names the FIRST scroller the shell drives —
 *  the deepest panel under the pointer, or the primary when that panel is
 *  exhausted toward the gesture — and the SECOND scroller the residual may
 *  ride on to (the primary, when the panel took the gesture and can relay;
 *  null only when the primary took the whole event — a panel gesture with
 *  nobody to relay to is NATIVE, never a verdict). */
export type WheelArbitration =
  | { action: "native" }
  | { action: "scroll"; first: HTMLElement; second: HTMLElement | null };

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
 * available (a zero-height scroller cannot scroll anyway).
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

/** Sub-pixel slack for measuring "no range left": a fraction of a pixel
 *  cannot render as scroll travel, so reading it as range would spend the
 *  gesture on an invisible move. The R1 fix retired the old ±1px window,
 *  which read a real 1px of remaining travel as exhausted and swallowed
 *  the viewport's last pixel. */
const EXHAUSTED_EPSILON_PX = 0.5;

/** How many pixels `el` can still travel toward the gesture's direction:
 *  up measures the distance to the content's top, down the distance to
 *  its bottom. Never negative. */
function remainingScrollRange(el: HTMLElement, directionDown: boolean): number {
  const max = el.scrollHeight - el.clientHeight;
  return Math.max(directionDown ? max - el.scrollTop : el.scrollTop, 0);
}

/** Whether `el` is EXHAUSTED toward the gesture's direction: at most ε
 *  (0.5px) of sub-pixel travel remains — unrenderable as a scroll, which
 *  is what hands a panel's gesture to the primary, and what decides whether
 *  either scroller may take (or relay) the gesture at all. */
function exhaustedToward(el: HTMLElement, directionDown: boolean): boolean {
  return remainingScrollRange(el, directionDown) <= EXHAUSTED_EPSILON_PX;
}

/**
 * The PURE arbiter. Reads only the registry snapshot, the primary's scroll
 * geometry and the event's own numbers — performs no scrolling, prevents
 * nothing. The thin shell performs the scroll this returns.
 *
 * See the module header for the full decision table.
 */
export function arbitrateWheel(
  registry: ScrollScopeRegistry,
  primary: HTMLElement | null,
  event: WheelEventLike,
): WheelArbitration {
  // 1. A ctrl/meta wheel is a zoom chord, never a scroll intent.
  if (event.ctrlKey || event.metaKey) return { action: "native" };
  // 2. Vertical intent only. (Delta scaling is per-EVENT, so both axes
  //    share one deltaMode and one factor — the raw comparison is the
  //    normalized one.) Documented boundary: a DIAGONAL gesture whose
  //    |deltaX| dominates goes native — the panel scrolls that form
  //    natively (see the module header).
  if (event.deltaY === 0 || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
    return { action: "native" };
  }
  // 3. Deepest registered element under the pointer: composedPath runs
  //    innermost → outermost, so the FIRST registry hit is the deepest.
  const path = event.composedPath();
  let deepest: HTMLElement | undefined;
  let role: ScrollRole | undefined;
  for (const node of path) {
    const el = node as HTMLElement;
    const hit = registry.get(el);
    if (hit !== undefined) {
      deepest = el;
      role = hit;
      break;
    }
  }
  if (role === undefined || deepest === undefined) return { action: "native" };
  // 4. Only panels arbitrate — a pointer over the primary or over an
  //    overlay is already pointing at its most specific scroller.
  if (role !== "panel") return { action: "native" };
  // 5/6. Pointer surface first (2026-12-28 ruling, superseding #1791's
  //    primary-first table): the panel under the pointer takes the gesture
  //    while it has range toward the gesture, and the primary is the relay /
  //    the taker once that range is gone. ANY verdict needs a usable
  //    primary — present with more than ε of range toward the gesture;
  //    without one the event is native, so a panel with range scrolls
  //    natively and its `overscroll-behavior: contain` stops the chain at
  //    its edge. With one: an exhausted panel hands the primary the WHOLE
  //    gesture (step 5), a panel with room takes it first and relays the
  //    residual (step 6).
  const down = event.deltaY > 0;
  const primaryCanTravel = primary !== null && !exhaustedToward(primary, down);
  if (exhaustedToward(deepest, down)) {
    // 5. The panel is at its edge toward the gesture: the primary takes the
    //    WHOLE converted pixel distance (the shell drops a remainder past
    //    the primary's own end). Without a usable primary the panel keeps
    //    the event whole.
    if (!primary || !primaryCanTravel) return { action: "native" };
    return { action: "scroll", first: primary, second: null };
  }
  // 6. The panel has room: it goes FIRST, together with the primary as the
  //    relay for whatever the panel cannot absorb within the same event.
  //    Without a usable primary there is nobody to relay to — native.
  if (!primary || !primaryCanTravel) return { action: "native" };
  return { action: "scroll", first: deepest, second: primary };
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
 * is honoured. On "scroll" it converts the gesture's pixel distance
 * (`wheelDeltaPixels` against the PRIMARY's page height — one page is one
 * primary viewport whichever scroller the verdict names),
 * prevents the default, drives that scroller CLAMPED to the range it still
 * has, and — when a SECOND scroller is named — feeds it the residual (what
 * the first could not absorb) within the same event, itself clamped to the
 * second's remaining range (the ≤ ε floor keeps a deterministic no-op
 * `scrollBy` off the wire). So a continuous gesture crosses the
 * nav→viewport boundary without waiting for the next wheel notch.
 * Returns the uninstaller.
 */
export function installScrollScopeArbitration(
  root: HTMLElement,
  scope: ScrollScope,
): () => void {
  const onWheel = (event: WheelEvent) => {
    const primary = scope.primary.value;
    const verdict = arbitrateWheel(scope.registry, primary, event);
    if (verdict.action !== "scroll") return;
    const { first, second } = verdict;
    // The scroll. The verdict guarantees `first` has more than ε of range
    // toward the gesture, so `applied` is positive — and a LIVE primary
    // (both scroll branches require one), so the page-mode conversion basis
    // is always the primary's height: one page is one primary viewport
    // whether the gesture lands on the panel, on the primary, or crosses
    // the hand-off mid-gesture (adv R1 S2-1: a basis following `first`
    // jumped 500px→300px across a 0.1px ε boundary in page mode).
    const { y } = wheelDeltaPixels(event, primary ? primary.clientHeight : first.clientHeight);
    const down = y >= 0;
    const requested = Math.abs(y);
    const applied = Math.min(requested, remainingScrollRange(first, down));
    event.preventDefault();
    first.scrollBy({ top: down ? applied : -applied, behavior: "auto" });
    const residual = requested - applied;
    if (residual > 0 && second) {
      // The residual rides on into the SECOND scroller only as far as that
      // scroller still has range: native chaining would hand the remainder
      // to ancestors, which this ruling has no reach into — a direction the
      // relay cannot travel simply drops the residual. The ≤ ε floor keeps
      // the deterministic no-op scrollBy off the wire.
      const secondRoom = remainingScrollRange(second, down);
      const secondShare = Math.min(residual, secondRoom);
      if (secondShare > EXHAUSTED_EPSILON_PX) {
        second.scrollBy({ top: down ? secondShare : -secondShare, behavior: "auto" });
      }
    }
  };
  root.addEventListener("wheel", onWheel, { capture: true, passive: false });
  return () => {
    root.removeEventListener("wheel", onWheel, { capture: true });
  };
}
