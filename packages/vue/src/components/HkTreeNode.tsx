import { ChevronRight } from "lucide-vue-next";

import { defineComponent, h, ref, type Component, type PropType } from "vue";

import "./HkTreeNode.scss";

/** The nested payload one row renders from. Mirrors the Rust crate's
 *  `TreeNodeData` (`data/node.rs`) field for field: `key`, `label`,
 *  `children` (`Option<Vec<TreeNodeData>>` — `null` is Rust's `None`) and
 *  `disabled`. */
export interface TreeNodeData {
  key: string;
  label: string;
  children?: TreeNodeData[] | null;
  disabled: boolean;
}

// The recursion needs the component as an in-scope value (`<HkTreeNode>`
// inside its own render), so it is a named binding with a default export.
const HkTreeNode = defineComponent({
  name: "HkTreeNode",
  props: {
    /** The node's identity, written to `data-node-key`. Mirrors Rust's
     *  `node_key`. */
    nodeKey: { type: String, required: true },
    /** The label text. */
    label: { type: String, required: true },
    /** The nested payload. Its *presence* (not emptiness) is what makes the
     *  row a parent: a `null` default mirrors Rust's `Option::None`, and an
     *  empty array still renders an expandable parent row. */
    nodeChildren: {
      type: Object as PropType<TreeNodeData[] | null>,
      default: null,
    },
    /** A component rendered inside `span.hk-tree-node-icon` before the
     *  label. Mirrors Rust's `icon: Option<Element>` (Vue passes a
     *  component instead of an element). */
    icon: {
      type: [Object, Function] as PropType<Component>,
      default: undefined,
    },
    /** Disables the row: no toggling, no click report, a placeholder arrow
     *  and the disabled paint. */
    disabled: { type: Boolean, default: false },
    /** Seeds the internal open flag. The flag is private: later changes to
     *  the prop are not read back, and nested rows never inherit it — the
     *  recursion passes only `key`/`label`/`children`/`disabled`/`level`,
     *  so a child row is always closed until clicked. */
    expanded: { type: Boolean, default: false },
    /** Adds `hk-tree-node-selected` and `aria-selected`. Purely a class and
     *  attribute paint: no selection machinery exists. */
    selected: { type: Boolean, default: false },
    /** The nesting depth: drives the content row's `padding-left` (24px per
     *  level) and `data-level`. */
    level: { type: Number, default: 0 },
    /** Extra class, appended to BOTH the `li` root and the content row —
     *  the same double-append the Rust source does. */
    class: { type: String, default: "" },
  },
  emits: { click: (_e: MouseEvent) => true },
  setup(props, { emit }) {
    // The open flag is seeded once from the prop and then lives privately,
    // exactly like the Rust component's `use_signal(|| props.expanded)`.
    const isExpanded = ref(props.expanded);
    return () => {
      const hasChildren = props.nodeChildren != null;
      const toggle = () => {
        isExpanded.value = !isExpanded.value;
      };

      const nodeClasses = ["hk-tree-node"];
      if (props.selected) nodeClasses.push("hk-tree-node-selected");
      if (props.disabled) nodeClasses.push("hk-tree-node-disabled");
      if (hasChildren) nodeClasses.push("hk-tree-node-parent");
      if (props.class) nodeClasses.push(props.class);

      const contentClasses = ["hk-tree-node-content"];
      if (props.disabled) contentClasses.push("hi-tree-node-disabled");
      if (props.class) contentClasses.push(props.class);

      const onContentClick = (e: MouseEvent) => {
        if (props.disabled) return;
        if (hasChildren) toggle();
        emit("click", e);
      };

      const childRows =
        hasChildren && isExpanded.value
          ? (props.nodeChildren ?? []).map((child) => (
              // The recursion carries only the data fields plus `level + 1` —
              // the parent's `icon`, `expanded`, `selected` and click report
              // are dropped, exactly like the Rust source's child call.
              <HkTreeNode
                key={child.key}
                nodeKey={child.key}
                label={child.label}
                nodeChildren={child.children ?? null}
                disabled={child.disabled}
                level={props.level + 1}
              />
            ))
          : null;

      return (
        <li
          class={nodeClasses}
          role="treeitem"
          data-node-key={props.nodeKey}
          data-level={props.level}
          aria-expanded={hasChildren ? isExpanded.value : false}
          aria-selected={props.selected}
          aria-disabled={props.disabled}
        >
          <div
            class={contentClasses}
            style={`padding-left: ${props.level * 24}px;`}
            onClick={onContentClick}
          >
            {props.disabled ? (
              <span class="hk-tree-node-arrow-placeholder" />
            ) : (
              <span
                class={[
                  "hk-tree-node-arrow",
                  isExpanded.value ? "hk-tree-node-arrow-expanded" : null,
                  props.class || null,
                ]}
                aria-hidden="true"
                onClick={(e: MouseEvent) => {
                  e.stopPropagation();
                  if (!props.disabled) toggle();
                }}
              >
                <ChevronRight size={14} />
              </span>
            )}
            {props.icon ? <span class="hk-tree-node-icon">{h(props.icon)}</span> : null}
            <span class="hk-tree-node-label">{props.label}</span>
          </div>
          {childRows ? (
            <ul class="hk-tree-node-children" role="group">
              {childRows}
            </ul>
          ) : null}
        </li>
      );
    };
  },
});

export default HkTreeNode;