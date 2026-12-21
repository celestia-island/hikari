// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.3 Flash); human-directed.

import { MousePointerClick } from "lucide-vue-next";

import {
  computed,
  defineComponent,
  h,
  nextTick,
  onBeforeUnmount,
  ref,
  watch,
  type ComponentPublicInstance,
  type PropType,
  type VNodeChild,
} from "vue";

import { useI18n } from "../i18n/context";
import HkPopover from "./HkPopover";
import {
  MASK_LEFT,
  MASK_MIDDLE,
  MASK_RIGHT,
  type HkRemoteDockItem,
  type RemoteButtonActions,
} from "./remoteInputTypes";
import "./HkRemoteInputDock.scss";

/** Per-instance ids for aria-controls targets. */
let dockSeq = 0;

/**
 * HkRemoteInputDock — the remote-control dial, and the remote dock bar.
 *
 * Two shapes share one component, and the v1 shape is the DEFAULT so an
 * existing consumer keeps working unchanged:
 *
 * 1. THE DIAL (no `items`): a floating dial button (fixed to a corner,
 *    above the session surface) that expands into the remote-input
 *    control card — the direct/virtual mode switch, the left/middle/
 *    right hold-buttons plus wheel taps wired into `actions`, and the
 *    HOST slot for the owning surface's view controls.
 * 2. THE DOCK BAR (`items` given): the dial becomes a bottom dock bar —
 *    one icon seat per item, each opening an HkPopover anchored above
 *    the seat whose content is the item's named slot. The dock itself
 *    never knows what a seat does; the host composes the popovers.
 *
 * `collapsed` mills either shape down to a thin bottom-edge handle
 * (full host width) — the takeover state of a remote session. A pointer
 * entering the bottom edge (mouse) or a touch on the handle expands the
 * dock; Escape or an outside pointerdown collapses it again while the
 * grab is open. A milled dock NEVER expands from an unrelated
 * interaction: the handle is the only edge that opens it.
 *
 * Hold semantics (the flagship phone flow: one thumb HOLDS a pad
 * button while the other works the canvas): a held pad KEEPS the card
 * open — the outside-pointerdown dismissal stands down while any pad
 * bit is held — and any path that unmounts the card anyway (Escape,
 * `hidden`, component teardown) force-releases every held bit, so a
 * removed button can never leave the remote button latched.
 *
 * The mask the pad reports is the PAD'S OWN held bits — the host
 * unions it with every other holder before wiring (see
 * RemoteButtonActions.setButtons); one holder per bit.
 *
 * Dismissal follows the HkFab grammar: outside pointerdown or Escape
 * closes the card (Escape is swallowed so an ancestor modal survives;
 * a hidden dock swallows nothing). A seat's open popover is a layer of
 * the dock: the dock closes it on Escape itself (the anchored popover
 * only listens on its own panel, which the pointer-open flow never
 * focuses), so closing a panel never also collapses the dock. The dock
 * SWALLOWS Escape only when the key is aimed at the dock (focus inside
 * it); a key pressed elsewhere is delegated onward — a hover grab is not
 * modal and must not steal Esc from the focused remote.
 */
export default defineComponent({
  name: "HkRemoteInputDock",
  props: {
    /** 'direct' — the finger/cursor is the pointer; 'virtual' — a
     *  pointer moves relatively (touchpad semantics). v-model:mode. */
    mode: { type: String as PropType<"direct" | "virtual">, default: "direct" },
    /** Button/wire actions; when absent the pad renders disabled. */
    actions: { type: Object as PropType<RemoteButtonActions | null>, default: null },
    /** Hide the whole dial (e.g. no live session). */
    hidden: { type: Boolean, default: false },
    /**
     * The dock bar's seats. An EMPTY list keeps the v1 dial + card; a
     * non-empty list switches the component to the bottom dock bar.
     * Seats are host vocabulary (label + icon + popover slot), so the
     * component renders any set without knowing what they do.
     */
    items: { type: Array as PropType<HkRemoteDockItem[]>, default: () => [] },
    /**
     * Mill the dock to the thin bottom-edge handle — the takeover state
     * of a remote session. v-model:collapsed: expanding from the handle
     * emits `false`, Escape / an outside pointerdown emits `true`.
     */
    collapsed: { type: Boolean, default: false },
  },
  emits: {
    "update:mode": (_mode: "direct" | "virtual") => true,
    "update:collapsed": (_collapsed: boolean) => true,
  },
  setup(props, { emit, slots }) {
    const { t } = useI18n();
    const seq = ++dockSeq;
    const open = ref(false);
    /** The dock bar's open popover seat (one at a time). */
    const openKey = ref<string | null>(null);
    /** The milled handle was grabbed open by a bottom-edge interaction.
     *  The `collapsed` prop is the host's mill state; the grab is the
     *  LOCAL open that a handle interaction buys, so a host that only
     *  binds `collapsed` still gets a usable dock. */
    const grabbed = ref(false);
    /** Set while a POINTER interaction is expanding the mill, so the focus
     *  a click may trigger does not also move the focus. Cleared when the
     *  interaction ends (collapse, leave, up) — a hover expansion is
     *  followed by no focus event, so the flag must not outlive it. */
    let expandByPointer = false;
    const rootRef = ref<HTMLElement>();

    /** Hold-buttons: pointerdown presses, pointerup/leave/cancel
     *  releases — the pad speaks the absolute-mask action, so the
     *  mask of CURRENTLY HELD pads is sent on every transition. */
    const held = ref(0);

    /** The anchor element per dock-bar seat (HkPopover needs a live
     *  element, and a seat only exists after its first render). */
    const anchorEls = new Map<string, HTMLElement>();

    const isDock = computed(() => props.items.length > 0);
    /** Mill state AND no grab: only the edge handle renders. */
    const milled = computed(() => props.collapsed && !grabbed.value);

    /** Release every held bit. Unconditional on `held` itself; the
     *  wire call is best-effort (actions may have vanished with the
     *  session) — called from every teardown path so a removed button
     *  can never stay latched on the remote. */
    function releaseAll() {
      if (held.value === 0) return;
      held.value = 0;
      props.actions?.setButtons(0);
    }

    function padDown(mask: number) {
      if (!props.actions) return;
      held.value |= mask;
      props.actions.setButtons(held.value);
    }
    function padUp(mask: number) {
      // Clear the bit FIRST: `actions` may vanish mid-gesture (the
      // session dropped) and the local bookkeeping must not strand it.
      if ((held.value & mask) === 0) return;
      held.value &= ~mask;
      props.actions?.setButtons(held.value);
    }

    // ------------------------------------------------------------------
    // Dismissal: one document listener pair, armed while the v1 card, a
    // grabbed mill OR an open seat panel is live.
    // ------------------------------------------------------------------
    let docArmed = false;

    function syncDocListeners() {
      const want = open.value || grabbed.value || openKey.value !== null;
      if (want === docArmed) return;
      docArmed = want;
      if (want) {
        document.addEventListener("keydown", onDocKeydown, true);
        document.addEventListener("pointerdown", onDocPointerdown, true);
      } else {
        document.removeEventListener("keydown", onDocKeydown, true);
        document.removeEventListener("pointerdown", onDocPointerdown, true);
      }
    }

    function unbind() {
      docArmed = false;
      document.removeEventListener("keydown", onDocKeydown, true);
      document.removeEventListener("pointerdown", onDocPointerdown, true);
      stopSeatEscapeWait();
    }

    // The seat-panel Escape is decided in the BUBBLE phase, after every
    // popover layer on the path had its turn: a popover NESTED inside a
    // seat panel consumes Escape on its own panel (HkPopover preventDefaults
    // there), and an inner layer must win. Deciding in capture would close
    // the seat underneath it.
    let pendingSeatEscape: KeyboardEvent | null = null;
    let seatEscapeListening = false;

    function armSeatEscapeWait(e: KeyboardEvent) {
      pendingSeatEscape = e;
      if (seatEscapeListening) return;
      seatEscapeListening = true;
      document.addEventListener("keydown", onSeatEscapeBubble);
    }

    function stopSeatEscapeWait() {
      pendingSeatEscape = null;
      if (!seatEscapeListening) return;
      seatEscapeListening = false;
      document.removeEventListener("keydown", onSeatEscapeBubble);
    }

    function onSeatEscapeBubble(e: KeyboardEvent) {
      if (e !== pendingSeatEscape) return;
      stopSeatEscapeWait();
      // A nested layer (or the seat panel itself) consumed it: its close
      // is the one the user asked for, so the seat survives.
      if (e.defaultPrevented) return;
      const swallow = aimedAtDockOrPanel(e);
      openKey.value = null;
      syncDocListeners();
      if (swallow) {
        e.preventDefault();
        e.stopPropagation();
      }
    }

    /** Is this event aimed at the dock itself (focus on a seat, the bulb,
     *  or the handle) or at its OPEN SEAT PANEL? Only then may the dock
     *  SWALLOW the key. The panel is teleported into the overlay root, so
     *  a containment check against the dock root alone reads panel focus
     *  as "elsewhere" — the panel id closes that gap. */
    function aimedAtDockOrPanel(e: Event): boolean {
      const target = e.target;
      if (!(target instanceof Node)) return false;
      const root = rootRef.value;
      if (root !== undefined && root !== null && root.contains(target)) return true;
      if (openKey.value === null) return false;
      const panel = document.getElementById(popoverPanelId(openKey.value));
      return panel !== null && panel.contains(target);
    }

    function onDocKeydown(e: KeyboardEvent) {
      if (e.key !== "Escape" || props.hidden) return;
      // A seat's panel is a layer of THIS dock. The anchored HkPopover
      // only listens on its own panel, and the pointer-open flow leaves
      // focus on the trigger — so the dock closes the panel here. It
      // swallows the key only when the key was aimed at the dock; a key
      // pressed elsewhere is delegated onward after the panel closes.
      if (openKey.value !== null) {
        armSeatEscapeWait(e);
        return;
      }
      if (open.value) {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        return;
      }
      if (grabbed.value) {
        // A grab is not modal (hovering the bottom edge expands it): the
        // Escape collapses the grab, but only a dock-focused Escape is
        // swallowed — a focused remote surface keeps its own Esc.
        const swallow = aimedAtDockOrPanel(e);
        collapseDock();
        if (swallow) {
          e.preventDefault();
          e.stopPropagation();
        }
      }
    }

    function onDocPointerdown(e: PointerEvent) {
      const root = rootRef.value;
      if (root && e.target instanceof Node && root.contains(e.target)) return;
      // A HELD pad keeps the card open (the hold-and-work flow): the
      // dismissal stands down while any bit is held.
      if (held.value !== 0) return;
      // The popover backdrop owns this press (it closes the panel).
      if (openKey.value !== null) return;
      if (open.value) {
        setOpen(false);
        return;
      }
      if (grabbed.value) collapseDock();
    }

    function setOpen(next: boolean) {
      open.value = next;
      if (!next) {
        releaseAll();
        openKey.value = null;
      }
      syncDocListeners();
    }

    /** A bottom-edge interaction expanded a milled dock. */
    function expandDock() {
      if (props.hidden || !props.collapsed || grabbed.value) return;
      grabbed.value = true;
      openKey.value = null;
      syncDocListeners();
      emit("update:collapsed", false);
    }

    /** The grabbed dock collapsed again (Escape / outside press). */
    function collapseDock() {
      if (!grabbed.value) return;
      grabbed.value = false;
      openKey.value = null;
      // The interaction is over: a pointer-driven expansion must not leave
      // its flag behind, or the NEXT keyboard focus on the handle takes the
      // pointer early-return and silently does nothing.
      expandByPointer = false;
      releaseAll();
      syncDocListeners();
      emit("update:collapsed", true);
    }

    /** Focus the first control of the freshly expanded dock. A keyboard
     *  expansion unmounts the handle that had focus; without this the
     *  focus falls to <body> and the operator must tab from the top of
     *  the page. */
    function focusFirstControl() {
      const root = rootRef.value;
      if (!root) return;
      const first = root.querySelector<HTMLElement>(
        ".hk-remote-input-dock__item-btn:not(:disabled), .hk-remote-input-dock__dial",
      );
      first?.focus();
    }

    /** The handle expands on hover for a pointer that can hover, and on
     *  the touch press itself for a finger (a touch's "enter" IS its
     *  press — expanding on enter would open the dock under the finger
     *  before the touch is even meant as a tap). */
    function onHandleEnter(e: PointerEvent) {
      if (e.pointerType === "touch") return;
      expandByPointer = true;
      expandDock();
    }

    /** The handle was activated by pointer (touch press / click). */
    function onHandleDown() {
      expandByPointer = true;
      expandDock();
    }

    /** The pointer interaction ended without a focus event: drop the flag
     *  so the next keyboard focus takes the keyboard path. */
    function onHandlePointerEnd() {
      expandByPointer = false;
    }

    /** The handle got FOCUS: the keyboard/programmatic expansion path.
     *  It is a first-class way to open the mill, so the focus follows the
     *  dock into its first control. */
    function onHandleFocus() {
      if (expandByPointer) {
        expandByPointer = false;
        return;
      }
      if (props.hidden || !props.collapsed) return;
      expandDock();
      nextTick(focusFirstControl);
    }

    /** One seat's popover, by call. An open seat arms the document
     *  listeners by itself: the unmilled dock bar renders with
     *  `collapsed` false and no grab, so the Escape handler must be live
     *  for the panel alone. */
    function setItemOpen(item: HkRemoteDockItem, next: boolean) {
      if (next && item.disabled) return;
      openKey.value = next ? item.key : null;
      syncDocListeners();
    }
    function toggleItem(item: HkRemoteDockItem) {
      if (item.disabled) return;
      setItemOpen(item, openKey.value !== item.key);
    }

    /** The named slot behind one seat (the host's panel). */
    function dockSlot(item: HkRemoteDockItem): VNodeChild {
      const slot = (slots as Record<string, (() => VNodeChild) | undefined>)[item.popover];
      return slot ? slot() : null;
    }

    /** The id the seat's trigger points at with aria-controls while open. */
    function popoverPanelId(key: string) {
      return `hk-dock-${seq}-${key}`;
    }

    /** Function ref: the seat element is what its popover anchors to. */
    function bindAnchor(key: string) {
      return (el: Element | ComponentPublicInstance | null) => {
        if (el instanceof HTMLElement) anchorEls.set(key, el);
        else anchorEls.delete(key);
      };
    }

    // hidden while open: the card vanishes with the session — release
    // everything and stand the listeners down (an invisible dock must
    // not swallow Escape for the whole app).
    watch(
      () => props.hidden,
      (h) => {
        if (!h) return;
        if (open.value) setOpen(false);
        grabbed.value = false;
        openKey.value = null;
        syncDocListeners();
      },
    );
    // The mill closed from the host side: drop the local grab so the
    // next handle interaction opens a fresh one.
    watch(
      () => props.collapsed,
      (collapsed) => {
        if (!collapsed) return;
        if (open.value) setOpen(false);
        grabbed.value = false;
        openKey.value = null;
        syncDocListeners();
      },
    );
    // The seat set changed: an open popover whose seat is gone closes,
    // and switching to the dock bar retires the v1 card.
    watch(
      () => props.items,
      (items) => {
        if (items.length > 0 && open.value) setOpen(false);
        if (openKey.value !== null && !items.some((item) => item.key === openKey.value)) {
          openKey.value = null;
          syncDocListeners();
        }
      },
    );
    // actions vanishing mid-hold (the session dropped): the disabled
    // pad would swallow the pointerup — release what it held.
    watch(
      () => props.actions,
      (a) => {
        if (!a) releaseAll();
      },
    );
    onBeforeUnmount(() => {
      unbind();
      releaseAll();
    });

    function setMode(mode: "direct" | "virtual") {
      emit("update:mode", mode);
    }

    const padItems = computed(() => [
      { key: "left", mask: MASK_LEFT },
      { key: "middle", mask: MASK_MIDDLE },
      { key: "right", mask: MASK_RIGHT },
    ] as const);

    /** Roving-tab tabindex: only the checked radio is a tab stop. */
    function radioTabindex(mode: "direct" | "virtual") {
      return props.mode === mode ? 0 : -1;
    }
    function onRadiogroupKeydown(e: KeyboardEvent) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      setMode(props.mode === "direct" ? "virtual" : "direct");
    }

    /** The milled dock: a thin full-width handle on the host bottom edge. */
    function renderHandle() {
      return (
        <div class="hk-remote-input-dock" data-collapsed="" ref={rootRef}>
          <button
            type="button"
            class="hk-remote-input-dock__handle"
            aria-label={t("hikari::remoteInput.handle", "Show remote tools")}
            aria-expanded={false}
            onPointerenter={onHandleEnter}
            onPointerdown={onHandleDown}
            onPointerleave={onHandlePointerEnd}
            onPointerup={onHandlePointerEnd}
            onPointercancel={onHandlePointerEnd}
            onFocus={onHandleFocus}
          />
        </div>
      );
    }

    /** The dock bar: host view controls, then one icon seat per item,
     *  each with its own anchored popover. */
    function renderBar() {
      return (
        <div class="hk-remote-input-dock" data-dock="" ref={rootRef}>
          <div
            class="hk-remote-input-dock__bar"
            role="group"
            aria-label={t("hikari::remoteInput.dock", "Remote tools")}
          >
            {slots.default ? (
              <div class="hk-remote-input-dock__lead">{slots.default()}</div>
            ) : null}
            {props.items.map((item) => (
              <div
                key={item.key}
                class="hk-remote-input-dock__item"
                data-open={openKey.value === item.key || undefined}
                ref={bindAnchor(item.key)}
              >
                <button
                  type="button"
                  class="hk-remote-input-dock__item-btn"
                  aria-label={item.label}
                  aria-haspopup="dialog"
                  aria-expanded={openKey.value === item.key}
                  aria-controls={
                    openKey.value === item.key ? popoverPanelId(item.key) : undefined
                  }
                  disabled={item.disabled}
                  onClick={() => toggleItem(item)}
                >
                  {h(item.icon, { size: 18, "aria-hidden": "true" })}
                </button>
                <HkPopover
                  modelValue={openKey.value === item.key}
                  onUpdate:modelValue={(value: boolean) => setItemOpen(item, value)}
                  anchorRef={anchorEls.get(item.key) ?? null}
                  placement="top"
                  offset={6}
                  title={item.label}
                >
                  <div class="hk-remote-input-dock__pop" id={popoverPanelId(item.key)}>
                    {dockSlot(item)}
                  </div>
                </HkPopover>
              </div>
            ))}
          </div>
        </div>
      );
    }

    /** The v1 dial + card, unchanged for existing consumers. */
    function renderDial() {
      return (
        <div class="hk-remote-input-dock" ref={rootRef}>
          <button
            type="button"
            class="hk-remote-input-dock__dial"
            data-open={open.value || undefined}
            aria-expanded={open.value}
            aria-label={t("hikari::remoteInput.dial", "Remote input")}
            onClick={() => setOpen(!open.value)}
          >
            <MousePointerClick size={20} aria-hidden="true" />
          </button>
          {open.value ? (
            <div
              class="hk-remote-input-dock__card"
              role="group"
              aria-label={t("hikari::remoteInput.card", "Remote input controls")}
            >
              <div
                class="hk-remote-input-dock__modes"
                role="radiogroup"
                aria-label={t("hikari::remoteInput.mode", "Pointer mode")}
                onKeydown={onRadiogroupKeydown}
              >
                <button
                  type="button"
                  role="radio"
                  tabindex={radioTabindex("direct")}
                  aria-checked={props.mode === "direct"}
                  class="hk-remote-input-dock__mode"
                  data-active={props.mode === "direct" || undefined}
                  onClick={() => setMode("direct")}
                >
                  {t("hikari::remoteInput.mode.direct", "Direct touch")}
                </button>
                <button
                  type="button"
                  role="radio"
                  tabindex={radioTabindex("virtual")}
                  aria-checked={props.mode === "virtual"}
                  class="hk-remote-input-dock__mode"
                  data-active={props.mode === "virtual" || undefined}
                  onClick={() => setMode("virtual")}
                >
                  {t("hikari::remoteInput.mode.virtual", "Virtual mouse")}
                </button>
              </div>
              <div
                class="hk-remote-input-dock__pad"
                role="group"
                aria-label={t("hikari::remoteInput.pad", "Buttons and wheel")}
              >
                {padItems.value.map(({ key, mask }) => (
                  <button
                    key={key}
                    type="button"
                    class="hk-remote-input-dock__btn"
                    disabled={!props.actions}
                    aria-label={t(`hikari::remoteInput.btn.${key}`, key)}
                    onPointerdown={(e) => { e.preventDefault(); padDown(mask); }}
                    onPointerup={() => padUp(mask)}
                    onPointerleave={() => padUp(mask)}
                    onPointercancel={() => padUp(mask)}
                  >
                    {t(`hikari::remoteInput.btn.${key}`, key).slice(0, 1).toUpperCase()}
                  </button>
                ))}
                <button
                  type="button"
                  class="hk-remote-input-dock__btn"
                  disabled={!props.actions}
                  aria-label={t("hikari::remoteInput.wheelUp", "Wheel up")}
                  onClick={() => props.actions?.wheel(1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  class="hk-remote-input-dock__btn"
                  disabled={!props.actions}
                  aria-label={t("hikari::remoteInput.wheelDown", "Wheel down")}
                  onClick={() => props.actions?.wheel(-1)}
                >
                  ↓
                </button>
              </div>
              {/* Host view controls (fit/fill, landscape lock, …). */}
              {slots.default ? (
                <div class="hk-remote-input-dock__host">{slots.default()}</div>
              ) : null}
            </div>
          ) : null}
        </div>
      );
    }

    return () => {
      if (props.hidden) return null;
      if (milled.value) return renderHandle();
      if (isDock.value) return renderBar();
      return renderDial();
    };
  },
});