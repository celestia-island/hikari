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
 * line are visible AT REST too, pinned to the rest clip's left edge, and
 * on open they slide LEFT with that edge — the axis layer rides
 * translateX(+Δ) → 0 where Δ = the distance from the rest clip's edge to
 * the axis's final seat (the plot's left inset) — on the same transition
 * as the clip, so numbers and clip edge travel together.
 *
 * WHERE Δ COMES FROM (2027-01-01 W344, the seam W306 S2 follow-up): the
 * rest clip is READ, not assumed. A host page may override the chart
 * layer's `clip-path` (shittim-chest's node dashboard clips to
 * `calc(50% + 12px)`, its network card to `calc(50% + 30px)`, so the
 * edge lands on the −10 min mark) — and the numbers must sit on THAT edge,
 * not on a band the component guessed. So after mount, on every resize,
 * and after each close transition settles, the component reads the chart
 * layer's computed `clip-path`, resolves its left inset to CSS px
 * (`restClipLeftPx`), and sets Δ = inset − seat. It never reads mid-
 * transition (a clip in flight is an interpolated value), and when the
 * value cannot be resolved — no layout engine (happy-dom), `none`, or a
 * shape other than `inset()` — it falls back to the sheet's own 36% rest
 * band. Nothing here needs `!important`: the rest band variable is NOT
 * set inline (a page may define `--hk-metric-card-rest-left` for the fade
 * gradient), and only the resolved Δ rides inline, which no page needs to
 * override. Everything else about the 12-30 ruling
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
 * Δ follows the chart's real rest clip (W344), 2027-01-01.
 */

/** The component's own rest band — the `clip-path` fallback in the sheet
 *  and the Δ fallback when the real clip cannot be read. */
const REST_LEFT_FALLBACK = 0.36;

/**
 * Resolve the left inset of a computed `clip-path: inset(...)` to CSS px
 * relative to `width`. Browsers hand back the RESOLVED value
 * (`inset(0px 0px 0px 162.5px)`); a style engine without layout (happy-dom)
 * hands the declared one back verbatim, `calc(50% + 12px)` included, so
 * both spellings are parsed. Returns `null` for `none`, a non-inset shape,
 * or an inset whose left edge is not a length the function understands —
 * the caller falls back to the 36% band.
 *
 * MUT:rest-clip-left-px — pure and exported for the test; the four-value
 * form is `inset(top right bottom left)`, so the LEFT edge is the last
 * token (a mutant reading the first token lands on the top inset, 0).
 */
export function restClipLeftPx(clipPath: string, width: number): number | null {
  const match = /^inset\((.*)\)$/.exec(clipPath.trim());
  if (!match) return null;
  const parts = splitTopLevel(match[1].trim());
  if (parts.length !== 4) return null;
  return lengthPx(parts[3], width);
}

/** Split on whitespace that is NOT inside parentheses: `calc(50% + 12px)`
 *  is ONE inset component, so a naive `split(/\s+/)` would tear it into
 *  three and the left edge would read as `calc(50%`. */
function splitTopLevel(value: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const ch of value) {
    if (ch === "(") depth += 1;
    if (ch === ")") depth -= 1;
    if (/\s/.test(ch) && depth === 0) {
      if (current) parts.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  if (current) parts.push(current);
  return parts;
}

/** One `<length-percentage>` token to px: `12px`, `50%`, or a `calc()`
 *  sum of both in either order (the chest overrides' spelling). */
function lengthPx(token: string, width: number): number | null {
  const px = /^(-?[\d.]+)px$/.exec(token);
  if (px) return Number(px[1]);
  const pct = /^(-?[\d.]+)%$/.exec(token);
  if (pct) return (Number(pct[1]) / 100) * width;
  const calc = /^calc\(\s*(-?[\d.]+)(px|%)\s*\+\s*(-?[\d.]+)(px|%)\s*\)$/.exec(token);
  if (calc) {
    const a = Number(calc[1]) * (calc[2] === "%" ? width / 100 : 1);
    const b = Number(calc[3]) * (calc[4] === "%" ? width / 100 : 1);
    return a + b;
  }
  return null;
}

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
    /** The chart LAYER (clipped), read for its computed rest clip. */
    const chartLayer = ref<HTMLElement | null>(null);
    /** The rest clip's left edge in CSS px, resolved from the chart layer's
     *  computed `clip-path` at rest. `null` = not (yet) read → Δ falls
     *  back to the 36% band. */
    const restLeftPx = ref<number | null>(null);
    let chartObserver: ResizeObserver | null = null;
    /** Read the chart layer's rest clip. Only ever called at REST and at
     *  rest: while open (or mid-transition) the computed value is the
     *  interpolated one, and a clip in flight is not where the numbers sit.
     *  A page that clips with something other than `inset()` — or a style
     *  engine that resolves nothing — leaves `null` and the 36% fallback. */
    const readRestClip = () => {
      const layer = chartLayer.value;
      if (!layer || open.value) return;
      const computed = getComputedStyle(layer).clipPath;
      restLeftPx.value = computed ? restClipLeftPx(computed, chartWidth.value) : null;
    };
    /** `transitionend` on the chart layer's clip: after a transition settles,
     *  re-read the rest edge (a page may have resized while open, where the
     *  read is skipped). The at-rest guard lives in `readRestClip` itself —
     *  ONE place — so an OPEN settle (clip 0, not the rest edge) is ignored
     *  there, and the test pins that single guard. */
    const onChartTransitionEnd = (event: TransitionEvent) => {
      if (event.propertyName !== "clip-path") return;
      readRestClip();
    };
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
        // The sheet box resized: the rest edge moved with it (a percentage
        // clip scales, a px one does not — either way re-resolve). Skipped
        // while open; the close transition's end re-reads it.
        readRestClip();
      });
      chartObserver.observe(chartMeasureRoot.value);
      // First read: the card mounts at rest, before any transition runs.
      readRestClip();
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

    // How far the axis layer sits right of its final seat at rest: from the
    // rest clip's REAL left edge (read off the chart layer — W344) back to
    // the plot's left inset; the 36% band when the clip could not be read.
    // viewBox px == CSS px here (the sheet width is the measured open
    // width, preserveAspectRatio none), so both terms are CSS px and the
    // translateX lands the numbers exactly on the rest clip's edge; open
    // animates it to 0 on the same transition as the clip, so the numbers
    // and the clip edge travel together (no jump, no residual).
    const axisShift = computed(() => {
      const rest = Math.round(restLeftPx.value ?? chartWidth.value * REST_LEFT_FALLBACK);
      const seat = props.plotPadding?.left ?? 32;
      return `${Math.max(0, rest - seat)}px`;
    });

    return () => (
      <div
        ref={root}
        class={classes.value}
        style={{ "--hk-metric-card-axis-shift": axisShift.value }}
        onPointerenter={onPointerEnter}
        onPointerleave={onPointerLeave}
        onPointerdown={onPointerDown}
      >
        <div ref={chartLayer} class="hk-metric-card__chart" onTransitionend={onChartTransitionEnd}>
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
