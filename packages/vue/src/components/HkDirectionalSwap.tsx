/**
 * HkDirectionalSwap — the state-keyed, DIRECTION-AWARE content swap.
 *
 * The sibling of HkCrossfade, for the one job a pure dissolve cannot
 * express: a swap where the reader moved FORWARD or BACK, and the motion
 * should say so. Panes slide in from one side and out to the other while
 * they cross-fade — the vocabulary a step flow, a wizard, an onboarding
 * carousel and a source/preview toggle all speak.
 *
 * Why a separate component and not a prop on HkCrossfade: that component's
 * contract is "pure opacity, no transform, EVER" — its consumers (sidebar
 * rail swap, login steps, tabs, settings) rely on the dissolve never
 * translating anything, because a translated live region is a different
 * layout. Adding motion there would silently change every one of them.
 *
 * Contracts this carries, all of them learned by the family's own swaps:
 *
 *  - CONCURRENT, IN ONE CELL. Old and new occupy the same grid cell
 *    (HkCrossfade's geometry), so the surface keeps the taller
 *    generation's height for the whole exchange — a swap can never
 *    collapse the page mid-animation. No `mode="out-in"`: that would
 *    reintroduce an exit blank.
 *  - DIRECTION IS DATA, NOT A CLASS THE HOST HAS TO REMEMBER. `direction`
 *    flips the travel axis per swap: forward enters from the end edge and
 *    leaves through the start edge; back mirrors. RTL mirrors again (the
 *    stylesheet flips on `[dir="rtl"]`).
 *  - THE LEAVING COPY IS DEAD CONTENT. It gets `inert` + `aria-hidden` for
 *    the dissolve, so it leaves the tab order and the accessibility tree —
 *    a frozen duplicate of a pane is otherwise reachable by Tab and by a
 *    screen reader's virtual cursor.
 *  - REDUCED MOTION KEEPS THE FADE, DROPS THE TRAVEL. Translation is the
 *    part motion-sensitive readers ask to be spared; a short opacity
 *    exchange carries the change of state without it. (`HkPhaseTransition`
 *    precedent.)
 *  - CLIENT-ONLY. It measures nothing, but its Transition runs on the
 *    client; SSR renders the first generation only, which is the no-JS
 *    baseline hosts already ship.
 *  - A STALL WATCHDOG, same shape as HkCrossfade's: if the browser wedges
 *    the Transition engine (rAF frozen), the frozen leaving item is swept
 *    and the wrapper is dropped so keys apply synchronously from then on.
 *  - `animateHeight` (OPT-IN, default off) softens the one geometry this
 *    grid cannot express: the cell keeps the TALLER generation's height
 *    for the whole exchange, so a swap between different-height panes
 *    still snaps — taller the moment the exchange starts, shorter the
 *    frame it ends (measured on the docs shell's preview/source card,
 *    2026-11-29: 360px → 278px in ONE frame). With the prop on, the
 *    wrapper tweens from the height it had BEFORE the incoming copy
 *    inserted (read in the leaving copy's before-hook — by the enter
 *    hook the row has already grown to the taller generation) to the
 *    incoming generation's OWN height (read with the item un-stretched:
 *    a grid item renders at the row's height, i.e. the outgoing copy's),
 *    over the same duration/easing as the travel, and releases back to
 *    auto once BOTH the enter has settled AND no leaving copy remains in
 *    the cell — either alone would jump. Reduced motion (duration 0)
 *    keeps the snap — the instant change IS that preference. A faster
 *    follow-up swap interrupts the running exchange: Vue cancels the
 *    enter, the tween STAYS ARMED at its animated mid-state, the next
 *    before-leave reads that as its start, and the next enter re-freezes
 *    from it without a jump. The Transition's own teardown (the host
 *    flipping to `disabled`, a watchdog sweep, unmount) is what releases
 *    a stranded tween.
 *  - The first cut of this tween (2026-11-29) never ran in a browser:
 *    it read BOTH ends after the insertion, so `from` and `target` were
 *    the same stretched row height and the whole change happened at the
 *    release (measured live 2026-11-30: writes 200px → 200px, the host
 *    flat for the exchange, a 200 → 189 snap the frame it ended). The
 *    tests were green because happy-dom has no layout and the stubbed
 *    heights ignored the stretch; they now model the grid (see the
 *    `stubGrid` pins).
 *  - Two contracts the tween assumes of its host. (a) Hosts do not pin
 *    `height`/`min-height` on `.hk-dswap-item`: an explicit box defeats
 *    the un-stretched read — the read returns the pin, and a pin at the
 *    row is the no-op again (see `readUnstretchedHeight`); hosts size
 *    the pane, the item's child. (b) The host is BORDER-BOX with no
 *    padding or border of its own: the reads are `getBoundingClientRect`
 *    figures (border-box, fractional) and are written into `height`,
 *    which under `box-sizing: content-box` is the content box — a padded
 *    or bordered `.hk-dswap` would offset the tween by its box extra
 *    (the docs shell's host is border-box with neither, so the target
 *    path is exact).
 */

import { defineComponent, onBeforeUnmount, ref, Transition, watch, type PropType, type VNode } from "vue";

import { useReportedTransition } from "../composables/useReportedTransition";
import "./HkDirectionalSwap.scss";

/** Travel distance, CSS px. Deliberately small: this is a change of
 *  position, not a page slide — 24px (the step flow's value) reads as
 *  motion without dragging attention off the content. Hosts override via
 *  `--hk-swap-travel`. */
const DEFAULT_TRAVEL_PX = 24;

/** The watchdog's window: long enough that a healthy swap (one duration,
 *  eased out) has certainly finished, short enough that a reader never
 *  stares at a wedged surface. */
const WATCHDOG_MS = 1200;

/** How long the animation bus must consider this component busy; the
 *  watchdog and the bus disagree on purpose (the bus follows the nominal
 *  duration, the watchdog waits out the worst case). */
const REPORT_MS = 400;

/** Which way the reader moved. See the module note. */
export type SwapDirection = "forward" | "back";

/**
 * The direction a key change implies, given the two ends' positions in the
 * host's own sequence. Pure, so a host can pin it without a DOM.
 *
 * Unknown positions (either key absent from `order`) resolve FORWARD: a
 * content swap that is not a step (a tab, a mode toggle) still wants a
 * consistent, repeatable direction rather than a flicker between two.
 */
export function resolveSwapDirection(
  order: ReadonlyArray<string | number>,
  previous: string | number,
  next: string | number,
): SwapDirection {
  const a = order.indexOf(previous);
  const b = order.indexOf(next);
  if (a < 0 || b < 0) return "forward";
  return b < a ? "back" : "forward";
}

/**
 * Read a grid item's OWN content height. Under the cell's geometry a
 * grid item stretches to the row (the taller generation), so its
 * rendered height is the outgoing copy's; `align-self: start` sizes it
 * to its content for the read. The item's inline `align-self` is put
 * back exactly as it was — value AND priority — so a style the item
 * arrived with survives. Exported for its own pin: the swap creates the
 * item in the same tick its enter hook reads it, so no test can hand it
 * a prior inline style through the component.
 *
 * CONTRACT: the item's box belongs to the component — hosts must not pin
 * `height` or `min-height` on `.hk-dswap-item`. Un-stretching defeats the
 * ROW, not an explicit box: a pinned item reads its PIN — the explicit
 * box wins over both the row stretch and the content height — and a pin
 * at the row turns the tween back into the no-op this component just
 * fixed (measured, Chrome 155, R5: with the item pinned to the row's
 * 240px, stretched and un-stretched both read 240 while the content is
 * 100). Hosts size the PANE (the item's child); that is where the docs
 * shell's band-fill lives, and this read runs before its attribute
 * exists. The read is the FRACTIONAL layout height
 * (`getBoundingClientRect`), not the integer-rounded `offsetHeight` —
 * the tween then ends exactly where the released `auto` lands, with no
 * sub-pixel step at the release frame.
 */
export function readUnstretchedHeight(item: HTMLElement): number {
  const prior = item.style.getPropertyValue("align-self");
  const priority = item.style.getPropertyPriority("align-self");
  item.style.alignSelf = "start";
  const height = item.getBoundingClientRect().height;
  if (prior) item.style.setProperty("align-self", prior, priority);
  else item.style.removeProperty("align-self");
  return height;
}

export default defineComponent({
  name: "HkDirectionalSwap",
  props: {
    /** Identity of the content on stage; changing it starts the swap. */
    swapKey: { type: [String, Number] as PropType<string | number>, required: true },
    /** Travel direction of THIS swap. Hosts that own a sequence can derive
     *  it with `resolveSwapDirection`; a plain toggle passes `"forward"`. */
    direction: {
      type: String as PropType<SwapDirection>,
      default: "forward",
    },
    /** Travel axis. `horizontal` (the default) is the reading-direction
     *  vocabulary: forward enters from the end edge. `vertical` is for
     *  stacked surfaces (a wizard moving down a page). */
    axis: {
      type: String as PropType<"horizontal" | "vertical">,
      default: "horizontal",
    },
    /** Exchange duration, ms. Family default 300. */
    duration: { type: Number, default: 300 },
    /** Travel distance, px. */
    travel: { type: Number, default: DEFAULT_TRAVEL_PX },
    /** Drop the Transition wrapper entirely (synchronous key swaps) — the
     *  escape a host uses when it knows the engine is wedged, and what the
     *  watchdog switches to on its own. */
    disabled: { type: Boolean, default: false },
    /** Animate the wrapper's height across the exchange (see the module
     *  note). Default off: every existing host keeps the grid's snap. */
    animateHeight: { type: Boolean, default: false },
    tag: { type: String, default: "div" },
  },
  emits: {
    /** Fired once the exchange settles — hosts forward this to their own
     *  scrollers/focus management, the HkTransitionContainer contract. */
    swap: (_payload: { key: string | number; previous: string | number; direction: SwapDirection }) => true,
  },
  setup(props, { slots, emit }) {
    const hostRef = ref<HTMLElement | null>(null);
    // Set when the watchdog had to unwedge the engine; the render then
    // drops the Transition so keys apply synchronously until the next swap
    // re-arms it (same one-tick recovery as HkCrossfade).
    const suppress = ref(false);

    const report = useReportedTransition(() => REPORT_MS + props.duration);
    let pending = 0;
    const armReport = (): void => {
      pending += 1;
      report.run();
    };
    const settleReport = (): void => {
      pending = Math.max(0, pending - 1);
      if (pending === 0) report.cancel();
    };

    let previousKey: string | number = props.swapKey;

    /** Mark a leaving item inert (out of the tab order and the a11y tree)
     *  for the dissolve; restore on a cancelled leave so a live copy is
     *  never left inert. */
    function setLeavingInert(el: Element | null | undefined, on: boolean): void {
      if (!el) return;
      if (on) {
        el.setAttribute("inert", "");
        el.setAttribute("aria-hidden", "true");
        return;
      }
      el.removeAttribute("inert");
      el.removeAttribute("aria-hidden");
    }

    let watchdog: ReturnType<typeof setTimeout> | null = null;

    // ── height animation (`animateHeight`) ──────────────────────────────
    // Direct DOM on purpose: the freeze and the target must land around a
    // FORCED LAYOUT, in the same tick the incoming item inserts — a
    // reactive attr would arrive with the patch, collapsing the freeze and
    // the target into one style recalc (no transition). NO animation
    // frames anywhere: a frame-gated target write starves in background
    // tabs, automation and throttled pages (measured — the tween then
    // silently degrades to a snap), while the forced-layout sandwich
    // tweens identically everywhere, on the clock CSS transitions already
    // run on. NOTE for future edits: keep `height` OUT of the
    // `hostProps.style` object above — Vue patches style keys it rendered
    // and would silently reset our inline tween height on the next render;
    // these writes live outside the vnode on purpose.
    /** The exchange's START height: the host as it stood before the
     *  incoming copy inserted, read in the leaving copy's before-hook —
     *  the last moment the cell holds the outgoing generation alone. By
     *  the enter hook it is too late: the insertion has already grown
     *  the row to the taller generation (measured live: the host reads
     *  189 at rest and 200 the instant the taller copy lands). With a
     *  leaving copy still in the cell the host's rect height is the
     *  ROW (the taller copy), not the rendered height — so this read is
     *  only true while the tween is still ARMED (an interrupted exchange
     *  reads its animated mid-state here) or while the cell holds one
     *  generation (a swap from rest). Null until a leave arms it; a
     *  leave-less enter (none today — the component renders no `appear`)
     *  falls back to the host's own height. Consumed by the next begin,
     *  whatever it then decides; cleared again by the Transition's
     *  teardown and the watchdog sweep. */
    let restHeight: number | null = null;
    /** The running exchange's settled state. The explicit height
     *  releases only when the enter has settled (the tween is at its
     *  target) AND no leaving copy remains (the cell's `auto` resolves
     *  to that target); see `settleHeightAnimation`. */
    let enterSettled = false;
    let leaving = 0;
    /** The element the armed tween lives on and the inline height it
     *  wrote there (see `endHeightAnimation`). */
    let armedHost: HTMLElement | null = null;
    let armedHeight = "";

    /** Arm the tween: freeze the wrapper at the pre-insertion height,
     *  flush, then step to the incoming generation's own height — the
     *  forced layout between the two writes is what makes them a
     *  before/after pair. No-ops when the prop is off, the effective
     *  duration is zero (reduced motion keeps the snap by design), or
     *  either height is unreadable (a hidden or not-yet-laid-out surface
     *  reports 0 — animating to/from 0 would collapse the card; the snap
     *  is the safe face there, same as reduced motion). */
    function beginHeightAnimation(incoming: Element): void {
      // Consumed first, unconditionally: a value read for THIS exchange
      // must never survive into the next one, whatever returns below.
      const start = restHeight;
      restHeight = null;
      if (!props.animateHeight) return;
      if (motionDuration() === 0) return;
      const host = hostRef.value;
      if (!host) return;
      const item = incoming as HTMLElement;
      // The cell's grid items STRETCH to the row, and the row is the
      // taller generation — so the incoming item's rendered height is
      // the OUTGOING copy's (measured live on the docs shell's card:
      // both copies read 200 while the incoming pane is 189; the tween
      // wrote 200px → 200px and never ran). Read it un-stretched; item
      // alignment does not move the row (content-sized), so the host
      // read below is unaffected.
      const target = readUnstretchedHeight(item);
      const from = start ?? host.getBoundingClientRect().height;
      if (from === 0 || target === 0) return;
      host.style.height = `${from}px`;
      // Flush so the frozen height is the transition's computed start
      // (a same-frame change from auto would jump instead of tween).
      void host.getBoundingClientRect().height;
      armedHost = host;
      host.setAttribute("data-height-anim", "");
      host.style.height = `${target}px`;
      // Remember what the STORE says our own write is, not what we passed
      // it: a style declaration parses and re-serialises at set time, so
      // `${target}px` need not come back byte-identical (`188.7265625px`
      // reads back as `188.726563px` under happy-dom; a browser's own
      // re-serialisation is whatever it is — the point of reading the
      // value BACK is that this code does not have to know which).
      // The read is SYNCHRONOUS — a declaration list, not a computed
      // style — so no layout or frame is involved. Comparing the release
      // against the read-back puts BOTH sides through the same serialiser:
      // exact, with no tolerance window a host write could hide in. (The
      // synchronous read-back is an engine property, not something a
      // happy-dom pin can prove; the pin below covers the CONSEQUENCE —
      // that our own write is cleared and a host write is not.)
      armedHeight = host.style.height;
    }

    /** Release the explicit height back to auto and disarm the
     *  transition. Guarded on the armed attribute so it only ever
     *  unwinds THIS component's own writes: an unarmed call (default-off
     *  host, or a second after-hook) must leave a host's own inline
     *  height alone — and so must a release that finds the host's
     *  inline height no longer the value this component wrote (a host
     *  that sized itself mid-exchange keeps its own number; only the
     *  arm is undone). Falls back to the element the tween was armed
     *  on: the component's own unmount nulls `hostRef` on the host vnode
     *  BEFORE the Transition child's teardown hook runs (Vue's `unmount`
     *  sets the ref, then unmounts the children), so a release keyed on
     *  the ref alone is a no-op exactly on that path (R6 measured the
     *  detached host keeping `data-height-anim` and its inline height).
     *  A node a host re-inserts (keep-alive, a manual move) must not
     *  come back frozen. */
    function endHeightAnimation(): void {
      const host = hostRef.value ?? armedHost;
      if (!host) return;
      if (!host.hasAttribute("data-height-anim")) return;
      // ORDER IS LOAD-BEARING: the height comes off BEFORE the armed
      // attribute does. `data-height-anim` is what the stylesheet keys the
      // height transition on, and it is also what a host would query to
      // ask "is the tween running?" — leaving the attribute on for one
      // extra statement keeps "armed" and "carries our explicit height"
      // true together, instead of opening a window where the host reads
      // armed=false while the explicit height is still set (R7).
      // Exact compare, against the value the STORE itself reported for our
      // write at arm time (`armedHeight` is read back, not the string we
      // passed): both sides come out of the same serialiser, so whatever
      // the store does to our string cancels instead of making our own
      // write look foreign. (The exact re-serialisation is engine-specific
      // and unmeasured here by design — this code does not depend on it.) Equality is therefore
      // the right test — a tolerance would silently swallow a host's own
      // sub-pixel write. (An unreadable value — `""`, NaN — compares false
      // and the explicit height stays; that branch is unreachable through
      // this component's own hooks, since arming requires both ends
      // non-zero and nothing here writes `height` again.)
      if (host.style.height === armedHeight) host.style.height = "";
      host.removeAttribute("data-height-anim");
      armedHost = null;
      armedHeight = "";
    }

    /** Release once the exchange has fully settled — the incoming
     *  copy's own transition at its end, and every leaving copy out of
     *  the cell. Releasing on either settle alone jumps: before the
     *  enter ends, from the mid-tween height to `auto`; with a leaving
     *  copy still present, to the taller row it still holds. Whichever
     *  hook fires LAST does the release. The order is the engine's, not
     *  this component's to pick — it is deterministic per engine (Vue's
     *  leave `done` removes the copy BEFORE `onAfterLeave`, and a
     *  same-length leave resolves first in this Chromium), but nothing
     *  here may lean on it. One path leans on the ENTER's release: a
     *  keep-alive deactivation skips the teardown, and the leaving copy's
     *  after-leave arrives with its element already detached — in the
     *  measured path it was the entering copy's timer that carried the
     *  release of a deactivated host (R7); a refactor that drops the
     *  enter side of this guard could freeze one. */
    function settleHeightAnimation(): void {
      if (!enterSettled || leaving > 0) return;
      endHeightAnimation();
    }

    /** The Transition itself is going away — the host flipped to the
     *  `disabled`/suppressed branch, or the whole component unmounts.
     *  No hook of the exchange will ever run again, so an armed tween
     *  releases HERE. (R2 of the first cut: keeping the tween armed
     *  through a cancelled enter is what lets a follow-up freeze read
     *  the mid-state, and THIS is the other half of that bargain —
     *  without it a mid-exchange flip to `disabled` would freeze the
     *  height for good.) The settle-state and `restHeight` resets are
     *  defensive: Vue's own leave flow still fires an interrupted copy's
     *  after-leave once its frame callback resolves, so the counter
     *  balances with or without them (measured: deleting them leaves
     *  every pin green). They keep the state right if a copy is ever
     *  swept without that callback, and nothing pins them on their own. */
    function teardownHeightAnimation(): void {
      endHeightAnimation();
      armedHost = null;
      armedHeight = "";
      leaving = 0;
      enterSettled = false;
      restHeight = null;
    }

    function armWatchdog(): void {
      if (watchdog !== null) clearTimeout(watchdog);
      watchdog = setTimeout(onWatchdog, WATCHDOG_MS + props.duration);
    }

    function onWatchdog(): void {
      watchdog = null;
      const host = hostRef.value;
      if (!host) return;
      let wedged = false;
      for (const el of Array.from(host.querySelectorAll<HTMLElement>(":scope > .hk-dswap-item"))) {
        const frozenLeave = el.classList.contains("hk-dswap-leave-active")
          || el.classList.contains("hk-dswap-leave-from");
        el.classList.remove(
          "hk-dswap-enter-active",
          "hk-dswap-enter-from",
          "hk-dswap-enter-to",
          "hk-dswap-leave-active",
          "hk-dswap-leave-from",
          "hk-dswap-leave-to",
        );
        if (frozenLeave && el.dataset.swapKey !== String(props.swapKey)) {
          el.remove();
          wedged = true;
        }
      }
      if (wedged) {
        suppress.value = true;
        // A wedged engine also wedges the height tween: release the
        // explicit height or the surface stays frozen at a stale size.
        // The settle state resets with it — the swept copies never get
        // their after-leave. Belt to a brace: `suppress` re-renders
        // without the Transition, whose teardown (below) does the same
        // on its own; this call is what keeps the state right if that
        // flow ever changes, and no test pins it on its own.
        teardownHeightAnimation();
      }
    }

    watch(
      () => props.swapKey,
      (next) => {
        suppress.value = false;
        const from = previousKey;
        previousKey = next;
        // Settle after the exchange; the emit carries the direction so the
        // host can hand scroll/focus the same vocabulary.
        setTimeout(() => {
          emit("swap", { key: next, previous: from, direction: props.direction });
        }, motionDuration() + 40);
      },
    );

    /** Reduced motion: zero the travel (the fade stays, shortened by the
     *  stylesheet). Read per swap so an OS setting changed mid-session is
     *  honoured on the next exchange rather than at boot. */
    function motionDuration(): number {
      if (typeof window === "undefined") return props.duration;
      const reduced =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const switchedOff = document.documentElement.dataset.cssAnimations === "0";
      return reduced || switchedOff ? 0 : props.duration;
    }

    onBeforeUnmount(() => {
      if (watchdog !== null) clearTimeout(watchdog);
      watchdog = null;
    });

    function item(): VNode {
      return (
        <div
          key={String(props.swapKey)}
          class="hk-dswap-item"
          data-swap-key={String(props.swapKey)}
        >
          {slots.default?.()}
        </div>
      ) as VNode;
    }

    return () => {
      const Tag = props.tag as "div" | "section" | "main" | "aside";
      const hostProps = {
        ref: hostRef,
        class: "hk-dswap",
        "data-direction": props.direction,
        "data-axis": props.axis,
        style: {
          "--hk-swap-duration": `${motionDuration()}ms`,
          "--hk-swap-travel": `${motionDuration() === 0 ? 0 : props.travel}px`,
        } as Record<string, string>,
      };

      if (props.disabled || suppress.value) {
        return (
          <Tag {...hostProps} data-swap-disabled="">
            {item()}
          </Tag>
        );
      }

      return (
        <Tag {...hostProps}>
          {/* No `mode`: enter and leave run concurrently in the same cell
            (see the module note). The classes are direction-scoped by the
            host's data attributes; the stylesheet owns the geometry. */}
          <Transition
            name="hk-dswap"
            // Vue invokes this from `unmount` for ANY vnode, component
            // included, BEFORE the subtree comes apart — the one signal
            // that no exchange hook will run again (see
            // `teardownHeightAnimation`). A cancelled enter is NOT that
            // signal: the next enter follows in the same tick. (A vnode
            // hook, typed on `VNodeProps` — not on the JSX props of a
            // component — hence the spread.)
            {...({ onVnodeBeforeUnmount: teardownHeightAnimation } as Record<string, unknown>)}
            onBeforeEnter={() => {
              armReport();
              armWatchdog();
            }}
            onEnter={(el: Element) => {
              // Runs right after the incoming item inserts; the start
              // height was captured in the before-leave hook below.
              enterSettled = false;
              beginHeightAnimation(el);
            }}
            onAfterEnter={() => {
              enterSettled = true;
              settleHeightAnimation();
              settleReport();
            }}
            onEnterCancelled={() => {
              // An interrupted exchange. Deliberately NOT released: the
              // tween stays armed at its animated mid-state so the
              // before-leave hook that follows in this same tick reads
              // THAT as the next start, and the next enter re-freezes
              // from it without a jump. Releasing here would drop the
              // host to `auto` — the row, i.e. the taller copy still in
              // the cell — and the follow-up would freeze at the row
              // (R2 of the first cut measured exactly that). The
              // Transition's own teardown is what releases a stranded
              // tween.
              settleReport();
            }}
            onBeforeLeave={(el: Element) => {
              setLeavingInert(el, true);
              armReport();
              armWatchdog();
              leaving += 1;
              // The last read before the row changes (see `restHeight`):
              // the rendered height — at rest, or the animated mid-state
              // of an interrupted tween that is still armed.
              if (props.animateHeight && hostRef.value) restHeight = hostRef.value.getBoundingClientRect().height;
            }}
            onAfterLeave={() => {
              // Vue removes the leaving copy BEFORE this hook runs, so
              // the cell now holds the incoming generation alone.
              leaving = Math.max(0, leaving - 1);
              settleHeightAnimation();
              settleReport();
            }}
            onLeaveCancelled={(el: Element) => {
              setLeavingInert(el, false);
              leaving = Math.max(0, leaving - 1);
              // Not reachable with this component's keyed single child
              // today: Vue only cancels a leave when the SAME element is
              // re-entered (`beforeEnter`'s `el[leaveCbKey](true)`), and
              // a keyed swap always mounts a fresh element — a copy whose
              // key comes back has its leave FINISHED instead (measured:
              // A→B→A→B fires `enter-cancelled` twice, `leave-cancelled`
              // zero times). Kept consistent with the cancelled-enter rule
              // above: no release here, so a following enter would re-freeze
              // from the armed host's current rendered height. What that
              // would look like in a browser is unmeasured — the path has
              // never fired.
              settleReport();
            }}
          >
            {item()}
          </Transition>
        </Tag>
      );
    };
  },
});
