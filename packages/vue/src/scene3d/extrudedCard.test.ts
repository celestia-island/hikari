import { describe, expect, it } from "vitest";
import * as THREE from "three";

import {
  CARD_NODE_DEFAULT_DEPTH,
  createCardTerminal,
  createExtrudedCardGeometry,
  disposeCardSubtree,
} from "./extrudedCard";

/**
 * The scene-3D node contract (user direction 2026-12-13): a node is a
 * SLIGHTLY THICK slab, and an edge leaves the slab's THICKNESS CENTRE
 * through a visible terminal rather than being pasted onto a face.
 *
 * Those two rules are only real if the numbers are pinned: a regression
 * that recentred the box on `+depth/2`, that defaulted the depth back to
 * zero, or that "helpfully" snapped a terminal onto the front face would
 * all still render something plausible. Each is asserted below by MEASURING
 * the real geometry, not by trusting the constructor arguments.
 */

/** The world-space bounding box of an object tree (matrices updated). */
function worldBox(root: THREE.Object3D): THREE.Box3 {
  root.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(root);
}

describe("createExtrudedCardGeometry", () => {
  it("centres the slab on z = 0 so the thickness centre is the z = 0 plane", () => {
    const geometry = createExtrudedCardGeometry(120, 80);
    const position = geometry.getAttribute("position");
    const box = new THREE.Box3().setFromBufferAttribute(
      position as THREE.BufferAttribute,
    );
    expect(box.min.z).toBeCloseTo(-CARD_NODE_DEFAULT_DEPTH / 2, 6);
    expect(box.max.z).toBeCloseTo(CARD_NODE_DEFAULT_DEPTH / 2, 6);
    expect(box.min.z + box.max.z).toBeCloseTo(0, 9);
    // Width / height are the caller's, verbatim.
    expect(box.min.x).toBeCloseTo(-60, 6);
    expect(box.max.x).toBeCloseTo(60, 6);
    expect(box.min.y).toBeCloseTo(-40, 6);
    expect(box.max.y).toBeCloseTo(40, 6);
  });

  it("carries a real, non-zero thickness by default (the slab is not a quad)", () => {
    const geometry = createExtrudedCardGeometry(10, 10);
    const params = geometry.parameters as {
      width: number;
      height: number;
      depth: number;
    };
    expect(CARD_NODE_DEFAULT_DEPTH).toBe(18);
    expect(params.depth).toBe(CARD_NODE_DEFAULT_DEPTH);
    expect(params.depth).toBeGreaterThan(0);
    // A box, not a plane: six faces' worth of vertices.
    expect(geometry.getAttribute("position").count).toBe(24);
    expect(geometry.index?.count).toBe(36);
  });

  it("takes an explicit depth and keeps it centred", () => {
    const geometry = createExtrudedCardGeometry(4, 4, 2.5);
    const box = new THREE.Box3().setFromBufferAttribute(
      geometry.getAttribute("position") as THREE.BufferAttribute,
    );
    expect(box.min.z).toBeCloseTo(-1.25, 9);
    expect(box.max.z).toBeCloseTo(1.25, 9);
  });

  it("rejects degenerate dimensions instead of silently flattening", () => {
    expect(() => createExtrudedCardGeometry(0, 10)).toThrow(RangeError);
    expect(() => createExtrudedCardGeometry(10, 0)).toThrow(RangeError);
    expect(() => createExtrudedCardGeometry(10, 10, 0)).toThrow(RangeError);
    expect(() => createExtrudedCardGeometry(-1, 10)).toThrow(RangeError);
    expect(() => createExtrudedCardGeometry(Number.NaN, 10)).toThrow(RangeError);
    expect(() => createExtrudedCardGeometry(10, Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});

describe("createCardTerminal", () => {
  it("stands exactly at the caller's position — never re-projected onto a face", () => {
    // The point sits on the thickness centre (z = 0) of a card, i.e. in
    // the MIDDLE of the slab. Moving it to the front face (+depth/2) is
    // the defect this pins against.
    const position: [number, number, number] = [42, -7, 0];
    const terminal = createCardTerminal({ position, direction: [1, 0, 0] });
    expect(terminal.position.toArray()).toEqual(position);
    // And in WORLD space too, under a transformed parent.
    const parent = new THREE.Group();
    parent.position.set(100, 0, 0);
    parent.add(terminal);
    const origin = new THREE.Vector3();
    terminal.getWorldPosition(origin);
    expect(origin.toArray()).toEqual([142, -7, 0]);
  });

  it("points its barrel axis along the caller's direction", () => {
    const direction: [number, number, number] = [1, 0, 0];
    const terminal = createCardTerminal({ position: [0, 0, 0], direction });
    terminal.updateMatrixWorld(true);
    const barrel = terminal.getObjectByName("terminal-barrel") as THREE.Mesh;
    expect(barrel).toBeTruthy();
    // Local +Y of a CylinderGeometry is its axis; the group maps it onto
    // the requested direction.
    const axis = new THREE.Vector3(0, 1, 0).applyQuaternion(terminal.quaternion);
    expect(axis.x).toBeCloseTo(1, 9);
    expect(axis.y).toBeCloseTo(0, 9);
    expect(axis.z).toBeCloseTo(0, 9);
    // The barrel is a cylinder: its own axis is +Y before the group turns it.
    const params = (barrel.geometry as THREE.CylinderGeometry).parameters;
    expect(params.radiusTop).toBeCloseTo(params.radiusBottom, 9);
    expect(params.height).toBeGreaterThan(0);
  });

  it("normalises the direction, so its magnitude never changes the stud", () => {
    const a = createCardTerminal({ position: [0, 0, 0], direction: [0, 0, 5] });
    const b = createCardTerminal({ position: [0, 0, 0], direction: [0, 0, 1] });
    const pa = (a.getObjectByName("terminal-barrel") as THREE.Mesh)
      .geometry as THREE.CylinderGeometry;
    const pb = (b.getObjectByName("terminal-barrel") as THREE.Mesh)
      .geometry as THREE.CylinderGeometry;
    expect(pa.parameters.height).toBeCloseTo(pb.parameters.height, 9);
    // Same rotation (quaternion maths is single-precision, hence 6 places).
    expect(a.quaternion.angleTo(b.quaternion)).toBeCloseTo(0, 6);
  });

  it("grows the stud OUTWARD from the attachment point, with the collar seated on it", () => {
    const position: [number, number, number] = [0, 0, 0];
    const radius = 2;
    const terminal = createCardTerminal({
      position,
      direction: [1, 0, 0],
      radius,
    });
    const box = worldBox(terminal);
    const collarHalf = (radius * 0.22) / 2; // the collar is a thin disc
    // The collar is a fastener seated IN the slab: half its thickness sits
    // behind the attachment plane, and nothing reaches further back than
    // that. The stud itself only ever grows outward.
    expect(box.min.x).toBeCloseTo(-collarHalf, 6);
    expect(box.max.x).toBeGreaterThan(radius);
    // The barrel's far end IS the terminal's far end.
    const barrel = terminal.getObjectByName("terminal-barrel") as THREE.Mesh;
    const barrelLength = (barrel.geometry as THREE.CylinderGeometry).parameters.height;
    expect(box.max.x - barrelLength).toBeCloseTo(0, 6);
  });

  it("builds a barrel plus an obviously wider washer ring", () => {
    const terminal = createCardTerminal({
      position: [0, 0, 0],
      direction: [0, 1, 0],
      radius: 2,
    });
    const barrel = terminal.getObjectByName("terminal-barrel") as THREE.Mesh;
    const washer = terminal.getObjectByName("terminal-washer") as THREE.Mesh;
    expect(barrel).toBeTruthy();
    expect(washer, "the collar is what makes the join read as a terminal").toBeTruthy();
    const barrelRadius = (barrel.geometry as THREE.CylinderGeometry).parameters.radiusTop;
    const washerRadius = (washer.geometry as THREE.CylinderGeometry).parameters.radiusTop;
    expect(barrelRadius).toBeCloseTo(2, 9);
    // "Obvious" = at least 1.5× the barrel, or it reads as a seam.
    expect(washerRadius / barrelRadius).toBeGreaterThanOrEqual(1.5);
    // The washer is the THIN disc: a chunky one would be a second barrel.
    const washerHeight = (washer.geometry as THREE.CylinderGeometry).parameters.height;
    expect(washerHeight).toBeLessThan(barrelRadius);
  });

  it("uses the caller's colour and radius", () => {
    const terminal = createCardTerminal({
      position: [1, 2, 3],
      direction: [0, 0, 1],
      radius: 5,
      color: "#ff0000",
    });
    const barrel = terminal.getObjectByName("terminal-barrel") as THREE.Mesh;
    const material = barrel.material as THREE.MeshStandardMaterial;
    expect(material.color.getHexString()).toBe("ff0000");
    // The collar scales WITH the barrel (a fixed collar would vanish on a
    // fat stud and swamp a thin one).
    const washer = terminal.getObjectByName("terminal-washer") as THREE.Mesh;
    const barrelRadius = (barrel.geometry as THREE.CylinderGeometry).parameters.radiusTop;
    const washerRadius = (washer.geometry as THREE.CylinderGeometry).parameters.radiusTop;
    expect(barrelRadius).toBeCloseTo(5, 9);
    expect(washerRadius).toBeGreaterThan(barrelRadius);
  });

  it("defaults to a neutral hardware tint, not a palette token", () => {
    const terminal = createCardTerminal({ position: [0, 0, 0], direction: [0, 0, 1] });
    const barrel = terminal.getObjectByName("terminal-barrel") as THREE.Mesh;
    const material = barrel.material as THREE.MeshStandardMaterial;
    expect(material.color.getHexString()).toBe("b9c2d0");
  });

  it("rejects unusable specs rather than building a broken stud", () => {
    expect(() => createCardTerminal({ position: [0, 0, 0], direction: [0, 0, 0] })).toThrow(
      RangeError,
    );
    expect(() =>
      createCardTerminal({ position: [0, 0, Number.NaN], direction: [0, 0, 1] }),
    ).toThrow(TypeError);
    expect(() =>
      createCardTerminal({ position: [0, 0] as unknown as [number, number, number], direction: [0, 0, 1] }),
    ).toThrow(TypeError);
    expect(() =>
      createCardTerminal({ position: [0, 0, 0], direction: [0, 0, 1], radius: 0 }),
    ).toThrow(RangeError);
    expect(() =>
      createCardTerminal({ position: [0, 0, 0], direction: [0, 0, 1], radius: -2 }),
    ).toThrow(RangeError);
  });

  it("hands ownership to the caller: disposeCardSubtree frees every resource once", () => {
    const card = new THREE.Mesh(
      createExtrudedCardGeometry(20, 10),
      new THREE.MeshStandardMaterial(),
    );
    const terminal = createCardTerminal({ position: [0, 0, 0], direction: [1, 0, 0] });
    card.add(terminal);
    // Count dispose events PER RESOURCE (by uuid): three.js re-emits one
    // per call, so a naive per-mesh loop would give the shared terminal
    // material two events — the double free this pins against. The shared
    // material is reached twice by traverse(), so it is listened to ONCE.
    const events = new Map<string, number>();
    const seen = new Set<unknown>();
    const count = (resource: THREE.BufferGeometry | THREE.Material, kind: string) => {
      const key = `${kind}:${resource.uuid}`;
      if (!seen.has(resource)) {
        seen.add(resource);
        resource.addEventListener("dispose", () => events.set(key, (events.get(key) ?? 0) + 1));
      }
      return key;
    };
    const geometries: string[] = [];
    const materials: string[] = [];
    card.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.geometry) return;
      geometries.push(count(mesh.geometry, "geometry"));
      const material = mesh.material as THREE.Material;
      materials.push(count(material, "material"));
    });
    // Three meshes, three geometries, but only TWO distinct materials: the
    // card's own + the ONE the barrel and collar share.
    expect(new Set(geometries).size).toBe(3);
    expect(new Set(materials).size).toBe(2);

    disposeCardSubtree(card);
    for (const key of events.keys()) {
      expect(events.get(key), key).toBe(1);
    }
    expect(events.size).toBe(5); // 3 geometries + 2 unique materials
    // Idempotent: a teardown that runs twice (unmount racing an explicit
    // dispose) must not emit a second round of events.
    disposeCardSubtree(card);
    for (const key of events.keys()) {
      expect(events.get(key), key).toBe(1);
    }
    // Null-tolerant: teardown paths call it on an already-cleared root.
    expect(() => disposeCardSubtree(null)).not.toThrow();
    expect(() => disposeCardSubtree(undefined)).not.toThrow();
  });

  it("disposes a card built from SEPARATE terminals independently", () => {
    // Two cards built independently must not share the "already disposed"
    // state (it lives on each resource, not in a module registry).
    const build = () => {
      const card = new THREE.Mesh(
        createExtrudedCardGeometry(8, 8),
        new THREE.MeshStandardMaterial(),
      );
      card.add(createCardTerminal({ position: [0, 0, 0], direction: [1, 0, 0] }));
      return card;
    };
    const first = build();
    const second = build();
    let firstEvents = 0;
    let secondEvents = 0;
    first.traverse((o) => (o as THREE.Mesh).geometry?.addEventListener("dispose", () => (firstEvents += 1)));
    second.traverse((o) => (o as THREE.Mesh).geometry?.addEventListener("dispose", () => (secondEvents += 1)));
    disposeCardSubtree(first);
    disposeCardSubtree(second);
    expect(firstEvents).toBe(3);
    expect(secondEvents).toBe(3);
  });
});
