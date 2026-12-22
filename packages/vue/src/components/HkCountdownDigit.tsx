import { defineComponent, onBeforeUnmount, ref, watch, type PropType } from "vue";

import { scheduleCronAfter, type CronHandle } from "../runtime/cronBus";

/**
 * HkCountdownDigit — single-digit rolling countdown ("5s", "4s", …).
 * (Upstreamed from shittim-chest's plana-legacy layer.)
 *
 * Self-contained: the flip animation keyframes ride an inline <style> so
 * the digit works anywhere without a stylesheet import. The `key` bump on
 * the slot forces Vue to re-create the flip pair per value change, which
 * restarts both CSS animations from 0%.
 *
 * The trailing unit defaults to "s"; pass `unit="min"` (or another label) to
 * replace it, or `unit={null}` to render no unit span at all — a multi-digit
 * countdown is a row of cells whose last cell carries the unit.
 */
export const HkCountdownDigit = defineComponent({
  name: "HkCountdownDigit",
  props: {
    value: { type: Number, default: 0 },
    unit: { type: String as PropType<string | null>, default: "s" },
  },
  setup(props) {
    const key = ref(0);
    const oldDigit = ref(String(props.value));
    const newDigit = ref(String(props.value));

    // Fallback commit: under the global animation switch
    // (`html[data-css-animations="0"]`, driven by reduced motion /
    // performance suspension) both flip keyframes are paused at 0% and the
    // OLD digit would stay visible forever. A cronBus one-shot always fires
    // (the rAF-driven animation bus is parked in that situation) and settles
    // the pair on the current digit without bumping the slot key. Under
    // normal animation the 300ms flip has already reached the same end
    // state, so the commit is a visual no-op.
    const FLIP_COMMIT_MS = 350;
    let fallback: CronHandle | null = null;

    function cancelFallback() {
      if (fallback) {
        fallback.disconnect();
        fallback = null;
      }
    }

    function armFallback() {
      cancelFallback();
      fallback = scheduleCronAfter(() => {
        fallback = null;
        const current = String(props.value);
        oldDigit.value = current;
        newDigit.value = current;
      }, FLIP_COMMIT_MS);
    }

    const stopWatch = watch(
      () => props.value,
      (next, old) => {
        if (next !== old) {
          oldDigit.value = String(old);
          newDigit.value = String(next);
          key.value++;
          armFallback();
        }
      },
    );
    onBeforeUnmount(() => {
      stopWatch();
      cancelFallback();
    });

    return () => (
      <span
        class="hk-countdown-digit"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0",
          fontVariantNumeric: "tabular-nums",
          height: "1em",
          lineHeight: 1,
          fontWeight: 700,
        }}
      >
        <span
          key={key.value}
          class="hk-countdown-digit-slot"
          style={{
            position: "relative",
            display: "inline-flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            height: "1em",
            width: "1ch",
          }}
        >
          <span
            class="hk-flip-out"
            style={{
              display: "block",
              lineHeight: 1,
              animation: "hk-flip-out 0.3s cubic-bezier(0.4, 0, 0.2, 1) both",
            }}
          >
            {oldDigit.value}
          </span>
          <span
            class="hk-flip-in"
            style={{
              display: "block",
              lineHeight: 1,
              position: "absolute",
              inset: 0,
              animation: "hk-flip-in 0.3s cubic-bezier(0.4, 0, 0.2, 1) both",
            }}
          >
            {newDigit.value}
          </span>
        </span>
        {props.unit !== null && (
          <span
            style={{
              fontSize: "0.75em",
              opacity: 0.6,
              fontWeight: 400,
            }}
          >
            {props.unit}
          </span>
        )}
        <style>{`
          @keyframes hk-flip-out {
            0%   { transform: translateY(0); opacity: 1; }
            100% { transform: translateY(-1em); opacity: 0; }
          }
          @keyframes hk-flip-in {
            0%   { transform: translateY(1em); opacity: 0; }
            100% { transform: translateY(0); opacity: 1; }
          }
        `}</style>
      </span>
    );
  },
});
