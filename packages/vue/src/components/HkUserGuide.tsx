import { ChevronLeft, ChevronRight } from "lucide-vue-next";

import { defineComponent, type PropType } from "vue";

import { useI18n } from "../i18n/context";
import "./HkUserGuide.scss";

/** The card's placement rung: which side the arrow decoration sits on.
 *  Mirrors the Rust crate's `GuidePlacement` (`display/user_guide.rs`),
 *  whose derived default is `top` — `bottom` is `GuideStep`'s hand-written
 *  `Default`, not the enum's. */
export type HkUserGuidePlacement = "top" | "bottom" | "left" | "right";

/** One step of the tour. Mirrors the Rust crate's `GuideStep` field for
 *  field: `target`, `title`, `description` and `placement`. */
export interface HkUserGuideStep {
  target: string;
  title: string;
  description: string;
  placement: HkUserGuidePlacement;
}

export default defineComponent({
  name: "HkUserGuide",
  props: {
    /** The scripted tour. The Rust half's `#[define_props]` default for it
     *  is an empty array, which renders nothing at all; it is required
     *  here because a tour without steps is a no-op anyway. */
    steps: { type: Array as PropType<HkUserGuideStep[]>, required: true },
    /** The controlled index, clamped into the list on both halves: a
     *  `current` past the end renders the last step. The card never
     *  advances itself — the buttons only call back. */
    current: { type: Number, default: 0 },
    /** Master switch: `false` (or an empty `steps`) renders nothing, so
     *  "hidden" and "not built yet" are the same DOM. */
    visible: { type: Boolean, default: true },
    /** Adds the `1 / 3` counter beside the title AND the dot row (the
     *  dots only appear past one step). One switch, not two. */
    showProgress: { type: Boolean, default: true },
    /** Renders the Skip button. Skipping only calls back — the host
     *  reacts by flipping `visible` or unmounting. */
    skippable: { type: Boolean, default: true },
    /** Extra class, appended after the placement class on the card root. */
    class: { type: String, default: "" },
    /** Index change report: Next on every step but the last, Back on
     *  every step but the first. Rust's `on_step_change`. */
    onStepChange: {
      type: Function as PropType<(step: number) => void>,
      default: undefined,
    },
    /** Finish report: the Next button's last-step call. Rust's
     *  `on_finish`. */
    onFinish: {
      type: Function as PropType<() => void>,
      default: undefined,
    },
    /** Skip report, called unconditionally by the Skip button. Rust's
     *  `on_skip`. */
    onSkip: {
      type: Function as PropType<() => void>,
      default: undefined,
    },
  },
  setup(props) {
    const { t } = useI18n();
    return () => {
      if (!props.visible || props.steps.length === 0) return null;

      // Rust's `current` is a `usize` saturated with `.min(len - 1)`: negative / NaN / non-integer input is unrepresentable there and maps to 0 (the usize default), past-the-end keeps the upper saturation.
      const currentStep =
        Number.isInteger(props.current) && props.current >= 0
          ? Math.min(props.current, props.steps.length - 1)
          : 0;
      const totalSteps = props.steps.length;
      const isLastStep = currentStep === totalSteps - 1;
      const isFirstStep = currentStep === 0;
      const step = props.steps[currentStep];

      const next = () => {
        if (isLastStep) props.onFinish?.();
        else props.onStepChange?.(currentStep + 1);
      };
      const prev = () => {
        if (!isFirstStep) props.onStepChange?.(currentStep - 1);
      };
      const skip = () => props.onSkip?.();

      return (
        <>
          <div class="hk-user-guide-overlay" />
          <div
            class={[
              "hk-user-guide-container",
              `hk-user-guide-placement-${step.placement}`,
              props.class || null,
            ]}
          >
            <div class="hk-user-guide-arrow" />
            <div class="hk-user-guide-content">
              <div class="hk-user-guide-header">
                <span class="hk-user-guide-title">{step.title}</span>
                {props.showProgress ? (
                  <span class="hk-user-guide-counter">
                    {`${currentStep + 1} / ${totalSteps}`}
                  </span>
                ) : null}
              </div>
              <div class="hk-user-guide-description">{step.description}</div>
              <div class="hk-user-guide-footer">
                {props.skippable ? (
                  <button class="hk-user-guide-skip-button" onClick={skip}>
                    {t("hikari::userGuide.skip", "Skip")}
                  </button>
                ) : null}
                <div class="hk-user-guide-navigation">
                  {!isFirstStep ? (
                    <button class="hk-user-guide-nav-button" onClick={prev}>
                      <ChevronLeft size={18} />
                    </button>
                  ) : null}
                  <button
                    class="hk-user-guide-nav-button hk-user-guide-primary-button"
                    onClick={next}
                  >
                    {isLastStep
                      ? t("hikari::userGuide.finish", "Finish")
                      : t("hikari::userGuide.next", "Next")}
                    {!isLastStep ? <ChevronRight size={18} /> : null}
                  </button>
                </div>
              </div>
            </div>
            {props.showProgress && totalSteps > 1 ? (
              <div class="hk-user-guide-progress">
                {props.steps.map((_, i) => (
                  <div
                    key={i}
                    class={[
                      "hk-user-guide-progress-dot",
                      i === currentStep ? "hk-user-guide-progress-dot-active" : null,
                    ]}
                  />
                ))}
              </div>
            ) : null}
          </div>
        </>
      );
    };
  },
});
