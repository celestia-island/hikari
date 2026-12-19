import { describe, expect, it } from "vitest";

import {
  BEZIER_EDGE3D_DEFAULT_SAMPLES,
  BEZIER_EDGE3D_DEFAULT_TENSION,
  createBezierEdge3D,
  type BezierEdge3DOptions,
  type Vec3,
} from "./scene3d";

const A: Vec3 = [0, 0, 0];
const B: Vec3 = [100, 40, -20];

const sub = (p: Vec3, q: Vec3): Vec3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];

/** `v` scaled to unit length (its raw length too, for zero checks). */
const unit = (v: Vec3): { dir: Vec3; len: number } => {
  const len = Math.hypot(v[0], v[1], v[2]);
  return { dir: [v[0] / len, v[1] / len, v[2] / len], len };
};

const dot = (p: Vec3, q: Vec3): number => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];

/** How far `p` sits from the line through `o` along unit `dir`. */
const offAxis = (p: Vec3, o: Vec3, dir: Vec3): number => {
  const d = sub(p, o);
  const along = dot(d, dir);
  return Math.hypot(d[0] - along * dir[0], d[1] - along * dir[1], d[2] - along * dir[2]);
};

describe("createBezierEdge3D", () => {
  it("is deterministic: the same inputs give the same samples", () => {
    const opts: BezierEdge3DOptions = { tangents: { from: [0, 1, 0], to: [1, 0, 0] }, tension: 0.4, samples: 20 };
    const first = createBezierEdge3D(A, B, opts);
    expect(first).toEqual(createBezierEdge3D(A, B, opts));
    expect(first).toHaveLength(20);
    for (const p of first) for (const c of p) expect(Number.isFinite(c)).toBe(true);
  });

  it("starts and ends exactly on its endpoints", () => {
    const variants = [
      undefined,
      { tension: 1 },
      { tension: 0, samples: 2 },
      { tangents: { from: [0, 0, 1], to: [0, 1, 0] }, tension: 0.3, samples: 4 },
    ] satisfies Array<BezierEdge3DOptions | undefined>;
    for (const opts of variants) {
      const pts = createBezierEdge3D(A, B, opts);
      expect(pts[0]).toEqual(A);
      expect(pts[pts.length - 1]).toEqual(B);
    }
  });

  it("leaves and arrives along the given tangents, bulging off the chord", () => {
    const from: Vec3 = [0, 1, 0];
    const to: Vec3 = [-1, 0, 0];
    const pts = createBezierEdge3D(A, B, { tangents: { from, to }, samples: 2000 });
    const leave = unit(sub(pts[1]!, pts[0]!)).dir;
    const arrive = unit(sub(pts[pts.length - 1]!, pts[pts.length - 2]!)).dir;
    // Each is a chord over one 1/2000 step, so it carries O(step) of the
    // curve's own curvature: 2 decimals is the honest precision here.
    expect(leave[0]).toBeCloseTo(from[0], 2);
    expect(leave[1]).toBeCloseTo(from[1], 2);
    expect(leave[2]).toBeCloseTo(from[2], 2);
    expect(arrive[0]).toBeCloseTo(to[0], 2);
    expect(arrive[1]).toBeCloseTo(to[1], 2);
    expect(arrive[2]).toBeCloseTo(to[2], 2);
    const chord = unit(sub(B, A)).dir;
    const mid = pts[1000]!;
    expect(offAxis(mid, A, chord)).toBeGreaterThan(10);
  });

  it("without tangents every sample sits on the chord", () => {
    const chord = unit(sub(B, A)).dir;
    for (const p of createBezierEdge3D(A, B)) {
      expect(offAxis(p, A, chord)).toBeLessThan(1e-9);
    }
  });

  it("clamps tension to [0, 1], a non-finite one being the default", () => {
    // Along the chord alone every tension gives the same midpoint (c1 + c2
    // is always a + b there); a tangent away from it is what tension pulls
    // (MUT:tension-unclamped).
    const from: Vec3 = [0, 1, 0];
    const mid = (tension: number): Vec3 => createBezierEdge3D(A, B, { tension, samples: 3, tangents: { from } })[1]!;
    expect(mid(-3)).toEqual(mid(0));
    expect(mid(9)).toEqual(mid(1));
    expect(mid(Number.NaN)).toEqual(mid(BEZIER_EDGE3D_DEFAULT_TENSION));
    // With that tangent the bounds are real stops, not one flat corridor.
    expect(mid(0)).not.toEqual(mid(0.5));
    expect(mid(0.5)).not.toEqual(mid(1));
    // And it leaves the chord: the tension-1 midpoint is off the a→b line.
    const chord = unit(sub(B, A)).dir;
    expect(offAxis(mid(1), A, chord)).toBeGreaterThan(1);
  });

  it("clamps samples to at least two, floors fractions, defaults the rest", () => {
    expect(createBezierEdge3D(A, B, { samples: 1 })).toHaveLength(2);
    expect(createBezierEdge3D(A, B, { samples: 7.9 })).toHaveLength(7);
    expect(createBezierEdge3D(A, B)).toHaveLength(BEZIER_EDGE3D_DEFAULT_SAMPLES);
    expect(createBezierEdge3D(A, B, { samples: Number.NaN })).toHaveLength(BEZIER_EDGE3D_DEFAULT_SAMPLES);
  });

  it("falls back to the chord for a zero-length tangent", () => {
    const zero = createBezierEdge3D(A, B, { tangents: { from: [0, 0, 0], to: [0, 0, 0] } });
    expect(zero).toEqual(createBezierEdge3D(A, B));
  });

  it("both ends on one spot sample to that spot", () => {
    // At the default 32 samples the weighted sum used to leave float noise
    // (3.0000000000000004 beside 3) — enough for edgeTube to sweep a dot
    // (MUT:bezier-spot-noise).
    const spot: Vec3 = [1, 2, 3];
    for (const samples of [5, 32, undefined]) {
      const pts = createBezierEdge3D(spot, spot, { samples, tangents: { from: [0, 1, 0] } });
      expect(pts).toHaveLength(samples ?? BEZIER_EDGE3D_DEFAULT_SAMPLES);
      for (const p of pts) expect(p).toEqual(spot);
    }
  });
});
