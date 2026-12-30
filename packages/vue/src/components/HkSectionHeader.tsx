import { defineComponent, h, type Component, type PropType } from "vue";

import HkIconButton from "./HkIconButton";
import "./HkSectionHeader.scss";

export type SectionHeaderVariant = "default" | "micro" | "mono";

/**
 * HkSectionHeader — the standard in-card / in-page section header.
 *
 * The audit that introduced this counted ~89 distinct hand-rolled
 * treatments for the same anatomy across the consumers: a small
 * semibold heading, an optional one-line description under (or beside)
 * it, an optional right-aligned actions cluster, and occasionally a
 * leading icon or a trailing count badge. One component replaces the
 * family.
 *
 * Variants:
 * - `default` — `text-sm font-semibold` heading (the dominant idiom).
 * - `micro`   — tiny uppercase eyebrow label for dense panels.
 * - `mono`    — mono-caption idiom used by ledgers/detail rails.
 *
 * The header also owns the standardized LOCAL ADD VERB (user direction
 * 2026-12-30, replacing the labeled add buttons lists used to carry):
 * `add` renders a 24px ghost plus icon button as the leading item of the
 * actions cluster — icon-only, with its accessible name defaulting to the
 * section title (override via `addLabel`) — and emits `add`. Custom
 * `actions` render after it; a page-level create still belongs to the page
 * action bar, never here.
 *
 * ```tsx
 * <HkSectionHeader title="Token Usage" description="Per model this range">
 *   {{ actions: () => <HkButton size="sm">Export</HkButton> }}
 * </HkSectionHeader>
 * ```
 */
export const HkSectionHeader = defineComponent({
  name: "HkSectionHeader",
  props: {
    title: { type: String, required: true },
    /** Heading element: h2/h3 keep document outline, div for visual-only. */
    level: { type: String as PropType<"h2" | "h3" | "div">, default: "h3" },
    /** One-line description rendered under the heading. */
    description: { type: String, default: undefined },
    /** Leading icon component. */
    icon: { type: [Object, Function] as PropType<Component>, default: undefined },
    /** Trailing count badge (e.g. "12 total") rendered beside the title. */
    count: { type: String, default: undefined },
    variant: { type: String as PropType<SectionHeaderVariant>, default: "default" },
    /** Tighter spacing for dense panels. */
    dense: { type: Boolean, default: false },
    /** Standard local-add verb: render the 24px ghost plus icon button in
     *  the actions cluster (leading, before custom actions). */
    add: { type: Boolean, default: false },
    addDisabled: { type: Boolean, default: false },
    /** Accessible name override for the add verb (defaults to the title —
     *  an icon-only button announces the section it acts on). */
    addLabel: { type: String, default: undefined },
  },
  emits: {
    add: (_event: MouseEvent) => true,
  },
  setup(props, { slots, emit }) {
    return () => {
      // Collect non-null kids so the cluster never renders Vue's comment
      // placeholders for null branches (an actions-only header keeps the
      // exact master DOM: no <!----> before the slot content).
      const actionKids: ReturnType<typeof h>[] = [];
      if (props.add) {
        actionKids.push(
          <HkIconButton
            size={24}
            variant="ghost"
            icon="plus"
            aria-label={props.addLabel ?? props.title}
            disabled={props.addDisabled}
            data-hk-section-add=""
            onClick={(event: MouseEvent) => emit("add", event)}
          />,
        );
      }
      if (slots.actions) actionKids.push(...slots.actions());
      const heading = h(
        props.level,
        { class: "hk-section-header-title" },
        [
          props.title,
          props.count != null ? <span class="hk-section-header-count">{props.count}</span> : null,
        ],
      );
      return (
        <div
          class={[
            "hk-section-header",
            `hk-section-header-${props.variant}`,
            props.dense && "hk-section-header-dense",
          ]}
        >
          <div class="hk-section-header-row">
            {props.icon ? <span class="hk-section-header-icon">{h(props.icon, { size: 15 })}</span> : null}
            {heading}
            {actionKids.length > 0 ? (
              <div class="hk-section-header-actions">{actionKids}</div>
            ) : null}
          </div>
          {props.description ? (
            <p class="hk-section-header-description">{props.description}</p>
          ) : slots.description ? (
            <p class="hk-section-header-description">{slots.description()}</p>
          ) : null}
        </div>
      );
    };
  },
});
