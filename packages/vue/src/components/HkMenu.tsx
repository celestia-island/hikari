import {
  Comment,
  computed,
  defineComponent,
  h,
  onBeforeUnmount,
  ref,
  watch,
  type Component,
  type CSSProperties,
  type PropType,
  type VNode,
  Transition,
} from "vue";

import { Check, ChevronDown, ChevronRight } from "lucide-vue-next";

import { useBreakpoint } from "../runtime/useBreakpoint";
import { ancestorZoom } from "../runtime/cssZoom";
import { popupViewportRect } from "../runtime/popupBounds";
import { viewportGutterPx } from "../runtime/viewportGutter";
import { useMenuGroupState } from "../composables/useMenuGroupState";
import HkSelectPanel, { type PanelAnchor, type SelectPanelPlacement } from "./HkSelectPanel";
import HkTooltip from "./HkTooltip";
import "./HkMenu.scss";

/**
 * Generic cascading menu.
 *
 * One primitive for every "menu with submenus" need — locale picking, theme
 * groups, account actions. The PRESENTATION is not owned here: every level
 * renders through `HkSelectPanel` (the shared dropdown surface), so menus
 * and dropdowns are the same implementation — desktop anchored popouts,
 * mobile bottom sheets (scrim + grabber + title), popup-manager z-stacking,
 * overlay registration, outside-click/Escape closing, and one back-guard
 * history entry per open level.
 *
 * - Desktop: the root panel anchors to the trigger; rows carrying children
 *   cascade into their own nested `HkSelectPanel` anchored to the parent
 *   row (to the RIGHT, flipping to the left when the viewport runs out) —
 *   traditional application menubar behavior. Clicking or hovering a
 *   sibling row switches the open submenu to that row.
 * - Mobile: every level — including the root — docks as its own bottom
 *   sheet layer. Each level owns one back-guard entry (via its panel), so
 *   the system/browser back gesture closes exactly one level; closing the
 *   last level closes the menu.
 * - Sidebar variant: an inline vertical nav list — always rendered; its
 *   root rows never pop out and carry no history of their own. Items with
 *   children fold inline by default. Opt into `branchMode="cascade"` to
 *   send branch rows through the secondary layer instead (the same desktop
 *   side cascade / phone bottom-sheet stack the popup variant uses), so a
 *   drawer-hosted action menu never grows its submenu inside the drawer
 *   on a phone.
 *
 * Data-driven mode (`items`) and composition mode (default slot) are
 * mutually exclusive per instance: when a default slot is provided its
 * content replaces the item model entirely (no cascade).
 *
 * Two head slots on the root level (popup variant):
 *   - `header` — a scrolling band ABOVE the rows, inside the panel's scroll
 *     region (section labels, identity cards): it travels with the list.
 *   - `pinnedHeader` — PINNED chrome that must not travel: a live-filter
 *     search field, first of all. Forwarded to HkSelectPanel's own
 *     `pinnedHeader` slot, which renders it outside the scroll region on
 *     both form factors (a band under the sheet's title row / the
 *     non-shrinking head of the popout column). Composition pickers
 *     (HkAffixPicker) put their search here so a long catalog scrolls
 *     under the field instead of taking it along (2026-11-27 user report).
 * Cascade levels and mobile sub-sheets carry neither.
 *
 * One more slot seats host rows BETWEEN the built-in ones — popup
 * variant, ROOT level, DATA-DRIVEN mode only:
 *   - `before-item` — scoped, `({ key }) => VNode[]`, invoked right
 *     before EACH root row renders with that row's `HkMenuItem.key`; its
 *     nodes splice into the level as the row's IMMEDIATE predecessors —
 *     bare (no wrapper, no divider), so the host supplies menu-row markup
 *     itself and keys the splice on the row key it wants to precede.
 *     HkAdminHeader's `user-menu-items` lands directly above the logout
 *     row this way (the `footer` band sits BELOW logout — too late for an
 *     account action). With no slot the level DOM is byte-identical.
 *     Inert everywhere else: cascade levels and mobile sub-sheets are not
 *     the root, the sidebar variant draws its rows through its own
 *     renderers and never consults the hook, and in composition mode the
 *     default slot draws its own rows (no item row to precede).
 *
 * One scoped slot puts a host control at the END of a data-driven row:
 *   - `item-trailing` — scoped, `({ item, level }) => VNode[]`, consulted
 *     for every row of the popup levels (branch or leaf — root popout,
 *     cascade panels, mobile sub-sheets) and for every leaf row and
 *     every sidebar GROUP TOGGLE of the expanded sidebar variant, so a
 *     row's trailing control follows it wherever the menu renders it.
 *     The collapsed icon-rail mode reads
 *     no lane (an icon-only row has no room for a control). Empty output
 *     — `[]`, `undefined`, or a comment vnode a template `v-if` left
 *     behind — leaves the row untouched. A popup row that receives nodes
 *     cannot stay a `<button>` (an interactive element must not nest
 *     inside one): it renders as `div[role=menuitem]` with tabindex and
 *     the Enter/Space activation contract re-declared for the row's OWN
 *     keys — keys bubbling from a focused child are left alone. A sidebar
 *     row that receives nodes STAYS a native `<button>` and the lane is
 *     its SIBLING inside a layout-only wrapper (`.hk-menu-sidebar-lane`) —
 *     no ARIA role is borrowed (a listitem needs a list ancestor, and a
 *     `role=button` marks its children presentational), so a group
 *     toggle's `aria-expanded` keeps meaning. The lane stops clicks and
 *     the two activation keys at its own wrapper (a control inside the
 *     row never also fires the row); other keys keep bubbling to the
 *     panel.
 *     Menus without the slot render the byte-identical DOM they always
 *     did — every `<button>` row stays a `<button>`.
 */

export interface HkMenuItem {
  key: string;
  label: string;
  icon?: Component;
  /** Marks the icon as a MARK (dot, bullet, status pip) rather than an
   *  illustration: the rail flip still TRAVELS it to its new position but
   *  never tweens its size — a dot's size is its meaning, and growing it
   *  across the flip reads as a glitch (2026-11-24 user direction). */
  iconNoScale?: boolean;
  flag?: string;
  checked?: boolean;
  disabled?: boolean;
  danger?: boolean;
  /** Right-aligned count pill (sidebar variant nav rows). */
  badge?: string;
  children?: HkMenuItem[];
}

/** Width estimate used ONLY to pick a cascade's flip side; the real
 *  panel box is measured by HkSelectPanel itself. */
const CASCADE_PANEL_W = 224;

/** Zero-size rect at a point (cascade anchors have no extent). */
function pointRect(left: number, top: number): DOMRect {
  return {
    x: left,
    y: top,
    width: 0,
    height: 0,
    top,
    left,
    right: left,
    bottom: top,
    toJSON: () => ({}),
  } as DOMRect;
}

/** Exposed surface of HkSelectPanel this component consumes. */
interface PanelInstance {
  panelEl: () => HTMLElement | null;
  /** Cancel the panel's pending back-guard rewind (see onItem). */
  abandonBackGuard?: () => void;
}

export default defineComponent({
  name: "HkMenu",
  props: {
    /**
     * Presentation: "popup" = the anchored cascading menu (desktop popouts /
     * mobile sheets via HkSelectPanel, driven by `open`); "sidebar" = an
     * inline vertical nav list — always rendered, no popover, no history —
     * where root items carrying `children` render as collapsible groups.
     */
    variant: { type: String as PropType<"popup" | "sidebar">, default: "popup" },
    /** Key of the currently active row (sidebar variant). */
    activeKey: { type: String, default: undefined },
    /** Panel title (mobile sheet header / desktop popout a11y label). */
    title: { type: String, default: "" },
    items: { type: Array as PropType<HkMenuItem[]>, required: true },
    open: { type: Boolean, required: true },
    /** Anchor element for the desktop popout. */
    anchorRef: { type: Object as PropType<PanelAnchor | null>, default: null },
    /** Base placement of the desktop panel relative to the anchor. */
    placement: {
      type: String as PropType<
        "bottom-start" | "bottom-end" | "top-start" | "top-end" | "right-start" | "left-start"
      >,
      default: "bottom-start",
    },
    /**
     * Deprecated: the shared panel surface decides sheet mode at the
     * library-wide 768px breakpoint (useBreakpoint). Kept for API
     * compatibility; the override no longer changes the mode.
     */
    mobileBreakpoint: { type: Number, default: 768 },
    /**
     * Sidebar variant only — how a BRANCH row (an item carrying non-empty
     * `children`) presents its children. "fold" (the default) keeps the
     * inline accordion: the row toggles its children open underneath
     * itself. "cascade" delegates a branch to the menu's secondary layer
     * instead — a bottom-sheet cascade on phones (one HkSelectPanel sheet
     * per level, system back closes one level) or an anchored side cascade
     * on wider viewports, the same presentation the popup variant gives
     * its submenus. The ROOT rows stay inline either way, so an action
     * menu hosted in a drawer never grows its submenu inside the drawer
     * on a phone. No-op in the popup variant (sub-levels there are
     * cascades already) and in the collapsed icon rail (the rail keeps
     * its inline groups).
     */
    branchMode: { type: String as PropType<"fold" | "cascade">, default: "fold" },
    /** Vertical offset between anchor and the desktop panel. */
    offset: { type: Number, default: 6 },
    /**
     * Whether the leading check column is reserved on item rows.
     * "auto" (default) reserves it when any item at the current level has
     * `checked !== undefined`; `true`/`false` force it on/off. Rows with
     * `checked === true` render the mark; the rest get an empty placeholder
     * so labels stay aligned — plain action menus show no column at all.
     */
    selectMode: { type: [String, Boolean] as PropType<"auto" | boolean>, default: "auto" },
    /**
     * Desktop popout min-width follows the anchor width (select parity).
     * Menus default to false — shrink-to-fit. Cascade placements always
     * shrink to fit.
     */
    matchAnchorWidth: { type: Boolean, default: false },
    /**
     * Cap for the DESKTOP POPOUT of every level, as any CSS length
     * (`min(18rem, 45dvh)`, `24rem`, …): it is forwarded to each
     * HkSelectPanel this menu renders — the root popout and every cascade
     * level (each level is its own scroll surface, so each one is capped).
     * The MOBILE SHEET layers never read it: since 2026-11-27 a sheet hugs
     * its content up to the family ceiling of 80% of the viewport, so the
     * cap a consumer tuned for the anchored popout cannot squash a sheet
     * (see HkSelectPanel's `maxHeight`).
     *
     * Undefined (the default) forwards nothing at all, so the shared panel
     * keeps its own ceilings and every existing consumer — theme switchers,
     * cascades, the menubar, popups — renders exactly as before. See
     * HkSelectPanel's own `maxHeight` for the value contract: any CSS
     * length, applied on the `dvh`-capable branch, never sanitized.
     */
    maxHeight: { type: String, default: undefined },
    /**
     * Forwarded to the desktop popout panels' `autoFlip` (HkSelectPanel):
     * whether a panel whose placed side cannot host it migrates to the
     * opposite vertical side. Default true — every existing consumer
     * keeps the flip. Hosts that must keep the popup on its placed side
     * (the fill-template field's vocabulary panel anchors DIRECTLY BELOW
     * its field, user direction 2026-10-10) pass `false`; the viewport
     * clamp then absorbs the overflow instead. Mobile sheets have no
     * flip to make — the prop never reaches them.
     */
    autoFlip: { type: Boolean, default: true },
    /**
     * Sidebar variant only: every collapsible group renders EXPANDED
     * until the user collapses it — nav sidebars that read as a table of
     * contents instead of an accordion. Default false keeps the accordion
     * behavior (only the group holding the active row auto-opens). The
     * user's first toggle on a group still takes over and sticks:
     * expansion is the default, never a resurrection. No-op in the
     * popup variant (sub-levels there are cascades, not inline groups).
     */
    defaultExpandGroups: { type: Boolean, default: false },
    /**
     * Sidebar variant only — ICON-RAIL mode (2026-10-30): rows render as
     * centered icon buttons carrying their label in a tooltip (the
     * existing HkTooltip infra) and badges degrade to a corner dot.
     * GROUPS stay navigable instead of flattening to separators: a group
     * header is a centered toggle row whose glyph is the group icon (a
     * placeholder caret when it carries none) plus a state caret —
     * ChevronDown while open, ChevronRight while closed, mirrored in
     * RTL — and an open group renders its children recursively as rail
     * rows at every depth. The open/closed state is the same
     * isGroupExpanded/toggleGroup state the expanded sidebar uses, so a
     * group collapsed in the rail is still collapsed after a peek/expand
     * (and vice versa) — and, because a rail flip mounts each density
     * generation FRESH, that promise holds ACROSS generations too: the
     * two rail-chrome holders each provide the fold store above their
     * swap (HkFaceShell always; a standalone `HkSidebar collapsible`
     * when no shell is above it — known-live-issues #43), every
     * generation injects the same one, and a menu with no holder above
     * it keeps the fold instance-local. The guarantee is tied to those
     * holders: a host that assembles its OWN rail swap around HkMenu has
     * no store above it (the composable is deliberately not public API),
     * so the fold is instance-local there. Within one holder all grouped
     * menus share ONE group-key space — prefix custom item keys (chest's
     * `group:`-style prefix is the precedent) when two menus could
     * collide. The active/checked/danger/disabled row states
     * carry over unchanged. A leaf with no icon falls back to its
     * label's first character so every destination stays one click
     * away. No-op in the popup variant. Shells drive this from the
     * sidebar slot's `collapsed` param (HkFaceShell passes it live —
     * false again while a peek is open, so the peek renders full rows).
     */
    collapsed: { type: Boolean, default: false },
    /**
     * Caption-band attachment opt-in (2026-11-17 user direction),
     * forwarded to EVERY HkSelectPanel this menu renders (root popout,
     * every cascade level, each mobile sheet): the trigger lives on the
     * host's window caption band (chest's workspace picker / account
     * menu / console avatar), so the panels teleport to #hk-top-root and
     * position against the raw window — they paint ABOVE the band row
     * they hang from instead of being buried under it (see
     * overlay/topRoot.ts). Hosts pass `isNative()`.
     */
    aboveChrome: { type: Boolean, default: false },
  },
  emits: { "update:open": null, select: null },
  setup(props, { emit, slots }) {
    const { isMobile } = useBreakpoint();

    /** Open submenu path on desktop, e.g. ["theme", "dark"] → panel chain. */
    const desktopPath = ref<string[]>([]);
    /**
     * Desktop cascade levels >= this 1-based level are animating shut —
     * their path entries stay (so the panels keep rendering through their
     * leave transition) but render open=false. Swept for real once the
     * leave finishes. -1 = none closing.
     */
    const closedFrom = ref(-1);
    /** A pushed mobile sheet layer, optionally mid-leave. */
    interface StackEntry {
      item: HkMenuItem;
      closing: boolean;
    }
    /** Pushed sheet chain on mobile: the branch item of each level. */
    const mobileStack = ref<StackEntry[]>([]);

    /** Root surface visibility. The popup variant drives every layer from
     *  `open`; the sidebar variant's inline root is always rendered, and
     *  its cascade layers (branchMode="cascade") read as open too — the
     *  `open` watcher stands down for the sidebar variant. */
    const surfaceOpen = computed(() => (props.variant === "sidebar" ? true : props.open));

    // ── leave-transition bookkeeping ─────────────────────────────────
    // Panels animate closed inside HkSelectPanel; this component must
    // therefore stay RENDERED a beat longer than `open` — unmounting the
    // tree the instant open flips false would snap every panel shut.
    // `linger` keeps the panel tree mounted for the leave window after a
    // close; the deferred sweeps below clear the per-level state the
    // same way. Plain timers (not the animation bus): they gate DOM
    // lifecycle, not per-frame motion, and must fire even when the tab
    // is throttling RAF.
    //
    // A level that lingers is LEAVING: it stays painted (rows, regions
    // and all) but is marked `inert` for the whole window — a fading
    // menu must not answer input. The panel box behind it stays
    // interactive, so a click landing on a leaving row is swallowed by
    // the panel (never passed through to the page underneath).
    const POP_LEAVE_MS = 320;

    const lingering = ref(false);
    let lingerTimer: ReturnType<typeof setTimeout> | null = null;
    let sweepTimer: ReturnType<typeof setTimeout> | null = null;

    function clearTimers(): void {
      if (lingerTimer !== null) {
        clearTimeout(lingerTimer);
        lingerTimer = null;
      }
      if (sweepTimer !== null) {
        clearTimeout(sweepTimer);
        sweepTimer = null;
      }
    }

    function resetLevels(): void {
      desktopPath.value = [];
      mobileStack.value = [];
      closedFrom.value = -1;
    }

    /** Drop sub-levels whose leave has finished (armed by the deferred
     *  close paths below). Re-derived against CURRENT state so a level
     *  re-opened during the window survives the sweep. */
    function runSweep(): void {
      sweepTimer = null;
      if (closedFrom.value > 0) {
        const lvl = closedFrom.value;
        closedFrom.value = -1;
        desktopPath.value = desktopPath.value.slice(0, lvl - 1);
      }
      if (mobileStack.value.some((e) => e.closing)) {
        mobileStack.value = mobileStack.value.filter((e) => !e.closing);
      }
    }

    function scheduleSweep(): void {
      if (sweepTimer !== null) clearTimeout(sweepTimer);
      sweepTimer = setTimeout(runSweep, POP_LEAVE_MS);
    }

    /** Any synchronous path mutation (branch open / sibling switch)
     *  cancels pending deferred closes — menubar cascade switches stay
     *  instant by convention; the closing levels were replaced anyway. */
    function cancelDeferredCloses(): void {
      if (sweepTimer !== null) {
        clearTimeout(sweepTimer);
        sweepTimer = null;
      }
      closedFrom.value = -1;
      for (const e of mobileStack.value) e.closing = false;
    }

    watch(
      () => props.open,
      (open) => {
        // The sidebar variant's root is always inline and ignores `open`;
        // its cascade layers belong to branch state, so an `open` flip
        // must not wipe them.
        if (props.variant === "sidebar") return;
        if (open) {
          clearTimers();
          lingering.value = true;
          resetLevels();
        } else {
          lingering.value = true;
          if (lingerTimer !== null) clearTimeout(lingerTimer);
          lingerTimer = setTimeout(() => {
            lingerTimer = null;
            lingering.value = false;
            resetLevels();
          }, POP_LEAVE_MS);
          // Levels already mid-leave ride along with the whole-menu
          // close; the linger expiry clears them.
          if (sweepTimer !== null) {
            clearTimeout(sweepTimer);
            sweepTimer = null;
          }
        }
      },
    );

    watch(
      () => props.collapsed,
      (collapsed) => {
        // The collapsed icon rail renders its own inline groups and no
        // cascade layers; drop any open branch state so expanding back
        // does not resurrect a cascade the user never asked for.
        if (collapsed && props.variant === "sidebar") resetLevels();
      },
    );

    watch(
      () => props.branchMode,
      (mode) => {
        // Folding mode renders no secondary layer; drop any open branch
        // state so flipping back to cascade cannot resurrect it. Popup-only
        // props are a no-op here, as everywhere else in this variant.
        if (props.variant === "sidebar" && mode !== "cascade") resetLevels();
      },
    );

    watch(isMobile, () => {
      // The sidebar cascade renders its layers on the current form factor's
      // side only; crossing the breakpoint unmounts them (HkSelectPanel may
      // close before or after this), so drop the branch state too — crossing
      // back must not resurrect a cascade the user did not reopen.
      if (props.variant === "sidebar" && props.branchMode === "cascade") resetLevels();
    });

    onBeforeUnmount(clearTimers);

    // ── outside-click attribution ────────────────────────────────────
    // Each HkSelectPanel closes on clicks landing outside ITS OWN surface,
    // so a click inside a deeper cascade panel would wrongly tear down the
    // shallower panels (the panels are teleported siblings, not nested
    // DOM). A capture-phase listener registered BEFORE any panel's own
    // listener records the deepest menu level the click landed in; close
    // requests from a panel are ignored while the click clearly belongs to
    // a deeper level. The record clears on a zero-delay macrotask (after
    // the whole dispatch has completed) so programmatic closes (Escape,
    // v-model, breakpoint crossing) are never suppressed.
    const panelInsts = ref<Record<number, PanelInstance | null>>({});
    const clickLevel = ref(-1);

    function deepestPanelAt(target: Node): number {
      const max = isMobile.value ? mobileStack.value.length : desktopPath.value.length;
      for (let level = max; level >= 0; level--) {
        const el = panelInsts.value[level]?.panelEl() ?? null;
        if (el && el.contains(target)) return level;
      }
      return -1;
    }

    function onDocumentClick(e: MouseEvent): void {
      clickLevel.value = deepestPanelAt(e.target as Node);
      // Macrotask clear, NOT a microtask: per HTML spec a microtask
      // checkpoint runs after EVERY event listener returns (the JS stack
      // empties between listeners of one dispatch), so a microtask would
      // wipe the record before the panels' own capture listeners — and
      // their close requests — ever consult it. A zero-delay timeout only
      // fires once the whole dispatch (every listener, target handlers
      // included) has completed.
      setTimeout(() => {
        clickLevel.value = -1;
      }, 0);
    }

    // Track the deepest panel a click lands in while this menu owns any
    // teleported layer — the popup variant always, and the sidebar variant
    // in branchMode="cascade". Re-synced on prop changes so a runtime
    // fold→cascade flip cannot leave the tracker uninstalled; add/remove
    // stay exactly symmetric.
    let trackingClicks = false;
    function syncClickTracking(): void {
      const should =
        typeof document !== "undefined" &&
        (props.variant !== "sidebar" || props.branchMode === "cascade");
      if (should === trackingClicks) return;
      trackingClicks = should;
      if (should) document.addEventListener("click", onDocumentClick, true);
      else document.removeEventListener("click", onDocumentClick, true);
    }
    watch(
      () => [props.variant, props.branchMode] as const,
      syncClickTracking,
      { immediate: true },
    );
    onBeforeUnmount(() => {
      if (trackingClicks) document.removeEventListener("click", onDocumentClick, true);
    });

    function closeAll(): void {
      // State clearing is deferred to the linger expiry / next open so
      // every level stays mounted through its leave transition.
      emit("update:open", false);
    }

    /** Root panel (popout or root sheet) asked to close. */
    function onRootCloseRequest(): void {
      if (clickLevel.value > 0) return; // the click belongs to a deeper level
      closeAll();
    }

    /** Desktop sub-panel at `level` asked to close. */
    function onSubCloseRequest(level: number): void {
      if (clickLevel.value > level) return; // a deeper panel owns this click
      // Keep the path (panels keep rendering) but close every level from
      // here down; the sweep drops them once their leaves finish. An
      // outside click makes EVERY open level ask in the same dispatch —
      // keep the shallowest request so a later (deeper) one cannot
      // re-open a level that is already leaving.
      closedFrom.value = closedFrom.value < 0 ? level : Math.min(closedFrom.value, level);
      scheduleSweep();
    }

    /** Mobile sheet layer `index` (level = index + 1) asked to close. */
    function onStackCloseRequest(index: number): void {
      if (clickLevel.value > index + 1) return;
      mobileStack.value = mobileStack.value.map((e, i) =>
        i >= index ? { ...e, closing: true } : e,
      );
      scheduleSweep();
    }

    /** Close the branch layers a sidebar row opened, leaving the inline
     *  root list in place (the sidebar root ignores `open`). */
    function closeSidebarCascade(): void {
      if (isMobile.value) {
        if (!mobileStack.value.length) return;
        mobileStack.value = mobileStack.value.map((e) => ({ ...e, closing: true }));
        scheduleSweep();
        return;
      }
      if (!desktopPath.value.length) return;
      closedFrom.value = 1;
      scheduleSweep();
    }

    /** A cascade-mode sidebar branch row was activated: open its secondary
     *  layer (mobile sheet stack / desktop side cascade) instead of
     *  folding its children into the inline list. */
    function openSidebarBranch(item: HkMenuItem): void {
      if (item.disabled) return;
      if (isMobile.value) {
        cancelDeferredCloses();
        mobileStack.value = [{ item, closing: false }];
        return;
      }
      // The row is this cascade level's own anchor, so HkSelectPanel's
      // outside-click check skips the click (containment); the toggle-down
      // request is issued here — keep it down and let the sweep clear the
      // path.
      if (isSidebarBranchOpen(item.key)) {
        onSubCloseRequest(1);
        return;
      }
      cancelDeferredCloses();
      desktopPath.value = [item.key];
    }

    /** Whether a root branch's own secondary layer is currently open (a
     *  deeper level mid-close keeps level 1 open): nothing closing
     *  (closedFrom < 0) or a deeper level leaving (closedFrom > 1) leaves
     *  the root branch open; only closedFrom === 1 closes the root branch. */
    function isSidebarBranchOpen(key: string): boolean {
      if (isMobile.value) {
        return mobileStack.value.some((e) => e.item.key === key && !e.closing);
      }
      return (
        desktopPath.value[0] === key &&
        (closedFrom.value < 0 || closedFrom.value > 1)
      );
    }

    /** Whether any sidebar branch layer is open right now (the Escape
     *  contract reads the same rule the branch rows' aria-expanded uses). */
    function sidebarCascadeOpen(): boolean {
      if (isMobile.value) return mobileStack.value.some((e) => !e.closing);
      return desktopPath.value.length > 0 && isSidebarBranchOpen(desktopPath.value[0]);
    }

    function onItem(item: HkMenuItem, level: number): void {
      if (item.disabled) return;
      if (item.children?.length) {
        cancelDeferredCloses();
        if (isMobile.value) {
          mobileStack.value = [
            ...mobileStack.value.slice(0, level),
            { item, closing: false },
          ];
        } else {
          // Replace the path at the clicked row's level — clicking a
          // sibling in a shallower panel switches the cascade to it.
          desktopPath.value = [...desktopPath.value.slice(0, level), item.key];
        }
        return;
      }
      // A leaf selection IS the action: the consumer's select handler
      // opens a modal or drives an async router navigation. Cancel the
      // panels' pending back-guard rewinds BEFORE closing — the deferred
      // go(-n) would otherwise run on the next macrotask, before an async
      // navigation commits its pushState, and bounce the page back onto
      // the marker entry (the "Admin Panel menu leaf opens /backend and
      // silently stays on the chat view" regression). Plain close paths
      // (overlay tap, Escape, branch collapse) keep the release() rewind.
      abandonOpenPanels();
      emit("select", item.key, item);
      if (props.variant === "sidebar") closeSidebarCascade();
      else closeAll();
    }

    /** Leaf selection is an action (an async navigation / modal): cancel
     *  any open panel's pending back-guard rewind before it can fire. */
    function abandonOpenPanels(): void {
      for (const inst of Object.values(panelInsts.value)) {
        inst?.abandonBackGuard?.();
      }
    }

    /** Classic menubar hover semantics: hovering a row at a level collapses
     *  everything deeper; hovering a sibling branch switches to it. */
    function onRowEnter(item: HkMenuItem, level: number): void {
      if (isMobile.value) return;
      if (desktopPath.value.length <= level) return;
      if (desktopPath.value[level] === item.key) return;
      cancelDeferredCloses();
      desktopPath.value = item.children?.length
        ? [...desktopPath.value.slice(0, level), item.key]
        : desktopPath.value.slice(0, level);
    }

    // ── cascade anchors ──────────────────────────────────────────────
    // Row elements of the open cascade, keyed `<level>:<itemKey>`.
    const rowRefs = ref<Record<string, HTMLElement | null>>({});
    const anchorCache = new Map<string, PanelAnchor>();

    /** Measured width (root visual px) of an already-mounted cascade
     *  panel, 0 while it has not laid out yet (the first positioning
     *  pass runs before the DOM settles). The flipped side hangs the
     *  panel's near EDGE off the trigger, so the visual gap between the
     *  panel and the trigger is the anchor offset itself — not the
     *  leftover of the width estimate. Subtracting the bare
     *  CASCADE_PANEL_W guess left every flipped cascade floating ~
     *  (224 − real width) px away from its trigger (2026-11-25 user
     *  report: the docs-site language popup sat ~50px left of its
     *  button; on a narrow window the guess also slammed the panel
     *  against the viewport's leading edge, detaching it entirely).
     *  offsetWidth is local and transform-agnostic; the zoom factor
     *  lifts it into the root visual space the anchor math runs in.
     *  HkSelectPanel repositions after the DOM settles, so the first
     *  pass (estimate fallback) is corrected by the second — no
     *  feedback loop: the anchor only READS the width, and positioning
     *  changes where the panel is, never how wide it is. */
    function measuredCascadeWidth(level: number): number {
      const el = panelInsts.value[level]?.panelEl?.() ?? null;
      if (!el) return 0;
      const w = el.offsetWidth;
      return w > 0 ? w * ancestorZoom(el) : 0;
    }

    /** Synthetic anchor placing a sub-panel beside its parent row:
     *  popout to the right, flipping to the left when the viewport runs
     *  out (classic menubar cascade). The rect stays LIVE — HkSelectPanel
     *  re-reads it on every reposition (open, resize). The measured
     *  panel width places the flip (estimate only until the panel has
     *  laid out); the fixed panel width stays a LOCAL constant for the
     *  side decision's worst case while the row rect and the viewport
     *  are in the root VISUAL space (standardized zoom applies ancestor
     *  zoom to gBCR and innerWidth alike), so the width is scaled by
     *  the cumulative zoom before the flip comparison. */
    function rowAnchor(level: number, key: string): PanelAnchor {
      const id = `${level}:${key}`;
      let anchor = anchorCache.get(id);
      if (!anchor) {
        anchor = {
          getBoundingClientRect: () => {
            const row = rowRefs.value[id];
            if (!row) return pointRect(0, 0);
            const r = row.getBoundingClientRect();
            if (!r.width && !r.height) return pointRect(0, 0); // detached
            const z = ancestorZoom(document.body);
            const cascadeW =
              measuredCascadeWidth(level + 1) || CASCADE_PANEL_W * z;
            // Shared viewport gutter (--viewport-gutter: 8 mobile / 16 desktop).
            const pad = viewportGutterPx();
            const frame = popupViewportRect();
            const openRight = r.right + cascadeW <= frame.x + frame.width - pad;
            const left = openRight ? r.right : Math.max(frame.x + pad, r.left - cascadeW);
            return pointRect(left, r.top);
          },
          contains: (node) => !!rowRefs.value[id]?.contains(node),
        };
        anchorCache.set(id, anchor);
      }
      return anchor;
    }

    /** Synthetic anchor for root placements HkSelectPanel does not model
     *  natively (right-/left-start): the panel hangs off the trigger's
     *  near edge at the anchor offset — its left edge at the trigger's
     *  right + gap when it opens right, its right edge at the trigger's
     *  left − gap when it flips (measured panel width; estimate until
     *  the panel has laid out, corrected by HkSelectPanel's settle
     *  reposition). */
    function rootCascadeAnchor(side: "right" | "left"): PanelAnchor {
      return {
        getBoundingClientRect: () => {
          const real = props.anchorRef;
          if (!real) return pointRect(0, 0);
          const r = real.getBoundingClientRect();
          if (!r.width && !r.height) return pointRect(0, 0);
          const gap = props.offset; // visual-space gap, same as the native placements
          const z = ancestorZoom(document.body);
          const cascadeW = measuredCascadeWidth(0) || CASCADE_PANEL_W * z;
          // Shared viewport gutter (--viewport-gutter: 8 mobile / 16 desktop).
          const pad = viewportGutterPx();
          const frame = popupViewportRect();
          const openRight = r.right + gap + cascadeW <= frame.x + frame.width - pad;
          const left =
            side === "right" && openRight
              ? r.right + gap
              : Math.max(frame.x + pad, r.left - gap - cascadeW);
          return pointRect(left, r.top);
        },
        contains: (node) => !!props.anchorRef?.contains(node),
      };
    }

    /** Root panel configuration: native placements pass straight through;
     *  cascade placements go through the synthetic anchor (fixed panel
     *  offset 0 — the gap lives in the anchor; shrink-to-fit width). */
    const rootPanelConfig = computed(() => {
      const p = props.placement;
      if (p === "right-start" || p === "left-start") {
        return {
          anchor: rootCascadeAnchor(p === "right-start" ? "right" : "left"),
          placement: "bottom-start" as SelectPanelPlacement,
          offset: 0,
          match: false,
        };
      }
      return {
        anchor: props.anchorRef,
        placement: p as SelectPanelPlacement,
        offset: props.offset,
        match: props.matchAnchorWidth,
      };
    });

    // ── level content ────────────────────────────────────────────────
    /** Which items the given desktop level shows. */
    function itemsAtLevel(level: number): HkMenuItem[] {
      let list = props.items;
      for (let i = 0; i < level; i++) {
        const next = list.find((it) => it.key === desktopPath.value[i])?.children;
        if (!next) return [];
        list = next;
      }
      return list;
    }

    /** The branch item whose children form desktop `level` (title source). */
    function branchAt(level: number): HkMenuItem | undefined {
      let list = props.items;
      let item: HkMenuItem | undefined;
      for (let i = 0; i < level; i++) {
        item = list.find((it) => it.key === desktopPath.value[i]);
        if (!item?.children) return undefined;
        list = item.children;
      }
      return item;
    }

    /** Leading check column reservation for one level's items. */
    function checkReserved(list: HkMenuItem[]): boolean {
     if (props.selectMode === true) return true;
     if (props.selectMode === false) return false;
     return list.some((it) => it.checked !== undefined);
    }

    /** The slot's nodes for this row, or EMPTY: null entries and comment
     *  vnodes (a template `v-if` that did not hit) are not a lane — only
     *  a real node turns the row into the trailing-lane shape, so a host
     *  writing `<button v-if="…">` in a template gets the plain button
     *  row on every row the condition skips (the documented "empty output
     *  leaves the row untouched"). Consulted for every row of the popup
     *  levels (branch or leaf) and for every leaf row and group toggle of
     *  the expanded sidebar; the icon-rail mode never asks. */
    function rowTrailing(item: HkMenuItem, level: number): VNode[] {
      const out = slots["item-trailing"]?.({ item, level }) ?? [];
      return out.filter(
        (vnode) => !!vnode && typeof vnode === "object" && vnode.type !== Comment,
      );
    }

    /** The row's trailing lane wrapper (see the `item-trailing` slot
     *  doc). Clicks and the two activation keys stop HERE: a control
     *  inside the row must never also fire the row (the HkListRow
     *  contract). Other keys — Escape, Tab, arrows — keep bubbling so
     *  the panel's own keyboard handling still sees them. */
    function trailingLane(nodes: VNode[]): VNode {
      return (
        <span
          class="hk-menu-row-trailing"
          onClick={(e: Event) => e.stopPropagation()}
          onKeydown={(e: KeyboardEvent) => {
            if (e.key === "Enter" || e.key === " ") e.stopPropagation();
          }}
        >
          {nodes}
        </span>
      );
    }

    function renderRow(item: HkMenuItem, level: number, reserved: boolean): VNode {
      const hasKids = !!item.children?.length;
      // The sidebar variant marks the activeKey row wherever it renders —
      // inline (renderSidebarRow) and inside its cascade layers alike; the
      // popup variant has no activeKey (it marks the open branch instead).
      const active =
        desktopPath.value[level] === item.key ||
        (props.variant === "sidebar" && item.key === props.activeKey);
      const trailing = rowTrailing(item, level);
      const rowRef = hasKids
        ? (el: unknown) => {
            rowRefs.value[`${level}:${item.key}`] = el as HTMLElement | null;
          }
        : undefined;
      if (trailing.length > 0) {
        // Trailing-lane shape: a host control rides the row's end, so
        // the row is a div[role=menuitem] (never a <button> with a
        // button inside). The activation contract of the button row is
        // re-declared here so keyboard parity holds.
        return (
          <div
            key={item.key}
            role="menuitem"
            tabindex={item.disabled ? undefined : 0}
            class="hk-menu-row"
            ref={rowRef}
            data-active={active || undefined}
            data-checked={item.checked || undefined}
            data-danger={item.danger || undefined}
            data-disabled={item.disabled || undefined}
            aria-disabled={item.disabled || undefined}
            onClick={() => onItem(item, level)}
            onMouseenter={() => onRowEnter(item, level)}
            onKeydown={(e: KeyboardEvent) => {
              if (e.target !== e.currentTarget) return;
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              onItem(item, level);
            }}
          >
            {reserved && (
              <span class="hk-menu-check" data-on={item.checked || undefined} aria-hidden="true">
                {item.checked ? <Check size={12} /> : null}
              </span>
            )}
            {item.flag && <span class="hk-menu-flag">{item.flag}</span>}
            {item.icon && (
              <span class="hk-menu-item-icon">{h(item.icon, { size: 16 })}</span>
            )}
            <span class="hk-menu-label">{item.label}</span>
            {hasKids && <ChevronRight size={14} class="hk-menu-more" />}
            {trailingLane(trailing)}
          </div>
        );
      }
      return (
        <button
          key={item.key}
          type="button"
          class="hk-menu-row"
          ref={
            rowRef
          }
          data-active={active || undefined}
          data-checked={item.checked || undefined}
          data-danger={item.danger || undefined}
          data-disabled={item.disabled || undefined}
          onClick={() => onItem(item, level)}
          onMouseenter={() => onRowEnter(item, level)}
        >
          {reserved && (
            <span class="hk-menu-check" data-on={item.checked || undefined} aria-hidden="true">
              {item.checked ? <Check size={12} /> : null}
            </span>
          )}
          {item.flag && <span class="hk-menu-flag">{item.flag}</span>}
          {item.icon && (
            <span class="hk-menu-item-icon">{h(item.icon, { size: 16 })}</span>
          )}
          <span class="hk-menu-label">{item.label}</span>
          {hasKids && <ChevronRight size={14} class="hk-menu-more" />}
        </button>
      );
    }

    /** One level's content inside the shared panel surface: header slot →
     *  rows (or the consumer's default-slot rows) → footer slot. Header
     *  and footer ride a standard `.hk-menu-slot` wrapper so their rows
     *  inherit the panel's inset and tests/contracts get a stable DOM
     *  hook — raw slot vnodes used to splice straight into the level,
     *  and every consumer hand-rolled its own spacing (PlatformSwitcher
     *  shipped a drifted divider that way). The wrapper renders only
     *  when the slot has content: an empty one would cost a phantom
     *  flex gap in headerless surfaces.
     *
     *  Band geometry lives in HkMenu.scss, never in consumers: the foot
     *  band carries the divider-grade top separation there (`.hk-menu-slot--foot`),
     *  so a consumer adds rows, not padding. A custom default-slot row
     *  run CARRIES the geometry-neutral `.hk-menu-body` band class in the
     *  HOST's own markup (this component does not wrap the slot — the
     *  global rule lives in admin-tokens, _menu-item.scss @mixin body —
     *  the WIDTH invariant: wrapper padding insets only its own rows and
     *  breaks highlight parity with the foot action band). */
    function slotWrapper(kind: "head" | "foot" | "extra", nodes: VNode[]): VNode | null {
      return nodes.length ? (
        <div class={`hk-menu-slot hk-menu-slot--${kind}`}>{nodes}</div>
      ) : null;
    }

    /** One level's body: header slot → rows (or the consumer's
     *  default-slot rows) → footer slot. On the ROOT level the
     *  `before-item` slot splices the host's nodes in right before each
     *  item row (see the component docs); the no-slot branch is the exact
     *  statement it always was, so a host that passes no slot renders the
     *  byte-identical level. */
    function renderLevelBody(level: number, list: HkMenuItem[]): VNode[] {
      const out: VNode[] = [];
      const head = level === 0 ? slots.header?.() ?? [] : [];
      const foot = level === 0 ? slots.footer?.() ?? [] : [];
      // Root-only, like header/footer: cascade levels and mobile
      // sub-sheets never see the host's splice hook.
      const beforeItem = level === 0 ? slots["before-item"] : undefined;
      const headWrap = level === 0 ? slotWrapper("head", head) : null;
      const footWrap = slotWrapper("foot", foot);
      if (headWrap) out.push(headWrap);
      if (props.variant !== "sidebar" && slots.default) {
        out.push(...slots.default());
      } else if (beforeItem) {
        const reserved = checkReserved(list);
        for (const it of list) {
          // BARE splice: the host's nodes land as the row's immediate
          // predecessors — no wrapper, no divider (the host brings the
          // menu-row markup itself).
          out.push(...beforeItem({ key: it.key }), renderRow(it, level, reserved));
        }
      } else {
        const reserved = checkReserved(list);
        out.push(...list.map((it) => renderRow(it, level, reserved)));
      }
      if (footWrap) out.push(footWrap);
      return out;
    }

    /** One level's surface. `live` is the level's own open state: a
     *  level that renders open=false but is still mounted is mid-leave,
     *  and its content turns `inert` — rows, cascade children and the
     *  host's custom regions alike cannot be activated while they fade
     *  (see the linger note above). */
    function levelSurface(level: number, list: HkMenuItem[], live: boolean): VNode {
      return (
        <div class="hk-menu-level" role="menu" inert={!live || undefined}>
          {renderLevelBody(level, list)}
        </div>
      );
    }

    /** Slots for the ROOT panel (desktop popout and mobile sheet alike):
     *  the level's surface in the scrolling default slot, plus the
     *  consumer's `pinnedHeader` — forwarded only when the consumer passed
     *  one, so every other menu renders the exact pre-slot panel DOM. The
     *  band is root-only: cascade levels and mobile sub-sheets never see
     *  the host's filter field. */
    function rootLevelSlots() {
      const pinned = slots.pinnedHeader;
      return {
        default: () => levelSurface(0, props.items, props.open),
        ...(pinned ? { pinnedHeader: () => pinned() } : {}),
      };
    }

    // ── desktop popouts ──────────────────────────────────────────────
    /** The anchored cascade levels (1..n) — shared by the popup variant's
     *  root popout and the sidebar variant's cascade-mode branch rows (the
     *  latter has no root popout: its root is the inline list). */
    function renderCascadePanels(): VNode[] {
      const panels: VNode[] = [];
      // Composition mode replaces the item model entirely — popup-only;
      // the sidebar variant never renders the default slot.
      if (props.variant !== "sidebar" && slots.default) return panels;
      for (let level = 1; level <= desktopPath.value.length; level++) {
        const list = itemsAtLevel(level);
        if (!list.length) continue;
        const branch = branchAt(level);
        // Levels mid-deferred-close render open=false so their panel
        // plays the pop leave instead of unmounting instantly.
        const levelOpen =
          surfaceOpen.value && (closedFrom.value < 0 || level < closedFrom.value);
        panels.push(
          <HkSelectPanel
            open={levelOpen}
            anchorRef={rowAnchor(level - 1, desktopPath.value[level - 1])}
            title={branch?.label ?? props.title}
            placement="bottom-start"
            offset={0}
            maxHeight={props.maxHeight}
            autoFlip={props.autoFlip}
            aboveChrome={props.aboveChrome}
            onUpdate:open={(v: boolean) => {
              if (!v) onSubCloseRequest(level);
            }}
            ref={(inst: unknown) => {
              panelInsts.value[level] = inst as PanelInstance | null;
            }}
          >
            {levelSurface(level, list, levelOpen)}
          </HkSelectPanel>,
        );
      }
      return panels;
    }

    function renderPanels(): VNode[] {
      const cfg = rootPanelConfig.value;
      const panels: VNode[] = [
        <HkSelectPanel
          open={props.open}
          anchorRef={cfg.anchor}
          title={props.title}
          placement={cfg.placement}
          offset={cfg.offset}
          matchAnchorWidth={cfg.match}
          maxHeight={props.maxHeight}
          autoFlip={props.autoFlip}
          aboveChrome={props.aboveChrome}
          onUpdate:open={(v: boolean) => {
            if (!v) onRootCloseRequest();
          }}
          ref={(inst: unknown) => {
            panelInsts.value[0] = inst as PanelInstance | null;
          }}
        >
          {rootLevelSlots()}
        </HkSelectPanel>,
      ];
      panels.push(...renderCascadePanels());
      return panels;
    }

    // ── mobile sheet layers ──────────────────────────────────────────
    /** The stacked sub-sheets (levels 1..n) — shared by the popup variant
     *  (above its root sheet) and the sidebar variant's cascade-mode branch
     *  rows (whose root is the inline list, so no root sheet exists). */
    function renderStackSheets(): VNode[] {
      const sheets: VNode[] = [];
      mobileStack.value.forEach((entry, i) => {
        const level = i + 1;
        const layerOpen = surfaceOpen.value && !entry.closing;
        sheets.push(
          <HkSelectPanel
            open={layerOpen}
            // Sub-levels carry no title of their own — the parent item's
            // label names the sheet.
            title={entry.item.label}
            maxHeight={props.maxHeight}
            aboveChrome={props.aboveChrome}
            onUpdate:open={(v: boolean) => {
              if (!v) onStackCloseRequest(i);
            }}
            ref={(inst: unknown) => {
              panelInsts.value[level] = inst as PanelInstance | null;
            }}
          >
            {levelSurface(level, entry.item.children ?? [], layerOpen)}
          </HkSelectPanel>,
        );
      });
      return sheets;
    }

    function renderSheets(): VNode[] {
      const sheets: VNode[] = [
        <HkSelectPanel
          open={props.open}
          anchorRef={props.anchorRef}
          title={props.title}
          maxHeight={props.maxHeight}
          aboveChrome={props.aboveChrome}
          onUpdate:open={(v: boolean) => {
            if (!v) onRootCloseRequest();
          }}
          ref={(inst: unknown) => {
            panelInsts.value[0] = inst as PanelInstance | null;
          }}
        >
          {rootLevelSlots()}
        </HkSelectPanel>,
      ];
      sheets.push(...renderStackSheets());
      return sheets;
    }

    // ── sidebar variant ──────────────────────────────────────────────
    // THE FOLD'S SOURCE OF TRUTH. A shell (HkFaceShell) provides one
    // store from ITS setup, above the rail crossfade, so every density
    // generation reads and writes the SAME instance — the swap mounts the
    // entering generation FRESH, so an instance-local set alone would
    // lose the user's word on every flip (known-live-issues #43: a group
    // collapsed in the rail came back expanded in the peek). A standalone
    // menu injects nothing and keeps the instance-local sets it has
    // always had.
    const providedGroups = useMenuGroupState();
    /** Group keys the USER has expanded or collapsed (their word wins) —
     *  the standalone fallback for {@link providedGroups}. */
    const userGroups = ref<Set<string>>(new Set());
    /** Groups auto-expanded at THIS mount because they contain the active
     *  row. Deliberately instance-local even under a shell store: it is a
     *  default, and a shared default would resurrect what the user closed
     *  in another generation. */
    const autoGroups = ref<Set<string>>(new Set());

    function isGroup(item: HkMenuItem): boolean {
      return !!item.children?.length;
    }

    function containsActive(item: HkMenuItem): boolean {
      if (item.key === props.activeKey) return true;
      return (item.children ?? []).some(containsActive);
    }

    /** Keys the user explicitly collapsed (overrides the auto set). */
    const userCollapsed = ref<Set<string>>(new Set());

    /** The user's word on a group, from whichever source is authoritative:
     *  `true` opened, `false` collapsed, `undefined` untouched. */
    function userGroupChoice(key: string): boolean | undefined {
      if (providedGroups) return providedGroups.get(key);
      if (userGroups.value.has(key)) return true;
      if (userCollapsed.value.has(key)) return false;
      return undefined;
    }

    /** Move a group fully into the user's word — auto defaults then stop
     *  applying. Lands in the shell's store when there is one. */
    function recordGroupChoice(key: string, expanded: boolean): void {
      if (providedGroups) {
        providedGroups.set(key, expanded);
        return;
      }
      if (expanded) {
        userCollapsed.value.delete(key);
        userGroups.value.add(key);
      } else {
        userGroups.value.delete(key);
        userCollapsed.value.add(key);
      }
    }

    /** ── Group-body disclosure animation (2026-11-20 user direction) ──
     *
     * The children subtree STAYS mount/unmount (every consumer and test
     * depends on a collapsed group not existing in the DOM), so the fold
     * rides Vue's <Transition> hooks instead of a CSS-only technique: on
     * enter the wrapper is measured and grown 0 → content height, on
     * leave it shrinks to 0 and only then unmounts. WAAPI on the wrapper
     * — the same compositor path the rail flight uses — with the theme's
     * own --duration-normal so a retuned theme retunes the fold, and the
     * house motion vetoes (reduced motion / the global animation switch /
     * no WAAPI) degrade to an instant swap rather than a broken frame.
     */
    const foldAnimations = new WeakMap<HTMLElement, Animation>();

    function foldMotionAllowed(): boolean {
      if (typeof document === "undefined" || typeof HTMLElement === "undefined") return false;
      if (document.documentElement.getAttribute("data-css-animations") === "0") return false;
      if (typeof HTMLElement.prototype.animate !== "function") return false;
      return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    }

    /** The theme duration, parsed once per call from the live element. */
    function foldDuration(el: HTMLElement): number {
      const raw = getComputedStyle(el).getPropertyValue("--duration-normal").trim();
      if (!raw) return 200;
      const ms = /^([\d.]+)(ms|s)$/.exec(raw);
      if (!ms) return 200;
      const value = Number.parseFloat(ms[1]);
      return ms[2] === "s" ? value * 1000 : value;
    }

    function foldEnter(el: Element, done: () => void): void {
      const node = el as HTMLElement;
      foldAnimations.get(node)?.cancel();
      if (!foldMotionAllowed()) {
        done();
        return;
      }
      const target = node.scrollHeight;
      if (!target) {
        done();
        return;
      }
      node.style.overflow = "hidden";
      const animation = node.animate(
        [{ height: "0px" }, { height: `${target}px` }],
        {
          duration: foldDuration(node),
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards",
        },
      );
      foldAnimations.set(node, animation);
      animation.onfinish = () => {
        // Hand the height back to layout (auto) so later content changes
        // never get clipped by a stale measured pixel value.
        animation.cancel();
        node.style.height = "";
        node.style.overflow = "";
        foldAnimations.delete(node);
        done();
      };
    }

    function foldLeave(el: Element, done: () => void): void {
      const node = el as HTMLElement;
      foldAnimations.get(node)?.cancel();
      if (!foldMotionAllowed()) {
        done();
        return;
      }
      const from = node.getBoundingClientRect().height;
      node.style.overflow = "hidden";
      const animation = node.animate(
        [{ height: `${from}px` }, { height: "0px" }],
        {
          duration: foldDuration(node),
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards",
        },
      );
      foldAnimations.set(node, animation);
      animation.onfinish = () => {
        animation.cancel();
        node.style.height = "";
        node.style.overflow = "";
        foldAnimations.delete(node);
        done();
      };
    }

    function isGroupExpanded(key: string): boolean {
      const choice = userGroupChoice(key);
      // Table-of-contents mode (defaultExpandGroups): open IS the default
      // state — only an explicit user collapse closes a group, and it
      // stays closed (no auto-resurrection on activeKey/items changes).
      if (props.defaultExpandGroups) return choice !== false;
      if (choice === true) return true;
      if (autoGroups.value.has(key)) return choice !== false;
      return false;
    }

    /** Seed the auto set whenever the active key or items change: groups
     *  the user has not touched yet default open when they contain the
     *  active row (a fresh sidebar shows where you are); touched groups
     *  keep the user's word — auto-expand is a default, never a
     *  resurrection. "Touched" includes the keys in the shell's store, so
     *  a collapsed group stays collapsed in the next generation's mount. */
    watch(
      () => [props.activeKey, props.items] as const,
      () => {
        const actives = new Set(
          props.items
            .filter((it) => isGroup(it) && containsActive(it))
            .map((it) => it.key),
        );
        autoGroups.value = new Set(
          [...actives].filter((k) => userGroupChoice(k) === undefined),
        );
      },
      { immediate: true },
    );

    function toggleGroup(key: string): void {
      const wasExpanded = isGroupExpanded(key);
      // Move the key fully into the user set — auto defaults stop applying.
      autoGroups.value.delete(key);
      recordGroupChoice(key, !wasExpanded);
    }

    /** The ONE depth-indent grammar for expanded-sidebar rows: every row
     *  one level deep or more — LEAF or GROUP TOGGLE alike — shifts its
     *  start edge by a fixed step per level. Depth 0 renders no style so
     *  the mixin's own padding stands. Sharing the formula is the point:
     *  leaf rows and group toggles computed it separately once, and a
     *  nested group toggle sat at its parent's left edge — a three-level
     *  nav tree read as two levels (docs-shell field report, 2026-12-06). */
    function sidebarDepthStyle(depth: number): CSSProperties | undefined {
      return depth > 0
        ? { paddingLeft: `calc(var(--space-12, 12px) + ${16 * depth}px)` }
        : undefined;
    }

    /** The sidebar row's content — check cell, icon, flag, label, badge —
     *  shared verbatim by the plain button row and the lane wrapper's
     *  button, so the two shapes cannot drift apart. */
    function sidebarRowBody(item: HkMenuItem) {
      return [
        // Check column on opt-in rows (checked !== undefined): the
        // same fixed cell grammar the popup rows use, so a sidebar
        // locale/account picker shows its active entry in place.
        // false renders the empty placeholder to keep labels aligned.
        item.checked !== undefined && (
          <span class="hk-menu-check" data-on={item.checked || undefined} aria-hidden="true">
            {item.checked ? <Check size={12} /> : null}
          </span>
        ),
        item.icon && (
          // data-flip-icon: the row key opts this cell into the rail
          // flip's icon flight (useRailIconFlight) — the flight pairs
          // the leaving and entering copies of ONE destination by it.
          <span
            class="hk-menu-item-icon"
            data-flip-icon={item.key}
            data-flip-noscale={item.iconNoScale ? true : undefined}
          >
            {h(item.icon, { size: 16 })}
          </span>
        ),
        item.flag && <span class="hk-menu-flag">{item.flag}</span>,
        <span class="hk-menu-label">{item.label}</span>,
        item.badge && <span class="hk-menu-sidebar-badge">{item.badge}</span>,
      ];
    }

    function renderSidebarRow(item: HkMenuItem, depth: number) {
      const active = item.key === props.activeKey;
      const trailing = rowTrailing(item, depth);
      const select = () => {
        if (item.disabled) return;
        // A root leaf can be clicked while a cascade layer is open (the
        // row is outside that panel, so the panel's release may already
        // have queued a rewind). Abandon every open panel's claim before
        // the action runs, and close the branch layers alongside it.
        abandonOpenPanels();
        emit("select", item.key, item);
        closeSidebarCascade();
      };
      if (trailing.length > 0) {
        // The sidebar's trailing-lane shape (see the `item-trailing` slot
        // doc): the row STAYS a native <button> — its semantics, its
        // data-* state hooks and its keyboard contract are the ones every
        // other sidebar row has — and the lane is its SIBLING inside a
        // layout-only wrapper. Nothing nests inside the button (an
        // interactive element must not), and no ARIA role has to be
        // borrowed: a listitem without a list ancestor, or a role=button
        // whose children ARIA marks presentational, would each cost more
        // than this wrapper does.
        return (
          <div
            key={item.key}
            class="hk-menu-sidebar-lane"
            data-depth={depth || undefined}
            data-active={active || undefined}
          >
            <button
              type="button"
              class="hk-menu-sidebar-row"
              data-depth={depth || undefined}
              data-active={active || undefined}
              data-checked={item.checked || undefined}
              data-danger={item.danger || undefined}
              data-disabled={item.disabled || undefined}
              aria-disabled={item.disabled || undefined}
              style={sidebarDepthStyle(depth)}
              onClick={select}
            >
              {sidebarRowBody(item)}
            </button>
            {trailingLane(trailing)}
          </div>
        );
      }
      return (
        <button
          key={item.key}
          type="button"
          class="hk-menu-sidebar-row"
          data-depth={depth || undefined}
          data-active={active || undefined}
          data-checked={item.checked || undefined}
          data-danger={item.danger || undefined}
          data-disabled={item.disabled || undefined}
          style={sidebarDepthStyle(depth)}
          onClick={select}
        >
          {sidebarRowBody(item)}
        </button>
      );
    }

    /** A cascade-mode sidebar branch row: a normal sidebar row wearing the
     *  branch chevron; activating it opens the secondary layer instead of
     *  folding children inline (see branchMode). */
    function renderSidebarBranchRow(item: HkMenuItem, depth: number) {
      const open = isSidebarBranchOpen(item.key);
      const trailing = rowTrailing(item, depth);
      const setRowRef = (el: unknown) => {
        rowRefs.value[`${depth}:${item.key}`] = el as HTMLElement | null;
      };
      const rowButton = () => (
        <button
          key={item.key}
          type="button"
          class="hk-menu-sidebar-row hk-menu-sidebar-branch-toggle"
          data-depth={depth || undefined}
          data-active={item.key === props.activeKey || undefined}
          data-checked={item.checked || undefined}
          data-danger={item.danger || undefined}
          data-disabled={item.disabled || undefined}
          aria-disabled={item.disabled || undefined}
          aria-haspopup={isMobile.value ? "dialog" : "menu"}
          aria-expanded={open}
          style={sidebarDepthStyle(depth)}
          ref={trailing.length > 0 ? undefined : setRowRef}
          onClick={() => openSidebarBranch(item)}
        >
          {sidebarRowBody(item)}
          <ChevronRight size={14} class="hk-menu-more" />
        </button>
      );
      if (trailing.length > 0) {
        return (
          <div
            key={item.key}
            class="hk-menu-sidebar-lane"
            data-depth={depth || undefined}
            ref={trailing.length > 0 ? setRowRef : undefined}
          >
            {rowButton()}
            {trailingLane(trailing)}
          </div>
        );
      }
      return rowButton();
    }
    function renderSidebarItem(item: HkMenuItem, depth: number) {
      if (!isGroup(item)) return renderSidebarRow(item, depth);
      if (props.branchMode === "cascade") return renderSidebarBranchRow(item, depth);
      // Accordion mode: auto-expanded when containing the active row
      // (fresh mount shows where you are). defaultExpandGroups mode:
      // everything starts open instead. Either way the user's first
      // toggle on a group takes over and sticks.
      const expanded = isGroupExpanded(item.key);
      // A group toggle that carries a lane takes the same sibling shape
      // as a leaf row (see renderSidebarRow): the toggle stays a native
      // <button> — so its aria-expanded keeps meaning — and the lane sits
      // beside it, never toggling the group. No lane → the exact button
      // the group toggle always was.
      const trailing = rowTrailing(item, depth);
      const toggle = () => {
        if (item.disabled) return;
        toggleGroup(item.key);
      };
      const toggleBody = () => [
        // The group toggle's glyph flies too — same key, same
        // pairing (the rail header centers the same group icon).
        // Still conditional: an icon-less group renders no cell
        // here, exactly as before.
        item.icon && (
          <span class="hk-menu-item-icon" data-flip-icon={item.key}
          data-flip-noscale={item.iconNoScale ? true : undefined}
          >
            {h(item.icon, { size: 16 })}
          </span>
        ),
        <span class="hk-menu-label">{item.label}</span>,
        item.badge && <span class="hk-menu-sidebar-badge">{item.badge}</span>,
        <ChevronRight size={14} class="hk-menu-more" />,
      ];
      const toggleButton = () => (
        <button
          type="button"
          class="hk-menu-sidebar-row hk-menu-sidebar-group-toggle"
          data-depth={depth || undefined}
          data-disabled={item.disabled || undefined}
          aria-disabled={item.disabled || undefined}
          aria-expanded={expanded}
          aria-haspopup="true"
          style={sidebarDepthStyle(depth)}
          onClick={toggle}
        >
          {toggleBody()}
        </button>
      );
      return (
        <div key={item.key} class="hk-menu-sidebar-group" data-open={expanded || undefined}>
          {trailing.length > 0 ? (
            <div
              class="hk-menu-sidebar-lane"
              data-depth={depth || undefined}
            >
              {toggleButton()}
              {trailingLane(trailing)}
            </div>
          ) : (
            toggleButton()
          )}
          <Transition name="hk-menu-fold" onEnter={foldEnter} onLeave={foldLeave}>
            {expanded && (
              <div class="hk-menu-sidebar-children">
                {item.children!.map((child) => renderSidebarItem(child, depth + 1))}
              </div>
            )}
          </Transition>
        </div>
      );
    }

    /** Tooltip side for a rail row: the bubble opens toward the CONTENT
     *  side — right of the rail in LTR, left in RTL (HkTooltip clamps at
     *  the viewport, but the opening side should be authored, not
     *  rescued). Render-time read: document dir changes re-render through
     *  the host's locale flow; the fallback is LTR (the common docking). */
    function railTooltipSide(): "left" | "right" {
      return typeof document !== "undefined" && document.documentElement.dir === "rtl"
        ? "left"
        : "right";
    }

    /** The state caret of a rail group header. A DEDICATED class, not
     *  .hk-menu-more: the rail uses two distinct glyphs — ChevronDown
     *  while the group is open, ChevronRight while closed — instead of
     *  the expanded sidebar's single chevron turned by [data-open]; RTL
     *  mirrors it with the same scaleX paint-only convention, and a down
     *  chevron is horizontally symmetric, so the open state needs no
     *  exception. */
    function railCaret(expanded: boolean, size: number): VNode {
      return h(expanded ? ChevronDown : ChevronRight, {
        size,
        class: "hk-menu-rail-caret",
      });
    }

    /** One rail LEAF row: icon-only, centered, label in a tooltip. The
     *  accessible name carries the badge too (the visible dot does not),
     *  and aria-current marks the active destination for good measure —
     *  the visible active state stays data-active. */
    function renderSidebarRailRow(item: HkMenuItem): VNode {
      const active = item.key === props.activeKey;
      const text = item.badge ? `${item.label} (${item.badge})` : item.label;
      return (
        <HkTooltip key={item.key} text={text} placement={railTooltipSide()} delay={0}>
          <button
            type="button"
            class="hk-menu-sidebar-row"
            data-rail
            data-active={active || undefined}
            data-checked={item.checked || undefined}
            data-danger={item.danger || undefined}
            data-disabled={item.disabled || undefined}
            aria-label={text}
            aria-current={active ? "page" : undefined}
            onClick={() => {
              if (item.disabled) return;
              emit("select", item.key, item);
            }}
          >
            {/* Icon-less rows fall back to the label's initial — the rail
                must never strand a destination behind a missing glyph.
                data-flip-icon pairs this cell with the expanded row's
                icon across the density flip (useRailIconFlight). */}
            <span
              class="hk-menu-item-icon"
              data-flip-icon={item.key}
              // A LETTER fallback is a mark, not an illustration: its size is
              // its identity, so the flight must not tween it (2026-11-24).
              data-flip-noscale={item.iconNoScale || !item.icon ? true : undefined}
              data-fallback={item.icon ? undefined : true}
            >
              {item.icon ? h(item.icon, { size: 16 }) : item.label.trim().charAt(0).toUpperCase()}
            </span>
            {item.badge && (
              <span class="hk-menu-sidebar-badge hk-menu-sidebar-badge--dot" aria-hidden="true" />
            )}
          </button>
        </HkTooltip>
      );
    }

    /** One rail GROUP header: a centered row, NEVER a separator (that
     *  flattening stranded every grouped destination in the rail —
     *  2026-10-30 follow-up). The glyph is the group icon, or the
     *  placeholder caret when the group carries none; with an icon in the
     *  glyph cell the state caret parks in the inline-end corner so the
     *  icon column stays rail-centered. Open/closed is isGroupExpanded/
     *  toggleGroup — the SAME state the expanded sidebar reads, so a
     *  group collapsed here is still collapsed after a peek/expand and
     *  vice versa. Open children recurse as rail rows at every depth
     *  (2nd/3rd-level groups included); the rail never indents, it stays
     *  one centered column. */
    function renderSidebarRailGroup(item: HkMenuItem): VNode {
      const expanded = isGroupExpanded(item.key);
      const text = item.badge ? `${item.label} (${item.badge})` : item.label;
      return (
        <div
          key={item.key}
          class="hk-menu-sidebar-group hk-menu-sidebar-rail-group"
          data-open={expanded || undefined}
        >
          <HkTooltip text={text} placement={railTooltipSide()} delay={0}>
            <button
              type="button"
              class="hk-menu-sidebar-row hk-menu-sidebar-group-toggle hk-menu-sidebar-rail-group-toggle"
              data-rail
              data-disabled={item.disabled || undefined}
              aria-expanded={expanded}
              aria-haspopup="true"
              aria-label={text}
              onClick={() => {
                if (item.disabled) return;
                toggleGroup(item.key);
              }}
            >
              {/* The flight pairs the rail header's glyph with the
                  expanded group toggle's icon by the group key. An
                  icon-less group has no expanded cell to pair with, so
                  its placeholder caret simply dissolves — pairing needs
                  both ends, and the flight never invents one. */}
              {/* 2026-11-20 user direction (ERP media rail): the STATE CARET
                  is the rail group button's primary glyph — expandability is
                  what the rail communicates — and the group icon demotes to
                  a small bottom-end corner badge. data-flip-icon rides the
                  corner span so the density flip still pairs icon ↔ icon. */}
              <span
                class="hk-menu-item-icon"
                data-fallback={item.icon ? undefined : true}
              >
                {railCaret(expanded, 16)}
              </span>
              {item.icon && (
                <span
                  class="hk-menu-rail-glyph-corner"
                  data-flip-icon={item.key}
                  data-flip-noscale={item.iconNoScale ? true : undefined}
                >
                  {h(item.icon, { size: 10 })}
                </span>
              )}
              {item.badge && (
                <span
                  class="hk-menu-sidebar-badge hk-menu-sidebar-badge--dot"
                  aria-hidden="true"
                />
              )}
            </button>
          </HkTooltip>
          <Transition name="hk-menu-fold" onEnter={foldEnter} onLeave={foldLeave}>
            {expanded && (
              <div class="hk-menu-sidebar-children hk-menu-sidebar-rail-children">
                {item.children!.map((child) => renderSidebarRailItem(child))}
              </div>
            )}
          </Transition>
        </div>
      );
    }

    /** Rail dispatch at every depth: groups keep their children reachable
     *  recursively, leaves stay one-click destinations. */
    function renderSidebarRailItem(item: HkMenuItem): VNode {
      return isGroup(item) ? renderSidebarRailGroup(item) : renderSidebarRailRow(item);
    }

    function renderSidebar() {
      if (props.collapsed) {
        return (
          <nav class="hk-menu-sidebar" data-collapsed aria-label={props.title || "menu"}>
            {slotWrapper("head", slots.header?.() ?? [])}
            {props.items.map((it) => renderSidebarRailItem(it))}
          </nav>
        );
      }
      return (
        <nav
          class="hk-menu-sidebar"
          aria-label={props.title || "menu"}
          onKeydown={props.branchMode === "cascade" ? onSidebarKeydown : undefined}
        >
          {/* Header slot (identity block, section label, …) above the
              rows — mirrors the popup variant's level-0 header (same
              .hk-menu-slot wrapper), so an account menu renders the same
              grammar whether it pops up on desktop or lives inside a
              drawer on mobile. */}
          {slotWrapper("head", slots.header?.() ?? [])}
          {props.items.map((it) => renderSidebarItem(it, 0))}
        </nav>
      );
    }

    /** Escape from a focused sidebar row (the branch row keeps focus after
     *  a mouse/keyboard activation) closes its open cascade layers; Escape
     *  inside a layer is left to that HkSelectPanel's own surface handler. */
    function onSidebarKeydown(e: KeyboardEvent): void {
      if (e.key !== "Escape") return;
      if (!sidebarCascadeOpen()) return;
      e.preventDefault();
      e.stopPropagation();
      closeSidebarCascade();
    }

    return () => {
      if (props.variant === "sidebar") {
        const nav = renderSidebar();
        if (props.branchMode !== "cascade" || props.collapsed) return nav;
        // Branch layers teleport themselves (HkSelectPanel) — the inline
        // root list stays exactly where it is. On phones the first branch
        // level is the bottom sheet a cascade-mode row opens.
        const layers = isMobile.value ? renderStackSheets() : renderCascadePanels();
        return (
          <>
            {nav}
            {layers}
          </>
        );
      }
      // Stay mounted through the leave window after a close (`lingering`)
      // so every level's HkSelectPanel can play its pop/slide-out —
      // unmounting here would snap the whole cascade shut.
      if (!props.open && !lingering.value) return null;
      // Each level renders through its own HkSelectPanel, which teleports
      // itself to body — desktop popouts / mobile sheet layers alike.
      return isMobile.value ? <>{renderSheets()}</> : <>{renderPanels()}</>;
    };
  },
});
