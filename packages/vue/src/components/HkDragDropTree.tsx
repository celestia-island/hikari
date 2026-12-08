import { defineComponent, ref, type PropType } from "vue";

import "./HkDragDropTree.scss";

/** The nested payload one reorderable row renders from. Mirrors the Rust
 *  crate's `DragTreeNodeData` (`data/drag.rs`): `itemKey`, `title`,
 *  `nodeChildren` and `disabled`. */
export interface DragTreeNodeData {
  itemKey: string;
  title: string;
  nodeChildren?: DragTreeNodeData[];
  disabled: boolean;
}

/** Where a drop landed. Only `Inside` is ever produced — the commit step
 *  hard-codes it, and the type exists so a host can pattern-match the
 *  payload the Rust form emits. */
export type DropPosition = "Before" | "After" | "Inside";

export interface DropTarget {
  targetKey: string;
  position: DropPosition;
}

export interface DropEvent {
  draggedKey: string;
  targetKey: string;
  position: DropPosition;
}

/** What a pointer leaving the drag surface does to the gesture in flight. */
export type DragLeaveAction = "keep" | "retire";

/** Vue's press-to-drag ARM DISTANCE (`HkDraggableList.tsx`, `ARM_PX`): a
 *  plain click on a row never starts a drag, so the ghost only rises once
 *  the pointer has moved past this many px. A clickable row keeps its tap
 *  action and a jittered tap never flashes a ghost. */
export const DRAG_ARM_PX = 5;

/** Whether a press that started at (`fromX`, `fromY`) has crossed
 *  [`DRAG_ARM_PX`] by (`toX`, `toY`): arming needs STRICTLY more than 5px,
 *  so a 5px jitter is still a click — the same `Math.hypot(...) <= ARM_PX`
 *  early return the canonical list runs. */
export function dragPressArmed(fromX: number, fromY: number, toX: number, toY: number): boolean {
  return Math.hypot(toX - fromX, toY - fromY) > DRAG_ARM_PX;
}

/** The `window pointerup` substitute. A PENDING press is retired outright
 *  (nothing was armed, so nothing is abandoned); an ARMED drag is retired
 *  only when no drag-over target survived the exit — which is what clears a
 *  ghost left behind by a release over the OS chrome, where no further
 *  event will ever arrive. */
export function dragLeaveAction(
  pendingPress: boolean,
  armed: boolean,
  dragOver: string | null | undefined,
): DragLeaveAction {
  return pendingPress || (armed && !dragOver) ? "retire" : "keep";
}

/** Whether releasing on `target` actually reorders `dragged`: a release on
 *  the row the press started from is a CLICK, not a reorder (the same
 *  `from == to` rejection the header picker's reorder rule applies). */
export function dragDropMoves(dragged: string, target: string): boolean {
  return dragged !== target;
}

export default defineComponent({
  name: "HkDragDropTree",
  props: {
    /** The tree to render. The component is a view plus a reorder
     *  notification: it never rewrites `data`, the host applies the move. */
    data: { type: Array as PropType<DragTreeNodeData[]>, required: true },
    /** Whether rows may start a drag at all. A `false` row hides its
     *  `⋮⋮` handle and its press never records. */
    draggable: { type: Boolean, default: true },
    /** Whether a row under the pointer highlights and paints the drop
     *  line. This gates the HIGHLIGHT only — the commit fires regardless,
     *  exactly like the Rust source. */
    dropAllowed: { type: Boolean, default: true },
    /** Fires once per drag, at ARM time, with the source key: a
     *  notification, not a veto — the handler cannot decline the gesture. */
    allowDrag: {
      type: Function as PropType<(key: string, ok: boolean) => void>,
      default: undefined,
    },
    /** Fires on a committed release, just before `onDrop`. Also a
     *  notification: a host that must refuse a target refuses the `onDrop`
     *  itself. */
    allowDrop: {
      type: Function as PropType<(target: DropTarget, ok: boolean) => void>,
      default: undefined,
    },
    /** The commit: `draggedKey` → `targetKey`, position `Inside`. Fires
     *  only when the release landed on a DIFFERENT row than the press. */
    onDrop: {
      type: Function as PropType<(event: DropEvent) => void>,
      default: undefined,
    },
    /** Extra class appended to the outer `hk-drag-drop-tree` root. */
    class: { type: String, default: "" },
  },
  setup(props) {
    // The gesture state. `press` is deliberately a plain closure cell, not a
    // ref: it has to outlive the re-renders a ref write would trigger, the
    // same non-reactive shape the Rust source keeps in a thread_local.
    let press: { key: string; x: number; y: number } | null = null;
    const draggedKey = ref<string | null>(null);
    const dragOverKey = ref<string | null>(null);
    const dropTarget = ref<DropTarget | null>(null);

    const retire = () => {
      press = null;
      draggedKey.value = null;
      dragOverKey.value = null;
      dropTarget.value = null;
    };

    // The ARM step: a press becomes a drag only once it has crossed
    // DRAG_ARM_PX, which is also when the ghost rises. Called from BOTH the
    // row's mousemove AND its mouseenter — a fast flick can leave the source
    // row before any move event lands on it. The source key always comes
    // from the pending press, never from the row entered.
    const tryArm = (e: MouseEvent) => {
      if (!press) return;
      if (!dragPressArmed(press.x, press.y, e.clientX, e.clientY)) return;
      const key = press.key;
      press = null;
      // Deferred until now, exactly like the canonical list: before the
      // threshold the press keeps its native semantics.
      e.preventDefault();
      props.allowDrag?.(key, true);
      draggedKey.value = key;
    };

    // The COMMIT step of a release. A release on the row the press started
    // from is a CLICK — the gesture retires either way, but only a real
    // reorder emits.
    const commitDrop = (targetKey: string) => {
      press = null;
      const dragged = draggedKey.value;
      if (dragged == null) return;
      if (dragDropMoves(dragged, targetKey)) {
        const target: DropTarget = { targetKey, position: "Inside" };
        props.allowDrop?.(target, true);
        props.onDrop?.({ draggedKey: dragged, targetKey, position: "Inside" });
      }
      draggedKey.value = null;
      dragOverKey.value = null;
      dropTarget.value = null;
    };

    const renderNode = (node: DragTreeNodeData, depth: number) => {
      const isDragging = draggedKey.value === node.itemKey;
      const isDragOver = dragOverKey.value === node.itemKey;
      const nodeClasses = ["hk-drag-node"];
      if (isDragging) nodeClasses.push("hk-drag-node-dragging");
      if (isDragOver) nodeClasses.push("hk-drag-node-drag-over");
      if (node.disabled) nodeClasses.push("hk-drag-node-disabled");

      return (
        <div
          key={node.itemKey}
          class={nodeClasses}
          // Records the PRESS (no ghost yet — arming is mousemove's job).
          onMousedown={(e: MouseEvent) => {
            if (!props.draggable || node.disabled) return;
            press = { key: node.itemKey, x: e.clientX, y: e.clientY };
          }}
          // The arming edge.
          onMousemove={tryArm}
          // Highlights the row under the pointer — and can arm a flick, and
          // retires a release that happened outside the tree (a row entered
          // with NO button held while a drag is still armed).
          onMouseenter={(e: MouseEvent) => {
            tryArm(e);
            if (draggedKey.value == null) return;
            if (e.buttons === 0) {
              press = null;
              draggedKey.value = null;
              dragOverKey.value = null;
              dropTarget.value = null;
              return;
            }
            if (props.dropAllowed && dragOverKey.value !== node.itemKey) {
              dragOverKey.value = node.itemKey;
            }
          }}
          // Non-bubbling in both forms, so a nested row does not clear its
          // ancestors' highlight.
          onMouseleave={() => {
            dragOverKey.value = null;
          }}
          // The commit edge: only the primary button commits, and the row
          // stops propagation so a nested row cannot commit a second drop.
          onMouseup={(e: MouseEvent) => {
            e.stopPropagation();
            if (e.button !== 0) return;
            commitDrop(node.itemKey);
          }}
        >
          <div class="hk-drag-handle">
            {props.draggable && !node.disabled ? (
              <span class="hk-drag-handle-icon">⋮⋮</span>
            ) : null}
            <div class="hk-node-content">{node.title}</div>
            {isDragging ? <div class="hk-drag-ghost" /> : null}
          </div>
          {isDragOver && props.dropAllowed ? <div class="hk-drop-line" /> : null}
          {node.nodeChildren?.length ? (
            <div class="hk-node-children">
              {node.nodeChildren.map((child) => renderNode(child, depth + 1))}
            </div>
          ) : null}
        </div>
      );
    };

    return () => (
      <div
        class={props.class ? `hk-drag-drop-tree ${props.class}` : "hk-drag-drop-tree"}
        // End-of-gesture edges for the whole surface: a release that lands on
        // tree padding never reaches a row — the root retires it.
        onMouseup={() => retire()}
        // Vue ends a drag on its window pointerup; the closest edge a
        // component owns is leaving the surface (see dragLeaveAction).
        onMouseleave={() => {
          const action = dragLeaveAction(
            press != null,
            draggedKey.value != null,
            dragOverKey.value,
          );
          dragOverKey.value = null;
          if (action === "retire") {
            press = null;
            draggedKey.value = null;
            dropTarget.value = null;
          }
        }}
      >
        {dropTarget.value ? <div class="hk-drop-indicator" id="drop-indicator" /> : null}
        {props.data.map((node) => renderNode(node, 0))}
      </div>
    );
  },
});
