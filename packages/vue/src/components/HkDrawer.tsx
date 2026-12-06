import {
  computed,
  defineComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  Teleport,
  watch,
  type PropType,
} from "vue";

import { useI18n } from "../i18n/context";
import "./HkDrawer.scss";
import { focusFirst, trapFocus } from "../utils/dom";
import { useOverlay } from "../runtime/useOverlay";
import { usePopupManager } from "../runtime/usePopupManager";
import { hkPadStyle, type HkPad } from "../runtime/containerPad";
import { createBackGuard } from "../runtime/backStack";
import { attachOverlayScrollbars, type OverlayScrollbarHandle } from "../composables/useOverlayScrollbar";
import { useScrollScope } from "../composables/useScrollScope";
import { useSurfaceTransition } from "../composables/useSurfaceTransition";
import { useSurfaceMachine } from "../composables/useSurfaceMachine";
import { useSurfaceContentHold } from "../composables/useSurfaceContentHold";
import HIconButton from "./HkIconButton";
import HIcon from "./HkIcon";
import "./window-close.scss";
import { ensureOverlayRoot } from "../overlay/overlayRoot";

type DrawerSide = "left" | "right" | "top" | "bottom";

// ── Touch drag-to-close: the pure decision core ─────────────────────
// The gesture is finger-follow (direct manipulation): the panel tracks
// the pointer on X, and the release decision — dismiss or snap back —
// is a PURE function so the thresholds are MUT-bitable without a DOM.
// Only the left/right docks participate (top/bottom sheets keep their
// fade; a vertical drag there has no meaning), and only for touch/pen
// pointers — a mouse drag must never fight text selection.

/** Pointer travel (either axis) that must be exceeded before the axis
 *  lock reads an intent at all. */
export const DRAG_INTENT_PX = 8;

/** Type predicate consolidating the side-dock test (one spelling — the
 *  inline `side !== "left" && side !== "right"` re-spelling used to exist at
 *  three gesture sites; S2 fix, 2026-12-06 review round) AND its narrowing:
 *  a computed boolean cannot narrow `props.side` for the callers below. */
export function isSideDock(side: DrawerSide): side is "left" | "right" {
  return side === "left" || side === "right";
}

/** Signed closing travel a flick needs (on top of velocity). */
export const DRAG_FLICK_PX = 24;
/** Closing velocity a flick needs, px/ms. */
export const DRAG_FLICK_VELOCITY = 0.5;
/** Fraction of the panel width a plain drag must exceed to dismiss. */
export const DRAG_DISMISS_FRACTION = 0.35;

/** Axis lock: has the pointer travelled far enough, horizontally
 *  dominant, to commit the gesture to the drawer? Anything else —
 *  vertical-dominant travel (native scroll owns it) or sub-threshold
 *  jitter — keeps waiting or abandons tracking. */
export function drag_locks_horizontal(dx: number, dy: number): boolean {
  return Math.abs(dx) > DRAG_INTENT_PX && Math.abs(dx) > Math.abs(dy);
}

/** The release verdict. `dx` is the SIGNED tracked displacement on X
 *  (positive = rightward), `velocity_px_per_ms` likewise signed; both
 *  are read through the side's closing axis (left closes leftward,
 *  right closes rightward), so a drag TOWARD the open direction never
 *  dismisses — however far it went — and `pointercancel` never reaches
 *  this function (the caller resets directly). */
export type DragReleaseDecision = "close" | "reset";

export function drag_release_decision(
  dx: number,
  width: number,
  velocity_px_per_ms: number,
  side: "left" | "right",
): DragReleaseDecision {
  if (!(width > 0)) return "reset";
  // Positive = the displacement points the way the panel closes.
  const closing = side === "left" ? -dx : dx;
  if (closing > width * DRAG_DISMISS_FRACTION) return "close";
  const closingVelocity = side === "left" ? -velocity_px_per_ms : velocity_px_per_ms;
  if (closing > DRAG_FLICK_PX && closingVelocity > DRAG_FLICK_VELOCITY) return "close";
  return "reset";
}

/** The live drag clamp: the panel follows the finger exactly within its
 *  own width and never past its docked edge (left: [−width, 0], right:
 *  [0, width]). */
export function drag_clamped_dx(dx: number, width: number, side: "left" | "right"): number {
  if (!(width > 0)) return 0;
  return side === "left" ? Math.min(0, Math.max(dx, -width)) : Math.max(0, Math.min(dx, width));
}

export default defineComponent({
  name: "HkDrawer",
  props: {
    modelValue: { type: Boolean, required: true },
    side: { type: String as PropType<DrawerSide>, default: "right" },
    title: { type: String, default: undefined },
    closable: { type: Boolean, default: true },
    overlay: { type: Boolean, default: true },
    size: { type: String, default: "320px" },
    /**
     * Drop the visible header ROW (no title span, no ✕) even when
     * `title` is set — the chrome-less drawer form. `title` keeps its
     * meaning as the ACCESSIBLE NAME (panel `aria-label`) and the
     * modal-stack breadcrumb label; only the rendering is suppressed.
     * Escape / overlay dismissal / focus management are untouched.
     */
    headerless: { type: Boolean, default: false },
    /** Shared container-padding override (see runtime/containerPad) for
     *  the body — unset keeps --hk-drawer-body-padding / the 1rem
     *  default. */
    padding: { type: String as PropType<HkPad>, default: undefined },
    /** Extra classes for the floating panel — lets consumers scope
     *  body/footer padding overrides (attrs fallthrough cannot reach a
     *  Teleported panel). */
    panelClass: { type: String, default: undefined },
    /**
     * Consume the browser/system back gesture while open (window-first
     * back priority): a marked history entry is pushed on open so back
     * closes the drawer instead of leaving the page. Only meaningful
     * together with `closable`; disable for surfaces that manage their
     * own history entries.
     */
    backGuard: { type: Boolean, default: true },
  },
  emits: {
    "update:modelValue": (_value: boolean) => true,
    // Mirrors HkModal.afterLeave so adaptive shells (HkAdaptiveDialog)
    // can forward a uniform "the panel finished leaving" signal.
    afterLeave: () => true,
  },
  setup(props, { emit, slots, expose }) {
    // The scroll scope captured ONCE at setup (null without a scope):
    // attaches re-fire from watcher callbacks, where inject has no
    // component instance to read — the captured value carries the scope
    // membership across every re-attach (useScrollScope 2026-12 slice).
    const scrollScope = useScrollScope();

    const { t } = useI18n();
    const manager = usePopupManager();
    // Open/close motion reported into the unified animation context
    // (animationBus) — one track for the whole surface, armed on the
    // machine's animation-phase edges.
    const surfTrack = useSurfaceTransition(320).track("surface");
    const overlayHook = useOverlay({
      name: "hk-drawer",
      // A global closeAll() must be able to actually close this drawer
      // (not just untrack it) — route it through the same closable
      // guard as the user-initiated paths.
      onCloseRequested: () => { if (props.closable) close(); },
    });

    const handle = ref<{ id: string; zIndex: number } | null>(null);
    const panelRef = ref<HTMLElement>();
    const bodyRef = ref<HTMLElement>();
    // Positioned wrapper that contains ONLY the scrolling body — the
    // overlay rail's host (see the attach call below).
    const bodyWrapRef = ref<HTMLElement>();
    let unmounted = false;
    let previouslyFocused: HTMLElement | null = null;

    // Overlay scrollbar on the scrolling body (shared chrome). The body
    // mounts with the panel and survives the leave transition; attach
    // after the DOM lands, detach on close/unmount so nothing leaks in
    // the Teleport portal.
    let bodyScrollbar: OverlayScrollbarHandle | null = null;

    function detachBodyScrollbar(): void {
      bodyScrollbar?.detach();
      bodyScrollbar = null;
    }

    /**
     * Window-first back priority: while this drawer is the topmost open
     * window, the back gesture closes it instead of navigating the
     * page. Disabled for non-closable drawers — back must not be
     * swallowed by a surface it cannot close.
     */
    const backGuardEnabled = () => props.closable && props.backGuard;
    const backGuard = createBackGuard({
      onBack: () => {
        if (backGuardEnabled()) close();
      },
    });

    /**
     * Cancel this drawer's pending back-guard rewind. Menu-like hosts
     * (HkFaceShell's mobile drawer) call it when a row selection INSIDE
     * the drawer itself starts an async navigation: the drawer then
     * unmounts mid-navigation (the page app that owns it is torn down by
     * the swap), and the guard's destroy()-time rewind would fire a
     * synchronous `history.go(-n)` that yanks the reader back onto the
     * pre-drawer entry — silently discarding the navigation the row
     * started (2026-12-05: every mobile-drawer nav row tap on the docs
     * site did exactly that). The markers stay buried as inert; released
     * in place by the popstate cleanup if a later traversal lands on
     * them. Plain close flows keep the default release() rewind.
     */
    expose({
      abandonBackGuard: () => backGuard.abandon(),
    });

    // ── Surface lifecycle machine ─────────────────────────────────────
    // One machine drives the overlay scrim and the sliding panel — the
    // layers are outputs of the shared phase, so the divergent-layer
    // states of the two-<Transition> era are unrepresentable (see
    // runtime/surfaceMachine.ts). The panel prefix follows the side
    // prop; all four sides share the same 0.3s CSS timing.
    const overlayEl = ref<HTMLElement>();
    const machine = useSurfaceMachine({
      layers: [
        // Budgets are the starvation-era bounds over the SCSS truths
        // (overlay 0.3s/0.3s, panel slides 0.3s/0.3s); the driver probes
        // the live CSS durations and tightens them.
        { prefix: "hk-drawer-overlay", el: () => overlayEl.value, enterMs: () => 320, leaveMs: () => 320 },
        { prefix: "hk-drawer-left", el: () => panelRef.value, enterMs: () => 320, leaveMs: () => 320 },
        { prefix: "hk-drawer-right", el: () => panelRef.value, enterMs: () => 320, leaveMs: () => 320 },
        { prefix: "hk-drawer-top", el: () => panelRef.value, enterMs: () => 320, leaveMs: () => 320 },
        { prefix: "hk-drawer-bottom", el: () => panelRef.value, enterMs: () => 320, leaveMs: () => 320 },
      ],
      onPhase: (from, to, event) => {
        if (to === "openingFrom") {
          surfTrack.run();
          cleanup();
          // Register with the drawer title so the modal-stack breadcrumb
          // labels this layer by name — a drawer is a window on every
          // form factor and must never fall back to a generic label.
          // Close channel for the modal-stack breadcrumb (see
          // usePopupManager): the drawer owns its dismissal, and a
          // non-closable drawer refuses like it does for Escape.
          handle.value = manager.register("drawer", true, props.title, false, () => {
            if (props.closable) close();
          });
          overlayHook.open();
          previouslyFocused = document.activeElement as HTMLElement | null;
          if (backGuardEnabled() && backGuard.entries === 0) {
            backGuard.push();
          }
          // Scrollbar chrome mounts with the panel (was the modelValue
          // watcher's open arm, nextTick after the DOM lands).
          void nextTick(() => {
            // props.modelValue (not machine.mounted): a same-tick
            // open→close flap is already in closingFrom — still mounted —
            // and must not attach a scrollbar onto the dying surface.
            if (!props.modelValue || !bodyRef.value) return;
            detachBodyScrollbar();
            // The wrapper (not the panel) is the track host: the panel
            // also contains the header/footer bands, and rails spanning
            // those would light up in the wrong place.
            bodyScrollbar = attachOverlayScrollbars(bodyRef.value, {
              axis: "vertical",
              host: bodyWrapRef.value,
              scope: scrollScope,
            });
          });
        } else if (to === "open") {
          surfTrack.cancel();
          const el = panelRef.value;
          if (el) focusFirst(el);
        } else if (to === "closingFrom") {
          surfTrack.run();
          // Register/unregister WITH the open state so a closed-but-
          // mounted drawer does not linger in the overlay registry
          // (isOverlayOpen must reflect reality). The popup manager
          // handle is torn down by the finalize edge below or by
          // cleanup() on unmount.
          overlayHook.close();
          backGuard.release();
          detachBodyScrollbar();
          // Another close channel fired mid-drag (Escape, overlay,
          // closeAll): stop tracking and leave the dragged transform in
          // place — the leave transition takes over from it, same as the
          // release handoff.
          if (drag.active || drag.tracking) drag_detach();
        } else if (
          to === "closed" &&
          (from === "closingFrom" || from === "closingTo") &&
          // UNMOUNT mid-close is a teardown, not a finalized leave —
          // afterLeave/focus-restore belong to the close lifecycle only.
          event !== "UNMOUNT"
        ) {
          surfTrack.cancel();
          onDrawerAfterLeave();
        }
      },
    });

    const isVertical = computed(() => isSideDock(props.side));

    // ── Touch drag-to-close (finger-follow) ─────────────────────────
    // Direct manipulation for the left/right docks on touch/pen: the
    // panel tracks the pointer through an inline transform while the
    // scrim's dim follows the remaining distance, and the release
    // verdict is `drag_release_decision`. The visible state rides
    // IMPERATIVE style writes (per-frame, outside Vue's reactivity);
    // only the `hk-drawer-dragging` class is a ref, so the class list
    // survives unrelated re-renders. The close handoff deliberately
    // KEEPS the dragged transform: the machine's closingFrom/closingTo
    // pair then animates from the dragged position (leave-from declares
    // no transform, leave-to the full off-screen slide), never around
    // it. Mouse pointers are excluded — a press-drag is text selection
    // there, not a dismissal gesture.
    const dragging = ref(false);
    const drag = {
      pointerId: -1,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastT: 0,
      width: 0,
      dx: 0,
      velocity: 0,
      /** Pointer captured, horizontal intent not yet locked. */
      tracking: false,
      /** Intent locked — the panel is following the finger. */
      active: false,
    };

    function drag_pointer_down(e: PointerEvent): void {
      if (!props.closable || !isVertical.value) return;
      if (e.pointerType !== "touch" && e.pointerType !== "pen") return;
      if (machine.phase.value !== "open") return;
      if (drag.tracking || drag.active) return;
      const el = panelRef.value;
      if (!el) return;
      drag.pointerId = e.pointerId;
      drag.startX = e.clientX;
      drag.startY = e.clientY;
      drag.lastX = e.clientX;
      drag.lastT = performance.now();
      drag.width = el.offsetWidth;
      drag.dx = 0;
      drag.velocity = 0;
      drag.tracking = true;
      // Keep the gesture on the panel even when the finger leaves it
      // (best-effort: engines without pointer capture still work while
      // the finger stays inside).
      try {
        el.setPointerCapture(e.pointerId);
      } catch { /* capture is an optimization, never a correctness gate */ }
    }

    function drag_sample(e: PointerEvent): void {
      const t = performance.now();
      const dt = t - drag.lastT;
      if (dt > 0) {
        drag.velocity = (e.clientX - drag.lastX) / dt;
        drag.lastX = e.clientX;
        drag.lastT = t;
      }
    }

    function drag_apply_frame(dx: number): void {
      drag.dx = dx;
      const el = panelRef.value;
      if (el) el.style.transform = `translateX(${dx}px)`;
      const overlay = overlayEl.value;
      if (overlay && drag.width > 0) {
        const remaining = 1 - Math.abs(dx) / drag.width;
        overlay.style.opacity = String(Math.max(0, Math.min(1, remaining)));
      }
    }

    /** Drop the gesture bookkeeping while LEAVING the visible frame in
     *  place — used when a close is already in flight (a close channel
     *  fired mid-drag): the leave transition then takes over from the
     *  dragged position, exactly like the release handoff. */
    function drag_detach(): void {
      drag.tracking = false;
      drag.active = false;
      drag.pointerId = -1;
      dragging.value = false;
    }

    /** End the gesture. `reset` clears the inline frame in the same
     *  tick the dragging class drops, so the resting-state transform
     *  transition (side panels; flattened under reduced motion) plays
     *  the snap-back; `close` keeps the frame and hands the animation
     *  to the machine's closing pair through the normal close channel. */
    function drag_finish(decision: DragReleaseDecision): void {
      const wasActive = drag.active;
      const pointerId = drag.pointerId;
      drag_detach();
      const el = panelRef.value;
      if (el && pointerId >= 0) {
        try {
          el.releasePointerCapture(pointerId);
        } catch { /* already released by the engine */ }
      }
      if (!wasActive) return;
      if (decision === "close") {
        close();
      } else {
        const panel = panelRef.value;
        if (panel) panel.style.transform = "";
        const overlay = overlayEl.value;
        if (overlay) overlay.style.opacity = "";
      }
    }

    function drag_pointer_move(e: PointerEvent): void {
      if (e.pointerId !== drag.pointerId) return;
      if (!isSideDock(props.side)) return;
      if (drag.active) {
        drag_sample(e);
        drag_apply_frame(drag_clamped_dx(e.clientX - drag.startX, drag.width, props.side));
        return;
      }
      if (!drag.tracking) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (drag_locks_horizontal(dx, dy)) {
        drag.tracking = false;
        drag.active = true;
        dragging.value = true;
        drag_apply_frame(drag_clamped_dx(dx, drag.width, props.side));
        // Baseline the velocity AT the lock: without this the window would
        // reach back to pointerdown and dilute the flick's px/ms with the
        // slow initial segment (a release right after the lock would then
        // read a stale average instead of the recent motion).
        drag_sample(e);
      } else if (Math.abs(dy) > DRAG_INTENT_PX && Math.abs(dy) >= Math.abs(dx)) {
        // Vertical intent: native scrolling owns the gesture from here.
        drag_detach();
      }
    }

    function drag_pointer_up(e: PointerEvent): void {
      if (e.pointerId !== drag.pointerId) return;
      if (!isSideDock(props.side)) return;
      const decision: DragReleaseDecision = drag.active
        ? drag_release_decision(drag.dx, drag.width, drag.velocity, props.side)
        : "reset";
      drag_finish(decision);
    }

    function drag_pointer_cancel(e: PointerEvent): void {
      if (e.pointerId !== drag.pointerId) return;
      // Native scrolling (or the engine) took the pointer back — always
      // restore, never dismiss.
      drag_finish("reset");
    }

    const overlayZ = computed(() => handle.value?.zIndex ?? 0);
    const panelZ = computed(() => (handle.value?.zIndex ?? 0) + 1);

    const panelStyle = computed(() => {
      const base: Record<string, string | number> =
        isVertical.value
          ? { width: props.size, maxWidth: "85vw" }
          : { height: props.size, maxHeight: "70vh" };
      base.zIndex = panelZ.value;
      return base;
    });

    function close() {
      emit("update:modelValue", false);
    }

    function onOverlayClick() {
      if (props.closable && props.overlay) close();
    }

    function onEscape(e: KeyboardEvent) {
      // Precedence (the same class as HkModal's 0.55.295 fix): a nested
      // control that already consumed Escape owns the key, so the drawer
      // must not close underneath it. Precedence only — this surface has
      // never preventDefault'd/stopPropagation'd Escape, and still does not.
      if (e.defaultPrevented) return;
      if (props.closable) close();
    }

    function onDrawerAfterLeave() {
      cleanup();
      if (previouslyFocused) {
        previouslyFocused.focus();
        previouslyFocused = null;
      }
      emit("afterLeave");
    }

    function cleanup() {
      if (handle.value) {
        manager.unregister(handle.value.id);
        handle.value = null;
      }
    }

    watch(
      () => props.modelValue,
      (val) => {
        if (unmounted) return;
        // The machine owns every visual/registry consequence on its
        // phase edges; this watcher is purely the event feed.
        machine.send(val ? "OPEN" : "CLOSE");
      },
      { immediate: true },
    );

    // closable/backGuard may flip while open (submit flows disable
    // closing): keep the owned entry in lockstep so back is never a
    // dead gesture on a surface it can no longer close.
    watch(
      backGuardEnabled,
      (enabled) => {
        if (unmounted || !props.modelValue) return;
        if (enabled && backGuard.entries === 0) backGuard.push();
        else if (!enabled && backGuard.entries > 0) backGuard.release();
      },
    );

    // A retitled open drawer must re-label its breadcrumb layer (same
    // contract as HkModal's title watch).
    watch(
      () => props.title,
      (newTitle) => {
        if (handle.value && newTitle) {
          manager.setTitle(handle.value.id, newTitle);
        }
      },
    );

    onMounted(() => {
      unmounted = false;
    });

    onBeforeUnmount(() => {
      unmounted = true;
      detachBodyScrollbar();
      backGuard.destroy();
      cleanup();
      // Mid-drag teardown: the panel DOM dies with its inline frame; only
      // the bookkeeping must not leak into a remount.
      drag_detach();
    });

    const contentHold = useSurfaceContentHold(machine.phase);

    return () => {
      if (!machine.mounted.value) return null;
      const panelPrefix = `hk-drawer-${props.side}`;
      return (
      <Teleport to={ensureOverlayRoot()}>
        {props.overlay ? (
          <div
            ref={overlayEl}
            class={["hk-drawer-overlay", ...machine.classesFor("hk-drawer-overlay")]}
            style={{ zIndex: overlayZ.value }}
            onClick={onOverlayClick}
          />
        ) : null}
        <div
              ref={panelRef}
              class={["hk-drawer-panel", `hk-drawer-${props.side}`, props.panelClass, dragging.value ? "hk-drawer-dragging" : null, ...machine.classesFor(panelPrefix)]}
              style={{ ...panelStyle.value, ...hkPadStyle(props.padding) }}
              role="dialog"
              aria-label={props.title}
              aria-modal={props.overlay}
              tabindex={-1}
              onPointerdown={drag_pointer_down}
              onPointermove={drag_pointer_move}
              onPointerup={drag_pointer_up}
              onPointercancel={drag_pointer_cancel}
              onKeydown={(e: KeyboardEvent) => {
                if (e.key === "Escape") onEscape(e);
                else if (e.key === "Tab" && panelRef.value) trapFocus(panelRef.value, e);
              }}
            >
              {/* Same close-fold content hold as HkModal: the sheet's
                  slide-away plays over the last live content even when
                  the consumer tears its state down on close. */}
              {contentHold.hold(() => [
              // `headerless` suppresses the whole visible header row —
              // no title span, no ✕ — while `title` keeps serving the
              // accessible name (above) and the breadcrumb label
              // (manager.register). The header renders exactly as
              // before when the prop is unset.
              !props.headerless && (props.title || slots.header) ? (
                <div class="hk-drawer-header">
                  {slots.header ? (
                    slots.header()
                  ) : (
                    <span class="hk-drawer-title">{props.title}</span>
                  )}
                  {props.closable ? (
                    <HIconButton
                      class="hk-window-close hk-drawer-close"
                      size={32}
                      variant="ghost"
                      aria-label={t("hikari::drawer.close", "Close")}
                      onClick={close}
                    >
                      <HIcon name="close" size={16} />
                    </HIconButton>
                  ) : null}
                </div>
              ) : null,
              <div ref={bodyWrapRef} class="hk-drawer-body-wrap">
                <div ref={bodyRef} class="hk-drawer-body">{slots.default?.()}</div>
              </div>,
              slots.footer ? (
                <div class="hk-drawer-footer">{slots.footer()}</div>
              ) : null,
              ])}
            </div>
      </Teleport>
      );
    };
  },
});
