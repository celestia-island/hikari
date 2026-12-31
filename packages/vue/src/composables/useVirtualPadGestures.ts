// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek Flash); human-directed.

import { onBeforeUnmount, watch, type Ref } from "vue";

import {
  LONG_PRESS_MIN_MS,
  MASK_LEFT,
  MASK_RIGHT,
  TAP_MAX_MS,
  TAP_MAX_TRAVEL_PX,
} from "../components/remoteInputTypes";
import type { UseVirtualPointer } from "./useVirtualPointer";

/**
 * Options for the pad gesture recogniser. Each threshold defaults to the
 * shared constant the touch grammar speaks (remoteInputTypes), so a host
 * that tunes one property never invents a second timing vocabulary.
 */
export interface VirtualPadGestureOptions {
  /** Still for this long, then lifted → RIGHT click; then moved → LEFT
   *  drag. Defaults to LONG_PRESS_MIN_MS. */
  longPressMs?: number;
  /** A tap: released within this time with less than travelPx travel.
   *  Defaults to TAP_MAX_MS. */
  tapMaxMs?: number;
  /** Travel past which a touch stops being a tap and becomes a move (or a
   *  drag after the hold). Defaults to TAP_MAX_TRAVEL_PX. */
  travelPx?: number;
}

/** The gesture grammar phases. */
type PadGesturePhase = "pending" | "move" | "hold" | "drag";

interface PadGesture {
  pointerId: number;
  phase: PadGesturePhase;
  /** A physical mouse: its primary button holds LEFT from down. */
  mouse: boolean;
  /** The pointer state machine this gesture drives (captured at start so
   *  the release path can never miss a source that changed mid-gesture). */
  pointer: UseVirtualPointer;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  startedAt: number;
  /** The bits THIS recogniser pressed (0 until it owns one). */
  heldMask: number;
  /** Display box the nudge deltas scale against (captured at start). */
  display: { width: number; height: number };
  longPressTimer: ReturnType<typeof setTimeout> | null;
}

/**
 * useVirtualPadGestures — the complete pointer grammar of the virtual
 * mouse pad (the ported chest plane grammar, in hikari's shared constants):
 *
 *   touch pointerdown
 *     · released ≤ tapMaxMs with < travelPx travel → LEFT click
 *       (pointer.click(MASK_LEFT): one transient pair)
 *     · travel ≥ travelPx BEFORE the hold elapses → touchpad MOVE:
 *       nudge, no button (the move surface's own feel)
 *     · still for longPressMs, then lifted → RIGHT click
 *       (pointer.click(MASK_RIGHT): the context menu)
 *     · still for longPressMs, then moved past travelPx → LEFT-BUTTON
 *       DRAG: press(MASK_LEFT, true) once, nudge with the bit held,
 *       press(MASK_LEFT, false) on pointerup/cancel
 *     · still, released between the tap and hold windows → no-op
 *   mouse (pointerType === "mouse"), primary button down → LEFT BUTTON
 *     DRAG from the press itself (a desktop drag drags on the first
 *     press, not after a hold).
 *
 * Ownership + identity: a bit is pressed only if no other surface already
 * holds it, and released only if THIS recogniser pressed it
 * (one-holder-per-bit); the gesture is keyed to its pointerId, so a
 * second finger's down, move or up never starts, ends, or takes over the
 * first finger's drag. Window blur, a hidden document, pointercancel and
 * lostpointercapture all dispose the gesture and release its bits. A
 * press on a <button> belongs to that button and is left untouched (the
 * pad's lobes keep their own ownership paths).
 *
 * `pointer` may be the host's UseVirtualPointer or a getter returning it;
 * a getter is resolved when each gesture STARTS, so a host whose pointer
 * prop changes between gestures follows the new state machine (the same
 * per-gesture capture the chest plane grammar performed). The composable
 * owns no pointer state of its own: every transition goes through the
 * resolved host pointer.
 */
export function useVirtualPadGestures(
  host: Ref<HTMLElement | null>,
  pointer: UseVirtualPointer | (() => UseVirtualPointer),
  enabled: Ref<boolean>,
  opts: VirtualPadGestureOptions = {},
): { reset(): void } {
  const resolvePointer = typeof pointer === "function" ? pointer : () => pointer;
  const longPressMs = opts.longPressMs ?? LONG_PRESS_MIN_MS;
  const tapMaxMs = opts.tapMaxMs ?? TAP_MAX_MS;
  const travelPx = opts.travelPx ?? TAP_MAX_TRAVEL_PX;

  let gesture: PadGesture | null = null;

  function measure(): { width: number; height: number } {
    const el = host.value;
    if (!el) return { width: 0, height: 0 };
    const rect = el.getBoundingClientRect();
    return { width: rect.width, height: rect.height };
  }

  function releaseOwnedBits(g: PadGesture) {
    if (g.heldMask === 0) return;
    const mask = g.heldMask;
    g.heldMask = 0;
    g.pointer.press(mask, false);
  }

  /** Press a bit only if no OTHER surface already holds it and this
   *  recogniser has not pressed it yet (the one-holder-per-bit law). */
  function pressOwnedBit(g: PadGesture, mask: number) {
    if ((g.heldMask & mask) !== 0) return;
    if ((g.pointer.state.buttons & mask) !== 0) return;
    g.heldMask |= mask;
    g.pointer.press(mask, true);
  }

  function disposeGesture(g: PadGesture) {
    if (g.longPressTimer !== null) {
      clearTimeout(g.longPressTimer);
      g.longPressTimer = null;
    }
    releaseOwnedBits(g);
    try {
      const el = host.value;
      if (el?.hasPointerCapture?.(g.pointerId)) {
        el.releasePointerCapture(g.pointerId);
      }
    } catch {
      // synthetic or already-released pointer: nothing to give back
    }
    if (gesture !== g) return;
    gesture = null;
    window.removeEventListener("pointermove", onWindowPointerMove);
    window.removeEventListener("pointerup", onWindowPointerUp);
    window.removeEventListener("pointercancel", onWindowPointerCancel);
    window.removeEventListener("blur", onWindowBlur);
    document.removeEventListener("visibilitychange", onVisibilityChange);
  }

  /** The window lost focus mid-gesture: its pointerup may never arrive
   *  (alt-tab, a system dialog). Release what it holds and drop it. */
  function onWindowBlur() {
    if (gesture) disposeGesture(gesture);
  }
  function onVisibilityChange() {
    if (document.visibilityState === "hidden" && gesture) disposeGesture(gesture);
  }

  /** Pointer capture was lost without a pointerup (an element swap, the
   *  browser stealing the pointer): end the gesture honestly. */
  function onLostCapture(e: PointerEvent) {
    // Only the host's own capture counts: a capturing CHILD's lost event
    // bubbles here too and must not end the host's gesture.
    if (e.target !== host.value) return;
    const g = gesture;
    if (!g || e.pointerId !== g.pointerId) return;
    disposeGesture(g);
  }

  function onWindowPointerMove(e: PointerEvent) {
    const g = gesture;
    if (!g || e.pointerId !== g.pointerId) return;
    const dx = e.clientX - g.lastX;
    const dy = e.clientY - g.lastY;
    if (dx === 0 && dy === 0) return;
    g.lastX = e.clientX;
    g.lastY = e.clientY;
    const travel = Math.hypot(e.clientX - g.startX, e.clientY - g.startY);
    if (!g.mouse && g.phase === "pending" && travel >= travelPx) {
      // Immediate move: touchpad move (no button). The hold arm stands
      // down — only a hold that HELD STILL long enough drags.
      g.phase = "move";
      if (g.longPressTimer !== null) {
        clearTimeout(g.longPressTimer);
        g.longPressTimer = null;
      }
    } else if (!g.mouse && g.phase === "hold" && travel >= travelPx) {
      // The hold elapsed, THEN travel began: left-button drag. Press at
      // the current pointer position before the move frame rides out.
      g.phase = "drag";
      pressOwnedBit(g, MASK_LEFT);
    }
    g.pointer.nudge(dx, dy, g.display);
  }

  function onWindowPointerUp(e: PointerEvent) {
    const g = gesture;
    if (!g || e.pointerId !== g.pointerId) return;
    // A mouse pointerId is the same for every button: a secondary button's
    // release must not end the primary (button 0) drag.
    if (g.mouse && e.button !== 0) return;
    if (!g.mouse) {
      if (g.phase === "pending") {
        const travel = Math.hypot(g.lastX - g.startX, g.lastY - g.startY);
        if (Date.now() - g.startedAt <= tapMaxMs && travel < travelPx) {
          g.pointer.click(MASK_LEFT);
        }
      } else if (g.phase === "hold") {
        g.pointer.click(MASK_RIGHT);
      }
    }
    disposeGesture(g);
  }

  function onWindowPointerCancel(e: PointerEvent) {
    const g = gesture;
    if (!g || e.pointerId !== g.pointerId) return;
    disposeGesture(g);
  }

  function onPointerDown(e: PointerEvent) {
    if (!enabled.value) return;
    const target = e.target;
    if (target instanceof Element && target.closest("button")) {
      // A lobe / planar button owns its press; let it through.
      return;
    }
    // The host owns the pointer stream from here: stop the pad's own
    // move-only surface drag so one nudge source runs.
    e.stopPropagation();
    e.preventDefault();
    // A second finger never joins or ends the primary gesture.
    if (gesture !== null) return;
    const mouse = e.pointerType === "mouse";
    // Mouse: the primary button holds LEFT; other buttons are the lobes'.
    if (mouse && e.button !== 0) return;
    const g: PadGesture = {
      pointerId: e.pointerId,
      phase: mouse ? "drag" : "pending",
      mouse,
      pointer: resolvePointer(),
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      startedAt: Date.now(),
      heldMask: 0,
      display: measure(),
      longPressTimer: null,
    };
    gesture = g;
    if (mouse) {
      pressOwnedBit(g, MASK_LEFT);
    } else {
      g.longPressTimer = setTimeout(() => {
        g.longPressTimer = null;
        if (gesture !== g || g.phase !== "pending") return;
        if (Math.hypot(g.lastX - g.startX, g.lastY - g.startY) < travelPx) {
          g.phase = "hold";
        }
      }, longPressMs);
    }
    // Capture the pointer: pointerup then arrives at the host even when the
    // finger slides off it, and a browser-side capture loss surfaces as
    // lostpointercapture on the element.
    try {
      host.value?.setPointerCapture?.(e.pointerId);
    } catch {
      // synthetic / inactive pointer: the window listeners still end it
    }
    window.addEventListener("pointermove", onWindowPointerMove);
    window.addEventListener("pointerup", onWindowPointerUp);
    window.addEventListener("pointercancel", onWindowPointerCancel);
    window.addEventListener("blur", onWindowBlur);
    document.addEventListener("visibilitychange", onVisibilityChange);
  }

  function reset() {
    if (gesture) disposeGesture(gesture);
  }

  watch(
    host,
    (el, prev) => {
      if (gesture) reset();
      prev?.removeEventListener("pointerdown", onPointerDown, true);
      prev?.removeEventListener("lostpointercapture", onLostCapture);
      el?.addEventListener("pointerdown", onPointerDown, true);
      el?.addEventListener("lostpointercapture", onLostCapture);
    },
    { immediate: true },
  );
  // The gate stops the grammar AT the flip, not after the next event:
  // a disarmed mid-gesture must release the bit it holds and drop the
  // pending hold timer (same teardown law as a mode flip).
  const stopEnabled = watch(
    enabled,
    (on) => {
      if (!on) reset();
    },
    { flush: "sync" },
  );
  onBeforeUnmount(() => {
    reset();
    stopEnabled();
    host.value?.removeEventListener("pointerdown", onPointerDown, true);
    host.value?.removeEventListener("lostpointercapture", onLostCapture);
  });

  return { reset };
}
