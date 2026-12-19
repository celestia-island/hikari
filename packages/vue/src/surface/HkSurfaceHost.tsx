/**
 * HkSurfaceHost — renders one deterministic surface.
 *
 * A surface is a server-authored component tree plus a data model, shipped as
 * the wire contract generated from hikari's `hikari-surface` crate
 * (`SurfaceMessage`). This component is the HOST half of that contract:
 *
 * - it keeps the node table (id → node) and the data model, applying
 *   `patchComponents` / `patchData` messages as they arrive;
 * - it renders every node through the REAL hikari component its `kind` maps
 *   to — no hand-rolled style mirrors. The classes this file writes itself are
 *   hikari's layout vocabulary (`hk-flex`, `hk-flex-row`, `hk-items-*`,
 *   `gap-N`, the established way to compose a flex box here), its OWN frame
 *   and error blocks (`hk-surface`, `hk-surface-error*`,
 *   `hk-surface-expired*`) — nothing that restates a component's own styles.
 *   The fail-closed cards read the library's `--hi-color-*` tokens, so they
 *   follow the host theme;
 * - it fails CLOSED. An unknown `kind`, a `catalogRevision` the host was not
 *   compiled against, or a node cycle renders a visible error card instead of
 *   guessing.
 *
 * # Upstreamed from shittim-chest
 *
 * This is the chest chat lane's `HkSurfaceBlock`, lifted into the library so
 * one renderer CAN serve both hosts (the workspace rule: business judgement
 * has one home, and a TSX renderer is the second half of the Rust declaration,
 * not a second source of truth). The chest copy is NOT switched over yet — it
 * still ships its own renderer, and `dataRef.ts` records that the two have
 * diverged in one behaviour and the write-back has not been synced. Four
 * chest-specific things did NOT come along, because each is a host decision
 * rather than a rendering one:
 *
 * 1. the `chat.surface.action` RPC — replaced by the [`onAction`](#onAction)
 *    prop, the single injection point. The host resolves the reply's patches
 *    and calls `applyPatches`.
 * 2. the chest-owned Chinese "surface is gone" regex — replaced by the
 *    `isGone` prop. A host knows its own error vocabulary; the library does
 *    not.
 * 3. `useToast` / `useI18n` from the chest app instance — replaced by the
 *    `onError` prop. The library has its own i18n catalogue, but the SURFACE
 *    error strings belong to whoever raised them.
 * 4. the hand-copied revision constant — imported from the generated
 *    `SURFACE_CATALOG_REVISION`, which is what the crate emits and what the
 *    host must agree with.
 *
 * Action round-trip: a node's `TypedAction.context` is a pointer MAP, not a
 * copy — this host resolves each pointer against its local dataModel and
 * hands the resolved values to `onAction`. A pointer with no value travels as
 * `null` rather than being omitted: the key set is part of what the producer
 * defined.
 */
import {
  computed,
  defineComponent,
  h,
  onUnmounted,
  ref,
  shallowRef,
  watch,
  type PropType,
  type VNode,
} from "vue";

import HkButton from "../components/HkButton";
import HkCard from "../components/HkCard";
import HkDivider from "../components/HkDivider";
import HkEmptyState from "../components/HkEmptyState";
import HkFilterBar from "../components/HkFilterBar";
import HkIcon from "../components/HkIcon";
import HkLoadMore from "../components/HkLoadMore";
import HkPagination from "../components/HkPagination";
import HkTable from "../components/HkTable";
import { HkStatCard } from "../components/HkStatCard";
import HkTag from "../components/HkTag";
import HkTrendChart from "../components/HkTrendChart";
import { SURFACE_CATALOG_REVISION } from "../generated/CatalogRevision";
import type { ComponentNodeView } from "../generated/ComponentNodeView";
// The four generated vocables that collide with names the COMPONENTS already
// own are re-exported from the package barrel under a `Surface` prefix
// (`src/index.ts`). The generated MODULES carry the unprefixed names, so a
// rename on import is what keeps this file honest: importing
// `SurfaceButtonVariant` straight from `generated/ButtonVariant` is a TS2305
// (the module does not export that name), which esbuild's type-stripping in
// vitest cannot see and `vue-tsc` can.
import type { ButtonVariant as SurfaceButtonVariant } from "../generated/ButtonVariant";
import type { StatTone as SurfaceStatTone } from "../generated/StatTone";
import type { TagVariant as SurfaceTagVariant } from "../generated/TagVariant";
import type { TrendPen as SurfaceTrendPen } from "../generated/TrendPen";
import type { SurfaceMessage } from "../generated/SurfaceMessage";

import { applyDataPatch, readPointer } from "./dataRef";
import "./HkSurfaceHost.scss";

/** The action's resolved context: field name → the value it pointed at. */
export type SurfaceActionContext = Record<string, unknown>;

/** One node, as the wire and the generated view both describe it. */
type NodeMap = Map<string, ComponentNodeView>;

function nodesFrom(components: ComponentNodeView[] | undefined): NodeMap {
  const map: NodeMap = new Map();
  for (const node of components ?? []) map.set(node.id, node);
  return map;
}

/** Fold a `patchComponents` message into a node table (immutably). */
export function applyComponentPatch(
  nodes: NodeMap,
  upserts: ComponentNodeView[] | undefined,
  removals: string[] | undefined,
): NodeMap {
  const next = new Map(nodes);
  for (const node of upserts ?? []) next.set(node.id, node);
  for (const id of removals ?? []) next.delete(id);
  return next;
}

/** `TableSize` → the component's own `size` vocabulary. */
function sizeProp(size: string): "sm" | "md" | "lg" {
  switch (size) {
    case "small":
      return "sm";
    case "large":
      return "lg";
    default:
      return "md";
  }
}

/** FlexGap → the class hikari's own FlexBox translation emits (`flex.rs`). */
function gapClass(gap: string): string {
  if (gap === "none") return "";
  // `gap1` → `gap-1`; the value already carries the step, so insert the dash.
  return gap.startsWith("gap") ? `gap-${gap.slice(3)}` : "";
}

const ALIGN_CLASS: Record<string, string> = {
  start: "hk-items-start",
  center: "hk-items-center",
  end: "hk-items-end",
  stretch: "hk-items-stretch",
  baseline: "hk-items-baseline",
};

const WRAP_CLASS: Record<string, string> = {
  noWrap: "hk-flex-nowrap",
  wrap: "hk-flex-wrap",
  wrapReverse: "hk-flex-wrap-reverse",
};

export const HkSurfaceHost = defineComponent({
  name: "HkSurfaceHost",
  props: {
    /** The opening message. Later patches arrive through `applyPatches`. */
    surface: {
      type: Object as PropType<Extract<SurfaceMessage, { type: "openSurface" }>>,
      required: true,
    },
    /**
     * The host injection point: a node raised `event` with its `context`
     * resolved against the local data model. Resolve to the patches the
     * server answered with (they are applied to the same node table and data
     * model the opening message built), or to nothing.
     *
     * Rejecting marks the surface expired when `isGone` says the server no
     * longer holds it, and reaches `onError` otherwise. Never swallowed.
     */
    onAction: {
      type: Function as PropType<
        (event: string, context: SurfaceActionContext) => Promise<SurfaceMessage[] | void> | void
      >,
      required: true,
    },
    /**
     * Does this error mean "the server no longer holds this surface"? The
     * host owns its own error vocabulary (RPC codes, HTTP shapes, wording),
     * so the predicate is injected. Default: never — a transport failure must
     * NOT be read as expiry, which would hide a connectivity problem behind a
     * rebuild prompt.
     */
    isGone: {
      type: Function as PropType<(error: unknown) => boolean>,
      default: () => () => false,
    },
    /**
     * Every failure that is not an expiry. Defaults to `console.error` rather
     * than silence: a surface that failed must reach a human.
     */
    onError: {
      type: Function as PropType<(error: unknown) => void>,
      default: undefined,
    },
    /** Rebuild callback: the expired card's button calls this. */
    onRebuild: { type: Function as PropType<() => void | Promise<void>>, default: undefined },
  },
  setup(props) {
    const nodes = shallowRef<NodeMap>(nodesFrom(props.surface.components));
    const dataModel = shallowRef<unknown>(props.surface.data);

    /** Set when the server says this surface is gone (expired / unknown id). */
    const expired = ref(false);
    /** The id of the button whose action is in flight. */
    const pendingId = ref<string | null>(null);
    /** The id of the button that just succeeded (brief confirmation). */
    const confirmedId = ref<string | null>(null);
    let confirmTimer: ReturnType<typeof setTimeout> | null = null;

    const revisionMatches = computed(
      () => props.surface.catalogRevision === SURFACE_CATALOG_REVISION,
    );

    // A host may swap the whole surface (a different row, a different
    // conversation) without unmounting this component. The node table and the
    // data model are copied into refs at setup, so without this the render would
    // keep showing the OLD surface while `props.surface` said otherwise. The
    // resets are part of the same contract: a fresh surface is neither gone nor
    // mid-action.
    // The 1200ms confirmation timer outlives the component if the host
    // unmounts mid-flight: it would write `confirmedId` into a scope that no
    // longer exists (a leaked timer per cancelled action, and a Vue warning
    // on the next tick). Clear it on teardown.
    onUnmounted(() => {
      if (confirmTimer) {
        clearTimeout(confirmTimer);
        confirmTimer = null;
      }
    });

    watch(
      () => props.surface,
      (next) => {
        nodes.value = nodesFrom(next.components);
        dataModel.value = next.data;
        expired.value = false;
        pendingId.value = null;
        confirmedId.value = null;
        // The confirmation timer belongs to the OLD surface: left armed, it
        // would fire after the swap and mark the new surface as confirmed.
        if (confirmTimer) {
          clearTimeout(confirmTimer);
          confirmTimer = null;
        }
      },
    );

    /** Apply one server-sent message. Returns false for a mismatched surface. */
    function applyPatch(patch: SurfaceMessage): boolean {
      if (patch.surfaceId !== props.surface.surfaceId) return false;
      switch (patch.type) {
        case "openSurface":
          nodes.value = nodesFrom(patch.components);
          dataModel.value = patch.data;
          return true;
        case "patchComponents":
          nodes.value = applyComponentPatch(nodes.value, patch.upserts, patch.removals);
          return true;
        case "patchData":
          dataModel.value = applyDataPatch(dataModel.value, patch.set, patch.removals);
          return true;
        case "closeSurface":
          expired.value = true;
          return true;
      }
    }

    /** Fold an action reply's patches in. */
    function applyPatches(patches: SurfaceMessage[] | undefined): void {
      for (const patch of patches ?? []) applyPatch(patch);
    }

    /**
     * Resolve the action's `context` pointer map against the LOCAL model.
     * A pointer with no value is passed through as `null` rather than
     * omitted: the key set is part of what the producer defined, and a
     * missing key would read as "the client never had this field".
     */
    function resolveContext(context: Record<string, string> | undefined): SurfaceActionContext {
      const resolved: SurfaceActionContext = {};
      for (const [key, pointer] of Object.entries(context ?? {})) {
        const value = readPointer(dataModel.value, pointer);
        resolved[key] = value === undefined ? null : value;
      }
      return resolved;
    }

    /**
     * Run a node's action. `extraPayload` carries values only a CONTROL
     * knows (the pager's target page): they are merged into the resolved
     * context under their own key, after the pointers — the producer's
     * context never names a key a control would shadow.
     */
    async function runAction(
      node: ComponentNodeView,
      extraPayload: SurfaceActionContext = {},
    ): Promise<void> {
      const action = node.action;
      if (!action || pendingId.value) return;
      pendingId.value = node.id;
      confirmedId.value = null;
      if (confirmTimer) {
        clearTimeout(confirmTimer);
        confirmTimer = null;
      }
      try {
        const patches = await props.onAction(action.event, {
          ...resolveContext(action.context),
          ...extraPayload,
        });
        applyPatches(patches ?? undefined);
        // Success state: a brief confirmation on the button itself.
        confirmedId.value = node.id;
        confirmTimer = setTimeout(() => {
          if (confirmedId.value === node.id) confirmedId.value = null;
        }, 1200);
      } catch (error) {
        // Never `catch {}`: every failure reaches a human. A surface the
        // server no longer holds gets the expired card (with rebuild); any
        // other failure goes to the host's error sink, because the block
        // itself is still valid.
        if (props.isGone(error)) {
          expired.value = true;
        } else if (props.onError) {
          props.onError(error);
        } else {
          console.error("[hk-surface] action failed", error);
        }
      } finally {
        pendingId.value = null;
      }
    }

    function renderError(title: string, detail: string): VNode {
      return h("div", { class: "hk-surface-error", role: "alert" }, [
        h("div", { class: "hk-surface-error-title" }, title),
        h("div", { class: "hk-surface-error-detail" }, detail),
      ]);
    }

    /**
     * Render one node. `path` guards against a cycle: a child pointing back up
     * its own ancestry is a malformed tree, not something to render until the
     * stack blows.
     */
    function renderNode(id: string, path: ReadonlySet<string>): VNode | null {
      const node = nodes.value.get(id);
      if (!node) {
        // A dangling child id (producer bug, or a patch that removed a node
        // still referenced) must be visible, not silently blank.
        return renderError("Unknown node", id);
      }
      if (path.has(id)) return renderError("Node cycle", id);
      const nextPath = new Set(path);
      nextPath.add(id);
      const kids = () =>
        (node.children ?? [])
          .map((childId) => renderNode(childId, nextPath))
          .filter((v): v is VNode => v !== null);

      const actionable = node.action ? { onClick: () => void runAction(node) } : {};
      // Narrowed once so the icon closure captures a `string`, not
      // `string | undefined`: the wire type is the closed `SurfaceIcon`
      // enum, so this is exactly the name to hand `HkIcon`.
      const iconNode = node.kind === 'emptyState' ? node.icon : undefined;

      switch (node.kind) {
        case "card":
          return h(
            HkCard,
            { title: node.title, padded: node.padded, "data-surface-node": id },
            { default: () => kids() },
          );

        case "row":
        case "column": {
          const isRow = node.kind === "row";
          // The FULL class list the Rust `FlexBox` emits, defaults included.
          // Spelling only the non-default modifiers (what this host did when
          // it lived in chest) leaned on `justify-start` / `flex-nowrap`
          // being the CSS defaults — true today, and exactly the kind of
          // latent coupling the parity suite cannot see. The Rust half writes
          // every class the box owns, so this half does too.
          const classes = [
            "hk-flex",
            isRow ? "hk-flex-row" : "hk-flex-col",
            ALIGN_CLASS[node.align],
            "hk-justify-start",
            isRow ? WRAP_CLASS[node.wrap] : WRAP_CLASS.noWrap,
            gapClass(node.gap),
          ]
            .filter(Boolean)
            .join(" ");
          return h("div", { class: classes, "data-surface-node": id }, kids());
        }

        case "statCard":
          return h(HkStatCard, {
            label: node.label,
            value: node.value,
            tone: node.tone as SurfaceStatTone,
            hint: node.hint,
            unit: node.unit,
            pct: node.pct,
            "data-surface-node": id,
          });

        case "trendChart":
          return h(HkTrendChart, {
            pens: node.pens as unknown as SurfaceTrendPen[],
            height: node.height,
            timeWindowMs: node.timeWindowMs,
            showThresholds: node.showThresholds,
            "data-surface-node": id,
          });

        case "button":
          return h(HkButton, {
            variant: node.variant as SurfaceButtonVariant,
            disabled: node.disabled || pendingId.value === id,
            loading: pendingId.value === id,
            label: confirmedId.value === id ? `${node.label} ✓` : node.label,
            "data-surface-node": id,
            "data-surface-pending": pendingId.value === id ? "true" : undefined,
            ...actionable,
          });

        case "tag":
          return h(
            HkTag,
            { variant: node.variant as SurfaceTagVariant, "data-surface-node": id },
            { default: () => node.label },
          );

        case "divider":
          return h("div", { "data-surface-node": id }, [h(HkDivider)]);

        case "table": {
          // The wire keeps cells POSITIONAL (index-aligned with `columns`),
          // because that is the shape the Rust component consumes. Vue's
          // `HkTable` reads `row[column.key]` instead, so the two spellings are
          // bridged here — the ONE place the difference exists, rather than in
          // the contract, which cannot hold both.
          const rows = node.rows.map((row) => {
            const mapped: Record<string, unknown> = {};
            node.columns.forEach((column, index) => {
              mapped[column.key] = row.cells[index] ?? "";
            });
            return mapped;
          });
          return h(HkTable, {
            columns: node.columns,
            rows,
            caption: node.caption,
            size: sizeProp(node.size),
            bordered: node.bordered,
            striped: node.striped,
            hover: node.hover,
            sortable: node.sortable,
            stickyHeader: node.stickyHeader,
            selectable: node.selectable,
            draggable: node.draggable,
            copyCells: node.copyCells ?? true,
            // The row-actions column is a per-row GATE in this component and a
            // per-row verdict on the wire; the gate resolves the row's own
            // verdict, so the function form is the one that maps.
            // `HkRowManageGate` speaks `true | false | "disabled"`; the wire
            // speaks `on | disabled | off`. `off` is the gate's `false`, so the
            // mapping is total and stays inside the component's own vocabulary.
            manageable: node.manageable
              ? (row: Record<string, unknown>) => {
                  const verdict = node.rows[rows.indexOf(row)]?.actions ?? "on";
                  return verdict === "disabled" ? ("disabled" as const) : verdict === "off" ? false : true;
                }
              : false,
            emptyText: node.emptyText ?? "",
            "data-surface-node": id,
            // The `action` is the table's row-level event, so it rides the
            // component's own emits — NOT a root `onClick`. The previous
            // shape spread `...actionable` onto the root, so ANY click (a
            // header cell, the select-all box, the drag grip, the empty row)
            // dispatched it, while the ⋯ trigger — the very control the
            // contract's own words name — stayed silent (HkRowActions stops
            // propagation). Measured on the shipped fixture: 5 of 6 targets
            // fired, the trigger did not.
            ...(node.action
              ? {
                  onManage: () => void runAction(node),
                  onReorder: () => void runAction(node),
                }
              : {}),
          });
        }

        case "filterBar":
          // `popover` is DECLARED on the wire and REFUSED by both renderers.
          // Vue's popover shape puts its panel in a `<Teleport>`, which is not
          // part of an SSR document, so "the same fixture renders the same page
          // body" cannot be executed for it. The Rust half refuses it BY NAME
          // (`RenderError::UnsupportedKind`); returning the inline bar here
          // instead would be worse than refusing — a producer that shipped
          // `mode: "popover"` would get an ERROR CARD on one host and a
          // silently DIFFERENT page on the other, which is exactly the
          // one-sided-prop failure this contract exists to prevent.
          if (node.mode !== "inline") {
            return renderError(
              "Unsupported component",
              `kind=filterBar/${node.mode} node=${id}`,
            );
          }
          return h(
            HkFilterBar,
            {
              mode: "inline",
              activeCount: node.activeCount,
              label: node.label,
              disabled: node.disabled,
              "data-surface-node": id,
              // The `action` is the bar's RESET verb, so it rides the
              // component's own `reset` emit — NOT a root `onClick`. The
              // previous shape spread `...actionable` onto the root, so a
              // click on any FIELD fired the reset (and `disabled` did not
              // gate it), while the actual Reset button was wired correctly
              // by the component itself. Measured: clicking `.hk-filter-bar-
              // fields` dispatched the action.
              ...(node.action ? { onReset: () => void runAction(node) } : {}),
            },
            { default: () => kids() },
          );

        case "loadMore":
          return h(HkLoadMore, {
            state: node.state,
            shown: node.shown,
            total: node.total,
            "data-surface-node": id,
            ...(node.action ? { onLoadMore: () => void runAction(node) } : {}),
          });

        case "pager":
          // The `action` is a PAGE REQUEST, so it rides the component's own
          // emits — NOT a root onClick on the bar. The payload carries the
          // TARGET page (the wire contract's context holds the pointers; the
          // page itself is the control's own value, resolved by the control
          // that pressed it).
          return h(HkPagination, {
            page: node.page,
            pageCount: node.pageCount,
            total: node.total,
            pageSize: node.pageSize,
            disabled: node.disabled,
            // The wire speaks `small | medium | large`; the component's prop
            // is `sm | md | lg`. Mapped through the same `sizeProp` every
            // other sized kind uses — a bare cast here rendered the wire words
            // straight into the class list (`hk-pagination-small`), which the
            // sheet does not style (round-1 review).
            size: sizeProp(node.size ?? "medium"),
            showTotal: node.showTotal,
            showSizer: node.showSizer,
            siblings: node.siblings,
            "data-surface-node": id,
            ...(node.action
              ? {
                  "onUpdate:page": (page: number) => {
                    void runAction(node, { page });
                  },
                  onChange: (page: number) => {
                    void runAction(node, { page });
                  },
                }
              : {}),
          });

        case "emptyState":
          return h(
            HkEmptyState,
            {
              title: node.title,
              description: node.description,
              loading: node.loading,
              fit: node.fit,
              boxed: node.boxed,
              "data-surface-node": id,
            },
            {
              // The wire carries a TYPED icon (the closed `SurfaceIcon`
              // vocabulary) and degrades the action slot to `children`; both
              // ride the slots Vue already has, so the component renders
              // exactly what it would for a hand-written caller.
              icon: iconNode
                ? () => h(HkIcon, { name: iconNode, size: 32 })
                : undefined,
              action: () => kids(),
            },
          );

        default:
          // Closed allow-list: a kind this host does not know means the
          // producer is ahead of (or behind) our catalog. Refuse visibly.
          return renderError(
            "Unsupported component",
            `kind=${(node as { kind: string }).kind} node=${id}`,
          );
      }
    }

    function renderExpired(): VNode {
      const children: VNode[] = [
        h("div", { class: "hk-surface-expired-title" }, "Surface expired"),
        h(
          "div",
          { class: "hk-surface-expired-detail" },
          "This surface is no longer held by the server. Rebuild it to continue.",
        ),
      ];
      if (props.onRebuild) {
        children.push(
          h(HkButton, {
            variant: "secondary",
            size: "sm",
            label: "Rebuild",
            onClick: () => void props.onRebuild?.(),
          }),
        );
      }
      return h("div", { class: "hk-surface-expired", role: "status" }, children);
    }

    return () => {
      if (!revisionMatches.value) {
        return renderError(
          "Catalog revision mismatch",
          `surface=${props.surface.catalogRevision} host=${SURFACE_CATALOG_REVISION}`,
        );
      }
      if (expired.value) return renderExpired();

      // The root is the first node that no other node claims as a child —
      // the contract ships a flat list, so the entry point has to be
      // derived. A PURE cycle claims every node, leaving no root; render the
      // first node anyway so the cycle guard reports it instead of the tree
      // silently vanishing behind "empty surface".
      const claimed = new Set<string>();
      for (const node of nodes.value.values()) {
        for (const childId of node.children ?? []) claimed.add(childId);
      }
      const all = [...nodes.value.values()];
      const roots = all.filter((node) => !claimed.has(node.id));
      if (all.length === 0) return renderError("Empty surface", "no root component");
      const entryPoints = roots.length > 0 ? roots : all.slice(0, 1);

      return h(
        "div",
        {
          class: "hk-surface",
          "data-surface-id": props.surface.surfaceId,
          "data-surface-revision": props.surface.catalogRevision,
        },
        entryPoints.map((node) => renderNode(node.id, new Set())),
      );
    };
  },
});

export default HkSurfaceHost;
