/**
 * minimap3dEngine — the NARROW engine contract `HkMinimap3D` actually
 * consumes, extracted so a consumer with its OWN three runtime (a SCADA
 * board, a bespoke scene) can host the minimap without pretending to be
 * the full `Board3DEngine`.
 *
 * Why a separate type rather than "just use Board3DEngine": the board's
 * interface is ~40 members (models, ground, lighting, environment,
 * presets, projection…). The minimap reads exactly seven of them, and
 * never the renderer — it owns its own `WebGLRenderer` on its own canvas
 * and only borrows the SCENE, the main camera and the orbit controls. A
 * custom runtime that implemented the other thirty-odd members would be
 * writing dead code to satisfy a type, which is precisely the coupling
 * this contract removes.
 *
 * `Board3DEngine` remains structurally assignable to this interface (it
 * declares every member with a compatible type), so existing consumers
 * pass a board engine exactly as before — the extraction is additive.
 */

import type * as THREE from "three";

/** One registered content item, as far as the minimap is concerned. */
export interface Minimap3DObjectDef {
  /** The scene-graph root. The minimap samples its WORLD position and
   *  bounding sphere to place and size its marker; it never mutates it. */
  object: THREE.Object3D;
  /** Count toward the auto-fit radius (default true). A decorative object
   *  that should not blow up the fit radius sets this false. */
  content?: boolean;
  /** Marker shape in the map (default `"dot"`); `"none"` hides it. */
  marker?: "dot" | "cube" | "none";
  /** Marker colour (any CSS colour; default the minimap's own accent). */
  markerColor?: string;
}

/** The orbit-controls subset the minimap steers. OrbitControls satisfies
 *  it structurally; a custom runtime only has to provide these members. */
export interface Minimap3DControls {
  /** The orbit target (the point the eye looks at, in world units). */
  target: THREE.Vector3;
  /** Whether the board accepts steering (`false` makes the map and the
   *  view controller read-outs only). */
  enabled: boolean;
  /** Orbit elevation window in RADIANS from the scene's +Y axis
   *  (OrbitControls' own polar window). The axis-end snap asks for the
   *  pose of a pole the window cannot reach and stays inert when the
   *  answer is `null` — that is how "a globe pinned to its equator never
   *  offers a pole view" works, so the window is part of the contract and
   *  a host that omits it would silently offer unreachable views. */
  minPolarAngle: number;
  maxPolarAngle: number;
  rotateLeft(angle: number): void;
  rotateUp(angle: number): void;
  dollyIn(scale: number): void;
  dollyOut(scale: number): void;
  /** Apply the controls' pending state to the camera now. OrbitControls
   *  does this by running `lookAt` and emitting its `change` event, which
   *  is exactly what a demand-rendered host listens to — the view
   *  controller writes `camera.up` and calls this so a roll shows on the
   *  frame the pointer moved instead of waiting for the next unrelated
   *  change. A host that renders continuously (the board) satisfies it with
   *  OrbitControls' own method; a custom runtime must forward to whatever
   *  re-applies its controls. */
  update(): void;
}

/** The camera-config subset the view controller writes through. */
export interface Minimap3DCameraConfig {
  /** Field of view in degrees. Anything not finite / not inside (0, 180)
   *  is ignored by the host's own implementation. */
  fov?: number;
}

/**
 * Everything `HkMinimap3D` touches on its host runtime. Implement THIS to
 * put the minimap on a non-board scene:
 *
 * ```ts
 * const engine: Minimap3DEngine = {
 *   scene, camera, controls,
 *   objects: () => registry,
 *   flyTo: (p, t, ms) => flyCamera(p, t, ms),
 *   applyCameraConfig: (cfg) => setFov(cfg.fov),
 *   addPostRender: (fn) => onFrame(fn),
 * };
 * ```
 *
 * Note what is absent: `renderer`. The minimap owns its renderer; a host
 * that is asked for one would be handing over a GL surface the minimap
 * never reads.
 */
export interface Minimap3DEngine {
  /** The scene the minimap renders (the HOST's scene — the map is a
   *  second camera onto it, never a copy). */
  readonly scene: THREE.Scene;
  /** The MAIN camera. The map orbits a sphere centred on it and the view
   *  controller reads its pose (direction, up, fov). */
  readonly camera: THREE.PerspectiveCamera;
  /** The main orbit controls the view controller steers. */
  readonly controls: Minimap3DControls;
  /** Snapshot of the registered content (the marker set). Mutating the
   *  returned map must not touch the host. */
  objects(): ReadonlyMap<string, Minimap3DObjectDef>;
  /** Animated camera flight; `durationMs = 0` snaps (and is how the map
   *  cancels one, so a grab is never overridden mid-gesture). */
  flyTo(
    position: [number, number, number],
    target: [number, number, number],
    durationMs?: number,
  ): void;
  /** Apply a camera configuration (the view controller writes the lens
   *  through this, so the host keeps its own clamping policy). */
  applyCameraConfig(cfg: Minimap3DCameraConfig): void;
  /** Post-render hook — the minimap subscribes its frame here. Returns the
   *  disposer. */
  addPostRender(fn: () => void): () => void;
}

/**
 * Structural guard used by consumers whose engine type is wider:
 *
 * ```ts
 * <HkMinimap3D engine={boardEngine satisfies Minimap3DEngine} />
 * ```
 *
 * (A plain `Board3DEngine` is assignable on its own; this exists so a
 * custom runtime can be CHECKED at the definition site rather than at the
 * JSX call.)
 */
export function isMinimap3DEngine(value: unknown): value is Minimap3DEngine {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<Minimap3DEngine>;
  return (
    !!candidate.scene &&
    !!candidate.camera &&
    !!candidate.controls &&
    typeof candidate.objects === "function" &&
    typeof candidate.flyTo === "function" &&
    typeof candidate.applyCameraConfig === "function" &&
    typeof candidate.addPostRender === "function"
  );
}
