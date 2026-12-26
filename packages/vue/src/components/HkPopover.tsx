import {
  computed,
  defineComponent,
  nextTick,
  onActivated,
  onDeactivated,
  onUnmounted,
  ref,
  Teleport,
  useAttrs,
  watch,
  type PropType,
} from "vue";

import { usePopupManager, type PopupHandle } from "../runtime/usePopupManager";
import { hkPadStyle, type HkPad } from "../runtime/containerPad";
import { useBreakpoint } from "../runtime/useBreakpoint";
import { ancestorZoom } from "../runtime/cssZoom";
import { popupViewportRect } from "../runtime/popupBounds";
import { clampWithGutter, viewportGutterPx } from "../runtime/viewportGutter";
import { useI18n } from "../i18n/context";
import { useSurfaceTransition } from "../composables/useSurfaceTransition";
import { useSurfaceMachine } from "../composables/useSurfaceMachine";
import { attachOverlayScrollbars, type OverlayScrollbarHandle } from "../composables/useOverlayScrollbar";
import { useScrollScope } from "../composables/useScrollScope";
import { onceFrame } from "../runtime/animationBus";
import HIconButton from "./HkIconButton";
import HIcon from "./HkIcon";
import "./window-close.scss";
import "./HkPopover.scss";
import { OVERLAY_ROOT_SELECTOR, ensureOverlayRoot } from "../overlay/overlayRoot";
import { TOP_ROOT_SELECTOR, ensureTopRoot } from "../overlay/topRoot";

export type PopupPlacement =
  | "top" | "top-start" | "top-end"
  | "bottom" | "bottom-start" | "bottom-end"
  | "left" | "left-start" | "left-end"
  | "right" | "right-start" | "right-end";

type BaseSide = "top" | "bottom" | "left" | "right";
type Align = "start" | "center" | "end";

function parsePlacement(p: PopupPlacement): { side: BaseSide; align: Align } {
  const [side, align] = p.split("-") as [BaseSide, Align | undefined];
  return { side, align: align ?? "center" };
}

export default defineComponent({
  name: "HkPopover",
  props: {
    modelValue: { type: Boolean, required: true },
    placement: {
      type: String as PropType<PopupPlacement>,
      default: "bottom",
    },
    offset: { type: Number, default: 4 },
    autoFlip: { type: Boolean, default: true },
    backdrop: { type: Boolean, default: true },
    closeOnBackdrop: { type: Boolean, default: true },
    closeOnEscape: { type: Boolean, default: true },
    glass: { type: Boolean, default: true },
    /** Shared container-padding override (see runtime/containerPad) for
     *  the panel's content inset — unset keeps the glass chrome's 4px
     *  (menu-voice) inset, or 0 without glass. Content panels (forms,
     *  editors, filter groups) set e.g. "md" instead of hand-padding
     *  their slot content. */
    padding: { type: String as PropType<HkPad>, default: undefined },
    anchorRef: { type: Object as PropType<HTMLElement | null>, default: null },
    /**
     * Dock the panel as a bottom sheet on mobile-width viewports (<768px,
     * useBreakpoint().isMobile): scrim (click closes) + full-width sheet
     * rising from the bottom edge, instead of the anchored popup. The
     * desktop path is untouched; z-order still rides the popup manager
     * either way. The mode flips live with the viewport — an open popover
     * closes when crossing the breakpoint rather than hanging mid-morph.
     */
    sheetOnMobile: { type: Boolean, default: false },
    /**
     * i18n-resolved surface name. While anchored (desktop) the popover is
     * a non-blocking hidden level, but the name still travels: the
     * modal-stack breadcrumb lists this layer the moment the popover
     * blocks as a mobile bottom sheet, and the sheet renders it as a
     * heading band. Popovers without a title fall back to a generic
     * localized label there (dev builds warn).
     */
    title: { type: String, default: "" },
    /**
     * The caption-band attachment opt-in (2026-11-17 user direction): the
     * trigger of this popover lives ON the host's window caption band (the
     * chrome-band row — chest's notification bell, top-bar menus, the
     * console face's avatar), so the panel must paint ABOVE that band
     * instead of being buried under the row it hangs from.
     *
     * The window titlebar stays the PAGE's top owner (modal veils keep
     * yielding to it — the chrome-band contract in styles/admin-tokens);
     * this opt-in teleports the surface into #hk-top-root, the band above
     * the titlebar (overlay/topRoot.ts), and positions it against the RAW
     * window so it may hug/overlap the band instead of being floored 4px
     * below it. Hosts pass `isNative()` — a browser face has no caption
     * band and keeps the plain overlay-root behavior.
     */
    aboveChrome: { type: Boolean, default: false },
  },
  emits: {
    "update:modelValue": (_v: boolean) => true,
    /** Fired when the surface joins the popup registry — the handle
     *  (id + zIndex) is the surface's identity as a stack layer. Hosts
     *  that reason about the WINDOW STACK (the modal breadcrumb listing
     *  every layer but its own sheet) use this edge to tell the
     *  popover's layer apart from the windows it floats above. */
    registered: (_handle: PopupHandle) => true,
    /** Fired once the close has fully settled (the leave transition
     * completed and the panel left the DOM) — the moment focus that
     * lived inside the closing panel falls back to <body>. Hosts that
     * reclaim focus after an Escape-style close want THIS edge, not a
     * timer: a fixed delay either races a long leave animation or
     * waits past a short one.
     *
     *  The emit rides a nextTick after the machine's closed phase, so a
     *  component UNMOUNTED in that same window drops it (Vue skips
     *  emits on unmounted instances) — a host that itself is going away
     *  has nothing to reclaim anyway. */
    closed: () => true,
    /** Hover intent for anchor↔popover safe travel. These fire on the WHOLE
     *  panel (padding and chrome included), not only its slot content; a
     *  consumer can track anchor/panel hover independently without the
     *  overlap open→leave→close→enter loop. */
    mouseenter: (_event: MouseEvent) => true,
    mouseleave: (_event: MouseEvent) => true,
  },
  setup(props, { emit, slots, expose }) {
    // The scroll scope captured ONCE at setup (null without a scope):
    // attaches re-fire from watcher callbacks, where inject has no
    // component instance to read — the captured value carries the scope
    // membership across every re-attach (useScrollScope 2026-12 slice).
    const scrollScope = useScrollScope();

    const attrs = useAttrs();
    const manager = usePopupManager();
    /** Nested caption attachment (round-1 verification finding,
     *  2026-11-17): when this popover's ANCHOR lives inside an
     *  above-titlebar layer (a filter panel's "add condition" chooser, a
     *  select opened from a caption menu row), it must join that root
     *  too. A child left in the overlay root would be painted UNDER its
     *  own parent — invisible and unclickable — and the parent's
     *  cross-root dismissal rule would close the parent underneath it.
     *  Inheritance is read from the DOM at open time, so hosts need no
     *  extra plumbing for nested surfaces. */
    const nestedInTopRoot = computed(
      () => (props.anchorRef as Element | null)?.closest?.(TOP_ROOT_SELECTOR) != null,
    );
    const aboveChrome = computed(() => props.aboveChrome || nestedInTopRoot.value);
    const { t } = useI18n();
    const handle = ref<PopupHandle | null>(null);
    const panelRef = ref<HTMLElement>();
    const resolvedPlacement = ref<PopupPlacement>(props.placement);
    const coords = ref<{ top?: number; left?: number; bottom?: number; right?: number }>({});

    const { isMobile } = useBreakpoint();
    const sheetMode = computed(() => props.sheetOnMobile && isMobile.value);
    /** The form factor this surface OPENED in. The render branches on it
     *  (not the live sheetMode) so a viewport crossing the mobile
     *  breakpoint mid-flight closes in the shape the surface was born in
     *  — the anchored popup must not flash in for the closing window of
     *  a dying sheet (or vice versa). Set on the machine's opening edge;
     *  the next open adopts whatever the viewport calls for. */
    const activeBranch = ref<"sheet" | "anchored">("anchored");

    // Crossing the mobile/desktop breakpoint mid-flight would leave a
    // SHEET-mode panel hung between two form factors — close it and let
    // the user reopen in the shape the viewport now calls for. Consumers
    // that never opted into sheetOnMobile keep the historic behavior
    // (stay open, reposition on the resize).
    watch(isMobile, () => {
      if (props.sheetOnMobile && props.modelValue) close();
    });

    // Open/close motion reported into the unified animation context
    // (animationBus) — one track for the whole surface, armed on the
    // machine's animation-phase edges.
    const surfTrack = useSurfaceTransition(300).track("surface");

    // ── Surface lifecycle machine ─────────────────────────────────────
    // One machine drives the sheet scrim and the panel in BOTH form
    // factors (the mobile sheet and the anchored popup) — the layers are
    // outputs of the shared phase, so the divergent-layer states of the
    // two-<Transition> era are unrepresentable (see
    // runtime/surfaceMachine.ts).
    const scrimRef = ref<HTMLElement>();
    const machine = useSurfaceMachine({
      layers: [
        // Budgets are the starvation-era bounds over the SCSS truths
        // (scrim 0.25s/0.2s, sheet panel 0.3s/0.25s, anchored pop
        // 0.2s/0.15s); the driver probes the live CSS durations and
        // tightens them.
        { prefix: "hk-popover-scrim", el: () => scrimRef.value, enterMs: () => 270, leaveMs: () => 240 },
        // The machine classes land on the INNER panel div — the probe
        // must read that element, not the positioning host (a classless
        // host reads duration 0 and kills the animation in real
        // browsers; the el-carries-the-classes invariant of #417/#418).
        { prefix: "hk-popover-sheet", el: () => panelRef.value, enterMs: () => 320, leaveMs: () => 280 },
        { prefix: "hk-popover", el: () => panelRef.value, enterMs: () => 240, leaveMs: () => 190 },
      ],
      onPhase: (from, to, event) => {
        if (to === "openingFrom") {
          surfTrack.run();
          activeBranch.value = sheetMode.value ? "sheet" : "anchored";
          // The open arm of the old modelValue watcher, verbatim.
          fullCleanup();
          // Blocking follows the sheet decision: anchored (desktop) the
          // popover is a hidden breadcrumb level, docked as a bottom
          // sheet (mobile) it is a window layer and must be listed —
          // hence the i18n `title` riding along.
          // Close channel for the modal-stack breadcrumb: the sheet form
          // of this popover IS a window layer while it blocks, so a
          // breadcrumb jump back past it must be able to dismiss it.
          // `closeOnEscape` / `closeOnBackdrop` are NOT consulted here —
          // they govern accidental DISMISSAL GESTURES, not closability, and
          // the sheet always renders its own ✕ (this popover has no
          // `closable` to mirror HkModal's).
          const registered = manager.register(
            "dropdown",
            false,
            props.title || undefined,
            sheetMode.value,
            close,
          );
          handle.value = registered;
          emit("registered", registered);
          if (sheetMode.value) {
            // Bottom sheet: nothing to anchor-measure; the scrim handles
            // dismissal (the outside-click shield is desktop-only).
            nextTick(() => {
              panelRef.value?.focus?.();
              // The sheet mounts on this render — attach the overlay
              // once the DOM has landed (sheet panels scroll; desktop
              // popovers size to content and need none).
              if (machine.mounted.value && sheetMode.value && panelRef.value) {
                detachPanelScrollbar();
                panelScrollbar = attachOverlayScrollbars(panelRef.value, {
                  axis: "vertical",
                  host: panelHostRef.value,
                  scope: scrollScope,
                });
              }
            });
          } else {
            computeInitialCoords();
            attachObservers();
            attachOutsideClickShield();
            nextTick(() => {
              computePosition();
              schedulePosition();
            });
          }
        } else if (to === "closingFrom") {
          surfTrack.run();
          // The close arm of the old watcher.
          detachObservers();
          detachOutsideClickShield();
        } else if (
          to === "closed" &&
          (from === "closingFrom" || from === "closingTo") &&
          event !== "UNMOUNT"
        ) {
          surfTrack.cancel();
          onPopupAfterLeave();
        }
      },
    });

    // Suppress native browser tooltips while the popover is open — and
    // not just on the anchor itself: a `title` on ANY descendant fires
    // the same native tooltip on top of the custom popup surface (the
    // model pill of hikari #338 was exactly that bug). Only non-empty
    // titles are blanked: `title=""` fires no native tooltip, so it is
    // left byte-for-byte as the consumer wrote it (and elements with no
    // title at all never gain one). Titles added to the subtree while
    // the popover is already open are NOT suppressed — the popover
    // content is the consumer's own popup surface, titles inside it are
    // legitimate. Only the `title` attribute is touched; aria-label and
    // friends stay as authored.
    let suppressedTitles: { el: Element; title: string }[] = [];

    function suppressNativeTitles(anchor: HTMLElement) {
      suppressedTitles = [];
      // querySelectorAll covers descendants only, so the anchor itself
      // rides along explicitly.
      const titled = [anchor, ...Array.from(anchor.querySelectorAll("[title]"))];
      for (const el of titled) {
        const title = el.getAttribute("title");
        if (title === null || title === "") continue;
        suppressedTitles.push({ el, title });
        el.setAttribute("title", "");
      }
    }

    function restoreNativeTitles() {
      for (const { el, title } of suppressedTitles) {
        el.setAttribute("title", title);
      }
      suppressedTitles = [];
    }

    watch(
      () => props.modelValue,
      (open) => {
        if (open) {
          if (props.anchorRef) suppressNativeTitles(props.anchorRef);
        } else {
          restoreNativeTitles();
        }
      },
      // immediate: a consumer can v-if the popover in already open — the
      // suppression must hold from the very first render, not just from
      // a false→true flip.
      { immediate: true },
    );

    // Anchor swapped while open: hand the retired subtree its titles
    // back before suppressing the new one, or the old anchor leaks a
    // blanked title forever (and a null anchor just releases the old
    // subtree without adopting a new one).
    watch(
      () => props.anchorRef,
      (anchor) => {
        if (!props.modelValue) return;
        restoreNativeTitles();
        if (anchor) suppressNativeTitles(anchor);
      },
    );

    function close() {
      emit("update:modelValue", false);
    }

    let resizeObserver: ResizeObserver | null = null;
    let positionScheduled = false;

    function schedulePosition() {
      if (positionScheduled) return;
      positionScheduled = true;
      onceFrame(() => {
        positionScheduled = false;
        computePosition();
      });
    }

    function computeInitialCoords() {
      const anchor = props.anchorRef;
      if (!anchor) return;
      const anchorRect = anchor.getBoundingClientRect();
      const panel = panelRef.value;
      const panelRect = panel ? panel.getBoundingClientRect() : null;
      const { side, align } = parsePlacement(props.placement);
      const off = props.offset;
      const c: typeof coords.value = {};
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      const isVertical = side === "top" || side === "bottom";
      const panelSize = panelRect ? (isVertical ? panelRect.width : panelRect.height) : 0;
      const anchorStart = isVertical ? anchorRect.left : anchorRect.top;
      const anchorEnd = isVertical ? anchorRect.right : anchorRect.bottom;
      const anchorSize = isVertical ? anchorRect.width : anchorRect.height;

      let crossPos: number;
      if (align === "start") {
        crossPos = anchorStart;
      } else if (align === "end") {
        crossPos = anchorEnd - panelSize;
      } else {
        crossPos = anchorStart + (anchorSize - panelSize) / 2;
      }

      if (side === "bottom") {
        c.top = anchorRect.bottom + off;
        c.left = crossPos;
      } else if (side === "top") {
        c.bottom = vh - anchorRect.top + off;
        c.left = crossPos;
      } else if (side === "right") {
        c.left = anchorRect.right + off;
        c.top = crossPos;
      } else {
        c.right = vw - anchorRect.left + off;
        c.top = crossPos;
      }

      coords.value = c;
    }

    function computePosition() {
      const anchor = props.anchorRef;
      const panel = panelRef.value;
      if (!anchor || !panel) return;

      const anchorRect = anchor.getBoundingClientRect();
      const panelRect = panel.getBoundingClientRect();
      if (panelRect.width === 0 && panelRect.height === 0) {
        schedulePosition();
        return;
      }
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // The popup viewport: the window minus the app-chrome band the host
      // configured (popupBounds) — full-window when none, in which case
      // every space check and clamp below is the raw-window math. vw/vh
      // stay for the CSS-coordinate writes (`bottom`/`right` are measured
      // from the VIEWPORT edges regardless of the band).
      // A caption-band attachment positions against the RAW window:
      // the band floor (popupBounds) exists to keep ordinary popups OFF
      // the caption row, but this surface hangs FROM that row — it may
      // hug/overlap it, and it paints above it in #hk-top-root.
      const frame = popupViewportRect(window, { rawWindow: aboveChrome.value });
      // The shared viewport gutter (--viewport-gutter: 8px mobile / 16px
      // desktop) — read per reposition so a viewport crossing the
      // breakpoint re-clamps with the right value on the next pass.
      const pad = viewportGutterPx();

      let { side } = parsePlacement(props.placement);
      const { align } = parsePlacement(props.placement);

      if (props.autoFlip) {
        if (side === "bottom") {
          const spaceBelow = frame.y + frame.height - anchorRect.bottom;
          const spaceAbove = anchorRect.top - frame.y;
          if (spaceBelow < panelRect.height + pad && spaceAbove > spaceBelow) {
            side = "top";
          }
        } else if (side === "top") {
          const spaceAbove = anchorRect.top - frame.y;
          const spaceBelow = frame.y + frame.height - anchorRect.bottom;
          if (spaceAbove < panelRect.height + pad && spaceBelow > spaceAbove) {
            side = "bottom";
          }
        } else if (side === "right") {
          const spaceRight = frame.x + frame.width - anchorRect.right;
          const spaceLeft = anchorRect.left - frame.x;
          if (spaceRight < panelRect.width + pad && spaceLeft > spaceRight) {
            side = "left";
          }
        } else if (side === "left") {
          const spaceLeft = anchorRect.left - frame.x;
          const spaceRight = frame.x + frame.width - anchorRect.right;
          if (spaceLeft < panelRect.width + pad && spaceRight > spaceLeft) {
            side = "right";
          }
        }
      }

      resolvedPlacement.value = `${side}${align !== "center" ? `-${align}` : ""}` as PopupPlacement;
      const off = props.offset;
      const c: typeof coords.value = {};

      const isVertical = side === "top" || side === "bottom";
      const panelSize = isVertical ? panelRect.width : panelRect.height;
      const anchorStart = isVertical ? anchorRect.left : anchorRect.top;
      const anchorEnd = isVertical ? anchorRect.right : anchorRect.bottom;
      const anchorSize = isVertical ? anchorRect.width : anchorRect.height;
      const frameSize = isVertical ? frame.width : frame.height;
      const frameOrigin = isVertical ? frame.x : frame.y;

      let crossPos: number;
      if (align === "start") {
        crossPos = anchorStart;
      } else if (align === "end") {
        crossPos = anchorEnd - panelSize;
      } else {
        crossPos = anchorStart + (anchorSize - panelSize) / 2;
      }
      // Clamps run against the popup viewport, frame-relative and re-based
      // onto the frame origin — with no band configured the origin is 0
      // and every clamp is the plain viewport-gutter clamp.
      crossPos = clampWithGutter(crossPos - frameOrigin, panelSize, frameSize, pad) + frameOrigin;

      if (side === "bottom") {
        c.top = anchorRect.bottom + off;
        c.left = crossPos;
      } else if (side === "top") {
        c.bottom = vh - anchorRect.top + off;
        c.left = crossPos;
      } else if (side === "right") {
        c.left = anchorRect.right + off;
        c.top = crossPos;
      } else {
        c.right = vw - anchorRect.left + off;
        c.top = crossPos;
      }

      if (side === "bottom") {
        c.top = clampWithGutter(c.top! - frame.y, panelRect.height, frame.height, pad) + frame.y;
      } else if (side === "top") {
        // `bottom` counts from the viewport's bottom edge — shift it into
        // frame-relative space (0 when no band is configured) and back.
        const fromFrameBottom = vh - (frame.y + frame.height);
        c.bottom =
          clampWithGutter((c.bottom ?? 0) - fromFrameBottom, panelRect.height, frame.height, pad) +
          fromFrameBottom;
      } else if (side === "right") {
        c.left = clampWithGutter(c.left! - frame.x, panelRect.width, frame.width, pad) + frame.x;
      } else {
        const fromFrameRight = vw - (frame.x + frame.width);
        c.right =
          clampWithGutter((c.right ?? 0) - fromFrameRight, panelRect.width, frame.width, pad) +
          fromFrameRight;
      }

      coords.value = c;
      // ── Synchronous host write (the open-settle direct write) ────────
      // The reactive patch that carries these coords lands in a LATER
      // flush. Between the mounting patch (which positions the host at
      // computeInitialCoords's provisional — for `align: end` that is
      // the ANCHOR'S EDGE, because the unmounted panel measures 0 wide)
      // and that patch, any HkListTransition inside the slot measures
      // its rows across the host's move: TransitionGroup's render
      // closure records the row at the provisional spot, the patch
      // lands the final spot, and the group's onUpdated reads the pair
      // as a FLIP move — the notification bell's rows flew in sideways
      // from the anchor's edge on every open (chest, 2026-12-06 user
      // video; dx = anchor.right − final.left, transform-only 0.3s —
      // exactly what the recording shows). Writing the same values into
      // the host NOW, synchronously in this same task (microtasks drain
      // before the browser paints or any later render can measure),
      // makes every later measurement and the confirming reactive patch
      // agree — the provisional position never survives past this
      // statement. Values must byte-match the reactive binding
      // (anchoredHostStyle) or the confirming patch would move the
      // panel again. Sheet panels ignore coords reactively; never write
      // over their flush-docked layout here.
      const host = panelHostRef.value;
      if (host && activeBranch.value === "anchored") {
        const style = anchoredHostStyle(ancestorZoom(host), c);
        for (const [key, value] of Object.entries(style)) {
          (host.style as unknown as Record<string, string>)[key] = String(value);
        }
      }
      observePanel();
    }

    function attachObservers() {
      if (resizeObserver) return;
      resizeObserver = new ResizeObserver(() => { schedulePosition(); });
      window.addEventListener("resize", schedulePosition);
      if (props.anchorRef) resizeObserver.observe(props.anchorRef);
    }

    function observePanel() {
      if (resizeObserver && panelRef.value) {
        resizeObserver.observe(panelRef.value);
      }
    }

    function detachObservers() {
      positionScheduled = false;
      if (resizeObserver) { resizeObserver.disconnect(); resizeObserver = null; }
      window.removeEventListener("resize", schedulePosition);
    }

    function cleanup() {
      detachObservers();
      if (handle.value) {
        manager.unregister(handle.value.id);
        handle.value = null;
      }
    }

    function fullCleanup() {
      cleanup();
      detachPanelScrollbar();
      coords.value = {};
    }

    function onPopupAfterLeave() {
      fullCleanup();
      // Emit AFTER the patch that removes the panel: the machine's
      // closed phase triggers the re-render, so emitting inline would
      // run hosts' handlers while the panel is still in the DOM (and
      // focus still sits inside it) — the literal meaning of "closed"
      // is only true once the vnode has been patched away.
      nextTick(() => {
        emit("closed");
      });
    }

    // Overlay scrollbar (shared chrome) — only the mobile sheet scrolls
    // its panel; the fixed positioning wrapper rendered around the panel
    // (panelHostRef) hosts the tracks, since the panel's own parent is
    // the teleported body.
    const panelHostRef = ref<HTMLElement>();
    let panelScrollbar: OverlayScrollbarHandle | null = null;

    function detachPanelScrollbar(): void {
      panelScrollbar?.detach();
      panelScrollbar = null;
    }

    watch(
      () => props.anchorRef,
      (anchor) => {
        if (anchor && props.modelValue) {
          if (resizeObserver) resizeObserver.observe(anchor);
          schedulePosition();
        }
      },
    );

    // The root a panel paints from is part of its positioning frame: an
    // above-titlebar surface is clamped against the RAW window — no
    // app-chrome band floor (runtime/popupBounds). A host that flips the
    // root while this panel is open (the modal-stack strip re-deciding its
    // root when its header turns into a caption band, HkModalBreadcrumb)
    // would otherwise keep coords computed from the OLD frame until the
    // next resize or anchor change; re-derive on the flip (verification
    // round 2, 2026-12-24).
    watch(aboveChrome, () => {
      if (machine.mounted.value) schedulePosition();
    });

    watch(
      () => props.modelValue,
      (open) => {
        // The machine owns every visual/registry consequence on its
        // phase edges; this watcher is purely the event feed.
        machine.send(open ? "OPEN" : "CLOSE");
      },
      { immediate: true },
    );

    // Viewport crossing the mobile breakpoint mid-open: the sheet↔anchor
    // morph must carry the breadcrumb level with it (blocking flips both
    // ways), and a retitled open sheet re-labels its layer.
    watch(sheetMode, (mode) => {
      if (handle.value) manager.setBlocking(handle.value.id, mode);
    });
    watch(
      () => props.title,
      (newTitle) => {
        if (handle.value && newTitle) {
          manager.setTitle(handle.value.id, newTitle);
        }
      },
    );

    /** Re-measure the anchor and the panel on the next animation frame.
     *  Hosts call this after a layout move their own observers cannot see —
     *  e.g. an ancestor transform change (a viewer zoom) that moves the
     *  anchor without resizing it, so the ResizeObserver stays silent. */
    expose({ reposition: schedulePosition });

    onUnmounted(() => {
      // Unmounting while open (e.g. parent v-if's the popover away) never
      // runs the close branch of the modelValue watch — restore here or
      // the anchor keeps its blanked title forever.
      restoreNativeTitles();
      detachOutsideClickShield();
      fullCleanup();
    });
    onDeactivated(() => {
      if (props.modelValue) {
        detachObservers();
        detachOutsideClickShield();
      }
    });
    onActivated(() => {
      if (props.modelValue) {
        attachObservers();
        attachOutsideClickShield();
        schedulePosition();
      }
    });

    function onDocumentClick(e: MouseEvent) {
      if (!props.closeOnBackdrop || !props.modelValue) return;
      const target = e.target as Node;
      // panelHostRef wraps the panel AND the overlay scrollbar tracks —
      // scrolling through the custom bar must not count as a backdrop click.
      if (panelHostRef.value?.contains(target)) return;
      if (panelRef.value?.contains(target)) return;
      if (props.anchorRef?.contains(target)) return;
      // A click inside another popout LAYER stacked ABOVE this one — a
      // popover opened from inside this surface (the filter panel's
      // popup selects, its add-condition field menu) teleports to
      // <body>, so DOM containment cannot see the nesting. Every host
      // marks its layer (data-hk-popout-layer) with its popup-manager
      // id; a HIGHER live layer governs its own clicks, never a
      // backdrop dismissal for THIS popover (2026-10-14: picking a
      // select option inside a filter panel used to slam the whole
      // panel shut and, in engines that detach mid-dispatch, swallow
      // the pick itself). Layers NOT above — the HOST panel a nested
      // surface rides in, or a sibling below — are "the page" for this
      // popover: clicks there dismiss it (R2 2026-10-14: matching any
      // layer left the chooser and a select popout open at once and
      // made an open chooser ignore every in-panel click).
      if (target instanceof Element) {
        const layerEl = target.closest("[data-hk-popout-layer]");
        if (layerEl) {
          // Root boundary: a surface in ANOTHER root (the above-titlebar
          // root vs the overlay root) never governs this one — its z
          // ordinal lives in a different stacking context and the
          // numeric compare below would read it as a sibling. Treat it
          // as the page and dismiss (the clicked layer keeps its own
          // dismissal logic).
          const myRoot = panelHostRef.value?.closest(
            `${OVERLAY_ROOT_SELECTOR}, ${TOP_ROOT_SELECTOR}`,
          );
          const itsRoot = layerEl.closest(`${OVERLAY_ROOT_SELECTOR}, ${TOP_ROOT_SELECTOR}`);
          if (myRoot !== itsRoot) {
            close();
            return;
          }
          const layerId = layerEl.getAttribute("data-hk-popout-id");
          const mine = handle.value;
          if (mine && layerId === mine.id) return;
          const above = mine && layerId ? manager.registry.value.get(layerId) : null;
          if (above && above.zIndex > mine!.zIndex) return;
        }
      }
      close();
    }

    function attachOutsideClickShield() {
      document.addEventListener("click", onDocumentClick, true);
    }

    function detachOutsideClickShield() {
      document.removeEventListener("click", onDocumentClick, true);
    }

    function onPanelKeydown(e: KeyboardEvent) {
      if (e.key === "Escape" && props.closeOnEscape) {
        // Precedence (the same class as HkModal 0.55.295 and the
        // HkDrawer / HkImageLightbox siblings): the panel hosts the
        // consumer's default slot, so a control inside it that already
        // consumed Escape (preventDefault) owns the key — the popover must
        // not close underneath it. The popover's own consumption is
        // unchanged: it still preventDefaults when it closes, and it has
        // never stopped propagation.
        if (e.defaultPrevented) return;
        e.preventDefault();
        close();
      }
    }

    const backdropZ = computed(() => (handle.value?.zIndex ?? 0));
    const panelZ = computed(() => (handle.value?.zIndex ?? 0) + 1);

    /** The anchored host style for one coords snapshot — the single
     *  formatting that BOTH the reactive style binding and the
     *  synchronous direct write in computePosition speak. They must
     *  produce IDENTICAL values: the direct write exists so the panel
     *  never sits at the provisional coords any longer than one task
     *  (see computePosition), and if the confirming reactive patch
     *  disagreed by a byte it would MOVE the panel again — measurable
     *  by any HkListTransition inside the slot and painted as a jump. */
    function anchoredHostStyle(z: number, c: typeof coords.value) {
      const localPx = (v: number) => `${v / z}px`;
      return {
        ...(c.top != null ? { top: localPx(c.top) } : {}),
        ...(c.left != null ? { left: localPx(c.left) } : {}),
        ...(c.bottom != null ? { bottom: localPx(c.bottom) } : {}),
        ...(c.right != null ? { right: localPx(c.right) } : {}),
        position: "fixed" as const,
        pointerEvents: "auto" as const,
        zIndex: panelZ.value,
      };
    }

    const panelStyle = computed(() => {
      if (activeBranch.value === "sheet") {
        // Bottom sheet: sits flush on the viewport bottom edge (the
        // host-tunable --hk-sheet-bottom-gap lift is still honored so the
        // sheet belongs to the HkModal/HkSelect sheet family — the family
        // default is 0 since the 2026-09-04 report: even a 0.375rem lift
        // read as a visible seam under the docked sheet); full width,
        // inside the top inset reserved for the secondary-window
        // breadcrumb strip.
        return {
          left: "0",
          right: "0",
          bottom: "var(--hk-sheet-bottom-gap, 0px)",
          top: "auto" as const,
          position: "fixed" as const,
          pointerEvents: "auto" as const,
          zIndex: panelZ.value,
        };
      }
      // Anchored coords are measured in the ROOT VISUAL space (gBCR under
      // standardized CSS zoom reports ancestor zoom already applied), but
      // this fixed host lives inside the zoomed subtree, so the browser
      // scales its px back up at paint. Writing visual px verbatim landed
      // every popup zoom× away from its anchor (chest's root-level DPI
      // scale: a 300% menu opened three viewport-widths off screen; a
      // top-anchored popover floated a zoom× gap above its footer bar).
      // Divide once at the write layer — the measurement, flip and clamp
      // math above stays in the visual space it was computed in. The
      // anchored branch is edge-anchored (0 / custom property) and needs
      // none. Known limit: nothing observes a root-zoom change while the
      // popover is open (resize/RO/reopen all recompute) — transient
      // surfaces reopen correct, so no zoom watcher is wired.
      return anchoredHostStyle(
        ancestorZoom(panelHostRef.value ?? document.body),
        coords.value,
      );
    });

    return () => {
      if (!machine.mounted.value) return null;
      const sheetBranch = activeBranch.value === "sheet";
      const panelPrefix = sheetBranch ? "hk-popover-sheet" : "hk-popover";
      return (
      <Teleport to={aboveChrome.value ? ensureTopRoot() : ensureOverlayRoot()}>
        {/* Window-layer contract (./_scrim-fade.scss): the sheet scrim
            fades in place under its own transition name (machine output)
            — it never mounts bare, so the dim curtain never snaps on or
            off around the sliding panel. z rides the live registration,
            which outlives the close until the leave fade finishes. */}
        {sheetBranch && props.closeOnBackdrop ? (
          <div
            ref={scrimRef}
            class={["hk-popover-scrim", ...machine.classesFor("hk-popover-scrim")]}
            style={{ zIndex: backdropZ.value }}
            onClick={() => close()}
          />
        ) : null}
        {props.backdrop && !sheetBranch && props.modelValue && (
          <div
            class="hk-popover-backdrop"
            style={{ zIndex: backdropZ.value }}
          />
        )}
        {/* data-hk-popout-layer marks this host as a live popup layer so
            ANCESTOR popovers' outside-click shields can tell a click
            inside a nested layer (never a backdrop dismissal — see
            onDocumentClick) from a true outside click. The -id pairing
            with the popup-manager registration lets those shields tell
            ABOVE layers (ignore) from the host/siblings (dismiss). */}
        <div
          ref={panelHostRef}
          data-hk-popout-layer=""
          data-hk-popout-id={handle.value?.id}
          data-hk-top-layer={aboveChrome.value ? "" : undefined}
          style={panelStyle.value}
        >
              <div
                ref={panelRef}
                style={hkPadStyle(props.padding)}
                class={[
                  "hk-popover-panel",
                  ...(sheetBranch ? ["hk-is-sheet"] : [`hk-popover-${resolvedPlacement.value}`]),
                  props.glass ? "hii-dropdown-content" : "",
                  ...machine.classesFor(panelPrefix),
                  ...(typeof attrs.class === "string" ? [attrs.class]
                    : Array.isArray(attrs.class) ? attrs.class as string[]
                    : attrs.class && typeof attrs.class === "object"
                      ? Object.entries(attrs.class as Record<string, unknown>)
                          .filter(([, v]) => v).map(([k]) => k)
                      : []),
                ]}
                role="dialog"
                aria-modal={sheetBranch ? "true" : undefined}
                aria-label={props.title || undefined}
                tabindex={sheetBranch ? "-1" : undefined}
                onKeydown={onPanelKeydown}
                onMouseenter={(event: MouseEvent) => emit("mouseenter", event)}
                onMouseleave={(event: MouseEvent) => emit("mouseleave", event)}
              >
                {sheetBranch && (
                  <div class="hk-popover-sheet-grabber" aria-hidden="true" onClick={() => close()} />
                )}
                {sheetBranch && (
                  // Sheet heading row — the title and the close button on
                  // one vertically-centered line (2026-09-04 user report:
                  // the bare title band read too small and hung right of
                  // the content it named, and every other window in the
                  // app carries an explicit ✕). Same header grammar as the
                  // HkModal header: title left, close on the right edge.
                  <div class="hk-popover-sheet-header">
                    {props.title && (
                      <div class="hk-popover-sheet-title">{props.title}</div>
                    )}
                    <HIconButton
                      class="hk-window-close hk-popover-sheet-close"
                      size={32}
                      variant="ghost"
                      aria-label={t("hikari::modal.close", "Close")}
                      onClick={close}
                    >
                      <HIcon name="close" size={16} />
                    </HIconButton>
                  </div>
                )}
                {slots.default?.()}
              </div>
        </div>
      </Teleport>
      );
    };
  },
});
