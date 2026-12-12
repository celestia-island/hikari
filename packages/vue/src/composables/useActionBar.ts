import { computed, inject, onScopeDispose, provide, ref, type Ref, type VNode } from "vue";

/**
 * Unified page action bar.
 *
 * A layout (`HkAdminShell`) calls `provideActionBar()` once and renders
 * `actions.value` (top-right buttons) and `center.value` (the header
 * centre group) in its header. Any descendant view then registers its own
 * top-bar buttons (filter trigger, refresh, add, search, …) via
 * `useActionBar().setActions(() => [...], slot)` in its setup — the header
 * updates reactively. Registrations are ADDITIVE and render in SLOT order:
 * a page that registers its filter trigger and then its refresh still gets
 * [filter][search] left-to-right in the header (the user direction's
 * filter-left rule; the refresh slot it also named was retired 2026-12-03).
 *
 * **Slot ordering (2026-10-11 standardization)**: registrations declare
 * their PURPOSE slot; the cluster renders canonical slots by rank
 * ([create | primary][filter][search][window]) and customs after them, stuffed
 * right-to-left in join order — see PageActionSlot below. The
 * registration CALL ORDER no longer influences the cluster. The grammar's
 * normative home (slot order, ranks, exempt edges) is the design doc
 * `design/page-chrome.md` (nine locales); the rank table below is its
 * runtime mirror. The REFRESH slot is retired (2026-12-03 ruling: pages
 * poll through `useAutoRefresh`, and the bottom-left status light reports
 * data that stopped following) — `PageActionSlot.Refresh` survives only as
 * a deprecated enum member so a stale registration names something.
 *
 * **Why a render function, not VNodes?** VNodes are single-use: once Vue
 * patches them into the DOM, re-using the same VNode object on the next
 * render cycle causes event handlers to silently detach (the click works
 * the first time but not after a re-render). Storing a function that returns
 * fresh VNodes ensures each render cycle gets a clean set with intact
 * event handlers.
 *
 * **The centre slot** (2026-09-28): the second header zone pages can own —
 * a filter / mode button group rendered in the header's true centre, the
 * console face of the chat frontend's top-centre tab strip (报告审阅 /
 * 节点概览 / 历史记录). Same registration contract, same per-scope
 * lifetime: a view whose filter is a small closed enum renders it there
 * (HkTabs segmented) instead of a filter card inside the page body.
 * DELIVERY (2026-11-23): the layout's header slot receives the renderer as
 * its `center` payload field — HkFaceShell reads the bar it sits under
 * through `useActionBarCenter()` and HkAdminShell relays the same field
 * beside `actions`, so a page registers once and the host never touches
 * the composable to render it.
 *
 * **The hud slot** (2026-12-03, portable from shittim-chest's local copy of
 * this module): the third zone pages can own — read-only INDICATORS (a
 * scene's FPS tag, a streaming counter, a queue depth). The channel carries
 * the registration only; WHERE the band renders is the rendering layout's
 * business, because only that layout knows what else shares the edge. A
 * layout with a readout area reads it through {@link useActionBarHud} and
 * decides — from `has()` inside its own render — whether to mount the band
 * at all. No shipped layout renders the zone today (`HkFaceShell` has no
 * readout area and the admin header has no readout slot), so a console page
 * that needs one extends its header first; the first consumer is a host
 * layout (chest's chat header, whose placement is chest's own geometry).
 * Same per-scope lifetime as the other zones: the registering view's
 * readout lives exactly as long as the view (a later registration REPLACES
 * it, the `setCenter` rule), so a plugin surface configures its own readout
 * without touching the layouts. HUD entries are INDICATORS, never controls:
 * a renderer must not render interactive chrome (buttons belong to
 * `setActions`).
 */

/** A function that produces fresh VNodes for the action bar on each render. */
export type ActionBarRenderer = () => VNode[];

/**
 * The canonical top-right cluster slots (2026-10-11 standardization, user
 * direction): every button declares its PURPOSE, and the cluster renders
 * by the slot's canonical rank — [create | primary][filter][search][window]
 * — regardless of registration order. A button whose purpose is not in
 * the enum is a CUSTOM slot: customs ride AFTER the canonical ranks,
 * stuffed 由右往左 — the zone's right edge (adjacent to the global
 * search) takes the FIRST-registered custom, the next one lands to its
 * LEFT — so the enum zone never gets displaced and customs never
 * interleave with it.
 *
 * Adding a canonical purpose = add the key here AND its rank in
 * SLOT_RANK below (one place, test-pinned); everything else registers as
 * its own custom slot string and inherits the stuffing rule.
 */
export const PageActionSlot = {
  /** The page's primary create action (the plus). */
  Create: "create",
  /** The page's primary NON-create action (2026-12-12): the one thing the
   *  page is for when that is not creating an entity — connect, open a
   *  session, run. A SOLID, LABELLED button with the page's OWN glyph,
   *  seated at the cluster's left edge like a create (same rank). A page
   *  declares a create OR a primary, never both: two rank-0 entries would
   *  both render, tie-broken by registration order. */
  Primary: "primary",
  /** The page's filter trigger. */
  Filter: "filter",
  /** The page's search trigger (the list scaffold's keyword panel;
   * canonical since the scaffold landed — the old per-page
   * "Search = refetch" buttons rode custom slots). */
  Search: "search",
  /** RETIRED (2026-12-03): the per-page refresh button is gone family-wide.
   *  Kept as a deprecated member so a stale registration still names its
   *  purpose; it has no rank, so it renders with the customs.
   *  @deprecated Use `useAutoRefresh` for a list page, or nothing at all. */
  Refresh: "refresh",
  /** A page's secondary-window opener (2026-11-04 user direction): an
   * icon button that opens a window/panel holding dynamic content the
   * page must NOT expand inline (凭据、部署助手等一切动态内容都收下一级
   * 的窗口内). The window itself stays the page's own (HkAdaptiveDialog);
   * only the OPENING affordance is header chrome. */
  Window: "window",
} as const;
export type PageActionSlotValue = (typeof PageActionSlot)[keyof typeof PageActionSlot];

/**
 * Canonical ranks — lower renders further LEFT. This is the ONE ranking
 * table (runtime mirror of the page-chrome grammar). Deliberately NOT
 * exported: consumers order through `orderActionRegistrations` and pin
 * the order in tests, so adding a canonical purpose stays a two-line
 * change (key above + rank here) with the test suite as the tripwire.
 */
const SLOT_RANK: Record<string, number> = {
  [PageActionSlot.Create]: 0,
  // The primary action shares the create's left edge: the same
  // grammatical seat ("the page's main entry"), just not a create.
  [PageActionSlot.Primary]: 0,
  [PageActionSlot.Filter]: 1,
  [PageActionSlot.Search]: 2,
  // No Refresh rank: the slot is retired (2026-12-03) — a registration that
  // still names it is a leftover, and it sorts with the customs.
  [PageActionSlot.Window]: 3,
};

/** A setActions registration: the renderer plus its declared slot. */
export interface ActionBarRegistration {
  renderer: ActionBarRenderer;
  /** The button's purpose — a canonical PageActionSlot or a custom
   *  string; REQUIRED for every registration (the ordering key). */
  slot: string;
  /** Registration sequence (disambiguates same-slot entries). */
  seq: number;
}

/**
 * Sort registrations into render order: canonical slots by rank; customs
 * after them, stuffed right-to-left (first-registered = rightmost, so
 * the customs zone grows LEFTWARD — reverse registration order).
 * Exported pure for the unit pin.
 */
export function orderActionRegistrations(regs: ActionBarRegistration[]): ActionBarRegistration[] {
  const canonical = regs
    .filter((r) => r.slot in SLOT_RANK)
    .sort((a, b) => SLOT_RANK[a.slot] - SLOT_RANK[b.slot] || a.seq - b.seq);
  const customs = regs.filter((r) => !(r.slot in SLOT_RANK)).sort((a, b) => b.seq - a.seq);
  return [...canonical, ...customs];
}

interface ActionBarContext {
  /** Every registered top-right entry (renderer + declared slot); the
   *  public `actions` computed serves them in SLOT order — a page may
   *  own SEVERAL (create, filter trigger, refresh, customs), and the
   *  order no longer depends on the composable call sequence. */
  actionRegistrations: Ref<ActionBarRegistration[]>;
  /** Per-PROVIDER registration sequence — one counter for every scope
   *  sharing this bar, so cross-component customs tie on nothing (the
   *  stuffing rule's seq comparison must be globally monotonic). */
  nextSeq: () => number;
  /** Ordered renderers (what the header renders) — derived. */
  actions: Ref<ActionBarRenderer[]>;
  center: Ref<ActionBarRenderer | null>;
  /** The renderer for the shell FOOTER's centre slot (a page-level subject
   *  switcher: a dropdown over the page's own subjects). `null` when the
   *  page registers none, so the layout hands its footer no dead wrapper. */
  footerCenter: Ref<ActionBarRenderer | null>;
  /** The hud zone's renderer — the readouts a view shows in the layout's
   *  readout area (see the module doc's hud slot note). `null` when the page
   *  registers none, so a layout with a readout area mounts no empty one; a
   *  view owns exactly one (setting it again REPLACES the previous
   *  registration). */
  hud: Ref<ActionBarRenderer | null>;
}

const KEY = Symbol("action-bar");

export function provideActionBar() {
  const actionRegistrations = ref<ActionBarRegistration[]>([]);
  let seqCounter = 0;
  const nextSeq = () => seqCounter++;
  const ctx: ActionBarContext = {
    actionRegistrations,
    nextSeq,
    actions: computed(() =>
      orderActionRegistrations(actionRegistrations.value).map((r) => r.renderer),
    ),
    center: ref<ActionBarRenderer | null>(null),
    footerCenter: ref<ActionBarRenderer | null>(null),
    hud: ref<ActionBarRenderer | null>(null),
  };
  provide(KEY, ctx);
  return ctx;
}

/**
 * The enclosing bar's CENTRE renderer, for LAYOUTS that hand their header
 * slot a payload but do not own the bar themselves (HkFaceShell): whoever
 * provides the bar above the layout — HkAdminShell in the admin face, a
 * host's own `provideActionBar()` in a bespoke one — is the single source,
 * and the renderer handed out stays a FUNCTION so the read of
 * `center.value` happens inside the consumer's own render effect (the
 * registration therefore repaints the header that renders it).
 *
 * `undefined` when nothing provides a bar above: layouts keep the payload
 * field ABSENT then, instead of handing every face an always-empty
 * renderer that would make a header mount a centre wrapper for nothing.
 *
 * Call in setup — it injects.
 */
export function useActionBarCenter(): ActionBarRenderer | undefined {
  const ctx = inject<ActionBarContext | null>(KEY, null);
  if (!ctx) return undefined;
  return () => ctx.center.value?.() ?? [];
}

/**
 * The enclosing bar's FOOTER-CENTRE renderer — the footer twin of
 * {@link useActionBarCenter}, for the same reason and with the same contract:
 * a page-level SUBJECT switcher (a dropdown over the page's own subjects —
 * "which group am I editing", "which module am I in") must not live in a list
 * above the content that re-renders what is below it. The shell footer's
 * centre band is where the family puts it (`HkFaceShell`'s footer payload
 * carries this renderer as `centre`).
 *
 * `undefined` when nothing provides a bar: layouts keep the payload field
 * ABSENT then, instead of handing every face an always-empty wrapper.
 *
 * Read it in a component BELOW the provider. Called in the SAME scope that
 * just ran `provideActionBar()`, this returns `undefined` on that scope's own
 * read — the registration is visible to descendants only, so the footer band
 * must be a CHILD of whoever provides the bar (the page registers, the shell
 * renders). A page that needs its own centre payload therefore provides the
 * bar above the layout that renders it, never beside it.
 *
 * Call in setup — it injects.
 */
/** The `has` / `render` pair a layout reads from a single-renderer action-bar
 *  zone — the footer centre ({@link useActionBarFooterCenter}) and the hud
 *  ({@link useActionBarHud}) share this one shape. */
export interface ActionBarChannel {
  /** True while a registration exists. Reading it inside a render collects
   *  the dependency, which is how the consuming layout decides whether to
   *  hand its slot a renderer at all (an absent field, not an empty
   *  wrapper). */
  has: () => boolean;
  /** The registered renderer (fresh VNodes per call — never cache them). */
  render: () => VNode[];
}

export function useActionBarFooterCenter(): ActionBarChannel | undefined {
  const ctx = inject<ActionBarContext | null>(KEY, null);
  if (!ctx) return undefined;
  return {
    has: () => ctx.footerCenter.value !== null,
    render: () => ctx.footerCenter.value?.() ?? [],
  };
}

/**
 * The enclosing bar's HUD (readout) channel — the same pair as
 * {@link useActionBarFooterCenter} (see it for why the pair is `has` +
 * `render` rather than a bare renderer) applied to the third zone: a mounted
 * view's read-only indicators (a scene's live FPS tag, a streaming counter),
 * registered through `useActionBar().setHud`. A layout that owns a readout
 * area reads it here; `has()` is read INSIDE that layout's render, so a
 * registration arriving after the first render still repaints the band, and a
 * layout with no registration renders no empty band.
 *
 * `undefined` when nothing provides a bar: such a layout keeps its readout
 * band ABSENT instead of mounting an always-empty one.
 *
 * Call in setup — it injects.
 */
export function useActionBarHud(): ActionBarChannel | undefined {
  const ctx = inject<ActionBarContext | null>(KEY, null);
  if (!ctx) return undefined;
  return {
    has: () => ctx.hud.value !== null,
    render: () => ctx.hud.value?.() ?? [],
  };
}

export function useActionBar() {
  const ctx = inject<ActionBarContext | null>(KEY, null);
  if (!ctx) {
    // No provider (e.g. outside any layout) — inert refs keep the
    // return type uniform (consumers read `actions.value` without
    // null-narrowing), while the setters stay silent no-ops.
    return {
      setActions: (_renderer: ActionBarRenderer, _slot: string) => {},
      clearActions: () => {},
      actions: ref<ActionBarRenderer[]>([]),
      setCenter: (_renderer: ActionBarRenderer) => {},
      clearCenter: () => {},
      center: ref<ActionBarRenderer | null>(null),
      setFooterCenter: (_renderer: ActionBarRenderer) => {},
      clearFooterCenter: () => {},
      footerCenter: ref<ActionBarRenderer | null>(null),
      setHud: (_renderer: ActionBarRenderer) => {},
      clearHud: () => {},
      hud: ref<ActionBarRenderer | null>(null),
    };
  }
  return {
    setActions: (renderer: ActionBarRenderer, slot: string) => {
      // ADDITIVE registration: a page composes several buttons (create,
      // filter trigger, refresh, customs) by calling this once per
      // affordance, each declaring its PURPOSE slot — the cluster's
      // render order comes from the slot ranks, never the call
      // sequence. The identity guard keeps the dispose of one
      // registration (a crossfade overlap, an unmount) from clearing
      // its siblings.
      if (!ctx.actionRegistrations.value.some((r) => r.renderer === renderer)) {
        ctx.actionRegistrations.value = [
          ...ctx.actionRegistrations.value,
          { renderer, slot, seq: ctx.nextSeq() },
        ];
      }
      // Auto-clear when this view's effect scope dies so buttons never
      // outlive the page that registered them.
      onScopeDispose(() => {
        ctx.actionRegistrations.value = ctx.actionRegistrations.value.filter(
          (r) => r.renderer !== renderer,
        );
      });
    },
    clearActions: () => {
      ctx.actionRegistrations.value = [];
    },
    actions: ctx.actions,
    setCenter: (renderer: ActionBarRenderer) => {
      ctx.center.value = renderer;
      onScopeDispose(() => {
        if (ctx.center.value === renderer) {
          ctx.center.value = null;
        }
      });
    },
    clearCenter: () => {
      ctx.center.value = null;
    },
    center: ctx.center,
    setFooterCenter: (renderer: ActionBarRenderer) => {
      // Same per-scope lifetime as setCenter: the switcher disappears with
      // the view that owns the subjects.
      ctx.footerCenter.value = renderer;
      onScopeDispose(() => {
        if (ctx.footerCenter.value === renderer) {
          ctx.footerCenter.value = null;
        }
      });
    },
    clearFooterCenter: () => {
      ctx.footerCenter.value = null;
    },
    footerCenter: ctx.footerCenter,
    setHud: (renderer: ActionBarRenderer) => {
      // Same per-scope lifetime as setCenter: the readout lives exactly as
      // long as the view that shows it, and the identity guard keeps a
      // leaving view's dispose from clearing a readout that already
      // replaced it (the crossfade instant).
      ctx.hud.value = renderer;
      onScopeDispose(() => {
        if (ctx.hud.value === renderer) {
          ctx.hud.value = null;
        }
      });
    },
    clearHud: () => {
      ctx.hud.value = null;
    },
    hud: ctx.hud,
  };
}
