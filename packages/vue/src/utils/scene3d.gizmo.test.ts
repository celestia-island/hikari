/* Navigation-gizmo kernels (the 3D minimap's view-controller mode): the
 * world axes projected into the camera's frame, the horizon roll, the
 * axis-view snaps and the hit test. Every number here is hand-derived —
 * no three import — because the kernels are what the Rust mirror ports
 * line for line. */

import { describe, expect, it } from "vitest";

import {
  clampGizmoFov,
  clampRollDeg,
  formatRollDeg,
  GIZMO_AXES,
  GIZMO_AXIS_TOLERANCE_RAD,
  GIZMO_BALL_RADIUS,
  GIZMO_CENTER_X,
  GIZMO_CENTER_Y,
  GIZMO_FOV_ARC_END_DEG,
  GIZMO_FOV_ARC_RADIUS,
  GIZMO_FOV_ARC_START_DEG,
  GIZMO_FOV_HIT_INNER_RADIUS,
  GIZMO_FOV_HIT_OUTER_RADIUS,
  GIZMO_FOV_MAX_DEG,
  GIZMO_FOV_MIN_DEG,
  GIZMO_ORBIT_PX,
  GIZMO_OUTER_RADIUS,
  GIZMO_RECEDE_DEPTH,
  GIZMO_ROLL_ARC,
  GIZMO_ROLL_MAX_DEG,
  GIZMO_ROLL_MIN_DEG,
  GIZMO_ROLL_TEXT_X,
  GIZMO_VIEWBOX_HEIGHT,
  GIZMO_VIEWBOX_WIDTH,
  gizmoAxisView,
  gizmoAxisReachable,
  gizmoBallPoint,
  gizmoDollyRequest,
  gizmoDrawOrder,
  gizmoFovArcHitPath,
  gizmoFovArcPath,
  gizmoFovArcPoint,
  gizmoFovFromPoint,
  gizmoFovKeyValue,
  gizmoFrame,
  gizmoHandles,
  gizmoHitTest,
  gizmoOrbitAngles,
  gizmoRollArcHitPath,
  gizmoRollArcPath,
  gizmoRollArcPoint,
  gizmoRollDeg,
  gizmoRollDelta,
  gizmoRollFraction,
  gizmoRollFromPoint,
  gizmoRollKeyValue,
  gizmoRolledUp,
  gizmoSeamRoll,
  gizmoSvgPoint,
  type GizmoAxis,
  type GizmoFrame,
  type GizmoHandle,
  wrapRollDeg,
} from "./scene3d";

const HALF_PI = Math.PI / 2;

function near(actual: number, expected: number, tolerance = 1e-9): void {
  expect(Math.abs(actual - expected)).toBeLessThan(tolerance);
}

function nearVec(actual: readonly number[], expected: readonly number[], tolerance = 1e-9): void {
  expect(actual).toHaveLength(expected.length);
  for (let i = 0; i < expected.length; i += 1) near(actual[i], expected[i], tolerance);
}

/** The pose the board mounts with the default props: looking down −Z,
 *  world-up on the screen's vertical. */
const FRONT: GizmoFrame = gizmoFrame([0, 0, -1], [0, 1, 0]);

describe("gizmoFrame", () => {
  it("is the identity screen frame for the default camera pose", () => {
    nearVec(FRONT.right, [1, 0, 0]);
    nearVec(FRONT.up, [0, 1, 0]);
    nearVec(FRONT.back, [0, 0, 1]);
  });

  it("projects the camera's up — a rolled up vector tilts the frame", () => {
    // Camera rolled 30° clockwise about the view axis: its up leans right.
    const rolled = gizmoFrame([0, 0, -1], [0.5, Math.cos(Math.PI / 6), 0]);
    nearVec(rolled.right, [Math.cos(Math.PI / 6), -0.5, 0]);
    nearVec(rolled.up, [0.5, Math.cos(Math.PI / 6), 0]);
    // Still an orthonormal right-handed frame (x × y = z, the viewer axis).
    const [r, u, b] = [rolled.right, rolled.up, rolled.back];
    near(r[0] * u[0] + r[1] * u[1] + r[2] * u[2], 0);
    near(r[1] * u[2] - r[2] * u[1], b[0]);
    near(r[2] * u[0] - r[0] * u[2], b[1]);
    near(r[0] * u[1] - r[1] * u[0], b[2]);
  });

  it("looks-down resolves deterministically when up is parallel to the view", () => {
    // Straight down (the topdown preset) with the world-up as up: the
    // cross product vanishes, so the fallbacks decide — screen-right is
    // +X and screen-up ends up pointing at −Z (world).
    const topdown = gizmoFrame([0, -1, 0], [0, 1, 0]);
    nearVec(topdown.right, [1, 0, 0]);
    nearVec(topdown.up, [0, 0, -1]);
    nearVec(topdown.back, [0, 1, 0]);
  });

  it("falls back to the default pose on junk instead of NaN", () => {
    const junk = gizmoFrame([Number.NaN, 0, 0], [0, 0, 0]);
    nearVec(junk.right, FRONT.right);
    nearVec(junk.up, FRONT.up);
    nearVec(junk.back, FRONT.back);
  });
});

describe("gizmoHandles", () => {
  it("lays the six ends out for the front view, in +X −X +Y −Y +Z −Z order", () => {
    const handles = gizmoHandles(FRONT);
    expect(handles.map((h) => `${h.sign > 0 ? "+" : "-"}${"XYZ"[h.axis]}`)).toEqual([
      "+X",
      "-X",
      "+Y",
      "-Y",
      "+Z",
      "-Z",
    ]);
    nearVec([handles[0].x, handles[0].y, handles[0].depth], [1, 0, 0]);
    nearVec([handles[1].x, handles[1].y, handles[1].depth], [-1, 0, 0]);
    nearVec([handles[2].x, handles[2].y, handles[2].depth], [0, 1, 0]);
    nearVec([handles[3].x, handles[3].y, handles[3].depth], [0, -1, 0]);
    // +Z points AT the viewer: dead centre, positive depth.
    nearVec([handles[4].x, handles[4].y, handles[4].depth], [0, 0, 1]);
    nearVec([handles[5].x, handles[5].y, handles[5].depth], [0, 0, -1]);
  });

  it("matches the hand-derived corner view (eye on the +X+Y+Z diagonal)", () => {
    const frame = gizmoFrame(
      [-1 / Math.sqrt(3), -1 / Math.sqrt(3), -1 / Math.sqrt(3)],
      [0, 1, 0],
    );
    const handles = gizmoHandles(frame);
    const inv = (n: number) => 1 / Math.sqrt(n);
    nearVec([handles[0].x, handles[0].y, handles[0].depth], [inv(2), -inv(6), inv(3)]);
    nearVec([handles[2].x, handles[2].y, handles[2].depth], [0, 2 * inv(6), inv(3)]);
    nearVec([handles[4].x, handles[4].y, handles[4].depth], [-inv(2), -inv(6), inv(3)]);
  });

  it("is an orthographic projection of an orthonormal triad", () => {
    for (const [forward, up] of [
      [[0, 0, -1], [0, 1, 0]],
      [[-0.4, -0.3, -0.87], [0.1, 0.98, 0.15]],
      [[0.2, -0.9, 0.39], [0.5, 0.5, 0.7]],
    ] as const) {
      const handles = gizmoHandles(gizmoFrame([...forward], [...up]));
      // Each end is a unit vector in the camera frame …
      for (const h of handles) near(h.x * h.x + h.y * h.y + h.depth * h.depth, 1);
      // … and the triad projects onto exactly two screen units of area.
      let screenSq = 0;
      for (const h of handles.filter((end) => end.sign > 0)) screenSq += h.x * h.x + h.y * h.y;
      near(screenSq, 2);
    }
  });
});

describe("gizmoDrawOrder", () => {
  it("paints the far ends first and keeps ties in index order", () => {
    const handles: GizmoHandle[] = [
      { axis: 0, sign: 1, x: 0, y: 0, depth: 0.2 },
      { axis: 1, sign: 1, x: 0, y: 0, depth: -0.5 },
      { axis: 2, sign: 1, x: 0, y: 0, depth: 0.9 },
      { axis: 0, sign: -1, x: 0, y: 0, depth: 0.2 },
    ];
    expect(gizmoDrawOrder(handles)).toEqual([1, 0, 3, 2]);
    expect(gizmoDrawOrder([])).toEqual([]);
  });
});

describe("horizon roll", () => {
  it("reads 0 for a level horizon and the camera's opposite for a roll", () => {
    near(gizmoRollDeg(FRONT), 0);
    // Camera rolled clockwise by 30°: the world leans the other way.
    near(
      gizmoRollDeg(gizmoFrame([0, 0, -1], [0.5, Math.cos(Math.PI / 6), 0])),
      -30,
    );
    near(
      gizmoRollDeg(gizmoFrame([0, 0, -1], [-0.5, Math.cos(Math.PI / 6), 0])),
      30,
    );
    near(gizmoRollDeg(gizmoFrame([0, 0, -1], [1, 0, 0])), -90, 1e-6);
  });

  it("is measured on screen, so the same roll reads the same from any azimuth", () => {
    // A camera looking along a diagonal, rolled 45°: the world-up still
    // sits 45° clockwise of the screen's vertical.
    const diagonal: [number, number, number] = [-Math.SQRT1_2, 0, -Math.SQRT1_2];
    near(gizmoRollDeg(gizmoFrame(diagonal, [0, 1, 0])), 0, 1e-6);
    near(gizmoRollDeg(gizmoFrame(diagonal, gizmoRolledUp([0, 1, 0], diagonal, 45))), 45, 1e-6);
  });

  it("wraps and clamps into the ladder", () => {
    expect(wrapRollDeg(190)).toBe(-170);
    expect(wrapRollDeg(-190)).toBe(170);
    expect(wrapRollDeg(180)).toBe(180);
    expect(wrapRollDeg(-180)).toBe(180);
    expect(wrapRollDeg(540)).toBe(180);
    expect(wrapRollDeg(0)).toBe(0);
    expect(wrapRollDeg(Number.NaN)).toBe(0);
    expect(clampRollDeg(200)).toBe(180);
    expect(clampRollDeg(-200)).toBe(-180);
    expect(clampRollDeg(12.5)).toBe(12.5);
    expect(clampRollDeg(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it("is a −180°…+180° ladder with whole-degree arithmetic", () => {
    expect(GIZMO_ROLL_MIN_DEG).toBe(-180);
    expect(GIZMO_ROLL_MAX_DEG).toBe(180);
    expect(gizmoRollFraction(0)).toBe(0.5);
    expect(gizmoRollFraction(-180)).toBe(0);
    expect(gizmoRollFraction(180)).toBe(1);
    expect(gizmoRollFraction(Number.NaN)).toBe(0.5);
  });

  it("places the roll arc mirrored to the FOV arc on the card's left", () => {
    // 330°→210°, walked clockwise through 270°: the foot is −180°, the
    // head +180°, and the two ends mirror the FOV arc's across the ball.
    expect(GIZMO_ROLL_ARC.startDeg).toBe(330);
    expect(GIZMO_ROLL_ARC.endDeg).toBe(210);
    expect(GIZMO_ROLL_ARC.radius).toBe(52);
    expect(GIZMO_ROLL_ARC.sweep).toBe(1);
    const half = 52 * Math.cos(Math.PI / 6);
    nearVec(gizmoRollArcPoint(0), [-26, half]);
    nearVec(gizmoRollArcPoint(0.5), [-52, 0]);
    nearVec(gizmoRollArcPoint(1), [-26, -half]);
    expect(gizmoRollArcPath(0)).toBe("");
    expect(gizmoRollArcPath(1)).toBe("M -26 45.03 A 52 52 0 0 1 -26 -45.03");
  });

  it("maps a pointer on the roll arc to whole degrees, saturating at the ends", () => {
    // MUT:roll-arc-pointer-direction — mid-arc is 0°, top +180°, bottom −180°.
    expect(gizmoRollFromPoint(-52, 0, 0)).toBe(0);
    expect(gizmoRollFromPoint(-26, -45.033, 0)).toBe(180);
    expect(gizmoRollFromPoint(-26, 45.033, 0)).toBe(-180);
    expect(gizmoRollFromPoint(52, -52, 0)).toBe(180);
    expect(gizmoRollFromPoint(0, -52, 0)).toBe(180);
    expect(gizmoRollFromPoint(0, 52, 0)).toBe(-180);
    expect(gizmoRollFromPoint(0, 0, 25)).toBe(25);
    expect(gizmoRollFromPoint(Number.NaN, 0, 25)).toBe(25);
  });

  it("takes the short way round between two rolls", () => {
    expect(gizmoRollDelta(10, 350)).toBe(-20);
    expect(gizmoRollDelta(170, -170)).toBe(20);
    expect(gizmoRollDelta(0, 0)).toBe(0);
    expect(gizmoRollDelta(0, 180)).toBe(180);
    expect(gizmoRollDelta(0, -180)).toBe(180);
  });

  it("keeps the readout's sign at the ±180° seam", () => {
    // +180 and −180 are one pose: the bar keeps whichever it last showed …
    expect(gizmoSeamRoll(180, 15)).toBe(180);
    expect(gizmoSeamRoll(-179.8, -165)).toBe(-180);
    expect(gizmoSeamRoll(179.96, -172)).toBe(-180);
    // … but never moves a roll that is not AT the seam (MUT:W7-seam-ignored) …
    expect(gizmoSeamRoll(-179.4, -172)).toBe(-179.4);
    expect(gizmoSeamRoll(150, -172)).toBe(150);
    expect(gizmoSeamRoll(-90, 90)).toBe(-90);
    // … and junk stays junk-free rather than becoming a plausible angle.
    expect(Number.isNaN(gizmoSeamRoll(Number.NaN, -172))).toBe(true);
  });

  it("formats whole degrees without a signed zero", () => {
    expect(formatRollDeg(0)).toBe("0°");
    expect(formatRollDeg(-0.4)).toBe("0°");
    expect(formatRollDeg(12.6)).toBe("13°");
    expect(formatRollDeg(-30)).toBe("-30°");
    expect(formatRollDeg(Number.NaN)).toBe("0°");
  });
});

describe("gizmoRolledUp", () => {
  const DEG = Math.PI / 180;

  it("rolls the up vector the way the ring marker is dragged", () => {
    nearVec(gizmoRolledUp([0, 1, 0], [0, 0, -1], 30), [-0.5, Math.cos(30 * DEG), 0]);
    nearVec(gizmoRolledUp([0, 1, 0], [0, 0, -1], -30), [0.5, Math.cos(30 * DEG), 0]);
  });

  it("round-trips through gizmoRollDeg", () => {
    for (const roll of [-135, -90, -30, 30, 90, 170]) {
      const up = gizmoRolledUp([0, 1, 0], [0, 0, -1], roll);
      near(gizmoRollDeg(gizmoFrame([0, 0, -1], up)), roll, 1e-6);
    }
  });

  it("accumulates, keeps unit length, and is periodic", () => {
    const once = gizmoRolledUp([0, 1, 0], [0, 0, -1], 100);
    const twice = gizmoRolledUp(once, [0, 0, -1], 100);
    near(gizmoRollDeg(gizmoFrame([0, 0, -1], twice)), 200 - 360, 1e-6);
    near(Math.hypot(...gizmoRolledUp([0.2, 0.9, 0.4], [0.3, -0.5, 0.8], 37)), 1);
    nearVec(gizmoRolledUp([0, 1, 0], [0, 0, -1], 360), [0, 1, 0], 1e-9);
    // A non-perpendicular up (the camera's own up, not its screen-up)
    // keeps its angle to the view axis while it turns.
    const skew = gizmoRolledUp([0, 0.6, 0.8], [0, 0, -1], 90);
    near(skew[2], 0.8, 1e-9);
  });

  it("survives junk by rolling the level default pose", () => {
    // A junk up / forward fall back to (0, 1, 0) looking down −Z — and
    // the roll still applies to that pose (never a NaN vector) — comment-gate-ok: the junk inputs already normalise inside gizmoUnit, so the outer fallback cannot be separated by any input: the same
    // 30° as the level case above.
    nearVec(
      gizmoRolledUp([Number.NaN, 0, 0], [0, 0, 0], 30),
      gizmoRolledUp([0, 1, 0], [0, 0, -1], 30),
    );
    nearVec(gizmoRolledUp([Number.NaN, 0, 0], [0, 0, 0], 30), [-0.5, Math.cos(30 * DEG), 0]);
  });
});

describe("gizmoAxisView", () => {
  const FULL = { min: 0, max: Math.PI };
  const EQUATOR = { min: HALF_PI, max: HALF_PI };
  const TARGET: [number, number, number] = [1, 2, 3];

  /** The view, asserted present — a regression to `null` fails loudly. */
  function view(
    axis: GizmoAxis,
    sign: 1 | -1,
    minPolar: number,
    maxPolar: number,
    distance = 10,
  ): number[] {
    const position = gizmoAxisView(axis, sign, TARGET, distance, minPolar, maxPolar);
    expect(position, `axis ${axis} sign ${sign} window [${minPolar}, ${maxPolar}]`).not.toBeNull();
    return position as number[];
  }

  it("parks the eye on the clicked axis, keeping the orbit distance", () => {
    nearVec(view(0, 1, FULL.min, FULL.max), [11, 2, 3]);
    nearVec(view(0, -1, FULL.min, FULL.max), [-9, 2, 3]);
    nearVec(view(2, -1, FULL.min, FULL.max), [1, 2, -7]);
  });

  it("gives the pole views the topdown hair", () => {
    const norm = Math.hypot(1, 0.001);
    nearVec(view(1, 1, FULL.min, FULL.max), [1, 2 + 10 / norm, 3 + (10 * 0.001) / norm]);
    nearVec(view(1, -1, FULL.min, FULL.max), [1, 2 - 10 / norm, 3 + (10 * 0.001) / norm]);
  });

  it("refuses the views a polar window cannot reach", () => {
    // A turntable globe pinned to its equator: the four side views are
    // exactly on the ring, the poles are not.
    expect(gizmoAxisView(0, 1, TARGET, 10, EQUATOR.min, EQUATOR.max)).not.toBeNull();
    expect(gizmoAxisView(2, -1, TARGET, 10, EQUATOR.min, EQUATOR.max)).not.toBeNull();
    expect(gizmoAxisView(1, 1, TARGET, 10, EQUATOR.min, EQUATOR.max)).toBeNull();
    expect(gizmoAxisView(1, -1, TARGET, 10, EQUATOR.min, EQUATOR.max)).toBeNull();
    // An upper hemisphere only.
    expect(gizmoAxisView(1, 1, TARGET, 10, HALF_PI, Math.PI)).toBeNull();
    expect(gizmoAxisView(1, -1, TARGET, 10, HALF_PI, Math.PI)).not.toBeNull();
    // A window that starts just above the equator (past the tolerance)
    // has no side views at all — and the pole above it is still reachable.
    const short = HALF_PI + GIZMO_AXIS_TOLERANCE_RAD * 2;
    expect(gizmoAxisView(0, 1, TARGET, 10, short, Math.PI)).toBeNull();
    expect(gizmoAxisView(1, -1, TARGET, 10, short, Math.PI)).not.toBeNull();
    // … but one within the tolerance does.
    const nearEnough = HALF_PI + GIZMO_AXIS_TOLERANCE_RAD / 2;
    expect(gizmoAxisView(0, 1, TARGET, 10, nearEnough, Math.PI)).not.toBeNull();
  });

  it("normalises windows like the board's props and shrugs off junk", () => {
    // Reversed bounds swap instead of pinning the eye.
    expect(gizmoAxisView(1, 1, TARGET, 10, HALF_PI, 0)).not.toBeNull();
    // Non-finite bounds are the OrbitControls defaults.
    expect(gizmoAxisView(1, 1, TARGET, 10, Number.NaN, Number.NaN)).not.toBeNull();
    // No usable distance / target ⇒ no view (never a NaN pose)
    // (MUT:W9-axis-view-keeps-degenerate).
    expect(gizmoAxisView(0, 1, TARGET, 0, 0, Math.PI)).toBeNull();
    expect(gizmoAxisView(0, 1, TARGET, -4, 0, Math.PI)).toBeNull();
    expect(gizmoAxisView(0, 1, TARGET, Number.NaN, 0, Math.PI)).toBeNull();
    expect(gizmoAxisView(0, 1, [Number.NaN, 0, 0], 10, 0, Math.PI)).toBeNull();
  });
});

describe("gizmoHitTest", () => {
  /** A paint order: −Z (back, centre), +X (right, on the outline), +Z
   *  (front, centre — painted last, on top of −Z). */
  const painted = gizmoDrawOrder(gizmoHandles(FRONT)).map((i) => gizmoHandles(FRONT)[i]);
  const R = GIZMO_BALL_RADIUS;

  it("prefers the front-most handle where two overlap", () => {
    // Paint order back → front: −Z, then the four side-on ends in index
    // order (+X −X +Y −Y, all at depth 0), then +Z on top.
    expect(painted.map((h) => `${h.sign > 0 ? "+" : "-"}${"XYZ"[h.axis]}`)).toEqual([
      "-Z",
      "+X",
      "-X",
      "+Y",
      "-Y",
      "+Z",
    ]);
    for (const [i, depth] of [-1, 0, 0, 0, 0, 1].entries()) near(painted[i].depth, depth);
    const deadCentre = gizmoHitTest(0, 0, painted);
    expect(deadCentre).toEqual({ kind: "handle", index: 5 }); // +Z, on top of −Z
  });

  it("hits a handle within its slop, prefers it over the ring, and rolls on the bare ring", () => {
    const plusX = painted.findIndex((h) => h.axis === 0 && h.sign > 0);
    expect(gizmoHitTest(R - 2, 2, painted)).toEqual({ kind: "handle", index: plusX });
    expect(gizmoHitTest(R + 6, -7, painted)).toEqual({ kind: "handle", index: plusX });
    // MUT:arc-hit-priority — (41, 3) is on the ring band (r ≈ 41.1)
    // and 8.5 units from +X: the handle must win over the ring.
    expect(gizmoHitTest(41, 3, painted)).toEqual({ kind: "handle", index: plusX });
    // +Y sits at the top of the outline; a press on the ring above it —
    // past the handle's slop — is a roll, not a snap.
    const plusY = painted.findIndex((h) => h.axis === 1 && h.sign > 0);
    expect(gizmoHitTest(0, -(R + 6), painted)).toEqual({ kind: "handle", index: plusY });
    expect(gizmoHitTest(0, -GIZMO_OUTER_RADIUS, painted)).toEqual({ kind: "ring" });
    expect(gizmoHitTest(GIZMO_OUTER_RADIUS, 0, painted)).toEqual({ kind: "ring" });
    expect(gizmoHitTest(0, -(GIZMO_OUTER_RADIUS + 5), painted)).toEqual({ kind: "ring" });
  });

  it("falls through to the ball — the whole card is a drag surface", () => {
    expect(gizmoHitTest(0, -20, painted)).toEqual({ kind: "ball" });
    expect(gizmoHitTest(0, -(GIZMO_OUTER_RADIUS + 6), painted)).toEqual({ kind: "ball" });
    expect(gizmoHitTest(70, 70, painted)).toEqual({ kind: "ball" });
    expect(gizmoHitTest(Number.NaN, 0, painted)).toEqual({ kind: "ball" });
    expect(gizmoHitTest(0, 0, [])).toEqual({ kind: "ball" });
  });
});

describe("gizmoDollyRequest", () => {
  it("mirrors OrbitControls' wheel contract", () => {
    // One notch: 0.95 either way.
    expect(gizmoDollyRequest(-100, 0)).toEqual({ direction: "in", scale: 0.95 });
    expect(gizmoDollyRequest(100, 0)).toEqual({ direction: "out", scale: 0.95 });
    // LINE-mode deltas count ×16 (Firefox's ±3 per notch).
    expect(gizmoDollyRequest(-3, 1)).toEqual({
      direction: "in",
      scale: Math.pow(0.95, 0.48),
    });
    // PAGE-mode deltas count ×100.
    expect(gizmoDollyRequest(1, 2)).toEqual({ direction: "out", scale: Math.pow(0.95, 1) });
  });

  it("ignores a dead wheel", () => {
    expect(gizmoDollyRequest(0, 0)).toBeNull();
    expect(gizmoDollyRequest(Number.NaN, 0)).toBeNull();
  });
});

describe("FOV ladder", () => {
  it("is 10°–120° and falls back instead of breaking the projection", () => {
    expect(GIZMO_FOV_MIN_DEG).toBe(10);
    expect(GIZMO_FOV_MAX_DEG).toBe(120);
    expect(clampGizmoFov(45, 45)).toBe(45);
    expect(clampGizmoFov(5, 45)).toBe(10);
    expect(clampGizmoFov(200, 45)).toBe(120);
    expect(clampGizmoFov(Number.NaN, 60)).toBe(60);
    expect(clampGizmoFov(Number.POSITIVE_INFINITY, 38)).toBe(38);
  });

  it("draws a 120° right arc whose value grows upwards", () => {
    expect(GIZMO_FOV_ARC_START_DEG).toBe(30);
    expect(GIZMO_FOV_ARC_END_DEG).toBe(150);
    expect(GIZMO_FOV_ARC_RADIUS).toBe(52);
    nearVec(gizmoFovArcPoint(0), [26, 52 * Math.cos(Math.PI / 6)]);
    nearVec(gizmoFovArcPoint(0.5), [52, 0]);
    nearVec(gizmoFovArcPoint(1), [26, -52 * Math.cos(Math.PI / 6)]);
    expect(gizmoFovArcPath(0)).toBe("");
    expect(gizmoFovArcPath(1)).toBe("M 26 45.03 A 52 52 0 0 0 26 -45.03");
    expect(GIZMO_FOV_HIT_INNER_RADIUS).toBe(50);
    expect(GIZMO_FOV_HIT_OUTER_RADIUS).toBe(60);
    // MUT:arc-ring-hit-gap — the FOV target starts outside the roll band.
    expect(GIZMO_FOV_HIT_INNER_RADIUS).toBeGreaterThan(GIZMO_OUTER_RADIUS + 5);
    expect(gizmoFovArcHitPath()).toBe(
      "M 30 51.96 A 60 60 0 0 0 30 -51.96 L 25 -43.3 A 50 50 0 0 1 25 43.3 Z",
    );
  });

  it("maps the arc to whole degrees and saturates at the nearest end", () => {
    // MUT:arc-pointer-direction — mid-arc is 65°, top 120°, bottom 10°.
    expect(gizmoFovFromPoint(52, 0, 45)).toBe(65);
    expect(gizmoFovFromPoint(26, -45.033, 45)).toBe(120);
    expect(gizmoFovFromPoint(26, 45.033, 45)).toBe(10);
    expect(gizmoFovFromPoint(-52, -52, 45)).toBe(120);
    expect(gizmoFovFromPoint(-52, 52, 45)).toBe(10);
    expect(gizmoFovFromPoint(0, -52, 45)).toBe(120);
    expect(gizmoFovFromPoint(0, 52, 45)).toBe(10);
    expect(gizmoFovFromPoint(0, 0, 45)).toBe(45);
    expect(gizmoFovFromPoint(Number.NaN, 0, 45)).toBe(45);
  });

  it("keeps the linear keyboard contract on the roll arc", () => {
    expect(gizmoRollKeyValue(0, "ArrowUp")).toBe(1);
    expect(gizmoRollKeyValue(0, "ArrowRight")).toBe(1);
    expect(gizmoRollKeyValue(0, "ArrowDown")).toBe(-1);
    expect(gizmoRollKeyValue(0, "ArrowLeft")).toBe(-1);
    expect(gizmoRollKeyValue(0, "PageUp")).toBe(4);
    expect(gizmoRollKeyValue(0, "PageDown")).toBe(-4);
    expect(gizmoRollKeyValue(0, "Home")).toBe(-180);
    expect(gizmoRollKeyValue(0, "End")).toBe(180);
    expect(gizmoRollKeyValue(180, "ArrowUp")).toBe(180);
    expect(gizmoRollKeyValue(-180, "ArrowDown")).toBe(-180);
    expect(gizmoRollKeyValue(0, "Enter")).toBeNull();
    expect(GIZMO_ROLL_TEXT_X).toBe(20);
  });

  it("keeps the linear keyboard contract on the arc", () => {
    expect(gizmoFovKeyValue(45, "ArrowUp")).toBe(46);
    expect(gizmoFovKeyValue(45, "ArrowRight")).toBe(46);
    expect(gizmoFovKeyValue(45, "ArrowDown")).toBe(44);
    expect(gizmoFovKeyValue(45, "ArrowLeft")).toBe(44);
    expect(gizmoFovKeyValue(45, "PageUp")).toBe(49);
    expect(gizmoFovKeyValue(45, "PageDown")).toBe(41);
    expect(gizmoFovKeyValue(45, "Home")).toBe(10);
    expect(gizmoFovKeyValue(45, "End")).toBe(120);
    expect(gizmoFovKeyValue(120, "ArrowUp")).toBe(120);
    expect(gizmoFovKeyValue(10, "ArrowDown")).toBe(10);
    expect(gizmoFovKeyValue(45, "Enter")).toBeNull();
  });
});

describe("gizmo pointer mapping", () => {
  it("maps a pointer around the inset ball at any rendered size", () => {
    const intrinsic = { left: 0, top: 0, width: 200, height: 110 };
    expect(gizmoBallPoint(100, 55, intrinsic)).toEqual({ x: 0, y: 0 });
    expect(gizmoBallPoint(100, 11, intrinsic)).toEqual({ x: 0, y: -44 });
    expect(gizmoBallPoint(133, 55, intrinsic)).toEqual({ x: 33, y: 0 });
    const doubled = { left: 0, top: 0, width: 400, height: 220 };
    expect(gizmoBallPoint(266, 110, doubled)).toEqual({ x: 33, y: 0 });
    expect(gizmoBallPoint(266, 100, doubled)).toEqual({ x: 33, y: -5 });
    // MUT:arc-ball-letterbox — a TALLER host letterboxes the 200×110
    // drawing on its vertical axis (the card is fixed-width 200px, so a
    // wider host is the impossible case now).
    const letterboxed = { left: 0, top: 0, width: 200, height: 220 };
    expect(gizmoBallPoint(100, 110, letterboxed)).toEqual({ x: 0, y: 0 });
    const offset = { left: 345, top: 245, width: 200, height: 110 };
    expect(gizmoBallPoint(445, 300, offset)).toEqual({ x: 0, y: 0 });
    const flat = gizmoBallPoint(100, 55, { left: 0, top: 0, width: 0, height: 0 });
    expect(Number.isFinite(flat.x) && Number.isFinite(flat.y)).toBe(true);
    expect(GIZMO_VIEWBOX_WIDTH).toBe(200);
    expect(GIZMO_VIEWBOX_HEIGHT).toBe(110);
    expect(GIZMO_CENTER_X).toBe(100);
    expect(GIZMO_CENTER_Y).toBe(55);
  });

  it("turns a drag into the controls' own angles, and drops a broken delta", () => {
    const { left, up } = gizmoOrbitAngles(40, 25);
    expect(left).toBeCloseTo((2 * Math.PI * 40) / GIZMO_ORBIT_PX, 12);
    expect(up).toBeCloseTo((2 * Math.PI * 25) / GIZMO_ORBIT_PX, 12);
    expect(gizmoOrbitAngles(0, 0)).toEqual({ left: 0, up: 0 });
    expect(gizmoOrbitAngles(Number.NaN, Number.POSITIVE_INFINITY)).toEqual({ left: 0, up: 0 });
  });
});

describe("gizmo geometry constants", () => {
  it("pins the ball and the sensitivities the component draws with", () => {
    expect(GIZMO_AXES).toEqual([
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]);
    expect(GIZMO_BALL_RADIUS).toBe(33);
    expect(GIZMO_OUTER_RADIUS).toBe(44);
    expect(GIZMO_ORBIT_PX).toBe(240);
    // Side-on ends sit at depth 0: the recede threshold clears the
    // floating-point noise around it, so they never flicker to "far" — comment-gate-ok: a side-on end's depth is exactly 0 in this pose, so the dead zone is unobservable here by construction.
    expect(GIZMO_RECEDE_DEPTH).toBeLessThan(-0.01);
    expect(GIZMO_RECEDE_DEPTH).toBeGreaterThan(-0.2);
    expect(gizmoSvgPoint(1, 1, 10)).toEqual([10, -10]);
    expect(gizmoSvgPoint(-0.5, 0.25, 38)).toEqual([-19, -9.5]);
  });
});

describe("gizmoAxisReachable", () => {
  const TARGET: [number, number, number] = [1, 2, 3];
  it("MUT:axis-reachable — agrees with gizmoAxisView on every end and window", () => {
    const windows: Array<[number, number]> = [
      [0, Math.PI],
      [Math.PI / 2, Math.PI / 2],
      [Math.PI / 4, (3 * Math.PI) / 4],
      [2 * (Math.PI / 180), 78 * (Math.PI / 180)],
    ];
    for (const [min, max] of windows) {
      for (const axis of [0, 1, 2] as const) {
        for (const sign of [1, -1] as const) {
          const okay = gizmoAxisReachable(axis, sign, min, max);
          expect(okay, `${axis}/${sign} [${min}, ${max}]`).toBe(
            gizmoAxisView(axis, sign, TARGET, 10, min, max) !== null,
          );
        }
      }
    }
  });

  it("MUT:axis-reachable — the SCADA gesture band reaches none of the six ends", () => {
    const deg = Math.PI / 180;
    const min = 2 * deg;
    const max = 78 * deg;
    for (const axis of [0, 1, 2] as const) {
      for (const sign of [1, -1] as const) {
        expect(gizmoAxisReachable(axis, sign, min, max), `${axis}/${sign}`).toBe(false);
      }
    }
  });

  it("refuses junk axis and sign instead of guessing", () => {
    expect(gizmoAxisReachable(3 as never, 1, 0, Math.PI)).toBe(false);
    expect(gizmoAxisReachable(0, 0 as never, 0, Math.PI)).toBe(false);
  });
});
