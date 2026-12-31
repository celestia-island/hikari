import { computed, defineComponent, Fragment, onMounted, provide, ref, watch, type PropType, type SlotsType, type VNode } from "vue";
// Relative module paths, deliberately NOT the package barrel: the barrel
// statically reaches the mermaid wasm graph (src/mermaid/wasmEngine.ts →
// ../wasm/mermaid/…), so every module that imports the barrel presupposes
// the built bindings (the repo's supported entrypoint, `pnpm test`, builds
// them via the pretest hook — a bare `vitest` on a bindings-absent checkout
// is out of contract for the whole tree, master included). Importing the
// siblings directly keeps the SHELL out of that class: it now loads
// wherever its own sources do. The names are the module files' real names:
// HkDrawer.tsx / HkScrollContainer.tsx.
import HkCrossfade from "./HkCrossfade";
import HkDrawer from "./HkDrawer";
import HkEdgeGlow from "./HkEdgeGlow";
import HkScrollContainer from "./HkScrollContainer";
import {
  CONTENT_GUTTER_FORMULA_CSS,
  CONTENT_GUTTER_MIN_PX,
  clampGutter,
  defaultContentPadding,
  formulaGutterPx,
  maxGutterPx,
  readManualGutters,
  writeManualGutters,
  type ContentGutters,
} from "./contentGutter";
import { provideScrollScope } from "../composables/useScrollScope";
import { useBreakpoint } from "../runtime/useBreakpoint";
import { useI18n } from "../i18n/context";
import { useActionBarCenter, useActionBarFooterCenter } from "../composables/useActionBar";
import { useSidebarRail } from "../composables/useSidebarRail";
import { provideMenuGroupState } from "../composables/useMenuGroupState";
import HkSidebarRailSwap from "./HkSidebarRailSwap";
import HkSidebarRailToggle, { isPointerOverRailToggle } from "./HkSidebarRailToggle";
import HkScrollProgressDock, { HK_SCROLL_PROGRESS_ALLOWED } from "./HkScrollProgressDock";

/** CSS-wide keywords. A shorthand rebuilt from one of them is NOT a
 * padding (`inherit 0 inherit` is rejected by every engine, measured in
 * Chromium), so the declaration would be dropped WHOLE and the page
 * would lose the vertical clearance too — worse than not bleeding. */
const CSS_WIDE_KEYWORDS = new Set(["inherit", "initial", "unset", "revert", "revert-layer"]);

/**
 * A scanned padding shorthand: the top-level `sides` plus whether the
 * value ENDED with every function closed and every quote terminated.
 * `balanced: false` means the scan cannot know where the value ends —
 * CSS closes an open function at EOF, so the authored declaration can
 * still be valid while a rewrite of it cannot be.
 */
export interface PaddingSidesScan {
  sides: string[];
  balanced: boolean;
}

/**
 * Scan a CSS padding shorthand into its top-level tracks: split on
 * TOP-LEVEL whitespace, quote- and function-aware, so whitespace inside
 * a function belongs to that value — `calc(1rem + 2px)`,
 * `var(--pad, 1rem)` and a quoted argument are ONE track. A plain
 * `split(/\s+/)` shreds them (`["calc(1rem", "+", "2px)"]`), and the
 * rebuilt shorthand is invalid CSS — a browser drops the whole
 * declaration, taking with it the vertical clearance
 * `contentBleedOnMobile` promises to keep (rounds 2 and 3 of this change
 * hit exactly that; rounds 4 and 5 the escape and EOF variants). The
 * depth counter balances parentheses, so nested functions
 * (`clamp(1rem, min(2vw, 3px), 3px)`) survive; a stray `)` never drives
 * the depth negative. Tabs and newlines are valid CSS separators and
 * split like spaces, and the whitespace around a shorthand yields no
 * empty tracks.
 *
 * Exported for its own unit test: happy-dom cannot round-trip
 * `var()`/`clamp()` values or the hostile inputs below, so the
 * component-level suite cannot observe them.
 */
export function scanPaddingSides(value: string): PaddingSidesScan {
  const sides: string[] = [];
  let current = "";
  let depth = 0;
  let quote = "";
  for (const ch of value) {
    if (quote) {
      current += ch;
      if (ch === quote) quote = "";
      continue;
    }
    if (ch === "\"" || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === "(") depth += 1;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    if (depth === 0 && /\s/.test(ch)) {
      if (current) sides.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  if (current) sides.push(current);
  return { sides, balanced: depth === 0 && quote === "" };
}

/** The tracks of {@link scanPaddingSides} — for callers that only need
 * the split, and for the unit test that pins the splitting rules. */
export function splitPaddingSides(value: string): string[] {
  return scanPaddingSides(value).sides;
}

/**
 * The side-gutter-free form of a padding shorthand: the vertical tracks
 * survive, the horizontal ones become zero (`"1rem 2rem"` -> `"1rem 0
 * 1rem"`). The value is returned VERBATIM — the page keeps its padding
 * and simply does not bleed — whenever the shorthand cannot be rewritten
 * safely. That fallback IS the contract: emitting a declaration a browser
 * drops costs the page ALL FOUR sides, including the vertical clearance
 * this prop exists to keep.
 *
 * Verbatim cases:
 *
 * - an empty / whitespace-only value has nothing to strip;
 * - a LONE CSS-wide keyword cannot be combined per side (`inherit 0
 *   inherit` is not a padding — every engine rejects it);
 * - the value contains a CSS comment, whose text would land in the
 *   rebuilt declaration as a garbage track (`1rem 0 x`, measured in
 *   Chromium: dropped, all four sides lost);
 * - the value contains a backslash: this scanner does not decode CSS
 *   escapes, and an escape can hide a quote, a parenthesis or a whole
 *   keyword (`\69 nherit` IS `inherit` to an engine) — the literal text
 *   is not the value, so no rewrite of it is trustworthy (round 5);
 * - the value ends with a `!important` annotation: the annotation
 *   belongs to the DECLARATION, so a per-side rewrite would either
 *   silently lose the priority (`2rem !important`) or rebuild the
 *   `inherit 0 inherit` every engine rejects (`inherit !important`,
 *   measured in Chromium, round 5);
 * - the scan ends inside an open function or an unterminated quote: CSS
 *   auto-closes a function at EOF, so `"calc(1rem + 2px"` IS a real
 *   padding (measured: all four sides) while its rewrite is not; an
 *   unterminated quote is invalid at both ends, and bailing keeps the
 *   two paths identical (round 5).
 *
 * Known residual (documented, not fixable at string level): a `var()`
 * whose custom property resolves to MORE than one track cannot keep its
 * vertical half — `padding: var(--multi) 0 var(--multi)` is valid at
 * parse time and invalid at computed-value time, and all four sides
 * collapse. No consumer passes a multi-track custom property today.
 */
export function mobileSideGutterFree(value: string): string {
  if (value.includes("/*") || value.includes("\\")) return value;
  // `!important` is an annotation on the DECLARATION, not a track — it
  // cannot ride a per-side rewrite: `2rem !important` would silently lose
  // its priority, and `inherit !important` would rebuild into the
  // `inherit 0 inherit` every engine drops (measured in Chromium, round
  // 5). Bail out and let the authored padding stand.
  if (/!\s*important\s*$/i.test(value)) return value;
  const { sides, balanced } = scanPaddingSides(value);
  if (!balanced) return value;
  if (sides.length === 0) return value;
  if (sides.length === 1 && CSS_WIDE_KEYWORDS.has(sides[0].toLowerCase())) return value;
  const [top, , bottom] = sides;
  return `${top} 0 ${bottom ?? top}`;
}

/**
 * HkFaceShell — the generalized face shell (2026-10-29, extracted from
 * HkAdminShell): the ONE frame every app face hangs its chrome on —
 * an optional header row, an optional sidebar with its mobile drawer,
 * the content host, the fixed status-bar band, and the overlays slot.
 *
 * HkAdminShell is this shell's ADMIN face: it composes HkFaceShell in
 * document mode and adds its own action-bar provide (the legacy channel
 * some hosts still read through the header slot's `actions` param).
 * Hosts that own their action bar — or their whole content lifecycle —
 * consume HkFaceShell directly, so the shell carries NO action-bar
 * provider of its own: whoever provides, provides closest to the pages.
 *
 * The content host has TWO modes (`contentMode`):
 *
 * - `document` (default) — the console shape HkAdminShell has always
 *   rendered: one persistent `HScrollContainer` viewport, the
 *   `contentPadding` inner wrapper (box-shadows never clipped), the
 *   `contentKey` crossfade, and the `contentBleedOnMobile` phone-gutter
 *   drop. `contentPadding` / `contentBleedOnMobile` apply ONLY here.
 *
 * - `stage` — the canvas shape: NO scroll container and NO padding
 *   wrapper; the content slot renders directly under the shell's main
 *   region and owns its scrolling, its canvases and its floating
 *   layers (the chat face's desktop surfaces, industrial boards, 3D
 *   scenes). A stage face must not be wrapped in the document viewport
 *   — that is the whole reason the mode exists. `contentKey` remains
 *   honored for faces that want the library's keyed crossfade anyway.
 *
 * Everything else — the header slot's scoped params (minus the admin
 * `actions` param), the sidebar + drawer split, the `userPanel` drawer
 * footer, the fixed footer band and its injection-driven height
 * reservation, the overlays slot — behaves identically in both modes.
 */
/**
 * Scoped payload of the `header` slot — the exact object every render site
 * passes (known-live-issues L39: consumers hand-copied subsets of this shape
 * as local interfaces; the export makes the contract single-sourced).
 */
export interface HkFaceShellHeaderSlot {
  /** Viewport at or above `mobileBreakpoint` (the desktop layout). */
  isDesktop: boolean;
  /** True on the mobile layout — the hamburger button should render. */
  showHamburger: boolean;
  /** True below `mobileBreakpoint` — the drawer is the only nav surface. */
  compact: boolean;
  /** Toggles the mobile hamburger drawer. */
  onHamburger: () => void;
  /** Opens the mobile nav drawer directly (e.g. the avatar's drawer mode). */
  onOpenDrawer: () => void;
  /**
   * The CENTRE header zone (2026-11-23): the enclosing action bar's centre
   * renderer, so a host renders `HkAdminHeader`'s `center` slot without
   * reaching for `useActionBar()` itself — the page registered it, the
   * layout delivers it. `undefined` when nothing provides a bar above this
   * shell (a face that owns its own chrome keeps the field absent rather
   * than mounting an always-empty centre wrapper).
   *
   * Kept a renderer, never VNodes: the read of the bar's `center.value`
   * then happens in the CONSUMER's render effect, so a page that registers
   * (or drops) its centre group repaints the header that renders it.
   */
  center?: () => VNode[];
  /**
   * The RIGHT cluster — the page action bar: the VNodes of every action the
   * mounted pages registered (`useActionBar().setActions`), already in slot
   * order, for the header to render as its top-right group. `HkAdminHeader`
   * takes this list verbatim as its `actions` prop.
   *
   * Supplied by the shell that PROVIDES the bar — `HkAdminShell`, which
   * owns one and re-reads it on each of its own renders, so a page's
   * registration repaints the header that shows it. A bare `HkFaceShell`
   * provides no bar and leaves the field ABSENT: a face whose host owns its
   * chrome reads its own bar instead. A consumer therefore relays it as
   * `actions ?? []`, and the optionality is the type-level mirror of the
   * runtime pins in HkFaceShell.test.tsx ("actions" present under
   * HkAdminShell, absent under HkFaceShell).
   */
  actions?: VNode[];
}

/**
 * Scoped payload of the `sidebar` slot. Desktop renders it twice — expanded
 * panel and (opt-in) the icon-rail hover peek; mobile renders a third copy
 * inside the drawer. `peeking` is only set on the rail peek copy, `inDrawer`
 * only on the mobile drawer copy; both stay optional so one body serves all.
 */
export interface HkFaceShellSidebarSlot {
  /** The icon-rail dress (true only on the collapsed rail outside a peek). */
  collapsed: boolean;
  /** Call after any in-sidebar navigation so the mobile drawer closes. */
  onNavigate: () => void;
  /** True while the collapsed rail shows its hover-peek overlay (desktop). */
  peeking?: boolean;
  /** Set on the mobile drawer copy: the slot should fill its full width. */
  inDrawer?: boolean;
}

/** Scoped payload of the `userPanel` slot (the drawer footer). */
export interface HkFaceShellUserPanelSlot {
  /** Call after any in-panel navigation so the mobile drawer closes. */
  onNavigate: () => void;
}

/** Scoped payload of the `footer` slot. */
export interface HkFaceShellFooterSlot {
  /** The footer CENTRE band's renderer: the page-level subject switcher a
   *  mounted view registered through `useActionBar().setFooterCenter`
   *  (a dropdown over the page's own subjects — "which group am I editing",
   *  "which module am I in"). ABSENT when nothing registered one, so a face
   *  with no switcher does not mount an empty centre wrapper. */
  centre?: () => VNode[];
}

/**
 * The shell's whole slot surface, in `SlotsType` form so a host can type its
 * own wrapper with `slots: Object as HkFaceShellSlots` and get per-slot
 * param checking for free. `content` / `overlays` take no params; `footer`
 * receives the shell's footer-centre payload ({@link HkFaceShellFooterSlot}) —
 * a zero-argument footer function is still assignable and ignores it.
 */
export type HkFaceShellSlots = SlotsType<{
  header?: (params: HkFaceShellHeaderSlot) => VNode[];
  /**
   * The header sub-row: a host-owned band rendered directly under the
   * header and ABOVE the document scroll viewport. It is the "which scope
   * am I in" line — the console's active-platform strip is its first
   * consumer — and it is deliberately NOT inside the header slot: the
   * header's three-zone grid (avatar | centre group | actions) has no free
   * row, and a host-owned title there would compete with the page-owned
   * centre group for the same track.
   *
   * Geometry: no wrapper box of the shell's own — the slot's VNodes are
   * the band's boxes, so a slot that renders nothing reserves nothing.
   * The band does not scroll (it sits above the viewport), so it stays put
   * while the page scrolls, and it never takes part in the content padding
   * contract: the page body below keeps its gutters exactly as before.
   */
  headerExtra?: () => VNode[];
  sidebar?: (params: HkFaceShellSidebarSlot) => VNode[];
  userPanel?: (params: HkFaceShellUserPanelSlot) => VNode[];
  content?: () => VNode[];
  footer?: (params: HkFaceShellFooterSlot) => VNode[];
  overlays?: () => VNode[];
}>;

export const HkFaceShell = defineComponent({
  name: "HkFaceShell",
  slots: Object as HkFaceShellSlots,
  props: {
    sidebarCollapsed: { type: Boolean, default: false },
    sidebarWidth: { type: String, default: "224px" },
    /** OPT-IN icon-rail capability for the desktop sidebar (2026-10-30):
     *  mounts the hover-reveal circular chevron toggle STRADDLING the
     *  sidebar's content-facing border (its center on the border line,
     *  half the circle over the content), lets a click collapse the
     *  sidebar to a one-icon rail, and — while collapsed — opens a
     *  hover-peek drawer that slides the full sidebar OVER the content as
     *  an overlay (the layout keeps the rail width; the content area never
     *  shifts).
     *
     *  Two behaviors ride the same opt-in: a pointer resting on the toggle
     *  SUPPRESSES the peek dwell (it sits on the rail's hover surface and
     *  would otherwise open the drawer out from under the cursor), and a
     *  rail -> expanded flip PINNS the panel at its final width for the
     *  transition window, so only the content area animates instead of the
     *  sidebar re-sliding. Timing lives in useSidebarRail (dwell, grace,
     *  suppression, Escape, pinning); geometry in HkSidebarRail.scss
     *  (.hk-sidebar-rail-host/-panel/-clip/-toggle).
     *  False (default) renders the sidebar exactly as before. Below
     *  mobileBreakpoint nothing changes — the mobile drawer stays the
     *  only nav surface. */
    sidebarCollapsible: { type: Boolean, default: false },
    /** Layout width of the icon rail (the one-icon column). Default 56px,
     *  the rail width HkSidebar's collapsed mode has always used. */
    sidebarCollapsedWidth: { type: String, default: "56px" },
    /** Rail state channel, `v-model:sidebar-rail-style`: "expanded" (the
     *  default) or "rail". The library itself NEVER persists this — the
     *  collapse is session-only by design; a host that wants persistence
     *  (or a shared store) binds the channel and stores the value
     *  itself. */
    sidebarRailStyle: {
      type: String as PropType<"expanded" | "rail">,
      default: "expanded",
    },
    /** Hover dwell on the rail before the peek drawer opens, ms. */
    sidebarPeekDelay: { type: Number, default: 400 },
    /** Grace after pointerleave before the peek drawer closes, ms — a
     *  diagonal pointer move within the window does not flicker it shut. */
    sidebarPeekGrace: { type: Number, default: 150 },
    /** Viewport width at which the desktop layout takes over (below it
     *  the nav collapses into the mobile drawer). Defaults to the shared
     *  1024px "lg" breakpoint; lower it (e.g. 768) for tablet-friendly
     *  faces that keep the sidebar at md widths. */
    mobileBreakpoint: { type: Number, default: 1024 },
    /** Height reserved under the scroll body for a fixed status-bar
     *  band. INJECTION-DRIVEN (2026-10-24): the reservation tracks
     *  whether the shell actually renders a status bar — a filled
     *  `footer` slot (the shell's own fixed `.s-status-bar`) reserves
     *  `var(--s-footer-height)` by default, and with NO footer slot
     *  nothing is reserved (`0px`). The old unconditional default
     *  reserved the band on every host, leaving a dead 3rem blank under
     *  faces that never mount a status bar. Hosts that pin their OWN
     *  fixed bar outside the shell opt back in by passing an explicit
     *  value (e.g. `"var(--s-footer-height)"`). */
    footerHeight: { type: String, default: undefined },
    /**
     * Accessible name for the mobile nav drawer — NOT a visible title.
     * The drawer renders `headerless` (2026-12-06 user ruling: the
     * heading row is redundant on a phone, where tapping outside closes
     * the drawer), so `navTitle` survives only as the panel's
     * `aria-label` and the modal-stack breadcrumb label; `undefined`
     * falls back to the i18n default label.
     */
    navTitle: { type: String, default: undefined },
    /** Extra class for the mobile nav drawer's panel — a scoping hook for
     *  consumer chrome (theme/surface overrides). It is NOT a padding
     *  lever any more: the shell zeroes the drawer body's padding itself
     *  so the nav panel fills the drawer (see the HkDrawer call below), so
     *  nav rows and the `userPanel` footer already share one left edge. */
    drawerPanelClass: { type: String, default: undefined },
    /** Content host mode (see the component doc): `document` wraps the
     *  content in the shell's scroll viewport + padding wrapper;
     *  `stage` renders the content bare — the face owns scrolling,
     *  canvases and floating layers. */
    contentMode: { type: String as PropType<"document" | "stage">, default: "document" },
    /** Scroll-progress DOCK master switch (2026-11-09): the shell-level
     *  on/off lever for every HkScrollProgressDock in the face —
     *  provided to the subtree as `HK_SCROLL_PROGRESS_ALLOWED`, so a
     *  `false` here turns a page's own dock lazy too (the shell >
     *  page-level `progressDock` > the dock's own `disabled`). While on
     *  (the default), the shell ALSO mounts its own fallback dock
     *  around the document content: unmigrated pages and bare lists
     *  still float the pill with zero per-page work; a standard page's
     *  own dock nests INSIDE the fallback and is the side that stands
     *  down (the nested-dock rule serves the outermost enabled dock —
     *  one pill, never two). Lists register themselves (HkTable /
     *  HkCardList / HkAdminTablePage do it built-in). Pass `false` to
     *  run the face bare. */
    scrollProgress: { type: Boolean, default: true },
    /** Content-area padding (inside the scroll viewport). Document mode
     *  only — a stage face owns its own geometry. Padding is applied to
     *  an inner wrapper rather than the scroll container so card
     *  box-shadows are never clipped at the viewport edges. Applied
     *  verbatim at every width unless the page opts into
     *  `contentBleedOnMobile`.
     *
     *  UNSET (the default, 2026-12-28 user direction) the shell renders
     *  its own responsive geometry: 1.5rem of vertical clearance and the
     *  responsive content gutter on both sides —
     *  `clamp(16px, 4vw, 128px)`, small on a phone, up to 128px on a
     *  wall screen — which the operator can drag from either edge, both
     *  sides moving together (see
     *  `contentPaddingAdjustable`). A shell that passes an explicit
     *  padding keeps it verbatim and never mounts the drag rails: an
     *  explicit padding is the host's geometry verdict (the auth funnel,
     *  a canvas-only face). */
    contentPadding: { type: String, default: undefined },
    /** The responsive content gutter is drag-adjustable (2026-12-28 user
     *  direction; one shared width since 2026-12-30): each content edge
     *  carries a rail the operator drags to set ONE shared manual width
     *  for THIS device — both gutters move together — clamped live into
     *  `[16px, min(128px, 10vw)]` so a value saved on a wide screen
     *  shrinks as the viewport narrows, persisted as that single value
     *  in the theme storage, and reset to the formula by a double-click
     *  on either rail. Hovering, keyboard-focus-visible on, or dragging
     *  EITHER rail lights the mirrored pair together — both rails'
     *  handles and both shared `HkEdgeGlow` painters — and a drag moves
     *  both content edges in step. Takes effect ONLY when
     *  `contentPadding` is unset and the face is a desktop document —
     *  an explicit padding wins, phones keep the formula's 16px floor
     *  with no rails, and a stage face owns its own geometry entirely.
     *  Default on. */
    contentPaddingAdjustable: { type: Boolean, default: true },
    /** Identity of the content page on stage (task-4, 2026-10-24):
     *  pass the current view/route key and the content area swaps pages
     *  through the family crossfade — the library owns the page-slot
     *  mechanism instead of every host hand-wrapping it. Omitted (or
     *  null) renders the slot bare: canvas-like hosts that mount one
     *  persistent stage opt out. Honored in BOTH content modes. */
    contentKey: { type: [String, Number] as PropType<string | number | null>, default: null },
    /** Whether the content on screen is a CANVAS — a 2D board or the 3D
     *  scene — that must span the full phone width. Document mode only
     *  (a stage face IS the canvas; there is no gutter to drop).
     *  OPT-IN, declared by the page that renders the canvas
     *  (2026-10-04 user direction: the side-gutter drop is a PER-PAGE
     *  declaration, never a shell-wide rule — an ordinary page keeps
     *  its side gutters on phones).
     *
     *  When true, below `mobileBreakpoint` the horizontal half of
     *  `contentPadding` is dropped while the vertical clearance
     *  survives; desktop is never affected and the verbatim padding is
     *  restored when the viewport crosses back above the breakpoint.
     *  A `contentPadding` that cannot be rewritten per side (empty, a
     *  lone CSS-wide keyword, or a value this scanner cannot trust: one
     *  carrying a CSS comment or a backslash escape, one ending in a
     *  `!important` annotation, or one whose functions/quotes never
     *  close) falls back to the verbatim value — see
     *  `mobileSideGutterFree`; the page then keeps its gutters instead
     *  of risking a declaration a browser would drop whole.
     *  Default false: the padding reads the same at every width. */
    contentBleedOnMobile: { type: Boolean, default: false },
  },
  emits: {
    "update:sidebarRailStyle": (v: string) => true,
  },
  setup(props, { slots, emit }) {
    const { t } = useI18n();
    const { width: viewportWidth } = useBreakpoint();
    // ── the composed view's scroll scope (document mode only) ──────────
    // The shell root hosts the scope's capture-phase arbiter, the shell's
    // content viewport registers as the scope's "primary" (through the
    // HkScrollContainer `scopeRole` prop → the overlay engine's attach),
    // and every HkSidebar body under the shell registers "panel" — so a
    // wheel intent over a sidebar scrolls the sidebar FIRST and hands its
    // residual on to the content viewport within the same event once the
    // sidebar runs out of range in that direction; a sidebar already at its
    // edge hands the whole gesture to the viewport (the 2026-12-28
    // pointer-surface-first ruling, superseding the primary-first rule).
    // Stage mode provides NOTHING: its faces own their scrolling and no
    // arbiter may second-guess it. The arbiter itself lives on the shell
    // root element (this div is stable across renders, so the install
    // follows the ref).
    const shellHostRef = ref<HTMLElement>();
    if (props.contentMode !== "stage") {
      provideScrollScope({
        id: "hk-face-shell",
        root: () => shellHostRef.value ?? null,
      });
    }
    // SSR-BLIND BREAKPOINT (2026-11-24 user report, phone screenshot): the
    // server has no viewport, so it rendered the DESKTOP layout while a
    // phone's first client pass wanted the drawer. The structures differ
    // (inline aside vs HkDrawer), Vue reports a hydration mismatch and keeps
    // the SERVER DOM — so the phone kept a 248px inline sidebar squeezing
    // the content to one word per line, and the drawer never appeared. This
    // is the same root as hikari#1531.
    //
    // The gate makes both first passes identical (desktop, what SSR emits)
    // and lets the viewport answer AFTER mount — the family's established
    // pattern for viewport-derived values (`useChromeActionSize` in
    // HkFilterTrigger, the family's own `mounted`-guarded chrome size).
    // Pre-mount the squeezed inline sidebar is kept off a phone's screen by
    // CSS (see the media rule in HkSidebarRail.scss), so the flash the gate
    // would otherwise cost never reaches the user. That CSS keys on
    // `[data-shell-booting]` — the marker below — so it can NEVER outlive
    // the pre-mount window and fight a host whose `mobileBreakpoint` is
    // narrower than the stylesheet's breakpoint.
    const mounted = ref(false);
    onMounted(() => {
      mounted.value = true;
    });
    const isDesktop = computed(
      () => !mounted.value || viewportWidth.value >= props.mobileBreakpoint,
    );

    // ── responsive, drag-adjustable content gutters (2026-12-28; one shared
    // width since 2026-12-30) ───────────────────────────────────────────
    // A shell that did not override `contentPadding` renders the
    // responsive formula (clamp(16px, 4vw, 128px)) on both sides and
    // mounts a drag rail on each content edge: dragging EITHER rail sets
    // ONE manual width for THIS device (clamped to [16px, min(128px, 10vw)],
    // the user's ceiling) and BOTH sides move together — the content stays
    // symmetric instead of shifting when one side changes. The shared width
    // is persisted in the theme storage; a double-click returns both sides
    // to the formula. Hovering, keyboard-focusing or dragging EITHER rail
    // lights the mirrored pair: both rails' handles and both HkEdgeGlow
    // strips brighten together (2026-12-31 user direction), and the drag
    // moves both content edges in step because both rails and glow strips
    // ride the same two custom properties from one writer.
    const adjustableGutters = computed(
      () =>
        props.contentPadding === undefined &&
        props.contentPaddingAdjustable &&
        props.contentMode === "document",
    );
    /** The manual shared width for THIS device. Hydrated ONCE per
     *  activated session: at mount for a shell that starts adjustable,
     *  or on the flip that ACTIVATES the gutters (a host that mounts a
     *  stage face and flips it to document mid-session — chest
     *  AdminLayout does exactly that) hydrates then, so a late
     *  activation never misses the device's saved width. */
    const manualGutters = ref<ContentGutters>({});
    /** The saved values are folded in for this activation. */
    const gutterHydrated = ref(false);
    /** The side under an active pointer drag, its live px value (which
     *  drives BOTH gutters) and the pointer that owns it. */
    const draggingGutter = ref<"left" | "right" | null>(null);
    const liveGutterPx = ref<number | null>(null);
    const dragPointerId = ref<number | null>(null);
    /** Whether the active drag has MOVED since its pointerdown: a
     *  release without a move (a plain click on the rail, a cancelled
     *  pointer) is not a resize and commits nothing. */
    let movedSinceDown = false;
    /** The side whose rail the pointer rests on (the faint edge glow). */
    const hoverGutter = ref<"left" | "right" | null>(null);
    /** The side whose rail holds keyboard focus-visible (the edge glow).
     *  A pointer click that merely focuses the rail does NOT set this:
     *  the focus handler requires :focus-visible, so mouse interaction
     *  keeps its hover/drag lighting only. */
    const focusGutter = ref<"left" | "right" | null>(null);
    const mainHostRef = ref<HTMLElement>();
    const hydrateGutters = () => {
      if (gutterHydrated.value) return;
      gutterHydrated.value = true;
      manualGutters.value = readManualGutters();
    };
    /** Disarm an in-flight drag and the hover glow: the chrome is going
     *  away (the viewport crossed the breakpoint, or the host flipped the
     *  face out of the adjustable document shape) and stale live state
     *  must not survive into the next activation. */
    const disarmGutters = () => {
      draggingGutter.value = null;
      liveGutterPx.value = null;
      dragPointerId.value = null;
      movedSinceDown = false;
      hoverGutter.value = null;
      focusGutter.value = null;
    };
    onMounted(() => {
      if (!adjustableGutters.value) return;
      hydrateGutters();
    });
    watch(adjustableGutters, (on) => {
      if (on) hydrateGutters();
      else disarmGutters();
    });
    /** The resolved px shared by both sides: the live drag value, the
     *  manual width clamped against THIS viewport, or null = the formula. */
    const resolvedGutterPx = (): number | null => {
      // The live value re-clamps against THIS viewport on every read: a
      // drag set at 2000px must not publish 120px after a resize to 1060
      // (still desktop) — the var, the aria readout and the commit all
      // resolve through here.
      if (draggingGutter.value !== null && liveGutterPx.value != null)
        return clampGutter(liveGutterPx.value, viewportWidth.value);
      const manual = manualGutters.value.width;
      return manual === undefined ? null : clampGutter(manual, viewportWidth.value);
    };
    const gutterCss = (): string => {
      const px = resolvedGutterPx();
      return px === null ? CONTENT_GUTTER_FORMULA_CSS : px + "px";
    };
    /** The two custom properties ride the MAIN region — not the padded
     *  wrapper — so the drag rails, the glow strips and the wrapper's
     *  padding all resolve the same shared value from one writer. Both
     *  properties are published from the same width: a drag on either
     *  side moves the two gutters together. */
    const mainGutterStyle = computed(() => {
      if (!adjustableGutters.value || !isDesktop.value) return undefined;
      const css = gutterCss();
      return {
        "--s-content-gutter-l": css,
        "--s-content-gutter-r": css,
      };
    });
    /** Whether the mirrored gutter pair is lit: ANY activity on either
     *  side — a pointer drag, a rail hover or keyboard focus-visible —
     *  lights BOTH rails' handles and BOTH glow strips. The marker is
     *  boolean and shared (the sheet reads data-lit, not the source), so
     *  the opposite side can never stay dark while its twin is lit. */
    const litGutter = computed(
      () =>
        draggingGutter.value !== null ||
        hoverGutter.value !== null ||
        focusGutter.value !== null,
    );
    const gutterAriaMax = computed(() => Math.round(maxGutterPx(viewportWidth.value)));

    function onGutterPointerdown(side: "left" | "right", e: PointerEvent) {
      if (e.button !== 0 || !mainHostRef.value) return;
      // One drag at a time: a second pointer must not steal the state of
      // the first (its release would end a drag it never owned).
      if (draggingGutter.value !== null) return;
      const rect = mainHostRef.value.getBoundingClientRect();
      // Capture routes every later pointermove to the rail even when the
      // pointer leaves the strip — a progressive enhancement, not a
      // precondition: engines without it (happy-dom's tests, old WebViews)
      // still drag while the pointer stays on the rail, which is what the
      // tests exercise.
      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        /* no capture support: the on-rail drag still works */
      }
      draggingGutter.value = side;
      dragPointerId.value = typeof e.pointerId === "number" ? e.pointerId : null;
      movedSinceDown = false;
      liveGutterPx.value = clampGutter(
        side === "left" ? e.clientX - rect.left : rect.right - e.clientX,
        viewportWidth.value,
      );
      e.preventDefault();
    }
    function onGutterPointermove(side: "left" | "right", e: PointerEvent) {
      if (draggingGutter.value !== side || !mainHostRef.value) return;
      // THE OWNER COMES FIRST: a second pointer (a hovering pen, a
      // resting mouse) emits buttons-less moves over the rail — they
      // must neither resize nor END the owner's drag.
      if (dragPointerId.value !== null && e.pointerId !== dragPointerId.value) return;
      // A release that lands OFF the rail (capture lost, OS gesture) is
      // only observable as an owner move with no button held: end the
      // drag instead of resizing from what is now just a hover.
      if (typeof e.buttons === "number" && (e.buttons & 1) === 0) {
        endGutterDrag(side, e);
        return;
      }
      const rect = mainHostRef.value.getBoundingClientRect();
      movedSinceDown = true;
      liveGutterPx.value = clampGutter(
        side === "left" ? e.clientX - rect.left : rect.right - e.clientX,
        viewportWidth.value,
      );
    }
    /** Commit the dragged shared width (persisted for this device) and
     *  release the drag. A release without a MOVE (a plain click on
     *  the rail, a pointercancel before the first move) writes nothing:
     *  the commit is gated on movedSinceDown and resolves through the
     *  clamped read, so it always agrees with what the operator saw. */
    function endGutterDrag(side: "left" | "right", e?: PointerEvent) {
      if (draggingGutter.value !== side) return;
      // Only the owning pointer's release ends the drag; a call without
      // an event (there are none today) always runs — the disarm paths
      // clear the state directly instead of calling this.
      if (
        e &&
        dragPointerId.value !== null &&
        typeof e.pointerId === "number" &&
        e.pointerId !== dragPointerId.value
      )
        return;
      // Commit through the clamped read: a live value seeded at one
      // viewport width must not outlive a mid-drag resize as an
      // out-of-band stored payload (the var and the aria readout already
      // resolve clamped — the commit now agrees with them).
      const px = resolvedGutterPx();
      if (movedSinceDown && px !== null) {
        manualGutters.value = { width: px };
        writeManualGutters(manualGutters.value);
      }
      draggingGutter.value = null;
      liveGutterPx.value = null;
      dragPointerId.value = null;
      movedSinceDown = false;
    }
    /** Double-click on either rail resets the shared width to the
     *  responsive formula and drops the stored value. */
    function resetGutter() {
      if (manualGutters.value.width === undefined) return;
      manualGutters.value = {};
      writeManualGutters({});
    }
    /** Keyboard resize on the focused rail (the rail is a separator).
     *  The rail MOVES with the shared value: ArrowRight on the LEFT rail
     *  widens both gutters, ArrowRight on the RIGHT rail narrows both —
     *  the drag metaphor, per rail. Shift steps by 16 instead of 8. */
    function onGutterKeydown(side: "left" | "right", e: KeyboardEvent) {
      // Delete/Backspace reset the shared width to the responsive formula
      // (drops the stored value) — the keyboard twin of the double-click, so a
      // keyboard-only operator can always leave the manual override.
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        resetGutter();
        return;
      }
      // Only the two arrows are resize intents — and the side decides the
      // direction (the rail MOVES with the value). Guard on the arrow FIRST:
      // a compound `widen === …` pair reads true for BOTH widen and narrow
      // on any non-arrow key (the End-key variant the behavior suite
      // caught), which would let PageUp-style keys resize the gutter.
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const step = e.shiftKey ? 16 : 8;
      const widen = (side === "left") === (e.key === "ArrowRight");
      e.preventDefault();
      const current = resolvedGutterPx() ?? formulaGutterPx(viewportWidth.value);
      const next = clampGutter(current + (widen ? step : -step), viewportWidth.value);
      manualGutters.value = { width: next };
      writeManualGutters(manualGutters.value);
    }
    /** Keyboard focus-visible on either rail lights the mirrored pair too
     *  (2026-12-31 user direction). Only :focus-visible counts: a rail
     *  that a pointer click merely focused must not keep the pair lit
     *  after the pointer leaves (hover/drag already cover that gesture).
     *  Engines that cannot evaluate :focus-visible keep the CSS fallback
     *  lighting the focused handle without the mirrored state. */
    function onGutterFocus(side: "left" | "right", e: FocusEvent) {
      const el = e.currentTarget as HTMLElement | null;
      if (!el || typeof el.matches !== "function") return;
      try {
        if (el.matches(":focus-visible")) focusGutter.value = side;
      } catch {
        /* no :focus-visible selector support: no JS focus state */
      }
    }
    function onGutterBlur(side: "left" | "right") {
      if (focusGutter.value === side) focusGutter.value = null;
    }
    // Crossing under the breakpoint unmounts the rails — an in-flight
    // drag must not survive into the drawer layout (the peek precedent:
    // a state that belongs to the desktop layout dies with it).
    watch(isDesktop, (desktop) => {
      if (!desktop) disarmGutters();
    });
    const sidebarOpen = ref(false);
    /** The mobile drawer instance — reached for `abandonBackGuard()` when
     *  a drawer row starts a navigation (see `navigateFromDrawer`). */
    const drawerRef = ref<{ abandonBackGuard: () => void } | null>(null);
    // ── the header's CENTRE channel, read from the bar above ─────────
    // This shell provides NO bar of its own (whoever provides, provides
    // closest to the pages — see the component doc), so the read is an
    // inject of the nearest one: HkAdminShell's in the admin face, a
    // host's own in a bespoke one. `undefined` when there is none, which
    // keeps the slot field absent instead of always-empty. Resolved once,
    // at setup: the renderer it returns closes over the bar's ref, so the
    // registration stays live without re-injecting on every render.
    const actionBarCenter = useActionBarCenter();
    // The footer twin: a page-level subject switcher lands in the footer's
    // centre band instead of a list above the content it re-renders.
    const footerCentre = useActionBarFooterCenter();

    // ── sidebar menu GROUP fold, stable across the rail crossfade ─────
    // The rail swap mounts each density as a FRESH generation, so an
    // HkMenu in the sidebar slot is a new instance per generation and its
    // instance-local group fold would be lost on every flip (a group
    // collapsed in the rail came back expanded after a peek/expand —
    // known-live-issues #43). Providing the fold store HERE — one level
    // above the swap — makes every generation inject the SAME instance,
    // so the user's word survives the remounts without a new prop and
    // without any host-side change. Unconditional: the store is inert
    // until an HkMenu reads it, and the mobile drawer's slot must see the
    // same one as the desktop sidebar.
    provideMenuGroupState();

    // ── scroll-progress dock master switch ───────────────────────────
    // The `scrollProgress` prop is now the FACE-LEVEL lever over every
    // dock in the subtree (see the prop doc): provided once, statically
    // — hosts pass it statically, the HkScrollContainer prop precedent.
    provide(HK_SCROLL_PROGRESS_ALLOWED, props.scrollProgress);

    // ── desktop icon rail + hover peek (sidebarCollapsible) ──────────
    // SEMI-CONTROLLED rail state: a local session-only ref is the live
    // state, so the toggle works with NO channel bound at all (the
    // session-only default); a host that binds v-model:sidebar-rail-style
    // hears every flip through update:sidebarRailStyle and its prop then
    // wins on the way back in (the watch below). Same shape as
    // HkSidebar's collapsed handling.
    const railCollapsedLocal = ref(props.sidebarRailStyle === "rail");
    watch(
      () => props.sidebarRailStyle,
      (v) => {
        railCollapsedLocal.value = v === "rail";
      },
    );
    const railCollapsed = computed({
      get: () => railCollapsedLocal.value,
      set: (v: boolean) => {
        railCollapsedLocal.value = v;
        emit("update:sidebarRailStyle", v ? "rail" : "expanded");
      },
    });
    // The host REGION element (the rail <aside>) — the machine uses it to
    // tell a real pointerleave from DOM churn during the peek/width
    // transitions.
    const railHostRef = ref<HTMLElement>();
    const rail = useSidebarRail({
      collapsed: railCollapsed,
      peekDelay: () => props.sidebarPeekDelay,
      peekGrace: () => props.sidebarPeekGrace,
      host: () => railHostRef.value,
    });
    const railActive = computed(() => props.sidebarCollapsible && railCollapsed.value);
    // The LAYOUT width — the core contract of the peek: rail width while
    // collapsed OR peeking (the peek overlays; it never reflows content),
    // full width while expanded.
    const hostSidebarWidth = computed(() =>
      railActive.value ? props.sidebarCollapsedWidth : props.sidebarWidth,
    );
    // The PANEL width — full while expanded or peeking (the slide-out
    // lever), rail width otherwise.
    const peekPanelWidth = computed(() =>
      railActive.value && !rail.peeking.value ? props.sidebarCollapsedWidth : props.sidebarWidth,
    );
    // Crossing under the breakpoint unmounts the desktop sidebar — the
    // peek must not survive into the mobile drawer era (or reappear when
    // the viewport grows back).
    watch(isDesktop, (desktop) => {
      if (!desktop) rail.closePeek();
    });

    /** Nav rows close the mobile drawer (their existing onNavigate
     *  contract) AND an open peek — mirroring the drawer's
     *  navigate-and-dismiss behavior on desktop hover. */
    const onSidebarNavigate = () => {
      rail.closePeek();
      closeSidebar();
    };

    const onSidebarHostKeydown = (e: KeyboardEvent) => {
      if (rail.onKeydown(e)) e.stopPropagation();
    };

    /** A pointer parked on the toggle must NOT arm the peek dwell — the
     *  toggle straddles the rail's hover surface, so the drawer would open
     *  under the resting cursor and jump the button away from it (the
     *  reported twitch). Containment is GEOMETRIC: before the reveal the
     *  toggle is opacity:0 / pointer-events:none, so event.target cannot
     *  report it.
     *
     *  ENTER evaluates it too, and BEFORE the arm: a pointer that crosses
     *  the boundary and stops exactly on the toggle (or a synthetic enter
     *  with no following move) must not arm the dwell. */
    const onSidebarHostPointerEnter = (e: PointerEvent) => {
      rail.setPeekSuppressed(isPointerOverRailToggle(railHostRef.value, e.clientX, e.clientY));
      rail.onPointerEnter();
    };
    const onSidebarHostPointerMove = (e: PointerEvent) => {
      rail.setPeekSuppressed(isPointerOverRailToggle(railHostRef.value, e.clientX, e.clientY));
    };

    /** The pin window ends with the HOST's own width transition; child
     *  transitionend events (the panel, a nested HkSidebar) bubble here
     *  too, so filter to this element's width. */
    const onSidebarHostTransitionEnd = (e: TransitionEvent) => {
      if (e.target !== e.currentTarget) return;
      if (e.propertyName !== "width") return;
      rail.endPinning();
    };

    const contentStyle = computed(() => {
      if (props.contentPadding !== undefined) {
        return {
          padding: isDesktop.value || !props.contentBleedOnMobile
            ? props.contentPadding
            : mobileSideGutterFree(props.contentPadding),
        };
      }
      // The default shell: 1.5rem of vertical clearance and the
      // responsive gutter on both sides (the two custom properties the
      // main region publishes; the CSS fallbacks keep SSR and the Rust
      // mirror equal without any JS). Below the breakpoint a canvas
      // page that declared contentBleedOnMobile loses the side gutters
      // entirely — the manual width included. The string itself is
      // pure and unit-pinned in contentGutter.test.ts: happy-dom drops
      // a var()/clamp() padding declaration whole, so the DOM here is
      // only loosely assertable (see this file's behavior suite).
      return { padding: defaultContentPadding(props.contentBleedOnMobile, isDesktop.value) };
    });

    // The status-bar band exists only when the shell renders one (the
    // footer slot) or the host pins its own bar and says so via the prop
    // — an unreserved shell carries no dead clearance (2026-10-24: the
    // unconditional default used to blank 3rem under every console that
    //  never mounted a status bar). Computed INSIDE the render (not a
    // `computed()`): slot PRESENCE is what it reads, and a cached
    // computed is not reliably invalidated by a slot appearing or
    // disappearing, while every re-render re-evaluates this line.
    function footerPad(): string {
      if (props.footerHeight !== undefined) return props.footerHeight;
      return slots.footer ? "var(--s-footer-height)" : "0px";
    }

    const toggleHamburger = () => {
      sidebarOpen.value = !sidebarOpen.value;
    };

    const openSidebar = () => {
      sidebarOpen.value = true;
    };

    const closeSidebar = () => {
      sidebarOpen.value = false;
    };

    /** The drawer copy's `onNavigate`: a row INSIDE the drawer started an
     *  async navigation. Abandon the drawer's back-guard rewind BEFORE the
     *  navigation's swap unmounts the drawer — the guard's destroy()-time
     *  `history.go(-n)` would otherwise fire mid-navigation and yank the
     *  reader back onto the pre-drawer entry, silently discarding the row's
     *  navigation (every mobile-drawer nav row tap on the docs site,
     *  2026-12-05). Optional-called on the method too: a host whose drawer
     *  stub does not expose the API (tests, older forks) still gets its
     *  plain close. The abandoned markers turn inert in place; released by
     *  the popstate cleanup if a later traversal ever lands on them.
     *  Plain close flows (X / Escape / overlay / back gesture) keep the
     *  default release() rewind. */
    const navigateFromDrawer = () => {
      drawerRef.value?.abandonBackGuard?.();
      closeSidebar();
    };

    /** The content stage: the keyed crossfade when a face opts in, the
     *  bare slot otherwise — identical in both content modes; what the
     *  mode selects is the HOST around it (scroll viewport + padding in
     *  document mode, nothing in stage mode). */
    function renderContentStage() {
      return props.contentKey != null ? (
        <HkCrossfade swapKey={props.contentKey} class="s-admin-shell-swap">
          {slots.content?.()}
        </HkCrossfade>
      ) : (
        slots.content?.()
      );
    }

    return () => (
      <div ref={shellHostRef} class="s-admin-shell" data-shell-booting={mounted.value ? undefined : true}>
        {slots.header && (
          <div style={{ flexShrink: 0 }}>
            {slots.header({
              isDesktop: isDesktop.value,
              showHamburger: !isDesktop.value,
              compact: !isDesktop.value,
              onHamburger: toggleHamburger,
              // Lets a header trigger (e.g. the avatar in "drawer" action
              // mode) open the mobile nav drawer directly.
              onOpenDrawer: openSidebar,
              // The centre zone's data: the bar provided ABOVE this shell
              // (HkAdminShell provides one; a bespoke face provides its
              // own). Absent — not empty — when no bar is above, so the
              // field never claims a centre group that does not exist.
              ...(actionBarCenter ? { center: actionBarCenter } : {}),
            })}
          </div>
        )}

        {/* The header sub-row: directly under the header, above the
            body — so it inherits the header's full width and sits clear
            of the content viewport's scrolling. Slot VNodes are NOT
            wrapped: the consumer's element IS the band (see the slot
            doc), and an empty slot renders no box at all. */}
        {slots.headerExtra?.()}

        <div class="s-admin-shell-body" style={{ paddingBottom: footerPad() }}>
          {isDesktop.value && !props.sidebarCollapsed && slots.sidebar && (
            props.sidebarCollapsible ? (
              <aside
                ref={railHostRef}
                class="hk-sidebar-rail-host"
                data-shell-sidebar
                // STATE marker only (hosts/tests read "the rail layout is
                // active"): the rail DENSITY dress itself rides the swap's
                // generation inside the clip, so it can freeze on the
                // leaving generation during the dissolve.
                data-rail={railActive.value || undefined}
                data-peeking={rail.peeking.value || undefined}
                // Transient rail -> expanded window (useSidebarRail.pinning):
                // the panel and any nested sidebar snap to their final width
                // while THIS host's width transition plays — expanding must
                // not replay the sidebar slide.
                data-pinning={rail.pinning.value || undefined}
                style={{
                  width: hostSidebarWidth.value,
                  flexShrink: 0,
                  // The rail row square's inline track (HkSidebar.scss)
                  // derives from this token, so a non-default
                  // sidebarCollapsedWidth keeps producing exact squares.
                  "--hk-sidebar-rail-w": props.sidebarCollapsedWidth,
                }}
                onPointerenter={onSidebarHostPointerEnter}
                onPointerleave={rail.onPointerLeave}
                onPointermove={onSidebarHostPointerMove}
                onTransitionend={onSidebarHostTransitionEnd}
                onKeydown={onSidebarHostKeydown}
              >
                {/* The visual panel — absolutely positioned over the host
                    (HkSidebarRail.scss). Its width is the peek's slide-out
                    lever; the host width above is the layout footprint and
                    NEVER grows during a peek, so the <main> sibling keeps
                    its exact width while the drawer covers it. */}
                <div
                  class="hk-sidebar-rail-panel"
                  style={{
                    width: peekPanelWidth.value,
                    borderInlineEnd: "1px solid var(--border-faint, rgb(var(--color-border) / 10%))",
                    background: "rgb(var(--color-surface))",
                  }}
                >
                  {/* The panel no longer clips (the toggle straddles its
                      border), so the slot's content clips inside this
                      wrapper — full rows stay inside rail width while the
                      panel width animates. The toggle stays a DIRECT child
                      of the panel: it must never be clipped. Inside the
                      clip, the crossfade handoff (HkSidebarRailSwap)
                      exchanges the rail and full generations through the
                      tab-panel dissolve at width-pinned boxes, so the
                      slot's content never re-lays-out at the panel's
                      transient width — each generation sees its own
                      `collapsed` dress, and the leaving copy stays
                      frozen (and unclickable) while it dissolves. */}
                  <div class="hk-sidebar-rail-clip">
                    <HkSidebarRailSwap
                      rail={railActive.value && !rail.peeking.value}
                      railWidth={props.sidebarCollapsedWidth}
                      expandedWidth={props.sidebarWidth}
                    >
                      {/* NOT `rail` — the scoped param would shadow the
                          useSidebarRail handle the outer bindings read. */}
                      {({ rail: density }: { rail: boolean }) =>
                        slots.sidebar?.({
                          collapsed: density,
                          onNavigate: onSidebarNavigate,
                          peeking: rail.peeking.value,
                        })}
                    </HkSidebarRailSwap>
                  </div>
                  <HkSidebarRailToggle expanded={!railActive.value} onToggle={rail.toggle} />
                </div>
              </aside>
            ) : (
              <aside
                data-shell-sidebar
                style={{
                  width: props.sidebarWidth,
                  flexShrink: 0,
                  borderRight: "1px solid var(--border-faint, rgb(var(--color-border) / 10%))",
                  background: "rgb(var(--color-surface))",
                  overflow: "hidden",
                }}
              >
                {slots.sidebar({ collapsed: false, onNavigate: closeSidebar })}
              </aside>
            )
          )}
          <main
            ref={mainHostRef}
            class="s-admin-shell-main"
            data-content-mode={props.contentMode}
            style={mainGutterStyle.value}
          >
            {props.contentMode === "stage" ? (
              renderContentStage()
            ) : (
              <HkScrollContainer class="s-admin-shell-scroll" scopeRole="primary">
                {/* The shell's FALLBACK dock (2026-11-09): wraps the
                    padded content so unmigrated pages and bare lists
                    still float the pill. A page that mounts its own dock
                    (HkAdminTablePage's, by default) nests INSIDE this
                    one and is the side that stands down — the nested
                    -dock rule serves the OUTERMOST enabled dock, so the
                    fallback keeps sensing and one pill paints, never
                    two. The scope is display: contents — the padding
                    wrapper below stays the viewport's only layout box. */}
                <HkScrollProgressDock>
                  {/* Padding lives INSIDE the scroll viewport (an inner
                      wrapper) so card box-shadows are not clipped at the
                      viewport edges. */}
                  <div style={contentStyle.value}>{renderContentStage()}</div>
                </HkScrollProgressDock>
              </HkScrollContainer>
            )}
            {adjustableGutters.value && mounted.value && isDesktop.value && (
              <div class="s-content-gutters">
                {(["left", "right"] as const).map((side) => (
                  <Fragment key={side}>
                    {/* The glow strip: a zero-hit overlay whose inner edge
                        rides the SAME gutter variable the wrapper's padding
                        resolves, so the faint inner band (HkEdgeGlow, the
                        scroll container's own painter) hugs the content
                        edge and follows it while the rail drags. Lit on
                        hover, keyboard focus-visible AND during the drag
                        on BOTH sides together (2026-12-31 user
                        direction); opacity fades, geometry never moves. */}
                    <div
                      class="s-content-gutter-fx"
                      data-side={side}
                      data-lit={litGutter.value ? "true" : undefined}
                      aria-hidden="true"
                    >
                      <HkEdgeGlow
                        edges={[side]}
                        size="var(--s-content-gutter-glow, 44px)"
                        feather="36px"
                        color="rgb(var(--color-primary) / 20%)"
                      />
                    </div>
                    {/* The drag rail: a 24px hit strip centered on the
                        content edge, a separator with a live value so the
                        resize is reachable from the keyboard (arrows move
                        both gutters together, Shift steps wider,
                        Delete/Backspace or a double-click resets them to
                        the formula). */}
                    <div
                      class="s-content-gutter-rail"
                      data-side={side}
                      data-lit={litGutter.value ? "true" : undefined}
                      role="separator"
                      aria-orientation="vertical"
                      aria-label={t(
                        side === "left"
                          ? "hikari::faceShell.contentMarginLeft"
                          : "hikari::faceShell.contentMarginRight",
                        side === "left" ? "Left content margin" : "Right content margin",
                      )}
                      aria-valuenow={resolvedGutterPx() ?? formulaGutterPx(viewportWidth.value)}
                      aria-valuemin={CONTENT_GUTTER_MIN_PX}
                      aria-valuetext={(resolvedGutterPx() ?? formulaGutterPx(viewportWidth.value)) + "px"}
                      aria-valuemax={gutterAriaMax.value}
                      tabindex={0}
                      onPointerdown={(e: PointerEvent) => onGutterPointerdown(side, e)}
                      onPointermove={(e: PointerEvent) => onGutterPointermove(side, e)}
                      onPointerup={(e: PointerEvent) => endGutterDrag(side, e)}
                      onPointercancel={(e: PointerEvent) => endGutterDrag(side, e)}
                      onPointerenter={() => (hoverGutter.value = side)}
                      onPointerleave={() => {
                        if (hoverGutter.value === side) hoverGutter.value = null;
                      }}
                      onFocus={(e: FocusEvent) => onGutterFocus(side, e)}
                      onBlur={() => onGutterBlur(side)}
                      onDblclick={() => resetGutter()}
                      onKeydown={(e: KeyboardEvent) => onGutterKeydown(side, e)}
                    >
                      <span class="s-content-gutter-handle" aria-hidden="true" />
                    </div>
                  </Fragment>
                ))}
              </div>
            )}
          </main>

          {!isDesktop.value && (
            <HkDrawer
              ref={drawerRef}
              modelValue={sidebarOpen.value}
              onUpdate:modelValue={(v: boolean) => (sidebarOpen.value = v)}
              side="left"
              // NO `size` here (2026-12-06 user ruling): the drawer falls
              // back to HkDrawer's own 320px default, so the front-site
              // drawers (which pass no size) and this shell drawer share
              // ONE width source — HkDrawer's default — instead of the
              // shell pinning a divergent 280px.
              title={props.navTitle ?? t("hikari::adminShell.navTitle", "Navigation")}
              // The nav drawer has no visible title row (2026-12-06 user
              // ruling: on a phone the tap-outside closes it, so a heading
              // band is wasted height). `title` stays as the accessible
              // name + breadcrumb label — see the navTitle prop doc.
              headerless
              panelClass={props.drawerPanelClass}
              // NO BODY PADDING. The slot below is a nav PANEL, not prose:
              // every consumer fills it (`width={inDrawer ? "100%" : …}`) and
              // the panel brings its own paddings. HkDrawer's 1rem body
              // padding would inset that panel — and its overlay scroll rail,
              // which rides the panel's own edge — leaving the rail floating
              // ~20px inside the drawer instead of hugging it (2026-11-27
              // field report, phone screenshot: "侧边栏的滚动条没贴边").
              // Measured on the docs hub before/after: rail right edge 260 vs
              // panel 280 (20px gap) → 276 (4px, the engine's standard inset).
              padding="none"
            >
              {/* The drawer body carries the nav; a `userPanel` slot rides
                  the drawer footer (identity + account actions) so mobile
                  gets the same content the desktop user menu exposes.
                  `inDrawer` lets the sidebar slot fill the drawer width.
                  The userPanel receives `onNavigate` (closes the drawer)
                  so its action rows — e.g. "go to frontend", which swaps
                  the whole layout underneath — can dismiss the drawer
                  instead of leaving it hovering over the new page. */}
              {{
                default: () =>
                  slots.sidebar?.({ collapsed: false, onNavigate: navigateFromDrawer, inDrawer: true }),
                footer: slots.userPanel
                  ? () => slots.userPanel!({ onNavigate: navigateFromDrawer })
                  : undefined,
              }}
            </HkDrawer>
          )}
        </div>

        {slots.footer && (
          <footer class="s-status-bar" style={{ position: "fixed", bottom: 0, left: 0, right: 0, // Footer band (was a bare 40 — the pre-band chrome value).
            zIndex: "var(--hk-z-toolbar)" }}>
            {slots.footer(footerCentre?.has() ? { centre: footerCentre.render } : {})}
          </footer>
        )}

        {/* Scoped slots are functions — rendering the slot itself instead of
            calling it would stringify the compiled withCtx source into a text
            node (normalizeVNode String()s non-vnode children). */}
        {slots.overlays?.()}
      </div>
    );
  },
});
