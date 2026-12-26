import { computed, defineComponent, onBeforeUnmount, onMounted, ref } from "vue";

import { useI18n } from "../i18n/context";
import "./HkMediaSlider.scss";

/**
 * Generic draggable 0..1 track — the one primitive both the seek bar and the
 * volume slider are built on. Pointer-drag (with capture) emits the ratio
 * continuously so consumers can scrub live. An optional secondary `buffered`
 * fill renders behind the played fill.
 *
 * Rail geometry (2026-11-11, the same shape HkSlider ships): the drawable
 * rail is inset by the thumb radius (6px — the thumb is 12px at every size)
 * at each end via the inline `--hk-media-slider-rail-inset` var, so a thumb
 * parked on 0/1 rests ON the rail instead of hanging off its cap, and the
 * fill and buffered bar are pills matching the rail's caps at both ends
 * (2026-12-23 user report: the former flat start squared off the rail's
 * left cap). The emitted positions use the linear calc
 * expansion `calc(F% ± Npx)` — identical geometry to
 * `inset + (100% - 2·inset)·f`, and the form jsdom/cssstyle parses for the
 * contract tests.
 */
export default defineComponent({
  name: "HkMediaSlider",
  props: {
    ratio: { type: Number, required: true },
    /** The end of a selected range. Present ⇒ range mode (two thumbs). */
    ratioEnd: { type: Number, default: undefined },
    buffered: { type: Number, default: 0 },
    disabled: { type: Boolean, default: false },
    ariaLabel: { type: String, default: undefined },
    size: { type: String as () => "md" | "sm", default: "md" },
  },
  emits: {
    "update:ratio": (_ratio: number) => true,
    "update:ratioEnd": (_ratio: number) => true,
  },
  setup(props, { emit }) {
    const { t } = useI18n();
    const trackRef = ref<HTMLElement | null>(null);
    const isRange = computed(() => props.ratioEnd !== undefined);
    const endRatio = computed(() => (props.ratioEnd === undefined ? props.ratio : props.ratioEnd));
    /** Which end a drag moves: 0 = start, 1 = end. */
    let dragging: 0 | 1 | null = null;

    /** Thumb radius: the thumb is 12px at every size (scss). */
    const railInset = 6;

    function round4(n: number): number {
      return Math.round(n * 1e4) / 1e4;
    }

    /** The fill/buffered width along the rail: `railLength·f` as
     *  `calc(F% - Npx)`. */
    function railWidth(f: number): string {
      return `calc(${round4(f * 100)}% - ${round4(railInset * 2 * f)}px)`;
    }

    /** A position ON the rail (thumb center): `inset + railLength·f`. */
    function railPos(f: number): string {
      const px = round4(railInset * (1 - 2 * f));
      const op = px < 0 ? " - " : " + ";
      return `calc(${round4(f * 100)}%${op}${Math.abs(px)}px)`;
    }

    function ratioFrom(clientX: number): number | null {
      const el = trackRef.value;
      if (!el) return 0;
      const rect = el.getBoundingClientRect();
      const rail = rect.width - railInset * 2;
      // Degenerate rail (hidden or thinner than both insets): no position to
      // report, so the caller emits nothing (the Rust mirror's None →
      // no-emit parity; re-asserting the START would collapse a range).
      if (rect.width <= 0 || rail <= 0) return null;
      return Math.max(0, Math.min(1, (clientX - rect.left - railInset) / rail));
    }
    function emitAt(which: 0 | 1, ratio: number) {
      if (which === 0) {
        // In range mode the start never crosses the end: dragging past it
        // pins to the end. The single track has no end to pin to.
        emit("update:ratio", isRange.value ? Math.min(ratio, endRatio.value) : ratio);
      } else {
        emit("update:ratioEnd", Math.max(ratio, props.ratio));
      }
    }
    function onDown(e: PointerEvent) {
      if (props.disabled) return;
      const ratio = ratioFrom(e.clientX);
      if (ratio === null) return;
      // A press exactly between the ends ties to the START; the Rust mirror
      // ties the same way (media_slider_nearest_end).
      dragging = isRange.value
        ? Math.abs(ratio - props.ratio) <= Math.abs(ratio - endRatio.value)
          ? 0
          : 1
        : 0;
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      emitAt(dragging, ratio);
    }
    function onThumbDown(which: 0 | 1, e: PointerEvent) {
      if (props.disabled) return;
      e.stopPropagation();
      dragging = which;
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    }
    function onMove(e: PointerEvent) {
      if (dragging === null) return;
      const ratio = ratioFrom(e.clientX);
      if (ratio !== null) emitAt(dragging, ratio);
    }
    function onUp() {
      dragging = null;
    }
    /** A thumb's accessible name: the track's label plus the localized
     *  end word, never a bare English fragment. */
    function rangeLabel(end: "start" | "end"): string {
      const word = end === "start"
        ? t("hikari::mediaSlider.start", "start")
        : t("hikari::mediaSlider.end", "end");
      return props.ariaLabel ? `${props.ariaLabel} ${word}` : word;
    }

    /** Keyboard: arrow keys move the focused end by one step (5%). */
    function onThumbKey(which: 0 | 1, e: KeyboardEvent) {
      if (props.disabled) return;
      const step = e.shiftKey ? 0.01 : 0.05;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      const base = which === 0 ? props.ratio : endRatio.value;
      const next = Math.max(0, Math.min(1, base + (e.key === "ArrowRight" ? step : -step)));
      emitAt(which, next);
    }

    onMounted(() => {
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    });
    onBeforeUnmount(() => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    });

    return () => (
      <div
        ref={trackRef}
        class={[
          "hk-media-slider",
          isRange.value && "hk-media-slider--range",
          props.disabled && "is-disabled",
        ].filter(Boolean).join(" ")}
        data-size={props.size}
        style={{ "--hk-media-slider-rail-inset": `${railInset}px` }}
        role={isRange.value ? "group" : "slider"}
        tabindex={isRange.value ? undefined : -1}
        aria-label={props.ariaLabel}
        aria-valuenow={isRange.value ? undefined : Math.round(props.ratio * 100)}
        aria-valuemin={isRange.value ? undefined : 0}
        aria-valuemax={isRange.value ? undefined : 100}
        onPointerdown={onDown}
      >
        {props.buffered > 0 && (
          <div
            class="hk-media-slider-buffered"
            style={{ width: railWidth(props.buffered) }}
          />
        )}
        {isRange.value ? (
          <div
            class="hk-media-slider-selection"
            style={{
              left: railPos(props.ratio),
              width: railWidth(Math.max(0, endRatio.value - props.ratio)),
            }}
          />
        ) : (
          <div class="hk-media-slider-fill" style={{ width: railWidth(props.ratio) }} />
        )}
        <div
          class="hk-media-slider-thumb"
          role={isRange.value ? "slider" : undefined}
          tabindex={isRange.value && !props.disabled ? 0 : undefined}
          aria-label={isRange.value ? rangeLabel("start") : undefined}
          aria-valuenow={isRange.value ? Math.round(props.ratio * 100) : undefined}
          aria-valuemin={isRange.value ? 0 : undefined}
          aria-valuemax={isRange.value ? Math.round(endRatio.value * 100) : undefined}
          style={{ left: railPos(props.ratio) }}
          onPointerdown={isRange.value ? (ev: PointerEvent) => onThumbDown(0, ev) : undefined}
          onKeydown={isRange.value ? (ev: KeyboardEvent) => onThumbKey(0, ev) : undefined}
        />
        {isRange.value && (
          <div
            class="hk-media-slider-thumb"
            role="slider"
            tabindex={props.disabled ? undefined : 0}
            aria-label={rangeLabel("end")}
            aria-valuenow={Math.round(endRatio.value * 100)}
            aria-valuemin={Math.round(props.ratio * 100)}
            aria-valuemax={100}
            style={{ left: railPos(endRatio.value) }}
            onPointerdown={(ev: PointerEvent) => onThumbDown(1, ev)}
            onKeydown={(ev: KeyboardEvent) => onThumbKey(1, ev)}
          />
        )}
      </div>
    );
  },
});
