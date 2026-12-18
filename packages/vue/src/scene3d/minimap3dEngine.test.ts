import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";

import type { Board3DEngine } from "../components/HkBoard3D";
import {
  isMinimap3DEngine,
  type Minimap3DControls,
  type Minimap3DEngine,
  type Minimap3DObjectDef,
} from "./minimap3dEngine";

/**
 * The minimap's NARROW engine contract.
 *
 * HkMinimap3D used to require the full `Board3DEngine` (~40 members) to
 * render a second camera onto a scene. That made every non-board consumer
 * — a SCADA board with its own three runtime — write dead members to
 * satisfy a type it never used, and it made the minimap's real dependency
 * invisible. These tests pin the narrow contract in both directions:
 *
 *  - a CUSTOM runtime implementing only the seven members must type-check
 *    and be accepted;
 *  - a `Board3DEngine` must stay structurally assignable, so the
 *    extraction is additive for existing consumers;
 *  - the contract must NOT smuggle in `renderer` or the board's unrelated
 *    surfaces (the minimap owns its renderer).
 *
 * MUT:minimap-narrow-surface — making the polar window optional breaks the
 * type gate, while removing any one of the seven runtime members breaks the
 * custom-engine acceptance check; restoring the full board stays assignable.
 */

/** A hand-written custom runtime: exactly the contract, nothing else. */
function customEngine(): Minimap3DEngine {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 4 / 3, 0.1, 500);
  const target = new THREE.Vector3();
  const controls: Minimap3DControls = {
    target,
    enabled: true,
    minPolarAngle: 0,
    maxPolarAngle: Math.PI,
    rotateLeft: () => {},
    rotateUp: () => {},
    dollyIn: () => {},
    dollyOut: () => {},
    update: () => {},
  };
  return {
    scene,
    camera,
    controls,
    objects: () => new Map<string, Minimap3DObjectDef>(),
    flyTo: () => {},
    applyCameraConfig: () => {},
    addPostRender: () => () => {},
  };
}

describe("Minimap3DEngine — the narrow contract", () => {
  it("is satisfied by a custom runtime that implements only the seven members", () => {
    const engine = customEngine();
    expect(isMinimap3DEngine(engine)).toBe(true);
    // The runtime is a REAL three scene graph, not a stub shape.
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    engine.scene.add(mesh);
    expect(engine.scene.children).toContain(mesh);
    expect(engine.camera).toBeInstanceOf(THREE.PerspectiveCamera);
  });

  it("requires the polar window the axis-end snap reads", () => {
    // The snap asks "can the window reach this pole?" — without the window
    // it would offer views the host forbids. Type-level + runtime-level.
    const controls: Minimap3DControls = customEngine().controls;
    const angles: [number, number] = [controls.minPolarAngle, controls.maxPolarAngle];
    expect(angles).toHaveLength(2);
    type HasPolarWindow = Minimap3DControls extends {
      minPolarAngle: number;
      maxPolarAngle: number;
    }
      ? true
      : false;
    const has: HasPolarWindow = true;
    expect(has).toBe(true);
  });

  it("does not require a renderer (the minimap owns its own GL surface)", () => {
    type RequiresRenderer = Minimap3DEngine extends { renderer: unknown } ? true : false;
    const requiresRenderer: RequiresRenderer = false;
    expect(requiresRenderer).toBe(false);
    // Nor the board's unrelated surfaces: models, ground, lighting…
    type RequiresModelSurface = Minimap3DEngine extends { loadModel: unknown } ? true : false;
    const requiresModels: RequiresModelSurface = false;
    expect(requiresModels).toBe(false);
    type RequiresGround = Minimap3DEngine extends { setGround: unknown } ? true : false;
    const requiresGround: RequiresGround = false;
    expect(requiresGround).toBe(false);
  });

  it("stays structurally compatible with the full board engine", () => {
    // Reverse direction: every board engine is a minimap engine. Declared
    // as a type-level probe because vue-tsc compiles this file — dropping
    // a member from Board3DEngine (or widening the narrow contract beyond
    // it) fails the gate here instead of in a consumer's build.
    type BoardIsMinimap = Board3DEngine extends Minimap3DEngine ? true : false;
    const boardIsMinimap: BoardIsMinimap = true;
    expect(boardIsMinimap).toBe(true);
    // …and swapping the prop type is what the component actually accepts:
    // a value typed as Board3DEngine must pass a Minimap3DEngine slot.
    const fromBoard = (engine: Board3DEngine): Minimap3DEngine => engine;
    expect(typeof fromBoard).toBe("function");
  });

  it("narrows object defs to what the map samples (position + marker)", () => {
    const def: Minimap3DObjectDef = {
      object: new THREE.Object3D(),
      content: false,
      marker: "cube",
      markerColor: "#7ecbff",
    };
    expect(def.marker).toBe("cube");
    // Extra board-only fields are NOT part of the narrow contract: a
    // custom runtime has no picking, no labels and no hover frame.
    type HasPicking = Minimap3DObjectDef extends { pickable: unknown } ? true : false;
    const hasPicking: HasPicking = false;
    expect(hasPicking).toBe(false);
  });

  it("guards the runtime shape without a three import of its own", () => {
    expect(isMinimap3DEngine(null)).toBe(false);
    expect(isMinimap3DEngine({})).toBe(false);
    expect(isMinimap3DEngine({ scene: {}, camera: {}, controls: {} })).toBe(false);
    const engine = customEngine();
    expect(isMinimap3DEngine({ ...engine, addPostRender: undefined })).toBe(false);
    expect(isMinimap3DEngine({ ...engine, flyTo: undefined })).toBe(false);
    const spy = vi.fn();
    expect(isMinimap3DEngine({ ...engine, flyTo: spy })).toBe(true);
  });
});
