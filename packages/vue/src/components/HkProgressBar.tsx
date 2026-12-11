import { computed, defineComponent, getCurrentScope, onScopeDispose, ref, watch, type PropType, type VNode } from "vue";

import { isAnimationParked, onFrame, scheduleAfter, type AnimationHandle } from "../runtime/animationBus";

import "./HkProgressBar.scss";

type ProgressBarStatus = "loading" | "done" | "error";

/**
 * Tone of the overspend block: the muted track grey (default) or the
 * error colour, for a window that is already meaningfully past quota.
 */
export type OverspendTone = "muted" | "danger";

/**
 * One block of a segmented progress bar. `value` is a percentage (0-100);
 * blocks are laid left-to-right in order and their values must not sum
 * past 100.
 */
export interface HProgressBarSegment {
  value: number;
  /**
   * Any CSS color — including modern `rgb(var(--x) / a)` space-syntax
   * colors. Omit to fall back to the theme primary background.
   */
  color?: string;
  /** Extra class appended to this block. */
  class?: string;
}

/** Keep percentage widths stable across float noise (4 decimals ≈ 0.1px on a 1000px track). */
const clampPct = (n: number) => Math.min(100, Math.max(0, n));
const roundPct = (n: number) => Math.round(n * 1e4) / 1e4;

interface OverspendGeometry {
  /** The stretched track: `max + overValue`. */
  total: number;
  /** Quota-edge position, as a percentage of `total`. */
  mainPct: number;
  /** Overspend block width, as a percentage of `total`. */
  overPct: number;
}

export default defineComponent({
  name: "HkProgressBar",
  props: {
    value: { type: Number, default: null },
    secondary: { type: Number, default: null },
    max: { type: Number, default: 100 },
    status: { type: String as PropType<ProgressBarStatus>, default: "loading" },
    size: { type: String as PropType<"xs" | "sm" | "md">, default: "sm" },
    showLabel: { type: Boolean, default: false },
    label: { type: String, default: undefined },
    /**
     * Segmented mode: when set (an empty array included) the track renders
     * one block per segment instead of the `value`/`secondary` fills. Each
     * segment's width is its percentage; `status` is ignored while
     * segments are present.
     */
    segments: { type: Array as PropType<HProgressBarSegment[]>, default: undefined },
    /**
     * Overspend amount, in the same unit as `value`/`max`: how far the
     * measured quantity runs past `max`. Pass it explicitly when the caller
     * clamps `value` itself (`value = min(used, quota)`, the quota-card
     * shape); a `value` already past `max` derives `value - max` instead.
     * `0` (or omitted) keeps the legacy single-fill bar untouched.
     */
    overValue: { type: Number, default: null },
    /**
     * Caption for the overspend stretch ("超支 0.8 度"). Rendered next to
     * the value label while overspend is active, in the overspend tone.
     */
    overspendLabel: { type: String, default: undefined },
    /** Overspend block tone; see {@link OverspendTone}. */
    overspendTone: { type: String as PropType<OverspendTone>, default: "muted" },
    /**
     * Trailing ghost layer (determinate plain path only): a translucent
     * fill that eases toward the live value ONE BEHIND the solid fill,
     * driven on the shared animation bus (normal tier, exponential
     * approach - refresh-rate invariant, parked with the whole context
     * under reduced motion, where the layer does not render at all). A
     * burst of value updates then reads as one smooth comet-trail motion
     * and a backward correction shrinks gently instead of snapping. Off
     * by default; the default render is byte-identical.
     */
    ghost: { type: Boolean, default: false },
    /**
     * Debounce window (ms) for value changes - the debounce half of the
     * smoothing pair. Leading + trailing on the shared animation bus: the
     * first change of a burst applies immediately, everything landing
     * inside the armed window coalesces into ONE trailing application.
     * While the bus is parked (reduced motion) values apply instantly.
     * 0 (default) is off; the default render is byte-identical.
     */
    debounceMs: { type: Number, default: 0 },
    /**
     * Hold the displayed value at its running maximum - progress only
     * ever moves forward while the pass runs; a null value clears the
     * hold (a new pass restarts from scratch). For producers whose event
     * channel can deliver an older sample after a newer one.
     */
    monotone: { type: Boolean, default: false },
  },
  setup(props) {
    const segmented = computed(() => props.segments != null);

    // ── the opt-in smoothing pipeline (all three mechanisms ride the
    //    shared animation bus; with every one off, `shown` mirrors
    //    props.value directly and the render is byte-identical) ──

    /** The displayed raw value: monotone-held, debounced, then rendered. */
    const shown = ref<number | null>(props.value);
    /** The monotone high-water mark (null = no pass armed). */
    const hold = ref<number | null>(null);
    /** Whether a debounce window is currently armed on the bus. */
    const armed = ref(false);
    /** The newest value seen inside the armed window. */
    let pending: number | null = null;
    /** The bus-ridden window one-shot (scheduleAfter). */
    let debounceTimer: AnimationHandle | null = null;

    /** The family's reduced-motion read (HkTransitionContainer
     *  precedent): the OS preference or the host's global animation
     *  switch. Under it, values apply instantly and the ghost layer is
     *  not rendered - instant fills ARE the reduced-motion bar. */
    function reducedMotion(): boolean {
      if (typeof window === "undefined") return false;
      const media = typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
        : false;
      return media || document.documentElement.dataset.cssAnimations === "0";
    }

    function applyValue(v: number | null): void {
      let t = v;
      if (props.monotone) {
        if (t == null) hold.value = null;
        else {
          hold.value = hold.value == null ? t : Math.max(hold.value, t);
          t = hold.value;
        }
      }
      // Parked bus or reduced motion: no frame callbacks will arrive to
      // discharge a window - apply instantly.
      if (!props.debounceMs || reducedMotion() || isAnimationParked()) {
        shown.value = t;
        return;
      }
      // Leading + trailing debounce on the bus: the first change of a
      // burst applies at once; everything landing inside the armed window
      // coalesces into ONE trailing application (scheduleAfter rides the
      // shared clock like every other bus timer).
      pending = t;
      if (armed.value) return;
      armed.value = true;
      shown.value = t;
      debounceTimer?.disconnect();
      debounceTimer = scheduleAfter(() => {
        armed.value = false;
        debounceTimer = null;
        if (pending !== shown.value) shown.value = pending;
      }, props.debounceMs);
    }

    watch(() => props.value, applyValue, { immediate: true });

    const pct = computed(() => {
      if (shown.value == null) return null;
      // roundPct: the float noise of value/max*100 must not leak into the
      // painted width (the helper's stated purpose - 4 decimals ≈ 0.1px).
      return roundPct(Math.min(100, Math.max(0, (shown.value / props.max) * 100)));
    });

    // ── the trailing ghost layer (bus-driven exponential approach) ──

    /** The trail's position in pct units; null = the layer is hidden. */
    const trail = ref<number | null>(null);
    /** The bus frame entry; armed only while the trail has ground to
     *  cover, so a settled bar costs no frames at all. */
    let ghostFrames: AnimationHandle | null = null;

    /** Time constant of the approach (seconds): the trail covers ~63% of
     *  its gap per 0.3s - visibly slower than the solid fill's 0.25s
     *  width ease, which is what makes it read as a trailing layer. */
    const TRAIL_TAU_S = 0.3;
    /** Below this gap (pct points) the trail snaps shut and the frame
     *  entry disarms - a settled bar must not churn the bus. */
    const TRAIL_SNAP = 0.2;

    function onGhostFrame(ctx: { delta: number }): void {
      const target = pct.value ?? 0;
      const current = trail.value ?? 0;
      const next = current + (target - current) * (1 - Math.exp(-ctx.delta / TRAIL_TAU_S));
      if (Math.abs(target - next) < TRAIL_SNAP) {
        trail.value = target;
        ghostFrames?.disconnect();
        ghostFrames = null;
        return;
      }
      trail.value = next;
    }

    function retargetGhost(): void {
      const need = props.ghost && pct.value != null && !reducedMotion();
      if (need) {
        // Arm at zero (not null): the layer renders from the first frame
        // and the frames ease it toward the value.
        if (trail.value == null) trail.value = 0;
        if (ghostFrames == null) ghostFrames = onFrame(onGhostFrame, "normal");
        return;
      }
      if (ghostFrames != null) {
        ghostFrames.disconnect();
        ghostFrames = null;
        trail.value = pct.value;
      }
    }

    watch([pct, () => props.ghost], retargetGhost);
    // The watcher fires on CHANGES only, and pct is already settled by the
    // time it registers (applyValue ran with immediate) - arm explicitly
    // for the initial state, like useApproachEnd's post-watch bind().
    retargetGhost();

    if (getCurrentScope()) {
      onScopeDispose(() => {
        debounceTimer?.disconnect();
        debounceTimer = null;
        ghostFrames?.disconnect();
        ghostFrames = null;
      });
    }

    /**
     * Overspend geometry, or `null` on every legacy path.
     *
     * The track grows to `max + overValue` so the quota edge stays at a
     * fixed visual share while the overspend stretch occupies the rest —
     * the same reading the quota card needs (a bar at 100% of quota keeps
     * filling, just in the muted "past quota" tone). Segments cannot sum
     * past 100% and the indeterminate sweep has no quantity at all, so
     * neither enters this path; `overValue: 0` does not either, which is
     * what keeps the no-overspend render byte-identical to the legacy one.
     */
    const overspendGeometry = computed<OverspendGeometry | null>(() => {
      if (segmented.value || shown.value == null) return null;
      const value = shown.value;
      const over = Math.max(0, props.overValue != null ? props.overValue : value - props.max);
      if (!(over > 0)) return null;
      const total = props.max + over;
      // A degenerate max/over pair (negative or zero total) has no
      // meaningful split — leave it to the legacy fill rather than emit
      // NaN widths.
      if (!(total > 0)) return null;
      return {
        total,
        // Quota edge: the consumed amount capped at `max`, so a value past
        // quota never paints past the divider.
        mainPct: roundPct(clampPct((Math.min(value, props.max) / total) * 100)),
        overPct: roundPct(clampPct((over / total) * 100)),
      };
    });

    const secondaryPct = computed(() => {
      if (props.secondary == null) return null;
      const total = overspendGeometry.value?.total ?? props.max;
      return Math.min(100, Math.max(0, (props.secondary / total) * 100));
    });

    const displayLabel = computed(() => {
      if (props.label) return props.label;
      // Segmented mode has no single value to render — only an explicit
      // caller label makes sense there.
      if (segmented.value) return "";
      if (pct.value == null) return "";
      return `${Math.round(pct.value)}%`;
    });

    const overspendCaption = computed(() =>
      overspendGeometry.value != null && props.overspendLabel ? props.overspendLabel : null,
    );

    const segWidth = (value: number) => `${Math.min(100, Math.max(0, value))}%`;

    /**
     * Label row. With no overspend caption this renders exactly the legacy
     * `<span class="hk-progress-bar-label">label</span>` (one text child),
     * or nothing at all — the byte-identity the regression fixture pins.
     */
    function renderLabel(): VNode | null {
      if (!props.showLabel && overspendCaption.value == null) return null;
      if (overspendCaption.value == null) {
        return <span class="hk-progress-bar-label">{displayLabel.value}</span>;
      }
      return (
        <span class="hk-progress-bar-label">
          {props.showLabel ? displayLabel.value : ""}
          <span
            class={[
              "hk-progress-bar-overspend-label",
              `hk-progress-bar-overspend-label-${props.overspendTone}`,
            ]}
          >
            {overspendCaption.value}
          </span>
        </span>
      );
    }

    /** The secondary overlay (same node in both fill modes). */
    function renderSecondary(): VNode | null {
      if (secondaryPct.value == null) return null;
      return (
        <div
          class={["hk-progress-bar-secondary", `hk-progress-bar-secondary-${props.status}`]}
          style={{ width: `${secondaryPct.value}%` }}
        />
      );
    }

    return () => (
      <div class="hk-progress-bar" data-size={props.size}>
        {renderLabel()}
        <div
          class={[
            "hk-progress-bar-track",
            segmented.value ? "hk-progress-bar-track--segments" : "",
            overspendGeometry.value ? "hk-progress-bar-track--overspend" : "",
          ]}
        >
          {segmented.value ? (
            (props.segments ?? []).map((s, i) => (
              <div
                key={i}
                class={["hk-progress-bar-seg", s.class]}
                style={{
                  width: segWidth(s.value),
                  ...(s.color ? { background: s.color } : {}),
                }}
              />
            ))
          ) : overspendGeometry.value ? (
            <>
              {renderSecondary()}
              <div
                class={["hk-progress-bar-fill", `hk-progress-bar-fill-${props.status}`]}
                style={{ width: `${overspendGeometry.value.mainPct}%` }}
              />
              {/*
                The 1px divider is carved OUT of the overspend block's
                inline-start edge rather than painted as its own line: the
                track's background shows through the seam, so the separator
                needs no colour of its own and the same geometry mirrors in
                RTL. `calc` keeps the seam exactly 1px whatever the track
                width; a sub-pixel overspend ends up 0 wide, which is the
                honest picture of a sliver past quota.
              */}
              <div
                class={[
                  "hk-progress-bar-overspend",
                  `hk-progress-bar-overspend-${props.overspendTone}`,
                ]}
                style={{
                  insetInlineStart: `calc(${overspendGeometry.value.mainPct}% + 1px)`,
                  width: `calc(${overspendGeometry.value.overPct}% - 1px)`,
                }}
                aria-hidden="true"
              />
            </>
          ) : pct.value != null ? (
            <>
              {/* The trailing ghost (opt-in, see the prop): translucent,
                  UNDER the solid fill, one beat behind on the bus-driven
                  ease. Skipped under reduced motion - instant fills ARE
                  the reduced-motion bar. */}
              {props.ghost && trail.value != null && (
                <div
                  class="hk-progress-bar-trail"
                  style={{ width: `${roundPct(clampPct(trail.value))}%` }}
                  aria-hidden="true"
                />
              )}
              {renderSecondary()}
              <div
                class={["hk-progress-bar-fill", `hk-progress-bar-fill-${props.status}`]}
                style={{ width: `${pct.value}%` }}
              />
            </>
          ) : (
            <div class={["hk-progress-bar-indeterminate", `hk-progress-bar-indeterminate-${props.status}`]} />
          )}
        </div>
      </div>
    );
  },
});
