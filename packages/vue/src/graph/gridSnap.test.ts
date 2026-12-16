// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.
/**
 * gridSnap.test.ts — the landing rule for a dragged node on a grid.
 *
 * Every number here is hand-derived from one sentence: the landing point is
 * the nearest multiple of the grid size (`Math.round`, so a tie goes to the
 * greater coordinate). The board calls this same function from its drag, so a
 * wrong rounding rule fails here before it can hide behind a pointer event.
 *
 * The `MUT:` ids name the rows of the PR's mutation table — each one is a
 * source edit that must turn a NAMED test below red.
 */

import { describe, expect, it } from "vitest";

import { snapGridAxis, snapGridPoint } from "./gridSnap";
import type { GridPoint } from "./gridSnap";

describe("snapGridAxis — the lattice", () => {
  it("rounds a value to the nearest lattice line of the grid size", () => {
    expect(snapGridAxis(0, 24)).toBe(0);
    expect(snapGridAxis(11, 24)).toBe(0);
    expect(snapGridAxis(13, 24)).toBe(24);
    expect(snapGridAxis(37, 24)).toBe(48);
    expect(snapGridAxis(48, 24)).toBe(48);
  });

  it("sends a value exactly halfway between two lattice lines to the greater one", () => {
    // MUT:grid-snap-tie — swapping `Math.round` for `Math.floor` reds this
    // test on the first case (12 is a tie, and floor sends it to 0). It also
    // reds the off-line lattice case above (`13` → 0, `37` → 24) and the
    // negative-axis case, because floor is a direction, not only a tie rule;
    // the tie is what THIS test adds to that list.
    expect(snapGridAxis(12, 24)).toBe(24);
    expect(snapGridAxis(36, 24)).toBe(48);
    expect(snapGridAxis(-12, 24)).toBe(0);
  });

  it("mirrors the positive-axis landing on negative coordinates", () => {
    expect(snapGridAxis(-11, 24)).toBe(0);
    expect(snapGridAxis(-13, 24)).toBe(-24);
    expect(snapGridAxis(-37, 24)).toBe(-48);
  });

  it("answers plain zero for a snapped origin instead of negative zero", () => {
    // MUT:grid-snap-negative-zero — dropping the zero normalisation leaves
    // `-0` on the SNAPPED path: `Math.round(-1 / 24)` is `-0`, and `-0 * 24`
    // stays `-0`. The fallbacks are checked separately below, because
    // `Math.round` mints a `-0` of its own there.
    expect(Object.is(snapGridAxis(-1, 24), 0)).toBe(true);
    expect(Object.is(snapGridAxis(-1, 24), -0)).toBe(false);
    expect(Object.is(snapGridPoint({ x: -1, y: 0 }, 24).x, 0)).toBe(true);
    // MUT:grid-snap-negative-zero-fallback — the same normalisation on the
    // exit that never reaches the lattice: an unusable size. All three arms
    // are unusable ones (`0`, `NaN`, and a subnormal below the floor), and
    // each answers `Math.round(-0.4)` = `-0` without the normalisation. The
    // product-overflow exit is normalised too, but it cannot be reached with
    // a value that rounds to zero (`|value| >= EPSILON * MAX_VALUE`), so it
    // is a defensive guard and no arm here claims to cover it.
    for (const gridSize of [0, Number.NaN, 1e-320]) {
      expect(Object.is(snapGridAxis(-0.4, gridSize), 0)).toBe(true);
      expect(Object.is(snapGridAxis(-0.4, gridSize), -0)).toBe(false);
    }
    // A small negative value on the lattice path is the same story.
    expect(Object.is(snapGridAxis(-0.2, 24), 0)).toBe(true);
  });

  it("falls back to whole units when the grid size is not a spacing", () => {
    // MUT:grid-snap-unusable-size — the PR's table row for this id makes the
    // guard's FALLBACK return the input unchanged (`Math.round(value)` →
    // `value`), so `10.4` comes back as `10.4` instead of `10`. That is the
    // one mutation this anchor names and the one the table records.
    for (const gridSize of [0, -24, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(snapGridAxis(10.4, gridSize)).toBe(10);
      expect(snapGridAxis(10.6, gridSize)).toBe(11);
      expect(snapGridAxis(-10.6, gridSize)).toBe(-11);
    }
  });

  it("refuses a spacing below the floor even where it would not overflow", () => {
    // MUT:grid-snap-floor-policy — the floor is a POLICY line, not a
    // representability one. `1 / (EPSILON / 2)` is a finite `9.01e15`, so
    // without the floor this arm would get `10.6` back — a fraction of a
    // unit reported as a snapped point — and `1e-100` / `1e-300` the same
    // `10.6`. There is no single overflow threshold to compare the floor
    // against: the line is `|value| / Number.MAX_VALUE` and MOVES with the
    // coordinate, so `1 / Number.MAX_VALUE` ≈ `5.56e-309` describes only the
    // unit-sized arms below (`1` / `-1`), while the `10.6` arm's line sits
    // about 10.6x higher. The floor rejects the whole range regardless,
    // which is what keeps the answer a multiple of the spacing it names.
    const subEpsilon = [Number.EPSILON / 2, 1e-100, 1e-300];
    for (const gridSize of subEpsilon) {
      expect(Number.isFinite(1 / gridSize)).toBe(true);
      expect(Number.isFinite(gridSize) && gridSize > 0).toBe(true);
      expect(snapGridAxis(10.6, gridSize)).toBe(11);
      expect(snapGridAxis(1, gridSize)).toBe(1);
    }
    // A subnormal spacing is below the floor as well, and its quotient DOES
    // overflow — `1 / 1e-320` is `Infinity`. Both guards answer here (the
    // floor rejects the size, the product re-check rejects the overflow), so
    // this arm holds whichever one a later edit removes.
    for (const gridSize of [1e-320, Number.MIN_VALUE]) {
      expect(Number.isFinite(1 / gridSize)).toBe(false);
      expect(snapGridAxis(1, gridSize)).toBe(1);
      expect(snapGridAxis(-1, gridSize)).toBe(-1);
    }
    // The bound is INCLUSIVE, so the floor itself is still USABLE — and there
    // the product rounds straight back onto the raw value (`10.6` in, `10.6`
    // out, the same double). The degeneracy the floor nominally guards
    // against therefore begins AT the floor and continues above it (at
    // `1e-15` as well); what the floor rejects is only the band BELOW
    // `EPSILON`. Pinning both halves keeps a later retune honest.
    expect(snapGridAxis(10.6, Number.EPSILON)).toBe(10.6);
    expect(Object.is(snapGridAxis(10.6, Number.EPSILON), 10.6)).toBe(true);
    expect(snapGridAxis(10.6, 1e-15)).toBe(10.6);
    // The overflow threshold really is far below the floor.
    expect(Number.isFinite(1 / Number.MAX_VALUE)).toBe(true);
    expect(1 / Number.MAX_VALUE).toBeLessThan(Number.EPSILON);
  });

  it("keeps a coordinate's raw value across the decaying band above the floor", () => {
    // Why this is pinned: four review rounds carried a wrong shape for this
    // set — "a band reaching 5.5e-14", then "a SPARSE set", then the
    // equivalence "kept iff `10.6 / gridSize` is an integer". All three are
    // wrong; the last one in BOTH directions. There is no closed form: the
    // product usually returns the input near the floor and then thins out by
    // ~half per binade, and individual pairs go either way. So the arms below
    // pin the SHAPE (dense at the floor, not a discrete set) and the LAST arm
    // pins the counter-example that kills the quotient rule outright.
    // MUT:grid-snap-degenerate-band-misstated — TABLE ROW 9 is mutation ③:
    // raising the floor from `>= EPSILON` to `>= 1e-9`, so every size in the
    // decaying band falls to the whole-unit branch. That reds this test's
    // TRUE arms (and `refuses a spacing below the floor`). A different wrong
    // edit — `return value` for sizes below 1e-9 — reds only the FALSE arms
    // and is NOT what the table records.
    expect(Object.is(snapGridAxis(10.6, 2.2204460492503136e-16), 10.6)).toBe(true);
    expect(Object.is(snapGridAxis(10.6, 1.01 * Number.EPSILON), 10.6)).toBe(false);
    expect(Object.is(snapGridAxis(10.6, 5e-14), 10.6)).toBe(true);
    expect(Object.is(snapGridAxis(10.6, 5.5e-14), 10.6)).toBe(false);
    expect(Object.is(snapGridAxis(10.6, 6e-14), 10.6)).toBe(false);
    expect(Object.is(snapGridAxis(10.6, 1e-13), 10.6)).toBe(true);
    // The counter-example that kills "kept iff the quotient is an integer":
    // here `10.6 / g` is EXACTLY `10600000005` (`Number.isInteger` true) and
    // the product still lands one ulp low. The reverse direction exists too
    // (`g = 3.182221329947849e-13` keeps `10.6` with a fractional quotient),
    // which is why no closed form is claimed.
    // MUT:grid-snap-quotient-rule-nonsense — reintroducing a quotient test
    // (`if (Number.isInteger(value / gridSize)) return value;`) makes the
    // first arm below false while leaving the second unchanged.
    expect(Number.isInteger(10.6 / 9.999999995283018e-10)).toBe(true);
    expect(snapGridAxis(10.6, 9.999999995283018e-10)).toBe(10.599999999999998);
    expect(Number.isInteger(10.6 / 3.182221329947849e-13)).toBe(false);
    expect(Object.is(snapGridAxis(10.6, 3.182221329947849e-13), 10.6)).toBe(true);
  });

  it("lands a value whose quotient or product overflows on whole units", () => {
    // MUT:grid-snap-overflow — the re-check catches two shapes, and the
    // second one shows why the overflow line is NOT a fixed spacing: a value
    // can overflow the QUOTIENT against a size the floor accepts.
    // `Number.MAX_VALUE / 24` is finite and its product is not; `1e300 / 1e-9`
    // is already `Infinity` while `1e-9` is a usable size. Without the
    // re-check both answer `Infinity` instead of a coordinate.
    expect(Number.isFinite(Number.MAX_VALUE / 24)).toBe(true);
    expect(Number.isFinite(Math.round(Number.MAX_VALUE / 24) * 24)).toBe(false);
    expect(snapGridAxis(Number.MAX_VALUE, 24)).toBe(Number.MAX_VALUE);
    expect(Number.isFinite(snapGridAxis(Number.MAX_VALUE, 24))).toBe(true);
    expect(snapGridAxis(-Number.MAX_VALUE, 24)).toBe(-Number.MAX_VALUE);
    // The quotient shape: a usable spacing against a huge coordinate.
    expect(1e-9).toBeGreaterThanOrEqual(Number.EPSILON);
    expect(1e300 / 1e-9).toBe(Number.POSITIVE_INFINITY);
    expect(snapGridAxis(1e300, 1e-9)).toBe(1e300);
    expect(Number.isFinite(snapGridAxis(1e300, 1e-9))).toBe(true);
  });

  it("passes a non-finite coordinate through unchanged", () => {
    // MUT:grid-snap-nonfinite-passthrough — this function is a lattice rule,
    // not an input validator: `Math.round(Infinity / 24) * 24` is `Infinity`
    // and the NaN case stays NaN. Inventing a finite answer here would hide an
    // upstream bug, so the passthrough is the contract and is pinned here.
    expect(snapGridAxis(Number.POSITIVE_INFINITY, 24)).toBe(Number.POSITIVE_INFINITY);
    expect(snapGridAxis(Number.NEGATIVE_INFINITY, 24)).toBe(Number.NEGATIVE_INFINITY);
    expect(Number.isNaN(snapGridAxis(Number.NaN, 24))).toBe(true);
    // The same holds through the unusable-size fallback.
    expect(snapGridAxis(Number.POSITIVE_INFINITY, 0)).toBe(Number.POSITIVE_INFINITY);
    expect(Number.isNaN(snapGridAxis(Number.NaN, Number.NaN))).toBe(true);
  });

  it("answers the double nearest a fractional lattice point", () => {
    // MUT:grid-snap-fractional-double — the landing is a DOUBLE nearest the
    // lattice point, not the exact rational: `Math.round(10.6 / 0.1) * 0.1`
    // is `10.600000000000001` on this platform.
    expect(snapGridAxis(10.6, 0.1)).toBe(10.600000000000001);
    expect(snapGridAxis(10.6, 0.1)).not.toBe(10.6);
  });

  it("honours a fractional grid size as given", () => {
    expect(snapGridAxis(8, 5.5)).toBe(5.5);
    expect(snapGridAxis(9, 5.5)).toBe(11);
    expect(snapGridAxis(-6, 2.5)).toBe(-5);
  });
});

describe("snapGridPoint — both axes", () => {
  it("snaps each axis independently", () => {
    expect(snapGridPoint({ x: 13, y: 48 }, 24)).toEqual({ x: 24, y: 48 });
    expect(snapGridPoint({ x: -25, y: 11 }, 24)).toEqual({ x: -24, y: 0 });
  });

  it("leaves the caller's point alone and answers a fresh one", () => {
    // MUT:grid-snap-input-untouched — writing the result back into the
    // argument (the shape a drag loop is tempted by) mutates the caller's
    // node object before the board has decided to keep the move.
    const point: GridPoint = { x: 13, y: -13 };
    const landed = snapGridPoint(point, 24);
    expect(point).toEqual({ x: 13, y: -13 });
    expect(landed).not.toBe(point);
  });

  it("reads the grid size on every call", () => {
    const point: GridPoint = { x: 13, y: 13 };
    expect(snapGridPoint(point, 24)).toEqual({ x: 24, y: 24 });
    expect(snapGridPoint(point, 10)).toEqual({ x: 10, y: 10 });
  });
});
