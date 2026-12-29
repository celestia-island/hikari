// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.
import { defineComponent, type PropType } from "vue";

import { formatBytes } from "../utils/format";
import "./HkRateTag.scss";

/**
 * HkRateTag — a transfer-rate readout as a segmented line, one
 * horizontal row in the HkDateTag family idiom: the bright
 * `formatBytes` value (IEC byte scale — B / KiB / MiB / GiB,
 * tabular-nums) followed by the muted "/s" unit pair, e.g.
 * "1.2 MiB/s".
 *
 * Generic business part (peer of HkDateTag / HkTemplateText): hosts
 * render compact per-row transfer rates — shittim-chest's loading
 * dock download-speed chip is the first consumer (dock row right
 * end, inside an `HkTag size="sm"` shell).
 *
 * Contract:
 *  - `bytesPerSecond` is bytes PER SECOND; `formatBytes` is applied
 *    to that number DIRECTLY (no /s rescaling — the muted unit
 *    segments carry the "per second", the value segment stays the
 *    pure formatBytes figure for that magnitude).
 *  - Value range: non-finite (NaN / ±Infinity) or negative input
 *    renders the deterministic "0 B" value — the full "0 B/s"
 *    three-segment line still renders; the component never hides
 *    itself (the caller owns the empty state, same as HkDateTag).
 *    Sub-one-byte rates floor the same way ("0.5 B/s" reads "0 B"):
 *    that is the shared formatBytes contract, not a local clamp.
 *  - SHELL-LESS by design: no padding, background or radius here.
 *    The chip wrapping it owns the shell — in the dock that is
 *    `HkTag size="sm"`; this component is content only.
 */
export const HkRateTag = defineComponent({
  name: "HkRateTag",
  props: {
    /** Bytes per second; non-finite / negative renders the
     * deterministic "0 B" value. */
    bytesPerSecond: { type: Number as PropType<number>, required: true },
  },
  setup(props) {
    return () => (
      <span class="hk-rate-tag">
        <span class="hk-rate-tag__value">{formatBytes(props.bytesPerSecond)}</span>
        <span class="hk-rate-tag__sep">/</span>
        <span class="hk-rate-tag__unit">s</span>
      </span>
    );
  },
});

export default HkRateTag;
