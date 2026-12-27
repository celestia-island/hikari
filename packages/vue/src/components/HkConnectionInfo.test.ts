// AI-generated: developed with the DeepSeek Harness agent (model deepseek-flash); human-directed.
import { describe, expect, it } from "vitest";
import { ref } from "vue";

import {
  deriveConnectionQuality,
  isDegradedConnection,
  qualityFromLatencyMs,
  useConnectionInfo,
  type ConnectionStateInput,
  type HkConnectionQuality,
} from "./HkConnectionInfo";

/**
 * The connection vocabulary shared with plana-rpc-client (2026-12-27): one
 * latency ladder, one quality derivation order, one degraded verdict. The two
 * repositories cannot import from each other, so these rules are mirrored by
 * hand — this file pins hikari's copy.
 */

describe("qualityFromLatencyMs", () => {
  it("follows the shared ladder at its boundaries", () => {
    const cases: Array<[number, HkConnectionQuality]> = [
      [0, "excellent"],
      [120, "excellent"],
      [120.5, "good"],
      [350, "good"],
      [350.5, "fair"],
      [900, "fair"],
      [900.5, "poor"],
      [5000, "poor"],
    ];
    for (const [latency, expected] of cases) {
      expect(qualityFromLatencyMs(latency), latency + "ms").toBe(expected);
    }
  });

  it("reads a missing or impossible measurement as unknown, never as fine", () => {
    expect(qualityFromLatencyMs(null)).toBe("unknown");
    expect(qualityFromLatencyMs(undefined)).toBe("unknown");
    expect(qualityFromLatencyMs(Number.NaN)).toBe("unknown");
    expect(qualityFromLatencyMs(Number.POSITIVE_INFINITY)).toBe("unknown");
    expect(qualityFromLatencyMs(-1)).toBe("unknown");
  });
});

describe("deriveConnectionQuality", () => {
  it("prefers the probe's own verdict", () => {
    expect(deriveConnectionQuality("connected", "ws", 20, "fair")).toBe("fair");
    expect(deriveConnectionQuality("degraded", "local", 20, "poor")).toBe("poor");
  });

  it("falls through an empty probe verdict to the ladder", () => {
    expect(deriveConnectionQuality("connected", "ws", 20, null)).toBe("excellent");
    expect(deriveConnectionQuality("connected", "ws", 700)).toBe("fair");
    expect(deriveConnectionQuality("degraded", "ws", 1200)).toBe("poor");
  });

  it("uses the tier table only when there is no measurement", () => {
    expect(deriveConnectionQuality("connected", "local", null)).toBe("excellent");
    expect(deriveConnectionQuality("connected", "ws", null)).toBe("good");
    expect(deriveConnectionQuality("connected", "sse", null)).toBe("fair");
    expect(deriveConnectionQuality("connected", "poll", null)).toBe("fair");
  });

  it("gives a link that is not live no quality at all", () => {
    expect(deriveConnectionQuality("reconnecting", "ws", 20, "good")).toBe("unknown");
    expect(deriveConnectionQuality("disconnected", "local", 20)).toBe("unknown");
    expect(deriveConnectionQuality("failed", "ws", null)).toBe("unknown");
    expect(deriveConnectionQuality("connecting", "ws", null)).toBe("unknown");
  });
});

describe("isDegradedConnection", () => {
  it("reads the probe flag, the degraded state and a poor quality", () => {
    expect(isDegradedConnection("degraded", "good", false)).toBe(true);
    expect(isDegradedConnection("connected", "good", true)).toBe(true);
    expect(isDegradedConnection("connected", "poor", false)).toBe(true);
  });

  it("keeps a healthy and a dead link out of the degraded verdict", () => {
    expect(isDegradedConnection("connected", "good", false)).toBe(false);
    // Red outranks yellow: a dead link is disconnected, not degraded.
    expect(isDegradedConnection("disconnected", "poor", true)).toBe(false);
    expect(isDegradedConnection("reconnecting", "poor", true)).toBe(false);
  });
});

describe("useConnectionInfo", () => {
  const info = (
    state: ConnectionStateInput,
    extra: {
      tier?: string;
      latency?: number | null;
      quality?: HkConnectionQuality;
      degraded?: boolean;
    } = {},
  ) =>
    useConnectionInfo(
      ref(state),
      ref(extra.tier ?? "ws"),
      ref(0),
      ref(3),
      ref(1),
      ref(0),
      ref(extra.latency ?? null),
      ref(extra.quality),
      ref(extra.degraded),
    ).connectionInfo.value;

  it("folds the probe's states onto the info's four, degraded included", () => {
    expect(info("connected").state).toBe("connected");
    expect(info("degraded").state).toBe("degraded");
    expect(info("reconnecting").state).toBe("reconnecting");
    expect(info("connecting").state).toBe("reconnecting");
    expect(info("disconnected").state).toBe("disconnected");
    expect(info("failed").state).toBe("disconnected");
  });

  it("turns a poor or probe-flagged live link degraded", () => {
    // A slow round-trip on a connected probe is the degraded verdict…
    expect(info("connected", { latency: 1500 }).state).toBe("degraded");
    expect(info("connected", { latency: 1500 }).quality).toBe("poor");
    // …and so is the probe's own fallback-lane flag, whatever the RTT says.
    expect(info("connected", { latency: 20, degraded: true }).state).toBe("degraded");
    expect(info("connected", { latency: 20, degraded: true }).quality).toBe("excellent");
    // A healthy link stays connected.
    expect(info("connected", { latency: 20 }).state).toBe("connected");
  });

  it("prefers an explicit probe quality over the measurement", () => {
    const declared = info("connected", { latency: 20, quality: "poor" });
    expect(declared.quality).toBe("poor");
    expect(declared.state).toBe("degraded");
  });

  it("keeps the hook's defaults and the always-null asn", () => {
    const bare = info("connected");
    expect(bare.tier).toBe("ws");
    expect(bare.latencyMs).toBe(null);
    expect(bare.retryCount).toBe(0);
    expect(bare.maxRetries).toBe(3);
    expect(bare.attemptNumber).toBe(1);
    expect(bare.countdown).toBe(0);
    expect(bare.asn).toBe(null);
    // A link with no facts still reports a quality: the tier table's.
    expect(bare.quality).toBe("good");
  });
});
