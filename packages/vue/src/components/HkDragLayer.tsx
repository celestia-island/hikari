import { defineComponent, type PropType } from "vue";

import { useI18n } from "../i18n/context";
import "./HkDragLayer.scss";

/** The payload that populates the floating preview card: an id for the
 *  host's bookkeeping, a label and a type line for the card itself.
 *  Mirrors the Rust crate's `DragItem` (`display/drag_layer.rs`). */
export interface HkDragItem {
  id: string;
  label: string;
  itemType: string;
}

export default defineComponent({
  name: "HkDragLayer",
  props: {
    /** The item being dragged; renders the floating preview card. Without it
     *  (or without `isDragging`) the layer paints nothing. */
    dragItem: { type: Object as PropType<HkDragItem | null>, default: null },
    /** Pointer position in viewport pixels; written into the preview card as
     *  `left`/`top`. The layer never reads the pointer itself — the host owns
     *  the gesture and passes the pair in. */
    position: {
      type: Array as unknown as PropType<[number, number]>,
      default: () => [0, 0],
    },
    /** Master switch: the whole component is a conditional and renders
     *  nothing at all while this is false. */
    isDragging: { type: Boolean, default: false },
    /** Adds the centred "Drop here" presence hint under the preview. The
     *  overlay root is pointer-transparent, so the hint is inert — a real
     *  drop target stays the host's job. */
    showDropZones: { type: Boolean, default: false },
    /** Extra class appended to the fixed overlay root. */
    class: { type: String, default: "" },
  },
  setup(props) {
    const { t } = useI18n();
    return () => {
      if (!props.isDragging) return null;

      const [x, y] = props.position;
      return (
        <div class={["hk-drag-layer", props.class || null]}>
          {props.showDropZones ? (
            <div class="hk-drag-layer-drop-zone-overlay">
              <div
                class="hk-drag-layer-drop-zone"
                style="top: 50%; left: 50%; transform: translate(-50%, -50%);"
              >
                {t("hikari::dragLayer.dropHere", "Drop here")}
              </div>
            </div>
          ) : null}
          {props.dragItem ? (
            <div
              class="hk-drag-layer-drag-preview"
              style={`left: ${x}px; top: ${y}px;`}
            >
              <div class="hk-drag-layer-drag-preview-content">
                <span class="hk-drag-layer-drag-preview-label">
                  {props.dragItem.label}
                </span>
                <span class="hk-drag-layer-drag-preview-type">
                  {props.dragItem.itemType}
                </span>
              </div>
            </div>
          ) : null}
        </div>
      );
    };
  },
});
