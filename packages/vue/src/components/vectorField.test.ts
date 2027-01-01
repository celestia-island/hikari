import { describe, expect, it } from "vitest";

import { vectorFieldFrame, vectorFieldPoints, vectorFieldStats } from "./vectorField";

function radius(x: number, y: number): number {
  return Math.hypot(x, y);
}

describe("vectorFieldStats", () => {
  it("computes min/max/mean/L2 norm/maxAbs over the finite entries", () => {
    const stats = vectorFieldStats([1, -2, 0, 4]);
    expect(stats.dimensions).toBe(4);
    expect(stats.finite).toBe(4);
    expect(stats.min).toBe(-2);
    expect(stats.max).toBe(4);
    expect(stats.mean).toBeCloseTo(0.75);
    expect(stats.norm).toBeCloseTo(Math.sqrt(21));
    expect(stats.maxAbs).toBe(4);
    expect(stats.allZero).toBe(false);
  });

  it("reports empty/null/undefined vectors honestly", () => {
    expect(vectorFieldStats([])).toEqual({
      dimensions: 0,
      finite: 0,
      min: 0,
      max: 0,
      mean: 0,
      norm: 0,
      maxAbs: 0,
      allZero: false,
    });
    expect(vectorFieldStats(null).dimensions).toBe(0);
    expect(vectorFieldStats(undefined).finite).toBe(0);
  });

  it("flags all-zero vectors and skips non-finite entries from every statistic", () => {
    const zero = vectorFieldStats([0, -0, 0]);
    expect(zero.allZero).toBe(true);
    expect(zero.norm).toBe(0);
    expect(zero.maxAbs).toBe(0);

    const mixed = vectorFieldStats([1, Number.NaN, Number.POSITIVE_INFINITY, -3]);
    expect(mixed.dimensions).toBe(4);
    expect(mixed.finite).toBe(2);
    expect(mixed.min).toBe(-3);
    expect(mixed.max).toBe(1);
    expect(mixed.mean).toBeCloseTo(-1);
    expect(mixed.norm).toBeCloseTo(Math.sqrt(10));
    expect(mixed.maxAbs).toBe(3);
    expect(mixed.allZero).toBe(false);

    expect(vectorFieldStats([Number.NaN, Number.NEGATIVE_INFINITY])).toEqual({
      dimensions: 2,
      finite: 0,
      min: 0,
      max: 0,
      mean: 0,
      norm: 0,
      maxAbs: 0,
      allZero: false,
    });
  });

  it("handles real 768/1024/1536/3072-dimension vectors deterministically", () => {
    for (const count of [768, 1024, 1536, 3072]) {
      const vector = Array.from({ length: count }, (_, index) => Math.sin(index * 0.37));
      const first = vectorFieldStats(vector);
      const second = vectorFieldStats(vector);
      expect(first.dimensions).toBe(count);
      expect(first.finite).toBe(count);
      expect(first).toEqual(second);
      expect(Math.abs(first.mean)).toBeLessThan(0.05);
      expect(first.min).toBeLessThan(-0.99);
      expect(first.max).toBeGreaterThan(0.99);
    }
  });
});

describe("vectorFieldPoints", () => {
  it("keeps sphere sites inside the unit disk and maps magnitude/sign from the values", () => {
    const points = vectorFieldPoints([2, -1, 0.5, -0], "sphere");
    expect(points).toHaveLength(4);
    expect(points.map((point) => point.sign)).toEqual([1, -1, 1, 0]);
    expect(points.map((point) => point.magnitude)).toEqual([1, 0.5, 0.25, 0]);
    for (const point of points) {
      expect(point.finite).toBe(true);
      expect(radius(point.x, point.y)).toBeLessThanOrEqual(1 + 1e-9);
    }
  });

  it("is deterministic and spreads over the whole disk for real embedding sizes", () => {
    for (const count of [768, 1024, 1536, 3072]) {
      const vector = Array.from({ length: count }, (_, index) => Math.cos(index * 0.7));
      const first = vectorFieldPoints(vector, "sphere");
      const second = vectorFieldPoints(vector, "sphere");
      expect(first).toEqual(second);
      expect(first).toHaveLength(count);
      expect(first.every((point) => radius(point.x, point.y) <= 1 + 1e-9)).toBe(true);
      const quadrants = new Set(
        first.map((point) => (point.x >= 0 ? "r" : "l") + (point.y >= 0 ? "u" : "d")),
      );
      expect(quadrants.size).toBe(4);
    }
  });

  it("lays the cube shape through Halton sites inside the unit disk", () => {
    const count = 1024;
    const vector = Array.from({ length: count }, (_, index) => Math.sin(index * 0.21));
    const points = vectorFieldPoints(vector, "cube");
    expect(points).toEqual(vectorFieldPoints(vector, "cube"));
    expect(points).toHaveLength(count);
    expect(points.every((point) => radius(point.x, point.y) <= 1 + 1e-9)).toBe(true);
    expect(points.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y))).toBe(true);
    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(1.2);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(1.2);
    expect(Math.min(...xs)).toBeLessThan(-0.5);
    expect(Math.max(...xs)).toBeGreaterThan(0.5);
    const positions = new Set(
      points.map((point) => point.x.toFixed(6) + "," + point.y.toFixed(6)),
    );
    expect(positions.size).toBeGreaterThan(count * 0.9);
  });

  it("returns no points for an empty vector", () => {
    expect(vectorFieldPoints(null)).toEqual([]);
    expect(vectorFieldPoints([])).toEqual([]);
  });

  it("marks non-finite entries finite:false with magnitude 0 and sign 0", () => {
    const points = vectorFieldPoints([1, Number.NaN, -2], "sphere");
    expect(points[0]).toMatchObject({ finite: true, sign: 1 });
    expect(points[1]).toMatchObject({ finite: false, magnitude: 0, sign: 0 });
    expect(points[2]).toMatchObject({ finite: true, sign: -1, magnitude: 1 });
    expect(radius(points[1].x, points[1].y)).toBeLessThanOrEqual(1 + 1e-9);
  });
});

describe("vectorFieldFrame", () => {
  it("draws a unit circle for the sphere and a 12-edge wireframe for the cube", () => {
    expect(vectorFieldFrame("sphere")).toEqual({ circle: true, edges: [] });
    expect(vectorFieldFrame()).toEqual({ circle: true, edges: [] });

    const cube = vectorFieldFrame("cube");
    expect(cube.circle).toBe(false);
    expect(cube.edges).toHaveLength(12);
    let maxRadius = 0;
    for (const [x1, y1, x2, y2] of cube.edges) {
      maxRadius = Math.max(maxRadius, radius(x1, y1), radius(x2, y2));
    }
    // The cube corners touch the unit disk exactly: the isometric scale is
    // the shared framing budget with the sphere.
    expect(maxRadius).toBeCloseTo(1, 9);
  });
});