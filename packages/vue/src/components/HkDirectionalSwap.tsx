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
 *    wrapper freezes at its rendered height, transitions to the incoming
 *    generation's height over the same duration/easing as the travel,
 *    and releases back to auto on settle. Reduced motion (duration 0)
 *    keeps the snap — the instant change IS that preference. A faster
 *    follow-up swap interrupts the running exchange: Vue cancels the
 *    enter (which releases), and the next freeze reads the cell's
 *    CURRENT rendered height — the interrupted tween's mid-state —
 *    never the old start.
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
    // Direct DOM on purpose: the freeze must land BEFORE the transition
    // rule is on the host, in the same tick the incoming item inserts —
    // a reactive attr would arrive with the patch, collapsing the freeze
    // and the target into one frame (no transition). The watchdog sweeps
    // the same way for the same reason. NOTE for future edits: keep
    // `height` OUT of the `hostProps.style` object above — Vue patches
    // style keys it rendered, and would silently reset our inline tween
    // height on the next render; these writes live outside the vnode on
    // purpose.
    /** The pending target-write frame, if one is scheduled. It must be
     *  cancellable: a released (or unmounted) host must not have a stale
     *  frame re-write a height the cleanup already cleared. */
    let targetFrame: number | null = null;

    /** Freeze the wrapper at its rendered height, arm the height
     *  transition, then step to the incoming generation's height on the
     *  next frame. No-ops when the prop is off, the effective duration is
     *  zero (reduced motion keeps the snap by design), or either height
     *  is unreadable (a hidden or not-yet-laid-out surface reports 0 —
     *  animating to/from 0 would collapse the card; the snap is the safe
     *  face there, same as reduced motion). */
    function beginHeightAnimation(incoming: Element): void {
      if (!props.animateHeight) return;
      if (motionDuration() === 0) return;
      const host = hostRef.value;
      if (!host) return;
      const from = host.offsetHeight;
      const target = (incoming as HTMLElement).offsetHeight;
      if (from === 0 || target === 0) return;
      // A faster follow-up swap arrives here AFTER Vue cancelled the
      // interrupted enter (onEnterCancelled → release), so this freeze
      // reads the layout height the released cell sits at RIGHT NOW —
      // the interrupted tween's mid-state, never the old start.
      host.style.height = `${from}px`;
      // Flush so the frozen height is the transition's computed start
      // (a same-frame change from auto would jump instead of tween).
      void host.offsetHeight;
      host.setAttribute("data-height-anim", "");
      if (targetFrame !== null) cancelAnimationFrame(targetFrame);
      targetFrame = requestAnimationFrame(() => {
        targetFrame = null;
        // The host may have been released within this frame (settle,
        // watchdog, a disabled swap); re-freezing then would fight the
        // cleanup — the armed attribute is that cleanup's commit marker.
        if (!host.hasAttribute("data-height-anim")) return;
        host.style.height = `${target}px`;
      });
    }

    /** Release the explicit height back to auto and disarm the
     *  transition. Guarded on the armed attribute so it only ever
     *  unwinds THIS component's own writes: an unarmed call (default-off
     *  host, or a second after-hook) must leave a host's own inline
     *  height alone, and a pending target frame must not resurrect a
     *  height the release already cleared. */
    function endHeightAnimation(): void {
      const host = hostRef.value;
      if (!host) return;
      if (!host.hasAttribute("data-height-anim")) return;
      host.removeAttribute("data-height-anim");
      host.style.height = "";
      if (targetFrame !== null) {
        cancelAnimationFrame(targetFrame);
        targetFrame = null;
      }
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
        endHeightAnimation();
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
      // A pending target frame would write to a host that is leaving the
      // document; cancel it with the rest of the machinery.
      if (targetFrame !== null) {
        cancelAnimationFrame(targetFrame);
        targetFrame = null;
      }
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
            onBeforeEnter={() => {
              armReport();
              armWatchdog();
            }}
            onEnter={(el: Element) => {
              // Runs right after the incoming item inserts — the one moment
              // both heights are readable: the wrapper still renders the
              // leaving generation, the item carries the incoming one.
              beginHeightAnimation(el);
            }}
            onAfterEnter={() => {
              endHeightAnimation();
              settleReport();
            }}
            onEnterCancelled={() => {
              endHeightAnimation();
              settleReport();
            }}
            onBeforeLeave={(el: Element) => {
              setLeavingInert(el, true);
              armReport();
              armWatchdog();
            }}
            onAfterLeave={() => {
              endHeightAnimation();
              settleReport();
            }}
            onLeaveCancelled={(el: Element) => {
              setLeavingInert(el, false);
              endHeightAnimation();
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
