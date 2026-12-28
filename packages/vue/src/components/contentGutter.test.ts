import { afterEach, describe, expect, it } from "vitest";

import {
  CONTENT_GUTTER_STORAGE_KEY,
  clampGutter,
  defaultContentPadding,
  formulaGutterPx,
  maxGutterPx,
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

  it("round-trips both sides", () => {
    writeManualGutters({ left: 48, right: 96 });
    expect(readManualGutters()).toEqual({ left: 48, right: 96 });
  });

  it("carries one side alone", () => {
    writeManualGutters({ left: 48 });
    expect(readManualGutters()).toEqual({ left: 48 });
  });

  it("an empty pair removes the key instead of storing a degenerate payload", () => {
    writeManualGutters({ left: 48 });
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).not.toBeNull();
    writeManualGutters({});
    expect(localStorage.getItem(CONTENT_GUTTER_STORAGE_KEY)).toBeNull();
  });

  it("degrades corrupt or alien payloads to no manual value", () => {
    expect(parseManualGutters(null)).toEqual({});
    expect(parseManualGutters("")).toEqual({});
    expect(parseManualGutters("not json")).toEqual({});
    expect(parseManualGutters("42")).toEqual({});
    expect(parseManualGutters('["left"]')).toEqual({});
    expect(parseManualGutters('{"left":"64"}')).toEqual({});
    expect(parseManualGutters('{"left":null}')).toEqual({});
    expect(parseManualGutters('{"top":64}')).toEqual({});
  });

  it("drops stored values outside the sanity band instead of clamping them silently", () => {
    expect(parseManualGutters('{"left":0}')).toEqual({});
    expect(parseManualGutters('{"left":9999}')).toEqual({});
    expect(parseManualGutters('{"right":-3}')).toEqual({});
    // In-band values pass through and are clamped live-by-viewport by the
    // shell, so a value saved on a wide screen shrinks on a laptop.
    expect(parseManualGutters('{"left":200}')).toEqual({ left: 200 });
  });
});
