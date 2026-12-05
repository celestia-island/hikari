import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { invalidInput } from "../test-utils/invalid";

// The module memoizes the geo fix in singleton state AND reads its solar
// strategy from localStorage at import, so every test gets a fresh module
// instance via vi.resetModules + dynamic import (plus clean storage: a
// strategy written by one test must not leak into the next one's import).
type SolarModule = typeof import("./useSolarTime");
type SolarIpLookupSource = import("./useSolarTime").SolarIpLookupSource;

describe("useSolarTime geolocation cascade (ip strategy)", () => {
  let mod: SolarModule;

  beforeEach(async () => {
    vi.resetModules();
    vi.unstubAllGlobals();
    localStorage.clear();
    // Default: offline. Individual tests stub fetch/browser geo as needed —
    // nothing here may ever touch the real network.
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new Error("offline");
    }));
    mod = await import("./useSolarTime");
    // The web cascade is the "ip" strategy's machinery now — opt in, and
    // register the source whose stubbed response the cases below feed in
    // (there is no built-in endpoint any more).
    mod.setSolarLocationStrategy("ip");
    mod.setSolarIpLookupSources([{ id: "test", url: "https://geo.test/self", shape: "celestia" }]);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("prefers the registered provider, memoizes the fix, and resets on re-registration", async () => {
    const fetchMock = vi.mocked(globalThis.fetch);
    const provider = vi.fn(async () => ({ lat: 35.68, lng: 139.69 }));
    mod.setGeolocationProvider(provider);

    await expect(mod.getGeolocation()).resolves.toEqual({ lat: 35.68, lng: 139.69 });
    await expect(mod.getGeolocation()).resolves.toEqual({ lat: 35.68, lng: 139.69 });
    expect(provider).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();

    // Re-registering (also with null) drops the memo.
    mod.setGeolocationProvider(async () => ({ lat: 1, lng: 2 }));
    await expect(mod.getGeolocation()).resolves.toEqual({ lat: 1, lng: 2 });
  });

  it("falls through to the IP lookup when the provider yields nothing", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: true,
      json: async () => ({ latitude: 10.5, longitude: 20.25 }),
    })));
    mod.setGeolocationProvider(async () => null);

    await expect(mod.getGeolocation()).resolves.toEqual({ lat: 10.5, lng: 20.25 });
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  it("falls through when the provider throws", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: true,
      json: async () => ({ latitude: -1.5, longitude: 2.5 }),
    })));
    mod.setGeolocationProvider(async () => {
      throw new Error("native geo unavailable");
    });

    await expect(mod.getGeolocation()).resolves.toEqual({ lat: -1.5, lng: 2.5 });
  });

  it("uses already-granted browser geolocation before the IP lookup", async () => {
    vi.stubGlobal("fetch", vi.fn());
    vi.stubGlobal("navigator", {
      geolocation: {
        getCurrentPosition: (ok: (pos: { coords: { latitude: number; longitude: number } }) => void) =>
          ok({ coords: { latitude: 51.5, longitude: -0.12 } }),
      },
      permissions: { query: async () => ({ state: "granted" }) },
    });

    await expect(mod.getGeolocation()).resolves.toEqual({ lat: 51.5, lng: -0.12 });
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it("never prompts: an ungranted browser permission is skipped entirely", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: true,
      json: async () => ({ latitude: 1, longitude: 2 }),
    })));
    const getCurrentPosition = vi.fn();
    vi.stubGlobal("navigator", {
      geolocation: { getCurrentPosition },
      permissions: { query: async () => ({ state: "prompt" }) },
    });

    await expect(mod.getGeolocation()).resolves.toEqual({ lat: 1, lng: 2 });
    expect(getCurrentPosition).not.toHaveBeenCalled();
  });

  it("returns the timezone estimate on total failure without pinning it", async () => {
    vi.stubGlobal("navigator", {});
    const first = await mod.getGeolocation();
    expect(first.lat).toBeCloseTo(mod.DEFAULT_GEO_LOCATION.lat);
    expect(first.lng).toBeCloseTo(-new Date().getTimezoneOffset() / 4);

    // The estimate is not memoized — a later successful lookup wins.
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: true,
      json: async () => ({ latitude: 3, longitude: 4 }),
    })));
    await expect(mod.getGeolocation()).resolves.toEqual({ lat: 3, lng: 4 });
  });

  it("timezoneFallback estimates the longitude from the timezone offset", () => {
    const est = mod.timezoneFallback();
    expect(est.lng).toBeCloseTo(-new Date().getTimezoneOffset() / 4);
    expect(est.lat).toBe(mod.DEFAULT_GEO_LOCATION.lat);
  });
});

describe("solar location strategy", () => {
  let mod: SolarModule;

  beforeEach(async () => {
    vi.resetModules();
    vi.unstubAllGlobals();
    localStorage.clear();
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new Error("offline");
    }));
    mod = await import("./useSolarTime");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("defaults to the offline timezone strategy — zero network, zero permission", async () => {
    // The core semantic of the strategy engine (2026-10 standardization):
    // a fresh environment must not issue ANY request, nor even read the
    // geolocation permission it may already hold, just to resolve where
    // the theme's sun is.
    expect(mod.solarLocationStrategy.value).toBe("timezone");
    expect(mod.solarManualLocation.value).toBeNull();

    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ latitude: 1, longitude: 2 }),
    }));
    vi.stubGlobal("fetch", fetchMock);
    const getCurrentPosition = vi.fn();
    vi.stubGlobal("navigator", {
      geolocation: { getCurrentPosition },
      permissions: { query: async () => ({ state: "granted" }) },
    });

    const geo = await mod.getGeolocation();
    expect(geo.lat).toBe(mod.DEFAULT_GEO_LOCATION.lat);
    expect(geo.lng).toBeCloseTo(-new Date().getTimezoneOffset() / 4);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(getCurrentPosition).not.toHaveBeenCalled();
  });

  it("the ip strategy restores the legacy web cascade", async () => {
    mod.setSolarLocationStrategy("ip");
    mod.setSolarIpLookupSources([{ id: "test", url: "https://geo.test/self" }]);
    vi.stubGlobal("navigator", {});
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: true,
      json: async () => ({ latitude: 10.5, longitude: 20.25 }),
    })));

    await expect(mod.getGeolocation()).resolves.toEqual({ lat: 10.5, lng: 20.25 });
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  it("a host provider outranks every strategy, manual included", async () => {
    mod.setSolarLocationStrategy("manual");
    mod.setSolarManualLocation({ timeZone: "Asia/Shanghai", hemisphere: "north" });
    mod.setGeolocationProvider(async () => ({ lat: 40.71, lng: -74.01 }));

    await expect(mod.getGeolocation()).resolves.toEqual({ lat: 40.71, lng: -74.01 });
  });

  it("setSolarLocationStrategy persists, drops the memo, and survives re-import", async () => {
    mod.setSolarLocationStrategy("ip");
    expect(mod.solarLocationStrategy.value).toBe("ip");
    expect(localStorage.getItem(mod.SOLAR_LOCATION_STRATEGY_STORAGE_KEY)).toBe("ip");

    // The memo dropped with the switch: the very next resolution goes to
    // the (mocked) IP cascade without a reload.
    mod.setSolarIpLookupSources([{ id: "test", url: "https://geo.test/self" }]);
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: true,
      json: async () => ({ latitude: 3, longitude: 4 }),
    })));
    await expect(mod.getGeolocation()).resolves.toEqual({ lat: 3, lng: 4 });

    // And back: switching to the default re-resolves fully offline.
    mod.setSolarLocationStrategy("timezone");
    const geo = await mod.getGeolocation();
    expect(geo.lat).toBe(mod.DEFAULT_GEO_LOCATION.lat);
    expect(geo.lng).toBeCloseTo(-new Date().getTimezoneOffset() / 4);

    vi.resetModules();
    const reloaded: SolarModule = await import("./useSolarTime");
    expect(reloaded.solarLocationStrategy.value).toBe("timezone");
  });

  it("ignores unknown strategy values and heals stale storage to the default", async () => {
    mod.setSolarLocationStrategy(invalidInput("pigeon-post"));
    expect(mod.solarLocationStrategy.value).toBe("timezone");
    expect(localStorage.getItem(mod.SOLAR_LOCATION_STRATEGY_STORAGE_KEY)).toBeNull();

    localStorage.setItem(mod.SOLAR_LOCATION_STRATEGY_STORAGE_KEY, "pigeon-post");
    vi.resetModules();
    // Imports stay storage-silent; hydration performs the heal.
    const reloaded: SolarModule = await import("./useSolarTime");
    reloaded.hydrateSolarLocationState();
    expect(reloaded.solarLocationStrategy.value).toBe("timezone");
    expect(localStorage.getItem(mod.SOLAR_LOCATION_STRATEGY_STORAGE_KEY)).toBeNull();
  });
});

describe("manual solar location", () => {
  let mod: SolarModule;

  beforeEach(async () => {
    vi.resetModules();
    vi.unstubAllGlobals();
    localStorage.clear();
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new Error("offline");
    }));
    mod = await import("./useSolarTime");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("manualLocationOf derives the STANDARD (non-DST) longitude and hemisphere latitude", () => {
    // January-vs-July sampling must drop the DST hour whichever hemisphere
    // observes it in: Berlin's July is +2 (30°) but its standard +1 (15°)
    // is the answer; Sydney's January is +11 (165°) but its standard +10
    // (150°) is; Shanghai never moves.
    const berlin = mod.manualLocationOf({ timeZone: "Europe/Berlin", hemisphere: "north" });
    expect(berlin.lat).toBe(mod.DEFAULT_GEO_LOCATION.lat);
    expect(berlin.lng).toBeCloseTo(15);

    const sydney = mod.manualLocationOf({ timeZone: "Australia/Sydney", hemisphere: "south" });
    expect(sydney.lat).toBe(-mod.DEFAULT_GEO_LOCATION.lat);
    expect(sydney.lng).toBeCloseTo(150);

    expect(mod.manualLocationOf({ timeZone: "Asia/Shanghai", hemisphere: "north" }).lng)
      .toBeCloseTo(120);
    // Half-hour band (UTC+5:30 → 82.5°) and a western band (UTC−5 → −75°).
    expect(mod.manualLocationOf({ timeZone: "Asia/Kolkata", hemisphere: "north" }).lng)
      .toBeCloseTo(82.5);
    expect(mod.manualLocationOf({ timeZone: "America/New_York", hemisphere: "north" }).lng)
      .toBeCloseTo(-75);
  });

  it("the manual strategy resolves to the configured coordinates, offline", async () => {
    mod.setSolarLocationStrategy("manual");
    mod.setSolarManualLocation({ timeZone: "Europe/Berlin", hemisphere: "north" });
    const fetchMock = vi.mocked(globalThis.fetch);

    const geo = await mod.getGeolocation();
    expect(geo.lat).toBe(mod.DEFAULT_GEO_LOCATION.lat);
    expect(geo.lng).toBeCloseTo(15);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("a missing manual config degrades to the offline timezone estimate", async () => {
    mod.setSolarLocationStrategy("manual");
    const fetchMock = vi.mocked(globalThis.fetch);

    const geo = await mod.getGeolocation();
    expect(geo.lat).toBe(mod.DEFAULT_GEO_LOCATION.lat);
    expect(geo.lng).toBeCloseTo(-new Date().getTimezoneOffset() / 4);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("setSolarManualLocation validates before anything reaches the ref or storage", () => {
    // Zone Intl cannot construct:
    mod.setSolarManualLocation({ timeZone: "Mars/Olympus", hemisphere: "north" });
    expect(mod.solarManualLocation.value).toBeNull();
    expect(localStorage.getItem(mod.SOLAR_MANUAL_LOCATION_STORAGE_KEY)).toBeNull();

    // Legal zone, illegal hemisphere:
    mod.setSolarManualLocation({
      timeZone: "Europe/Berlin",
      hemisphere: invalidInput("east"),
    });
    expect(mod.solarManualLocation.value).toBeNull();
    expect(localStorage.getItem(mod.SOLAR_MANUAL_LOCATION_STORAGE_KEY)).toBeNull();
  });

  it("setSolarManualLocation drops the memo so the next resolution follows it", async () => {
    mod.setSolarLocationStrategy("manual");
    mod.setSolarManualLocation({ timeZone: "Europe/Berlin", hemisphere: "north" });
    const first = await mod.getGeolocation();
    expect(first).toEqual({ lat: mod.DEFAULT_GEO_LOCATION.lat, lng: 15 });

    mod.setSolarManualLocation({ timeZone: "Australia/Sydney", hemisphere: "south" });
    await expect(mod.getGeolocation()).resolves.toEqual({
      lat: -mod.DEFAULT_GEO_LOCATION.lat,
      lng: 150,
    });
  });

  it("persists a manual config, reads it back on hydration, and clears it", async () => {
    mod.setSolarManualLocation({ timeZone: "Australia/Sydney", hemisphere: "south" });
    expect(JSON.parse(localStorage.getItem(mod.SOLAR_MANUAL_LOCATION_STORAGE_KEY) ?? ""))
      .toEqual({ timeZone: "Australia/Sydney", hemisphere: "south" });

    // Imports are storage-silent (wallpaperSsr contract): the reloaded
    // module reflects storage only once something hydrates it.
    vi.resetModules();
    const reloaded: SolarModule = await import("./useSolarTime");
    expect(reloaded.solarManualLocation.value).toBeNull();
    reloaded.hydrateSolarLocationState();
    expect(reloaded.solarManualLocation.value)
      .toEqual({ timeZone: "Australia/Sydney", hemisphere: "south" });

    reloaded.setSolarManualLocation(null);
    expect(reloaded.solarManualLocation.value).toBeNull();
    expect(localStorage.getItem(mod.SOLAR_MANUAL_LOCATION_STORAGE_KEY)).toBeNull();
  });

  it("heals stale stored manual configs of every rot flavor", async () => {
    const key = mod.SOLAR_MANUAL_LOCATION_STORAGE_KEY;

    // Corrupt JSON.
    localStorage.setItem(key, "{not json");
    vi.resetModules();
    const rot1: SolarModule = await import("./useSolarTime");
    rot1.hydrateSolarLocationState();
    expect(rot1.solarManualLocation.value).toBeNull();

    // Valid JSON, wrong shape.
    localStorage.setItem(key, JSON.stringify({ timeZone: "Europe/Berlin", hemisphere: "east" }));
    vi.resetModules();
    const rot2: SolarModule = await import("./useSolarTime");
    rot2.hydrateSolarLocationState();
    expect(rot2.solarManualLocation.value).toBeNull();

    // Valid shape, nonexistent zone.
    localStorage.setItem(key, JSON.stringify({ timeZone: "Mars/Olympus", hemisphere: "north" }));
    vi.resetModules();
    const healed: SolarModule = await import("./useSolarTime");
    healed.hydrateSolarLocationState();
    expect(healed.solarManualLocation.value).toBeNull();
    expect(localStorage.getItem(key)).toBeNull();
  });
});

describe("time zone catalog", () => {
  let mod: SolarModule;

  beforeEach(async () => {
    vi.resetModules();
    vi.unstubAllGlobals();
    localStorage.clear();
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new Error("offline");
    }));
    mod = await import("./useSolarTime");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("listTimeZones returns a non-empty list of constructible IANA ids", () => {
    const zones = mod.listTimeZones();
    expect(zones.length).toBeGreaterThan(0);
    expect(new Set(zones).size).toBe(zones.length);
    for (const zone of zones) {
      expect(() => new Intl.DateTimeFormat("en-US", { timeZone: zone })).not.toThrow();
    }
  });

  it("listTimeZones falls back to a compact list when supportedValuesOf is unavailable", () => {
    const spy = vi.spyOn(Intl, "supportedValuesOf").mockImplementation(() => {
      throw new TypeError("not supported");
    });
    const zones = mod.listTimeZones();
    spy.mockRestore();

    expect(zones.length).toBeGreaterThan(0);
    expect(zones).toContain("UTC");
    expect(zones).toContain("Asia/Shanghai");
    expect(zones).toContain("Australia/Sydney");
  });

  it("systemTimeZoneId names the runtime's own zone (or UTC)", () => {
    const id = mod.systemTimeZoneId();
    expect(id).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
    expect(id.length).toBeGreaterThan(0);
  });
});

describe("solar IP insight (the strategy dialog's readout)", () => {
  let mod: SolarModule;

  beforeEach(async () => {
    vi.resetModules();
    vi.unstubAllGlobals();
    localStorage.clear();
    // Offline by default — the insight probe must never touch the real
    // network from tests.
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new Error("offline");
    }));
    mod = await import("./useSolarTime");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  // The ipapi.co shape — hikari's ONLY historical endpoint, now just one
  // registered source among many.
  const LOOKUP_BODY = {
    ip: "203.0.113.7",
    version: "IPv4",
    asn: "AS4134",
    org: "Chinanet",
    country_name: "China",
    region: "Shanghai",
    city: "Shanghai",
    timezone: "Asia/Shanghai",
    latitude: 31.22,
    longitude: 121.45,
  };

  const IPAPI: SolarIpLookupSource = { id: "ipapi", url: "https://ipapi.test/json/", shape: "ipapi" };

  /** A fetch mock that answers by URL: `table[url]` is either a body
   *  (served as a 200 JSON response) or a function returning a response
   *  (for failures / gated promises). Every call is recorded in order. */
  function routedFetch(
    table: Record<string, unknown | (() => Promise<unknown>)>,
  ): ReturnType<typeof vi.fn> {
    return vi.fn(async (url: unknown) => {
      const entry = table[String(url)];
      if (entry === undefined) throw new Error("unexpected url " + String(url));
      const value = typeof entry === "function" ? await (entry as () => Promise<unknown>)() : entry;
      if (value instanceof Error) throw value;
      if (value !== null && typeof value === "object" && "ok" in (value as object)) return value;
      return { ok: true, json: async () => value };
    });
  }

  function fetchedUrls(fetchMock: ReturnType<typeof vi.fn>): string[] {
    return fetchMock.mock.calls.map((call) => String(call[0]));
  }

  function lookupFetch(): ReturnType<typeof vi.fn> {
    return routedFetch({ [IPAPI.url]: { ...LOOKUP_BODY } });
  }

  it("an unconfigured registry reports unconfigured and issues ZERO requests", async () => {
    // The zero-network promise of this state: no source registered means
    // nothing is contacted — not even once, not even forced. The fetch
    // stub staying at zero calls is the negative control.
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(mod.solarIpLookupSourceIds()).toEqual([]);

    await mod.probeSolarIpInsight();
    expect(mod.solarIpProbeState.value).toBe("unconfigured");
    // MUT: zero network — a probe with an empty registry must not build a
    // request (a leftover default endpoint would show up right here).
    expect(fetchMock).toHaveBeenCalledTimes(0);
    expect(mod.solarIpInsight.value).toBeNull();

    // Forcing changes nothing: there is no source to retry.
    await mod.probeSolarIpInsight(true);
    expect(mod.solarIpProbeState.value).toBe("unconfigured");
    expect(fetchMock).toHaveBeenCalledTimes(0);
  });

  it("an unconfigured registry resolves the geo freely into the timezone estimate", async () => {
    mod.setSolarLocationStrategy("ip");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const geo = await mod.getGeolocation();
    expect(geo.lat).toBe(mod.DEFAULT_GEO_LOCATION.lat);
    expect(geo.lng).toBeCloseTo(-new Date().getTimezoneOffset() / 4);
    expect(fetchMock).toHaveBeenCalledTimes(0);
  });

  it("an unregistered registry is one shared zero-network fact for both legs", async () => {
    mod.setSolarLocationStrategy("ip");
    mod.setGeolocationProvider(async () => null);
    // The geo leg throws on an empty registry BEFORE scanning, exactly as
    // the probe short-circuits — both leaves of the zero-network default
    // are explicit, not an accident of the scan walking an empty list.
    // (Not mutation-visible: with the guard removed the scan still sends
    // nothing, so disclosure, not a pin.)
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const geo = await mod.getGeolocation();
    expect(geo.lat).toBe(mod.DEFAULT_GEO_LOCATION.lat);
    expect(geo.lng).toBeCloseTo(-new Date().getTimezoneOffset() / 4);
    expect(mod.solarIpInsight.value).toBeNull();

    await mod.probeSolarIpInsight();
    expect(mod.solarIpProbeState.value).toBe("unconfigured");
    expect(fetchMock).toHaveBeenCalledTimes(0);
  });

  it("tries the registry in order and stops at the first usable source", async () => {
    mod.setSolarIpLookupSources([
      { id: "first", url: "https://first.test/self" },
      { id: "second", url: "https://second.test/self" },
    ]);
    expect(mod.solarIpLookupSourceIds()).toEqual(["first", "second"]);
    const fetchMock = routedFetch({
      "https://first.test/self": {
        ip: "198.51.100.9", country: "Japan", latitude: 35.68, longitude: 139.69,
      },
      "https://second.test/self": { ip: "203.0.113.1", country: "China" },
    });
    vi.stubGlobal("fetch", fetchMock);
    mod.setSolarLocationStrategy("ip");
    mod.setGeolocationProvider(async () => null);

    await expect(mod.getGeolocation()).resolves.toEqual({ lat: 35.68, lng: 139.69 });
    // MUT: registry order — the SECOND url must never be touched once the
    // first answered both halves.
    expect(fetchedUrls(fetchMock)).toEqual(["https://first.test/self"]);
    expect(mod.solarIpInsight.value?.ip).toBe("198.51.100.9");
    expect(mod.solarIpInsight.value?.source).toBe("first");
  });

  it("falls through a failing source to the next one, and the fix comes from it", async () => {
    mod.setSolarIpLookupSources([
      { id: "broken", url: "https://broken.test/self" },
      { id: "backup", url: "https://backup.test/self" },
    ]);
    const fetchMock = routedFetch({
      "https://broken.test/self": () => { throw new Error("conn refused"); },
      "https://backup.test/self": {
        ip: "203.0.113.42", country: "Germany", latitude: 52.52, longitude: 13.4,
      },
    });
    vi.stubGlobal("fetch", fetchMock);
    mod.setSolarLocationStrategy("ip");
    mod.setGeolocationProvider(async () => null);

    await expect(mod.getGeolocation()).resolves.toEqual({ lat: 52.52, lng: 13.4 });
    expect(fetchedUrls(fetchMock)).toEqual([
      "https://broken.test/self",
      "https://backup.test/self",
    ]);
    expect(mod.solarIpInsight.value?.source).toBe("backup");
  });

  it("a non-2xx body is never parsed — the error payload is not an insight", async () => {
    mod.setSolarIpLookupSources([
      { id: "down", url: "https://down.test/self" },
      { id: "up", url: "https://up.test/self" },
    ]);
    // The failed source answers 500 with a body that WOULD parse — the
    // status check, not the parser, is what rejects it.
    vi.stubGlobal("fetch", routedFetch({
      "https://down.test/self": {
        ok: false,
        status: 500,
        json: async () => ({ ip: "198.51.100.66", country: "Nowhere" }),
      },
      "https://up.test/self": { latitude: 1.5, longitude: 2.5, ip: "203.0.113.5" },
    }));
    mod.setSolarLocationStrategy("ip");
    mod.setGeolocationProvider(async () => null);

    await expect(mod.getGeolocation()).resolves.toEqual({ lat: 1.5, lng: 2.5 });
    // MUT: the insight must come from the source that ANSWERED, not from
    // the rejected body.
    expect(mod.solarIpInsight.value?.source).toBe("up");
    expect(mod.solarIpInsight.value?.ip).toBe("203.0.113.5");

    // Same through the probe alone: a whole registry of non-2xx answers
    // fails rather than surfacing the error payload.
    mod.resetSolarIpInsight();
    vi.stubGlobal("fetch", routedFetch({
      "https://down.test/self": {
        ok: false,
        status: 503,
        json: async () => ({ ip: "198.51.100.66" }),
      },
    }));
    mod.setSolarIpLookupSources([{ id: "down", url: "https://down.test/self" }]);
    await mod.probeSolarIpInsight();
    expect(mod.solarIpProbeState.value).toBe("failed");
    expect(mod.solarIpInsight.value).toBeNull();
  });

  it("takes the readout from one source and the fix from another, honestly", async () => {
    // First source: a display insight with NO coordinates. Second: bare
    // coordinates. The readout must name the first, the pin come from the
    // second — both consumers share this one scan.
    mod.setSolarIpLookupSources([
      { id: "insight-only", url: "https://insight.test/self" },
      { id: "geo-only", url: "https://geofix.test/self" },
    ]);
    const fetchMock = routedFetch({
      "https://insight.test/self": { ip: "203.0.113.77", country: "France", city: "Paris" },
      "https://geofix.test/self": { latitude: 48.85, longitude: 2.35 },
    });
    vi.stubGlobal("fetch", fetchMock);
    mod.setSolarLocationStrategy("ip");
    mod.setGeolocationProvider(async () => null);

    await expect(mod.getGeolocation()).resolves.toEqual({ lat: 48.85, lng: 2.35 });
    expect(fetchedUrls(fetchMock)).toEqual(["https://insight.test/self", "https://geofix.test/self"]);
    expect(mod.solarIpInsight.value).toMatchObject({
      ip: "203.0.113.77",
      countryName: "France",
      city: "Paris",
      source: "insight-only",
    });
    expect(mod.solarIpProbeState.value).toBe("ok");
  });

  it("the celestia shape reads the flat family fields (country, numeric asn)", async () => {
    mod.setSolarIpLookupSources([{ id: "family", url: "https://geo.test/self", shape: "celestia" }]);
    vi.stubGlobal("fetch", routedFetch({
      "https://geo.test/self": {
        ip: "203.0.113.10",
        latitude: 22.28,
        longitude: 114.17,
        country: "Hong Kong",
        region: "Hong Kong",
        city: "Hong Kong",
        timezone: "Asia/Hong_Kong",
        asn: 4760,
        org: "HKT Limited",
      },
    }));

    await mod.probeSolarIpInsight();
    expect(mod.solarIpInsight.value).toMatchObject({
      ip: "203.0.113.10",
      countryName: "Hong Kong",
      city: "Hong Kong",
      timeZone: "Asia/Hong_Kong",
      asn: "AS4760",
      org: "HKT Limited",
      source: "family",
    });
  });

  it("the ipapi shape reads country_name and a labeled asn string", async () => {
    mod.setSolarIpLookupSources([IPAPI]);
    vi.stubGlobal("fetch", lookupFetch());

    await mod.probeSolarIpInsight();
    expect(mod.solarIpInsight.value).toMatchObject({
      ip: "203.0.113.7",
      countryName: "China",
      region: "Shanghai",
      city: "Shanghai",
      timeZone: "Asia/Shanghai",
      asn: "AS4134",
      org: "Chinanet",
      source: "ipapi",
    });
  });

  it("the ipwho shape reads the nested connection and object timezone", async () => {
    mod.setSolarIpLookupSources([{ id: "who", url: "https://ipwho.test/", shape: "ipwho" }]);
    vi.stubGlobal("fetch", routedFetch({
      "https://ipwho.test/": {
        ip: "203.0.113.99",
        success: true,
        country: "Korea",
        region: "Seoul",
        city: "Seoul",
        latitude: 37.55,
        longitude: 126.99,
        timezone: { id: "Asia/Seoul", utc: "+09:00" },
        connection: { asn: 4766, org: "Korea Telecom", isp: "KT" },
      },
    }));

    await mod.probeSolarIpInsight();
    // MUT: ipwho nesting — the flat celestia fields would leave the ASN,
    // the org and the timezone empty, and `country_name` would lose the
    // country name.
    expect(mod.solarIpInsight.value).toMatchObject({
      ip: "203.0.113.99",
      countryName: "Korea",
      region: "Seoul",
      city: "Seoul",
      timeZone: "Asia/Seoul",
      asn: "AS4766",
      org: "Korea Telecom",
      source: "who",
    });
  });

  it("the ipwho shape also accepts a bare timezone string and connection.isp", async () => {
    mod.setSolarIpLookupSources([{ id: "who", url: "https://ipwho.test/", shape: "ipwho" }]);
    vi.stubGlobal("fetch", routedFetch({
      "https://ipwho.test/": {
        ip: "203.0.113.98",
        country: "Netherlands",
        timezone: "Europe/Amsterdam",
        connection: { isp: "Example ISP" },
      },
    }));

    await mod.probeSolarIpInsight();
    expect(mod.solarIpInsight.value?.timeZone).toBe("Europe/Amsterdam");
    expect(mod.solarIpInsight.value?.org).toBe("Example ISP");
    expect(mod.solarIpInsight.value?.asn).toBeUndefined();
  });

  it("each source keeps its own timeout: a hung source is abandoned at ITS timeout", async () => {
    // The engine's timer bus (scheduleCronAfter → setTimeout) resolves the
    // global setTimeout at CALL time, so the spy below sees the abort
    // delay each source really scheduled; advancing the fake clock past
    // those delays then proves the hung source really was abandoned.
    vi.useFakeTimers();
    const scheduled: number[] = [];
    const realSetTimeout = setTimeout;
    vi.stubGlobal("setTimeout", (cb: () => void, ms?: number) => {
      scheduled.push(Number(ms));
      return realSetTimeout(cb, ms);
    });
    mod.setSolarIpLookupSources([
      // Deliberately NOT the shared 4s default — the timer must read the
      // source's own value.
      { id: "slow", url: "https://slow.test/self", timeoutMs: 40 },
      { id: "fast", url: "https://fast.test/self", timeoutMs: 90 },
    ]);
    const fetchMock = vi.fn(async (url: unknown, init?: { signal?: AbortSignal }) => {
      if (String(url) === "https://slow.test/self") {
        return new Promise((_resolve, reject) => {
          const signal = init?.signal;
          if (signal?.aborted) {
            reject(new Error("aborted"));
            return;
          }
          signal?.addEventListener("abort", () => reject(new Error("aborted")));
        });
      }
      return {
        ok: true,
        json: async () => ({ ip: "203.0.113.31", latitude: 40.71, longitude: -74.01 }),
      };
    });
    vi.stubGlobal("fetch", fetchMock);
    mod.setSolarLocationStrategy("ip");
    mod.setGeolocationProvider(async () => null);

    const resolution = mod.getGeolocation();
    // Before the slow source's own 40ms elapses nothing has moved…
    await vi.advanceTimersByTimeAsync(20);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    // …and after it, the hung source aborts and the scan moves on.
    await vi.advanceTimersByTimeAsync(30);
    await expect(resolution).resolves.toEqual({ lat: 40.71, lng: -74.01 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    // MUT: the per-source timeout — both abort delays must be the values
    // THIS test registered; the shared 4000ms default (or a bare 1e3…)
    // shows up right here, and a 4000ms timer would also leave the slow
    // source hanging instead of settling in 50ms.
    expect(scheduled).toEqual([40, 90]);
    expect(mod.solarIpInsight.value?.source).toBe("fast");
    // The per-source signal is really per source, not one shared controller.
    expect(fetchMock.mock.calls[0]![1]?.signal).not.toBe(fetchMock.mock.calls[1]![1]?.signal);
  });

  it("requests carry no-store and omit credentials", async () => {
    mod.setSolarIpLookupSources([IPAPI]);
    const fetchMock = lookupFetch();
    vi.stubGlobal("fetch", fetchMock);

    await mod.probeSolarIpInsight();
    expect(fetchMock.mock.calls[0]![1]).toMatchObject({ cache: "no-store", credentials: "omit" });
  });

  it("setSolarIpLookupSources trims/normalizes, drops duplicates, and clears on null", () => {
    mod.setSolarIpLookupSources([
      { id: "  a  ", url: " https://a.test/self ", shape: "ipwho", timeoutMs: 1200 },
      { id: "a", url: "https://dup.test/self" },
      { id: "", url: "https://noid.test/self" },
      { id: "nourl", url: "   " },
      { id: "bad-shape", url: "https://c.test/self", shape: invalidInput("nonsense") },
      { id: "bad-timeout", url: "https://d.test/self", timeoutMs: -5 },
    ]);
    // MUT: validation — duplicate ids kept, empty id/url kept, or an
    // unknown shape/timeout smuggled through, all change this list.
    expect(mod.solarIpLookupSourceIds()).toEqual(["a", "bad-shape", "bad-timeout"]);

    const copy = mod.solarIpLookupSourceIds();
    copy.push("mutated");
    expect(mod.solarIpLookupSourceIds()).toEqual(["a", "bad-shape", "bad-timeout"]);

    mod.setSolarIpLookupSources(null);
    expect(mod.solarIpLookupSourceIds()).toEqual([]);
    mod.setSolarIpLookupSources(undefined);
    expect(mod.solarIpLookupSourceIds()).toEqual([]);
  });

  it("setSolarIpLookupSources drops the geo memo so the next resolution re-reads the registry", async () => {
    mod.setSolarLocationStrategy("ip");
    mod.setGeolocationProvider(async () => null);
    mod.setSolarIpLookupSources([{ id: "old", url: "https://old.test/self" }]);
    const fetchMock = routedFetch({
      "https://old.test/self": { ip: "203.0.113.1", latitude: 10.5, longitude: 20.25 },
      "https://new.test/self": { ip: "203.0.113.2", latitude: -33.87, longitude: 151.21 },
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(mod.getGeolocation()).resolves.toEqual({ lat: 10.5, lng: 20.25 });
    expect(fetchedUrls(fetchMock)).toEqual(["https://old.test/self"]);

    // Swapping the registry must re-resolve — the pinned fix from the OLD
    // registry may not survive.
    mod.setSolarIpLookupSources([{ id: "new", url: "https://new.test/self" }]);
    await expect(mod.getGeolocation()).resolves.toEqual({ lat: -33.87, lng: 151.21 });
    expect(fetchedUrls(fetchMock)).toEqual([
      "https://old.test/self",
      "https://new.test/self",
    ]);
    expect(mod.solarIpInsight.value?.source).toBe("new");
  });

  it("the insight records the answering source id", async () => {
    mod.setSolarIpLookupSources([
      { id: "primary", url: "https://primary.test/self" },
      { id: "secondary", url: "https://secondary.test/self" },
    ]);
    vi.stubGlobal("fetch", routedFetch({
      "https://primary.test/self": () => {
        throw new Error("cors");
      },
      "https://secondary.test/self": { ip: "203.0.113.64", country: "Italy" },
    }));

    await mod.probeSolarIpInsight();
    expect(mod.solarIpProbeState.value).toBe("ok");
    // MUT: provenance — an insight stored without `source` (or with the
    // wrong one) leaves the readout unable to name its origin.
    expect(mod.solarIpInsight.value?.source).toBe("secondary");
    expect(mod.solarIpInsight.value?.ip).toBe("203.0.113.64");
  });

  it("probing again after the registry was cleared reports unconfigured, not failed", async () => {
    mod.setSolarIpLookupSources([IPAPI]);
    vi.stubGlobal("fetch", lookupFetch());
    await mod.probeSolarIpInsight();
    expect(mod.solarIpProbeState.value).toBe("ok");

    mod.setSolarIpLookupSources(null);
    await mod.probeSolarIpInsight(true);
    expect(mod.solarIpProbeState.value).toBe("unconfigured");
  });

  it("a successful probe stores the narrowed insight and reports ok", async () => {
    mod.setSolarIpLookupSources([IPAPI]);
    vi.stubGlobal("fetch", lookupFetch());
    expect(mod.solarIpInsight.value).toBeNull();
    expect(mod.solarIpProbeState.value).toBe("idle");

    await mod.probeSolarIpInsight();
    expect(mod.solarIpProbeState.value).toBe("ok");
    expect(mod.solarIpInsight.value).toMatchObject({
      ip: "203.0.113.7",
      asn: "AS4134",
      org: "Chinanet",
      countryName: "China",
      region: "Shanghai",
      city: "Shanghai",
      timeZone: "Asia/Shanghai",
    });
    expect(mod.solarIpInsightFresh()).toBe(true);
  });

  it("a probe against a body without a usable ip fails and stores nothing", async () => {
    mod.setSolarIpLookupSources([IPAPI]);
    vi.stubGlobal("fetch", routedFetch({
      [IPAPI.url]: { latitude: 1, longitude: 2 },
    }));
    await mod.probeSolarIpInsight();
    expect(mod.solarIpProbeState.value).toBe("failed");
    expect(mod.solarIpInsight.value).toBeNull();
    expect(mod.solarIpInsightFresh()).toBe(false);
  });

  it("an offline probe fails without throwing and stays retryable", async () => {
    mod.setSolarIpLookupSources([IPAPI]);
    await mod.probeSolarIpInsight();
    expect(mod.solarIpProbeState.value).toBe("failed");

    vi.stubGlobal("fetch", lookupFetch());
    await mod.probeSolarIpInsight(true);
    expect(mod.solarIpProbeState.value).toBe("ok");
    expect(mod.solarIpInsight.value?.ip).toBe("203.0.113.7");
  });

  it("a fresh snapshot answers the probe without touching the network; force bypasses it", async () => {
    mod.setSolarIpLookupSources([IPAPI]);
    const fetchMock = lookupFetch();
    vi.stubGlobal("fetch", fetchMock);
    await mod.probeSolarIpInsight();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Fresh snapshot: the probe reports ok without a new fetch.
    await mod.probeSolarIpInsight();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Forced (the retry button): a real re-probe.
    await mod.probeSolarIpInsight(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("concurrent probes share one in-flight scan", async () => {
    mod.setSolarIpLookupSources([IPAPI]);
    const fetchMock = lookupFetch();
    vi.stubGlobal("fetch", fetchMock);
    await Promise.all([
      mod.probeSolarIpInsight(),
      mod.probeSolarIpInsight(),
      mod.probeSolarIpInsight(true),
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(mod.solarIpProbeState.value).toBe("ok");
  });

  it("stale snapshots (past the TTL) re-probe without force", async () => {
    mod.setSolarIpLookupSources([IPAPI]);
    vi.stubGlobal("fetch", lookupFetch());
    await mod.probeSolarIpInsight();
    const insight = mod.solarIpInsight.value!;
    expect(mod.solarIpInsightFresh(insight.fetchedAt + 1)).toBe(true);
    expect(mod.solarIpInsightFresh(insight.fetchedAt + 11 * 60 * 1000)).toBe(false);
  });

  it("a probe and the ip cascade's geo resolution racing share one scan", async () => {
    mod.setSolarLocationStrategy("ip");
    mod.setGeolocationProvider(async () => null);
    mod.setSolarIpLookupSources([IPAPI]);
    const fetchMock = lookupFetch();
    vi.stubGlobal("fetch", fetchMock);
    // The dialog probe and the theme clock's resolution race the same
    // registry — the scan dedupes them into one network request and both
    // consumers converge on the same insight.
    await Promise.all([mod.probeSolarIpInsight(), mod.getGeolocation()]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(mod.solarIpInsight.value?.ip).toBe("203.0.113.7");
    expect(mod.solarIpProbeState.value).toBe("ok");
  });

  it("the ip strategy's own geo resolution records the insight from the same scan", async () => {
    mod.setSolarLocationStrategy("ip");
    mod.setGeolocationProvider(async () => null);
    mod.setSolarIpLookupSources([IPAPI]);
    vi.stubGlobal("fetch", lookupFetch());
    await mod.getGeolocation();
    expect(mod.solarIpInsight.value?.ip).toBe("203.0.113.7");
    expect(mod.solarIpProbeState.value).toBe("ok");
  });

  it("the geo guard rejects null island and non-numeric coordinates", async () => {
    // (0, 0) is what services return for an unresolved address — nobody
    // themes their site from it; the cascade falls to the estimate.
    mod.setSolarLocationStrategy("ip");
    mod.setGeolocationProvider(async () => null);
    mod.setSolarIpLookupSources([{ id: "nil", url: "https://nil.test/self" }]);
    vi.stubGlobal("fetch", routedFetch({
      "https://nil.test/self": { ip: "203.0.113.3", latitude: 0, longitude: 0 },
    }));

    const geo = await mod.getGeolocation();
    expect(geo.lat).toBe(mod.DEFAULT_GEO_LOCATION.lat);
    expect(geo.lng).toBeCloseTo(-new Date().getTimezoneOffset() / 4);
    // The insight still landed — display data is independent of the fix.
    expect(mod.solarIpInsight.value?.ip).toBe("203.0.113.3");

    mod.resetSolarIpInsight();
    mod.setSolarIpLookupSources([{ id: "junk", url: "https://junk.test/self" }]);
    vi.stubGlobal("fetch", routedFetch({
      "https://junk.test/self": { latitude: "31.2", longitude: null },
    }));
    const again = await mod.getGeolocation();
    expect(again.lat).toBe(mod.DEFAULT_GEO_LOCATION.lat);
  });

  it("resetSolarIpInsight clears the module state", async () => {
    mod.setSolarIpLookupSources([IPAPI]);
    vi.stubGlobal("fetch", lookupFetch());
    await mod.probeSolarIpInsight();
    mod.resetSolarIpInsight();
    expect(mod.solarIpInsight.value).toBeNull();
    expect(mod.solarIpProbeState.value).toBe("idle");
    expect(mod.solarIpInsightFresh()).toBe(false);
    // The registry is NOT a user preference — the reset leaves it alone.
    expect(mod.solarIpLookupSourceIds()).toEqual(["ipapi"]);
  });

  it("trims and drops junk insight fields from the untrusted body", async () => {
    mod.setSolarIpLookupSources([IPAPI]);
    vi.stubGlobal("fetch", routedFetch({
      [IPAPI.url]: {
        ip: "  2001:db8::1  ",
        asn: "",
        org: 42,
        country_name: "Japan",
        region: null,
        city: undefined,
        timezone: "Asia/Tokyo",
      },
    }));
    await mod.probeSolarIpInsight();
    expect(mod.solarIpInsight.value).toEqual({
      ip: "2001:db8::1",
      countryName: "Japan",
      timeZone: "Asia/Tokyo",
      source: "ipapi",
      fetchedAt: expect.any(Number),
    });
  });

  it("a scan settling after a registry swap writes nothing — the retired source stays retired", async () => {
    // S1 generation discipline: nulling the shared in-flight pointer does
    // NOT stop the old scan; only the generation check does. Releasing the
    // old fetch after the swap must not land its insight (with its source
    // id) in the dialog.
    let releaseOld!: () => void;
    const gated = new Promise<unknown>((resolve) => {
      releaseOld = () => resolve({ ...LOOKUP_BODY });
    });
    mod.setSolarIpLookupSources([{ ...IPAPI, url: "https://old.test/self" }]);
    const fetchMock = routedFetch({
      "https://old.test/self": () => gated,
      "https://new.test/self": { ...LOOKUP_BODY },
    });
    vi.stubGlobal("fetch", fetchMock);

    const pending = mod.probeSolarIpInsight();
    mod.setSolarIpLookupSources([{ ...IPAPI, id: "new", url: "https://new.test/self" }]);
    expect(mod.solarIpInsight.value).toBeNull();
    expect(mod.solarIpProbeState.value).toBe("idle");
    releaseOld();
    await pending;
    // MUT: a stale-generation scan must not write module state.
    expect(mod.solarIpInsight.value).toBeNull();
    expect(mod.solarIpProbeState.value).toBe("idle");

    // The swap also cleared the 10-minute TTL window: the next (non-forced)
    // probe goes to the NEW registry (the old URL was contacted once, by
    // the abandoned scan).
    await mod.probeSolarIpInsight();
    expect(fetchedUrls(fetchMock)).toEqual(["https://old.test/self", "https://new.test/self"]);
    expect(mod.solarIpInsight.value?.source).toBe("new");
  });

  it("a swap clears an already-stored insight synchronously", async () => {
    // The generation gates stop RETIRED SCANS from writing; this pin is
    // about a snapshot that was already ACCEPTED. Without the setter's
    // clear, the stale snapshot would sit in its 10-minute TTL window and
    // answer the next non-forced probe without ever touching the new
    // registry — so this line is load-bearing on its own.
    mod.setSolarIpLookupSources([IPAPI]);
    vi.stubGlobal("fetch", lookupFetch());
    await mod.probeSolarIpInsight();
    expect(mod.solarIpInsight.value?.source).toBe("ipapi");
    expect(mod.solarIpProbeState.value).toBe("ok");
    expect(mod.solarIpInsightFresh()).toBe(true);

    mod.setSolarIpLookupSources([{ ...IPAPI, id: "next", url: "https://next.test/self" }]);
    // MUT: the swap must clear the stored snapshot synchronously — the TTL
    // window must not answer for sources that no longer exist.
    expect(mod.solarIpInsight.value).toBeNull();
    expect(mod.solarIpProbeState.value).toBe("idle");
    expect(mod.solarIpInsightFresh()).toBe(false);
  });

  it("a geo resolution joining a probe's scan writes nothing after a swap", async () => {
    // HONEST SCOPE (review-verified): the failure this title describes — a
    // joined scan's retired data passing a freshly captured gate — is NOT
    // reachable through any public path. A swap nulls the in-flight slots
    // (a post-swap caller starts a fresh scan over the new registry), and
    // the scan's own era gates every write; reintroducing caller-side
    // capture stays green through public paths. This pin therefore
    // DOCUMENTS the era-travel invariant (the outcome carries the
    // generation it read) on the join interleaving; it is not an
    // independent defense line — the defense is the scan-generation gate,
    // pinned separately.
    let releaseOld!: () => void;
    const gated = new Promise<unknown>((resolve) => {
      releaseOld = () => resolve({ ...LOOKUP_BODY });
    });
    mod.setSolarIpLookupSources([{ ...IPAPI, url: "https://old.test/self" }]);
    const fetchMock = routedFetch({
      "https://old.test/self": () => gated,
      "https://new.test/self": { ...LOOKUP_BODY, latitude: -33.87, longitude: 151.21 },
    });
    vi.stubGlobal("fetch", fetchMock);

    const probePromise = mod.probeSolarIpInsight(); // starts the scan (old registry)
    mod.setSolarLocationStrategy("ip");
    const geoPromise = mod.getGeolocation();
    // Flush the await chain so the geo leg reaches the ip stage BEFORE the
    // swap (otherwise it starts a fresh post-swap scan — a different
    // scenario than the join this pin exercises). The condition waits for
    // the probe's fetch to have fired; the exact join moment is not
    // externally observable, and the scan pointer exists before the fetch,
    // so this bounds the wait rather than proving the join.
    for (let i = 0; i < 50 && fetchMock.mock.calls.length < 1; i += 1) {
      await Promise.resolve();
    }
    await Promise.resolve();
    await Promise.resolve();
    mod.setSolarIpLookupSources([{ ...IPAPI, id: "new", url: "https://new.test/self" }]);
    releaseOld();
    await probePromise;
    const geo = await geoPromise;
    // MUT: the joined scan's retired data must not land anywhere.
    expect(mod.solarIpInsight.value).toBeNull();
    expect(mod.solarIpProbeState.value).toBe("idle");
    expect(geo.lat).toBe(mod.DEFAULT_GEO_LOCATION.lat);
    expect(geo.lng).toBeCloseTo(-new Date().getTimezoneOffset() / 4);

    // The next resolution reads the NEW registry.
    const next = await mod.getGeolocation();
    expect(next).toEqual({ lat: -33.87, lng: 151.21 });
    expect(mod.solarIpInsight.value?.source).toBe("new");
  });

  it("a failed scan settling after a swap does not brand the dialog as failed", async () => {
    // The dual-writer guard: the swap reset the probe state to "idle"; the
    // abandoned scan's failure must not overwrite that.
    let releaseOld!: () => void;
    const gated = new Promise<unknown>((resolve) => {
      releaseOld = () => resolve({ ok: false, status: 500 });
    });
    mod.setSolarIpLookupSources([{ ...IPAPI, url: "https://old.test/self" }]);
    const fetchMock = routedFetch({ "https://old.test/self": () => gated });
    vi.stubGlobal("fetch", fetchMock);

    const pending = mod.probeSolarIpInsight();
    mod.setSolarIpLookupSources([{ ...IPAPI, id: "new", url: "https://new.test/self" }]);
    releaseOld();
    await pending;
    expect(mod.solarIpProbeState.value).toBe("idle");
    expect(mod.solarIpInsight.value).toBeNull();
  });

  it("a geo resolution racing a swap falls to the estimate, then re-resolves from the new registry", async () => {
    // The geo leg obeys the same generation: its stale scan writes nothing
    // and lands on the (unpinned) timezone estimate; the next resolution
    // reads the new registry.
    mod.setSolarLocationStrategy("ip");
    let releaseOld!: () => void;
    const gated = new Promise<unknown>((resolve) => {
      releaseOld = () => resolve({
        ip: "203.0.113.9",
        latitude: 10.5,
        longitude: 20.25,
        country: "Oldland",
      });
    });
    mod.setSolarIpLookupSources([{ id: "old", url: "https://old.test/self" }]);
    const fetchMock = routedFetch({
      "https://old.test/self": () => gated,
      "https://new.test/self": {
        ip: "203.0.113.10",
        latitude: -33.87,
        longitude: 151.21,
        country: "Newland",
      },
    });
    vi.stubGlobal("fetch", fetchMock);

    const pending = mod.getGeolocation();
    // Flush the await chain until the old scan has actually STARTED (the
    // fetch fired): the resolution walks provider → permission → ip leg in
    // microtasks, and a synchronous swap would otherwise beat the scan and
    // make the "race" test the new registry instead.
    for (let i = 0; i < 50 && fetchMock.mock.calls.length === 0; i += 1) {
      await Promise.resolve();
    }
    expect(fetchMock.mock.calls.length).toBe(1);
    mod.setSolarIpLookupSources([{ id: "new", url: "https://new.test/self" }]);
    releaseOld();
    const first = await pending;
    expect(first.lat).toBe(mod.DEFAULT_GEO_LOCATION.lat);
    expect(first.lng).toBeCloseTo(-new Date().getTimezoneOffset() / 4);
    expect(mod.solarIpInsight.value).toBeNull();

    const second = await mod.getGeolocation();
    expect(second).toEqual({ lat: -33.87, lng: 151.21 });
    expect(mod.solarIpInsight.value?.source).toBe("new");
  });

  it("a numeric ASN must be a positive safe integer — junk magnitudes yield no row", async () => {
    // MUT:asn-safe-integer-relaxed — widening the guard back to isFinite
    // turns the assertions below red (review-verified mutation).
    // P1-S2: `String(Math.trunc(1e24))` printed "AS1.2345678901234569e+23"
    // and MAX_SAFE_INTEGER+10 silently corrupted digits. Master's string
    // arm never had this path; the number arm brought it, so it carries
    // the guard.
    mod.setSolarIpLookupSources([{ id: "cele", url: "https://cele.test/self" }]);
    vi.stubGlobal("fetch", routedFetch({
      "https://cele.test/self": {
        ip: "203.0.113.11",
        latitude: 10.5,
        longitude: 20.25,
        asn: Number.MAX_SAFE_INTEGER + 10,
      },
    }));
    await mod.probeSolarIpInsight();
    expect(mod.solarIpInsight.value?.asn).toBeUndefined();

    await mod.probeSolarIpInsight(true);
    expect(mod.solarIpInsight.value?.asn).toBeUndefined();

    mod.setSolarIpLookupSources([{ id: "cele2", url: "https://cele2.test/self" }]);
    vi.stubGlobal("fetch", routedFetch({
      "https://cele2.test/self": { ip: "203.0.113.12", latitude: 10.5, longitude: 20.25, asn: 4134 },
    }));
    await mod.probeSolarIpInsight(true);
    expect(mod.solarIpInsight.value?.asn).toBe("AS4134");
  });

  it("an unresolvable region code yields no row — the 'Unknown Region' artifact is not a name", async () => {
    // MUT:region-fallback-suppression-removed — deleting the unknownRegionName
    // probe turns the assertions below red (review-verified mutation).
    // P1-S2: Intl.DisplayNames answers unknown codes with a localized
    // fallback STRING ("Unknown Region"), not an exception, so the catch
    // never fired and the readout rendered the artifact as a country.
    // Probed against "ZZ" and suppressed; user-assigned "XX" resolves to
    // its own code, which is equally not a name.
    mod.setSolarIpLookupSources([{ id: "cele", url: "https://cele.test/self" }]);
    vi.stubGlobal("fetch", routedFetch({
      "https://cele.test/self": {
        ip: "203.0.113.13",
        latitude: 10.5,
        longitude: 20.25,
        country: "ZZ",
      },
    }));
    await mod.probeSolarIpInsight();
    expect(mod.solarIpInsight.value?.countryName).toBeUndefined();

    mod.setSolarIpLookupSources([{ id: "cele2", url: "https://cele2.test/self" }]);
    vi.stubGlobal("fetch", routedFetch({
      "https://cele2.test/self": {
        ip: "203.0.113.14",
        latitude: 10.5,
        longitude: 20.25,
        country: "XX",
      },
    }));
    await mod.probeSolarIpInsight(true);
    expect(mod.solarIpInsight.value?.countryName).toBeUndefined();

    // A REAL code upgrades to the UI locale's display name (the vitest
    // runtime defaults to en → "China"); a Chinese-named service string
    // would pass through untouched instead.
    mod.setSolarIpLookupSources([{ id: "cele3", url: "https://cele3.test/self" }]);
    vi.stubGlobal("fetch", routedFetch({
      "https://cele3.test/self": {
        ip: "203.0.113.15",
        latitude: 10.5,
        longitude: 20.25,
        country: "CN",
      },
    }));
    await mod.probeSolarIpInsight(true);
    expect(mod.solarIpInsight.value?.countryName).not.toBe("CN");
  });

  it("only absolute http(s) URLs are registered", async () => {
    // MUT:url-protocol-gate-dropped — deleting isFetchableLookupUrl turns
    // the ids assertion below red (review-verified mutation).
    // Host config, not user input — but a `javascript:` or relative entry
    // is a deployment mistake that must never reach fetch.
    mod.setSolarIpLookupSources([
      { id: "bad1", url: "javascript:alert(1)" },
      { id: "bad2", url: "/relative/path" },
      { id: "bad3", url: "ftp://old.test/self" },
      { id: "good", url: "https://good.test/self" },
    ]);
    expect(mod.solarIpLookupSourceIds()).toEqual(["good"]);
  });

  it("an unknown shape falls back to celestia and still parses a celestia body", async () => {
    // One pin per layer, and the layers are not both observable at once:
    //  - drop the SETTER's normalization alone (shape stays "nonsense") →
    //    parseLookupBody rejects it and this pin goes red;
    //  - drop the PARSER guard alone → the setter has already normalized,
    //    so behavior is unchanged (that layer is unreachable through any
    //    public path, which is why the parameter is typed `unknown` to
    //    make the guard independently meaningful);
    //  - drop BOTH → an unnormalized shape degrades into the celestia-ish
    //    ternaries and the body parses exactly as it does here, so NO
    //    public-path pin can distinguish it (review mutation 4b). The
    //    pair is defence-in-depth, not two separately pinned layers.
    const smuggled = {
      id: "x",
      url: "https://x.test/self",
      shape: "nonsense",
    } as unknown as SolarIpLookupSource;
    mod.setSolarIpLookupSources([smuggled]);
    vi.stubGlobal("fetch", routedFetch({
      "https://x.test/self": {
        ip: "203.0.113.16",
        latitude: 10.5,
        longitude: 20.25,
        country: "Celestia",
      },
    }));
    await mod.probeSolarIpInsight();
    expect(mod.solarIpProbeState.value).toBe("ok");
    expect(mod.solarIpInsight.value?.source).toBe("x");
    expect(mod.solarIpInsight.value?.countryName).toBe("Celestia");
  });
});
