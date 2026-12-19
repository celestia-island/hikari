import { describe, expect, it } from "vitest";

import * as barrel from "./index";

/**
 * The public surface of the 3D board, pinned.
 *
 * hikari ships SOURCE (package main = src/index.ts), so a consumer's
 * `vue-tsc` compiles this barrel and everything it re-exports. Two
 * halves matter and only one of them is testable at runtime:
 *
 *  - runtime names (components, constants, utils) — asserted below;
 *  - TYPE-only names (the engine handle, the object definition, the vec
 *    type) — a runtime assertion can never see them, so they are
 *    imported and used in this file instead: `vue-tsc --noEmit` covers
 *    every test file, which makes dropping a type export a gate failure
 *    rather than a silent break for consumers.
 */

type Engine = barrel.Board3DEngine;
type Def = barrel.Board3DObjectDef;
type Vec = barrel.Vec3;
type MinimapEngine = barrel.Minimap3DEngine;
type MinimapControls = barrel.Minimap3DControls;
type MinimapDef = barrel.Minimap3DObjectDef;
type FontSlot = barrel.Scene3DFontSlot;
type TerminalSpec = barrel.CardTerminalSpec;
type ModelOpts = barrel.Board3DModelOptions;
type CameraCfg = barrel.Board3DCameraConfig;
type FocusOpts = barrel.Board3DFocusOptions;
type ViewModeT = barrel.Board3DViewMode;
type StarBody = barrel.HkStarSystemBodyInput;
type StarSpec = barrel.HkStarSystemBodySpec;

// Type-only probes: these lines exist so the checker resolves the three
// exported types through the barrel itself.
const engineProbe: Engine | null = null;
const defProbe: Def | null = null;
const vecProbe: Vec = [0, 0, 0];
const minimapEngineProbe: MinimapEngine | null = null;
const minimapControlsProbe: MinimapControls | null = null;
const minimapDefProbe: MinimapDef | null = null;
const fontSlotProbe: FontSlot = "mono";
const terminalProbe: TerminalSpec = { position: [0, 0, 0], direction: [0, 0, 1] };
// A board engine must stay usable wherever the narrow contract is asked
// for — that is what makes extracting it additive rather than a break.
const narrowOf = (engine: Engine): MinimapEngine => engine;
void minimapEngineProbe;
void minimapControlsProbe;
void minimapDefProbe;
void fontSlotProbe;
void terminalProbe;
void narrowOf;
const modelProbe: ModelOpts | null = null;
const cameraProbe: CameraCfg = { fov: 45 };
const focusProbe: FocusOpts = { padding: 1.6, lateralBias: 0 };
const viewModeProbe: ViewModeT = "orbit";
const starBodyProbe: StarBody = {
  id: "node-1", label: "Node One", role: "planet", status: "Online", online: true,
};
const starSpecProbe: StarSpec | null = null;
void starBodyProbe;
void starSpecProbe;
void engineProbe;
void defProbe;
void vecProbe;
void modelProbe;
void cameraProbe;
void focusProbe;
void viewModeProbe;

describe("hikari barrel — 3D board surface", () => {
  it("exports the board, minimap and star-system business component", () => {
    expect(barrel.HkBoard3D).toBeTruthy();
    expect(barrel.HkMinimap3D).toBeTruthy();
    expect(barrel.HkStarSystem).toBeTruthy();
    expect(barrel.HStarSystem).toBe(barrel.HkStarSystem);
  });

  it("exports the helper-layer constant consumers need for own decoration", () => {
    expect(barrel.BOARD3D_HELPERS_LAYER).toBe(1);
  });

  it("exports the main-camera gizmo layer and the hover-frame geometry", () => {
    // Consumers drawing their own main-camera-only affordance (and the
    // tests pinning that the minimap never sees one) need the layer; the
    // corner-bracket maths is shared so a bespoke frame matches the
    // built-in one.
    expect(barrel.BOARD3D_MAIN_LAYER).toBe(2);
    expect(typeof barrel.hoverBoxSegments).toBe("function");
    expect(barrel.hoverBoxSegments([1, 1, 1])).toHaveLength(48 * 3);
    for (const name of [
      "HOVER_BOX_ARM_RATIO",
      "HOVER_BOX_PADDING",
      "HOVER_BOX_MIN_EXTENT_RATIO",
    ] as const) {
      expect(typeof (barrel as Record<string, unknown>)[name], name).toBe("number");
    }
  });

  it("exports the scene3d utilities (palette, orbit, fit, zoom)", () => {
    const fns = [
      "hashIdToUnit",
      "lerpPalette",
      "paletteColorForId",
      "orbitDelta",
      "sphericalPosition",
      "fitDistance",
      "viewPlaneHalfExtents",
      "planeCorners",
      "clampMinimapZoom",
    ] as const;
    for (const name of fns) {
      expect(typeof (barrel as Record<string, unknown>)[name], name).toBe("function");
    }
  });

  it("exports the GLB model layer", () => {
    expect(typeof barrel.ModelLayer).toBe("function");
    // The engine's model surface is part of that contract.
    const engineMethods = [
      "loadModel",
      "setModelOpacity",
      "highlightModel",
      "clearHighlights",
      "modelObject",
      "modelWorldPosition",
      "removeModel",
    ] as const;
    const engine = null as Engine | null;
    void engine;
    // Type-level: the methods exist on Board3DEngine (vue-tsc covers this
    // file, so a rename breaks the gate rather than a consumer).
    type HasModelSurface = Engine extends Record<(typeof engineMethods)[number], unknown>
      ? true
      : false;
    const has: HasModelSurface = true;
    expect(has).toBe(true);
  });

  it("pins the engine's selection surface", () => {
    // `setSelection` is how a page keeps the 8-corner frame on its
    // selected object (the fleet sky's cube cursor). Type-level probe:
    // vue-tsc covers this file, so dropping the method breaks the gate
    // rather than the consumer's build.
    const engine = null as Engine | null;
    void engine;
    type HasSelection = Engine extends { setSelection(id: string | null): void }
      ? true
      : false;
    const has: HasSelection = true;
    expect(has).toBe(true);
  });

  it("exports the NARROW minimap engine contract", () => {
    // HkMinimap3D accepts a runtime with seven members, so a consumer with
    // its own three runtime (SCADA) can host the map without a board.
    // Type-only names vanish at runtime — the probes above keep them live
    // under vue-tsc; the guard is the runtime half of the contract.
    expect(typeof barrel.isMinimap3DEngine).toBe("function");
    const custom = {
      scene: null as unknown,
      camera: null as unknown,
      controls: { target: null, enabled: true, minPolarAngle: 0, maxPolarAngle: Math.PI },
      objects: () => new Map(),
      flyTo: () => {},
      applyCameraConfig: () => {},
      addPostRender: () => () => {},
    };
    // scene/camera are checked for presence only — the guard is about the
    // METHOD surface, not about owning three.
    expect(barrel.isMinimap3DEngine(custom)).toBe(false);
    expect(barrel.isMinimap3DEngine({ ...custom, scene: {}, camera: {} })).toBe(true);
    expect(barrel.isMinimap3DEngine(null)).toBe(false);
  });

  it("exports the scene-3D typography facility", () => {
    // One font truth: every canvas/WebGL text surface resolves its family
    // through the font context instead of restating a literal stack.
    expect(typeof barrel.resolveScene3DFontFamily).toBe("function");
    expect(typeof barrel.scene3DCanvasFont).toBe("function");
    expect(typeof barrel.scene3DFontString).toBe("function");
    expect(barrel.SCENE3D_FONT_VAR).toEqual({
      sans: "--font-sans",
      mono: "--font-mono",
      reading: "--font-reading",
    });
    // The canonical stacks ARE the font context's, not a second copy.
    expect(barrel.SCENE3D_FONT_STACK.sans).toBe(barrel.HIKARI_FONT_SANS);
    expect(barrel.SCENE3D_FONT_STACK.mono).toBe(barrel.HIKARI_FONT_MONO);
    expect(barrel.SCENE3D_FONT_STACK.reading).toBe(barrel.HIKARI_FONT_READING);
    expect(
      barrel.scene3DCanvasFont(null, { weight: 600, sizePx: 40 }),
    ).toBe(`600 40px ${barrel.HIKARI_FONT_SANS}`);
  });

  it("exports the extruded card node and its wiring terminal", () => {
    expect(barrel.CARD_NODE_DEFAULT_DEPTH).toBe(18);
    expect(typeof barrel.createExtrudedCardGeometry).toBe("function");
    expect(typeof barrel.createCardTerminal).toBe("function");
    expect(typeof barrel.disposeCardSubtree).toBe("function");
    // Through the barrel, the slab is still centred on z = 0 — the promise
    // a consumer's node layout depends on.
    const geometry = barrel.createExtrudedCardGeometry(10, 10);
    try {
      geometry.computeBoundingBox();
      const box = geometry.boundingBox!;
      expect(box.min.z + box.max.z).toBeCloseTo(0, 6);
      expect(box.max.z - box.min.z).toBeCloseTo(barrel.CARD_NODE_DEFAULT_DEPTH, 6);
    } finally {
      geometry.dispose();
    }
    const terminal = barrel.createCardTerminal({
      position: [3, 4, 0],
      direction: [0, 0, 1],
    });
    try {
      expect(terminal.position.toArray()).toEqual([3, 4, 0]);
      expect(terminal.getObjectByName("terminal-washer")).toBeTruthy();
    } finally {
      barrel.disposeCardSubtree(terminal);
    }
  });

  it("exports the 3D edge's curve and tube with their defaults", () => {
    // A host sizing its own wiring reads the same defaults the builders use.
    expect(barrel.BEZIER_EDGE3D_DEFAULT_TENSION).toBe(0.5);
    expect(barrel.BEZIER_EDGE3D_DEFAULT_SAMPLES).toBe(32);
    expect(barrel.EDGE_TUBE_DEFAULT_RADIUS).toBe(0.8);
    expect(barrel.EDGE_TUBE_DEFAULT_DASH).toBe(8);
    expect(barrel.EDGE_TUBE_DEFAULT_GAP).toBe(6);
    expect(barrel.EDGE_TUBE_DEFAULT_SEGMENTS).toBe(64);
    expect(typeof barrel.createEdgeTube).toBe("function");
    expect(typeof barrel.createBezierEdge3D).toBe("function");
  });

  it("exports the minimap governance constants, drag sensitivity included", () => {
    // A consumer writing its own drag control needs the same sensitivity
    // the built-in one uses — it must not stay module-private.
    for (const name of [
      "MINIMAP_MIN_POLAR",
      "MINIMAP_MAX_POLAR",
      "MINIMAP_DRAG_RADIANS_PER_PX",
      "MINIMAP_ZOOM_STEP_PERCENT",
      "MINIMAP_MIN_ZOOM_PERCENT",
      "MINIMAP_MAX_ZOOM_PERCENT",
    ] as const) {
      expect(typeof (barrel as Record<string, unknown>)[name], name).toBe("number");
    }
  });
});
