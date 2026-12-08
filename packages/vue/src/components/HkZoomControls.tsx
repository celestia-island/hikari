import { Minus, Search, ZoomIn } from "lucide-vue-next";
import { computed, defineComponent, ref, type PropType } from "vue";

import { useI18n } from "../i18n/context";
import "./HkZoomControls.scss";

export default defineComponent({
  name: "HkZoomControls",
  props: {
    /** Integer percentage seeding the internal level (`100` is the resting
     *  level, and the default). The seed is read once: the flag lives
     *  privately afterwards, like the Rust `use_signal`. */
    zoom: { type: Number, default: 100 },
    /** Lower clamp band (`25`). Reset ignores it: it always writes `100`, on
     *  both halves. */
    minZoom: { type: Number, default: 25 },
    /** Upper clamp band (`400`). */
    maxZoom: { type: Number, default: 400 },
    /** Added on zoom-in, subtracted on zoom-out (`25`). */
    step: { type: Number, default: 25 },
    /** The tabular-numeral readout between the two step buttons. */
    showPercentage: { type: Boolean, default: true },
    /** Declared but not rendered — the Rust surface exposes the flag and
     *  emits no slider element, and this mirror keeps that shape. Setting it
     *  to `true` changes nothing in the DOM. */
    showSlider: { type: Boolean, default: false },
    /** Extra class appended to the container's class list. There is no
     *  `style` prop, on either half. */
    class: { type: String, default: "" },
    /** Fires AFTER the internal signal is written, with the clamped new
     *  value. The component still keeps its own copy — the prop is a seed,
     *  not a controlled value. */
    onZoomChange: {
      type: Function as PropType<(zoom: number) => void>,
      default: undefined,
    },
  },
  setup(props) {
    // The level is seeded once from the prop and then lives privately,
    // exactly like the Rust component's `use_signal(|| props.zoom)`.
    const zoom = ref(props.zoom);

    const zoomIn = () => {
      const next = Math.min(zoom.value + props.step, props.maxZoom);
      zoom.value = next;
      props.onZoomChange?.(next);
    };
    const zoomOut = () => {
      const next = Math.max(zoom.value - props.step, props.minZoom);
      zoom.value = next;
      props.onZoomChange?.(next);
    };
    const reset = () => {
      zoom.value = 100;
      props.onZoomChange?.(100);
    };

    // The disabled states are derived from the CURRENT value, not from the
    // prop: a seeded level outside the bands still disables correctly.
    const canZoomIn = computed(() => zoom.value < props.maxZoom);
    const canZoomOut = computed(() => zoom.value > props.minZoom);

    const { t } = useI18n();

    return () => (
      <div class={props.class ? `hk-zoom-controls ${props.class}` : "hk-zoom-controls"}>
        {/* Zoom out */}
        <button
          class={
            canZoomOut.value
              ? "hk-zoom-controls-button"
              : "hk-zoom-controls-button hk-zoom-controls-button-disabled"
          }
          disabled={!canZoomOut.value}
          onClick={zoomOut}
        >
          <Minus size={18} />
        </button>

        {/* Zoom percentage display */}
        {props.showPercentage ? (
          <div class="hk-zoom-controls-percentage">{zoom.value}%</div>
        ) : null}

        {/* Zoom in */}
        <button
          class={
            canZoomIn.value
              ? "hk-zoom-controls-button"
              : "hk-zoom-controls-button hk-zoom-controls-button-disabled"
          }
          disabled={!canZoomIn.value}
          onClick={zoomIn}
        >
          <ZoomIn size={18} />
        </button>

        {/* Reset */}
        <button
          class="hk-zoom-controls-button"
          onClick={reset}
          title={t("hikari::zoomControls.reset", "Reset to 100%")}
        >
          <Search size={18} />
        </button>
      </div>
    );
  },
});
