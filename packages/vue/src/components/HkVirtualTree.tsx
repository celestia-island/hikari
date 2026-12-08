import { computed, defineComponent, ref, type PropType } from "vue";

import "./HkVirtualTree.scss";

/** The flat payload one windowed row renders from. Mirrors the Rust crate's
 *  `VirtualTreeNodeData` (`data/virtual_scroll.rs`): `id`, `title`,
 *  `children` (always walked — the window never folds) and `disabled`. */
export interface VirtualTreeNodeData {
  id: string;
  title: string;
  children?: VirtualTreeNodeData[];
  disabled: boolean;
}

/** The Rust `height.parse::<f64>().unwrap_or(400.0)`, mirrored through the
 *  full `f64::from_str` grammar: a unitless decimal with optional exponent,
 *  or `inf` / `infinity` / `nan` — each case-insensitive and signable —
 *  parses, so `"NaN"` yields NaN and `"inf"` ±Infinity exactly like the
 *  Rust side. Anything else — the default `"400px"`, every unit-carrying
 *  or empty string — fails the parse and falls back to 400. A plain
 *  `Number()` is NOT the grammar: it would also take `"0x10"` (hex), `""`
 *  (as 0) and `" Infinity"`-style whitespace that Rust rejects. */
function parseContainerHeight(height: string): number {
  const matched = /^[+-]?(?:(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|inf(?:inity)?|nan)$/i.exec(height);
  if (!matched) return 400;
  const body = height.replace(/^[+-]/, "").toLowerCase();
  if (body === "nan") return NaN;
  if (body === "inf" || body === "infinity") {
    return height.startsWith("-") ? -Infinity : Infinity;
  }
  return Number(height);
}

/** Rust's `as usize` on an f64: NaN truncates to 0, negatives saturate at 0,
 *  and values past the integer bound saturate at the top (`usize::MAX`;
 *  `MAX_SAFE_INTEGER` stands in for it here — every consumer immediately
 *  `min`s against the row count, so the exact bound never shows). The
 *  window math runs the parsed height through this, so `"NaN"` leaves only
 *  the overscan rows visible and `"inf"` widens the window to the tree. */
function asUsize(value: number): number {
  if (Number.isNaN(value)) return 0;
  const truncated = Math.trunc(value);
  if (truncated <= 0) return 0;
  return truncated > Number.MAX_SAFE_INTEGER ? Number.MAX_SAFE_INTEGER : truncated;
}

export default defineComponent({
  name: "HkVirtualTree",
  props: {
    /** The whole, already-expanded tree. Every node is flattened into one
     *  row list — the component owns no open set, no chevron, no toggle. */
    data: { type: Array as PropType<VirtualTreeNodeData[]>, required: true },
    /** CSS height of the viewport, written verbatim into the inline style.
     *  The window arithmetic parses it like the Rust source does (the full
     *  `f64` grammar — unitless decimals, `inf`/`infinity`, `nan`; anything
     *  else counts as 400px). */
    height: { type: String, default: "400px" },
    /** Row height in px — also every row's pinned height. */
    itemHeight: { type: Number, default: 32 },
    /** Extra rows rendered above and below the visible window. */
    overscan: { type: Number, default: 5 },
    /** Extra class appended to the outer `hk-virtual-tree` root. */
    class: { type: String, default: "" },
    /** Reports the viewport's `scrollTop` on every scroll event. The Rust
     *  form reads the same number through its platform helper (wasm32
     *  only); the Vue form binds the native `scroll` event, so the
     *  callback works in any browser and on the server never fires. */
    onScroll: {
      type: Function as PropType<(scrollTop: number) => void>,
      default: undefined,
    },
  },
  setup(props) {
    const scrollTop = ref(0);
    // The parsed height is reactive: a runtime `height` change re-derives
    // the visible count (the Rust memo pins its value once — a documented
    // half-divergence, see virtual-tree.md).
    const containerHeight = computed(() => parseContainerHeight(props.height));

    // Flatten tree data for the window: one (node, depth) pair per row,
    // parents before children — the same walk the Rust memo runs.
    const flattened = computed(() => {
      const result: Array<{ node: VirtualTreeNodeData; depth: number }> = [];
      const walk = (node: VirtualTreeNodeData, depth: number) => {
        result.push({ node, depth });
        for (const child of node.children ?? []) walk(child, depth + 1);
      };
      for (const node of props.data) walk(node, 0);
      return result;
    });

    const totalHeight = computed(() => flattened.value.length * props.itemHeight);

    const visible = computed(() => {
      const rows = flattened.value;
      // Rust: `(scroll / item_height).floor() as usize` and
      // `(container_height / item_height).ceil() as usize` — the `as usize`
      // saturates (NaN→0, ±Inf→the bound), so a `"NaN"` height shows only
      // the overscan pad and `"inf"` shows the tree from the offset.
      const start = asUsize(Math.floor(scrollTop.value / props.itemHeight));
      const visibleCount = asUsize(Math.ceil(containerHeight.value / props.itemHeight));
      const end = Math.min(start + visibleCount + props.overscan, rows.length);
      const from = Math.max(start - props.overscan, 0);
      return rows.slice(from, end).map(({ node, depth }) => {
        // The row's pinned index is its node's FIRST occurrence in the
        // flattened list — duplicate ids collapse onto the same slot, the
        // same quirk the Rust `position(...).unwrap_or(0)` lookup has.
        const index = rows.findIndex((row) => row.node.id === node.id);
        return { node, depth, index: index < 0 ? 0 : index };
      });
    });

    const onViewportScroll = (e: Event) => {
      const top = (e.target as HTMLElement).scrollTop;
      scrollTop.value = top;
      props.onScroll?.(top);
    };

    return () => (
      <div
        class={props.class ? `hk-virtual-tree ${props.class}` : "hk-virtual-tree"}
        style={`position: relative; overflow: hidden; height: ${props.height};`}
      >
        <div
          style={`position: absolute; top: 0; left: 0; right: 0; height: ${totalHeight.value}px; pointer-events: none;`}
        />
        <div
          class="hk-virtual-tree-viewport"
          style="position: absolute; top: 0; left: 0; right: 0; bottom: 0; overflow-y: auto;"
          onScroll={onViewportScroll}
        >
          <div style={`position: relative; height: ${totalHeight.value}px;`}>
            {visible.value.map(({ node, depth, index }) => (
              <div
                key={`${node.id}:${index}`}
                class={node.disabled ? "hk-virtual-tree hk-tree-node-disabled" : "hk-virtual-tree"}
                style={`position: absolute; top: ${index * props.itemHeight}px; left: 0; right: 0; height: ${props.itemHeight}px; padding-left: ${depth * 24}px; display: flex; align-items: center;`}
                data-key={node.id}
              >
                <span
                  class="hk-tree-node-content"
                  style="display: flex; align-items: center; gap: 8px;"
                >
                  {node.title}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  },
});
