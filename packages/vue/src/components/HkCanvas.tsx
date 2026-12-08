import { defineComponent } from "vue";

import "./HkCanvas.scss";

export default defineComponent({
  name: "HkCanvas",
  props: {
    /** Drawing-buffer width in device pixels — written to the canvas's
     *  `width` ATTRIBUTE, not the CSS box. Required, like the Rust source. */
    width: { type: Number, required: true },
    /** Drawing-buffer height in device pixels — the `height` attribute. */
    height: { type: Number, required: true },
    /** Not simply appended: empty yields the bare `hk-canvas`, otherwise the
     *  two are joined with a space (`hk-canvas host-canvas`), so the host's
     *  class always comes after the library's and wins at equal specificity —
     *  the same class-merge rule as the Rust `Canvas`. */
    class: { type: String, default: "" },
    /** Written onto the element verbatim when non-empty, omitted when empty —
     *  how a host adds a background, a border or an explicit CSS size. */
    style: { type: String, default: "" },
  },
  setup(props) {
    return () => (
      <canvas
        class={props.class ? `hk-canvas ${props.class}` : "hk-canvas"}
        style={props.style || undefined}
        width={props.width}
        height={props.height}
      />
    );
  },
});
