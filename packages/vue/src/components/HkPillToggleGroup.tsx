import { defineComponent, h, type PropType, type VNode } from "vue";

import { useOptionStrip } from "../composables/useOptionStrip";
import "./HkPillToggleGroup.scss";

/** Semantic tone channel for a pill's ACTIVE tint — the same vocabulary
 *  the HkRangeRibbon segment family speaks (a filter bar can keep its
 *  lane-hue identity while riding the shared pill chrome). Omit (or
 *  "primary") = the default primary tint. A tone recolors the ACTIVE
 *  state only; inactive pills stay muted regardless of tone. */
export type HkPillTone = "primary" | "success" | "secondary" | "warning" | "error" | "muted";

/** One toggleable pill of the group. */
export interface HkPillToggleGroupOption {
  /** Stable identity — the value emitted back through `toggle`. */
  value: string;
  label: string;
  /** Optional leading glyph. Accepts EITHER a component (a lucide icon
   * function, a defineComponent options object) or a prebuilt vnode —
   * both normalize to a rendered element; anything else is skipped
   * (never stringified: a raw function child renders as source text,
   * which is exactly the landmine this normalization defuses). */
  icon?: unknown;
  /** Active-tint hue channel (see {@link HkPillTone}). */
  tone?: HkPillTone;
}

/** Normalize an option icon to a renderable vnode. A component (function
 * or options object) is instantiated with `h`; a prebuilt vnode passes
 * through; anything else (string, number, null) renders nothing. */
function resolveIcon(icon: unknown): VNode | null {
  if (icon == null) return null;
  if (typeof icon === "object") return icon as VNode;
  if (typeof icon === "function") return h(icon as Parameters<typeof h>[0]);
  return null;
}

/**
 * HkPillToggleGroup — the segmented pill-track multi-select: shared
 * chrome around per-option toggle buttons, the active option carrying
 * the indicator tint directly (multi-select cannot use HkTabs — its
 * sliding indicator is radio semantics). Grammar ported from the wowsp
 * 水表查询 filter bar's option strip (2026-10-11); the track is the
 * ONE-LINE PANNABLE STRIP (same-day follow-up direction): overflow
 * hides under edge fades and pans by wheel / mouse drag / native touch,
 * exactly the 水表 popups' behavior — a wrapping track always measured
 * ONE long line inside HkPopover's max-content panel and ran off-screen
 * (wowsp #667). Phones relax back into a wrapping group (wrap replaces
 * the pan; the hug survives — a one-line set stays pill-width) via the
 * SCSS media query.
 * The track HUGS its pills (`inline-flex` + `width: fit-content` clamped
 * by `max-width: 100%`), so a two-option state toggle inside a narrow
 * table cell frames its own width instead of framing an empty box to the
 * right of the last pill (2026-11-19 chest GrantListEditor report);
 * the clamp keeps the pannable strip intact whenever the pills really
 * overflow.
 *
 * Deliberately THIN (the host owns the set): `toggle(value)` reports one
 * pill toggled; the optional leading all-pill reports `all()` and the
 * HOST decides what that means (clear the facet, or select everything —
 * both are legitimate; see HkFilterChip and the provider model groups).
 * `selected` is the single source of truth and is never mutated here.
 */
export default defineComponent({
  name: "HkPillToggleGroup",
  props: {
    /** Accessible name of the group (role=group aria-label). */
    label: { type: String, required: true },
    options: {
      type: Array as PropType<HkPillToggleGroupOption[]>,
      default: () => [],
    },
    /** The picked values — single source of truth, never mutated here. */
    selected: { type: Object as PropType<Set<string>>, default: () => new Set<string>() },
    /** The leading all-pill's label; omit to hide the all-pill. The pill
     * wears the active tint exactly when nothing is picked. */
    allLabel: { type: String, default: undefined },
    /** Disables every pill (the all-pill included): a disabled editor's
     *  view strip must not offer a switch its host would refuse. */
    disabled: { type: Boolean, default: false },
    /** Pill-suffix renderer (2026-11-19, the filter-chip sort arrows): one
     * call per rendered pill — a null value scopes the ALL-pill, a value
     * scopes that option — rendered UNWRAPPED after the label so the
     * suffix carries its own classes (a direction arrow rides its lucide
     * class; the pill's flex gap seats it). Re-evaluated every render: the
     * host rebuilds the returned vnode when its state moves, nothing is
     * cached here. */
    renderTrailing: {
      type: Function as PropType<(value: string | null) => VNode | undefined>,
      default: undefined,
    },
  },
  emits: {
    toggle: (_value: string) => true,
    all: () => true,
  },
  setup(props, { emit }) {
    const { stripEl, panning, onPointerDown } = useOptionStrip();

    return () => (
      <div
        ref={stripEl}
        class="hk-pill-group"
        role="group"
        aria-label={props.label}
        data-panning={panning.value || undefined}
        onPointerdown={onPointerDown}
      >
        {props.allLabel != null && (
          <button
            type="button"
            class="hk-pill-group-pill"
            data-active={props.selected.size === 0 || undefined}
            aria-pressed={props.selected.size === 0 ? "true" : "false"}
            disabled={props.disabled}
            onClick={() => {
              if (!props.disabled) emit("all");
            }}
          >
            {props.allLabel}
            {props.renderTrailing?.(null)}
          </button>
        )}
        {props.options.map((o) => {
          const icon = resolveIcon(o.icon);
          return (
            <button
              type="button"
              key={o.value}
              class="hk-pill-group-pill"
              data-tone={o.tone && o.tone !== "primary" ? o.tone : undefined}
              data-active={props.selected.has(o.value) || undefined}
              aria-pressed={props.selected.has(o.value) ? "true" : "false"}
              disabled={props.disabled}
              onClick={() => {
                if (!props.disabled) emit("toggle", o.value);
              }}
            >
              {icon != null && <span class="hk-pill-group-icon">{icon}</span>}
              {o.label}
              {props.renderTrailing?.(o.value)}
            </button>
          );
        })}
      </div>
    );
  },
});
