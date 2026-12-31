import { computed, defineComponent, h, onBeforeUnmount, onMounted, ref, type Component, type PropType } from "vue";

import { statToneColor, type StatTone } from "./HkStatCard";
import HkGaugeRing from "./HkGaugeRing";
import HkTrendChart, { type TrendPen, type TrendPlotPadding, type TrendYDomain } from "./HkTrendChart";
import "./HkMetricCard.scss";

export type MetricTone = StatTone;

/**
 * HkMetricCard — one live metric as a ring read-out over a static trend
 * sheet.
 *
 * The chart is a FULL-WIDTH sheet pinned to the card's expanded (open)
 * geometry and never re-projects: rest and open draw the same window on
 * the same plot, so the sheet's right portion — the part that reads past
 * the ring at rest — is pixel-stable across the whole reveal. Expansion
 * (hover / mouse-enter, tap on touch) only slides the ring plate away and
 * dissolves the fade, REVEALING the sheet's left portion; it does not
 * stretch, shift or restyle the drawing (2026-12-30 user direction: the
 * card is a covered sheet, not a fan — the right half must never move).
 * The reveal rides a clip on the chart layer: the left edge animates from
 * the ring column to the final inset while the painted SVG stays fixed.
 * Mouse drives hover; touch/pen taps toggle, tapping elsewhere dismisses.
 * Both directions animate through the same transition, so leaving is the
 * entering animation played backwards.
 *
 * Y-AXIS AMENDMENT (2027-01-01 user ruling, supersedes ONLY the "axis
 * stays put" reading of the 12-30 reveal): the y-axis numbers and the axis
 * line are visible AT REST too, pinned to the rest clip's left edge (the
 * 36% band), and on open they slide LEFT with that edge — the axis layer
 * rides translateX(+Δ) → 0 where Δ = 36% of the MEASURED sheet width minus
 * the plot's left inset, i.e. exactly the distance from the rest edge to
 * the axis's final seat — on the same transition as the clip, so numbers
 * and clip edge travel together. Everything else about the 12-30 ruling
 * stands: the DATA plot is still revealed by the clip alone, never
 * re-projected, never shifted; the painted polyline stays pixel-stable.
 * CONSUMER-FACING CHANGE vs the pre-rework card: at rest the sheet shows
 * the NEWEST ~64% of `timeWindowMs` (the covered left part is clipped
 * away, not squeezed in) at full ink — the old card drew the whole
 * window into a narrower box at 0.8 opacity. Hosts that relied on the
 * whole-window rest read should widen `timeWindowMs` accordingly; hosts
 * that want a window swap on expand have none — the per-state swap
 * (`openTimeWindowMs`, added 2026-12-25) is removed with this rework:
 * re-projecting the sheet mid-reveal is exactly the fan the 2026-12-30
 * direction rejected.
 *
 * ```tsx
 * <HkMetricCard label="CPU" icon={Cpu} tone="info" pct={23} value="23%"
 *               hint="i7-12700 · 16 threads" pens={pens} now={now}
 *               timeWindowMs={600_000} />
 * ```
 *
 * AI-generated (glm-5.3-flash via DeepSeek Harness), 2026-12-21 — SySL-1.0 §2.3.
 * Reveal rework (static sheet + clip reveal), 2026-12-30.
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
    /** The sheet measurement root: the layer at its FINAL (open) geometry
     *  in both states, so the sheet's viewBox never re-projects when the
     *  clip reveal plays (the chart layer's own clip does not resize the
     *  box, so observing it would also work — this sibling keeps the
     *  contract explicit and unclipped). */
    const chartMeasureRoot = ref<HTMLElement | null>(null);
    const chartWidth = ref(640);
    let chartObserver: ResizeObserver | null = null;
    onMounted(() => {
      if (!chartMeasureRoot.value || typeof ResizeObserver === "undefined") return;
      chartObserver = new ResizeObserver((entries) => {
        const width = entries[0]?.contentRect.width ?? 0;
        // Match the viewBox to the OPEN sheet's CSS pixel width:
        // preserveAspectRatio=none then scales by 1 in the open state, so
        // axes stay readable instead of being squeezed or cropped off a
        // fixed 640px surface — and the reveal never re-projects the
        // sheet, because the measured box is the sheet layer itself,
        // whose geometry does not animate (the clip edge does).
        if (width > 0) chartWidth.value = Math.round(width);
      });
      chartObserver.observe(chartMeasureRoot.value);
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
      timeWindowMs: props.timeWindowMs,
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

    // The rest band the data layer is clipped to (12-30 reveal) — the ONE
    // number the axis layer must agree with (2027-01-01 amendment).
    const REST_LEFT = "36%";
    // How far the axis layer sits right of its final seat at rest: from the
    // rest edge (36% of the MEASURED sheet width) back to the plot's left
    // inset. viewBox px == CSS px here (the sheet width is the measured
    // open width, preserveAspectRatio none), so both terms are CSS px and
    // the translateX lands the numbers exactly on the rest clip's edge;
    // open animates it to 0 on the same transition as the clip, so the
    // numbers and the clip edge travel together (no jump, no residual).
    const axisShift = computed(() => {
      const rest = Math.round(chartWidth.value * 0.36);
      const seat = props.plotPadding?.left ?? 32;
      return `${Math.max(0, rest - seat)}px`;
    });

    return () => (
      <div
        ref={root}
        class={classes.value}
        style={{
          "--hk-metric-card-rest-left": REST_LEFT,
          "--hk-metric-card-axis-shift": axisShift.value,
        }}
        onPointerenter={onPointerEnter}
        onPointerleave={onPointerLeave}
        onPointerdown={onPointerDown}
      >
        <div class="hk-metric-card__chart">
          <HkTrendChart {...chartProps.value} />
          <div class="hk-metric-card__fade" aria-hidden="true" />
        </div>
        {/* The y-axis layer (2027-01-01 amendment): the same sheet again,
            inked down to the axis column (numbers + axis line), pinned to
            the rest clip's left edge and sliding to its seat on open —
            outside the data layer's clip so it reads at rest. aria-hidden:
            the data layer already carries the sheet for assistive tech. */}
        <div class="hk-metric-card__axis" aria-hidden="true">
          <HkTrendChart {...chartProps.value} />
        </div>
        <div ref={chartMeasureRoot} class="hk-metric-card__sheet-box" aria-hidden="true" />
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