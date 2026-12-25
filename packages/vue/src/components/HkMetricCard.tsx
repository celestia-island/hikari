import { computed, defineComponent, h, onBeforeUnmount, onMounted, ref, type Component, type PropType } from "vue";

import { statToneColor, type StatTone } from "./HkStatCard";
import HkGaugeRing from "./HkGaugeRing";
import HkTrendChart, { type TrendPen, type TrendPlotPadding, type TrendYDomain } from "./HkTrendChart";
import "./HkMetricCard.scss";

export type MetricTone = StatTone;

/**
 * HkMetricCard — one live metric as a ring read-out with a hidden trend
 * chart behind it.
 *
 * REST: the ring (left ~1/3) carries the value; the trend chart peeks out
 * of the right two-thirds under a gradient fade off the card surface.
 * HOVER / TAP: the ring fades and slides out; the chart slides into the
 * freed third and the fade dissolves — the full series with grid + axes.
 * Mouse drives hover; touch/pen taps toggle, tapping elsewhere dismisses.
 * Both directions animate through the same transition, so leaving is the
 * entering animation played backwards.
 * The chart's rolling window can widen while the card is expanded via
 * `openTimeWindowMs` (absent → the resting `timeWindowMs` stays in effect),
 * so the wider chart reveals more history instead of stretching the resting
 * timeframe.
 *
 * ```tsx
 * <HkMetricCard label="CPU" icon={Cpu} tone="info" pct={23} value="23%"
 *               hint="i7-12700 · 16 threads" pens={pens} now={now}
 *               timeWindowMs={600_000} />
 * ```
 *
 * AI-generated (glm-5.3-flash via DeepSeek Harness), 2026-12-21 — SySL-1.0 §2.3.
 */
export default defineComponent({
  name: "HkMetricCard",
  props: {
    label: { type: String, required: true },
    /** The ring's center read-out (the formatted current value). */
    value: { type: [String, Number], required: true },
    /** Ring center sub-label under the value (the unit). */
    unit: { type: String, default: undefined },
    /** The ring's fill percentage (0–100, clamped by the gauge). */
    pct: { type: Number, required: true },
    tone: { type: String as PropType<MetricTone>, default: "muted" },
    icon: { type: [Object, Function] as PropType<Component>, default: undefined },
    /** One detail line under the label (kept short — it truncates). */
    hint: { type: String, default: undefined },
    pens: { type: Array as PropType<TrendPen[]>, default: () => [] },
    timeWindowMs: { type: Number, default: 300_000 },
    /** The rolling window while the card is expanded (hover/tap). Absent →
     *  the resting `timeWindowMs` stays in effect. */
    openTimeWindowMs: { type: Number, default: undefined },
    now: { type: Number, default: undefined },
    yDomain: { type: Object as PropType<TrendYDomain>, default: undefined },
    /** The chart's CSS height (default "84px"). */
    height: { type: String, default: "84px" },
    /** Compact metric-card frame: at the common 112px height this leaves an
     *  88px plot, matching an 88px gauge instead of the old 34px strip. */
    plotPadding: {
      type: Object as PropType<TrendPlotPadding>,
      default: () => ({ top: 4, right: 8, bottom: 20, left: 32 }),
    },
    /** The gauge's px size (default 72). */
    ringSize: { type: Number, default: 72 },
    /** Faint background grid riding the chart's tick positions (default true;
     *  needs the axis formats below to have ticks to ride). */
    grid: { type: Boolean, default: true },
    /** Formats the chart's y-axis numbers (default: rounded integer). */
    yAxisFormat: { type: Function as PropType<(value: number) => string>, default: undefined },
    /** Baseline tick count (default 3). */
    xTickCount: { type: Number, default: 3 },
    /** Formats each x tick (default: hikari locale time). */
    xTickFormat: { type: Function as PropType<(timeMs: number) => string>, default: undefined },
    /** Metric cards label the rolling window, not however many samples
     *  happen to have arrived since the page opened. */
    xTickDomain: { type: String as PropType<"data" | "window">, default: "window" },
  },
  setup(props) {
    /** The expanded (chart-forward) state. Mouse rides pointerenter/leave
     *  (no CSS :hover — the class is JS-driven); touch/pen taps toggle it,
     *  and a capture-phase document listener dismisses on a tap outside the
     *  card. The listener is added on open and released on EVERY close path
     *  (and unmount) — a leaked closure would run on every later document
     *  pointerdown. */
    const open = ref(false);
    const root = ref<HTMLElement | null>(null);
    const chartRoot = ref<HTMLElement | null>(null);
    const chartWidth = ref(640);
    let chartObserver: ResizeObserver | null = null;
    onMounted(() => {
      if (!chartRoot.value || typeof ResizeObserver === "undefined") return;
      chartObserver = new ResizeObserver((entries) => {
        const width = entries[0]?.contentRect.width ?? 0;
        // Match the viewBox to the CSS pixel width: preserveAspectRatio=none
        // then scales by 1, so axes stay readable instead of being squeezed
        // or cropped off a fixed 640px surface.
        if (width > 0) chartWidth.value = Math.round(width);
      });
      chartObserver.observe(chartRoot.value);
    });
    onBeforeUnmount(() => chartObserver?.disconnect());

    const onPointerEnter = (event: PointerEvent) => {
      if (event.pointerType === "mouse") open.value = true;
    };
    const onPointerLeave = (event: PointerEvent) => {
      if (event.pointerType === "mouse") {
        open.value = false;
        releaseOutside();
      }
    };
    /** Touch/pen: tap toggles; a tap outside the card dismisses. */
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse") return;
      open.value = !open.value;
      if (open.value) {
        if (!outside) {
          document.addEventListener(
            "pointerdown",
            (outside = (ev: PointerEvent) => {
              if (!root.value?.contains(ev.target as Node)) {
                open.value = false;
                releaseOutside();
              }
            }),
            true,
          );
        }
      } else {
        releaseOutside();
      }
    };
    let outside: ((event: PointerEvent) => void) | null = null;
    function releaseOutside() {
      if (outside) {
        document.removeEventListener("pointerdown", outside, true);
        outside = null;
      }
    }
    onBeforeUnmount(releaseOutside);

    const classes = computed(() => [
      "hk-metric-card",
      `hk-metric-card-${props.tone}`,
      open.value && "hk-metric-card--open",
    ]);
    const chartProps = computed(() => ({
      pens: props.pens,
      timeWindowMs: open.value
        ? (props.openTimeWindowMs ?? props.timeWindowMs)
        : props.timeWindowMs,
      now: props.now,
      yDomain: props.yDomain,
      height: props.height,
      grid: props.grid,
      plotPadding: props.plotPadding,
      width: chartWidth.value,
      showThresholds: false,
      yAxisFormat:
        props.yAxisFormat ?? ((value: number) => String(Math.round(value))),
      xTickCount: props.xTickCount,
      xTickFormat:
        props.xTickFormat ??
        ((timeMs: number) => {
          const d = new Date(timeMs);
          return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString();
        }),
      xTickDomain: props.xTickDomain,
    }));

    return () => (
      <div
        ref={root}
        class={classes.value}
        onPointerenter={onPointerEnter}
        onPointerleave={onPointerLeave}
        onPointerdown={onPointerDown}
      >
        <div ref={chartRoot} class="hk-metric-card__chart">
          <HkTrendChart {...chartProps.value} />
          <div class="hk-metric-card__fade" aria-hidden="true" />
        </div>
        <div class="hk-metric-card__face">
          <div class="hk-metric-card__label">
            {props.icon ? <span class="hk-metric-card__label-icon">{h(props.icon, { size: 13 })}</span> : null}
            <span class="hk-metric-card__label-text">{props.label}</span>
          </div>
          <div class="hk-metric-card__ring">
            <HkGaugeRing
              size={props.ringSize}
              strokeWidth={7}
              gap={4}
              animate={false}
              rings={[
                {
                  pct: props.pct,
                  color: statToneColor(props.tone),
                  trackColor: "rgb(var(--color-text) / 8%)",
                },
              ]}
              centerValue={String(props.value)}
              centerLabel={props.unit ?? ""}
            />
          </div>
          {props.hint ? (
            <div class="hk-metric-card__hint" title={props.hint}>
              {props.hint}
            </div>
          ) : null}
        </div>
      </div>
    );
  },
});
