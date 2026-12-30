// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.3 Flash); human-directed.

import { MousePointerClick } from "lucide-vue-next";

import {
  computed,
  defineComponent,
  h,
  nextTick,
  onBeforeUnmount,
  ref,
  shallowReactive,
  watch,
  type ComponentPublicInstance,
  type PropType,
  type VNodeChild,
} from "vue";

import { useI18n } from "../i18n/context";
import type { HkPad } from "../runtime/containerPad";
import HkCornerBadge from "./HkCornerBadge";
import HkDockBar from "./HkDockBar";
import HkIconButton from "./HkIconButton";
import HkPopover from "./HkPopover";
import HkTooltip from "./HkTooltip";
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
 *    `sheetOnMobile` is forwarded to each seat's HkPopover, so on
 *    mobile-width viewports an opted-in dock opens its seat panels as
 *    bottom sheets instead of anchored popovers.
 *
 *    A seat is ACTIVE when its popover is open or the host marks it
 *    persistent-active (`item.active`): the primary variant plus
 *    `data-active` and `aria-current` (the seat opens a panel, so the
 *    current-destination semantics fit). An optional item badge rides
 *    the HkCornerBadge primitive, aria-hidden unless the host names it.
 *    The open seat is UNCONTROLLED by default; a host that binds
 *    `v-model:open` owns it (auto-opening the keyboard seat on connect),
 *    and every close path emits `update:open(null)` instead of mutating.
 *
 * `collapsed` mills either shape down to a thin bottom-edge handle
 * (full host width) — the takeover state of a remote session. A press on
 * the handle (pointerdown — mouse, pen and touch alike) or keyboard
 * focus on it expands the dock; a pointer merely hovering the edge
 * brightens the bar and never opens the dock (the remote machine's
 * taskbar shares that bottom edge). Escape or an outside pointerdown
 * collapses it again while the grab is open. A milled dock NEVER
 * expands from an unrelated interaction: the handle is the only edge
 * that opens it.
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
 * focuses), so closing a panel never also collapses the dock.
 *
 * The dock-aimed Escape is decided on the dock ROOT's bubble handler, so
 * an ancestor layer cannot run first (its bubble handler is outside the
 * root), while a seat panel and any popover nested in it live in the
 * teleport root and win by never reaching the dock handler. An Escape
 * pressed elsewhere is delegated: the seat closes and the grab re-mills
 * WITHOUT swallowing — a grab is not modal and must not steal Esc from
 * the focused remote.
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
    /**
     * Forwarded to each seat's HkPopover: dock the open seat panel as a
     * bottom sheet on mobile-width viewports (<768px) — clickable scrim,
     * aria-modal panel, title band with close — instead of the anchored
     * popover. Desktop widths keep the anchored popover, and the v1
     * dial card is unaffected.
     */
    sheetOnMobile: { type: Boolean, default: false },
    /**
     * The open seat's key — v-model:open. When undefined the dock keeps
     * its internal single-open-seat state; when the host passes `open`
     * (including `null`) the dock follows the prop and USER actions
     * (seat press, Escape, outside dismissal) emit `update:open` instead
     * of mutating, so the host can drive it (e.g. auto-open a seat).
     */
    open: { type: String as PropType<string | null>, default: undefined },
    /**
     * Shared container-padding step forwarded to every seat's HkPopover
     * (`padding`). Unset keeps HkPopover's own default inset byte-for-byte;
     * any HkPad step ("none", "xs", "sm", "md", "lg") gives the
     * teleported panel body that standard content frame without a host
     * CSS override.
     */
    popPadding: { type: String as PropType<HkPad>, default: undefined },
  },
  emits: {
    "update:mode": (_mode: "direct" | "virtual") => true,
    "update:collapsed": (_collapsed: boolean) => true,
    "update:open": (_open: string | null) => true,
  },
  setup(props, { emit, slots }) {
    const { t } = useI18n();
    const seq = ++dockSeq;
    const open = ref(false);
    /** The dock bar's open popover seat (one at a time). */
    const openKey = ref<string | null>(null);
    /** True when the host owns the open seat through v-model:open. */
    const openControlled = computed(() => props.open !== undefined);
    /** The seat whose panel is open: the host's prop when controlled,
     *  else the internal state (`undefined` on the prop = uncontrolled). */
    const seatOpenKey = computed<string | null>(() =>
      props.open !== undefined ? (props.open ?? null) : openKey.value,
    );
    /** The milled handle was grabbed open by a bottom-edge interaction.
     *  The `collapsed` prop is the host's mill state; the grab is the
     *  LOCAL open that a handle interaction buys, so a host that only
     *  binds `collapsed` still gets a usable dock. */
    const grabbed = ref(false);
    /** Set while a POINTER press is expanding the mill, so the focus a
     *  click may trigger does not also run the keyboard path and move the
     *  focus. Cleared when the interaction ends (collapse, pointer end)
     *  and by the host-driven watches, so the flag never outlives its
     *  press. */
    let expandByPointer = false;
    const rootRef = ref<HTMLElement>();

    /** Hold-buttons: pointerdown presses, pointerup/leave/cancel
     *  releases — the pad speaks the absolute-mask action, so the
     *  mask of CURRENTLY HELD pads is sent on every transition. */
    const held = ref(0);

    /** The anchor element per dock-bar seat (HkPopover needs a live
     *  element, and a seat only exists after its first render). Shallow
     *  reactive: a mount-time anchor ref must re-render once so an
     *  ALREADY-OPEN popover receives its anchor prop (a plain Map left a
     *  controlled open mount unpositioned until some unrelated render);
     *  shallow keeps the raw HTMLElements unwrapped. */
    const anchorEls = shallowReactive(new Map<string, HTMLElement>());
    /** Stable per-key function refs: Vue re-invokes function refs when
     *  their identity changes, so one binder per key keeps the reactive
     *  anchor map from triggering a render loop on every patch. */
    const anchorBinders = new Map<
      string,
      (el: Element | ComponentPublicInstance | null) => void
    >();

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
    // ------------------------------------------------------------------
    // Dismissal: document listeners (armed while the v1 card, a grabbed
    // mill OR an open seat panel is live) plus a keydown handler on the
    // dock ROOT itself.
    // ------------------------------------------------------------------
    let docArmed = false;

    function syncDocListeners() {
      const want =
        !props.hidden && (open.value || grabbed.value || seatOpenKey.value !== null);
      if (want === docArmed) return;
      docArmed = want;
      if (want) {
        document.addEventListener("keydown", onDocKeydown, true);
        document.addEventListener("keydown", onDocKeydownDelegated);
        document.addEventListener("pointerdown", onDocPointerdown, true);
      } else {
        document.removeEventListener("keydown", onDocKeydown, true);
        document.removeEventListener("keydown", onDocKeydownDelegated);
        document.removeEventListener("pointerdown", onDocPointerdown, true);
      }
    }

    function unbind() {
      docArmed = false;
      document.removeEventListener("keydown", onDocKeydown, true);
      document.removeEventListener("keydown", onDocKeydownDelegated);
      document.removeEventListener("pointerdown", onDocPointerdown, true);
    }

    /**
     * ESCAPE AIMED AT THE DOCK — decided on the dock root's own BUBBLE
     * handler. The seat panel and any popover nested inside it live in the
     * teleport root, so their Escape never bubbles through the dock root:
     * an inner layer always wins by never reaching this handler.
     *
     * Deciding here (instead of on document) also keeps an ancestor layer
     * from winning first: an ancestor that handles Escape in its own bubble
     * phase and stops propagation is OUTSIDE the dock root, so the dock
     * closes its seat and swallows before that ancestor is reached.
     */
    function onRootKeydown(e: KeyboardEvent) {
      if (e.key !== "Escape" || props.hidden) return;
      // A control INSIDE the root (the bar's lead slot is host content) may
      // have consumed the Escape already; an inner consumer owns the key —
      // closing the seat underneath it would be the same bug the teleported
      // panels are protected from.
      if (e.defaultPrevented) return;
      if (seatOpenKey.value !== null) {
        // No inner layer can reach this handler, so the key is the dock's.
        clearSeatOpen();
        syncDocListeners();
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (grabbed.value) {
        collapseDock();
        e.preventDefault();
        e.stopPropagation();
      }
    }

    /** The v1 card keeps its document-CAPTURE dismissal (Escape closes it
     *  and is swallowed so an ancestor modal does not also react). */
    function onDocKeydown(e: KeyboardEvent) {
      if (e.key !== "Escape" || props.hidden) return;
      if (open.value) {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
      }
    }

    /** Escape pressed OUTSIDE the dock: close the seat / re-mill the grab
     *  WITHOUT swallowing the key — the focused remote (or another layer)
     *  keeps its Esc. A key an inner layer already consumed is left alone. */
    function onDocKeydownDelegated(e: KeyboardEvent) {
      if (e.key !== "Escape" || props.hidden) return;
      if (e.defaultPrevented) return;
      if (seatOpenKey.value !== null) {
        clearSeatOpen();
        syncDocListeners();
        return;
      }
      if (grabbed.value) collapseDock();
    }

    function onDocPointerdown(e: PointerEvent) {
      const root = rootRef.value;
      if (root && e.target instanceof Node && root.contains(e.target)) return;
      // A HELD pad keeps the card open (the hold-and-work flow): the
      // dismissal stands down while any bit is held.
      if (held.value !== 0) return;
      // The popover backdrop owns this press (it closes the panel).
      if (seatOpenKey.value !== null) return;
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
        clearSeatOpen();
      }
      syncDocListeners();
    }

    /** Change the open seat: emit when the host owns the prop, mutate the
     *  internal state when it does not. */
    function applySeatOpen(next: string | null) {
      if (openControlled.value) {
        emit("update:open", next);
        return;
      }
      openKey.value = next;
    }

    /** Close the open seat (if any) through the same controlled path. */
    function clearSeatOpen() {
      if (seatOpenKey.value !== null) applySeatOpen(null);
      if (!openControlled.value) openKey.value = null;
    }

    /** A bottom-edge interaction expanded a milled dock. */
    function expandDock() {
      if (props.hidden || !props.collapsed || grabbed.value) return;
      grabbed.value = true;
      clearSeatOpen();
      syncDocListeners();
      emit("update:collapsed", false);
    }

    /** The grabbed dock collapsed again (Escape / outside press). */
    function collapseDock() {
      if (!grabbed.value) return;
      grabbed.value = false;
      clearSeatOpen();
      // The interaction is over: a pointer-driven expansion must not leave
      // its flag behind, or the NEXT keyboard focus on the handle takes the
      // pointer early-return and silently does nothing.
      resetPointerExpansion();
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

    /** The handle was PRESSED (mouse, pen and touch alike): the press IS
     *  the expansion. Hovering the edge never opens the mill — the
     *  remote machine's taskbar shares the bottom edge, so a hover
     *  opening would cover the picture under every reach for it. */
    function onHandleDown() {
      expandByPointer = true;
      expandDock();
    }

    /** Drop the pointer-expansion flag. Every path that ends or cancels
     *  the press goes through here — collapse, pointer end, and the
     *  host-driven watches — so the NEXT keyboard focus always takes the
     *  keyboard path (a flag that outlives its press silently kills that
     *  path). */
    function resetPointerExpansion() {
      expandByPointer = false;
    }

    function onHandlePointerEnd() {
      resetPointerExpansion();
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
      applySeatOpen(next ? item.key : null);
      syncDocListeners();
    }
    function toggleItem(item: HkRemoteDockItem) {
      if (item.disabled) return;
      setItemOpen(item, seatOpenKey.value !== item.key);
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
      const bound = anchorBinders.get(key);
      if (bound) return bound;
      const binder = (el: Element | ComponentPublicInstance | null) => {
        if (el instanceof HTMLElement) anchorEls.set(key, el);
        else anchorEls.delete(key);
      };
      anchorBinders.set(key, binder);
      return binder;
    }

    // hidden while open: the card vanishes with the session — release
    // everything and stand the listeners down (an invisible dock must
    // not swallow Escape for the whole app).
    watch(
      () => props.hidden,
      (h) => {
        if (!h) {
          syncDocListeners();
          return;
        }
        if (open.value) setOpen(false);
        grabbed.value = false;
        resetPointerExpansion();
        clearSeatOpen();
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
        resetPointerExpansion();
        clearSeatOpen();
        syncDocListeners();
      },
    );
    // The seat set changed: an open popover whose seat is gone closes,
    // and switching to the dock bar retires the v1 card.
    watch(
      () => props.items,
      (items) => {
        if (items.length > 0 && open.value) setOpen(false);
        const openSeat = seatOpenKey.value;
        if (openSeat !== null && !items.some((item) => item.key === openSeat)) {
          clearSeatOpen();
          syncDocListeners();
        }
      },
    );
    // Controlled open: the host's prop is the source of truth, so the
    // dismissal listeners arm and disarm with it (the internal path arms
    // them synchronously in setItemOpen already; this call is idempotent).
    // IMMEDIATE: a dock MOUNTED with a non-null `open` (the
    // auto-open-keyboard-on-connect path) must arm the document Escape /
    // pointerdown listeners on the very first frame, not wait for a prop
    // change that may never come.
    watch(
      seatOpenKey,
      () => {
        syncDocListeners();
      },
      { immediate: true },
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
        <div class="hk-remote-input-dock" data-collapsed="" ref={rootRef} onKeydown={onRootKeydown}>
          <button
            type="button"
            class="hk-remote-input-dock__handle"
            aria-label={t("hikari::remoteInput.handle", "Show remote tools")}
            aria-expanded={false}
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
        <div class="hk-remote-input-dock" data-dock="" ref={rootRef} onKeydown={onRootKeydown}>
          <HkDockBar anchor="plane" gap="0px" maxWidth="100%" padding="0.375rem">
            <div
              class="hk-remote-input-dock__bar"
              role="group"
              aria-label={t("hikari::remoteInput.dock", "Remote tools")}
            >
            {slots.default ? (
              <div class="hk-remote-input-dock__lead">{slots.default()}</div>
            ) : null}
            {props.items.map((item) => {
              const isOpen = seatOpenKey.value === item.key;
              // An open seat counts as active: the primary variant and
              // aria-current follow the popover, while `item.active`
              // keeps the highlight after the panel closes.
              const isActive = isOpen || item.active === true;
              const seatButton = (
                <HkIconButton
                  size={36}
                  variant={isActive ? "primary" : "secondary"}
                  class="hk-remote-input-dock__item-btn"
                  data-active={isActive ? "true" : undefined}
                  aria-label={item.label}
                  aria-haspopup="dialog"
                  aria-expanded={isOpen}
                  aria-current={isActive ? "true" : undefined}
                  aria-controls={isOpen ? popoverPanelId(item.key) : undefined}
                  disabled={item.disabled}
                  onClick={() => toggleItem(item)}
                >
                  {h(item.icon, { size: 18, "aria-hidden": "true" })}
                </HkIconButton>
              );
              return (
                <div
                  key={item.key}
                  class="hk-remote-input-dock__item"
                  data-open={isOpen || undefined}
                  ref={bindAnchor(item.key)}
                >
                  <HkTooltip text={item.label} placement="top">
                    {item.badge ? (
                      <HkCornerBadge
                        count={item.badge.count}
                        max={item.badge.max}
                        label={item.badge.label}
                        placement="top-right"
                      >
                        {seatButton}
                      </HkCornerBadge>
                    ) : (
                      seatButton
                    )}
                  </HkTooltip>
                  <HkPopover
                    modelValue={isOpen}
                    onUpdate:modelValue={(value: boolean) => setItemOpen(item, value)}
                    anchorRef={anchorEls.get(item.key) ?? null}
                    placement="top"
                    offset={6}
                    title={item.label}
                    sheetOnMobile={props.sheetOnMobile}
                    padding={props.popPadding}
                  >
                    <div class="hk-remote-input-dock__pop" id={popoverPanelId(item.key)}>
                      {dockSlot(item)}
                    </div>
                  </HkPopover>
                </div>
              );
            })}
            </div>
          </HkDockBar>
        </div>
      );
    }

    /** The v1 dial + card, unchanged for existing consumers. */
    function renderDial() {
      return (
        <div class="hk-remote-input-dock" ref={rootRef} onKeydown={onRootKeydown}>
          <HkTooltip text={t("hikari::remoteInput.dial", "Remote input")} placement="top">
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
          </HkTooltip>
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
