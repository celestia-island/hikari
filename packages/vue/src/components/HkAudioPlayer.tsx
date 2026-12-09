import { defineComponent, type PropType } from "vue";

import { useI18n } from "../i18n/context";
import "./HkAudioPlayer.scss";

/** The card's three size rungs. Mirrors the Rust crate's
 *  `AudioPlayerSize` (`production/audio_player.rs`): `Small` / `Medium` /
 *  `Large`, with `Medium` the default on both halves. */
export type HkAudioPlayerSize = "small" | "medium" | "large";

/** The size rung's class suffix, `md` included: the Rust enum maps
 *  `Medium` to the `Md` variant, so the class list reads
 *  `hk-audio-player-sm` / `hk-audio-player-md` / `hk-audio-player-lg`. */
const SIZE_CLASSES: Record<HkAudioPlayerSize, string> = {
  small: "hk-audio-player-sm",
  medium: "hk-audio-player-md",
  large: "hk-audio-player-lg",
};

export default defineComponent({
  name: "HkAudioPlayer",
  props: {
    /** The media URL, handed to the native `<audio>` element verbatim. The
     *  Rust half's `#[define_props]` default for it is the empty string
     *  (every field there has a default); a host without media has nothing
     *  to play, so it is required here. */
    src: { type: String, required: true },
    /** The track name, painted in the info column and used as the cover
     *  image's alt text. Rust's `Option<String>` — absent is the empty
     *  string, and an empty string renders neither the text row nor a
     *  non-generic alt. */
    title: { type: String, default: "" },
    /** The second info row, rendered only when non-empty. Rust's
     *  `Option<String>`. */
    artist: { type: String, default: "" },
    /** The cover image URL; the fixed square box beside the info column.
     *  Rust's `Option<String>`. */
    cover: { type: String, default: "" },
    /** Native `autoplay` attribute. */
    autoplay: { type: Boolean, default: false },
    /** Native `controls` attribute. `false` leaves the player with no
     *  user-reachable transport at all — the component paints none of its
     *  own. */
    controls: { type: Boolean, default: true },
    /** Native `loop` attribute. The trailing underscore rides over from
     *  the Rust field (`loop_` — `loop` is a Rust keyword), so the two
     *  halves' prop names stay one spelling. */
    loop_: { type: Boolean, default: false },
    /** Native `muted` attribute. */
    muted: { type: Boolean, default: false },
    /** The size rung: drives the card's `max-width` and the header's
     *  metrics through the sheet's `sm` / `md` / `lg` rules. */
    size: {
      type: String as unknown as PropType<HkAudioPlayerSize>,
      default: "medium",
    },
    /** Extra class, appended after the size class on the card root. */
    class: { type: String, default: "" },
    /** Inline style written onto the card root, the way the Rust render
     *  does. There is no per-part style hook. */
    style: { type: String, default: "" },
  },
  setup(props) {
    const { t } = useI18n();
    return () => {
      const classes = ["hk-audio-player", SIZE_CLASSES[props.size] ?? SIZE_CLASSES.medium];
      if (props.class) classes.push(props.class);

      return (
        <div class={classes} style={props.style}>
          {/* The header row is always rendered; its two halves are each
              conditional, exactly like the Rust source's `if let Some`. */}
          <div class="hk-audio-player-header">
            {props.cover ? (
              <div class="hk-audio-player-cover">
                <img
                  src={props.cover}
                  alt={props.title || t("hikari::audioPlayer.coverAlt", "Audio cover")}
                  class="hk-audio-player-cover-image"
                />
              </div>
            ) : null}
            <div class="hk-audio-player-info">
              {props.title ? <div class="hk-audio-player-title">{props.title}</div> : null}
              {props.artist ? <div class="hk-audio-player-artist">{props.artist}</div> : null}
            </div>
          </div>
          {/* The four flags land on the native attributes unchanged; Vue
              drops the attribute when the flag is false, which is the
              rendering the Rust half intends. */}
          <audio
            class="hk-audio-player-audio"
            src={props.src}
            autoplay={props.autoplay}
            controls={props.controls}
            loop={props.loop_}
            muted={props.muted}
          />
        </div>
      );
    };
  },
});
