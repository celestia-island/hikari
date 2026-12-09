import { defineComponent } from "vue";

import "./HkVideoPlayer.scss";

export default defineComponent({
  name: "HkVideoPlayer",
  props: {
    /** The media URL, handed to the native `<video>` element verbatim. The
     *  Rust half's `#[define_props]` default for it is the empty string
     *  (every field there has a default); a host without media has nothing
     *  to play, so it is required here. */
    src: { type: String, required: true },
    /** The poster image URL, written straight onto the native attribute.
     *  Rust's field is a plain `String` (not an option), and the default
     *  empty string still writes the attribute — most browsers read that
     *  as "no poster". */
    poster: { type: String, default: "" },
    /** Native `autoplay` attribute. A muted autoplay is the combination
     *  browsers admit. */
    autoplay: { type: Boolean, default: false },
    /** Native `controls` attribute. `false` leaves the surface with no
     *  play affordance at all — the component paints none of its own. */
    controls: { type: Boolean, default: true },
    /** Native `loop` attribute. The trailing underscore rides over from
     *  the Rust field (`loop_` — `loop` is a Rust keyword), so the two
     *  halves' prop names stay one spelling. */
    loop_: { type: Boolean, default: false },
    /** Native `muted` attribute. */
    muted: { type: Boolean, default: false },
    /** Extra class, appended after `hk-video-player` on the frame root. */
    class: { type: String, default: "" },
    /** Inline style written onto the container, the way the Rust render
     *  does. There is no per-part style hook. */
    style: { type: String, default: "" },
  },
  setup(props) {
    return () => (
      <div class={["hk-video-player", props.class || null]} style={props.style}>
        {/* The video is the frame's only child; the "no video support"
            note in the Rust source is a comment, not a fallback text node,
            and this half renders none either — same markup both halves. */}
        <video
          class="hk-video-player-video"
          src={props.src}
          poster={props.poster}
          autoplay={props.autoplay}
          controls={props.controls}
          loop={props.loop_}
          muted={props.muted}
        />
      </div>
    );
  },
});
