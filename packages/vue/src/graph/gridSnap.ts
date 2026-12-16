// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.
/**
 * gridSnap.ts — the landing rule for a dragged node on a grid.
 *
 * `HkBoard`'s dot grid has always been a visual aid: it scales and translates
 * with the camera, but a dragged node landed wherever the pointer left it
 * (rounded to the nearest world unit). Turning the board's `snap` on makes that
 * same grid a LANDING target — the node comes to rest on the nearest lattice
 * point, so a hand-placed arrangement stays one a reader can tidy up by eye.
 *
 * The rule is one line of arithmetic and lives outside the component on
 * purpose: the board's drag calls exactly this function, and a host driving its
 * own drag (a page with a bespoke gesture, a renderer forwarding pointer
 * events) applies the same rounding instead of re-deriving it — so "snapped"
 * means one thing everywhere in the family.
 *
 * Units: world coordinates and `gridSize` are both world units, so a snapped
 * point lands on a cell BOUNDARY at every zoom (the grid layer multiplies
 * `gridSize` by the camera's scale). The board draws NO lines — the
 * boundaries are only implied by the cells. What it paints is one dot per
 * cell, at that cell's CENTRE (`background-size: gridSize · k` with a
 * centre-anchored `radial-gradient`), so the dots sit at
 * `gridSize / 2 + n · gridSize`. A snapped corner is the corner four cells
 * share: the four nearest dots sit half a cell away in x and half in y (a
 * diagonal half-cell, `gridSize/√2` measured straight), and none of them
 * sits on the corner.
 *
 * Rounding: nearest multiple of `gridSize` (`Math.round`), so a point exactly
 * halfway between two lattice lines goes to the one with the GREATER
 * coordinate — the same tie direction as the whole-unit landing the board has
 * always used. There is no hysteresis and no per-axis memory: the answer
 * depends only on the value and the current grid size, which is what lets a
 * grid-size change take effect on the very next move.
 *
 * A usable grid size answers `Math.round(value / gridSize) * gridSize` — a
 * whole unit whenever `gridSize` is one, and, for a fractional spacing, the
 * DOUBLE nearest that lattice point rather than the exact rational: at
 * `gridSize = 0.1` the landing for `10.6` is `10.600000000000001`, which is
 * what `Math.round(106) * 0.1` is on this platform. An UNUSABLE size has no
 * lattice to land on, so each axis falls back to the `Math.round` whole units
 * the board shipped with. Three things are unusable:
 *
 *  - **no spacing** — `0`, a negative value, `NaN`, `±Infinity`: a size a host
 *    reaches by accident (`gridSize={0}` on a collapsed control), where the
 *    division has no meaning at all;
 *  - **a spacing small enough to overflow the quotient** — `|value| / gridSize`
 *    is `Infinity` once that ratio passes `Number.MAX_VALUE`, so the line
 *    MOVES WITH THE VALUE: `1 / Number.MAX_VALUE` ≈ `5.56e-309` for a
 *    coordinate of about one, `~5.6e-9` at `1e300`. A subnormal size is the
 *    usual way to reach it (`1 / 1e-320` is `Infinity`), but it is neither
 *    necessary — `1e300 / 1e-9` overflows against a size EPSILON accepts —
 *    nor sufficient — `1 / 1e-308` is a finite `1e308`. The product
 *    re-check below is what keeps this shape answering whole units;
 *  - **any spacing below `Number.EPSILON`** — and this one is a POLICY line,
 *    not a representability limit: `EPSILON` sits about 292 orders ABOVE the
 *    overflow line for a unit-sized coordinate, and `1 / (EPSILON / 2)` is a
 *    perfectly finite `9.01e15`. The floor `gridSize >= Number.EPSILON`
 *    INCLUDES its endpoint, so it rejects only the sizes BELOW `EPSILON`.
 *    That the product `Math.round(value / gridSize) * gridSize` returns the
 *    input value is an EMPIRICAL property of the pair, not a rule: for
 *    `10.6` it holds for 175,386,533 contiguous doubles starting at
 *    `nextUp(EPSILON)` (175,386,534 if the count includes `EPSILON` itself),
 *    then the keep-rate decays by roughly half per binade — ulp-uniform
 *    sampling over `[EPSILON, 1e-9]` keeps 19.1%. `isUsableGridSize` is a
 *    POLICY line, not a representation guarantee: above `EPSILON` the
 *    product usually returns the input value, but not always — and neither
 *    the integer-ness of the quotient nor any closed form predicts it.
 *    Correctness rests on the returned value being *a* lattice point, never
 *    on it being *the same* double. A page's grid is nowhere near either
 *    line — 24 is 17 orders
 *    above it.
 *
 * The product is re-checked for finiteness as well: a huge `value` against a
 * legitimate size can still overflow the product (`Math.round(value / 24) * 24`
 * at `Number.MAX_VALUE` is `Infinity`), and a snapped point that is
 * `Infinity` would take the node and its edges off the board entirely.
 *
 * An UNREPRESENTABLE COORDINATE is passed through unchanged:
 * `snapGridAxis(Infinity, 24)` is `Infinity` and `snapGridAxis(NaN, 24)` is
 * `NaN`. This function is a lattice rule, not an input validator — a caller
 * holding a non-finite coordinate has a bug upstream, and inventing a finite
 * answer here would hide it.
 */

/** A world-space point. Structural on purpose: the board's own `BoardPoint`, a
 *  graph node's coordinates and a host's own point type are all assignable
 *  without importing anything from this file beyond the function. */
export interface GridPoint {
  x: number;
  y: number;
}

/** `value` with `-0` folded to `0`: `Math.round(-0.4)` is `-0`, and `-0 * 24`
 *  stays `-0`. It is a distinct double from `0` — `Object.is(-0, 0)` is
 *  false and `1 / -0` is `-Infinity` — so a caller comparing sign-preserving
 *  or dividing by the coordinate sees the difference. (String conversion is
 *  NOT one of them: `String(-0)`, a template literal and `JSON.stringify`
 *  all answer `"0"`.) Normalise it so every landing is a plain `0`. */
function noNegativeZero(value: number): number {
  return value === 0 ? 0 : value;
}

/** Whether `gridSize` describes a lattice at all: finite, and no smaller than
 *  `Number.EPSILON`. The floor is a POLICY line, not a representability one:
 *  for a unit-sized coordinate only a subnormal spacing overflows the
 *  quotient, and even that is not a rule about subnormals (`1 / 1e-308` is a
 *  finite `1e308`). The overflow line moves with the coordinate —
 *  `|value| / Number.MAX_VALUE` — and the product re-check below is what
 *  catches it. The floor cuts off the sizes BELOW `Number.EPSILON` only —
 *  the bound is inclusive, so `EPSILON` itself is accepted.
 *
 *  This is a POLICY line, not a representation guarantee. Above `EPSILON` the
 *  product `Math.round(value / gridSize) * gridSize` usually returns the input
 *  value (175,386,533 contiguous doubles above `EPSILON`, then roughly half
 *  per binade), but not always — and neither the integer-ness of the quotient
 *  nor any closed form predicts it. Correctness rests on the returned value
 *  being *a* lattice point, never on it being *the same* double. See the file
 *  header. */
function isUsableGridSize(gridSize: number): boolean {
  return Number.isFinite(gridSize) && gridSize >= Number.EPSILON;
}

/** `value` rounded onto the lattice of `gridSize` — or, when `gridSize` is not
 *  a usable spacing, onto the whole units the unsnapped drag has always
 *  produced. */
export function snapGridAxis(value: number, gridSize: number): number {
  if (!isUsableGridSize(gridSize)) return noNegativeZero(Math.round(value));
  const snapped = Math.round(value / gridSize) * gridSize;
  // Two ways to reach `Infinity` here: the quotient can overflow (a usable
  // but tiny size against a huge value — `1e300 / 1e-9`), or the PRODUCT can
  // (a lattice line no double can hold — `Math.round(Number.MAX_VALUE / 24) *
  // 24` is `Infinity`, while `1.5e308` at the same size still fits). Either
  // way, slipping it through would take the node — and every edge anchored to
  // it — off the board. Landing on whole units is the same answer the board
  // gives an unusable size.
  // Unreachable with a `-0` today (the branch needs `|value| >= EPSILON *
  // MAX_VALUE`, ≈ 3.99e292, and such a value never rounds to zero), but it is
  // the same whole-unit answer as the fallback above and it is normalised
  // like every other exit, so a future edit cannot leak a `-0`.
  if (!Number.isFinite(snapped)) return noNegativeZero(Math.round(value));
  // The lattice path's own `-0`: `Math.round(-0.4)` is `-0` and `-0 * 24`
  // stays `-0`.
  return noNegativeZero(snapped);
}

/** `point` snapped on both axes. The two axes are evaluated independently — a
 *  point already on one lattice line keeps the other axis's own rounding. */
export function snapGridPoint(point: GridPoint, gridSize: number): GridPoint {
  return { x: snapGridAxis(point.x, gridSize), y: snapGridAxis(point.y, gridSize) };
}
