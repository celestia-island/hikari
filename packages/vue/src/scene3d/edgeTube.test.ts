/* The edge primitive builds real three geometry — CPU work, no WebGL
 * context needed — so these pins read the very objects a scene would. */
import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";

import { createBezierEdge3D } from "../utils/scene3d";
import { disposeCardSubtree } from "./extrudedCard";
import {
  createEdgeTube,
  EDGE_TUBE_DEFAULT_DASH,
  EDGE_TUBE_DEFAULT_GAP,
  EDGE_TUBE_DEFAULT_RADIUS,
  EDGE_TUBE_DEFAULT_SEGMENTS,
  type EdgeTubeOptions,
} from "./edgeTube";

type P = [number, number, number];

const A: P = [0, 0, 0];
const B: P = [60, 0, 0];
const C: P = [60, 0, 40];

/** The axis-aligned corner A→B→C: any path through the three is ≥ 100 long. */
const CHORD = 100;

describe("createEdgeTube", () => {
  it("solid: a Mesh whose TubeGeometry follows the points at the asked radius and ink", () => {
    const edge = createEdgeTube([A, B, C], {
      radius: 1.5,
      color: "#ff8800",
      tubularSegments: 12,
      radialSegments: 6,
    });
    expect(edge).not.toBeNull();
    const mesh = edge as THREE.Mesh;
    expect(mesh.isMesh).toBe(true);
    const geometry = mesh.geometry as THREE.TubeGeometry;
    expect(geometry.type).toBe("TubeGeometry");
    expect(geometry.parameters.radius).toBe(1.5);
    expect(geometry.parameters.tubularSegments).toBe(12);
    expect(geometry.parameters.radialSegments).toBe(6);
    const material = mesh.material as THREE.MeshStandardMaterial;
    expect(material.type).toBe("MeshStandardMaterial");
    expect(material.color.getHexString()).toBe("ff8800");
    // The sweep encloses every point it was given.
    geometry.computeBoundingBox();
    for (const p of [A, B, C]) {
      expect(geometry.boundingBox!.distanceToPoint(new THREE.Vector3(...p))).toBeLessThanOrEqual(1.5 + 1e-6);
    }
  });

  it("solid defaults: the exported radius and resolution, three's own white", () => {
    const mesh = createEdgeTube([A, B]) as THREE.Mesh;
    const geometry = mesh.geometry as THREE.TubeGeometry;
    expect(geometry.parameters.radius).toBe(EDGE_TUBE_DEFAULT_RADIUS);
    expect(geometry.parameters.tubularSegments).toBe(EDGE_TUBE_DEFAULT_SEGMENTS);
    expect(geometry.parameters.radialSegments).toBe(8);
    expect((mesh.material as THREE.MeshStandardMaterial).color.getHexString()).toBe("ffffff");
  });

  it("dashed: a LineSegments with a dashed material and distances computed along the edge", () => {
    const edge = createEdgeTube([A, B, C], {
      dashed: true,
      dashSize: 3,
      gapSize: 2,
      color: 0x3366ff,
      tubularSegments: 10,
    });
    expect(edge).not.toBeNull();
    const line = edge as THREE.LineSegments;
    expect(line.isLineSegments).toBe(true);
    // A dashed edge is a line, not a tube: three's LineSegments carries no
    // `isMesh` flag at all (it is undefined there), so ask the class.
    expect(line).not.toBeInstanceOf(THREE.Mesh);
    expect(line.geometry.type).toBe("BufferGeometry");
    const material = line.material as THREE.LineDashedMaterial;
    expect(material.isLineDashedMaterial).toBe(true);
    expect(material.dashSize).toBe(3);
    expect(material.gapSize).toBe(2);
    expect(material.color.getHexString()).toBe("3366ff");
    // 10 curve segments → 11 points → 10 point pairs, the same segment
    // count a 10-segment tube would sweep.
    expect(line.geometry.getAttribute("position").count).toBe(20);
    // The dashed material reads this attribute; it starts at 0 and ends at
    // the swept length — the distances accumulate ALONG the edge, they do
    // not restart per pair.
    const distances = line.geometry.getAttribute("lineDistance");
    expect(distances).toBeDefined();
    expect(distances.getX(0)).toBe(0);
    expect(distances.getX(19)).toBeGreaterThan(CHORD - 1e-6);
    expect(distances.getX(19)).toBeLessThan(CHORD * 1.4);
    for (let i = 1; i < distances.count; i++) {
      expect(distances.getX(i)).toBeGreaterThanOrEqual(distances.getX(i - 1) - 1e-9);
    }
  });

  it("dashed defaults: the exported dash and gap", () => {
    const line = createEdgeTube([A, B], { dashed: true }) as THREE.LineSegments;
    const material = line.material as THREE.LineDashedMaterial;
    expect(material.dashSize).toBe(EDGE_TUBE_DEFAULT_DASH);
    expect(material.gapSize).toBe(EDGE_TUBE_DEFAULT_GAP);
  });

  it("nothing to sweep builds nothing: too few points, a non-finite one, or one spot", () => {
    expect(createEdgeTube([])).toBeNull();
    expect(createEdgeTube([A])).toBeNull();
    expect(createEdgeTube([A, A, A])).toBeNull();
    expect(createEdgeTube([A, [Number.NaN, 0, 0]])).toBeNull();
    expect(createEdgeTube([A, [Number.POSITIVE_INFINITY, 0, 0]], { dashed: true })).toBeNull();
  });

  it("a bezier whose ends coincide sweeps nothing, at every sample count", () => {
    // createBezierEdge3D(spot, spot) used to leave float noise (a 4 in the
    // 16th digit) at 32 samples; the exact-equality guard missed it and
    // three swept a 585-vertex dot (MUT:spot-exact-equals).
    const spot: P = [1, 2, 3];
    expect(createEdgeTube(createBezierEdge3D(spot, spot))).toBeNull();
    expect(createEdgeTube(createBezierEdge3D(spot, spot, { samples: 32 }))).toBeNull();
    // Near-coincident points the sampler did not round: one spot all the same.
    expect(createEdgeTube([spot, [1 + 1e-12, 2, 3]], { dashed: true })).toBeNull();
  });

  it("sanitizes its numeric options: a bad count or size is raised or defaulted, never built", () => {
    // Probed before the guards (MUT:edge-options-unguarded): tubularSegments
    // 0 threw a TypeError in both branches and NaN threw too;
    // radialSegments 0 built all-NaN positions and a negative one an empty
    // geometry.
    const tubeOf = (opts?: EdgeTubeOptions) => createEdgeTube([A, B, C], opts) as THREE.Mesh;
    const tubularOf = (tubularSegments: number): number =>
      (tubeOf({ tubularSegments }).geometry as THREE.TubeGeometry).parameters.tubularSegments;
    expect(tubularOf(0)).toBe(2);
    expect(tubularOf(-5)).toBe(2);
    expect(tubularOf(2.9)).toBe(2);
    expect(tubularOf(Number.NaN)).toBe(EDGE_TUBE_DEFAULT_SEGMENTS);
    expect(tubularOf(Number.POSITIVE_INFINITY)).toBe(EDGE_TUBE_DEFAULT_SEGMENTS);
    const radialOf = (radialSegments: number): number =>
      (tubeOf({ radialSegments }).geometry as THREE.TubeGeometry).parameters.radialSegments;
    expect(radialOf(0)).toBe(3);
    expect(radialOf(-1)).toBe(3);
    expect(radialOf(Number.NaN)).toBe(8);
    for (const opts of [{ tubularSegments: 0 }, { radialSegments: 0 }, { radius: Number.NaN }]) {
      const positions = tubeOf(opts).geometry.getAttribute("position");
      expect(positions.count).toBeGreaterThan(0);
      for (let i = 0; i < positions.count * positions.itemSize; i++) {
        expect(Number.isFinite(positions.array[i])).toBe(true);
      }
    }
    expect((tubeOf({ radius: Number.NaN }).geometry as THREE.TubeGeometry).parameters.radius).toBe(EDGE_TUBE_DEFAULT_RADIUS);
    // The dashed branch takes the same count: two segments → three samples → two pairs.
    const dashed = createEdgeTube([A, B, C], { dashed: true, tubularSegments: 0, dashSize: Number.NaN }) as THREE.LineSegments;
    expect(dashed.geometry.getAttribute("position").count).toBe(4);
    expect((dashed.material as THREE.LineDashedMaterial).dashSize).toBe(EDGE_TUBE_DEFAULT_DASH);
  });

  it("hands ownership to the caller: disposeCardSubtree frees its geometry and material once", () => {
    const edge = createEdgeTube([A, B]) as THREE.Mesh;
    const geometryDisposed = vi.fn();
    const materialDisposed = vi.fn();
    edge.geometry.addEventListener("dispose", geometryDisposed);
    (edge.material as THREE.Material).addEventListener("dispose", materialDisposed);
    disposeCardSubtree(edge);
    disposeCardSubtree(edge);
    expect(geometryDisposed).toHaveBeenCalledTimes(1);
    expect(materialDisposed).toHaveBeenCalledTimes(1);
  });

  it("takes a bezier's samples as tuples or Vector3 points alike", () => {
    const samples = createBezierEdge3D(A, C, { tangents: { from: [0, 0, 1], to: [1, 0, 0] } });
    const edge = createEdgeTube(samples.map((p) => new THREE.Vector3(...p)), { radius: 0.5 }) as THREE.Mesh;
    expect(edge.isMesh).toBe(true);
    edge.geometry.computeBoundingBox();
    expect(edge.geometry.boundingBox!.distanceToPoint(new THREE.Vector3(...A))).toBe(0);
    expect(edge.geometry.boundingBox!.distanceToPoint(new THREE.Vector3(...C))).toBe(0);
    // A curved edge leaves the chord: its path's midpoint rides ~13 units
    // above the straight tube's (which is the chord's, z = 20).
    const straight = createEdgeTube([A, C], { radius: 0.5 }) as THREE.Mesh;
    const pathOf = (m: THREE.Mesh): THREE.CatmullRomCurve3 =>
      (m.geometry as THREE.TubeGeometry).parameters.path as THREE.CatmullRomCurve3;
    expect(pathOf(straight).getPoint(0.5).z).toBeCloseTo(20, 6);
    expect(pathOf(edge).getPoint(0.5).z).toBeGreaterThan(30);
  });
});
