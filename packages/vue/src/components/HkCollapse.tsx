import { defineComponent, ref, type PropType } from "vue";

import "./HkCollapse.scss";

export default defineComponent({
  name: "HkCollapse",
  props: {
    /** Seeds the internal open flag. The flag is private: later changes to
     *  the prop are not read back, a host cannot close a group from outside,
     *  and the only window into user interaction is `onExpand`. */
    expanded: { type: Boolean, default: false },
    /** Milliseconds for the fold, the fade and the chevron rotation. */
    duration: { type: Number, default: 200 },
    /** false removes the transition strings but NOT the open/closed
     *  difference — height and opacity still switch, just instantly. */
    animated: { type: Boolean, default: true },
    /** Extra class appended to the outer `hk-collapse` root. */
    class: { type: String, default: "" },
    /** Reports the NEW open state after each header press. */
    onExpand: {
      type: Function as PropType<(expanded: boolean) => void>,
      default: undefined,
    },
  },
  setup(props, { slots }) {
    // The open flag is seeded once from the prop and then lives privately,
    // exactly like the Rust component's `use_signal(|| props.expanded)`.
    const isOpen = ref(props.expanded);
    const toggle = () => {
      isOpen.value = !isOpen.value;
      props.onExpand?.(isOpen.value);
    };
    return () => {
      // A large max-height for the expanded state (clamped by content height):
      // the same 1000px channel the Rust source animates across.
      const maxHeight = isOpen.value ? "1000px" : "0px";
      const opacity = isOpen.value ? "1" : "0";
      const rotation = isOpen.value ? "90deg" : "0deg";
      const animationStyle = props.animated
        ? `transition: max-height ${props.duration}ms ease-in-out, opacity ${props.duration}ms ease-in-out;`
        : "";
      const contentClass = isOpen.value
        ? "hk-collapse-expanded"
        : "hk-collapse-collapsed";
      return (
        <div class={["hk-collapse", props.class || null]}>
          <div
            class="hk-collapse-header"
            style="cursor: pointer; display: flex; align-items: center; gap: 8px;"
            onClick={toggle}
          >
            <span
              class="hk-collapse-arrow"
              style={`display: inline-block; transition: transform ${props.duration}ms ease-in-out; transform: rotate(${rotation});`}
            >
              ›
            </span>
            <span class="hk-collapse-header-content">{slots.default?.()}</span>
          </div>
          <div
            class={["hk-collapse-content", contentClass]}
            style={`max-height: ${maxHeight}; overflow: hidden; opacity: ${opacity}; ${animationStyle};`}
          >
            {/* The children render HERE TOO — the header above already shows
                them. That duplication is what the Rust source does and what
                this mirror keeps; see the component page before building on
                this component. */}
            <div class="hk-collapse-inner">{slots.default?.()}</div>
          </div>
        </div>
      );
    };
  },
});
