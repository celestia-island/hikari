// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.3 Flash); human-directed.

import {
  computed,
  defineComponent,
  h,
  onBeforeUnmount,
  ref,
  Teleport,
  watch,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";

import { useI18n } from "../i18n/context";
import HkVirtualCursor from "./HkVirtualCursor";
import {
  MASK_LEFT,
  MASK_MIDDLE,
  MASK_RIGHT,
  type RemoteViewport,
} from "./remoteInputTypes";
import type { UseVirtualPointer } from "../composables/useVirtualPointer";
import { useVirtualPadGestures } from "../composables/useVirtualPadGestures";
import "./HkVirtualMousePad.scss";

/** The three UI buttons the pad can press, in their pill order. */
const PAD_BUTTONS = [
  { key: "left", mask: MASK_LEFT },
  { key: "middle", mask: MASK_MIDDLE },
  { key: "right", mask: MASK_RIGHT },
] as const;

/** The scoped payload of the pad's `buttons` slot. A host that styles the
 *  seat through the slot presses through `press`, which runs the pad's own
 *  one-holder-per-bit path; `held` is the live UI mask and `pressed` the
 *  bits this pad pressed. `press` accepts ONLY the three exported mask
 *  constants — any other bit is ignored (the pad's release paths cover
 *  exactly those three). */
export interface HkVirtualMousePadButtonsSlot {
  press: (mask: number, down: boolean, pointerId?: number) => void;
  held: number;
  pressed: number;
}

/** Is this one of the pad's three button bits? */
function isPadMask(mask: number): boolean {
  return mask === MASK_LEFT || mask === MASK_MIDDLE || mask === MASK_RIGHT;
}

/**
 * HkVirtualMousePad — the touch plane of the virtual mouse.
 *
 * In its default `gestures="move"` mode the pad is MOVE-ONLY by itself:
 * a drag across the surface nudges the pointer the host already owns
 * (`useVirtualPointer`), scaled per axis from the surface box into remote
 * pixels. `gestures="full"` adds the complete pointer grammar (touch tap
 * → LEFT click, still hold → RIGHT click or hold-then-drag → LEFT drag,
 * and mouse primary-button drag) through the shared
 * `useVirtualPadGestures` composable. Neither mode creates a second
 * pointer state — `pointer` IS the host's one state machine, and the
 * host's sinks see every frame the pad produces.
 *
 * Two interaction models:
 *
 * - `follow` — the three button lobes ride right beside the pointer
 *   (it composes HkVirtualCursor with its middle lobe enabled), so a
 *   phone gets left/middle/right exactly where the thumb already is.
 * - `planar` — the whole surface moves and the three buttons live in
 *   the DOCK: the pad exposes them through the scoped `buttons` slot and
 *   the host places that seat wherever it likes. Pass `buttonsTarget` (a
 *   dock-bar element) and the seat is teleported into it; without a
 *   target the buttons render inline and the pad stays usable in a
 *   standalone demo. A host that styles the seat through the slot gets
 *   `press` / `held` / `pressed` from the pad, so its buttons feed the
 *   SAME ownership law and the same release paths.
 *
 * A host-driven shape switch, a changed target or a target that left the
 * document releases this pad's bits: the seat's buttons can unmount
 * between press and release, and a removed element never sees the
 * pointerup that would release it (a window-level pointerup/cancel
 * covers the rest).
 *
 * One-holder-per-bit (the RemoteButtonActions contract): a lobe never
 * TAKES OVER a bit another surface already holds, and releases only the
 * bits IT pressed. The pad forwards follow mode's cursor presses to the
 * same state machine, so both models share one ownership law.
 */
export default defineComponent({
  name: "HkVirtualMousePad",
  props: {
    /** 'follow' — lobes beside the pointer; 'planar' — move-only
     *  surface with the buttons exposed to the host's dock. */
    mode: { type: String as PropType<"follow" | "planar">, required: true },
    /** The host's ONE virtual-pointer state machine. The pad never
     *  creates a second one: every move and press goes through this;
     *  full-mode gestures resolve it when each gesture starts. */
    pointer: { type: Object as PropType<UseVirtualPointer>, required: true },
    /** The remote screen's pixel size (the coordinate space `pointer`
     *  moves in; passed through to the cursor overlay). */
    viewport: { type: Object as PropType<RemoteViewport>, required: true },
    /** Where a planar pad's three-button seat should render (typically
    *  the host's dock bar). Unset renders the seat inline. */
    buttonsTarget: { type: Object as PropType<HTMLElement | null>, default: null },
    /** Gesture grammar. 'move' (default) keeps the move-only surface;
     *  'full' adds the complete pointer grammar: touch tap → LEFT click,
     *  still hold → RIGHT click (or hold-then-drag → LEFT drag) and a
     *  mouse primary-button drag from pointerdown. */
    gestures: { type: String as PropType<"move" | "full">, default: "move" },
  },
  emits: {
    /** Emitted on every pointerdown inside the pad root (in either gesture
     *  mode), INCLUDING inline lobe buttons rendered inside that root. A
     *  teleported `buttonsTarget` seat sits outside the root and never emits
     *  `activity` — its presses pass straight to the seat's own button path
     *  (the same plane semantics the host's canvas sibling had). A host
     *  wires it to return keyboard focus to its canvas: the pad is a sibling
     *  of the canvas, so the canvas' own click path never sees the press. */
    activity: () => true,
  },
  slots: Object as SlotsType<{ buttons?: (props: HkVirtualMousePadButtonsSlot) => VNode[] }>,
  setup(props, { slots, emit }) {
    const { t } = useI18n();
    const rootRef = ref<HTMLElement | null>(null);

    /** The full grammar is enabled only in 'full' gesture mode; the
     *  default 'move' mode never creates a gesture or presses a bit. */
    const fullGestures = computed(() => props.gestures === "full");
    const padGestures = useVirtualPadGestures(rootRef, () => props.pointer, fullGestures);

    /** Every pointerdown inside the pad root is activity (inline lobes
     *  included because they are inside the root; a teleported seat is a
     *  separate subtree outside it and emits nothing). Capture phase so
     *  lobe buttons count too. */
    function onActivityDown() {
      emit("activity");
    }
    let activityEl: HTMLElement | null = null;
    watch(
      rootRef,
      (el) => {
        activityEl?.removeEventListener("pointerdown", onActivityDown, true);
        activityEl = el ?? null;
        activityEl?.addEventListener("pointerdown", onActivityDown, true);
      },
      { immediate: true },
    );

    /** Bits THIS pad pressed on its own planar buttons. */
    const pressedHere = ref(0);

    /** The live drag (window listeners, so a drag that leaves the
     *  surface still nudges — a touchpad that stops at its edge is not
     *  a touchpad). */
    let dragPointer: number | null = null;
    let lastX = 0;
    let lastY = 0;
    let display = { width: 0, height: 0 };

    function measure(): { width: number; height: number } {
      const el = rootRef.value;
      if (!el) return { width: 0, height: 0 };
      const rect = el.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    }

    function onWindowMove(e: PointerEvent) {
      if (dragPointer === null || e.pointerId !== dragPointer) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (dx === 0 && dy === 0) return;
      lastX = e.clientX;
      lastY = e.clientY;
      props.pointer.nudge(dx, dy, display);
    }

    function endDrag() {
      if (dragPointer === null) return;
      dragPointer = null;
      window.removeEventListener("pointermove", onWindowMove);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
    }

    function onSurfaceDown(e: PointerEvent) {
      // In full mode the gesture recogniser owns the surface pointer
      // stream (one nudge source per gesture).
      if (props.gestures === "full") return;
      // A lobe owns its own press; the surface only moves.
      if (e.target instanceof Element && e.target.closest("button")) return;
      e.preventDefault();
      dragPointer = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      display = measure();
      window.addEventListener("pointermove", onWindowMove);
      window.addEventListener("pointerup", endDrag);
      window.addEventListener("pointercancel", endDrag);
    }

    /** The pointer that pressed each bit here (for the window release). */
    const lobePointers = new Map<number, number>();
    let releaseArmed = false;

    /** A pointerup ANYWHERE releases this pad's bits: the seat's buttons
     *  can be unmounted (dock collapse, seat filtered, bar torn down, the
     *  target detached) between press and release, and a removed element
     *  never sees the pointerup that would release it. */
    function onWindowPointerEnd(event: PointerEvent) {
      for (const { mask } of PAD_BUTTONS) {
        const pointerId = lobePointers.get(mask);
        if (pointerId !== undefined && pointerId === event.pointerId) lobeUp(mask);
      }
      // A target that left the document cannot deliver its own events:
      // whatever this pad still holds is stranded, so release it.
      if (props.buttonsTarget !== null && !props.buttonsTarget.isConnected) releaseLobes();
    }

    function armPointerRelease() {
      if (releaseArmed) return;
      releaseArmed = true;
      window.addEventListener("pointerup", onWindowPointerEnd, true);
      window.addEventListener("pointercancel", onWindowPointerEnd, true);
    }

    function disarmPointerRelease() {
      if (!releaseArmed) return;
      releaseArmed = false;
      window.removeEventListener("pointerup", onWindowPointerEnd, true);
      window.removeEventListener("pointercancel", onWindowPointerEnd, true);
    }

    /** One holder per bit: never take over a bit another surface holds. */
    function lobeDown(mask: number, pointerId?: number) {
      // Only the three pad bits exist here: the slot cannot smuggle in a
      // mask the release paths would never walk.
      if (!isPadMask(mask)) return;
      if ((props.pointer.state.buttons & mask) !== 0 && (pressedHere.value & mask) === 0) return;
      if ((pressedHere.value & mask) !== 0) return;
      if (pointerId !== undefined) lobePointers.set(mask, pointerId);
      pressedHere.value |= mask;
      props.pointer.press(mask, true);
      armPointerRelease();
    }

    /** Release ONLY what this pad pressed (the ownership rule). */
    function lobeUp(mask: number) {
      if (!isPadMask(mask)) return;
      lobePointers.delete(mask);
      if ((pressedHere.value & mask) === 0) return;
      pressedHere.value &= ~mask;
      props.pointer.press(mask, false);
      if (pressedHere.value === 0) disarmPointerRelease();
    }

    /** Release every bit this pad holds (shape switch / seat teardown). */
    function releaseLobes() {
      for (const { mask } of PAD_BUTTONS) lobeUp(mask);
    }

    // A host-driven SHAPE SWITCH unmounts the seat without a pointerup:
    // switching to follow (or losing the target) must not leave a remote
    // mouse button down. Same reason a changed target releases: the old
    // seat's buttons are gone before they can see the pointerup.
    watch(
      () => props.mode,
      () => {
        endDrag();
        releaseLobes();
        padGestures.reset();
      },
    );
    watch(
      () => props.buttonsTarget,
      () => releaseLobes(),
    );

    onBeforeUnmount(() => {
      endDrag();
      releaseLobes();
      disarmPointerRelease();
      activityEl?.removeEventListener("pointerdown", onActivityDown, true);
      activityEl = null;
    });

    /** The three-button seat — the pad's own pills, or the `buttons` slot
     *  when the host wants to style them. The slot is SCOPED and wired to
     *  the pad's own press path, so a host button is never dead: pressing
     *  through `press` keeps the one-holder-per-bit law and feeds the same
     *  pointer state. Pass the originating `pointerId` as the third
     *  argument and the pad's window-level pointerup/cancel also releases a
     *  host button that unmounts mid-press; without one, that particular
     *  release stays the host's job (the pad still releases its bits on
     *  mode/target change and unmount). */
    function renderButtons() {
      return (
        <div
          class="hk-virtual-mouse-pad__buttons"
          role="group"
          aria-label={t("hikari::remoteInput.pad", "Buttons and wheel")}
          data-inline={props.buttonsTarget ? undefined : true}
        >
          {slots.buttons
            ? slots.buttons({
                press: (mask: number, down: boolean, pointerId?: number) => {
                  if (down) lobeDown(mask, pointerId);
                  else lobeUp(mask);
                },
                held: props.pointer.state.buttons,
                pressed: pressedHere.value,
              })
            : PAD_BUTTONS.map(({ key, mask }) => (
                <button
                  key={key}
                  type="button"
                  class="hk-virtual-mouse-pad__button"
                  data-lobe={key}
                  data-held={(props.pointer.state.buttons & mask) !== 0 || undefined}
                  aria-label={t(`hikari::remoteInput.btn.${key}`, key)}
                  onPointerdown={(e) => { e.preventDefault(); lobeDown(mask, e.pointerId); }}
                  onPointerleave={() => lobeUp(mask)}
                  onPointercancel={(e: PointerEvent) => lobeUp(mask)}
                >
                  {t(`hikari::remoteInput.btn.${key}.short`, key.slice(0, 1).toUpperCase())}
                </button>
              ))}
        </div>
      );
    }

    function renderCursor() {
      return (
        <HkVirtualCursor
          x={props.pointer.state.x}
          y={props.pointer.state.y}
          viewport={props.viewport}
          buttons={props.pointer.state.buttons}
          middle
          onPress={(mask: number, down: boolean) => props.pointer.press(mask, down)}
        />
      );
    }

    return () => {
      const planar = props.mode === "planar";
      return (
        <div
          class="hk-virtual-mouse-pad"
          data-mode={props.mode}
          role="group"
          aria-label={t("hikari::virtualMousePad.label", "Virtual mouse pad")}
          ref={rootRef}
          onPointerdown={onSurfaceDown}
        >
          {props.mode === "follow" ? renderCursor() : null}
          {planar
            ? (props.buttonsTarget
                ? h(Teleport, { to: props.buttonsTarget }, [renderButtons()])
                : renderButtons())
            : null}
        </div>
      );
    };
  },
});
