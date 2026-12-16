import {
  computed,
  defineComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  Teleport,
  watch,
  type PropType,
} from "vue";

import { usePopupManager, type PopupHandle } from "../runtime/usePopupManager";
import { useOverlay } from "../runtime/useOverlay";
import { useBreakpoint } from "../runtime/useBreakpoint";
import { createBackGuard } from "../runtime/backStack";
import { ancestorZoom } from "../runtime/cssZoom";
import { popupViewportRect } from "../runtime/popupBounds";
import { clampWithGutter, viewportGutterPx } from "../runtime/viewportGutter";
import { attachOverlayScrollbars, type OverlayScrollbarHandle } from "../composables/useOverlayScrollbar";
import { useScrollScope } from "../composables/useScrollScope";
import { useSurfaceTransition } from "../composables/useSurfaceTransition";
import { useSurfaceMachine } from "../composables/useSurfaceMachine";
import { useSizeMorph } from "../composables/useSizeMorph";
import { useI18n } from "../i18n/context";
import HIconButton from "./HkIconButton";
import HIcon from "./HkIcon";
import "./window-close.scss";
import "./HkSelect.scss";
import { ensureOverlayRoot } from "../overlay/overlayRoot";
import { TOP_ROOT_SELECTOR, ensureTopRoot } from "../overlay/topRoot";

/**
 * The dropdown panel of HkSelect, detached from the select's trigger so it
 * can be invoked in custom form.
 *
 * A dropdown's opened surface — the desktop popout geometry, the mobile
 * bottom sheet (scrim + grabber + title), popup-manager z-stacking, the
 * overlay registry entry, outside-click and Escape closing — is useful far
 * beyond `<HkSelect>`: filter popovers anchored to icon buttons, checkbox
 * list popovers, anything that should LOOK like a dropdown panel without
 * BEING a dropdown. This component is that surface: give it an anchor
 * element and arbitrary row content, and it behaves exactly like the panel
 * a select would open.
 *
 * The panel is one WINDOW layer for the back gesture (the shared
 * window-first back priority — HkModal/HkMenu convention): opening pushes
 * one marked history entry, so the first browser/system back closes the
 * panel instead of navigating the page; any ordinary close (row click,
 * Escape, outside click, scrim) rewinds the entry so no dead back remains.
 *
 * HkSelect itself delegates here (bottom-start + matched trigger width), so
 * the two can never drift apart. Content is a plain default slot; keyboard
 * events on the panel surface are forwarded (`keydown`) so owners that own
 * an option model (like HkSelect) can run their own arrow/enter navigation.
 *
 * Geometry is the surface's to decide: `matchAnchorWidth` (default true,
 * select parity) ties the popout's minimum width to the trigger, and the
 * optional `maxHeight` caps the DESKTOP POPOUT (its body when a pinned
 * header sits above it; the mobile sheet never reads it — see that prop's
 * own doc). Both are opt-outs — a consumer that passes neither gets the
 * historic panel, which is what every existing caller does; a consumer
 * whose content should scroll inside a hugged surface (a tag catalog, a
 * long filter list) sets them and relies on the panel's ONE scrollbar.
 *
 * Mobile sheets also run a duplicate-title filter: content that opens with
 * a non-interactive heading exactly repeating the panel `title` is hidden
 * (`.hk-sheet-dup-title`) — the sheet header already names the sheet, and
 * composition-slot consumers (HkMenu pickers) often carry a section label
 * with the same word. Desktop popouts draw no header and keep the heading.
 *
 * TWO content bands: `default` SCROLLS, `pinnedHeader` does not. The
 * default slot is the surface's one scroll region (the desktop popout's
 * body / the mobile sheet's list). The `pinnedHeader` slot is chrome that
 * must stay reachable while that region scrolls — a live-filter search
 * field above a long catalog, first of all — and renders OUTSIDE the scroll
 * region on both form factors: a band under the sheet's title row, and a
 * non-shrinking head of the popout column whose body hosts the scrollbar.
 * It used to be that every picker (HkAffixPicker, HkTagInput, HkUserPicker,
 * HkCurrencySelect) painted its search field INSIDE the scrolling content,
 * so the first swipe down scrolled the filter off the sheet (2026-11-27
 * user report, phone). A consumer that passes no `pinnedHeader` renders
 * exactly the pre-slot DOM: the popout scrolls as one box, as it always
 * did.
 */

/**
 * The anchor contract this panel actually relies on: a viewport rect (for
 * placement and width parity) and hit containment (for the outside-click
 * close). A real `HTMLElement` satisfies it structurally, but so does a
 * synthetic anchor derived from a parent row's live rect — that is how
 * `HkMenu` cascades and `HkContextMenuProvider` open a menu at a pointer
 * without mounting a placeholder element. Declaring the panel's own
 * minimum keeps both call shapes honest instead of forcing callers to
 * assert a ~320-member DOM interface onto a two-member object.
 */
export interface PanelAnchor {
  getBoundingClientRect(): DOMRect;
  contains(node: Node): boolean;
}

export type SelectPanelPlacement =
  | "bottom-start"
  | "bottom-center"
  | "bottom-end"
  | "top-start"
  | "top-center"
  | "top-end";

export default defineComponent({
  name: "HkSelectPanel",
  props: {
    /** Panel visibility — v-model:open. */
    open: { type: Boolean, required: true },
    /** Anchor for the desktop popout: the custom trigger element, or a
     *  synthetic {@link PanelAnchor} supplied by cascade / context-menu
     *  hosts. Only `getBoundingClientRect()` and `contains()` are consumed. */
    anchorRef: { type: Object as PropType<PanelAnchor | null>, default: null },
    /** Sheet header on mobile / a11y name for the panel. */
    title: { type: String, default: "" },
    /** Base placement of the popout relative to the anchor (auto-flips).
     *  The `-center` variants center the popout on the anchor's horizontal
     *  midpoint (footer-center triggers whose menus would otherwise read
     *  as lopsided off a narrow pill). */
    placement: {
      type: String as PropType<SelectPanelPlacement>,
      default: "bottom-start",
    },
    /**
     * Auto-flip to the opposite vertical side when the placed side cannot
     * host the panel. Default true — plain dropdowns read better flipped
     * than clamped over their trigger. Surfaces whose popup must stay
     * anchored BELOW their field regardless of how the viewport happens
     * to be filled (the fill-template field's vocabulary panel: user
     * direction 2026-10-10 — it opens in the flow under the input, never
     * migrating above it) pass `false`: the panel keeps the placed side
     * and the viewport clamp absorbs the overflow instead (an oversized
     * panel slides up over the anchor only as far as full visibility
     * requires).
     */
    autoFlip: { type: Boolean, default: true },
    /** Gap between anchor and popout, in px. */
    offset: { type: Number, default: 4 },
    /** Popout min-width follows the anchor width (select parity). */
    matchAnchorWidth: { type: Boolean, default: true },
    /** Cap for the DESKTOP POPOUT — as ANY CSS length (`min(18rem, 45dvh)`,
     *  `24rem`, `calc(50vh - 3rem)`).
     *
     *  Undefined (the default) keeps the stylesheet's own ceiling, so
     *  every existing consumer is untouched; a consumer whose content
     *  should scroll instead of stretching the popout to the viewport sets
     *  it, and the panel's ONE scrollbar (never a second region) does the
     *  rest. Applied through the `--hk-select-panel-max-height` hook
     *  HkSelect.scss reads, inside its `@supports (height: 1dvh)` branch —
     *  a value an engine cannot use is therefore IGNORED rather than
     *  clamped: the popout keeps the plain-vh ceiling it has today.
     *  A MALFORMED value (a typo, a bare number) is likewise not sanitized:
     *  the substituted declaration becomes invalid at computed-value time
     *  and resolves to `max-height: none`, i.e. the surface is UNCAPPED —
     *  the type gate is a CSS length, the value gate is the consumer's.
     *
     *  The MOBILE SHEET ignores it (2026-11-27 user direction): a sheet
     *  hugs its content up to the family ceiling of 80% of the viewport,
     *  whatever a consumer tuned for the anchored popout. The same
     *  `min(18rem, 45dvh)` that keeps a desktop catalog compact used to
     *  land on the sheet's list band too and squashed every picker sheet
     *  to under half the phone screen — the cap is a popout measure, and
     *  on the phone the content decides. */
    maxHeight: { type: String, default: undefined },
    /** Dock as a bottom sheet on phone-width viewports. */
    sheetOnMobile: { type: Boolean, default: true },
    /**
     * The caption-band attachment opt-in (2026-11-17 user direction):
     * this panel's TRIGGER lives on the host's window caption band (the
     * chrome-band row — chest's workspace picker / account menu and the
     * console face's avatar), so the popout must paint ABOVE that band
     * instead of being buried under the row it hangs from. Teleports to
     * #hk-top-root (the band above the titlebar, overlay/topRoot.ts) and
     * positions against the RAW window, so it may hug/overlap the band.
     * Hosts pass `isNative()` — a browser face keeps the overlay root.
     */
    aboveChrome: { type: Boolean, default: false },
  },
  emits: {
    "update:open": (_v: boolean) => true,
    /** Raw keydown from the panel surface (arrows/enter for option owners). */
    keydown: (_e: KeyboardEvent) => true,
  },
  setup(props, { emit, slots, expose }) {
    // The scroll scope captured ONCE at setup (null without a scope):
    // attaches re-fire from watcher callbacks, where inject has no
    // component instance to read — the captured value carries the scope
    // membership across every re-attach (useScrollScope 2026-12 slice).
    const scrollScope = useScrollScope();

    const manager = usePopupManager();
    /** Nested caption attachment (round-1 verification finding,
     *  2026-11-17): a panel whose ANCHOR lives inside an above-titlebar
     *  layer joins that root, so a select/menu opened from a caption
     *  menu or panel row is never painted under its own parent. The
     *  anchor contract also accepts a synthetic rect (cascade/context
     *  menu) — those carry no DOM node and inherit nothing. */
    const nestedInTopRoot = computed(() => {
      const anchor = props.anchorRef as unknown as Element | null;
      return typeof anchor?.closest === "function"
        ? anchor.closest(TOP_ROOT_SELECTOR) != null
        : false;
    });
    const aboveChrome = computed(() => props.aboveChrome || nestedInTopRoot.value);
    const { t } = useI18n();
    const handle = ref<PopupHandle | null>(null);
    /** z of the last live registration — the leave transition keeps
     *  painting at this z after the registry entry is dropped, so a
     *  closing popout never sinks under the page it covered. A popup
     *  opened DURING the leave window (≤150ms popout, ≤250ms sheet) can
     *  reclaim the freed band slot and tie on the exact paint z; the tie
     *  resolves by teleport DOM order, where the newcomer (mounted
     *  later) paints above the dying panel — accepted, matching how
     *  equal-z stacking already behaves. */
    const lastZ = ref(0);
    const popoutZ = computed(() => ((handle.value?.zIndex ?? lastZ.value) || 0) + 1);

    // Overlay registry entry so closeAll()/isOverlayOpen() see the open
    // panel; the onCloseRequested hook makes a global close flip the open
    // prop, which is what actually tears the panel down.
    const overlay = useOverlay({
      name: "hk-select-panel",
      onCloseRequested: () => { emit("update:open", false); },
    });

    const { isMobile } = useBreakpoint();
    const sheetMode = computed(() => props.sheetOnMobile && isMobile.value);
    /** The form factor this surface OPENED in. The render branches on
     *  it (not the live sheetMode) so a viewport crossing the mobile
     *  breakpoint mid-flight closes in the shape the surface was born
     *  in — the popout branch must not flash in for the closing window
     *  of a dying sheet (or vice versa). Set on the machine's opening
     *  edge; the next open adopts whatever the viewport calls for. */
    const activeBranch = ref<"sheet" | "popout">("sheet");

    const panelRef = ref<HTMLElement>();
    const sheetScrimRef = ref<HTMLElement>();
    const sheetListRef = ref<HTMLElement>();
    /** Natural-height probe inside the sheet list: the content wrapper
     *  (slot children), whose height is the content's intrinsic height
     *  regardless of scroll — the sheet size morph measures this (see
     *  useSizeMorph). */
    const sheetContentRef = ref<HTMLElement>();
    /** Desktop popout with a `pinnedHeader`: the BODY is the scroll
     *  viewport (the panel itself no longer scrolls) and its dedicated
     *  wrapper is the overlay rail's host — the track contract requires a
     *  box wrapping exactly the viewport (see OverlayScrollbarOptions.host),
     *  and the panel now also holds the pinned band above the body. Both
     *  probes read null on every other shape (no pinned header / sheet). */
    const popoutBodyRef = ref<HTMLElement>();
    const popoutBodyHostRef = ref<HTMLElement>();
    // Content-driven size morphing on the mobile sheet: the panel follows
    // content growth (a language list gaining rows, filtered options)
    // with the height transition instead of snapping.
    const morph = useSizeMorph(panelRef, sheetContentRef);

    // Open/close motion reported into the unified animation context
    // (animationBus) — one track for the whole surface, armed on the
    // machine's animation-phase edges.
    const surfTrack = useSurfaceTransition(320).track("surface");

    /** Open-request bookkeeping (was the props.open watcher's open
     *  arm): popup registration (blocking follows the sheet decision),
     *  overlay registry, release-then-push back guard, and the
     *  next-tick mounts (scrollbar, duplicate-title filter). */
    function handleOpenRequest(): void {
      // Register with the panel title so the modal breadcrumb labels
      // this layer by its i18n name. Blocking follows the sheet
      // decision: the desktop popout is a hidden level, the mobile
      // bottom sheet is a window layer that must be listed.
      // Close channel for the modal-stack breadcrumb: the sheet form of
      // this panel is a window layer while it blocks.
      handle.value = manager.register(
        "dropdown",
        false,
        props.title || undefined,
        sheetMode.value,
        close,
      );
      overlay.open();
      // Release-then-push (the HkMenu normalizer form): a same-tick
      // close→reopen must not leave the reopened panel unguarded —
      // release() keeps its rewind claim (desired snaps to 0) and the
      // following push() re-advances desired by one, so the pending
      // flush rewinds exactly to the fresh entry instead of past it.
      if (backGuard.entries > 0) backGuard.release();
      backGuard.push();
      // The scrolling surface mounts on this very render (popout
      // subtree or sheet body) — attach the overlay scrollbar once
      // the DOM has landed. A same-tick open→close must not arm it
      // on the leaving panel.
      void nextTick(() => {
        if (!props.open) return;
        attachPanelScrollbar();
      });
      if (!sheetMode.value) {
        document.addEventListener("click", onDocumentClick, true);
      } else {
        // The sheet body mounts on this very render — run the
        // duplicate-title filter once it has landed, then keep
        // re-syncing while open (async slot content swaps).
        void nextTick(() => {
          // A same-tick open→close must not arm the observer on the
          // leaving panel (the close edge already ran).
          if (!props.open || !sheetMode.value) return;
          syncDupTitle();
          if (sheetListRef.value && !dupTitleObserver) {
            dupTitleObserver = new MutationObserver(syncDupTitle);
            dupTitleObserver.observe(sheetListRef.value, {
              childList: true,
              characterData: true,
              subtree: true,
              // A consumer re-render patching className can wipe
              // hk-sheet-dup-title mid-open — class mutations re-sync
              // it (adding an existing class mutates nothing, so the
              // loop converges).
              attributes: true,
              attributeFilter: ["class"],
            });
          }
        });
      }
      window.addEventListener("resize", onResize);
      if (!sheetMode.value) {
        // The popout mounts on this very render (the open edge precedes
        // it by one tick); arm live re-placement once the box exists.
        void nextTick(() => {
          if (!props.open || sheetMode.value) return;
          startPanelObserver();
        });
      }
    }

    /** Close-request bookkeeping (was the watcher's close arm): the
     *  registries forget the surface at request time; the machine keeps
     *  the DOM mounted through its closing window (leave transition),
     *  painting at the remembered z band. */
    function handleCloseRequest(): void {
      document.removeEventListener("click", onDocumentClick, true);
      window.removeEventListener("resize", onResize);
      stopPanelObserver();
      detachPanelScrollbar();
      stopDupTitleSync();
      // Release the pinned height so the leave owns the frame.
      morph.stop();
      backGuard.release();
      if (handle.value) {
        // Unregister immediately (stacking/breadcrumb must forget the
        // dying panel at once) but remember its z — the closing window
        // below keeps rendering at that band for its short lifetime
        // instead of sinking under the page.
        lastZ.value = handle.value.zIndex;
        manager.unregister(handle.value.id);
        handle.value = null;
      }
      overlay.close();
    }

    // ── Surface lifecycle machine ─────────────────────────────────────
    // One machine drives every layer of BOTH form factors — the mobile
    // sheet (scrim + panel) and the desktop popout. The branches render
    // disjoint elements, so the inactive layers' probes read null and
    // only the live branch's CSS timing tightens the deadlines. The
    // two-<Transition> era could freeze one layer's enter pair while the
    // other stayed visible (2026-09 mobile report); with one phase the
    // divergent states are unrepresentable. See runtime/surfaceMachine.ts
    // for the axioms, the total table, and the invariants.
    const machine = useSurfaceMachine({
      layers: [
        // Budgets are the starvation-era bounds (flip 120 + slowest
        // layer + slack); the driver probes the live CSS durations and
        // tightens them. SCSS truths: scrim 0.25s/0.2s, sheet panel
        // 0.3s/0.25s, popout 0.2s/0.15s.
        { prefix: "hk-select-sheet-scrim", el: () => sheetScrimRef.value, enterMs: () => 270, leaveMs: () => 240 },
        { prefix: "hk-select-sheet", el: () => panelRef.value, enterMs: () => 320, leaveMs: () => 280 },
        { prefix: "hk-select-popout", el: () => popoutHostRef.value, enterMs: () => 240, leaveMs: () => 190 },
      ],
      onPhase: (from, to) => {
        if (to === "openingFrom") {
          surfTrack.run();
          activeBranch.value = sheetMode.value ? "sheet" : "popout";
          handleOpenRequest();
        } else if (to === "open") {
          surfTrack.cancel();
          // Size morphs arm once the open choreography finished —
          // pinning during the slide-up would fight it. Harmless on the
          // desktop popout (the sheet content probe is absent).
          morph.start();
        } else if (to === "closingFrom") {
          surfTrack.run();
          handleCloseRequest();
        } else if (to === "closed" && (from === "closingFrom" || from === "closingTo")) {
          surfTrack.cancel();
        }
      },
    });

    // Window-first back priority (HkModal convention): while this panel is
    // the topmost window, the back gesture closes it instead of navigating
    // the page. The service owns all history bookkeeping — push on open,
    // rewind on close — so the panel is exactly one back layer wherever it
    // is opened (real dropdown or custom invocation, popout or sheet).
    const backGuard = createBackGuard({
      onBack: () => { close(); },
    });

    // Crossing the mobile/desktop breakpoint mid-flight would leave a sheet
    // hung between two form factors — close and let the user reopen in the
    // shape the viewport now calls for (HkSelect's historic behavior).
    watch(isMobile, () => {
      if (props.open) emit("update:open", false);
    });

    // A retitled open sheet must re-judge its duplicate heading — the
    // exact-text match lives against the CURRENT title, so the filter
    // restores a heading that stopped matching (and re-hides one that
    // started, via the observer's characterData window below).
    watch(
      () => props.title,
      (newTitle) => {
        // A retitled open panel re-labels its breadcrumb layer.
        if (handle.value && newTitle) {
          manager.setTitle(handle.value.id, newTitle);
        }
        if (props.open && sheetMode.value) syncDupTitle();
      },
    );
    // A consumer-prop flip out of sheet mode while open (the breakpoint
    // flip closes the panel instead) keeps rendering the BORN branch —
    // only the registry tracks the new form. The dup-title observer
    // drops promptly so it stops guarding a soon-irrelevant subtree
    // (the sheet list stays mounted through the rest of that open
    // cycle, but re-syncing its duplicate headings no longer matters
    // once the form is no longer the sheet). Blocking follows so the
    // breadcrumb level tracks the surface's declared form.
    watch(sheetMode, (mode) => {
      if (!mode) stopDupTitleSync();
      if (handle.value) manager.setBlocking(handle.value.id, mode);
    });

    // Fixed positioning wrapper around the desktop popout — the overlay
    // scrollbar's track host (the popout itself teleports to body, whose
    // box is no positioning context for the tracks).
    const popoutHostRef = ref<HTMLElement>();
    // Mobile sheet: positioned wrapper around ONLY the scrolling list —
    // the sheet panel also carries the grabber + title bands.
    const sheetBodyRef = ref<HTMLElement>();
    const coords = ref<{ top?: string; left?: string; minWidth?: string }>({});

    /** Host-tunable popout cap (the `maxHeight` prop): published as the
     *  custom property HkSelect.scss reads on the DESKTOP POPOUT only, so
     *  the stylesheet keeps today's ceiling as its fallback and a consumer
     *  that passes nothing renders exactly as before. The mobile sheet
     *  never reads it (see the prop doc): its list band is bounded by the
     *  panel's family ceiling alone. */
    const surfaceCap = computed<Record<string, string> | undefined>(() =>
      props.maxHeight ? { "--hk-select-panel-max-height": props.maxHeight } : undefined,
    );
    /** Whether this render carries a pinned band — the slot's presence,
     *  read fresh every time: a parent may forward the slot conditionally
     *  (HkCurrencySelect pins a search only while `searchable`), and a
     *  dynamic-slots parent re-renders this panel when that flips. */
    const hasPinnedHeader = () => typeof slots.pinnedHeader === "function";

    // ── overlay scrollbar (shared chrome) ─────────────────────────
    // Attached per open on whichever surface scrolls — the desktop
    // popout (the panel itself, or its BODY when a pinned header sits
    // above it), or the mobile sheet list — and detached on close/unmount
    // so nothing leaks across the panel's lifetime (the sheet Teleport
    // stays mounted through its leave transition).
    let panelScrollbar: OverlayScrollbarHandle | null = null;
    /** Which viewport shape the rail is currently attached to ("sheet-list"
     *  / "popout-body" / "panel"), or null when detached. */
    let attachedShape: string | null = null;

    function detachPanelScrollbar(): void {
      panelScrollbar?.detach();
      panelScrollbar = null;
      attachedShape = null;
    }

    function attachPanelScrollbar(): void {
      detachPanelScrollbar();
      // Pinned-header popout: the body scrolls and its dedicated wrapper
      // hosts the rail (a host must wrap exactly its viewport — the
      // panel no longer does, the pinned band lives in it too). Every
      // other popout scrolls as one box inside the fixed host, exactly as
      // before the slot existed.
      const pinnedPopout = !sheetMode.value && hasPinnedHeader();
      const viewport = sheetMode.value
        ? sheetListRef.value
        : pinnedPopout
          ? popoutBodyRef.value
          : panelRef.value;
      if (!viewport) return;
      // Remember WHICH shape the rail was attached to: the slot can flip
      // on a live panel and `slots` are not reactive, so the re-attach is
      // driven by onUpdated comparing against this (2026-11-27 R19).
      attachedShape = sheetMode.value ? "sheet-list" : hasPinnedHeader() ? "popout-body" : "panel";
      panelScrollbar = attachOverlayScrollbars(viewport, {
        axis: "vertical",
        scope: scrollScope,
        // Both surfaces get an exact host: the popout host (panel + tracks)
        // and the sheet body wrapper (list only — the sheet panel also
        // carries the grabber/title bands, which rails must not span).
        host: sheetMode.value
          ? sheetBodyRef.value
          : pinnedPopout
            ? popoutBodyHostRef.value
            : popoutHostRef.value,
      });
    }

    // ── sheet duplicate-title filter ───────────────────────────────
    // Composition-slot consumers often open a sheet whose content
    // starts with a heading repeating the panel title (a workspace
    // picker renders its own "Workspaces" section label under a sheet
    // header that already says "Workspaces"). The desktop popout draws
    // no header, so that in-content heading is the only one there; on
    // the mobile sheet it doubles the header and reads as a rendering
    // bug. While a sheet is open, hide the first non-interactive text
    // element whose EXACT text equals the title — never interactive
    // rows (buttons, select options, menu items), which legitimately
    // may say the same word. A MutationObserver re-syncs while open so
    // async-loaded content can neither miss a late duplicate nor keep
    // hiding a node that stopped matching.
    let hiddenDupTitle: HTMLElement | null = null;
    let dupTitleObserver: MutationObserver | null = null;

    /** Elements that make a candidate "real content": the candidate
     *  itself matching one of these, OR containing one in its subtree,
     *  disqualifies it — otherwise a wrapper div around a single row
     *  labeled like the title would hide the whole sheet body. */
    const DUP_TITLE_CONTENT =
      'button,a,input,select,textarea,[role="option"],[role="menuitem"],.hk-select-option,.hk-menu-row';

    function findDupTitle(): HTMLElement | null {
      const title = props.title.trim();
      const list = sheetListRef.value;
      if (!title || !list) return null;
      for (const el of list.querySelectorAll<HTMLElement>(
        "h1,h2,h3,h4,h5,h6,p,div,span,strong",
      )) {
        // The sheet's own content wrapper (a plain div whose textContent
        // picks up the heading's text) is never the candidate — the scan
        // must descend to the actual heading it wraps.
        if (el.classList.contains("hk-select-sheet-content")) continue;
        if ((el.textContent ?? "").trim() !== title) continue;
        if (el.matches(DUP_TITLE_CONTENT)) continue;
        if (el.closest(DUP_TITLE_CONTENT)) continue;
        if (el.querySelector(DUP_TITLE_CONTENT)) continue;
        return el;
      }
      return null;
    }

    function syncDupTitle(): void {
      const dup = findDupTitle();
      if (hiddenDupTitle && hiddenDupTitle !== dup) {
        hiddenDupTitle.classList.remove("hk-sheet-dup-title");
        hiddenDupTitle = null;
      }
      if (dup && dup !== hiddenDupTitle) {
        dup.classList.add("hk-sheet-dup-title");
        hiddenDupTitle = dup;
      }
    }

    function stopDupTitleSync(): void {
      dupTitleObserver?.disconnect();
      dupTitleObserver = null;
      // Deliberately NOT restoring the class here: close keeps the panel
      // mounted through its slide-down leave, and un-hiding mid-leave
      // would flash the duplicate heading back in. The element dies with
      // the panel right after the transition; live restores happen via
      // the title watcher while the sheet is open.
      hiddenDupTitle = null;
    }

    function close(): void {
      emit("update:open", false);
    }

    function onDocumentClick(e: MouseEvent): void {
      if (!props.open || sheetMode.value) return;
      const target = e.target as Node;
      if (props.anchorRef?.contains(target)) return;
      // The host wraps BOTH the panel and the overlay scrollbar tracks —
      // scrolling a long menu through its custom bar must not dismiss it.
      if (popoutHostRef.value?.contains(target)) return;
      if (panelRef.value?.contains(target)) return;
      close();
    }

    // Escape is handled surface-attached (the panel's own onKeydown and,
    // via forwarding, the owner) — NOT via a document-capture listener,
    // which would close the panel on Escape pressed in unrelated inputs
    // and run ahead of every other Escape handler on the page. This
    // matches the library convention (HkPopover / HkModal surfaces).
    function onSurfaceEscape(e: KeyboardEvent): void {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    }

    function forwardKeydown(e: KeyboardEvent): void {
      if (e.key === "Escape") {
        onSurfaceEscape(e);
        return;
      }
      emit("keydown", e);
    }

    watch(
      () => props.open,
      (open) => {
        // The machine owns every visual/registry consequence on its
        // phase edges; this watcher is purely the event feed.
        machine.send(open ? "OPEN" : "CLOSE");
      },
      // immediate: mounting with open=true must walk the machine into
      // its opening edge right away — the HkPopover / HkModal
      // convention.
      { immediate: true },
    );

    // The `pinnedHeader` slot can flip on an ALREADY OPEN panel (a parent
    // like HkCurrencySelect pins its search only while `searchable`), and
    // the flip swaps the scroll viewport's identity (body ⇄ bare panel).
    // `slots` are NOT reactive, so a watcher on slot presence never fires;
    // the component's own update is the reliable signal. Without this, the
    // flip left the surface scrolling with no overlay scrollbar at all
    // (2026-11-27 R19, live-probed).
    onUpdated(() => {
      if (!props.open) return;
      const shape = sheetMode.value
        ? "sheet-list"
        : hasPinnedHeader()
          ? "popout-body"
          : "panel";
      if (shape !== attachedShape) {
        detachPanelScrollbar();
        attachPanelScrollbar();
      }
    });

    onBeforeUnmount(() => {
      document.removeEventListener("click", onDocumentClick, true);
      window.removeEventListener("resize", onResize);
      stopPanelObserver();
      detachPanelScrollbar();
      stopDupTitleSync();
      overlay.close();
      backGuard.destroy();
      if (handle.value) {
        manager.unregister(handle.value.id);
        handle.value = null;
      }
    });

    // ── desktop popout geometry ────────────────────────────────────
    // Computed twice per opening: immediately from the anchor rect (with a
    // height fallback so top placements land sensibly before measure) and
    // again after the DOM settles, when the panel's real box is known and
    // flip/clamp decisions can use actual numbers.
    /** Resolved popout orientation — drives the pop transition's
     *  transform-origin (grow from the anchor edge or midpoint,
     *  data-side/align on the host). Updated by positionPanel on every
     *  reposition. */
    const resolved = ref<{ side: "top" | "bottom"; align: "start" | "center" | "end" }>({
      side: "bottom",
      align: "start",
    });

    function positionPanel(): void {
      const anchor = props.anchorRef;
      if (!anchor) return;
      const r = anchor.getBoundingClientRect();
      // The popout host is teleported INSIDE the root zoom subtree: its
      // inline fixed px are interpreted locally and scaled by the
      // cumulative CSS zoom at paint, while gBCR rects (anchor r, and the
      // clamp viewport below) report the ROOT VISUAL space where that
      // zoom is already applied. Convert both ways at the boundaries —
      // offsetWidth stays local (and transform-agnostic, unlike gBCR
      // which would swallow the enter transition's scale) so panel sizes
      // are multiplied into visual space for the flip/clamp math, and the
      // final px are divided back to local for the write. Without the
      // conversion every dropdown lands zoom× away from its trigger
      // (chest's root-level manual DPI scale).
      const z = ancestorZoom(popoutHostRef.value ?? document.body);
      const pwRaw = panelRef.value?.offsetWidth || 0;
      const phRaw = panelRef.value?.offsetHeight || 0;
      const pw = pwRaw > 0 ? pwRaw * z : Math.max(r.width, 180);
      const ph = phRaw > 0 ? phRaw * z : 200;
      // The shared viewport gutter (--viewport-gutter: 8px mobile / 16px
      // desktop), read per positioning pass.
      const pad = viewportGutterPx();
      // The popup viewport: the window minus the app-chrome band the host
      // configured (popupBounds) — full-window when none, in which case
      // every flip and clamp below is the raw-window math.
      const frame = popupViewportRect(window, { rawWindow: aboveChrome.value });
      let side: "top" | "bottom" = props.placement.startsWith("top-") ? "top" : "bottom";
      let top =
        side === "top"
          ? r.top - props.offset - ph
          : r.bottom + props.offset;
      // Auto-flip when the chosen side cannot host the panel (opt-out
      // via autoFlip: false keeps the placed side; the clamp below then
      // absorbs an overflow instead of migrating the panel).
      if (props.autoFlip) {
        if (side === "bottom" && top + ph > frame.y + frame.height - pad) {
          side = "top";
          top = r.top - props.offset - ph;
        } else if (side === "top" && top < frame.y + pad) {
          side = "bottom";
          top = r.bottom + props.offset;
        }
      }
      const align = props.placement.endsWith("-center")
        ? "center"
        : props.placement.endsWith("-end")
          ? "end"
          : "start";
      resolved.value = { side, align };
      // One flip never re-checks: taller menu panels (the viewport-relative
      // CSS cap) made this band reachable — a mid-viewport anchor flips
      // bottom→top into a negative top that was applied verbatim. Clamp so
      // the whole panel stays on-screen; when content exceeds the CSS cap
      // the panel's own internal scroll takes over.
      top = clampWithGutter(top - frame.y, ph, frame.height, pad) + frame.y;
      // -center balances the panel on the anchor's horizontal midpoint
      // (still clamped, so a half-off-screen anchor keeps the panel
      // readable instead of mirroring the overflow to both edges).
      const left =
        align === "center"
          ? r.left + (r.width - pw) / 2
          : props.placement.endsWith("-end")
            ? r.right - pw
            : r.left;
      const clampedLeft = clampWithGutter(left - frame.x, pw, frame.width, pad) + frame.x;
      coords.value = {
        top: `${Math.round(top / z)}px`,
        left: `${Math.round(clampedLeft / z)}px`,
        ...(props.matchAnchorWidth ? { minWidth: `${Math.round(r.width / z)}px` } : {}),
      };
      // ── Synchronous host write (the open-settle direct write, the
      // HkPopover #1778 parity this panel was missing) ──
      // The reactive patch that carries these coords lands in a LATER
      // flush. Between the mounting patch (which positions the host at
      // the pass-1 fallback — for an end-aligned placement that is the
      // ANCHOR'S EDGE minus the 180px floor, because the unmounted panel
      // measures 0 wide) and that patch, any HkListTransition(move) row
      // inside the slot caches its position across the host's move:
      // TransitionGroup's onUpdated reads the pair as a FLIP move and
      // the rows fly in sideways from the anchor's edge on every open
      // (2026-12-16 user video: the workspace-name locale menu's rows
      // opened at translateX(+30.9px) and glided left for 0.3s —
      // dx = anchor.right - final.left). Writing the same values into
      // the host NOW, synchronously in this same task (microtasks drain
      // before the browser paints or any later render can measure),
      // makes every later measurement and the confirming reactive patch
      // agree — the provisional position never survives past this
      // statement, the FLIP delta is zero and rows fade in where they
      // belong. Values must byte-match the reactive binding or the
      // confirming patch would move the host again. Sheet panels ignore
      // coords reactively; never write over their flush-docked layout.
      if (!sheetMode.value) {
        const host = popoutHostRef.value;
        if (host) {
          for (const [key, value] of Object.entries(coords.value)) {
            (host.style as unknown as Record<string, string>)[key] = String(value);
          }
        }
      }
    }

    function onResize(): void {
      if (props.open && !sheetMode.value) positionPanel();
    }

    // ── live re-placement (open panel + content that changes size) ──
    // positionPanel() used to run on exactly three triggers: the open /
    // anchor / placement watcher, the window resize listener, and nothing
    // else. A popout whose CONTENT swaps while it is already up (a
    // cascading menu returning to its full list, a page of rows appended,
    // a live filter widening the result set) therefore kept the geometry
    // measured from the PREVIOUS content: the taller panel grew past the
    // viewport edge while the coords stayed where the shorter one had been
    // (2026-12-12 chest report — the phone-width platform menu measured
    // 142px, swapped to 461px, and left ~280px of itself, rows included,
    // below the fold at top=731 on a 912px viewport).
    //
    // The trigger is the PANEL's own box, not the content's: the popout is
    // a flex column whose max-height is the stylesheet ceiling (or the
    // consumer's maxHeight), so content taller than the cap is clipped to
    // the same panel height by scrolling — reading the panel is what makes
    // the observer fire exactly when the popout's OUTLINE changed size,
    // which is the only thing positionPanel's arithmetic consumes. There
    // is no max-height write here to feed back into the loop: the cap is
    // CSS-owned and positionPanel only writes the host's inline geometry,
    // so a callback can never re-enter itself. The frame coalescing is
    // still explicit (read-modify-write in one turn, but a batch of
    // mutations in one task should cost one placement, not one per
    // mutation), and subscribers that never call back are dropped wholesale
    // on close.
    let panelResizeObserver: ResizeObserver | null = null;
    /** The node `panelResizeObserver` is currently watching (the popout's
     *  identity, so a re-arm on the same node is a no-op instead of a
     *  disconnect/observe churn on every open edge). */
    let observedPanel: HTMLElement | null = null;
    let repositionFrame: number | null = null;

    function cancelScheduledPosition(): void {
      if (repositionFrame !== null) cancelAnimationFrame(repositionFrame);
      repositionFrame = null;
    }

    /** One coalesced re-placement per display frame. */
    function schedulePositionPanel(): void {
      if (repositionFrame !== null) return;
      repositionFrame = requestAnimationFrame(() => {
        repositionFrame = null;
        // The machine keeps the popout mounted through its leave window;
        // a callback landing inside that window must not re-place a dying
        // panel (handleCloseRequest already dropped the observer, this is
        // the belt to that braces).
        if (!props.open || sheetMode.value) return;
        positionPanel();
      });
    }

    /**
     * Watch the LIVE popout box while the panel is open (desktop popout
     * only). Environments without ResizeObserver — and any surface whose
     * branch is the mobile sheet — simply get the pre-existing behaviour:
     * no throw, no observer, placement on the historic triggers.
     */
    function startPanelObserver(): void {
      if (sheetMode.value) {
        stopPanelObserver();
        return;
      }
      if (typeof ResizeObserver === "undefined") return;
      const panel = panelRef.value;
      if (!panel) return;
      if (panelResizeObserver && observedPanel === panel) return;
      stopPanelObserver();
      observedPanel = panel;
      panelResizeObserver = new ResizeObserver(schedulePositionPanel);
      panelResizeObserver.observe(panel);
    }

    function stopPanelObserver(): void {
      panelResizeObserver?.disconnect();
      panelResizeObserver = null;
      observedPanel = null;
      // A frame already queued from this observer would otherwise run
      // against a closed surface.
      cancelScheduledPosition();
    }

    /**
     * Re-arm when the observed NODE changes under a panel that never
     * closed: the desktop and the sheet branches render disjoint elements
     * (one teleported popout host vs. a sheet panel), so a viewport that
     * crosses the breakpoint swaps panelRef's node while the machine is
     * still mounted. handleOpenRequest already calls this once per open —
     * this watcher is the node-identity safety net, not a second opinion
     * on the open edge.
     */
    watch(panelRef, () => {
      if (props.open) startPanelObserver();
    });

    // Mounting with open=true walks the machine's opening edge during
    // setup, one tick BEFORE the teleported panel exists (the open edge
    // arms on its own nextTick for exactly that reason); the ref watch
    // above then covers any later node identity change. This mounted edge
    // is the last chance for a panel whose ref landed on an earlier turn.
    onMounted(() => {
      if (props.open) startPanelObserver();
    });

    watch(
      () => [props.open, props.anchorRef, props.placement] as const,
      () => {
        if (!props.open) return;
        positionPanel();
        void nextTick(positionPanel);
      },
      { immediate: true },
    );

    /** The live panel root element — sheet or popout, or null while closed.
     * Lets option-owning consumers (HkSelect) scope row queries to THEIR
     * panel instead of the whole document, where another open panel's
     * rows (or HkPopupSelect's) could match first.
     * On the desktop popout this returns the fixed HOST — the box that
     * contains the panel AND the overlay scrollbar tracks — so dismissal
     * containment (HkMenu's deepestPanelAt) treats scrollbar interaction
     * as inside the panel, exactly like the native bar it replaces. The
     * host holds no option rows of its own, so row queries are unaffected. */
    expose({
      panelEl: () =>
        (sheetMode.value ? panelRef.value : popoutHostRef.value ?? panelRef.value) ?? null,
      /**
       * Cancel this panel's pending back-guard rewind. Menu-like hosts
       * (HkMenu) call it when a row selection ITSELF starts an in-page
       * action — opening a modal or an async router navigation: the
       * rewind would otherwise win the race (its flush runs before an
       * async navigation commits) and yank the page back onto the
       * panel's marker entry, discarding that navigation. Plain
       * select/close flows keep the default release() rewind.
       */
      abandonBackGuard: () => backGuard.abandon(),
    });

    return () => {
      // The machine keeps the Teleport mounted across the whole closing
      // window so the leave transition (slide-down / pop-out) actually
      // runs — `closed` unmounts it (the same reason the pre-machine
      // code kept its Transitions alive through the leave).
      if (!machine.mounted.value) return null;
      // Caption-band attachments (aboveChrome) paint from the
      // above-titlebar root in BOTH form factors: the band row is the
      // PAGE's top owner, but the wells it opens must stay visible over
      // it (overlay/topRoot.ts).
      const portalHost = aboveChrome.value ? ensureTopRoot() : ensureOverlayRoot();
      if (activeBranch.value === "sheet") {
        return (
          <Teleport to={portalHost}>
            {/* Window-layer contract (./_scrim-fade.scss): the scrim fades
                in place under its OWN transition name. It once shared the
                panel's `hk-select-sheet` name, so the panel's
                translateY(100%) enter pair slid the dim curtain up from
                the bottom edge on phones (2026-09-06 report). */}
            <div
              ref={sheetScrimRef}
              class={["hk-select-sheet-scrim", ...machine.classesFor("hk-select-sheet-scrim")]}
              style={{ zIndex: popoutZ.value - 1 }}
              onClick={close}
            />
            <div
                  ref={panelRef}
                  class={["hk-select-sheet-panel", ...machine.classesFor("hk-select-sheet")]}
                  style={{ zIndex: popoutZ.value }}
                  role="dialog"
                  aria-modal="true"
                  aria-label={props.title || undefined}
                  tabindex="-1"
                  onKeydown={forwardKeydown}
                >
                  <div
                    class="hk-select-sheet-grabber"
                    aria-hidden="true"
                    onClick={close}
                  />
                  {/*
                    Unified sheet heading row — same grammar as the popover
                    sheet header (title left, shared icon-button ✕ on the
                    right edge). The select sheet previously had no explicit
                    close affordance at all (grabber/scrim only).
                  */}
                  <div class="hk-select-sheet-header">
                    {props.title ? (
                      <div class="hk-select-sheet-title">{props.title}</div>
                    ) : null}
                    <HIconButton
                      class="hk-window-close hk-select-sheet-close"
                      size={32}
                      variant="ghost"
                      aria-label={t("hikari::modal.close", "Close")}
                      onClick={close}
                    >
                      <HIcon name="close" size={16} />
                    </HIconButton>
                  </div>
                  {/* Pinned chrome band (a live-filter search field): a
                      non-shrinking sibling ABOVE the scrolling list, so a
                      long catalog scrolls under it instead of taking it
                      along. The dup-title filter below never scans it — a
                      band that repeats the sheet title here is a label
                      the consumer meant to keep. */}
                  {hasPinnedHeader() ? (
                    <div class="hk-select-sheet-pinned">{slots.pinnedHeader!()}</div>
                  ) : null}
                  <div class="hk-select-sheet-body" ref={sheetBodyRef}>
                    {/* No `surfaceCap` here: the sheet's list is bounded by
                        the PANEL's family ceiling (80% of the viewport, see
                        HkSelect.scss) and the `maxHeight` prop is a popout
                        measure the sheet deliberately ignores. */}
                    <div
                      class="hk-select-sheet-list"
                      ref={sheetListRef}
                    >
                      <div class="hk-select-sheet-content" ref={sheetContentRef}>
                        {slots.default?.()}
                      </div>
                    </div>
                  </div>
                </div>
          </Teleport>
        );
      }

      // Desktop popout — same contract as the sheet branch: the Teleport
      // stays mounted across the close so the pop leave transition runs
      // (the panel scales/fades back into its anchor instead of
      // vanishing). The fixed host carries the inline coords +
      // popup-manager z-index and anchors the overlay scrollbar tracks;
      // data-side/align feed the transition's transform-origin so the
      // pop grows out of the edge the panel actually sits on (including
      // after an auto-flip).
      return (
        <Teleport to={portalHost}>
          <div
                ref={popoutHostRef}
                class={["hk-select-popout-host", ...machine.classesFor("hk-select-popout")]}
                data-side={resolved.value.side}
                data-align={resolved.value.align}
                data-hk-top-layer={aboveChrome.value ? "" : undefined}
                style={{ ...coords.value, zIndex: popoutZ.value }}
              >
                <div
                  ref={panelRef}
                  class={[
                    "hk-select-popout",
                    hasPinnedHeader() ? "is-pinned-header" : "",
                  ]}
                  style={surfaceCap.value}
                  aria-label={props.title || undefined}
                  onKeydown={forwardKeydown}
                >
                  {hasPinnedHeader() ? (
                    <>
                      {/* Pinned chrome: a non-shrinking head of the column
                          (the panel's `is-pinned-header` rule moves its
                          inset here and closes the box). */}
                      <div class="hk-select-popout-pinned">{slots.pinnedHeader!()}</div>
                      {/* The body is THE scroll viewport; its wrapper is the
                          overlay rail's exact host (see attachPanelScrollbar). */}
                      <div class="hk-select-popout-body-host" ref={popoutBodyHostRef}>
                        <div class="hk-select-popout-body" ref={popoutBodyRef}>
                          {slots.default?.()}
                        </div>
                      </div>
                    </>
                  ) : (
                    slots.default?.()
                  )}
                </div>
              </div>
        </Teleport>
      );
    };
  },
});
