import { defineComponent, onBeforeUnmount, ref, watch, type PropType } from "vue";

import { scheduleCronAfter, type CronHandle } from "../runtime/cronBus";

/**
 * HkCountdownNumber — a multi-digit flip odometer over an already-formatted
 * numeric string ("147", "1.2k", "9.8s", "15", "12,345").
 *
 * Every digit character gets a 1ch flip cell; non-digit characters
 * ("k . s , : %") stay static text. A value change flips only the digit
 * cells whose character changed, re-keying the cell so both keyframes
 * restart from 0% (the same `hk-flip-out` / `hk-flip-in` pair
 * HkCountdownDigit uses). A length change rebuilds the whole row instead of
 * aligning digits positionally.
 *
 * Fallback commit: under the global animation switch
 * (`html[data-css-animations="0"]`, driven by reduced motion /
 * performance suspension) the flip keyframes are paused at 0% and the old
 * digit would stay visible. A per-cell cronBus one-shot settles that cell
 * on its current digit after FLIP_COMMIT_MS without bumping its key. Under
 * normal animation the 300ms flip has already reached the same end state.
 */
interface FlipCell {
  id: number;
  current: string;
  old: string;
  flipping: boolean;
}

function isDigit(ch: string): boolean {
  return ch >= "0" && ch <= "9";
}

export const HkCountdownNumber = defineComponent({
  name: "HkCountdownNumber",
  props: {
    value: { type: [String, Number] as PropType<string | number>, required: true },
    label: { type: String, default: undefined },
  },
  setup(props) {
    let nextId = 1;
    function makeCell(ch: string): FlipCell {
      return { id: nextId++, current: ch, old: ch, flipping: false };
    }

    const cells = ref<FlipCell[]>(String(props.value).split("").map(makeCell));
    const FLIP_COMMIT_MS = 350;
    const fallbacks = new Map<number, CronHandle>();

    function cancelFallback(id: number) {
      const handle = fallbacks.get(id);
      if (handle) {
        handle.disconnect();
        fallbacks.delete(id);
      }
    }

    function cancelAllFallbacks() {
      for (const handle of fallbacks.values()) handle.disconnect();
      fallbacks.clear();
    }

    function armFallback(id: number) {
      cancelFallback(id);
      const handle = scheduleCronAfter(() => {
        fallbacks.delete(id);
        const cell = cells.value.find((entry) => entry.id === id);
        if (cell) {
          cell.flipping = false;
          cell.old = cell.current;
        }
      }, FLIP_COMMIT_MS);
      fallbacks.set(id, handle);
    }

    function update(nextText: string) {
      const nextChars = nextText.split("");
      if (nextChars.length !== cells.value.length) {
        cancelAllFallbacks();
        cells.value = nextChars.map(makeCell);
        return;
      }
      for (let i = 0; i < nextChars.length; i++) {
        const cell = cells.value[i];
        const next = nextChars[i];
        if (cell.current === next) continue;
        cancelFallback(cell.id);
        const previous = cell.current;
        if (isDigit(previous) && isDigit(next)) {
          const flipped: FlipCell = {
            id: nextId++,
            current: next,
            old: previous,
            flipping: true,
          };
          cells.value[i] = flipped;
          armFallback(flipped.id);
        } else {
          cells.value[i] = makeCell(next);
        }
      }
    }

    const stopWatch = watch(
      () => String(props.value),
      (next) => update(next),
    );
    onBeforeUnmount(() => {
      stopWatch();
      cancelAllFallbacks();
    });

    return () => (
      <span
        class="hk-countdown-number"
        role="img"
        aria-label={props.label ?? String(props.value)}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0",
          fontVariantNumeric: "tabular-nums",
          height: "1em",
          lineHeight: 1,
        }}
      >
        {cells.value.map((cell) =>
          isDigit(cell.current) ? (
            <span
              key={cell.id}
              class="hk-countdown-number-cell"
              aria-hidden="true"
              style={{
                position: "relative",
                display: "inline-flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                height: "1em",
                width: "1ch",
                lineHeight: 1,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {cell.flipping ? (
                <>
                  <span
                    class="hk-flip-out"
                    style={{
                      display: "block",
                      lineHeight: 1,
                      animation: "hk-flip-out 0.3s cubic-bezier(0.4, 0, 0.2, 1) both",
                    }}
                  >
                    {cell.old}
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
                    {cell.current}
                  </span>
                </>
              ) : (
                <span
                  class="hk-countdown-number-digit"
                  style={{ display: "block", lineHeight: 1 }}
                >
                  {cell.current}
                </span>
              )}
            </span>
          ) : (
            <span
              key={cell.id}
              class="hk-countdown-number-static"
              style={{ display: "inline-block", whiteSpace: "pre", lineHeight: 1 }}
            >
              {cell.current}
            </span>
          ),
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
