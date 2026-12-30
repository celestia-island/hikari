import { afterEach, describe, expect, it } from "vitest";

import {
  CONTENT_GUTTER_LEGACY_STORAGE_KEY,
  CONTENT_GUTTER_STORAGE_KEY,
  clampGutter,
  defaultContentPadding,
  formulaGutterPx,
  maxGutterPx,
  parseLegacyManualGutters,
  parseManualGutters,
  readManualGutters,
  writeManualGutters,
} from "./contentGutter";

describe("defaultContentPadding", () => {
  it("authors the responsive shell from the two gutter variables", () => {
    expect(defaultContentPadding(false, true)).toBe(
      "1.5rem var(--s-content-gutter-r, clamp(16px, 4vw, 128px)) 1.5rem var(--s-content-gutter-l, clamp(16px, 4vw, 128px))",
    );
    // The bleed opt-in only bites below the breakpoint.
    // Desktop is never affected by the bleed opt-in. comment-gate-ok: the following toBe is the assertion itself, and MUT:gutter-live-reclamp pins the commit twin.
    // comment-gate-ok: the toBe immediately below is the assertion itself.
    expect(defaultContentPadding(true, true)).toBe(
      "1.5rem var(--s-content-gutter-r, clamp(16px, 4vw, 128px)) 1.5rem var(--s-content-gutter-l, clamp(16px, 4vw, 128px))",
    );
  });

  it("a bleeding canvas page below the breakpoint loses the side gutters entirely", () => {
    expect(defaultContentPadding(true, false)).toBe("1.5rem 0px 1.5rem");
    // An ordinary page keeps the formula's 16px floor on phones.
    expect(defaultContentPadding(false, false)).toBe(
      "1.5rem var(--s-content-gutter-r, clamp(16px, 4vw, 128px)) 1.5rem var(--s-content-gutter-l, clamp(16px, 4vw, 128px))",
    );
  });
});

describe("clampGutter", () => {
  it("floors at 16px whatever the sample says", () => {
    expect(clampGutter(0, 1920)).toBe(16);
    expect(clampGutter(-40, 2560)).toBe(16);
  });

  it("caps at min(128px, 10vw) — the share first, then the absolute", () => {
    // 10vw of 4000 is 400: the absolute 128 caps. 10vw of 800 is 80: the
    // share caps below 128.
    expect(clampGutter(500, 4000)).toBe(128);
    expect(clampGutter(500, 800)).toBe(80);
    expect(clampGutter(200, 200)).toBe(20);
  });

  it("never lets a tiny window produce a negative band", () => {
    expect(maxGutterPx(100)).toBe(16);
    expect(clampGutter(64, 100)).toBe(16);
  });

  it("keeps whole px", () => {
    expect(clampGutter(57.6, 1440)).toBe(58);
  });

  it("clamps a non-finite sample to the live ceiling band", () => {
    expect(clampGutter(Number.NaN, 1000)).toBe(100);
    expect(clampGutter(Number.POSITIVE_INFINITY, 1000)).toBe(100);
  });
});

describe("formulaGutterPx", () => {
  it("is 4vw clamped into the live band", () => {
    expect(formulaGutterPx(1920)).toBe(clampGutter(76.8, 1920));
    expect(formulaGutterPx(400)).toBe(16); // a phone reads the floor
    expect(formulaGutterPx(4000)).toBe(128); // a wall screen reads the ceiling
  });
});

describe("manual gutters storage", () => {
  afterEach(() => {
    localStorage.clear();
  });

  it("pins the cross-version storage key literals — the migration contract", () => {
    // The v2/v1 keys are a CROSS-VERSION contract with already-released
    // 0.55.648 devices: a constant rename (e.g. legacy → …:v0) would keep
    // every constant-mediated test green while the migration of real
    // on-disk payloads silently dies. The literals are the pin.
    expect(CONTENT_GUTTER_STORAGE_KEY).toBe("hikari:face-shell.content-gutters:v2"); // MUT:gutter-storage-key-v2
    expect(CONTENT_GUTTER_LEGACY_STORAGE_KEY).toBe("hikari:face-shell.content-gutters:v1"); // MUT:gutter-storage-key-v1
  });

  it("round-trips the one shared width", () => {
    writeManualGutters({ width: 72 });
    expect(readManualGutters()).toEqual({ width: 72 });
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBe(JSON.stringify({ width: 72 }));
  });

  it("an absent width removes the key instead of storing a degenerate payload", () => {
    writeManualGutters({ width: 48 });
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).not.toBeNull();
    writeManualGutters({});
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBeNull();
  });

  it("migrates a legacy left-only payload into the shared width and clears v1", () => {
    localStorage.setItem(CONTENT_GUTTER_LEGACY_STORAGE_KEY, JSON.stringify({ left: 64 }));
    expect(readManualGutters()).toEqual({ width: 64 });
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBe(JSON.stringify({ width: 64 }));
    expect(localStorage.getItem(CONTENT_GUTTER_LEGACY_STORAGE_KEY)).toBeNull();
  });

  it("migrates a legacy right-only payload into the shared width", () => {
    localStorage.setItem(CONTENT_GUTTER_LEGACY_STORAGE_KEY, JSON.stringify({ right: 80 }));
    expect(readManualGutters()).toEqual({ width: 80 });
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBe(JSON.stringify({ width: 80 }));
    expect(localStorage.getItem(CONTENT_GUTTER_LEGACY_STORAGE_KEY)).toBeNull();
  });

  it("collapses a legacy two-sided payload deterministically with left priority", () => {
    localStorage.setItem(CONTENT_GUTTER_LEGACY_STORAGE_KEY, JSON.stringify({ left: 40, right: 96 }));
    expect(parseLegacyManualGutters(JSON.stringify({ left: 40, right: 96 }))).toEqual({ width: 40 });
    expect(readManualGutters()).toEqual({ width: 40 });
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBe(JSON.stringify({ width: 40 }));
  });

  it("drops an invalid legacy payload instead of pinning a broken width", () => {
    localStorage.setItem(CONTENT_GUTTER_LEGACY_STORAGE_KEY, JSON.stringify({ left: "64" }));
    expect(parseLegacyManualGutters(JSON.stringify({ left: "64" }))).toEqual({});
    expect(readManualGutters()).toEqual({});
    expect(localStorage.getItem(CONTENT_GUTTER_LEGACY_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBeNull();
  });

  it("a valid shared width wins and clears a stale legacy payload", () => {
    localStorage.setItem(CONTENT_GUTTER_STORAGE_KEY, JSON.stringify({ width: 72 }));
    localStorage.setItem(CONTENT_GUTTER_LEGACY_STORAGE_KEY, JSON.stringify({ left: 40 }));
    expect(readManualGutters()).toEqual({ width: 72 });
    expect(localStorage.getItem(CONTENT_GUTTER_LEGACY_STORAGE_KEY)).toBeNull();
  });

  it("every write clears the legacy payload, resets included", () => {
    localStorage.setItem(CONTENT_GUTTER_LEGACY_STORAGE_KEY, JSON.stringify({ left: 40 }));
    writeManualGutters({ width: 88 });
    expect(localStorage.getItem(CONTENT_GUTTER_LEGACY_STORAGE_KEY)).toBeNull();
    localStorage.setItem(CONTENT_GUTTER_LEGACY_STORAGE_KEY, JSON.stringify({ left: 40 }));
    writeManualGutters({});
    expect(localStorage.getItem(CONTENT_GUTTER_LEGACY_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBeNull();
  });

  it("degrades corrupt or alien shared-width payloads to no manual value", () => {
    expect(parseManualGutters(null)).toEqual({});
    expect(parseManualGutters("")).toEqual({});
    expect(parseManualGutters("not json")).toEqual({});
    expect(parseManualGutters("42")).toEqual({});
    expect(parseManualGutters('["width"]')).toEqual({});
    expect(parseManualGutters('{"width":"64"}')).toEqual({});
    expect(parseManualGutters('{"width":null}')).toEqual({});
    expect(parseManualGutters('{"top":64}')).toEqual({});
    // The retired per-side shape is not a v2 payload.
    expect(parseManualGutters('{"left":64}')).toEqual({});
    expect(parseManualGutters('{"right":64}')).toEqual({});
  });

  it("drops stored widths outside the sanity band instead of clamping them silently", () => {
    expect(parseManualGutters('{"width":0}')).toEqual({});
    expect(parseManualGutters('{"width":9999}')).toEqual({});
    expect(parseManualGutters('{"width":-3}')).toEqual({});
    expect(parseManualGutters('{"width":655}')).toEqual({});
    // In-band values pass through and are clamped live-by-viewport by the
    // shell, so a value saved on a wide screen shrinks on a laptop.
    expect(parseManualGutters('{"width":200}')).toEqual({ width: 200 });
  });
});
