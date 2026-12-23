/**
 * HkBoard3D — the shared 3D scene surface.
 *
 * The 3D counterpart of HkBoard: ONE world-camera canvas that every
 * scene-like page builds on (fleet star systems, holographic device
 * twins, demo facility corridors). The board owns the renderer, the
 * camera, the frame loop, picking, CSS2D labels, theme sync and the
 * stereoscopic minimap; the page owns the content:
 *
 *  - CAMERA: perspective + OrbitControls (damped orbit / wheel zoom /
 *    right-or-two-finger pan), orbit distance AND elevation windows,
 *    `frameAll` fit and animated `flyTo` — an equal
 *    `minPolarAngle`/`maxPolarAngle` pair locks the eye's elevation, so
 *    azimuth is the only ORBIT axis left; with panning off the scene
 *    then spins about the vertical axis (the turntable behaviour a globe
 *    picker needs);
 *  - CONTENT: `engine.setObject(id, def)` registers an Object3D as
 *    addressable content — it joins framing, minimap markers and (when
 *    `pickable`) raycast picking; `label` attaches a CSS2D chip that
 *    follows the object through orbits;
 *  - PICKING: click (press-release inside a 4 px slop) and hover both
 *    raycast the pickable set and surface the REGISTERED id (children
 *    walk up to the registered root via userData);
 *  - HOVER FRAME: the hovered object is wrapped in an 8-corner selection
 *    frame (default ON, see the `hoverBox` prop) — the pointer marks what
 *    it is aiming at instead of resizing it; hovering the SELECTED body
 *    shows nothing extra (the selection frame is already there);
 *  - SELECTION FRAME: `engine.setSelection(id)` pins the same 8-corner
 *    frame on a registered object for as long as the selection lasts —
 *    the persistent counterpart of the hover frame, tinted with the
 *    theme's primary instead of the text channel (user direction
 *    2026-10-01: the fleet sky marks its selection with the cube cursor,
 *    never with a ring). The frame survives the object being removed and
 *    re-registered under the same id (a roster rebuild re-measures), and
 *    only `setSelection(null)` clears it;
 *  - LABELS: a CSS2DRenderer overlay — HTML chips that track world
 *    anchors, pointer-events opt-in per chip so drags still orbit;
 *  - MINIMAP: HkMinimap3D pinned bottom-right — a second, stereoscopic
 *    renderer onto the SAME scene with the main camera glyph, its view
 *    plane and content markers layered in; minimapCollapsible lets the
 *    user fold it into the small map-icon button and
 *    minimapDefaultCollapsed mounts it folded. A button in its bar
 *    toggles the VIEW CONTROLLER (the navigation ball that steers this
 *    board's own OrbitControls, rolls the horizon and sets the lens);
 *    minimapDefaultMode mounts either way;
 *    zoomControls={false} drops the bar's − / percentage / + triple
 *    (the percentage is the MAP camera's own auto-fit radius, so on a
 *    perspective 3D scene it never moves) — the reset, mode toggle and
 *    collapse button stay (user ruling 2026-12-20);
 *  - THEME: scene background follows --color-background, re-read on
 *    data-mode / data-theme / style mutations; `engine.onTheme` lets the
 *    page re-tone its materials on the same signal. With the
 *    `transparentBackground` prop the canvas clears to transparent
 *    instead, so the page's own backdrop shows through the sky;
 *  - FALLBACK: no WebGL → the `fallback` slot (or a localized note) and
 *    an `error` event; nothing throws out of mount.
 *
 * The engine handle arrives through the `ready` event (and is mirrored
 * on the exposed ref) — EXACTLY once per mount, and only on success:
 * when WebGL is unavailable the board renders the `fallback` slot and
 * emits `error` instead, so a consumer registers its content from the
 * ready handler and treats `error` as the inert path.
 *
 * OWNERSHIP: `setObject` hands the Object3D to the board, which adds it
 * to the engine scene — an object that already had a parent is detached
 * from it (three's `Object3D.add` semantics) and that parent is NOT
 * restored when the id is cleared. The board also assumes one id per
 * Object3D: registering the same object under a second id is allowed,
 * but picking always resolves the LAST id, so alias registrations are
 * best avoided. The board never disposes consumer objects — whoever
 * created them disposes them.
 *
 * Everything the engine hands out stays live —
 * scene, camera, controls — so pages with deeper needs (the holographic
 * twin's lighting/world/assets stack) build directly on them.
 */

import {
  defineComponent,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
  type PropType,
} from "vue";

import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { CSS2DObject, CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer.js";

import { useI18n } from "../i18n/context";
import { ModelLayer, type Board3DModelOptions } from "../scene3d/modelLayer";
import { createGround, type Board3DGroundConfig, type GroundHandle } from "../scene3d/ground";
import {
  LightingRig,
  type Board3DLightingDescriptor,
  type LightingRigOptions,
} from "../scene3d/lighting";
import { BOARD3D_HELPERS_LAYER, BOARD3D_MAIN_LAYER, fitDistance } from "../utils/scene3d";
import { asPropType } from "../utils/typing";
import {
  createHoverBox,
  isVisibleInHierarchy,
  type HoverBoxHandle,
} from "./board3dHoverBox";
import HkMinimap3D, { type Minimap3DMode } from "./HkMinimap3D";
import "./HkBoard3D.scss";

export { BOARD3D_HELPERS_LAYER, BOARD3D_MAIN_LAYER };

export interface Board3DObjectDef {
  /** The scene-graph root for this content item. The board adds/removes
   *  it from the scene; the page keeps animating it in place. */
  object: THREE.Object3D;
  /** Join the raycast picking set (default true). */
  pickable?: boolean;
  /** Count toward frameAll / minimap auto-fit bounds (default true). */
  content?: boolean;
  /** HTML chip rendered through the CSS2D overlay, attached as a child of
   *  `object` so it follows every animation for free. */
  label?: HTMLElement;
  /** Local offset of the label anchor (default [0, 0, 0]). */
  labelOffset?: [number, number, number];
  /** Minimap marker shape (default "dot"); "none" hides it there. */
  marker?: "dot" | "cube" | "none";
  /** Minimap marker colour (any CSS colour; default theme primary). */
  markerColor?: string;
  /** What the hover frame wraps, measured inside `object`'s space
   *  (default `object` itself). Point it at the body mesh when satellites,
   *  coronas or other decoration should stay outside the box, or pass
   *  `null` to opt this object out of the frame entirely. */
  frameObject?: THREE.Object3D | null;
}

export interface Board3DEngine {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  readonly renderer: THREE.WebGLRenderer;
  /** Pre-render hook (page animations); returns the disposer. */
  addTick(fn: (dt: number, elapsed: number) => void): () => void;
  /** Post-render hook (the minimap lives here); returns the disposer. */
  addPostRender(fn: () => void): () => void;
  setObject(id: string, def: Board3DObjectDef | null): void;
  /** Pin the persistent 8-corner selection frame on the registered
   *  object `id` (`null` clears it). The frame is independent of the
   *  pointer: it rides the object through orbits and rebuilds, hides
   *  while the object is absent or unmeasurable, and re-measures when
   *  the id is re-registered. It marks what the page SELECTED — a
   *  `pickable: false` object is marked all the same (pointer
   *  reachability is a hover concern, not a selection one). Selecting
   *  an object also suppresses the HOVER frame on that same object —
   *  the selection frame is already marking it. */
  setSelection(id: string | null): void;
  /** Snapshot of the registered content (the minimap's marker set).
   *  Mutating it does not touch the board — register through
   *  `setObject` instead. */
  objects(): ReadonlyMap<string, Board3DObjectDef>;
  /** Animated camera flight; a user grab cancels it. */
  flyTo(
    position: [number, number, number],
    target: [number, number, number],
    durationMs?: number,
  ): void;
  /** Fit the camera onto every visible content object; a no-op
   *  while nothing frameable is registered. */
  frameAll(padding?: number, durationMs?: number): void;
  /** World → canvas CSS pixels; `visible` = inside the frustum. */
  projectToScreen(p: [number, number, number]): { x: number; y: number; visible: boolean };
  /** Re-tone hook fired on theme mutations (and once immediately);
   *  the returned disposer detaches it. */
  onTheme(cb: (bg: string, primary: string) => void): () => void;

  // ── Models (GLB) ─────────────────────────────────────────────────────
  /** Load (or replace) a GLB under `id`; resolves to its root, or null
   *  when the parse failed, a newer load superseded it, or the board is
   *  already disposed (an engine held past unmount resolves "nothing
   *  loaded" instead of throwing). Registration with the board (framing,
   *  picking, minimap) is the caller's job via `setObject(id, { object })`. */
  loadModel(id: string, opts: Board3DModelOptions): Promise<THREE.Group | null>;
  /** Opacity 0..1 for a loaded model. */
  setModelOpacity(id: string, opacity: number): void;
  /** Emissive highlight; `clearHighlights()` restores every model. */
  highlightModel(id: string, color?: number): void;
  clearHighlights(): void;
  /** Loaded model root (null when absent). */
  modelObject(id: string): THREE.Object3D | null;
  /** World-space position of a loaded model. */
  modelWorldPosition(id: string): [number, number, number] | null;
  /** Remove and dispose a loaded model. */
  removeModel(id: string): void;

  // ── Camera policy ────────────────────────────────────────────────────
  /** Apply a camera configuration (fov/near/far/pose); non-finite
   *  values are ignored and a degenerate fov falls back to the default. */
  applyCameraConfig(cfg: Board3DCameraConfig): void;
  /** Fly the camera so a sphere of `radius` at `target` fills the view
   *  from the framing angle; `opts` carries the policy knobs (padding,
   *  lateral bias along the view's right axis). */
  flyToFocus(
    target: [number, number, number],
    radius: number,
    durationMs?: number,
    opts?: Board3DFocusOptions,
  ): void;
  /** Preset flights: `topdown` parks the camera above the current
   *  target; `orbit` returns to the pose saved when topdown began.
   *  Pass durationMs 0 to snap. */
  setViewMode(mode: Board3DViewMode, durationMs?: number): void;
  /** The last preset (a free orbit does not clear `orbit`). */
  viewMode(): Board3DViewMode;

  // ── World ────────────────────────────────────────────────────────────
  /** Build (or rebuild) the ground: a shadow catcher plus the shader
   *  grid. `frameAll` refits it to the framed content. */
  setGround(cfg: Board3DGroundConfig): void;
  setGroundVisible(v: boolean): void;
  /** Retarget the grid's fade/dot bounds onto a box (min/max corners). */
  fitGround(box: { min: [number, number, number]; max: [number, number, number] }): void;

  // ── Lighting ─────────────────────────────────────────────────────────
  /** Apply a lighting descriptor (ambient / directional / points). The
   *  rig is created on first use with the `lighting` prop's options. */
  applyLighting(desc: Board3DLightingDescriptor): void;
  /** Direct ambient control (overrides the descriptor's intensity). */
  setAmbientIntensity(v: number): void;
  /** Policy-driven sun (e.g. a wall-clock arc). */
  setSunState(
    pos: [number, number, number],
    color: [number, number, number],
    intensity: number,
  ): void;
  setNightFill(night: boolean): void;
  /** Resize the shadow frustum onto the scene extent. */
  setShadowBounds(extent: number, targetX?: number, targetZ?: number): void;

  // ── Environment ──────────────────────────────────────────────────────
  /** `studio` sets a procedural PBR environment (PMREM RoomEnvironment)
   *  so standard materials catch reflections; `none` clears it. */
  applyEnvironment(preset: "studio" | "none"): void;
}

export interface Board3DCameraConfig {
  fov?: number;
  near?: number;
  far?: number;
  position?: [number, number, number];
  target?: [number, number, number];
  /** Orbit distance window (normalized when reversed). */
  minDistance?: number;
  maxDistance?: number;
}

export interface Board3DFocusOptions {
  /** Distance multiplier (default 1.6 — generous, avoids claustrophobia). */
  padding?: number;
  /** Camera shift along the view's right axis, world units. */
  lateralBias?: number;
}

export type Board3DViewMode = "orbit" | "topdown";

const CLICK_SLOP_PX = 4;

/** Procedural PBR environment so standard materials catch reflections. */
function studioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const tex = pmrem.fromScene(room, 0.04).texture;
  pmrem.dispose();
  room.dispose?.();
  return tex;
}

/** How many frames to wait before re-measuring a hovered target that had
 *  nothing measurable (≈ 100 ms at 60 fps): fast enough that content
 *  streaming in under a resting pointer gets its frame, slow enough that
 *  an unmeasurable target costs one subtree walk per interval instead of
 *  one per frame. */
const HOVER_BOX_RETRY_FRAMES = 6;

/** A pose component is usable only if all three numbers are finite. */
function isFiniteVec3(v: readonly number[] | undefined): v is readonly [number, number, number] {
  return (
    Array.isArray(v) &&
    v.length >= 3 &&
    Number.isFinite(v[0]) &&
    Number.isFinite(v[1]) &&
    Number.isFinite(v[2])
  );
}

function readCssColor(varName: string, fallback: string): string {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return raw || fallback;
}

function cssRgbToColor(raw: string): THREE.Color {
  const parts = raw.split(/[\s,]+/).map(Number).filter((n) => Number.isFinite(n));
  return new THREE.Color(
    (parts[0] ?? 10) / 255,
    (parts[1] ?? 15) / 255,
    (parts[2] ?? 25) / 255,
  );
}

/** Perceived brightness of a palette triplet, 0 (black) … 1 (white). */
function colorLuminance(color: THREE.Color): number {
  return 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b;
}

/**
 * The hover frame's tint, taken from the page's own palette: the TEXT
 * channel in a dark room, the MUTED channel in a light one. That is the
 * user's rule — a whitish bracket over a night sky, a grey one over a day
 * sky — expressed with tokens rather than literals, so a consumer that
 * re-skins the palette re-skins the frame with it.
 */
function hoverFrameColor(background: THREE.Color): THREE.Color {
  const dark = colorLuminance(background) < 0.5;
  return cssRgbToColor(
    dark
      ? readCssColor("--color-text", "247 249 252")
      : readCssColor("--color-muted", "80 80 80"),
  );
}

/**
 * The selection frame's tint: the theme's PRIMARY channel on both modes.
 * It has to read apart from the hover frame (text/muted, i.e. near-white
 * over a night sky) at a glance — the selection is a statement about the
 * page's data, and primary is the one channel already reserved for
 * exactly that.
 */
function selectionFrameColor(): THREE.Color {
  return cssRgbToColor(readCssColor("--color-primary", "21 101 192"));
}

/** Orbit elevation window for the `minPolarAngle` / `maxPolarAngle` props:
 *  degrees in, radians out, clamped to the sphere's 0…180° range. A
 *  non-finite bound falls back to the OrbitControls default, and a
 *  reversed window normalises (same rule as the distance window) instead
 *  of leaving OrbitControls with min > max. */
function polarWindow(minDeg: number, maxDeg: number): { min: number; max: number } {
  const toRad = (deg: number) => (Math.min(180, Math.max(0, deg)) * Math.PI) / 180;
  const min = Number.isFinite(minDeg) ? toRad(minDeg) : 0;
  const max = Number.isFinite(maxDeg) ? toRad(maxDeg) : Math.PI;
  return { min: Math.min(min, max), max: Math.max(min, max) };
}

export default defineComponent({
  name: "HkBoard3D",
  props: {
    /** Wire orbit / zoom / pan gestures (picking always works). */
    interactive: { type: Boolean, default: true },
    /** Pin the stereoscopic minimap bottom-right. */
    minimap: { type: Boolean, default: true },
    /** Give the minimap the collapse affordance (minimize button in its
     *  zoom bar; folded state = the small map-icon button). */
    minimapCollapsible: { type: Boolean, default: false },
    /** Mount the minimap already folded (with minimapCollapsible the
     *  user can bring it back; the renderer then inits on first expand). */
    minimapDefaultCollapsed: { type: Boolean, default: false },
    /** Which minimap form the board mounts with: `"map"` (the
     *  stereoscopic renderer) or `"gizmo"` (the navigation ball — no GL
     *  surface until the user toggles back). The card's own toggle
     *  switches at any time. */
    minimapDefaultMode: {
      type: String as PropType<Minimap3DMode>,
      default: "map",
      validator: (value: unknown): boolean => value === "map" || value === "gizmo",
    },
    /** Show the minimap bar's − / percentage / + triple and its reset
     *  button (default true). The percentage is the MAP camera's own
     *  auto-fit radius, not this board's dolly, so on a perspective 3D
     *  scene it reads as a number that never moves however much the user
     *  zooms (user ruling 2026-12-18, SCADA 3D). The bar's mode toggle
     *  and collapse button stay either way; the wheel is untouched —
     *  it already dollies the main camera. */
    zoomControls: { type: Boolean, default: true },
    /** Vertical field of view in degrees. STATIC after mount (the
     *  camera is built in init; remount to change it). */
    fov: { type: Number, default: 45 },
    /** Starting eye / orbit target. STATIC after mount (a non-finite
     *  or short array falls back to the defaults). */
    initialPosition: {
      type: asPropType<[number, number, number]>(Array),
      default: () => [22, 16, 26],
    },
    initialTarget: {
      type: asPropType<[number, number, number]>(Array),
      default: () => [0, 0, 0],
    },
    /** Orbit distance window. STATIC after mount (applied to the
     *  controls once; a reversed window is normalised). */
    minDistance: { type: Number, default: 2 },
    maxDistance: { type: Number, default: 600 },
    /** Wire two-finger / right-drag panning. STATIC after mount. */
    enablePan: { type: Boolean, default: true },
    /** Orbit elevation window in DEGREES from the scene's +Y axis
     *  (OrbitControls' polar angle). STATIC after mount (applied to the
     *  controls once; at mount it is relaxed to 0…180° when the board
     *  mounts non-interactive, because an externally driven camera is
     *  never fought — the same rule as the distance window, and like that
     *  window it is NOT re-applied on a runtime `interactive` flip). The
     *  pair pins how far the eye
     *  may climb toward either pole; EQUAL values lock the elevation
     *  outright and leave azimuth as the only orbit axis — the turntable
     *  behaviour a globe or instrument board needs. A reversed window
     *  normalises; the default is the full 0…180° sphere. */
    minPolarAngle: { type: Number, default: 0 },
    maxPolarAngle: { type: Number, default: 180 },
    /** Options for the lighting rig created on first `applyLighting`
     *  (ambient floor, shadow map size). */
    lighting: {
      type: Object as PropType<LightingRigOptions>,
      default: () => ({}),
    },
    /** Keep the camera's near/far planes clipped to the framed extent
     *  (large scenes lose depth precision without it). */
    autoClipping: { type: Boolean, default: false },
    /** Wrap the hovered object in the 8-corner selection frame. Defaults
     *  ON: anything the pointer can select gets one, and `frameObject:
     *  null` opts a single object out. Turn it off for boards whose
     *  content is not "selected" at all. Hovering the object pinned by
     *  `engine.setSelection` draws no second frame — the selection
     *  frame is already there. */
    hoverBox: { type: Boolean, default: true },
    /** Clear the canvas to transparent instead of painting the theme
     *  background, so the page's own backdrop shows through the sky.
     *  STATIC after mount (the drawing buffer's alpha channel exists or
     *  it does not — remount to change it). */
    transparentBackground: { type: Boolean, default: false },
    /** Freeze the frame loop (content keeps its last pose). An animated
     *  flight issued while paused lands in a single jump on resume: the
     *  tween is evaluated against wall-clock time. Both pointer/selection
     *  frames are frozen with it: each keeps whatever it had painted
     *  until the loop resumes (nothing re-renders while paused). */
    paused: { type: Boolean, default: false },
  },
  emits: {
    ready: (_engine: Board3DEngine) => true,
    objectClick: (_id: string) => true,
    objectHover: (_id: string | null) => true,
    error: (_message: string) => true,
  },
  setup(props, { emit, expose, slots }) {
    const { t } = useI18n();
    const containerRef = ref<HTMLElement | null>(null);
    const canvasRef = ref<HTMLCanvasElement | null>(null);
    const failed = ref(false);
    const engineRef = shallowRef<Board3DEngine | null>(null);

    let renderer: THREE.WebGLRenderer | null = null;
    let labelRenderer: CSS2DRenderer | null = null;
    let scene: THREE.Scene | null = null;
    let camera: THREE.PerspectiveCamera | null = null;
    let controls: OrbitControls | null = null;
    let hoverFrame: HoverBoxHandle | null = null;
    let selectionFrame: HoverBoxHandle | null = null;
    let resizeObs: ResizeObserver | null = null;
    let themeObs: MutationObserver | null = null;
    let rafId = 0;
    let disposed = false;

    const tickHooks = new Set<(dt: number, elapsed: number) => void>();
    const postHooks = new Set<() => void>();
    const themeHooks = new Set<(bg: string, primary: string) => void>();
    const registry = new Map<string, Board3DObjectDef>();
    /** GLB mechanics (load/place/opacity/highlight) — created in init(). */
    let modelLayer: ModelLayer | null = null;
    let groundHandle: GroundHandle | null = null;
    let lightingRig: LightingRig | null = null;
    let envTexture: THREE.Texture | null = null;
    /** The pose to restore when leaving topdown. */
    let orbitPose: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
    let mode: "orbit" | "topdown" = "orbit";
    /** The CSS2D chip attached for a registered id — tracked so a
     *  re-register or a clear detaches it instead of stacking chips. */
    const labelTags = new Map<string, CSS2DObject>();
    const clock = new THREE.Timer();

    // ── picking state ─────────────────────────────────────────────────
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let hoverDirty = false;
    let lastHover: string | null = null;
    /** The id pinned by `engine.setSelection` (null = no selection). */
    let selectionId: string | null = null;
    let pressAt: { pointerId: number; x: number; y: number } | null = null;

    // ── camera tween ──────────────────────────────────────────────────
    let tween: {
      fromPos: THREE.Vector3;
      toPos: THREE.Vector3;
      fromTarget: THREE.Vector3;
      toTarget: THREE.Vector3;
      start: number;
      duration: number;
    } | null = null;

    function applyTheme(): void {
      const bgRaw = readCssColor("--color-background", "10 15 25");
      const primaryRaw = readCssColor("--color-primary", "21 101 192");
      const bg = cssRgbToColor(bgRaw);
      // Transparent mode keeps the TINT for the clear colour but drops
      // the scene backdrop and the clear ALPHA to 0, so the page's own
      // backdrop shows through (the renderer must have been mounted with
      // `alpha: true` — the prop is static for exactly this reason).
      if (scene) scene.background = props.transparentBackground ? null : bg;
      if (renderer) renderer.setClearColor(bg, props.transparentBackground ? 0 : 1);
      hoverFrame?.setColor(hoverFrameColor(bg));
      selectionFrame?.setColor(selectionFrameColor());
      for (const cb of themeHooks) cb(bgRaw, primaryRaw);
    }

    function refreshSize(): void {
      const el = containerRef.value;
      if (!el || !camera || !renderer) return;
      const w = Math.max(el.clientWidth, 1);
      const h = Math.max(el.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      labelRenderer?.setSize(w, h);
    }

    function pickAt(clientX: number, clientY: number): string | null {
      const el = canvasRef.value;
      if (!el || !camera || !scene) return null;
      // getBoundingClientRect is DRAWN pixels — correct even under a
      // scaled root (the 2D board's pxScale equivalent for raycasts).
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      ndc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      const pickables: THREE.Object3D[] = [];
      for (const [id, def] of registry) {
        if (def.pickable === false) continue;
        if (!def.object.userData.board3dId) def.object.userData.board3dId = id;
        pickables.push(def.object);
      }
      const hits = raycaster.intersectObjects(pickables, true);
      for (const hit of hits) {
        let node: THREE.Object3D | null = hit.object;
        while (node) {
          const id = node.userData?.board3dId as string | undefined;
          // `id !== undefined`, not truthiness: "" is a legal id.
          if (id !== undefined && registry.has(id)) return id;
          node = node.parent;
        }
      }
      return null;
    }

    const lastPointer = { x: 0, y: 0 };
    /** True while the frame has been measured for the current hover. The
     *  measurement is the expensive half, so it happens on hover change
     *  only — the per-frame half is one matrix composition. */
    let frameBound = false;
    /** Same latch/cooldown pair for the SELECTION frame (it re-measures
     *  when the selected id is re-registered, i.e. after a rebuild). */
    let selectionBound = false;
    let selectionCooldown = 0;
    /** Frames still to skip before the next measurement attempt while the
     *  hovered target has nothing measurable to wrap (content still
     *  streaming in). A permanently unmeasurable target — a group of
     *  sprites, content that stays hidden — must not turn the loop into a
     *  full subtree walk every frame. */
    let measureCooldown = 0;

    function onPointerMove(e: PointerEvent): void {
      hoverDirty = true;
      lastPointer.x = e.clientX;
      lastPointer.y = e.clientY;
    }

    /** Leaving the BOARD drops the hover: nothing is under the pointer any
     *  more, and a frame left hanging around reads as a stuck selection.
     *
     *  This listens on the CONTAINER, not the canvas, and that is the whole
     *  point: the CSS2D label chips and the minimap card sit ON TOP of the
     *  canvas as siblings, so a pointer moving from a body onto its own
     *  chip fires `pointerleave` on the canvas while the user is still
     *  "on" the object — a hover card opened from `objectHover` would slam
     *  shut as the user reached for it. */
    function onPointerLeave(): void {
      // Drop the PENDING pick as well: a move and a leave can land inside
      // one frame, and the loop would otherwise re-pick the stale position
      // and resurrect the hover after the pointer has left the board.
      hoverDirty = false;
      if (lastHover === null) return;
      lastHover = null;
      if (canvasRef.value) canvasRef.value.style.cursor = "";
      emit("objectHover", null);
    }

    function onPointerDown(e: PointerEvent): void {
      pressAt = { pointerId: e.pointerId, x: e.clientX, y: e.clientY };
      // Capture every press: up/cancel are only guaranteed while capture
      // holds, and without it a pointer released off-canvas would leave a
      // stale press to synthesize a phantom click (HkBoard's convention).
      canvasRef.value?.setPointerCapture?.(e.pointerId);
      tween = null; // a grab cancels any in-flight camera animation
    }

    function onPointerUp(e: PointerEvent): void {
      const p = pressAt;
      pressAt = null;
      if (!p) return;
      // Only the pressing pointer's release clicks; the slop stays the
      // Manhattan metric HkBoard uses (|dx| + |dy|).
      if (p.pointerId !== e.pointerId) return;
      if (Math.abs(e.clientX - p.x) + Math.abs(e.clientY - p.y) > CLICK_SLOP_PX) return;
      const id = pickAt(e.clientX, e.clientY);
      if (id) emit("objectClick", id);
    }

    function onPointerCancel(): void {
      // An aborted gesture must never synthesize a click: prune only.
      pressAt = null;
    }

    /** Capture-loss backstop: up/cancel are only guaranteed while pointer
     *  capture holds, so a pointer released without an up is pruned here
     *  (fires on the capture target and does not bubble → capture phase;
     *  a no-op after a normal up). */
    function onLostPointerCapture(): void {
      pressAt = null;
    }

    function easeInOutCubic(x: number): number {
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    }

    /**
     * Keep the hover frame on what the pointer is aiming at: measure once
     * per hover, then ride the target's world matrix.
     *
     * The frame is hidden — and the latch released, so the next frame
     * looks again — whenever there is nothing to mark: no hover, a cleared
     * id, `hoverBox: false`, an object re-registered as `pickable: false`
     * (the pointer can no longer select it), `frameObject: null`, or a
     * target the renderer is not drawing (hidden itself or under a hidden
     * ancestor). A target that measures to nothing measurable yet —
     * content still streaming in under a resting pointer — also stays
     * un-latched, which is what lets the frame appear when the content
     * finally lands.
     *
     * The SELECTED object is likewise unmarked: its selection frame is
     * already on, and two nested brackets around one body read as noise,
     * not information.
     */
    function syncHoverFrame(): void {
      if (!hoverFrame) return;
      const def = props.hoverBox && lastHover !== null && lastHover !== selectionId
        ? registry.get(lastHover)
        : undefined;
      const target = def ? (def.frameObject === null ? null : (def.frameObject ?? def.object)) : null;
      if (!def || def.pickable === false || !target || !isVisibleInHierarchy(target)) {
        hoverFrame.hide();
        frameBound = false;
        measureCooldown = 0;
        return;
      }
      if (!frameBound) {
        if (measureCooldown > 0) {
          measureCooldown -= 1;
          return;
        }
        frameBound = hoverFrame.attach(def.object, target);
        measureCooldown = frameBound ? 0 : HOVER_BOX_RETRY_FRAMES;
        return;
      }
      hoverFrame.refresh();
    }

    /**
     * The selection frame: the same measure-once / ride-the-world-matrix
     * contract as the hover frame, driven by `engine.setSelection`
     * instead of the pointer. It is deliberately STICKY — a removed id
     * (a roster rebuild strips and re-registers every body) hides the
     * frame for the interim and re-measures on re-registration, but the
     * selection itself only ever ends through `setSelection(null)`.
     */
    function syncSelectionFrame(): void {
      if (!selectionFrame) return;
      const def = selectionId !== null ? registry.get(selectionId) : undefined;
      const target = def ? (def.frameObject === null ? null : (def.frameObject ?? def.object)) : null;
      if (!def || !target || !isVisibleInHierarchy(target)) {
        selectionFrame.hide();
        selectionBound = false;
        selectionCooldown = 0;
        return;
      }
      if (!selectionBound) {
        if (selectionCooldown > 0) {
          selectionCooldown -= 1;
          return;
        }
        selectionBound = selectionFrame.attach(def.object, target);
        selectionCooldown = selectionBound ? 0 : HOVER_BOX_RETRY_FRAMES;
        return;
      }
      selectionFrame.refresh();
    }

    function frame(): void {
      if (disposed) return;
      rafId = requestAnimationFrame(frame);
      if (props.paused || !renderer || !scene || !camera) return;
      clock.update();
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsed();

      if (tween) {
        const t = Math.min(1, (performance.now() - tween.start) / tween.duration);
        const k = easeInOutCubic(t);
        camera.position.lerpVectors(tween.fromPos, tween.toPos, k);
        controls?.target.lerpVectors(tween.fromTarget, tween.toTarget, k);
        if (t >= 1) tween = null;
      }

      for (const fn of tickHooks) fn(dt, elapsed);
      controls?.update();

      if (hoverDirty) {
        hoverDirty = false;
        const id = pickAt(lastPointer.x, lastPointer.y);
        if (id !== lastHover) {
          lastHover = id;
          frameBound = false;
          measureCooldown = 0;
          if (canvasRef.value) {
            canvasRef.value.style.cursor = id ? "pointer" : "";
          }
          emit("objectHover", id);
        }
      }
      // After the tick hooks have posed the content, so the frame lands on
      // this frame's pose rather than the previous one.
      syncHoverFrame();
      syncSelectionFrame();

      renderer.render(scene, camera);
      labelRenderer?.render(scene, camera);
      for (const fn of postHooks) fn();
    }

    function init(): void {
      const canvas = canvasRef.value;
      const container = containerRef.value;
      if (!canvas || !container) return;

      scene = new THREE.Scene();
      // Both frames are pointer/selection affordances, not scenery: they
      // hang off the scene root (so they never join framing, markers or
      // picking) and ride the main-camera-only layer, keeping the minimap
      // render clean.
      hoverFrame = createHoverBox();
      hoverFrame.object.layers.set(BOARD3D_MAIN_LAYER);
      scene.add(hoverFrame.object);
      selectionFrame = createHoverBox();
      selectionFrame.object.layers.set(BOARD3D_MAIN_LAYER);
      scene.add(selectionFrame.object);
      // A degenerate fov (≤ 0 or ≥ 180) silently bricks the projection —
      // projectionMatrix[5] becomes Infinity/negative, projection and
      // picking return NaN, and nothing throws. Fall back to the default.
      const fov = Number.isFinite(props.fov) && props.fov > 0 && props.fov < 180 ? props.fov : 45;
      camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 4000);
      camera.layers.enable(BOARD3D_MAIN_LAYER);
      // Guard the initial pose too: a non-finite component (an untyped
      // caller passing a short/garbage array) would poison every
      // projection for the board's whole lifetime.
      const initPos = isFiniteVec3(props.initialPosition) ? props.initialPosition : [22, 16, 26];
      const initTarget = isFiniteVec3(props.initialTarget) ? props.initialTarget : [0, 0, 0];
      camera.position.set(initPos[0], initPos[1], initPos[2]);
      camera.lookAt(initTarget[0], initTarget[1], initTarget[2]);

      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        // Transparent backdrops need an alpha channel in the drawing
        // buffer — an `alpha: false` context would paint the cleared
        // pixels opaque black over the page. This is why the prop is
        // documented STATIC after mount.
        alpha: props.transparentBackground,
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.shadowMap.enabled = true;

      labelRenderer = new CSS2DRenderer();
      labelRenderer.domElement.style.position = "absolute";
      labelRenderer.domElement.style.inset = "0";
      labelRenderer.domElement.style.pointerEvents = "none";
      container.appendChild(labelRenderer.domElement);

      controls = new OrbitControls(camera, canvas);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      // A reversed window (min > max) is not rejected by OrbitControls —
      // it clamps the radius to `max(min, min(max, r))`, pinning the eye
      // at min forever and defeating every frameAll. Normalise instead.
      controls.minDistance = Math.min(props.minDistance, props.maxDistance);
      controls.maxDistance = Math.max(props.minDistance, props.maxDistance);
      // The elevation window: same normalisation discipline as the
      // distance window above, in degrees at the prop boundary. Equal
      // bounds pin the eye to one elevation (turntable/yaw-only orbit).
      const polar = polarWindow(props.minPolarAngle, props.maxPolarAngle);
      controls.minPolarAngle = polar.min;
      controls.maxPolarAngle = polar.max;
      controls.enablePan = props.enablePan;
      controls.target.set(initTarget[0], initTarget[1], initTarget[2]);
      controls.enabled = props.interactive;
      if (!props.interactive) {
        // An externally-driven camera (the board is just its renderer)
        // must not be fought by the orbit windows — the panel flies to
        // poses far beyond any interactive zoom range, from any
        // elevation. OrbitControls' update() clamps BOTH bounds every
        // frame regardless of `enabled`, so the elevation window has to
        // be relaxed here too, not just the radius.
        controls.minDistance = 0;
        controls.maxDistance = Infinity;
        controls.minPolarAngle = 0;
        controls.maxPolarAngle = Math.PI;
      }
      controls.update();

      applyTheme();
      themeObs = new MutationObserver(applyTheme);
      themeObs.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-mode", "data-theme", "style", "class"],
      });

      refreshSize();
      resizeObs = new ResizeObserver(refreshSize);
      resizeObs.observe(container);

      canvas.addEventListener("pointermove", onPointerMove);
      canvas.addEventListener("pointerdown", onPointerDown);
      canvas.addEventListener("pointerup", onPointerUp);
      canvas.addEventListener("pointercancel", onPointerCancel);
      canvas.addEventListener("lostpointercapture", onLostPointerCapture, true);
      container.addEventListener("pointerleave", onPointerLeave);

      /** Depth planes from a subject distance (large scenes need it). */
      function applyClipping(dist: number): void {
        if (!camera) return;
        camera.near = Math.max(0.1, dist / 200);
        camera.far = Math.max(dist * 200, camera.near + 1);
        camera.updateProjectionMatrix();
      }

      modelLayer = new ModelLayer(scene);

      const engine: Board3DEngine = {
        scene,
        camera,
        controls,
        renderer,
        addTick(fn) {
          tickHooks.add(fn);
          return () => tickHooks.delete(fn);
        },
        addPostRender(fn) {
          postHooks.add(fn);
          return () => postHooks.delete(fn);
        },
        setObject(id, def) {
          const prev = registry.get(id);
          // A re-register can hand over a DIFFERENT object (pages rebuild
          // their content), and a frame still measured against the old one
          // would hang where that object used to be — it is out of the
          // scene now and never moves again. Measure again on the next
          // frame instead. The selection frame follows the same rule for
          // its own id (the fleet sky strips and re-registers every body
          // on a roster refresh; the selection must survive that).
          if (id === selectionId) {
            selectionBound = false;
            selectionCooldown = 0;
          }
          if (id === lastHover) {
            frameBound = false;
            measureCooldown = 0;
            // The hovered object either left the board or became
            // unselectable. Nothing will move the pointer for us, so the
            // page has to be told here — otherwise its hover card outlives
            // the object and the cursor keeps promising a click that can
            // no longer land.
            if (!def || def.pickable === false) {
              lastHover = null;
              if (canvasRef.value) canvasRef.value.style.cursor = "";
              emit("objectHover", null);
            }
          }
          if (prev) {
            // One Object3D can be registered under several ids; only
            // detach it from the scene when no other id still owns it.
            const stillOwned = [...registry.entries()].some(
              ([other, otherDef]) => other !== id && otherDef.object === prev.object,
            );
            if (!stillOwned) scene?.remove(prev.object);
            registry.delete(id);
          }
          // The label tag is owned per id: re-registering (or clearing) an
          // id must not stack a second chip on the same anchor.
          const prevTag = labelTags.get(id);
          if (prevTag) {
            prevTag.removeFromParent();
            labelTags.delete(id);
          }
          if (!def) return;
          def.object.userData.board3dId = id;
          if (def.label) {
            def.label.classList.add("hk-board3d-label");
            const tag = new CSS2DObject(def.label);
            const off = def.labelOffset ?? [0, 0, 0];
            tag.position.set(off[0], off[1], off[2]);
            def.object.add(tag);
            labelTags.set(id, tag);
          }
          registry.set(id, def);
          scene?.add(def.object);
        },
        // A snapshot: a consumer that casts it to Map and clears it must
        // not be able to desynchronise the board from its scene.
        objects: () => new Map(registry),
        setSelection(id) {
          // Re-selecting the SAME id is a no-op: releasing the latch would
          // force a full re-measure next frame for a frame that is already
          // correct — a page that re-selects on every data refresh would
          // otherwise pay the subtree walk each time (the hover path makes
          // the same guard at the event level).
          if (selectionId === id) return;
          // The frame hides itself while the id is absent from the
          // registry (syncSelectionFrame runs every frame), so an unknown
          // or not-yet-registered id is accepted as-is — a consumer may
          // legitimately select before the content lands. A CHANGED id
          // must also release the measurement latch: without this, the
          // frame keeps riding the PREVIOUS anchor's world matrix and
          // paints a bracket around the body the user just deselected.
          selectionId = id;
          selectionBound = false;
          selectionCooldown = 0;
        },
        flyTo(position, target, durationMs = 600) {
          if (!camera || !controls) return;
          // A non-finite pose would brick the camera silently (every later
          // projection returns NaN) — ignore the call instead.
          if (!isFiniteVec3(position) || !isFiniteVec3(target)) return;
          if (durationMs <= 0) {
            // An instant flight must ALSO cancel any in-flight tween —
            // otherwise the next frame re-applies the old animation and
            // undoes this pose (frameAll's default duration is 0).
            tween = null;
            camera.position.set(...position);
            controls.target.set(...target);
            controls.update();
            return;
          }
          tween = {
            fromPos: camera.position.clone(),
            toPos: new THREE.Vector3(...position),
            fromTarget: controls.target.clone(),
            toTarget: new THREE.Vector3(...target),
            start: performance.now(),
            duration: durationMs,
          };
        },
        frameAll(padding = 1.3, durationMs = 0) {
          if (!camera || !controls) return;
          const box = new THREE.Box3();
          let frameable = false;
          for (const def of registry.values()) {
            if (def.content === false) continue;
            // Skip what the MAIN camera cannot see (the minimap's helpers
            // live on their own layer): framing must never chase them.
            if (!def.object.layers.test(camera.layers)) continue;
            box.expandByObject(def.object);
            frameable = true;
          }
          // Nothing frameable registered yet (an async page calling
          // frameAll before its content arrives): stay put rather than
          // framing whatever happens to be in the scene.
          if (!frameable || box.isEmpty()) return;
          groundHandle?.fit(box);
          const sphere = box.getBoundingSphere(new THREE.Sphere());
          const dist = fitDistance(sphere.radius, camera.fov, camera.aspect) * padding;
          if (props.autoClipping) applyClipping(dist);
          // Keep the current viewing direction — a fit reframes, it
          // never whips the user around to a canonical side.
          const dir = camera.position.clone().sub(controls.target);
          if (dir.lengthSq() < 1e-8) dir.set(0.6, 0.45, 1);
          dir.normalize().multiplyScalar(dist);
          const pos = sphere.center.clone().add(dir);
          engine.flyTo(
            [pos.x, pos.y, pos.z],
            [sphere.center.x, sphere.center.y, sphere.center.z],
            durationMs,
          );
        },
        projectToScreen(p) {
          const el = containerRef.value;
          if (!el || !camera) return { x: 0, y: 0, visible: false };
          // Correct even before the first frame: the renderer normally
          // owns matrix maintenance, a direct query must not depend on it.
          camera.updateMatrixWorld();
          const v = new THREE.Vector3(p[0], p[1], p[2]).project(camera);
          return {
            x: ((v.x + 1) / 2) * el.clientWidth,
            y: ((1 - v.y) / 2) * el.clientHeight,
            visible: v.z < 1 && v.x >= -1 && v.x <= 1 && v.y >= -1 && v.y <= 1,
          };
        },
        onTheme(cb) {
          themeHooks.add(cb);
          const bgRaw = readCssColor("--color-background", "10 15 25");
          const primaryRaw = readCssColor("--color-primary", "21 101 192");
          cb(bgRaw, primaryRaw);
          return () => themeHooks.delete(cb);
        },
        // Optional chain, like the sibling model calls below: the board's
        // model layer is torn down with the component, and a late async
        // caller holding the engine must get "nothing loaded" rather than a
        // raw "Cannot read properties of null (reading 'loadModel')" throw.
        loadModel: (id, opts) => modelLayer?.loadModel(id, opts) ?? Promise.resolve(null),
        setModelOpacity: (id, opacity) => modelLayer?.setOpacity(id, opacity),
        highlightModel: (id, color) => modelLayer?.highlight(id, color),
        clearHighlights: () => modelLayer?.clearHighlights(),
        modelObject: (id) => modelLayer?.objectOf(id) ?? null,
        modelWorldPosition: (id) => modelLayer?.worldPosition(id) ?? null,
        removeModel: (id) => modelLayer?.removeModel(id),
        applyCameraConfig(cfg) {
          if (!camera || !controls) return;
          const fov = Number.isFinite(cfg.fov) && cfg.fov! > 0 && cfg.fov! < 180 ? cfg.fov! : camera.fov;
          camera.fov = fov;
          if (Number.isFinite(cfg.near) && cfg.near! > 0) camera.near = cfg.near!;
          if (Number.isFinite(cfg.far) && cfg.far! > camera.near) camera.far = cfg.far!;
          camera.updateProjectionMatrix();
          if (isFiniteVec3(cfg.position)) camera.position.set(...cfg.position);
          if (isFiniteVec3(cfg.target)) controls.target.set(...cfg.target);
          if (Number.isFinite(cfg.minDistance) && Number.isFinite(cfg.maxDistance)) {
            // A reversed window normalises (same rule as the props).
            controls.minDistance = Math.min(cfg.minDistance!, cfg.maxDistance!);
            controls.maxDistance = Math.max(cfg.minDistance!, cfg.maxDistance!);
          } else {
            if (Number.isFinite(cfg.minDistance) && cfg.minDistance! >= 0) {
              controls.minDistance = cfg.minDistance!;
            }
            if (Number.isFinite(cfg.maxDistance) && cfg.maxDistance! > 0) {
              controls.maxDistance = cfg.maxDistance!;
            }
          }
          controls.update();
        },
        flyToFocus(target, radius, durationMs = 600, opts) {
          if (!camera || !controls) return;
          if (!isFiniteVec3(target) || !Number.isFinite(radius) || radius <= 0) return;
          // The framing angle: slightly elevated, pulled back along -Z.
          const dir = new THREE.Vector3(-0.03, 0.3, -1).normalize();
          const dist = fitDistance(radius, camera.fov, camera.aspect) * (opts?.padding ?? 1.6);
          const pos = new THREE.Vector3(...target).add(dir.multiplyScalar(dist));
          const bias = opts?.lateralBias ?? 0;
          if (bias !== 0) {
            const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
            pos.add(right.multiplyScalar(bias));
          }
          engine.flyTo([pos.x, pos.y, pos.z], target, durationMs);
          if (props.autoClipping) applyClipping(dist);
        },
        setViewMode(next, durationMs = 300) {
          if (!camera || !controls || next === mode) return;
          if (next === "topdown") {
            orbitPose = { pos: camera.position.clone(), target: controls.target.clone() };
            const ct = controls.target;
            const dist = Math.max(camera.position.distanceTo(ct), 1);
            // A hair of Z keeps the up axis from degenerating.
            engine.flyTo([ct.x, ct.y + dist, ct.z + 0.001], [ct.x, ct.y, ct.z], durationMs);
          } else if (orbitPose) {
            engine.flyTo(
              [orbitPose.pos.x, orbitPose.pos.y, orbitPose.pos.z],
              [orbitPose.target.x, orbitPose.target.y, orbitPose.target.z],
              durationMs,
            );
          }
          mode = next;
        },
        viewMode: () => mode,
        setGround(cfg) {
          groundHandle?.dispose();
          groundHandle = createGround(scene!, cfg);
        },
        setGroundVisible: (v) => groundHandle?.setVisible(v),
        fitGround: (box) =>
          groundHandle?.fit(
            new THREE.Box3(
              new THREE.Vector3(...box.min),
              new THREE.Vector3(...box.max),
            ),
          ),
        applyLighting(desc) {
          lightingRig ??= new LightingRig(scene!, props.lighting);
          lightingRig.apply(desc);
        },
        setSunState(pos, color, intensity) {
          lightingRig ??= new LightingRig(scene!, props.lighting);
          lightingRig.setSun(pos, color, intensity);
        },
        setAmbientIntensity: (v) => lightingRig?.setAmbientIntensity(v),
        setNightFill: (night) => lightingRig?.setNightFill(night),
        setShadowBounds: (extent, tx = 0, tz = 0) => lightingRig?.setShadowBounds(extent, tx, tz),
        applyEnvironment(preset) {
          if (preset === "none") {
            if (scene) scene.environment = null;
            return;
          }
          envTexture ??= studioEnvironment(renderer!);
          if (scene) scene.environment = envTexture;
        },
      };

      engineRef.value = engine;
      // Zero the deltas across tab-hide gaps (Timer's whole job).
      clock.connect(document);
      rafId = requestAnimationFrame(frame);
      emit("ready", engine);
    }

    watch(
      () => props.interactive,
      (v) => {
        if (controls) controls.enabled = v;
      },
    );

    onMounted(() => {
      try {
        init();
      } catch (err) {
        // No WebGL (old device, headless test DOM): the page keeps its
        // HTML fallback instead of dying mid-mount.
        failed.value = true;
        emit("error", err instanceof Error ? err.message : String(err));
      }
    });

    onBeforeUnmount(() => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clock.disconnect();
      resizeObs?.disconnect();
      themeObs?.disconnect();
      const canvas = canvasRef.value;
      if (canvas) {
        canvas.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("pointerdown", onPointerDown);
        canvas.removeEventListener("pointerup", onPointerUp);
        canvas.removeEventListener("pointercancel", onPointerCancel);
        canvas.removeEventListener("lostpointercapture", onLostPointerCapture, true);
      }
      containerRef.value?.removeEventListener("pointerleave", onPointerLeave);
      if (hoverFrame) {
        scene?.remove(hoverFrame.object);
        hoverFrame.dispose();
        hoverFrame = null;
      }
      if (selectionFrame) {
        scene?.remove(selectionFrame.object);
        selectionFrame.dispose();
        selectionFrame = null;
      }
      frameBound = false;
      selectionBound = false;
      controls?.dispose();
      if (labelRenderer?.domElement.parentNode) {
        labelRenderer.domElement.parentNode.removeChild(labelRenderer.domElement);
      }
      modelLayer?.dispose();
      modelLayer = null;
      groundHandle?.dispose();
      groundHandle = null;
      lightingRig?.dispose();
      lightingRig = null;
      if (envTexture) {
        envTexture.dispose();
        envTexture = null;
      }
      for (const tag of labelTags.values()) tag.removeFromParent();
      labelTags.clear();
      renderer?.dispose();
      // Free the GL context eagerly: a SPA that remounts the board can
      // otherwise brush the browser's live-context cap.
      renderer?.forceContextLoss?.();
      registry.clear();
      tickHooks.clear();
      postHooks.clear();
      themeHooks.clear();
      engineRef.value = null;
    });

    expose({
      /** Null until the `ready` event — prefer the event. */
      engine: engineRef,
    });

    return () => (
      <div
        class="hk-board3d"
        // The transparent-backdrop mode clears the CANVAS to alpha 0, but
        // the container's own surface paint would still sit behind it —
        // a page-colored rectangle where the page's backdrop should show.
        // An inline style wins over the stylesheet without a specificity
        // war with consumer classes.
        style={props.transparentBackground ? { background: "transparent" } : undefined}
        ref={containerRef}
      >
        <canvas ref={canvasRef} class="hk-board3d-canvas" />
        {failed.value ? (
          slots.fallback ? (
            slots.fallback()
          ) : (
            <div class="hk-board3d-fallback">
              {t("hikari::board3d.unavailable", "3D is unavailable on this device")}
            </div>
          )
        ) : null}
        {props.minimap && engineRef.value && !failed.value ? (
          <HkMinimap3D
            engine={engineRef.value}
            collapsible={props.minimapCollapsible}
            defaultCollapsed={props.minimapDefaultCollapsed}
            defaultMode={props.minimapDefaultMode}
            zoomControls={props.zoomControls}
          />
        ) : null}
        {slots.default ? <div class="hk-board3d-overlay">{slots.default()}</div> : null}
      </div>
    );
  },
});
