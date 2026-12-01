/**
 * The globe base map is public API (the HkAddTile barrel-guard shape,
 * closing the same #1222 defect class: the component's own tests reach
 * the module directly, so deleting the export lines from index.ts kept
 * the ENTIRE suite green while only an external consumer would notice —
 * PR #1674's mutation M4 did exactly that and nothing went red).
 *
 * A host building marker content on HkBoard3D (ayane's traffic globe is
 * the first) must reuse THE shared map and THE shared lat/lng
 * conversion, not ship its own world image or its own projection — so
 * the four names are load-bearing API surface and this file fails if
 * any of them leaves the barrel.
 *
 * This file deliberately does NOT mock "@celestia-island/hikari": the
 * package's self-reference resolves to the very same src/index.ts
 * module as "../index".
 */
import { describe, expect, it } from "vitest";

import * as barrel from "../index";

import {
  SOLAR_GLOBE_MAP_HEIGHT,
  SOLAR_GLOBE_MAP_WIDTH,
  globePointAt,
  solarGlobeMapDataUrl,
} from "./solarGlobeMap";

describe("the globe base-map barrel contract", () => {
  it("hands out the identical conversion and map sources", () => {
    expect(barrel.globePointAt, "globePointAt must be re-exported").toBe(globePointAt);
    expect(barrel.solarGlobeMapDataUrl, "solarGlobeMapDataUrl must be re-exported").toBe(
      solarGlobeMapDataUrl,
    );
  });

  it("hands out the raster constants the map rasterizes into", () => {
    expect(barrel.SOLAR_GLOBE_MAP_WIDTH).toBe(SOLAR_GLOBE_MAP_WIDTH);
    expect(barrel.SOLAR_GLOBE_MAP_HEIGHT).toBe(SOLAR_GLOBE_MAP_HEIGHT);
  });

  it("keeps the conversion's behavior through the barrel (azimuth pinned)", () => {
    // Not just identity — the export must BE the function, and the
    // function must still face longitude 0 at azimuth +90°.
    const [x, , z] = barrel.globePointAt(0, 0, 1);
    const az = (Math.atan2(x, z) * 180) / Math.PI;
    expect(((az % 360) + 360) % 360).toBeCloseTo(90, 6);
  });
});
