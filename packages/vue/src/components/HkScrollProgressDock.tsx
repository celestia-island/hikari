// Scroll-progress dock: the standalone, default-on dock component that
// floats the visible-row-band pill over a scrolling list (user direction
// 2026-11-09: "做成默认开启但可以禁用注入的 dock 组件，它本身应该首先
// 独立，然后被列表大组件使用").
//
// This module owns five things:
// 1. the provide/inject vocabulary — the registration key
//    (`HK_SCROLL_PROGRESS_REGISTRAR`) a list uses to find the registrar
//    of the NEAREST enclosing enabled dock (provide/inject scoping is
//    what makes a list registered against an inner dock never leak to an
//    outer one), plus the wiring keys HkScrollContainer provides
//    unconditionally (`HK_SCROLL_PROGRESS_VIEWPORT` / `HK_SCROLL_PROGRESS_HOST`,
//    the container's single direction of dependency on this module — no
//    cycle) and the two gate keys (`HK_SCROLL_PROGRESS_ALLOWED`,
//    `HK_SCROLL_PROGRESS_DOCK_ACTIVE`);
// 2. the registration types (`HkScrollProgressHandle`,
//    `HkScrollProgressRegistrar`) — unchanged vocabulary, so HkTable /
//    HkCardList keep their self-registration untouched;
// 3. the sensing engine, moved here VERBATIM from HkScrollContainer
//    (2026-11-09 componentization): the visible band calculation, the
//    stale-total guard, the idle timer and the `progressLastTop` baseline
//    that keeps the mount-time first pass from counting as a scroll. The
//    dock now owns its own sensors (viewport scroll listener, passive +
//    rAF-coalesced, and ResizeObservers on the viewport and every
//    registered list root) — the container is back to pure scroll
//    plumbing;
// 4. the pill itself: head + arrow + tail (the lucide `ArrowRight`
//    glyph replaces the old tilde/hyphen between the two halves — the
//    breadcrumb separator precedent — with an RTL scaleX flip) and the
//    single-row sentence rendered whole with NO icon;
// 5. the JUMP SURFACE (user direction 2026-11-30): the pill is now a
//    real control, not pure chrome. Hover (hover-capable pointers) or
//    click/tap opens — IMMEDIATELY, no delay — a HkPopover anchored
//    above the pill that shows the current band, a scrub slider (each
//    tick jumps live) and a row field + 跳转 button; on mobile viewports
//    the same surface rises from the bottom edge as a sheet
//    (`sheetOnMobile`). Hover-opened panels stay while the pointer is
//    over pill or panel; click/tap PINS the panel so it survives the
//    pointer leaving; Esc, outside click, a second pill click or a
//    committed jump dismiss it. Jumping puts row N at the TOP of the
//    viewport band, clamped to the LOADED rows (a declared total larger
//    than the delivered rows cannot be scrolled to until its rows
//    exist). The pill capturing its own pointer events also ENDS the
//    old pass-through: clicks on the pill used to land on whatever row
//    sat underneath it (app copy-toasts fired from a click on the
//    pill), because the decorative pill was `pointer-events: none`.
//
// Laziness contract: when the dock cannot or may not run (the `disabled`
// prop, a shell that closed `HK_SCROLL_PROGRESS_ALLOWED`, a nested dock
// inside an active one, or no viewport anywhere above), it renders its
// default slot as a bare fragment, provides NOTHING and installs NO
// listener — the only footprint is the slot content itself.

import { ArrowRight } from "lucide-vue-next";

import {
  computed,
  defineComponent,
  inject,
  onBeforeUnmount,
  provide,
  ref,
  Teleport,
  watch,
  type InjectionKey,
  type PropType,
  type Ref,
} from "vue";

import { scheduleFrame, type AnimationHandle } from "../runtime/animationBus";
import { releaseMediaQuery, useMediaQuery } from "../runtime/useMediaQuery";
import { laidOffsetWithin } from "../composables/layoutGeometry";
import { useI18n } from "../i18n/context";
import HkPopover from "./HkPopover";
import HkButton from "./HkButton";
import HkNumberInput from "./HkNumberInput";
import HkSlider from "./HkSlider";
import "./HkScrollProgressDock.scss";

/** What a list hands to the registrar so the pill can describe it:
 *  the list's root element (the box that scrolls inside the dock's
 *  viewport) and the authoritative row total when the list knows one
 *  (undefined = the pill falls back to counting DOM rows). */
export interface HkScrollProgressHandle {
  getRoot(): HTMLElement | null;
  getTotal(): number | undefined;
  /** The list's own row elements in display order — wins over the
   *  dock's `selector` when present. This is for a list whose DOM rows
   *  are not all data rows (HkTable's section bands are `<tr>`s in the
   *  body, but they are not rows). Return `undefined` to fall back to
   *  the dock's selector. */
  getRows?(): readonly Element[] | undefined;
}

/** Provided by every enabled HkScrollProgressDock, and never by a lazy
 *  one. Lists inject it (null fallback) and register on mounted /
 *  unregister on unmounted. */
export interface HkScrollProgressRegistrar {
  register(handle: HkScrollProgressHandle): void;
  unregister(handle: HkScrollProgressHandle): void;
}

export const HK_SCROLL_PROGRESS_REGISTRAR: InjectionKey<HkScrollProgressRegistrar> =
  Symbol("hk-scroll-progress-registrar");

/** The scroll viewport the dock senses, provided UNCONDITIONALLY by
 *  every HkScrollContainer (its own template ref, null until mounted —
 *  the shared `Ref<HTMLElement | null>` contract). A dock inside a
 *  container injects its viewport; a standalone dock must be handed the
 *  `viewport` prop explicitly or it stays lazy. */
export const HK_SCROLL_PROGRESS_VIEWPORT: InjectionKey<Ref<HTMLElement | null>> =
  Symbol("hk-scroll-progress-viewport");

/** The element the pill TELEPORTS to (the container host —
 *  position: relative), provided unconditionally beside the viewport
 *  key. Null (or absent) = the pill renders in place inside the dock's
 *  own scope, which a standalone consumer must position. */
export const HK_SCROLL_PROGRESS_HOST: InjectionKey<Ref<HTMLElement | null>> =
  Symbol("hk-scroll-progress-host");

/** The shell MASTER SWITCH, provided by HkFaceShell from its
 *  `scrollProgress` prop: the on/off lever for every dock in the face.
 *  Absent = allowed (any standalone usage runs by default). */
export const HK_SCROLL_PROGRESS_ALLOWED: InjectionKey<boolean> =
  Symbol("hk-scroll-progress-allowed");

/** Provided `true` by every ENABLED dock over its own subtree: a nested
 *  dock injecting it stands down (static resolution, at setup — hosts
 *  pass these gates as static props, the HkScrollContainer prop
 *  precedent). Statically resolvable anti-double-pill: of a chain of
 *  docks the topmost enabled one serves the subtree, every deeper dock
 *  goes inert and provides nothing, so lists fall through to the top
 *  dock's registrar and exactly ONE pill exists BY DEFAULT. A bounded
 *  inner scroller can explicitly `takeover` its subtree (a data table
 *  inside the document shell); that is the deliberate exception. (An ancestor
 *  cannot see a descendant, so the reverse priority is not expressible
 *  with static inject — and behaviorally irrelevant: competing docks
 *  resolve the same injected viewport and host, so either owner paints
 *  the same pill in the same place.) */
export const HK_SCROLL_PROGRESS_DOCK_ACTIVE: InjectionKey<boolean> =
  Symbol("hk-scroll-progress-dock-active");

/** Interpolate one locale's range sentence. Each half carries whatever
 *  placeholders its locale uses (ja's head carries {total}; ko's tail is
 *  bare) — the missing ones are no-ops. Shared by the pill and the jump
 *  panel so the two can never disagree about the wording. */
function fillRange(s: string, from: number, to: number, total: number): string {
  return s
    .replace("{from}", String(from))
    .replace("{to}", String(to))
    .replace("{total}", String(total));
}

/** How long (ms) the pointer may be over NEITHER surface before a
 *  hover-opened panel closes. Short on purpose: the panel is not a
 *  modal, and the pill↔panel gap is 4px — anything stuck longer reads
 *  as a stuck tooltip. A pinned (clicked) panel ignores it. */
const HOVER_GRACE_MS = 120;

/** The jump panel body (the HkPopover slot): the current band sentence,
 *  a scrub slider (each tick jumps live) and a row field + 跳转 button.
 *  The component is FRESH per open — the popover unmounts closed
 *  content, so a reopen re-syncs the field to the live band and clears
 *  the typed state. */
const HkScrollProgressDockJumpPanel = defineComponent({
  name: "HkScrollProgressDockJumpPanel",
  props: {
    /** First visible row (1-based) — mirrors into the slider and the
     *  field until the user types. */
    from: { type: Number, default: 0 },
    /** Last visible row (1-based, inclusive). */
    to: { type: Number, default: 0 },
    /** Authoritative total — the slider's and field's ceiling. */
    total: { type: Number, default: 0 },
  },
  emits: {
    /** Slider scrub: jump live, KEEP the surface open (the drag is the
     *  fast travel; dismissing it under the pointer would fight the
     *  gesture). */
    scrub: (_row: number) => true,
    /** 跳转 confirm: jump, then the host CLOSES the surface so the
     *  destination is visible (the mobile sheet covers the very list it
     *  jumped; the anchored panel hides the same rows it names). */
    commit: (_row: number) => true,
  },
  setup(props, { emit }) {
    const { t } = useI18n();
    // The field mirrors the live first-visible row until the user types
    // (dirty). One-way on purpose — once typed, the field is the user's
    // for the rest of this open (a fresh open re-syncs it); the SLIDER
    // keeps mirroring the live band either way, so scrub and field can
    // deliberately disagree after a manual edit.
    const dirty = ref(false);
    const jumpValue = ref(props.from);
    watch(() => props.from, (v) => {
      if (!dirty.value) jumpValue.value = v;
    });
    const ceiling = Math.max(props.total, 1);
    const clampTarget = (v: number): number => {
      if (!Number.isFinite(v)) return 1;
      return Math.min(ceiling, Math.max(1, Math.round(v)));
    };
    function commit() {
      emit("commit", clampTarget(jumpValue.value));
    }
    return () => {
      const degenerate = props.total < 1 || props.from < 1 || props.to < props.from;
      const single = !degenerate && props.from === props.to;
      const fill = (s: string) => fillRange(s, props.from, props.to, props.total);
      return (
        <div
          class="hk-scroll-progress-dock-jump"
          onKeydown={(e: KeyboardEvent) => {
            // Enter inside the panel (the field included — it has no
            // Enter semantics of its own) commits; Esc is the popover's
            // own channel and stays untouched.
            if (e.key === "Enter") {
              e.preventDefault();
              commit();
            }
          }}
        >
          <div class="hk-scroll-progress-dock-jump-position" aria-live="polite">
            {single ? (
              <span>{fill(t("hikari::scrollProgress.single", "Row {from} of {total}"))}</span>
            ) : !degenerate ? (
              <>
                <span>{fill(t("hikari::scrollProgress.rangeHead", "Rows {from}"))}</span>
                <ArrowRight class="hk-scroll-progress-dock-arrow" aria-hidden="true" />
                <span>{fill(t("hikari::scrollProgress.rangeTail", "{to} of {total}"))}</span>
              </>
            ) : null}
          </div>
          <HkSlider
            modelValue={Math.min(Math.max(props.from, 1), ceiling)}
            min={1}
            max={ceiling}
            step={1}
            size="sm"
            ariaLabel={t("hikari::scrollProgress.jumpSliderLabel", "Scroll position")}
            onUpdate:modelValue={(n: number) => emit("scrub", n)}
          />
          <div class="hk-scroll-progress-dock-jump-row">
            <HkNumberInput
              modelValue={jumpValue.value}
              min={1}
              max={ceiling}
              step={1}
              size="sm"
              label={t("hikari::scrollProgress.jumpRowLabel", "Row")}
              onUpdate:modelValue={(n: number) => {
                dirty.value = true;
                jumpValue.value = n;
              }}
            />
            <HkButton size="sm" variant="secondary" onClick={commit}>
              {t("hikari::scrollProgress.jumpGo", "Go")}
            </HkButton>
          </div>
        </div>
      );
    };
  },
});

/** The pill renderer — now also the jump surface's TRIGGER (user
 *  direction 2026-11-30; see the module header). States mirrored on
 *  `data-state` so the SCSS owns the paint:
 *  - "hidden"  — a precondition fails (no registration, no overflow, no
 *    rows): `display: none`, never just transparent;
 *  - "active"  — the scroll offset is changing: opaque;
 *  - "idle"    — scrolling stopped: opacity 0 over the ~200ms fade —
 *    but still HOVERABLE, so the pointer affordance (reveal + open the
 *    jump panel) works without a prior scroll; hover/focus/`is-open`
 *    paint it opaque again.
 *  A11y honesty, updated: the pill was `aria-hidden` decorative chrome
 *  while it could not be interacted with; as a trigger it now carries
 *  `role="button"`, a localized `aria-label` (the jump title) and the
 *  popover wiring (`aria-haspopup` / `aria-expanded`). The band digits
 *  stay unnamed chrome INSIDE the button (aria-hidden spans) — the
 *  accessible name is the jump label, not the numbers. */
const HkScrollProgressDockPill = defineComponent({
  name: "HkScrollProgressDockPill",
  props: {
    shown: { type: Boolean, default: false },
    active: { type: Boolean, default: false },
    /** First visible row (1-based). */
    from: { type: Number, default: 0 },
    /** Last visible row (1-based, inclusive) — at the bottom of the
     *  list this equals the row count, so the range reads as an end. */
    to: { type: Number, default: 0 },
    /** Authoritative total (the pill's "共 N 条" / "of N"). */
    total: { type: Number, default: 0 },
    /** The dock's jump executor (put row N at the top of the band).
     *  The pill owns the SURFACE (open/pin/close); the dock owns the
     *  MOVEMENT — the split keeps the executor next to the registration
     *  and row grammar it needs. */
    onJump: { type: Function as PropType<(row: number) => void>, default: undefined },
  },
  setup(props) {
    const { t } = useI18n();
    const pillRef = ref<HTMLElement | null>(null);
    /** The jump panel's wrapper inside the popover slot — the element
     *  whose live `:hover` state proves the pointer owns the panel. */
    const panelRootRef = ref<HTMLElement | null>(null);
    const open = ref(false);
    /** A click/tap PINS the panel: it survives the pointer leaving pill
     *  and panel, until Esc / outside click / a second pill click / a
     *  committed jump. Hover-opened panels are unpinned. */
    const pinned = ref(false);
    // Hover-to-open is a hover-capable pointer affordance only — touch
    // pointers synthesize an enter on the tap that would open a sheet
    // and then fight its own leave; touch opens through click, which
    // pins.
    const hoverCapable = useMediaQuery("(hover: hover) and (pointer: fine)");
    // The pill↔panel travel is not a hover gap (the panel anchors with
    // a 4px offset), but a sensing re-render can land mid-travel; the
    // grace closes only when NO surface owns the pointer after it
    // elapses. A pinned panel ignores it entirely.
    let hoverGrace: ReturnType<typeof setTimeout> | null = null;
    let pointerInPill = false;
    let pointerInPanel = false;
    // Freshness gate on the flags: they only update on enter/leave
    // events, which a STATIONARY pointer never fires — content moving
    // out from under the pointer (a scroll, a list reload) leaves them
    // stale with no event to correct them. Live `:hover` is the ground
    // truth in hover-capable engines; the flags are trusted only while
    // some pointer event is recent (R2 2026-11-30: the previous
    // flag-only check admitted an "open, no owner" state that armed
    // nothing and lingered until the next click).
    let lastPointerActivity = 0;
    const POINTER_FRESH_MS = HOVER_GRACE_MS / 2;

    function stampPointer() {
      lastPointerActivity = Date.now();
    }

    function cancelHoverGrace() {
      if (hoverGrace !== null) {
        clearTimeout(hoverGrace);
        hoverGrace = null;
      }
    }
    /** Does the pointer currently own either surface? Live `:hover`
     *  wins whenever it reads true (and resyncs the flags with the
     *  truth); otherwise recently-stamped flags decide. */
    function matchesHover(el: HTMLElement | null): boolean {
      try {
        return el?.matches(":hover") ?? false;
      } catch {
        // An engine without :hover matching keeps the flag path.
        return false;
      }
    }
    function hoverOwned(): boolean {
      const pillHover = matchesHover(pillRef.value);
      const panelHover = matchesHover(panelRootRef.value);
      if (pillHover || panelHover) {
        pointerInPill = pillHover;
        pointerInPanel = panelHover;
        return true;
      }
      const flagsFresh = Date.now() - lastPointerActivity <= POINTER_FRESH_MS;
      return flagsFresh && (pointerInPill || pointerInPanel);
    }
    function scheduleHoverClose() {
      if (pinned.value) return;
      cancelHoverGrace();
      hoverGrace = setTimeout(() => {
        hoverGrace = null;
        if (!pinned.value && !hoverOwned()) open.value = false;
      }, HOVER_GRACE_MS);
    }
    onBeforeUnmount(cancelHoverGrace);
    onBeforeUnmount(() => releaseMediaQuery("(hover: hover) and (pointer: fine)"));
    // The band updating under an open unpinned panel (a scroll, a list
    // reload) is exactly the event that can strand the pointer off both
    // surfaces without any enter/leave — re-check ownership on it.
    watch([() => props.from, () => props.to], () => {
      if (open.value && !pinned.value) scheduleHoverClose();
    });

    function onPillPointerEnter() {
      pointerInPill = true;
      stampPointer();
      cancelHoverGrace();
      if (!open.value) {
        pinned.value = false;
        if (hoverCapable.value) {
          open.value = true;
          // Arm the ownership check immediately: the open edge itself
          // must not outlive the pointer that caused it.
          scheduleHoverClose();
        }
      }
    }
    function onPillPointerLeave() {
      pointerInPill = false;
      stampPointer();
      scheduleHoverClose();
    }
    function onPanelEnter() {
      pointerInPanel = true;
      stampPointer();
      cancelHoverGrace();
    }
    function onPanelLeave() {
      pointerInPanel = false;
      stampPointer();
      scheduleHoverClose();
    }
    /** Click / tap / Enter / Space: toggle. Opening from a click pins. */
    function toggle() {
      stampPointer();
      cancelHoverGrace();
      if (open.value && pinned.value) {
        open.value = false;
        pinned.value = false;
      } else {
        open.value = true;
        pinned.value = true;
      }
    }
    function onPillClick(e: MouseEvent) {
      // The pill owns its clicks: they must not fall through to the
      // rows underneath (the old decorative pass-through — the app
      // copy-toasts the user reported) nor bubble into the host's
      // handlers.
      e.stopPropagation();
      toggle();
    }
    function onPillKeydown(e: KeyboardEvent) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggle();
      }
    }
    function onJumpUpdate(openValue: boolean) {
      open.value = openValue;
      if (!openValue) pinned.value = false;
    }
    function onScrub(row: number) {
      props.onJump?.(row);
    }
    function onCommit(row: number) {
      props.onJump?.(row);
      open.value = false;
      pinned.value = false;
    }

    return () => {
      // One visible row collapses the range to the single-row sentence
      // (rendered whole, NO icon); a degenerate band (0 rows) renders no
      // text with the pill itself (its precondition path hides it).
      const degenerate = props.total < 1 || props.from < 1 || props.to < props.from;
      const single = !degenerate && props.from === props.to;
      const fill = (s: string) => fillRange(s, props.from, props.to, props.total);
      const head = single || degenerate
        ? ""
        : fill(t("hikari::scrollProgress.rangeHead", "Rows {from}"));
      const tail = single || degenerate
        ? ""
        : fill(t("hikari::scrollProgress.rangeTail", "{to} of {total}"));
      const sentence = single
        ? fill(t("hikari::scrollProgress.single", "Row {from} of {total}"))
        : "";
      const jumpTitle = t("hikari::scrollProgress.jumpTitle", "Jump to row");
      return (
        <>
          <span
            ref={pillRef}
            class={open.value ? "hk-scroll-progress-dock is-open" : "hk-scroll-progress-dock"}
            data-state={!props.shown ? "hidden" : props.active ? "active" : "idle"}
            role="button"
            tabindex={props.shown ? 0 : -1}
            aria-haspopup="dialog"
            aria-expanded={props.shown && open.value ? "true" : "false"}
            aria-label={jumpTitle}
            onPointerenter={onPillPointerEnter}
            onPointerleave={onPillPointerLeave}
            onClick={onPillClick}
            onKeydown={onPillKeydown}
          >
            {single ? (
              <span class="hk-scroll-progress-dock-text" aria-hidden="true">{sentence}</span>
            ) : !degenerate ? (
              <>
                <span class="hk-scroll-progress-dock-text" aria-hidden="true">{head}</span>
                <ArrowRight class="hk-scroll-progress-dock-arrow" aria-hidden="true" />
                <span class="hk-scroll-progress-dock-text" aria-hidden="true">{tail}</span>
              </>
            ) : null}
          </span>
          <HkPopover
            modelValue={open.value}
            onUpdate:modelValue={onJumpUpdate}
            placement="top"
            anchorRef={pillRef.value ?? null}
            sheetOnMobile
            title={jumpTitle}
            onMouseenter={onPanelEnter}
            onMouseleave={onPanelLeave}
          >
            {/* The wrapper carries the panel-root ref the ownership
                check reads `:hover` off (the jump panel itself is the
                slot body; the wrapper adds no chrome). */}
            <div ref={panelRootRef}>
              <HkScrollProgressDockJumpPanel
                from={props.from}
                to={props.to}
                total={props.total}
                onScrub={onScrub}
                onCommit={onCommit}
              />
            </div>
          </HkPopover>
        </>
      );
    };
  },
});

/**
 * HkScrollProgressDock — the standalone scroll-progress dock. Wrap any
 * content (a list large-component, a bare table, a page body): while a
 * registered list under the dock scrolls its viewport, the pill floats
 * over the viewport host naming the visible row band. Default ON —
 * `disabled` is the opt-OUT lever, layered under the shell's
 * `HK_SCROLL_PROGRESS_ALLOWED` master switch.
 *
 * ```tsx
 * <HkScrollProgressDock>
 *   <HkAdminTablePage … />
 * </HkScrollProgressDock>
 * ```
 *
 * Standalone (outside any HkScrollContainer) needs the `viewport` prop
 * to sense anything; without it the dock is lazy by design.
 *
 * ONE DOCK PER VIEWPORT: the stand-down rule covers NESTED docks (an
 * inner dock under an enabled outer one is inert), but two SIBLING
 * docks — both enabled, neither an ancestor of the other, resolving
 * the same container viewport/host — would each paint a pill at the
 * same bottom-center spot. The shipped grammar never builds that shape
 * (the shell fallback dock wraps every page dock), but a hand-rolled
 * bare-container composition must keep one dock per subtree.
 */
export const HkScrollProgressDock = defineComponent({
  name: "HkScrollProgressDock",
  props: {
    /** Opt OUT (the dock is default-on). Layering: the shell master
     *  switch (`HK_SCROLL_PROGRESS_ALLOWED`) > this prop > a nested dock
     *  standing down. GATES ARE RESOLVED ONCE, at setup: every host
     *  passes them statically (the HkScrollContainer prop precedent), so
     *  a runtime flip needs a remount and is not sensed. */
    disabled: { type: Boolean, default: false },
    /** Let this bounded inner scroller serve its own subtree even when the
     *  document shell's fallback dock is active. Default false preserves the
     *  one-pill rule; HkDataTable uses it for its own fixed-height viewport. */
    takeover: { type: Boolean, default: false },
    /** The element to sense when the dock is used STANDALONE. A NON-NULL
     *  element wins over the injected `HK_SCROLL_PROGRESS_VIEWPORT`
     *  (HkScrollContainer provides it unconditionally); an explicit
     *  `null` (or an omission) defers to the injected viewport — the
     *  `??` fallback below is deliberate, so passing `null` inside a
     *  container keeps sensing it. Omitted with no container = lazy. */
    viewport: { type: Object as PropType<HTMLElement | null>, default: undefined },
    /** Idle window (ms) after the last scroll-offset change before the
     *  pill fades out. Read live; clamped to 300..3000. */
    idle: { type: Number, default: 900 },
    /** Which descendants count as "rows" for the pill's visible band
     *  (from/to) and its total fallback. The default matches the table
     *  grammar every admin list ships — BODY rows only: a `tr` default
     *  would count the header row as row one and skew every index. A
     *  non-table list (a card roster) overrides with its own row
     *  spelling via the handle's `getRows`; a bare non-table slot can
     *  also override the prop. A runtime change re-senses on the next
     *  pass. */
    selector: { type: String, default: "tbody tr" },
  },
  setup(props, { slots }) {
    // ── Gate resolution (static, at setup — see the `disabled` doc) ──
    const shellAllowed = inject(HK_SCROLL_PROGRESS_ALLOWED, true);
    const nestedDockActive = inject(HK_SCROLL_PROGRESS_DOCK_ACTIVE, false);
    const viewportSource = inject(HK_SCROLL_PROGRESS_VIEWPORT, null);
    const hostSource = inject(HK_SCROLL_PROGRESS_HOST, null);
    const enabled = !props.disabled && shellAllowed && (props.takeover || !nestedDockActive);

    // Standalone with NOTHING to sense (no `viewport` prop, no container
    // above providing the key): fully lazy. Providing a registrar here
    // would shadow an outer dock's and swallow its lists' registration,
    // so a viewportless dock leaves the vocabulary untouched.
    const viewportless = props.viewport == null && viewportSource === null;
    if (!enabled || viewportless) {
      // Fully lazy: no provide, no listener, no pill — the slot is the
      // whole footprint (the fragment keeps no wrapper element in the
      // DOM either).
      return () => <>{slots.default?.()}</>;
    }

    // ── Enabled: publish the vocabulary over this subtree ────────────
    const registrations = new Set<HkScrollProgressHandle>();
    provide(HK_SCROLL_PROGRESS_REGISTRAR, {
      register: registerProgress,
      unregister: unregisterProgress,
    } satisfies HkScrollProgressRegistrar);
    provide(HK_SCROLL_PROGRESS_DOCK_ACTIVE, true);

    // The prop wins over the container-provided viewport (a standalone
    // dock hands its own box; an embedded one may re-point the sensor).
    const resolvedViewport = computed(
      () => props.viewport ?? viewportSource?.value ?? null,
    );

    // ── Pill state (the engine moved verbatim from HkScrollContainer) ─
    const progressShown = ref(false);
    const progressActive = ref(false);
    const progressFrom = ref(0);
    const progressTo = ref(0);
    const progressDenominator = ref(0);
    let progressIdleTimer: ReturnType<typeof setTimeout> | null = null;
    // The offset the last sensing pass saw; null = not baselined yet, so
    // the mount-time pass never counts as "scrolling" (the pill appears
    // on the first real offset change, not on mount).
    let progressLastTop: number | null = null;

    function clampProgressIdle(): number {
      return Math.min(3000, Math.max(300, props.idle));
    }

    function disarmProgressIdle() {
      if (progressIdleTimer !== null) {
        clearTimeout(progressIdleTimer);
        progressIdleTimer = null;
      }
    }

    function armProgressIdle() {
      disarmProgressIdle();
      progressIdleTimer = setTimeout(() => {
        progressIdleTimer = null;
        progressActive.value = false;
      }, clampProgressIdle());
    }

    /** Drop every pill precondition at once. `progressLastTop` resets so
     *  the next appearance re-baselines — a pass that only re-armed the
     *  preconditions (content grew back) must not read as a scroll. */
    function setProgressHidden() {
      progressShown.value = false;
      progressActive.value = false;
      disarmProgressIdle();
      progressLastTop = null;
      progressFrom.value = 0;
      progressTo.value = 0;
      progressDenominator.value = 0;
    }

    /** The ACTIVE registration: the first registered list whose root
     *  intersects the viewport (registration order — the Set preserves
     *  insertion); when none intersects, the one whose root top is
     *  nearest ABOVE the viewport top (the list the user just scrolled
     *  out of). Deterministic in both tiers. */
    function pickActiveProgressRoot(band: DOMRect): { handle: HkScrollProgressHandle; root: HTMLElement } | null {
      let firstIntersecting: { handle: HkScrollProgressHandle; root: HTMLElement } | null = null;
      let nearestAbove: { handle: HkScrollProgressHandle; root: HTMLElement; top: number } | null = null;
      for (const handle of registrations) {
        const root = handle.getRoot();
        if (!root || !root.isConnected) continue;
        const rect = root.getBoundingClientRect();
        if (rect.bottom > band.top && rect.top < band.bottom) {
          if (!firstIntersecting) firstIntersecting = { handle, root };
          continue;
        }
        if (rect.top <= band.top && (!nearestAbove || rect.top > nearestAbove.top)) {
          nearestAbove = { handle, root, top: rect.top };
        }
      }
      return firstIntersecting ?? (nearestAbove ? { handle: nearestAbove.handle, root: nearestAbove.root } : null);
    }

    /** The active registration's rows under the CURRENT row grammar —
     *  the handle's `getRows` wins over the dock selector (HkTable's
     *  section bands are body `<tr>`s that are not data rows; no
     *  `getRows` or an undefined return keeps the selector path).
     *  Shared by the sensing pass AND the jump executor so the two can
     *  never disagree about what a "row" is. */
    function activeRows(band: DOMRect): { handle: HkScrollProgressHandle; root: HTMLElement; rows: readonly Element[] } | null {
      const active = pickActiveProgressRoot(band);
      if (!active) return null;
      const rows = active.handle.getRows?.() ?? Array.from(active.root.querySelectorAll(props.selector));
      return { handle: active.handle, root: active.root, rows };
    }

    /** Jump the active list so row `target` (1-based) sits at the top
     *  of the viewport band — the pill's jump surface executor. Clamped
     *  to the LOADED rows: a declared total larger than the delivered
     *  rows (a lazy-loading list) cannot be scrolled to until its rows
     *  exist, so a jump past the end parks at the last loaded row (the
     *  browser's own clamp at the list end does the rest). Instant, not
     *  smooth — the slider scrub emits every tick and smooth scrolling
     *  would lag behind the gesture. */
    function jumpToRow(target: number): boolean {
      const vp = currentViewport;
      if (!vp) return false;
      // Same overflow precondition as the sensing pass (the pill can be
      // shown from a stale pass and the page shrink under it): nothing
      // to travel when there is no overflow.
      if (vp.scrollHeight <= vp.clientHeight + 1) return false;
      const band = vp.getBoundingClientRect();
      const active = activeRows(band);
      if (!active || active.rows.length === 0) return false;
      const index = Math.min(Math.max(Math.round(target), 1), active.rows.length) - 1;
      const row = active.rows[index] as HTMLElement | undefined;
      if (!row) return false;
      const rect = row.getBoundingClientRect();
      if (!Number.isFinite(rect.top) || !Number.isFinite(band.top)) return false;
      // Zoom/transform-correct placement — the HkScrollContainer.scrollToElement
      // shape (user direction 2026-11-30, wheel audit): a scroll offset lives
      // in LAYOUT space, while the drawn-box delta (`rect.top - band.top`) is
      // `k` times too large at root zoom `k` — the layoutGeometry file doc
      // says exactly this. Target the row's layout offset inside the viewport
      // and keep the drawn-box math only as the fallback for a chain that
      // cannot be summed (an `<svg>` boundary, no layout).
      const inside = laidOffsetWithin(row, vp);
      const landing = Number.isFinite(inside.y)
        ? inside.y
        : vp.scrollTop + rect.top - band.top;
      // "instant", not "auto": a dict without an explicit behavior falls
      // back to the used `scroll-behavior`, so a consumer stylesheet could
      // turn the scrub's every tick into a compositor animation. The old
      // `scrollTop =` write was immune; this keeps the doc comment's
      // promise (R2 2026-11-30).
      vp.scrollTo({ top: landing, behavior: "instant" as ScrollBehavior });
      return true;
    }

    /** Pill sensing. Preconditions: a registration, vertical overflow,
     *  and an active list with at least one row; failing any hides the
     *  pill outright. While they hold, the band is the VISIBLE ROW
     *  RANGE — `from` is the first row whose bottom edge is still below
     *  the viewport top and `to` the last row whose top edge is still
     *  above the viewport bottom (both 1-based, partial rows counted) —
     *  and the denominator is the registered total — unless it is
     *  missing, non-finite, sub-1, or STALE (smaller than the live row
     *  count, a page that loaded more rows than it declared), in which
     *  case the DOM count wins so the band can never exceed the total
     *  (user direction 2026-11-08: the old single first-row numerator
     *  made a fully-scrolled list read "16 / 30" instead of an end). */
    function senseProgress(vp: HTMLElement) {
      if (registrations.size === 0) {
        setProgressHidden();
        return;
      }
      syncRootObservers();
      const band = vp.getBoundingClientRect();
      const active = activeRows(band);
      const rows = active ? active.rows : [];
      if (!active || rows.length === 0 || vp.scrollHeight <= vp.clientHeight + 1) {
        setProgressHidden();
        return;
      }
      let first = rows.length;
      for (let i = 0; i < rows.length; i++) {
        if ((rows[i] as HTMLElement).getBoundingClientRect().bottom > band.top) {
          first = i + 1;
          break;
        }
      }
      let last = first;
      for (let i = rows.length - 1; i >= 0; i--) {
        if ((rows[i] as HTMLElement).getBoundingClientRect().top < band.bottom) {
          last = i + 1;
          break;
        }
      }
      const declared = active.handle.getTotal();
      const denominator =
        typeof declared === "number" && Number.isFinite(declared) && declared >= 1
          ? Math.max(declared, rows.length)
          : rows.length;
      progressFrom.value = Math.min(first, denominator);
      progressTo.value = Math.min(Math.max(last, progressFrom.value), denominator);
      progressDenominator.value = denominator;
      progressShown.value = true;
      // Scroll-active: only a changed offset counts (the pass also runs
      // for resizes and content mutations). The idle fade re-arms on
      // every moving pass, so continuous scrolling never snaps off.
      if (progressLastTop !== null && vp.scrollTop !== progressLastTop) {
        progressActive.value = true;
        armProgressIdle();
      }
      progressLastTop = vp.scrollTop;
    }

    // ── Sensors: viewport scroll (passive, rAF-coalesced) + ROs ──────
    let currentViewport: HTMLElement | null = null;
    let contentRO: ResizeObserver | null = null;
    let scheduled: AnimationHandle | null = null;
    // Per-registration root cache for the content observers — roots can
    // appear AFTER register (a list mounts its box in its own mounted
    // hook), so the sense pass re-syncs the observed set each time.
    const observedRoots = new Map<HkScrollProgressHandle, HTMLElement>();

    function onViewportScroll() {
      scheduleSense();
    }

    function scheduleSense() {
      scheduled?.disconnect();
      scheduled = scheduleFrame(() => {
        scheduled = null;
        if (currentViewport) senseProgress(currentViewport);
      });
    }

    /** Keep the content RO pointed at every registered list's CURRENT
     *  root (handles may hand a new element after a slot re-render; a
     *  null root is simply not observed until it exists). */
    function syncRootObservers() {
      if (!contentRO) return;
      for (const handle of registrations) {
        const root = handle.getRoot();
        const prev = observedRoots.get(handle);
        if (root && root !== prev) {
          if (prev) contentRO.unobserve(prev);
          contentRO.observe(root);
          observedRoots.set(handle, root);
        } else if (!root && prev) {
          contentRO.unobserve(prev);
          observedRoots.delete(handle);
        }
      }
    }

    function attachViewport(vp: HTMLElement) {
      if (currentViewport === vp) return;
      detachSensors();
      currentViewport = vp;
      vp.addEventListener("scroll", onViewportScroll, { passive: true });
      contentRO = new ResizeObserver(scheduleSense);
      contentRO.observe(vp);
      // Baseline pass: preconditions hold → the pill starts hidden (not
      // active); `progressLastTop` baselines here (see its doc).
      senseProgress(vp);
    }

    /** Detach every sensor AND drop the pill state — a stale pill or a
     *  pending timer must not outlive the viewport it sensed. */
    function detachSensors() {
      if (currentViewport) {
        currentViewport.removeEventListener("scroll", onViewportScroll);
        currentViewport = null;
      }
      contentRO?.disconnect();
      contentRO = null;
      observedRoots.clear();
      scheduled?.disconnect();
      scheduled = null;
      disarmProgressIdle();
      setProgressHidden();
    }

    // Viewport resolution is reactive: the container's template ref
    // fills AFTER this component mounts (child mounted hooks run before
    // parent ref assignment), so the attach waits for the ref — a
    // standalone `viewport` prop lands on the same watcher.
    watch(resolvedViewport, (vp) => {
      if (vp) attachViewport(vp);
      else detachSensors();
    }, { immediate: true, flush: "post" });

    onBeforeUnmount(detachSensors);

    function registerProgress(handle: HkScrollProgressHandle) {
      registrations.add(handle);
      // Immediate re-sense (the dock owns registration now): a list
      // mounting into an overflowing viewport must not wait for a
      // scroll to become describable.
      if (currentViewport) senseProgress(currentViewport);
    }

    function unregisterProgress(handle: HkScrollProgressHandle) {
      registrations.delete(handle);
      const prev = observedRoots.get(handle);
      if (prev && contentRO) {
        contentRO.unobserve(prev);
        observedRoots.delete(handle);
      }
      if (currentViewport) senseProgress(currentViewport);
    }

    return () => {
      const pill = (
        <HkScrollProgressDockPill
          shown={progressShown.value}
          active={progressActive.value}
          from={progressFrom.value}
          to={progressTo.value}
          total={progressDenominator.value}
          onJump={jumpToRow}
        />
      );
      // The pill TELEPORTS to the container host (the element that is
      // position: relative) so it paints exactly where the old
      // container-attached pill did: absolute bottom-center of the
      // container, never scrolling away with the content. No host
      // (standalone) = render in place inside the scope, which the
      // consumer must position (the scope itself is display: contents
      // and provides no box).
      const host = hostSource?.value ?? null;
      return (
        <div class="hk-scroll-progress-dock-scope">
          {slots.default?.()}
          {host ? <Teleport to={host}>{pill}</Teleport> : pill}
        </div>
      );
    };
  },
});

export default HkScrollProgressDock;
