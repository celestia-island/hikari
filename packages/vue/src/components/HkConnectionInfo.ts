import { computed, type Ref } from "vue";

function detectRegion(): string {
  const lang = navigator.language;
  const regionMap: Record<string, string> = {
    zh: "CN", "zh-CN": "CN", "zh-Hans": "CN",
    "zh-TW": "TW", "zh-HK": "HK",
    ja: "JP", ko: "KR", de: "DE", fr: "FR", es: "ES", pt: "PT",
    ar: "SA", ru: "RU", en: "US",
  };
  return regionMap[lang] ?? lang.split("-")[1]?.toUpperCase() ?? lang.toUpperCase();
}

function isLocalhostUrl(): boolean {
  try {
    const host = window.location.hostname;
    return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
  } catch { return false; }
}

/**
 * The connection-QUALITY vocabulary, shared with plana-rpc-client's
 * `ConnectionQuality`. The literals and the thresholds below are kept
 * byte-identical on both sides ON PURPOSE and never imported across the
 * boundary: plana must not depend on hikari, and hikari stays
 * dependency-free of the protocol packages. Both files carry a comment
 * naming the other, so a one-sided edit is a visible mistake rather than a
 * silent divergence.
 */
export type HkConnectionQuality = "excellent" | "good" | "fair" | "poor" | "unknown";

/**
 * Classify a round-trip in milliseconds — the ONE latency ladder of the
 * family (plana-rpc-client exports the same rule as
 * `qualityFromLatencyMs`):
 *
 * - `<= 120` excellent, `<= 350` good, `<= 900` fair, `> 900` poor;
 * - no measurement (`null` / `undefined` / non-finite / negative) is
 *   `unknown` — "no verdict", never "fine".
 */
export function qualityFromLatencyMs(
  latencyMs: number | null | undefined,
): HkConnectionQuality {
  if (typeof latencyMs !== "number" || !Number.isFinite(latencyMs) || latencyMs < 0) {
    return "unknown";
  }
  if (latencyMs <= 120) return "excellent";
  if (latencyMs <= 350) return "good";
  if (latencyMs <= 900) return "fair";
  return "poor";
}

/**
 * The probe's raw states. `degraded` is the first-class "the link still
 * works, but badly" verdict (fallback lane won, or the round-trip is
 * poor): it is NOT a flavour of `disconnected` — red is reserved for "no
 * lane works at all" (2026-12-27 direction).
 */
export type ConnectionStateInput =
  | "connected"
  | "degraded"
  | "disconnected"
  | "connecting"
  | "reconnecting"
  | "failed";

/** A live link: the two states that have a quality at all. */
function isLiveState(state: ConnectionStateInput): boolean {
  return state === "connected" || state === "degraded";
}

/** The tier table — the LAST resort of the quality ladder (no probe
 *  quality, no latency): a local panel is excellent, a websocket good,
 *  anything else (sse / poll) fair. */
function qualityFromTier(tier: string): HkConnectionQuality {
  return tier === "local" ? "excellent" : tier === "ws" ? "good" : "fair";
}

/**
 * A live link's quality — the ONE rule every surface reads:
 *
 * 1. an explicit probe quality wins (the probe measured the lane);
 * 2. else the round-trip is classified by {@link qualityFromLatencyMs};
 * 3. else the tier table stands in.
 *
 * A link that is not live has no quality at all (`unknown`).
 */
export function deriveConnectionQuality(
  state: ConnectionStateInput,
  tier: string,
  latencyMs: number | null,
  probeQuality?: HkConnectionQuality | null,
): HkConnectionQuality {
  if (!isLiveState(state)) return "unknown";
  if (probeQuality) return probeQuality;
  const byLatency = qualityFromLatencyMs(latencyMs);
  if (byLatency !== "unknown") return byLatency;
  return qualityFromTier(tier);
}

/**
 * Is the link degraded? True when the probe SAYS so (its `degraded` flag,
 * i.e. a fallen-back lane), when the state itself is `degraded`, or when a
 * live link's quality came out `poor`. A broken link is not degraded — it
 * is `disconnected`, and red outranks yellow.
 */
export function isDegradedConnection(
  state: ConnectionStateInput,
  quality: HkConnectionQuality,
  probeDegraded?: boolean,
): boolean {
  if (state === "degraded") return true;
  if (state !== "connected") return false;
  return probeDegraded === true || quality === "poor";
}

export interface HkConnectionInfo {
  state: "connected" | "degraded" | "reconnecting" | "disconnected";
  tier: string;
  quality: HkConnectionQuality;
  latencyMs: number | null;
  isLocalhost: boolean;
  region: string;
  retryCount: number;
  maxRetries: number;
  asn: number | null;
  attemptNumber: number;
  countdown: number;
}

export function useConnectionInfo(
  connectionState: Ref<ConnectionStateInput>,
  transportTier?: Ref<string>,
  retryCount?: Ref<number>,
  maxRetries?: Ref<number>,
  attemptNumber?: Ref<number>,
  countdown?: Ref<number>,
  latencyMs?: Ref<number | null>,
  probeQuality?: Ref<HkConnectionQuality | null | undefined>,
  probeDegraded?: Ref<boolean | undefined>,
): { connectionInfo: Ref<HkConnectionInfo> } {
  const info = computed<HkConnectionInfo>(() => {
    const s = connectionState.value;
    const tierValue = transportTier?.value ?? (isLocalhostUrl() ? "local" : "ws");
    const latency = latencyMs?.value ?? null;
    const quality = deriveConnectionQuality(s, tierValue, latency, probeQuality?.value);
    const degraded = isDegradedConnection(s, quality, probeDegraded?.value);

    let state: HkConnectionInfo["state"] = "disconnected";
    if (isLiveState(s)) state = degraded ? "degraded" : "connected";
    else if (s === "connecting" || s === "reconnecting") state = "reconnecting";

    return {
      state,
      tier: tierValue,
      quality,
      latencyMs: latency,
      isLocalhost: isLocalhostUrl(),
      region: detectRegion(),
      retryCount: retryCount?.value ?? 0,
      maxRetries: maxRetries?.value ?? 3,
      asn: null,
      attemptNumber: attemptNumber?.value ?? 0,
      countdown: countdown?.value ?? 0,
    };
  });

  return { connectionInfo: info };
}
