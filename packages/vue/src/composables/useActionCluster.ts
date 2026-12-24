import {
  computed,
  defineComponent,
  h,
  isVNode,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type Component,
  type ComputedRef,
  type Ref,
  type VNode,
} from "vue";
import { Filter, MoreHorizontal, Search } from "lucide-vue-next";

import HkButton from "../components/HkButton";
import HkFilterTrigger from "../components/HkFilterTrigger";
import HIcon from "../components/HkIcon";
import HkIconButton from "../components/HkIconButton";
import HkMenu, { type HkMenuItem } from "../components/HkMenu";
import HkSearchTrigger from "../components/HkSearchTrigger";
import { useI18n } from "../i18n/context";
import { useBreakpoint } from "../runtime/useBreakpoint";
import { useChromeActionSize } from "./useChromeActionSize";

/**
 * Action-cluster overflow (2026-12-25 user direction).
 *
 * The shared balanced header is a three-track grid: two equal `1fr` wings
 * around a shrinkable centre column. A wing's min-content floor wins over
 * its flex share as soon as its contents outgrow that share, which is how a
 * crowded top-right cluster pushed the centred page switcher off the
 * viewport's middle on a phone. `useActionCluster` is the family fix: the
 * cluster measures the resolved wing tracks and folds trailing actions into
 * ONE "…" trigger until the end wing stops outgrowing the start wing. Only
 * actions whose label already exists (the same localized string the icon
 * button's tooltip / aria-label uses) can fold, so every overflow row is a
 * real translated control, never a glyph alone.
 *
 * Contract:
 * - `items` are in VISUAL order, most important first. Folding consumes a
 *   suffix of the list (so the page's Create / Primary entry, or the first
 *   custom action, survives longest). `foldedItems` is the menu order —
 *   the fold order — so the rightmost header button reads first, matching
 *   the order the user loses them from the row.
 * - The folded actions stay MOUNTED in an invisible host layered over the
 *   "…" trigger. Their own popovers keep their anchors, and selecting a menu
 *   row simply clicks the hidden original button. This is what lets the
 *   menu host arbitrary page-registered actions (filter panels, search
 *   popovers, create dialogs) without another per-action wiring contract.
 * - Measurement reads `getComputedStyle(header).gridTemplateColumns`: the
 *   resolved wing tracks ARE the layout truth (no second copy of the
 *   breakpoint / width logic). Folding stops when the end track is no longer
 *   wider than the start track; a fold that never narrows the end track is
 *   reverted (one icon replaced by one icon buys nothing). Outside a
 *   `.s-balanced-header` grid the composable is inert and renders every
 *   item inline.
 * - The composable owns no DOM shell: the caller renders `visibleItems`
 *   with its existing wrappers, splices `renderOverflow()` after them, and
 *   keeps its fixed trailing chrome (notification bell, settings gear,
 *   window controls). Fixed chrome participates in the grid tracks
 *   automatically, so it never needs to be passed in.
 */

/** One foldable action in the cluster. */
export interface HkActionClusterItem {
  key: string;
  /** The rendered original trigger — kept mounted (visibly or in the
   *  hidden folded host) so popovers anchor and clicks proxy through. */
  vnode: VNode;
  /** Localized row text — always the same string as the button's tooltip. */
  label: string;
  /** Leading glyph for the overflow row (a component, e.g. a lucide icon). */
  icon?: Component;
  disabled?: boolean;
}

/** Resolved grid tracks: [start wing, centre, end wing], in px. */
type HeaderTracks = [number, number, number];

const TRACK_EPS = 0.5;
const HEADER_SELECTOR = ".s-balanced-header";
const CENTER_SELECTOR = ".s-header-wing-center";
const START_SELECTOR = ".s-header-wing-start";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isIconComponent(value: unknown): value is Component {
  if (typeof value === "function") return true;
  if (!isRecord(value)) return false;
  return (
    typeof value.render === "function" ||
    typeof value.setup === "function" ||
    "__vccOpts" in value
  );
}

function vnodeProps(vnode: VNode): Record<string, unknown> | null {
  const props: unknown = vnode.props;
  return isRecord(props) ? props : null;
}

const namedIconCache = new Map<string, Component>();

/** An `HIcon`-named glyph as a menu-row component (HkMenu passes `size`). */
function namedIcon(name: string): Component {
  const cached = namedIconCache.get(name);
  if (cached) return cached;
  const Icon = defineComponent({
    name: "HkActionClusterNamedIcon",
    setup() {
      return () => h(HIcon, { name, size: 16 });
    },
  });
  namedIconCache.set(name, Icon);
  return Icon;
}

function firstNonEmptyString(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === "string" && value.trim() !== "") return value;
  }
  return null;
}

function componentFromVNode(node: unknown): Component | undefined {
  if (!isVNode(node)) return undefined;
  const props = vnodeProps(node);
  // A named HIcon component only carries its glyph through the `name`
  // prop; handing the raw HIcon to HkMenu would drop it (HkMenu passes
  // only `size`), so resolve it through the same named-icon wrapper.
  if (node.type === HIcon) {
    return typeof props?.name === "string" && props.name !== "" ? namedIcon(props.name) : undefined;
  }
  return isIconComponent(node.type) ? node.type : undefined;
}

function firstComponentIn(output: unknown): Component | undefined {
  if (Array.isArray(output)) {
    for (const entry of output) {
      const component = componentFromVNode(entry);
      if (component) return component;
    }
    return undefined;
  }
  return componentFromVNode(output);
}

function slotIcon(children: unknown): Component | undefined {
  if (Array.isArray(children)) return firstComponentIn(children);
  if (typeof children === "function") return firstComponentIn(children());
  if (isRecord(children)) {
    const slot = children.icon ?? children.default;
    return typeof slot === "function" ? firstComponentIn(slot()) : firstComponentIn(slot);
  }
  return firstComponentIn(children);
}

/** Extract the action's localized label — the same string the button's
 *  tooltip / aria-label already carries (user direction: reuse that copy,
 *  never invent a second naming scheme). */
function actionLabel(vnode: VNode, t: (key: string, fallback?: string) => string): string {
  const props = vnodeProps(vnode);
  const direct = firstNonEmptyString(
    props?.label,
    props?.["aria-label"],
    props?.title,
    props?.ariaLabel,
  );
  if (direct) return direct;
  // The two hikari-owned trigger components carry their label as a prop
  // with a localized default; read the same default the trigger renders.
  if (vnode.type === HkFilterTrigger) return t("hikari::filterBar.trigger", "Filters");
  if (vnode.type === HkSearchTrigger) return t("hikari::search.trigger", "Search");
  return "";
}

/** Extract the row glyph: the same glyph the trigger paints. */
function actionIcon(vnode: VNode): Component | undefined {
  const props = vnodeProps(vnode);
  const type = vnode.type;
  if (type === HkFilterTrigger) return Filter;
  if (type === HkSearchTrigger) return Search;
  if (type === HkButton || type === HkIconButton) {
    if (typeof props?.icon === "string" && props.icon !== "") return namedIcon(props.icon);
    return type === HkIconButton ? slotIcon(vnode.children) : undefined;
  }
  // Free-form action components may hand the row glyph in through a
  // component-valued `icon` (or `menuIcon`) prop; the registry stays the
  // owner of the glyph, the row renders the same component at 16px.
  if (isIconComponent(props?.icon)) return props.icon;
  if (isIconComponent(props?.menuIcon)) return props.menuIcon;
  return undefined;
}

/**
 * Build one cluster item from a page-registered trigger VNode.
 *
 * The item is always returned (never dropped) — an unlabeled action still
 * renders inline; only actions with a non-empty label join the foldable
 * suffix, so an unnamed icon can never become an unlabeled menu row.
 */
export function actionClusterItemFromVNode(vnode: VNode, key: string): HkActionClusterItem {
  const props = vnodeProps(vnode);
  const { t } = useI18n();
  return {
    key,
    vnode,
    label: actionLabel(vnode, t),
    icon: actionIcon(vnode),
    disabled:
      props?.disabled === true ||
      props?.loading === true ||
      props?.["aria-disabled"] === "true",
  };
}

/** How many TRAILING items can fold — the foldable suffix ends at the
 *  first unlabeled action (kept visible so its label-less button survives). */
function foldableTailCount(items: HkActionClusterItem[]): number {
  let count = 0;
  for (let i = items.length - 1; i >= 0; i -= 1) {
    const item = items[i];
    if (!item || item.label === "") break;
    count += 1;
  }
  return count;
}

function readGridTracks(header: Element): HeaderTracks | null {
  if (typeof window === "undefined") return null;
  const raw = window.getComputedStyle(header).gridTemplateColumns;
  if (!raw) return null;
  const parts = raw.trim().split(/\s+/);
  if (parts.length !== 3) return null;
  const start = Number.parseFloat(parts[0] ?? "");
  const center = Number.parseFloat(parts[1] ?? "");
  const end = Number.parseFloat(parts[2] ?? "");
  if (!Number.isFinite(start) || !Number.isFinite(center) || !Number.isFinite(end)) return null;
  return [start, center, end];
}

export interface UseActionClusterOptions {
  /** The cluster's flex container (the wing or its inner bar). The shared
   *  `.s-balanced-header` grid is discovered from it. */
  rootRef: Ref<HTMLElement | null>;
  /** Items in visual order; a function so the caller's reactive list is
   *  read inside the measurement pass. */
  items: () => HkActionClusterItem[];
  /** Popup layers on a host whose header IS the native window caption band
   *  (HkAdminHeader's `chrome` prop, chest's `isNative()`). */
  aboveChrome?: () => boolean;
}

export interface UseActionClusterReturn {
  /** Items still rendered in the header row (all but the folded suffix). */
  visibleItems: ComputedRef<HkActionClusterItem[]>;
  /** Folded items in MENU order (fold order — rightmost original first). */
  foldedItems: ComputedRef<HkActionClusterItem[]>;
  foldCount: Ref<number>;
  menuOpen: Ref<boolean>;
  /** The "…" flex item: trigger + invisible original triggers + HkMenu.
   *  `null` while nothing is folded. Call inside the caller's render. */
  renderOverflow: () => VNode | null;
  /** Re-measure now (onMounted, observers and item changes already call it). */
  reconcile: () => Promise<void>;
}

export function useActionCluster(options: UseActionClusterOptions): UseActionClusterReturn {
  const { t } = useI18n();
  const { isMobile } = useBreakpoint();
  const chromeSize = useChromeActionSize();
  const foldCount = ref(0);
  const menuOpen = ref(false);
  const overflowRef = ref<HTMLElement | null>(null);

  const shownFold = computed(() => {
    const list = options.items();
    return Math.min(foldCount.value, foldableTailCount(list));
  });
  const visibleItems = computed(() => {
    const list = options.items();
    return list.slice(0, Math.max(0, list.length - shownFold.value));
  });
  const foldedItems = computed(() => {
    const list = options.items();
    const count = shownFold.value;
    if (count <= 0) return [];
    return list.slice(Math.max(0, list.length - count)).reverse();
  });
  const menuItems = computed<HkMenuItem[]>(() =>
    foldedItems.value.map((item) => ({
      key: item.key,
      label: item.label,
      icon: item.icon,
      disabled: item.disabled,
    })),
  );

  let disposed = false;
  let running = false;
  let rerun = false;
  let lastLayoutSignature = "";

  /** The layout change an observer must react to: header width, the end
   *  wing's own content extent / children / copy (reactive fixed chrome or a
   *  late-mounted action changes these) and the start/centre copy.
   *  Deliberately NOT the fold geometry alone — folding changes the centre's
   *  position/width (and HkTabs re-measures its indicator in response), so
   *  reacting to size alone would make our own fold trigger the next fold,
   *  forever. The signature is re-recorded at the end of every reconcile
   *  pass, so observer callbacks caused by our own fold see the current
   *  value and no-op. */
  function signatureOf(header: Element, root: Element): string {
    const center = header.querySelector(CENTER_SELECTOR);
    const start = header.querySelector(START_SELECTOR);
    const width = Math.round(header.getBoundingClientRect().width * 2) / 2;
    const rootScroll = root instanceof HTMLElement ? root.scrollWidth : 0;
    return [
      width,
      rootScroll,
      root.childElementCount,
      start?.textContent ?? "",
      center?.textContent ?? "",
    ].join("\u0001");
  }

  /**
   * Find the minimal fold count that restores the wings' balance:
   * - endTrack > startTrack means the end wing outgrew its flex share and
   *   is pushing the centre column off-centre — fold the next trailing item;
   * - stop as soon as endTrack <= startTrack (the two wings are balanced);
   * - if folding did not shrink the end track at all (a lone icon button
   *   replaced by a same-size trigger), revert to no fold.
   * Every pass starts unfolded so widening the viewport (or removing an
   * action) un-folds as far as the tracks allow.
   */
  async function reconcile(): Promise<void> {
    if (disposed || typeof window === "undefined") return;
    if (running) {
      rerun = true;
      return;
    }
    running = true;
    menuOpen.value = false;
    try {
      let passes = 0;
      do {
        rerun = false;
        passes += 1;
        const root = options.rootRef.value;
        const header = root?.closest(HEADER_SELECTOR) ?? null;
        const maxFold = foldableTailCount(options.items());
        if (!root || !(header instanceof Element) || maxFold === 0) {
          foldCount.value = 0;
          lastLayoutSignature =
            root && header instanceof Element ? signatureOf(header, root) : "";
          continue;
        }
        lastLayoutSignature = signatureOf(header, root);
        if (foldCount.value !== 0) {
          foldCount.value = 0;
          await nextTick();
          if (disposed) return;
        }
        const initial = readGridTracks(header);
        if (!initial) continue;
        if (initial[2] <= initial[0] + TRACK_EPS) continue;
        const initialEnd = initial[2];
        let tracks = initial;
        let k = 0;
        while (k < maxFold) {
          if (tracks[2] <= tracks[0] + TRACK_EPS) break;
          k += 1;
          foldCount.value = k;
          await nextTick();
          if (disposed) return;
          const next = readGridTracks(header);
          if (!next) break;
          tracks = next;
        }
        if (k === 0 || tracks[2] >= initialEnd - TRACK_EPS) {
          if (foldCount.value !== 0) {
            foldCount.value = 0;
            await nextTick();
          }
        }
        lastLayoutSignature = signatureOf(header, root);
      } while (rerun && !disposed && passes < 4);
    } finally {
      running = false;
    }
  }

  /** Observer entry point: only a real external layout change (header width,
   *  end-wing content / children / copy, start/centre copy) refits; our own
   *  fold's DOM/layout churn does not. */
  function maybeRefit(): void {
    if (disposed || running || typeof window === "undefined") return;
    const root = options.rootRef.value;
    const header = root?.closest(HEADER_SELECTOR) ?? null;
    if (!(root instanceof HTMLElement)) return;
    if (!(header instanceof Element)) return;
    if (signatureOf(header, root) === lastLayoutSignature) return;
    void reconcile();
  }

  const itemSignature = computed(() => {
    const list = options.items();
    return list
      .map((item) => `${item.key}\u0001${item.label}\u0001${item.disabled === true ? "1" : "0"}`)
      .join("\u0002");
  });
  watch(itemSignature, () => {
    void reconcile();
  });

  let resizeObserver: ResizeObserver | null = null;
  let mutationObserver: MutationObserver | null = null;

  function detachObservers(): void {
    resizeObserver?.disconnect();
    resizeObserver = null;
    mutationObserver?.disconnect();
    mutationObserver = null;
  }

  function attachObservers(): void {
    detachObservers();
    if (disposed || typeof window === "undefined") return;
    const root = options.rootRef.value;
    const header = root?.closest(HEADER_SELECTOR) ?? null;
    if (!(root instanceof HTMLElement)) return;
    if (!(header instanceof Element)) return;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        maybeRefit();
      });
      resizeObserver.observe(header);
      if (root !== header) resizeObserver.observe(root);
    }
    if (typeof MutationObserver !== "undefined") {
      mutationObserver = new MutationObserver(() => {
        maybeRefit();
      });
      // One observer on the whole header subtree catches late-mounted
      // centre/start nodes, reactive fixed chrome and action list churn;
      // maybeRefit filters self-caused mutations by the layout signature.
      mutationObserver.observe(header, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }
  }

  onMounted(() => {
    attachObservers();
    void reconcile();
  });
  watch(options.rootRef, () => {
    attachObservers();
    void reconcile();
  });
  watch(isMobile, () => {
    void reconcile();
  });
  onBeforeUnmount(() => {
    disposed = true;
    detachObservers();
  });

  /** Click the hidden original trigger for a folded row — normally a real
   *  <button>/link in the invisible host; free-form triggers fall back to
   *  their first element so a wrapper-level handler still receives the
   *  click. */
  function clickFolded(key: string): void {
    const host = overflowRef.value;
    if (!host) return;
    for (const wrapper of host.querySelectorAll("[data-hk-action-key]")) {
      if (!(wrapper instanceof HTMLElement)) continue;
      if (wrapper.getAttribute("data-hk-action-key") !== key) continue;
      const target = wrapper.matches("button, a[href], [role='button']")
        ? wrapper
        : wrapper.querySelector("button, a[href], [role='button']") ??
          wrapper.firstElementChild ??
          wrapper;
      if (target instanceof HTMLElement) target.click();
      return;
    }
  }

  function renderOverflow(): VNode | null {
    if (shownFold.value <= 0) return null;
    const label = t("hikari::actionCluster.more", "More actions");
    return h(
      "span",
      {
        ref: overflowRef,
        class: "hk-action-cluster-overflow",
        style: {
          position: "relative",
          display: "inline-flex",
          alignItems: "center",
        },
      },
      [
        h(
          HkIconButton,
          {
            size: chromeSize.value,
            variant: "ghost",
            "aria-label": label,
            title: label,
            "aria-haspopup": isMobile.value ? "dialog" : "menu",
            "aria-expanded": menuOpen.value ? "true" : "false",
            onClick: () => {
              menuOpen.value = !menuOpen.value;
            },
          },
          { icon: () => h(MoreHorizontal, { size: 16 }) },
        ),
        // The folded originals live here, invisible but laid out at the
        // trigger's own box so their popovers anchor where the "…" button
        // sits and their handlers still fire.
        h(
          "span",
          {
            class: "hk-action-cluster-folded",
            "aria-hidden": "true",
            style: {
              position: "absolute",
              inset: "0",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              visibility: "hidden",
              pointerEvents: "none",
            },
          },
          foldedItems.value.map((item) =>
            h(
              "span",
              {
                key: item.key,
                class: "hk-action-cluster-folded-item",
                "data-hk-action-key": item.key,
                style: {
                  position: "absolute",
                  inset: "0",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                },
              },
              [item.vnode],
            ),
          ),
        ),
        h(HkMenu, {
          open: menuOpen.value,
          "onUpdate:open": (open: boolean) => {
            menuOpen.value = open;
          },
          anchorRef: overflowRef.value,
          placement: "bottom-end",
          title: label,
          items: menuItems.value,
          aboveChrome: options.aboveChrome?.() === true,
          onSelect: (key: string) => {
            menuOpen.value = false;
            // HkMenu unmounts the focused row; move focus onto the "…"
            // trigger before the original button runs so a keyboard user is
            // never left with no focus owner (a dialog/sheet the action
            // opens still takes focus when it mounts).
            const trigger = overflowRef.value?.querySelector("button");
            if (trigger instanceof HTMLElement) trigger.focus();
            clickFolded(key);
          },
        }),
      ],
    );
  }

  return {
    visibleItems,
    foldedItems,
    foldCount,
    menuOpen,
    renderOverflow,
    reconcile,
  };
}
