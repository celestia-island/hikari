import { Package } from "lucide-vue-next";

import { defineComponent, h, type Component, type PropType } from "vue";

import { useI18n } from "../i18n/context";
import HSpinner from "./HkSpinner";
import "./HkEmptyState.scss";

/** The component's `fit`: the Rust wire enum plus the Vue-only `overlay`. */
export type HkEmptyStateFit = "page" | "fill" | "overlay";

export default defineComponent({
  name: "HkEmptyState",
  props: {
    /** Heading text. Optional — the loading variant renders without a title. */
    title: { type: String, default: undefined },
    description: { type: String, default: undefined },
    /** Icon component (lucide-vue-next style); rendered via h() at size 32. */
    icon: { type: [Object, Function] as PropType<Component>, default: undefined },
    /** Loading variant: only a centered spinner, exposed as a status region. */
    loading: { type: Boolean, default: false },
    /** page = bounded, centered card on desktop; fill = stretch to the host;
     *  overlay = absolute, spanning the nearest positioned ancestor so a
     *  page/document root centers the state for free, without the page
     *  preparing its own wrapper — the shell-level guarantee that every
     *  sub-page's empty state lands centered (user direction 2026-12-26).
     *  The overlay is pointer-transparent so content beneath it keeps
     *  hit-testing; the card subtree is lifted back to pointer-events: auto,
     *  or an action-slot button stops receiving clicks (chest learned this
     *  the hard way: its primary Configure button went dead under the
     *  transparent layer). The overlay IS the card, bounded by the page
     *  variant's cap and centered by auto margins, so `boxed` + `overlay`
     *  paints a centered card, never a full-bleed surface. It centers
     *  against the NEAREST POSITIONED ANCESTOR: a page root that is
     *  `position: absolute; inset: 0` or `position: relative` with a
     *  definite box — the shell contract every hikari scroll container
     *  (`position: relative`) and page slot satisfies. With no positioned
     *  ancestor it spans the initial containing block (the viewport), so
     *  a host that forgets its positioned root centers over its chrome. */
    fit: {
      type: String as PropType<HkEmptyStateFit>,
      default: "page",
    },
    /** Draw the component's own surface (background, border, blur). Off by
     *  default: most hosts (cards, modals, panels) already provide a
     *  surface, and a boxed empty state inside them reads as a second
     *  nested placeholder layer. Set this only when the empty state stands
     *  directly on the page with no outer frame of its own. */
    boxed: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    const { t } = useI18n();
    return () => (
      <div
        class={[
          "hk-empty-state",
          props.fit === "overlay"
            ? "hk-empty-state--overlay"
            : props.fit === "fill"
              ? "hk-empty-state--fill"
              : "hk-empty-state--page",
          props.loading && "hk-empty-state--loading",
          props.boxed && "hk-empty-state--boxed",
        ]}
        role={props.loading ? "status" : undefined}
        aria-busy={props.loading ? "true" : undefined}
      >
        {props.loading ? (
          <>
            {/* The status region needs text content, or screen readers
                announce an empty live region when the spinner appears. */}
            <span class="hk-empty-sr-only">
              {t("hikari::emptyState.loading", "Loading")}
            </span>
            <HSpinner center />
          </>
        ) : (
          <>
            <div class="hk-empty-icon">
              {slots.icon ? (
                slots.icon()
              ) : props.icon ? (
                h(props.icon, { size: 32, "aria-hidden": true })
              ) : (
                <Package size={48} stroke-width={1.5} />
              )}
            </div>
            {props.title ? <p class="hk-empty-title">{props.title}</p> : null}
            {props.description ? (
              <p class="hk-empty-desc">{props.description}</p>
            ) : null}
          </>
        )}
        {!props.loading && (
          <div class="hk-empty-action">{slots.action?.()}</div>
        )}
      </div>
    );
  },
});
