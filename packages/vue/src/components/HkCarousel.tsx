import { Pause, Play } from "lucide-vue-next";
import { computed, defineComponent, ref, watch, type PropType } from "vue";

import { useI18n } from "../i18n/context";
import "./HkCarousel.scss";

/** Where the indicator strip sits — or hides. Mirror of the Rust crate's
 *  `CarouselIndicatorPosition` (`display/carousel.rs`). Note the reachability
 *  contract the mirror keeps: `top` reaches the sheet exactly like `bottom`
 *  (both map to the dot-row class list), while `left` / `right` collapse the
 *  strip to `hk-carousel-indicators-hidden`, because the sheet has no
 *  vertical indicator rule — on either half. */
export type HkCarouselIndicatorPosition = "bottom" | "top" | "left" | "right";

/** The indicator's shape. `hidden` removes the strip entirely. */
export type HkCarouselIndicatorType = "dots" | "line" | "hidden";

/** Minimal {name} interpolation for the component's i18n strings — the
 *  hikari context serves plain strings (no ICU), the placeholders stay
 *  in the locale bundles so translators keep the full sentence. */
function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
}

export default defineComponent({
  name: "HkCarousel",
  props: {
    /** Millisecond autoplay interval (`5000` by default; `0` disables the
     *  timer AND the pause button — the same `autoplay > 0` gate as Rust). */
    autoplay: { type: Number, default: 5000 },
    /** The `‹` / `›` round buttons. Both render `disabled` once the track
     *  holds at most one slide. */
    showArrows: { type: Boolean, default: true },
    /** Nominates the strip's placement — see the exported type for the
     *  partly-inert reachability contract. */
    indicatorPosition: {
      type: String as PropType<HkCarouselIndicatorPosition>,
      default: "bottom",
    },
    /** Dots (a centred row of 8px buttons), line (a 4px full-width bar) or
     *  hidden (no strip at all). */
    indicatorType: {
      type: String as PropType<HkCarouselIndicatorType>,
      default: "dots",
    },
    /** The pause/play round button; shown only when `autoplay > 0` and the
     *  track holds more than one slide. */
    showPause: { type: Boolean, default: true },
    /** With `infinite`, the autoplay timer wraps past the last slide; without
     *  it the index stops at the last slide while the timer keeps re-arming
     *  (the Rust source's shape — see the component page). The arrow buttons
     *  wrap on BOTH halves regardless of this flag. */
    infinite: { type: Boolean, default: false },
    /** Seeds the internal paused flag. Like the Rust `use_signal`, the flag
     *  is private afterwards: the prop is read once at mount. */
    initialPaused: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    // Both flags are seeded once from props and then live privately, exactly
    // like the Rust component's `use_signal` pair.
    const currentIndex = ref(0);
    const isPaused = ref(props.initialPaused);

    // The slide model is "children of the track, one per slot child": each
    // child of the default slot IS one slide, and the component sets no width
    // on a slide (give each child `flex: 0 0 100%` yourself).
    const total = computed(() => slots.default?.().length ?? 0);

    const goPrev = () => {
      if (total.value === 0) return;
      currentIndex.value =
        currentIndex.value === 0 ? total.value - 1 : currentIndex.value - 1;
    };
    const goNext = () => {
      if (total.value === 0) return;
      currentIndex.value = (currentIndex.value + 1) % total.value;
    };
    const togglePause = () => {
      isPaused.value = !isPaused.value;
    };

    // Autoplay: a one-shot timer re-armed whenever the interval, the paused
    // flag or the slide count changes — NOT when the index changes. It arms
    // on mount (the Rust `use_effect` runs its closure once at mount too)
    // and `infinite` decides whether the tick wraps or stops at the last
    // slide.
    watch(
      [() => props.autoplay, isPaused, total],
      ([interval, paused, count]) => {
        if (interval === 0 || paused || count === 0) return;
        const timer = setTimeout(() => {
          const current = currentIndex.value;
          const next = props.infinite
            ? (current + 1) % count
            : current + 1 < count
              ? current + 1
              : current;
          if (next !== current) currentIndex.value = next;
        }, interval);
        return () => clearTimeout(timer);
      },
      { immediate: true, flush: "post" },
    );

    const { t } = useI18n();

    return () => {
      const count = total.value;
      // indicator_position is partly inert on both halves: bottom/top map to
      // the dot-row class list; left/right collapse the strip to hidden.
      const positionClass =
        props.indicatorPosition === "left" || props.indicatorPosition === "right"
          ? "hk-carousel-indicators-hidden"
          : "hk-carousel-indicators-dots";
      const typeClass =
        props.indicatorType === "dots"
          ? "hk-carousel-indicators-dots"
          : props.indicatorType === "line"
            ? "hk-carousel-indicators-line"
            : "hk-carousel-indicators-hidden";
      const indicatorClasses = [
        "hk-carousel-indicators",
        positionClass,
        typeClass,
      ].join(" ");

      const arrowsDisabled = count <= 1;

      return (
        <div class="hk-carousel">
          <div
            class="hk-carousel-track"
            style={`transform: translateX(-${currentIndex.value * 100}%);`}
          >
            {slots.default?.()}
          </div>

          {props.showArrows ? (
            <>
              <button
                class="hk-carousel-arrow hk-carousel-arrow-prev"
                onClick={goPrev}
                disabled={arrowsDisabled}
              >
                ‹
              </button>
              <button
                class="hk-carousel-arrow hk-carousel-arrow-next"
                onClick={goNext}
                disabled={arrowsDisabled}
              >
                ›
              </button>
            </>
          ) : null}

          {props.indicatorType !== "hidden" && count > 1 ? (
            <div class={indicatorClasses}>
              {Array.from({ length: count }, (_, i) => (
                <button
                  class={
                    i === currentIndex.value
                      ? "hk-carousel-dot hk-carousel-dot-active"
                      : "hk-carousel-dot"
                  }
                  onClick={() => {
                    currentIndex.value = i;
                  }}
                  aria-label={fill(t("hikari::carousel.slideLabel", "Slide {n}"), { n: i + 1 })}
                  disabled={count <= 1}
                />
              ))}
            </div>
          ) : null}

          {props.showPause && props.autoplay > 0 && count > 1 ? (
            <button
              class="hk-carousel-pause"
              onClick={togglePause}
              aria-label={
                isPaused.value
                  ? t("hikari::carousel.play", "Play")
                  : t("hikari::carousel.pause", "Pause")
              }
            >
              {isPaused.value ? <Play size={14} /> : <Pause size={14} />}
            </button>
          ) : null}
        </div>
      );
    };
  },
});
