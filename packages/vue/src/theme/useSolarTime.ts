import { ref } from "vue";

import { scheduleCronAfter } from "../runtime/cronBus";
import { readStorageItem, removeStorageItem, writeStorageItem } from "./safeStorage";

export type TimePeriod = "day" | "dusk" | "night";

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;

export function toJulianDate(date: Date): number {
  return date.getTime() / 86400000 + 2440587.5;
}

export function greenwichSiderealTime(jd: number): number {
  const T = (jd - 2451545.0) / 36525;
  let theta = (280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * T * T - T * T * T / 38710000) % 360;
  if (theta < 0) theta += 360;
  return theta;
}

export interface SunEquatorial {
  decl: number;
  ra: number;
}

export function sunEquatorialCoordinates(jd: number): SunEquatorial {
  const T = (jd - 2451545.0) / 36525;
  const L0 = (280.46646 + 36000.76983 * T) % 360;
  const M = ((357.52911 + 35999.05029 * T) % 360) * DEG;
  const C = (1.9146 - 0.004817 * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M);
  let sunLon = (L0 + C) % 360;
  if (sunLon < 0) sunLon += 360;
  const omega = (125.04 - 1934.136 * T) * DEG;
  const lambda = sunLon * DEG - 0.00569 * DEG - 0.00478 * DEG * Math.sin(omega);
  const epsilon = (23.439291 - 0.013004 * T) * DEG;
  const decl = Math.asin(Math.sin(epsilon) * Math.sin(lambda));
  const ra = Math.atan2(Math.cos(epsilon) * Math.sin(lambda), Math.cos(lambda));
  return { decl, ra };
}

export function solarAltitude(
  latDeg: number,
  lngDeg: number,
  date: Date,
): number {
  const jd = toJulianDate(date);
  const { decl, ra } = sunEquatorialCoordinates(jd);
  let haDeg = greenwichSiderealTime(jd) + lngDeg - ra * RAD;
  haDeg = (((haDeg + 180) % 360) + 360) % 360 - 180;
  const ha = haDeg * DEG;
  const lat = latDeg * DEG;
  const alt = Math.asin(
    Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(ha),
  );
  return alt * RAD;
}

export function getTimePeriod(
  latDeg: number,
  lngDeg: number,
  date: Date = new Date(),
): TimePeriod {
  const alt = solarAltitude(latDeg, lngDeg, date);
  if (alt > 6) return "day";
  if (alt > -6) return "dusk";
  return "night";
}

export const DEFAULT_GEO_LOCATION = { lat: 31.23, lng: 121.47 };

/** Resolved geographic coordinates in degrees. */
export interface GeoLocation {
  lat: number;
  lng: number;
}

/**
 * Host-supplied geolocation source. Native shells (Tauri 2's geolocation
 * plugin, Electron IPC, a saved user preference, …) register one with
 * `setGeolocationProvider` so the theme clock uses the device's real fix
 * instead of hikari's own resolution. Return the coordinates, or return
 * null / throw to fall through to the strategy resolution (manual config
 * → timezone estimate →, under the "ip" strategy only, the web cascade of
 * already-granted browser geolocation → IP lookup → timezone estimate).
 */
export type GeoLocationProvider = () => Promise<GeoLocation | null>;

let geoProvider: GeoLocationProvider | null = null;

/** One successful resolution per page is shared by every consumer (theme
 *  clock, theme toggle readout, wallpaper clock). Reset by
 *  `setGeolocationProvider` (a late registration is honored on the next
 *  call) and by both solar-strategy setters. The timezone estimate is
 *  never memoized, so a transient offline boot can heal on the next
 *  `getGeolocation` / `refreshThemeClock`. */
let geoMemo: Promise<GeoLocation> | null = null;

export function setGeolocationProvider(provider: GeoLocationProvider | null): void {
  geoProvider = provider;
  geoMemo = null;
}

// ── Solar location strategy ────────────────────────────────────────────────
//
// Where the sun is for the theme clock is a POLICY, not a hardcoded
// cascade (2026-10 standardization). Hosts across the family
// (shittim-chest, the ERPs, wowsp) put one edit affordance at the bottom
// of their settings page that opens a secondary window over exactly these
// knobs, so the engine lives here in shared hikari next to the component.
//
// Strategies, in priority order:
//   1. "timezone" (DEFAULT) — fully offline: the timezone-offset estimate.
//      A fresh environment must not issue a network request, nor even
//      touch the geolocation permission, just to tint a theme. This is
//      the core semantic of the strategy engine.
//   2. "ip" — the legacy cascade, now opt-in for hosts that want a real
//      fix and accept the traffic: already-granted browser geolocation →
//      the host's configured IP lookup sources → timezone estimate.
//   3. "manual" — an explicitly chosen IANA timezone id plus a hemisphere;
//      coordinates come from `manualLocationOf`, still fully offline.
// A host-registered provider (`setGeolocationProvider` above) keeps
// overriding every strategy — a native shell that knows the real fix
// always wins.

/** How the solar clock decides where the sun is. */
export type SolarLocationStrategy = "timezone" | "ip" | "manual";

/** Which half of the globe the observer stands on — a timezone pins only
 *  the longitude, so the hemisphere decides the latitude's sign. */
export type SolarHemisphere = "north" | "south";

/** Manual solar location: an IANA timezone id plus a hemisphere. */
export interface SolarManualLocation {
  timeZone: string;
  hemisphere: SolarHemisphere;
}

export const SOLAR_LOCATION_STRATEGY_STORAGE_KEY = "hikari-solar-strategy";
export const SOLAR_MANUAL_LOCATION_STORAGE_KEY = "hikari-solar-manual";

function isSolarHemisphere(v: unknown): v is SolarHemisphere {
  return v === "north" || v === "south";
}

/** Intl constructs a formatter only for ids it knows — the constructor
 *  throws RangeError otherwise, which is the whole validation story for
 *  manually chosen zones. */
export function isKnownTimeZone(timeZone: string): boolean {
  if (!timeZone) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

function readStoredStrategy(): SolarLocationStrategy {
  const stored = readStorageItem(SOLAR_LOCATION_STRATEGY_STORAGE_KEY);
  if (stored === "timezone" || stored === "ip" || stored === "manual") {
    return stored;
  }
  // Stale/unknown value (older build, hand-edited storage): drop it and
  // heal to the offline default — the same policy as storedThemeId().
  if (stored !== null) removeStorageItem(SOLAR_LOCATION_STRATEGY_STORAGE_KEY);
  return "timezone";
}

/** Shape guard for a parsed manual-location payload.
 *
 *  `in` narrows the unknown the parser hands back to an object carrying the
 *  two keys, so no assertion is needed to read them — the stored blob is
 *  untrusted (older build, hand-edited storage) and must be checked, not
 *  declared. */
function isSolarManualLocation(v: unknown): v is SolarManualLocation {
  if (typeof v !== "object" || v === null) return false;
  if (!("timeZone" in v) || !("hemisphere" in v)) return false;
  return (
    typeof v.timeZone === "string" &&
    isSolarHemisphere(v.hemisphere) &&
    isKnownTimeZone(v.timeZone)
  );
}

function readStoredManualLocation(): SolarManualLocation | null {
  const raw = readStorageItem(SOLAR_MANUAL_LOCATION_STORAGE_KEY);
  if (!raw) return null;
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(raw);
  } catch {
    // Corrupt payload — healed away below.
  }
  if (isSolarManualLocation(parsed)) return parsed;
  removeStorageItem(SOLAR_MANUAL_LOCATION_STORAGE_KEY);
  return null;
}

/** Module state starts at the offline defaults and hydrates from storage
 *  LAZILY (hydrateSolarLocationState): importing this module must touch no
 *  storage key at all — the wallpaper layer's SSR import contract
 *  (wallpaperSsr.test.ts) walks this module in its import graph and fails
 *  the whole layer on any eager read. */
export const solarLocationStrategy = ref<SolarLocationStrategy>("timezone");
export const solarManualLocation = ref<SolarManualLocation | null>(null);

let solarStateHydrated = false;

/** Apply the stored strategy / manual config onto the module refs.
 *  Idempotent; the heal-on-read semantics live in the readers below. Called
 *  from initTheme(), getGeolocation() and both setters, so every host path
 *  observes the stored state without any import-time storage access. */
export function hydrateSolarLocationState(): void {
  if (solarStateHydrated) return;
  solarStateHydrated = true;
  solarLocationStrategy.value = readStoredStrategy();
  solarManualLocation.value = readStoredManualLocation();
}

export function setSolarLocationStrategy(s: SolarLocationStrategy): void {
  hydrateSolarLocationState();
  if (s !== "timezone" && s !== "ip" && s !== "manual") {
    // Untyped callers never sneak an unknown id into the ref or storage.
    return;
  }
  solarLocationStrategy.value = s;
  writeStorageItem(SOLAR_LOCATION_STRATEGY_STORAGE_KEY, s);
  geoMemo = null;
}

export function setSolarManualLocation(cfg: SolarManualLocation | null): void {
  hydrateSolarLocationState();
  if (cfg === null) {
    solarManualLocation.value = null;
    removeStorageItem(SOLAR_MANUAL_LOCATION_STORAGE_KEY);
    geoMemo = null;
    return;
  }
  if (
    typeof cfg.timeZone !== "string" ||
    !isSolarHemisphere(cfg.hemisphere) ||
    !isKnownTimeZone(cfg.timeZone)
  ) {
    // Invalid config is rejected wholesale: neither the ref nor storage
    // may ever hold a zone Intl cannot construct.
    return;
  }
  solarManualLocation.value = { timeZone: cfg.timeZone, hemisphere: cfg.hemisphere };
  writeStorageItem(SOLAR_MANUAL_LOCATION_STORAGE_KEY, JSON.stringify(cfg));
  geoMemo = null;
}

/** The zone's UTC offset in minutes at the given instant, parsed from the
 *  `longOffset` name ("GMT+08:00", "GMT-03:30"; plain "GMT" for UTC). */
export function zoneOffsetMinutes(timeZone: string, date: Date): number {
  const name = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" })
    .formatToParts(date)
    .find((p) => p.type === "timeZoneName")?.value;
  const m = name ? /GMT([+-])(\d{1,2}):?(\d{2})?/.exec(name) : null;
  if (!m) return 0;
  const minutes = Number(m[2]) * 60 + Number(m[3] ?? 0);
  return m[1] === "-" ? -minutes : minutes;
}

/** Coordinates for a manual config: the hemisphere flips the default
 *  latitude's sign, and the longitude is the zone's STANDARD (non-DST) UTC
 *  offset divided by 4 — 15° per hour, the zone's center meridian. DST is
 *  excluded by sampling the offset in January AND July and keeping the
 *  numerically smaller sample: daylight saving always ADDS time to the
 *  local summer, whichever hemisphere that falls in (Europe/Berlin → +1h
 *  → 15°, Australia/Sydney → +10h → 150°, Asia/Shanghai → +8h → 120°). */
export function manualLocationOf(cfg: SolarManualLocation): GeoLocation {
  const lat = cfg.hemisphere === "south" ? -DEFAULT_GEO_LOCATION.lat : DEFAULT_GEO_LOCATION.lat;
  const year = new Date().getFullYear();
  const standardOffset = Math.min(
    zoneOffsetMinutes(cfg.timeZone, new Date(year, 0, 15)),
    zoneOffsetMinutes(cfg.timeZone, new Date(year, 6, 15)),
  );
  return { lat, lng: standardOffset / 4 };
}

/** Compact common-zone list for engines without
 *  `Intl.supportedValuesOf("timeZone")` (older embedded webviews): one or
 *  two usable ids per offset band, both hemispheres included, so manual
 *  selection still works everywhere. */
const FALLBACK_TIME_ZONES: readonly string[] = [
  "UTC",
  "Pacific/Honolulu", "America/Anchorage", "America/Los_Angeles",
  "America/Denver", "America/Mexico_City", "America/Chicago",
  "America/New_York", "America/Toronto", "America/Bogota", "America/Lima",
  "America/Caracas", "America/Santiago", "America/Sao_Paulo",
  "America/Argentina/Buenos_Aires", "Atlantic/South_Georgia",
  "Atlantic/Azores", "Europe/London", "Europe/Dublin", "Europe/Lisbon",
  "Europe/Madrid", "Europe/Paris", "Europe/Berlin", "Europe/Rome",
  "Europe/Warsaw", "Europe/Athens", "Europe/Helsinki", "Europe/Istanbul",
  "Europe/Moscow", "Africa/Casablanca", "Africa/Lagos", "Africa/Cairo",
  "Africa/Johannesburg", "Africa/Nairobi", "Asia/Jerusalem", "Asia/Riyadh",
  "Asia/Tehran", "Asia/Dubai", "Asia/Karachi", "Asia/Kolkata",
  "Asia/Kathmandu", "Asia/Dhaka", "Asia/Bangkok", "Asia/Shanghai",
  "Asia/Hong_Kong", "Asia/Singapore", "Asia/Taipei", "Asia/Tokyo",
  "Asia/Seoul", "Australia/Perth", "Australia/Adelaide",
  "Australia/Sydney", "Australia/Brisbane", "Pacific/Auckland",
  "Pacific/Fiji", "Pacific/Tongatapu", "Pacific/Kiritimati",
];

/** Selectable IANA timezone ids for the manual strategy. */
export function listTimeZones(): string[] {
  try {
    const zones = Intl.supportedValuesOf("timeZone");
    if (zones.length > 0) return zones;
  } catch {
    // Pre-ES2022 engine — fall through to the compact list.
  }
  return [...FALLBACK_TIME_ZONES];
}

/** The runtime's own IANA timezone id ("UTC" when Intl declines to say). */
export function systemTimeZoneId(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

// ── IP lookup sources (host-configured registry) ──────────────────────────
//
// 2026-12: the endpoint is NOT a hikari default any more. A single
// hardcoded public service (ipapi.co) made the "ip" strategy fail
// outright wherever that service's CORS policy says no — including the
// family's own static docs site — and no host could swap in its own
// /geo/self endpoint. The registry is therefore DEPLOYMENT configuration,
// owned by the HOST (a lagrange docsShell, a family webui): it is
// module-level state, deliberately NOT persisted to storage — unlike the
// strategy and manual location, which are user preferences.
//
// Consequences that are part of the contract:
//   - No registered source ⇒ ZERO network requests. The dialog shows its
//     honest "no IP lookup source is configured" state instead of a
//     guaranteed CORS failure, and the cascade falls straight through to
//     the timezone estimate.
//   - Sources are tried IN REGISTRY ORDER; the first one that yields
//     display insight supplies the readout, the first one that yields a
//     usable coordinate supplies the fix. They may be DIFFERENT sources.

/** Built-in response shape adapters for IP lookup sources. */
export type SolarIpLookupShape = "celestia" | "ipapi" | "ipwho";

export interface SolarIpLookupSource {
  /** Stable id — recorded as the insight's `source` and shown in the readout. */
  id: string;
  /** Absolute URL to GET (always no-store, credentials omitted). */
  url: string;
  /** Response shape adapter (default "celestia"). */
  shape?: SolarIpLookupShape;
  /** Per-source abort timeout (default: the shared 4000ms). */
  timeoutMs?: number;
}

const GEO_API_TIMEOUT_MS = 4000;

const IP_LOOKUP_SHAPES: readonly SolarIpLookupShape[] = ["celestia", "ipapi", "ipwho"];

function isIpLookupShape(v: unknown): v is SolarIpLookupShape {
  return typeof v === "string" && (IP_LOOKUP_SHAPES as readonly string[]).includes(v);
}

let ipLookupSources: SolarIpLookupSource[] = [];

/** Registry GENERATION — bumped by every `setSolarIpLookupSources` call.
 *
 *  A scan captures the generation it started under and may only write its
 *  result back while that generation is still current (`ipScanIsCurrent`).
 *  Without it a scan racing a registry swap would land a retired source's
 *  insight (with its `source` id) in the dialog, and the geo leg's write
 *  could overwrite the state of a probe that the swap had started afresh.
 *  Nulling the shared in-flight pointer alone is NOT enough: the old
 *  promise is still held by its joiners and still settles. */
let ipRegistryGeneration = 0;

/** Is a scan that started under `generation` still allowed to write? */
function ipScanIsCurrent(generation: number): boolean {
  return generation === ipRegistryGeneration;
}

/** Absolute http(s) URL only — a source URL is host configuration, but a
 *  `javascript:` or relative entry is a mistake that must never reach
 *  `fetch` (and a relative one would resolve against the host page). */
function isFetchableLookupUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/** Replace the host's IP lookup source registry. Same validation family
 *  as `setSolarLocationStrategy`: only non-empty string ids / absolute
 *  http(s) urls are kept, an unknown `shape` falls back to "celestia", a
 *  duplicate id is dropped (first one wins), and `null` / omitted clears
 *  the registry.
 *
 *  Every call bumps the registry generation, drops the geo memo and the
 *  stored insight, and resets the probe state to "idle":
 *    - the memo, because a new registry must be re-resolved;
 *    - the insight, because it belongs to the OLD registry — keeping it
 *      would answer the next non-forced probe from a stale 10-minute TTL
 *      window and never touch the new sources;
 *    - "idle" (not "ok") so the IP pane re-probes on its next visit;
 *    - the generation, so every scan already in flight is discarded on
 *      settle instead of writing a retired source's data. */
export function setSolarIpLookupSources(
  sources: readonly SolarIpLookupSource[] | null | undefined,
): void {
  const next: SolarIpLookupSource[] = [];
  const seen = new Set<string>();
  if (Array.isArray(sources)) {
    for (const source of sources) {
      if (source === null || typeof source !== "object") continue;
      const id = typeof source.id === "string" ? source.id.trim() : "";
      const url = typeof source.url === "string" ? source.url.trim() : "";
      if (!id || !url || seen.has(id)) continue;
      if (!isFetchableLookupUrl(url)) continue;
      seen.add(id);
      const timeoutMs =
        typeof source.timeoutMs === "number" && Number.isFinite(source.timeoutMs) && source.timeoutMs > 0
          ? source.timeoutMs
          : undefined;
      next.push({
        id,
        url,
        shape: isIpLookupShape(source.shape) ? source.shape : "celestia",
        ...(timeoutMs !== undefined ? { timeoutMs } : {}),
      });
    }
  }
  ipLookupSources = next;
  ipRegistryGeneration += 1;
  geoMemo = null;
  // An in-flight scan belongs to the OLD registry — the next consumer
  // must start a scan over the new one, and whatever the old one settles
  // with is discarded by the generation check.
  ipLookupInflight = null;
  // The probe WRAPPER is dropped too: a joiner arriving after the swap
  // must start a fresh probe over the new registry, not inherit the
  // abandoned probe's (generation-discarded, state-silent) promise.
  ipProbeInflight = null;
  solarIpInsight.value = null;
  solarIpProbeState.value = "idle";
}

/** The ids of the sources actually in effect (a copy — callers cannot
 *  mutate the registry through it). */
export function solarIpLookupSourceIds(): string[] {
  return ipLookupSources.map((source) => source.id);
}

/** The trimmed-string guard for the untrusted lookup body: only a
 *  non-empty string survives (missing fields read as undefined). */
function insightField(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/** What the IP lookup service reported about this network — the
 *  display-only insight the strategy dialog renders as copyable tags.
 *  Every field is optional except `ip`: the service may omit any of
 *  them, and the readout only shows rows it actually has. */
export interface SolarIpInsight {
  /** The detected public address (IPv4 or IPv6, verbatim). */
  ip: string;
  /** Autonomous-system number ("AS4134"), when reported. */
  asn?: string;
  /** The network's operator / organization label, when reported. */
  org?: string;
  /** Country name, region and city — the service's own spellings. */
  countryName?: string;
  region?: string;
  city?: string;
  /** The zone id the service attributes to this network. */
  timeZone?: string;
  /** The lookup source id that produced this snapshot — the REGISTRY
   *  ENTRY id (`setSolarIpLookupSources`'s `id`), stamped by the scan.
   *  It is NOT a pass-through of a `source` field in the response body:
   *  a family `/geo/self` body may also carry a top-level `source` naming
   *  the offline database that answered, and that value is deliberately
   *  ignored here (same key, different meaning). Downstream hosts must not
   *  read it as the vendor's provenance — register the vendor as a
   *  source id instead. */
  source?: string;
  /** When this snapshot was taken (epoch ms) — the probe TTL reads it. */
  fetchedAt: number;
}

/** The last IP insight the lookup produced (either consumer). Module
 *  state — the dialog reads it reactively; tests reset it via
 *  `resetSolarIpInsight()`. */
export const solarIpInsight = ref<SolarIpInsight | null>(null);

/** The dialog probe's coarse state machine ("idle" until something asked
 *  for insight; "probing" while the scan is in flight; terminal "ok" /
 *  "failed" until the next probe; "unconfigured" when the host registered
 *  no lookup source at all — no network is attempted and there is nothing
 *  to retry). */
export type SolarIpProbeState = "idle" | "probing" | "ok" | "failed" | "unconfigured";
export const solarIpProbeState = ref<SolarIpProbeState>("idle");

/** How long an insight snapshot stays fresh for the dialog readout — an
 *  IP insight describes a network, not an identity, so the readout
 *  re-probes after this window (a fresh probe is still cheap: one
 *  no-store GET with a 4s timeout). */
const IP_INSIGHT_TTL_MS = 10 * 60 * 1000;

let ipProbeInflight: Promise<void> | null = null;

/** The ASN label the readout shows ("AS4134"): the celestia and ipwho
 *  shapes report a NUMBER, ipapi reports an already-labeled string. An
 *  ASN is a 32-bit-ish integer — a numeric field that is not a POSITIVE
 *  SAFE integer (a float, 0, or a junk 1e24 that would print as
 *  "AS1.2345678901234569e+23") is not an ASN and yields no row. */
function asnField(value: unknown): string | undefined {
  if (typeof value === "number") {
    return Number.isSafeInteger(value) && value > 0 ? "AS" + String(value) : undefined;
  }
  const text = insightField(value);
  if (!text) return undefined;
  return /^\d+$/.test(text) ? "AS" + text : text;
}

/** The string `Intl.DisplayNames` returns for a code it does not know —
 *  the "Unknown Region" artifact. Probed once against an always-unknown
 *  code ("ZZ") and cached; "-1" is the pre-probe state. */
let regionNameFallback: string | null | "-1" = "-1";

function unknownRegionName(): string | null {
  if (regionNameFallback === "-1") {
    try {
      // No explicit locale: the display name follows the RUNTIME UI
      // locale, the same locale the bundle-side names (an ip2region city
      // list, say) arrive in — pinning "en" here made the same visitor
      // read English names in one deployment and Chinese in another.
      regionNameFallback = new Intl.DisplayNames(undefined, { type: "region" }).of("ZZ") ?? null;
    } catch {
      regionNameFallback = null;
    }
  }
  return regionNameFallback;
}

/** Upgrade a bare ISO 3166-1 alpha-2 country code ("CN") to its localized
 *  short name ("China" / "中国"); every other value (a name, missing,
 *  junk) passes through as-is, and a code Intl cannot actually resolve
 *  yields undefined — rendering its "Unknown Region" fallback artifact as
 *  a country name would be a lie. */
function countryNameFor(name: string | undefined): string | undefined {
  if (!name || !/^[A-Za-z]{2}$/.test(name)) return name;
  const code = name.toUpperCase();
  try {
    const region = new Intl.DisplayNames(undefined, { type: "region" }).of(code);
    if (!region || region === code) return undefined;
    if (region === unknownRegionName()) return undefined;
    return region;
  } catch {
    return undefined;
  }
}

/** A number field of the untrusted body (finite only). */
function numberField(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

/** The nested record at `key`, when the body really carries one. */
function recordField(body: object, key: string): Record<string, unknown> | null {
  if (!(key in body)) return null;
  const value = (body as Record<string, unknown>)[key];
  return value !== null && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

/** The geo coordinate guard shared by every shape: numbers only, finite
 *  only, and (0, 0) — the "null island" every service returns for an
 *  unresolved address — is not a fix. */
function geoFrom(latitude: unknown, longitude: unknown): GeoLocation | null {
  const lat = numberField(latitude);
  const lng = numberField(longitude);
  if (lat === undefined || lng === undefined) return null;
  if (!(Math.abs(lat) > 0.01 || Math.abs(lng) > 0.01)) return null;
  return { lat, lng };
}

/** The ipwho.is spelling of the timezone: a bare id, or the nested
 *  `{ id }` object form. */
function ipwhoTimeZone(body: object): string | undefined {
  const nested = recordField(body, "timezone");
  if (nested) return insightField(nested.id);
  return insightField((body as Record<string, unknown>).timezone);
}

/** Narrow one untrusted lookup body into `{ insight, geo }` through the
 *  source's shape adapter. Shape guards only, never declarations: the body
 *  is whatever the host's service sent (the same discipline as
 *  `isSolarManualLocation` — the network is as untrusted as storage).
 *  `insight` is null unless the body carries a usable `ip` (geo numbers
 *  alone are not insight); `geo` is null unless the coordinates pass the
 *  null-island guard — the two are independent on purpose, so a body may
 *  contribute one without the other. */
function parseLookupBody(
  body: unknown,
  // Deliberately `unknown`, NOT `SolarIpLookupShape`: this guard is the
  // second line of defense behind the setter's normalization, and typing
  // the parameter as the union would make the guard unreachable through
  // every public path (a review mutation proved exactly that). Callers
  // hand whatever the registry held; a value that is not one of the three
  // adapters parses NOTHING.
  shape: unknown,
): { insight: Omit<SolarIpInsight, "fetchedAt"> | null; geo: GeoLocation | null } {
  if (body === null || typeof body !== "object") return { insight: null, geo: null };
  // An unknown shape parses NOTHING: the field ternaries below would
  // otherwise degrade an unrecognized shape to celestia-ish reads and let
  // a smuggling regression parse a body the host never asked to have
  // parsed. Independence, stated honestly: with the `unknown` parameter
  // this guard is load-bearing ON ITS OWN — dropping the setter's
  // normalization alone turns the smuggled-shape pin red, because this
  // guard then rejects the body. Dropping BOTH is NOT observable through
  // any public path (an unnormalized shape falls through to the same
  // celestia-ish ternaries either way), so the pin covers one layer at a
  // time and the pair is defence-in-depth, not two independently pinned
  // layers.
  if (!isIpLookupShape(shape)) {
    return { insight: null, geo: null };
  }
  const record = body as Record<string, unknown>;
  const ip = insightField(record.ip);
  const base: Omit<SolarIpInsight, "ip" | "fetchedAt"> = {
    asn: shape === "ipwho" ? undefined : asnField(record.asn),
    org: shape === "ipwho" ? undefined : insightField(record.org),
    countryName: insightField(shape === "ipapi" ? record.country_name : record.country),
    region: insightField(record.region),
    city: insightField(record.city),
    timeZone:
      shape === "ipwho" ? ipwhoTimeZone(body) : insightField(record.timezone),
  };
  if (shape === "ipwho") {
    const connection = recordField(body, "connection");
    if (connection) {
      base.asn = asnField(connection.asn);
      base.org = insightField(connection.org) ?? insightField(connection.isp);
    }
  }
  return {
    insight: ip
      ? { ip, ...base, countryName: countryNameFor(base.countryName) }
      : null,
    geo: geoFrom(record.latitude, record.longitude),
  };
}

/** One round of the registry scan: the display insight and the coordinate
 *  fix, each taken from the FIRST source that yields it. */
interface SolarIpScanOutcome {
  /** First parsed insight with an ip (display data), or null. */
  insight: Omit<SolarIpInsight, "fetchedAt"> | null;
  /** First usable coordinate fix across sources, or null. */
  geo: GeoLocation | null;
}

/** The single in-flight scan shared by both consumers (the "ip" strategy's
 *  geo resolution and the dialog's insight probe): a probe and an apply's
 *  resolution racing each other issue ONE sequence of requests, and a
 *  failure propagates to every joiner. */
/** One settled scan, tagged with the registry generation it READ. */
interface SolarIpScan {
  outcome: SolarIpScanOutcome;
  generation: number;
}

let ipLookupInflight: Promise<SolarIpScan> | null = null;

/** GET one source with its own abort timeout. Throws on a transport
 *  error, an abort or a non-2xx response — the caller falls through to
 *  the next source. */
async function fetchLookupSource(source: SolarIpLookupSource): Promise<unknown> {
  const controller = new AbortController();
  const timer = scheduleCronAfter(
    () => controller.abort(),
    source.timeoutMs ?? GEO_API_TIMEOUT_MS,
  );
  try {
    const response = await fetch(source.url, {
      signal: controller.signal,
      cache: "no-store",
      credentials: "omit",
    });
    if (!response.ok) throw new Error(`ip lookup source ${source.id} answered ${response.status}`);
    return await response.json();
  } finally {
    timer.disconnect();
  }
}

/** Walk the registry in order, stopping early once BOTH halves are known.
 *  With an empty registry this resolves immediately with `{ null, null }`
 *  and issues no request — the zero-network promise of the "unconfigured"
 *  state. */
async function scanIpLookupSources(): Promise<SolarIpScan> {
  // The generation is captured HERE, travels with the outcome, and is the
  // only generation its writes may be gated on: a caller that JOINS a scan
  // started by someone else inherits that scan's era instead of stamping
  // its own, so no interleaving of joins and swaps can land a retired
  // registry's data through a freshly captured gate.
  const generation = ipRegistryGeneration;
  const outcome: SolarIpScanOutcome = { insight: null, geo: null };
  for (const source of [...ipLookupSources]) {
    if (outcome.insight && outcome.geo) break;
    let body: unknown;
    try {
      body = await fetchLookupSource(source);
    } catch {
      continue; // Transport failure / timeout / non-2xx — next source.
    }
    const parsed = parseLookupBody(body, source.shape ?? "celestia");
    if (!outcome.insight && parsed.insight) {
      outcome.insight = { ...parsed.insight, source: source.id };
    }
    if (!outcome.geo && parsed.geo) outcome.geo = parsed.geo;
  }
  return { outcome, generation };
}

function scanIpLookupSourcesShared(): Promise<SolarIpScan> {
  if (ipLookupInflight) return ipLookupInflight;
  const scan = scanIpLookupSources();
  ipLookupInflight = scan;
  const clear = () => {
    if (ipLookupInflight === scan) ipLookupInflight = null;
  };
  // Clear on settle so the NEXT round (a retry, a re-resolution) starts
  // its own scan; joiners already hold this promise's result.
  void scan.then(clear, clear);
  return scan;
}

function storeIpInsight(insight: Omit<SolarIpInsight, "fetchedAt">): void {
  solarIpInsight.value = { ...insight, fetchedAt: Date.now() };
  solarIpProbeState.value = "ok";
}

/** Is the stored insight fresh enough to show without a new probe? */
export function solarIpInsightFresh(now: number = Date.now()): boolean {
  const insight = solarIpInsight.value;
  return insight !== null && now - insight.fetchedAt < IP_INSIGHT_TTL_MS;
}

/** Ask the configured lookup sources for the current insight (the strategy
 *  dialog's IP-tab readout). Deduplicates concurrent calls; a fresh
 *  snapshot is reported without touching the network unless `force` (the
 *  retry button). Without a registered source nothing is contacted — the
 *  state lands on "unconfigured", which the readout renders as an honest
 *  explanation rather than as a retryable failure. Errors land as
 *  "failed" — the readout shows its retry affordance. Purely
 *  informational: nothing here changes the strategy or the memo. */
export async function probeSolarIpInsight(force = false): Promise<void> {
  if (ipLookupSources.length === 0) {
    // No source registered: not a failure (nothing to retry) AND no
    // request — the promise the "unconfigured" state makes.
    solarIpProbeState.value = "unconfigured";
    return;
  }
  if (ipProbeInflight) return ipProbeInflight;
  if (!force && solarIpInsightFresh()) {
    solarIpProbeState.value = "ok";
    return;
  }
  // Slot-release token: the slot was created in this probe's era, and only
  // a swap (which nulls it and starts a newer era) can take ownership away —
  // a stale settle must not release a slot a newer probe re-armed. The DATA
  // writes below use the SCAN's generation instead; see SolarIpScan.
  const started = ipRegistryGeneration;
  const probe = (async () => {
    solarIpProbeState.value = "probing";
    try {
      const { outcome, generation } = await scanIpLookupSourcesShared();
      // The registry may have been swapped while the scan ran: a scan from
      // a retired generation is DROPPED whole — no insight, no state (the
      // swap already reset it to "idle", and a newer probe may own the
      // slot by now).
      if (!ipScanIsCurrent(generation)) return;
      if (!outcome.insight) {
        solarIpProbeState.value = "failed";
        return;
      }
      storeIpInsight(outcome.insight);
    } finally {
      if (ipScanIsCurrent(started)) ipProbeInflight = null;
    }
  })();
  ipProbeInflight = probe;
  return probe;
}

/** Test seam: clear the module-level insight + probe state (the same
 *  reset surface the strategy setters give the strategy refs). */
export function resetSolarIpInsight(): void {
  solarIpInsight.value = null;
  solarIpProbeState.value = "idle";
  ipProbeInflight = null;
}

/** Synchronous coarse estimate: default latitude + the timezone-offset
 *  longitude. No fetch, no permission — the first-paint guess. */
export function timezoneFallback(): GeoLocation {
  const offsetMin = -new Date().getTimezoneOffset();
  const lng = offsetMin / 4;
  return { lat: DEFAULT_GEO_LOCATION.lat, lng };
}

async function browserGeolocation(): Promise<GeoLocation> {
  // Standard web geolocation — but ONLY when the site already holds the
  // permission: a theme must never be the thing that pops the browser's
  // location prompt. Prompt/denied/unavailable all fall through to the IP
  // lookup.
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    throw new Error("navigator.geolocation unavailable");
  }
  const perm = await navigator.permissions?.query({ name: "geolocation" as PermissionName });
  if (!perm || perm.state !== "granted") {
    throw new Error("geolocation permission not granted");
  }
  return new Promise<GeoLocation>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(err),
      { timeout: GEO_API_TIMEOUT_MS, maximumAge: 6 * 60 * 60 * 1000 },
    );
  });
}

async function ipGeolocation(): Promise<GeoLocation> {
  if (ipLookupSources.length === 0) {
    // Nothing configured ⇒ nothing to send. Throwing keeps the cascade's
    // shape (the caller falls through to the timezone estimate) while
    // honoring the zero-network default.
    throw new Error("no ip lookup source configured");
  }
  // No caller-side capture: the scan carries the generation it read, and
  // joining a scan started by someone else inherits that scan's era — the
  // retired data can never pass a freshly captured gate it was never
  // gated on. The same scan feeds the dialog's insight readout — record
  // what the sources said even when no coordinate survived (a city-level
  // insight is still valid display data for the readout). A retired
  // generation writes NOTHING: its sources are gone and its data would
  // also flip a probe's "probing" to "ok" behind the newer scan's back.
  const { outcome, generation } = await scanIpLookupSourcesShared();
  const current = ipScanIsCurrent(generation);
  if (current && outcome.insight) storeIpInsight(outcome.insight);
  if (current && outcome.geo) return outcome.geo;
  throw new Error("ip geolocation unavailable");
}

async function resolveGeoLocation(): Promise<{ geo: GeoLocation; pinned: boolean }> {
  if (geoProvider) {
    try {
      const provided = await geoProvider();
      if (provided && Number.isFinite(provided.lat) && Number.isFinite(provided.lng)) {
        return { geo: { lat: provided.lat, lng: provided.lng }, pinned: true };
      }
    } catch {
      // Provider failed — fall through to the strategy resolution.
    }
  }
  if (solarLocationStrategy.value === "manual" && solarManualLocation.value) {
    try {
      return { geo: manualLocationOf(solarManualLocation.value), pinned: true };
    } catch {
      // The zone vanished from this ICU build — estimate instead.
    }
  }
  if (solarLocationStrategy.value !== "ip") {
    // "timezone" — the DEFAULT — and a "manual" strategy whose config is
    // missing or invalid both land here: the offline estimate. A fresh
    // environment never goes to the network for a theme; this is the
    // core promise of the strategy engine.
    return { geo: timezoneFallback(), pinned: false };
  }
  try {
    return { geo: await browserGeolocation(), pinned: true };
  } catch {
    // No API / not granted / denied — never prompt for a theme.
  }
  try {
    return { geo: await ipGeolocation(), pinned: true };
  } catch {
    // Offline or the lookup service is down.
  }
  return { geo: timezoneFallback(), pinned: false };
}

export function getGeolocation(): Promise<GeoLocation> {
  hydrateSolarLocationState();
  geoMemo ??= resolveGeoLocation().then(({ geo, pinned }) => {
    if (!pinned) {
      // Don't pin the estimate for the whole session — drop the memo so
      // the next call re-resolves (a transient offline boot, a strategy
      // switch, a DST flip of the local zone all heal on their own). This
      // callback runs in a microtask, strictly AFTER the geoMemo ??=
      // assignment that started the chain, so the drop stays deterministic
      // even when the resolution completes synchronously (no provider,
      // "timezone" strategy).
      geoMemo = null;
    }
    return geo;
  });
  return geoMemo;
}
