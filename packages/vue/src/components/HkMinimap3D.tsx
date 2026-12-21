/**
 * HkMinimap3D — the stereoscopic minimap for HkBoard3D, in two modes.
 *
 * Same chrome as the 2D HkMinimap (corner card + zoom bar); a button in
 * that bar toggles between the two modes, and `defaultMode` mounts
 * straight into either.
 *
 * MAP — the standing card. The map itself is a second, tiny 3D renderer
 * onto the SAME scene:
 *
 *  - MAIN CAMERA is a first-class object in the map: a glyph cone at its
 *    position plus the view-plane frame (the "查看平面范围" — a quad at
 *    the orbit-target distance with edges back to the eye);
 *  - CONTENT shows up as small light dots / holographic cubes at each
 *    registered object's world position;
 *  - DRAG orbits the map eye on a SPHERE CENTRED ON THE MAIN CAMERA —
 *    the map always looks AT the camera-as-an-object, so dragging reads
 *    as walking around the operator's viewpoint (never pans the scene);
 *  - ZOOM is an auto-fit radius (content ∪ view plane) with a ± ladder
 *    on top: 100% = everything fits, higher = closer;
 *  - the helper layer never leaks into the main render (helpers sit on
 *    BOARD3D_HELPERS_LAYER, which only the minimap camera enables);
 *  - COLLAPSE (the 2D HkMinimap's 2026-10-27 affordance, ported): with
 *    a "collapsible" prop the zoom bar grows a minimize button and the
 *    card folds into the small semi-transparent map-icon button; the
 *    render hook skips frames while collapsed and the renderer re-inits
 *    lazily on first expand, so "defaultCollapsed" costs nothing at
 *    mount.
 *
 * VIEW CONTROLLER — the second mode (2026-12-02). The GL map makes room
 * for a navigation ball drawn in SVG from the MAIN camera's own pose, so
 * no second GL context exists while it is up. The ball is the board's own
 * orbit, never a second one:
 *
 *  - DRAG the ball → `controls.rotateLeft / rotateUp`, the very calls a
 *    canvas drag makes, so damping, the polar window and the distance
 *    window are the board's verbatim;
 *  - DRAG the outer ring — or the bar's − / value / + , 15° rungs, the
 *    value opening a roll slider — → ROLL: `camera.up` turned about the
 *    view axis. OrbitControls caches its up→Y frame when it is built and
 *    re-aims the camera with `lookAt` every frame, so the horizon tilts
 *    while orbit, clamps and flights carry on untouched (a turntable
 *    globe stays on its equator);
 *  - TAP an axis end (X / Y / Z; the ends are buttons, keyboard too) → a
 *    flight to that axis view with the horizon levelled. An end the host
 *    cannot reach is inert — a globe pinned to its equator never offers a
 *    pole view — and it SAYS so: every end carries `data-reachable`, and
 *    the unreachable ones are dimmed and `aria-disabled` (the window is the
 *    host's, so the component reads it rather than guessing);
 *  - the host may own the snap itself (`engine.axisView`): a runtime that
 *    widens its own window for the flight can arrive where the polar
 *    angle says it cannot, so that hook takes all six ends over (the
 *    controller levels the horizon and skips its own snap `flyTo` — the
 *    press's flight-cancel `flyTo(..., 0)` still runs, as it does for
 *    every press), and while it is present every end is marked reachable;
 *  - WHEEL → `controls.dollyIn / dollyOut` with the canvas wheel's scale;
 *  - the RIGHT arc is concentric with the ball: field of view, 10°–120°,
 *    through `applyCameraConfig`, with its own pointer capture and keyboard
 *    slider contract so it never becomes an orbit/roll gesture;
 *
 * The controller STEERS only while the board is interactive — an
 * externally driven camera is never fought (it still reads out its
 * orientation and lens). The RESET button stays in the bar at every mode
 * and with `zoomControls={false}` (user ruling 2026-12-20): it levels
 * the horizon, restores the lens the board mounted with, reseeds the map
 * eye and then hands over to the host's `onReset` (SCADA 3D fits its
 * camera). A read-out board is left to the host alone.
 */

import { Axis3D, Map as MapIcon, Minimize2, RotateCcw, ZoomIn, ZoomOut } from "lucide-vue-next";
import {
  computed,
  defineComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
  type PropType,
  type VNode,
} from "vue";

import * as THREE from "three";

import HSlider from "./HkSlider";
import { useI18n } from "../i18n/context";
import {
  BOARD3D_HELPERS_LAYER,
  clampGizmoFov,
  clampMinimapZoom,
  clampRollDeg,
  fitDistance,
  formatRollDeg,
  GIZMO_BALL_RADIUS,
  GIZMO_CENTER_X,
  GIZMO_CENTER_Y,
  GIZMO_FOV_CAPTION_Y,
  GIZMO_FOV_MAX_DEG,
  GIZMO_FOV_MIN_DEG,
  GIZMO_FOV_TEXT_X,
  GIZMO_FOV_VALUE_Y,
  GIZMO_OUTER_RADIUS,
  GIZMO_RECEDE_DEPTH,
  GIZMO_ROLL_CAPTION_Y,
  GIZMO_ROLL_MAX_DEG,
  GIZMO_ROLL_MIN_DEG,
  GIZMO_ROLL_TEXT_X,
  GIZMO_ROLL_VALUE_Y,
  GIZMO_VIEWBOX_HEIGHT,
  GIZMO_VIEWBOX_WIDTH,
  gizmoAxisReachable,
  gizmoAxisView,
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
  MINIMAP_MAX_POLAR,
  MINIMAP_MAX_ZOOM_PERCENT,
  MINIMAP_MIN_POLAR,
  MINIMAP_MIN_ZOOM_PERCENT,
  MINIMAP_ZOOM_STEP_PERCENT,
  orbitDelta,
  planeCorners,
  sphericalPosition,
  viewPlaneHalfExtents,
  type GizmoAxis,
  type GizmoHandle,
  type Vec3,
  wrapRollDeg,
} from "../utils/scene3d";
import type { Minimap3DEngine } from "../scene3d/minimap3dEngine";
import "./HkMinimap.scss";
import "./HkMinimap3D.scss";

export type Minimap3DMode = "map" | "gizmo";

const MAP_W = 200;
const MAP_H = 110;
/** Re-fit the auto radius at ~3 Hz — content orbits move objects every
 *  frame, but the fit only needs to track the envelope. */
const REFIT_MS = 300;

/** Press→release travel (Manhattan px) that still counts as a tap on an
 *  axis end rather than the start of a drag (HkBoard3D's click slop). */
const CLICK_SLOP_PX = 4;
/** The flights the controller issues: an axis-end snap. */
const GIZMO_SNAP_MS = 450;

const AXIS_CLASS = ["x", "y", "z"] as const;
const AXIS_LETTER = ["X", "Y", "Z"] as const;

/** What the ball draws: the six axis ends in PAINT order (back → front),
 *  the horizon roll in degrees, and whether the board accepts steering.
 *  `reachable` is per handle, index-aligned with `handles`: an end whose
 *  view the host cannot arrive at is inert, and has to LOOK inert. */
interface GizmoView {
  handles: GizmoHandle[];
  rollDeg: number;
  steerable: boolean;
  reachable: boolean[];
}

/** The ball before its first frame: the board's default pose. Steerability
 *  is not part of it — that is the board's `interactive` flag, known at
 *  mount (see `setup`). */
const FRONT_VIEW: Omit<GizmoView, "steerable"> = (() => {
  const all = gizmoHandles(gizmoFrame([0, 0, -1], [0, 1, 0]));
  const ordered = gizmoDrawOrder(all).map((i) => all[i]);
  // Before the first frame the reach set is NOT known: the controls carry
  // it, and a board that does not render (paused) may never run a frame.
  // Every end therefore starts INERT — the conservative direction, and the
  // same one `steerable` takes when the board is a read-out. `syncGizmo`
  // replaces this with the host's real window on the first frame it gets.
  return {
    handles: ordered,
    rollDeg: 0,
    reachable: ordered.map(() => false),
  };
})();

/** Whether one axis end can be flown to, given the host's engine. The
 *  controller asks the HOST first: an engine that snaps axis views itself
 *  (`axisView`) can reach a pose this window cannot. Without the hook the
 *  polar window decides. Shared by the first paint and every frame, so a
 *  board that never renders (paused) still states the truth at mount. */
function axisEndReachable(
  handle: GizmoHandle,
  engine: Minimap3DEngine,
): boolean {
  if (typeof engine.axisView === "function") return true;
  return gizmoAxisReachable(
    handle.axis,
    handle.sign,
    engine.controls.minPolarAngle,
    engine.controls.maxPolarAngle,
  );
}

/** The gesture in flight on the card. `map` / `orbit` both track the last
 *  pointer position; `roll` tracks the pointer's angle around the ball;
 *  `press` is a tap on an axis end that has not yet become a drag. */
type Drag =
  | { kind: "map"; lastX: number; lastY: number }
  | { kind: "orbit"; lastX: number; lastY: number }
  | { kind: "roll"; lastAngle: number }
  | { kind: "press"; handle: GizmoHandle; startX: number; startY: number };

export default defineComponent({
  name: "HkMinimap3D",
  props: {
    engine: { type: Object as PropType<Minimap3DEngine>, required: true },
    /** Grow the minimize button in the zoom bar (2026-10-31: ported
     *  from the 2D HkMinimap's collapse affordance). */
    collapsible: { type: Boolean, default: false },
    /** Mount straight into the collapsed map-icon state — the renderer
     *  then inits lazily on first expand, so a collapsed-at-mount map
     *  never builds a GL surface at all. */
    defaultCollapsed: { type: Boolean, default: false },
    /** Which mode the card mounts in (the bar's toggle switches at any
     *  time). `"gizmo"` never builds the GL map until it is asked for. */
    defaultMode: {
      type: String as PropType<Minimap3DMode>,
      default: "map",
      validator: (value: unknown): boolean => value === "map" || value === "gizmo",
    },
    /** Show the − / value / + triple in the bar. Default `true` — the
     *  historical bar. A consumer whose main view is a perspective 3D
     *  camera turns it off: the percentage is the MAP camera's own
     *  auto-fit radius, not the main view's zoom, so on a 3D scene it
     *  reads as a number that never moves however much the user dollies
     *  (user ruling 2026-12-18, SCADA 3D). The wheel is untouched — it
     *  already dollies the MAIN camera and has nothing to do with the
     *  percentage. The reset, mode toggle and collapse button stay. */
    zoomControls: { type: Boolean, default: true },
    /** Host reset intent (user ruling 2026-12-20). Fired after the card has
     *  levelled the horizon and restored the lens the board mounted with
     *  (only while the board is steering), so a host that owns its own view
     *  — SCADA 3D re-fits the scene — can land the camera as well. Without
     *  it the reset restores only the card's own state. */
    onReset: { type: Function as PropType<() => void>, default: undefined },
  },
  setup(props) {
    const { t } = useI18n();
    const rootRef = ref<HTMLElement | null>(null);
    const canvasRef = ref<HTMLCanvasElement | null>(null);
    const ballRef = ref<SVGSVGElement | null>(null);
    const dragging = ref(false);
    const fovDragging = ref(false);
    const rollDragging = ref(false);
    const sliderOpen = ref(false);
    const zoomPercent = ref(100);
    const collapsed = ref(props.defaultCollapsed);
    const mode = ref<Minimap3DMode>(props.defaultMode);
    const isGizmo = computed(() => mode.value === "gizmo");

    let renderer: THREE.WebGLRenderer | null = null;
    let mapCamera: THREE.PerspectiveCamera | null = null;
    let removePostRender: (() => void) | null = null;
    let theta = 0;
    let phi = 1.1;
    let seeded = false;
    let fitRadius = 10;
    let lastRefit = 0;
    let drag: Drag | null = null;
    let gestureEl: HTMLElement | null = null;
    let fovPointer: number | null = null;
    let fovCapture: HTMLElement | null = null;
    let rollPointer: number | null = null;
    let rollCapture: HTMLElement | null = null;

    // Helper layer objects (main-camera glyph + view-plane frame).
    let glyph: THREE.Group | null = null;
    let planeFrame: THREE.LineSegments | null = null;
    const markerMeshes = new Map<string, THREE.Mesh>();

    // ── view-controller state ──────────────────────────────────────────
    // Steerability is known before the first frame (it is the board's own
    // `interactive` flag); the ends start at the board's default pose.
    const gizmoView = shallowRef<GizmoView>({
      ...FRONT_VIEW,
      steerable: props.engine.controls.enabled !== false,
      reachable: FRONT_VIEW.handles.map((handle) =>
        axisEndReachable(handle, props.engine),
      ),
    });
    const fovDeg = ref(45);
    /** The roll as the bar reads it: the last frame's measurement, or —
     *  between a stepper write and the frame that confirms it — the value
     *  just written, so two clicks in one frame are two rungs. */
    const rollPending = ref<number | null>(null);
    const rollDeg = computed(() => rollPending.value ?? gizmoView.value.rollDeg);
    /** The roll the bar last SHOWED. +180° and −180° are one pose; this
     *  keeps the sign the user is looking at when a rung lands on the
     *  seam, and is the base a stepper rung continues from. */
    let rollShown = 0;
    const steerable = computed(() => gizmoView.value.steerable);
    /** The roll rail's thumb position, as a fraction of its −180…+180 span. */
    const rollFraction = computed(() => gizmoRollFraction(rollDeg.value));
    /** The arc's clamp baseline: the board's fov as first seen, re-armed
     *  whenever the PAGE moves it (anything that is not our own last
     *  write). The reset does NOT read this — it restores the frozen
     *  `mountedFov` below (user ruling 2026-12-20). */
    let defaultFov = 45;
    let fovWritten = Number.NaN;
    const mountFov = props.engine.camera.fov;
    /** The lens the RESET restores: the one the board mounted with, frozen
     *  for the life of the mount (user ruling 2026-12-20). Unlike
     *  `defaultFov` — the arc's clamp baseline, which follows a lens the
     *  page moves — this never drifts with a later page write or with the
     *  card's mode. */
    const mountedFov =
      Number.isFinite(mountFov) && mountFov > 0 && mountFov < 180 ? mountFov : 45;
    if (Number.isFinite(mountFov)) {
      defaultFov = mountFov;
      fovWritten = mountFov;
      fovDeg.value = clampGizmoFov(mountFov, defaultFov);
    }

    const scene = computed(() => props.engine.scene);

    function buildHelpers(): void {
      const s = scene.value;
      if (!s) return;

      glyph = new THREE.Group();
      // Cone pointing forward (-Z, the camera's look direction): the
      // glyph reads as a little holographic camera/drone.
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.9, 2.2, 4, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x7ecbff,
          wireframe: true,
          transparent: true,
          opacity: 0.9,
          depthTest: false,
        }),
      );
      cone.rotation.x = -Math.PI / 2;
      cone.position.z = -1.4;
      glyph.add(cone);
      const body = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.7),
        new THREE.MeshBasicMaterial({
          color: 0x7ecbff,
          transparent: true,
          opacity: 0.55,
          depthTest: false,
        }),
      );
      glyph.add(body);

      planeFrame = new THREE.LineSegments(
        new THREE.BufferGeometry(),
        new THREE.LineBasicMaterial({
          color: 0x7ecbff,
          transparent: true,
          opacity: 0.6,
          depthTest: false,
        }),
      );
      planeFrame.frustumCulled = false;

      for (const obj of [glyph, planeFrame]) {
        obj.layers.set(BOARD3D_HELPERS_LAYER);
        obj.traverse((c) => c.layers.set(BOARD3D_HELPERS_LAYER));
        obj.renderOrder = 999;
        s.add(obj);
      }
    }

    function markerFor(id: string, def: { marker?: "dot" | "cube" | "none"; markerColor?: string }): THREE.Mesh | null {
      if (def.marker === "none") return null;
      const color = new THREE.Color(def.markerColor ?? "#7ecbff");
      let mesh: THREE.Mesh;
      if (def.marker === "cube") {
        mesh = new THREE.Mesh(
          new THREE.BoxGeometry(1.6, 1.6, 1.6),
          new THREE.MeshBasicMaterial({
            color,
            wireframe: true,
            transparent: true,
            opacity: 0.85,
            depthTest: false,
          }),
        );
      } else {
        mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.9, 8, 6),
          new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.9,
            depthTest: false,
          }),
        );
      }
      mesh.layers.set(BOARD3D_HELPERS_LAYER);
      mesh.renderOrder = 999;
      mesh.userData.mm3dId = id;
      return mesh;
    }

    const tmpVec = new THREE.Vector3();

    /** Dispose every geometry/material under a subtree (the camera glyph
     *  is a group: cone + octahedron + their materials). */
    function disposeNode(root: THREE.Object3D): void {
      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mat = mesh.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat?.dispose();
      });
    }

    /** Take every map-only object back out of the scene: the helpers and
     *  the markers. The scene is left exactly as it was found (a mode
     *  switch, a fold or an unmount must not leak a helper). */
    function stripHelpers(): void {
      const s = scene.value;
      if (!s) {
        return;
      }
      if (glyph) {
        s.remove(glyph);
        disposeNode(glyph);
        glyph = null;
      }
      if (planeFrame) {
        s.remove(planeFrame);
        planeFrame.geometry.dispose();
        (planeFrame.material as THREE.Material).dispose();
        planeFrame = null;
      }
      for (const mesh of markerMeshes.values()) {
        s.remove(mesh);
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
      }
      markerMeshes.clear();
    }

    function syncMarkers(): void {
      const s = scene.value;
      if (!s) return;
      const reg = props.engine.objects();
      for (const [id, mesh] of markerMeshes) {
        if (!reg.has(id)) {
          s.remove(mesh);
          mesh.geometry.dispose();
          (mesh.material as THREE.Material).dispose();
          markerMeshes.delete(id);
        }
      }
      for (const [id, def] of reg) {
        let mesh = markerMeshes.get(id);
        if (!mesh) {
          const made = markerFor(id, def);
          if (!made) continue;
          mesh = made;
          markerMeshes.set(id, mesh);
          s.add(mesh);
        }
        def.object.getWorldPosition(tmpVec);
        mesh.position.copy(tmpVec);
        // Marker size tracks the object's own bounding sphere (clamped):
        // a star reads bigger than a satellite in the map.
        const box = new THREE.Box3().setFromObject(def.object);
        const sphere = box.getBoundingSphere(new THREE.Sphere());
        const scale = Math.min(3, Math.max(0.6, sphere.radius * 0.25));
        mesh.scale.setScalar(scale);
      }
    }

    function refit(): void {
      const { camera, controls } = props.engine;
      const center = camera.position;
      let r = controls.target.distanceTo(center) * 1.05;
      for (const def of props.engine.objects().values()) {
        if (def.content === false) continue;
        def.object.getWorldPosition(tmpVec);
        const box = new THREE.Box3().setFromObject(def.object);
        const sphere = box.getBoundingSphere(new THREE.Sphere());
        r = Math.max(r, tmpVec.distanceTo(center) + sphere.radius);
      }
      fitRadius = Math.max(r, 1);
    }

    function updateHelpersAndCamera(): void {
      const { camera, controls } = props.engine;
      if (!mapCamera || !glyph || !planeFrame) return;

      // Camera glyph rides the main camera pose.
      glyph.position.copy(camera.position);
      glyph.quaternion.copy(camera.quaternion);

      // View-plane frame: quad at the orbit-target distance + edges back
      // to the eye (the minimap's "查看平面范围").
      const dist = Math.max(camera.position.distanceTo(controls.target), 0.001);
      const forward = tmpVec.set(0, 0, -1).applyQuaternion(camera.quaternion).clone();
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
      const right = new THREE.Vector3().crossVectors(forward, up).normalize();
      const trueUp = new THREE.Vector3().crossVectors(right, forward).normalize();
      const planeCenter: Vec3 = [
        camera.position.x + forward.x * dist,
        camera.position.y + forward.y * dist,
        camera.position.z + forward.z * dist,
      ];
      const { halfW, halfH } = viewPlaneHalfExtents(camera.fov, camera.aspect, dist);
      const corners = planeCorners(
        planeCenter,
        [right.x, right.y, right.z],
        [trueUp.x, trueUp.y, trueUp.z],
        halfW,
        halfH,
      );
      const eye: Vec3 = [camera.position.x, camera.position.y, camera.position.z];
      const pts: number[] = [];
      for (const c of corners) pts.push(...eye, ...c); // 4 edges
      for (let i = 0; i < 4; i++) pts.push(...corners[i], ...corners[(i + 1) % 4]); // quad
      planeFrame.geometry.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));

      // Map eye on the sphere centred on the main camera.
      if (!seeded) {
        const off = camera.position.clone().sub(controls.target);
        theta = Math.atan2(off.x, off.z);
        phi = Math.min(
          MINIMAP_MAX_POLAR,
          Math.max(
            MINIMAP_MIN_POLAR,
            Math.acos(Math.min(1, Math.max(-1, off.y / Math.max(off.length(), 1e-6)))),
          ),
        );
        seeded = true;
      }
      const center: Vec3 = [camera.position.x, camera.position.y, camera.position.z];
      const base = fitDistance(fitRadius, mapCamera.fov, mapCamera.aspect);
      const radius = Math.max(base * (100 / zoomPercent.value), 1);
      const eyePos = sphericalPosition(center, theta, phi, radius);
      mapCamera.position.set(...eyePos);
      mapCamera.up.set(0, 1, 0);
      mapCamera.lookAt(...center);
    }

    // ── view controller: reading the ball off the main camera ─────────

    const tmpForward = new THREE.Vector3();

    /** Re-read the ball from the main camera's pose (once per frame). */
    function syncGizmo(): void {
      const { camera, controls } = props.engine;
      // The frame's measurement is authoritative again.
      rollPending.value = null;
      if (Number.isFinite(camera.fov) && camera.fov !== fovWritten) {
        defaultFov = camera.fov;
        fovWritten = camera.fov;
      }
      fovDeg.value = clampGizmoFov(camera.fov, defaultFov);
      camera.getWorldDirection(tmpForward);
      const frame = gizmoFrame(
        [tmpForward.x, tmpForward.y, tmpForward.z],
        [camera.up.x, camera.up.y, camera.up.z],
      );
      const all = gizmoHandles(frame);
      const handles = gizmoDrawOrder(all).map((i) => all[i]);
      // The host owns the reach question (see axisEndReachable).
      const reachable = handles.map((handle) =>
        axisEndReachable(handle, props.engine),
      );
      const roll = gizmoSeamRoll(gizmoRollDeg(frame), rollShown);
      rollShown = roll;
      const next = controls.enabled !== false;
      const prev = gizmoView.value;
      const moved =
        Math.abs(prev.rollDeg - roll) > 0.05 ||
        handles.some(
          (handle, i) =>
            Math.abs(handle.x - prev.handles[i].x) > 1e-4 ||
            Math.abs(handle.y - prev.handles[i].y) > 1e-4,
        );
      const reachChanged = reachable.some((yes, i) => yes !== prev.reachable[i]);
      // Depth alone is not re-rendered: it only flips the near/far tint,
      // and a flip always comes with a screen move.
      if (moved || reachChanged || prev.steerable !== next) {
        gizmoView.value = { handles, rollDeg: roll, steerable: next, reachable };
      }
    }

    function onFrame(): void {
      if (collapsed.value) return; // folded away: no map frames at all
      if (isGizmo.value) {
        syncGizmo();
        return;
      }
      if (!renderer || !mapCamera || !scene.value) return;
      const now = performance.now();
      if (now - lastRefit >= REFIT_MS) {
        lastRefit = now;
        refit();
      }
      syncMarkers();
      updateHelpersAndCamera();
      renderer.render(scene.value, mapCamera);
    }

    // ── gestures ────────────────────────────────────────────────────────
    /** Pointer → ball units (see `gizmoBallPoint`); no ball mounted means
     *  no position, and an unmeasurable one falls to the ball anyway. */
    function ballPoint(e: PointerEvent): { x: number; y: number } {
      const svg = ballRef.value;
      if (!svg) return { x: Number.NaN, y: Number.NaN };
      return gizmoBallPoint(e.clientX, e.clientY, svg.getBoundingClientRect());
    }

    /** Stop an in-flight camera flight the way the engine's own instant
     *  flight does: `flyTo(…, 0)` clears the tween (the engine has no
     *  dedicated cancel), so a grab is never overridden mid-gesture. */
    function cancelFlight(): void {
      const { camera, controls } = props.engine;
      props.engine.flyTo(
        [camera.position.x, camera.position.y, camera.position.z],
        [controls.target.x, controls.target.y, controls.target.z],
        0,
      );
    }

    /** OrbitControls' own canvas formula (`gizmoOrbitAngles`): the calls a
     *  canvas drag makes, on the board's own controls. */
    function orbitBy(dxPx: number, dyPx: number): void {
      const controls = props.engine.controls;
      const { left, up } = gizmoOrbitAngles(dxPx, dyPx);
      if (left !== 0) controls.rotateLeft(left);
      if (up !== 0) controls.rotateUp(up);
    }

    /** Roll the horizon by `deltaDeg` CLOCKWISE — the marker follows the
     *  pointer, so the world turns with it. The roll lives in `camera.up`,
     *  which only reaches the projection on the next lookAt; a host that
     *  renders on demand (an on-change frame loop, not a standing rAF) would
     *  not paint until something else asked it to — the reason a drag used
     *  to LOOK like it only applied once you clicked elsewhere. That is what
     *  the engine contract's `controls.update()` is for: it runs the lookAt
     *  and emits the controls' change event, so the very frame the pointer
     *  moved shows the rolled horizon. */
    function rollBy(deltaDeg: number): void {
      if (!Number.isFinite(deltaDeg) || deltaDeg === 0) return;
      const { camera } = props.engine;
      camera.getWorldDirection(tmpForward);
      const up = gizmoRolledUp(
        [camera.up.x, camera.up.y, camera.up.z],
        [tmpForward.x, tmpForward.y, tmpForward.z],
        deltaDeg,
      );
      camera.up.set(up[0], up[1], up[2]);
      rollShown = clampRollDeg(rollShown + deltaDeg);
      rollPending.value = rollShown;
      // `camera.up` only reaches the projection on the next lookAt, which
      // OrbitControls' update() runs — and that emits its `change` event,
      // the seam a demand-rendered host paints from (the SCADA runtime
      // schedules its frame on change; the board's standing loop would pick
      // the roll up on its own). Without this the horizon stayed put until
      // something else asked the host for a frame (user report 2026-12-20).
      props.engine.controls.update();
    }

    /** The roll arc names an angle outright — including which side of the
     *  seam — so the rail shows exactly what was picked. */
    function pickRoll(targetDeg: number): void {
      rollTo(targetDeg);
      rollShown = clampRollDeg(targetDeg);
      rollPending.value = rollShown;
    }

    function rollTo(targetDeg: number): void {
      rollBy(gizmoRollDelta(rollDeg.value, targetDeg));
    }

    /** Fly to the axis view behind an axis end, arriving level. A view the
     *  board's polar window cannot reach is not a button. */
    function snapToAxis(axis: GizmoAxis, sign: 1 | -1): void {
      const { camera, controls } = props.engine;
      // A host that defines `axisView` owns all six ends: it moves the
      // camera itself (its own flight, its own orbit window), so the
      // controller skips its own SNAP flight — the press's flight-cancel
      // `flyTo(..., 0)` still runs, as it does for every press. The horizon
      // is levelled either way: an axis view is never arrived at rolled.
      const hostSnap = props.engine.axisView;
      if (typeof hostSnap === "function") {
        camera.up.set(0, 1, 0);
        rollShown = 0;
        rollPending.value = 0;
        hostSnap(axis, sign);
        return;
      }
      const target = controls.target;
      const position = gizmoAxisView(
        axis,
        sign,
        [target.x, target.y, target.z],
        camera.position.distanceTo(target),
        controls.minPolarAngle,
        controls.maxPolarAngle,
      );
      if (!position) return;
      // A rolled horizon is the user's doing, never an axis view's.
      camera.up.set(0, 1, 0);
      rollShown = 0;
      rollPending.value = 0;
      props.engine.flyTo(
        [position[0], position[1], position[2]],
        [target.x, target.y, target.z],
        GIZMO_SNAP_MS,
      );
    }

    function setFov(deg: number): void {
      const { camera } = props.engine;
      const fov = clampGizmoFov(deg, defaultFov);
      if (fov === camera.fov) return;
      props.engine.applyCameraConfig({ fov });
      // Read back: applyCameraConfig ignores a value it cannot use.
      fovWritten = camera.fov;
      fovDeg.value = clampGizmoFov(fovWritten, defaultFov);
    }

    function fovFromPointer(e: PointerEvent): void {
      const p = ballPoint(e);
      setFov(gizmoFovFromPoint(p.x, p.y, fovDeg.value));
    }

    /** End only the FOV gesture, and release the capture it owns. Clearing
     *  the pointer id first makes the ensuing lostpointercapture a no-op. */
    function endFovDrag(pointerId?: number): void {
      if (fovPointer === null || (pointerId !== undefined && pointerId !== fovPointer)) return;
      const el = fovCapture;
      const id = fovPointer;
      fovPointer = null;
      fovCapture = null;
      fovDragging.value = false;
      try {
        if (el?.hasPointerCapture?.(id)) el.releasePointerCapture(id);
      } catch {
        // Capture can already be gone after a browser-side cancel.
      }
    }

    function onFovDown(e: PointerEvent): void {
      if (!steerable.value || e.button !== 0 || fovPointer !== null) return;
      e.preventDefault();
      e.stopPropagation();
      sliderOpen.value = false;
      fovPointer = e.pointerId;
      fovCapture = e.currentTarget as HTMLElement;
      fovDragging.value = true;
      try {
        fovCapture.setPointerCapture?.(e.pointerId);
      } catch {
        // Window listeners are the fallback for synthetic / older events.
      }
      fovFromPointer(e);
    }

    function onFovMove(e: PointerEvent): void {
      if (e.pointerId !== fovPointer) return;
      // A move with no button is the missed-release fallback.
      if (e.buttons === 0) {
        endFovDrag(e.pointerId);
        return;
      }
      fovFromPointer(e);
    }

    function onFovUp(e: PointerEvent): void {
      endFovDrag(e.pointerId);
    }

    function onFovLostCapture(e: PointerEvent): void {
      endFovDrag(e.pointerId);
    }

    /** The roll rail's pointer → ladder write: absolute, like the FOV arc. */
    function rollFromPointer(e: PointerEvent): void {
      const p = ballPoint(e);
      pickRoll(gizmoRollFromPoint(p.x, p.y, rollDeg.value));
    }

    /** End only the roll gesture, releasing the capture it owns. */
    function endRollDrag(pointerId?: number): void {
      if (rollPointer === null || (pointerId !== undefined && pointerId !== rollPointer)) return;
      const el = rollCapture;
      const id = rollPointer;
      rollPointer = null;
      rollCapture = null;
      rollDragging.value = false;
      try {
        if (el?.hasPointerCapture?.(id)) el.releasePointerCapture(id);
      } catch {
        // Capture can already be gone after a browser-side cancel.
      }
    }

    function onRollDown(e: PointerEvent): void {
      if (!steerable.value || e.button !== 0 || rollPointer !== null) return;
      e.preventDefault();
      e.stopPropagation();
      cancelFlight();
      rollPointer = e.pointerId;
      rollCapture = e.currentTarget as HTMLElement;
      rollDragging.value = true;
      try {
        rollCapture.setPointerCapture?.(e.pointerId);
      } catch {
        // Window listeners are the fallback for synthetic / older events.
      }
      rollFromPointer(e);
    }

    function onRollMove(e: PointerEvent): void {
      if (e.pointerId !== rollPointer) return;
      if (e.buttons === 0) {
        endRollDrag(e.pointerId);
        return;
      }
      rollFromPointer(e);
    }

    function onRollUp(e: PointerEvent): void {
      endRollDrag(e.pointerId);
    }

    function onRollLostCapture(e: PointerEvent): void {
      endRollDrag(e.pointerId);
    }

    function onRollKey(e: KeyboardEvent): void {
      if (!steerable.value) return;
      const next = gizmoRollKeyValue(rollDeg.value, e.key);
      if (next === null) return;
      e.preventDefault();
      e.stopPropagation();
      pickRoll(next);
    }

    function onWindowBlur(): void {
      endFovDrag();
      endRollDrag();
    }

    function onFovKey(e: KeyboardEvent): void {
      if (!steerable.value) return;
      const next = gizmoFovKeyValue(fovDeg.value, e.key);
      if (next === null) return;
      e.preventDefault();
      e.stopPropagation();
      setFov(next);
    }

    function onDown(e: PointerEvent): void {
      const target = e.target as Element;
      if (
        target.closest(".hk-mm-zoom-bar") ||
        target.closest(".hk-mm-zoom-pop") ||
        target.closest(".hk-mm3d-fov") ||
        target.closest(".hk-mm3d-roll")
      )
        return;
      sliderOpen.value = false;
      // A controller on a non-interactive board is a read-out only (the
      // press is still swallowed: a drag must not select the read-out).
      if (isGizmo.value && !steerable.value) {
        e.preventDefault();
        return;
      }
      e.stopPropagation();
      e.preventDefault();
      dragging.value = true;
      if (isGizmo.value) {
        cancelFlight();
        const p = ballPoint(e);
        const hit = gizmoHitTest(p.x, p.y, gizmoView.value.handles);
        drag =
          hit.kind === "handle"
            ? { kind: "press", handle: gizmoView.value.handles[hit.index], startX: e.clientX, startY: e.clientY }
            : hit.kind === "ring"
              ? { kind: "roll", lastAngle: Math.atan2(p.y, p.x) }
              : { kind: "orbit", lastX: e.clientX, lastY: e.clientY };
      } else {
        drag = { kind: "map", lastX: e.clientX, lastY: e.clientY };
      }
      rootRef.value?.setPointerCapture(e.pointerId);
    }
    function onMove(e: PointerEvent): void {
      if (!dragging.value || !drag) return;
      e.stopPropagation();
      if (drag.kind === "map") {
        const next = orbitDelta(theta, phi, e.clientX - drag.lastX, e.clientY - drag.lastY);
        theta = next.theta;
        phi = next.phi;
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;
        return;
      }
      if (drag.kind === "orbit") {
        orbitBy(e.clientX - drag.lastX, e.clientY - drag.lastY);
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;
        return;
      }
      if (drag.kind === "roll") {
        const p = ballPoint(e);
        const angle = Math.atan2(p.y, p.x);
        // SVG angles grow clockwise on screen — the marker's own direction
        // — so the swept angle is the roll, wrapped across the ±π seam.
        const swept = wrapRollDeg(((angle - drag.lastAngle) * 180) / Math.PI);
        drag.lastAngle = angle;
        if (swept !== 0) rollBy(swept);
        return;
      }
      // A tap that travelled past the slop is a drag, not a snap — and the
      // travel beyond the slop already orbits, so nothing is swallowed.
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (Math.abs(dx) + Math.abs(dy) > CLICK_SLOP_PX) {
        orbitBy(
          dx - Math.max(-CLICK_SLOP_PX, Math.min(CLICK_SLOP_PX, dx)),
          dy - Math.max(-CLICK_SLOP_PX, Math.min(CLICK_SLOP_PX, dy)),
        );
        drag = { kind: "orbit", lastX: e.clientX, lastY: e.clientY };
      }
    }
    function onUp(e: PointerEvent): void {
      if (!dragging.value) return;
      e.stopPropagation();
      const held = drag;
      drag = null;
      dragging.value = false;
      rootRef.value?.releasePointerCapture(e.pointerId);
      if (held?.kind === "press" && steerable.value) snapToAxis(held.handle.axis, held.handle.sign);
    }
    function onWheel(e: WheelEvent): void {
      e.stopPropagation();
      e.preventDefault();
      if (isGizmo.value) {
        const request = gizmoDollyRequest(e.deltaY, e.deltaMode);
        if (request && steerable.value) {
          cancelFlight();
          const controls = props.engine.controls;
          if (request.direction === "in") controls.dollyIn(request.scale);
          else controls.dollyOut(request.scale);
        }
        return;
      }
      zoomPercent.value = clampMinimapZoom(
        zoomPercent.value + (e.deltaY < 0 ? MINIMAP_ZOOM_STEP_PERCENT : -MINIMAP_ZOOM_STEP_PERCENT),
      );
    }

    function bindGestures(): void {
      const el = rootRef.value;
      if (!el || gestureEl === el) return;
      unbindGestures();
      gestureEl = el;
      el.addEventListener("pointerdown", onDown);
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerup", onUp);
      el.addEventListener("pointercancel", onUp);
      el.addEventListener("wheel", onWheel, { passive: false });
    }
    function unbindGestures(): void {
      const el = gestureEl;
      gestureEl = null;
      if (!el) return;
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("wheel", onWheel);
    }

    // ── zoom bar ────────────────────────────────────────────────────────
    const canStepIn = computed(() => zoomPercent.value < MINIMAP_MAX_ZOOM_PERCENT - 1e-9);
    const canStepOut = computed(() => zoomPercent.value > MINIMAP_MIN_ZOOM_PERCENT + 1e-9);
    function stepZoom(dir: number): void {
      zoomPercent.value = clampMinimapZoom(zoomPercent.value + dir * MINIMAP_ZOOM_STEP_PERCENT);
    }
    function resetView(): void {
      sliderOpen.value = false;
      seeded = false;
      zoomPercent.value = 100;
      // The view controller's own state (user ruling 2026-12-20): a level
      // horizon and the lens the board mounted with. `steerable` is the
      // controller's per-frame read of `controls.enabled`; in map mode no
      // frame samples it, so the reset asks the LIVE controls instead of a
      // snapshot that can be stale by a mode. A read-out board is never
      // fought — only the host's own reset runs there.
      if (props.engine.controls.enabled !== false) {
        const { camera, controls } = props.engine;
        camera.up.set(0, 1, 0);
        rollShown = 0;
        rollPending.value = 0;
        // Restore the MOUNTED lens even when it sits outside the arc's
        // 10°–120° ladder: the host's applyCameraConfig owns the final
        // clamp (the ladder belongs to the arc). The readback keeps
        // `fovWritten`/`fovDeg` in step so the arc reads the restored lens
        // at once; its DISPLAY still clamps to the ladder.
        if (camera.fov !== mountedFov) {
          props.engine.applyCameraConfig({ fov: mountedFov });
        }
        fovWritten = camera.fov;
        fovDeg.value = clampGizmoFov(camera.fov, defaultFov);
        controls.update();
      }
      props.onReset?.();
    }
    function toggleCollapsed(next: boolean): void {
      endFovDrag();
      endRollDrag();
      collapsed.value = next;
      if (next) sliderOpen.value = false;
    }
    function toggleMode(): void {
      // An open pop or a mid-gesture belongs to the mode being left.
      endFovDrag();
      endRollDrag();
      drag = null;
      dragging.value = false;
      sliderOpen.value = false;
      mode.value = isGizmo.value ? "map" : "gizmo";
    }

    // Slider pop dismissal (same shield as the 2D minimap).
    function onDocPointerDown(e: PointerEvent): void {
      if (!rootRef.value?.contains(e.target as Node)) sliderOpen.value = false;
    }
    function onDocKeydown(e: KeyboardEvent): void {
      if (e.key === "Escape") sliderOpen.value = false;
    }
    watch(sliderOpen, (open) => {
      if (open) {
        document.addEventListener("pointerdown", onDocPointerDown, true);
        document.addEventListener("keydown", onDocKeydown, true);
      } else {
        document.removeEventListener("pointerdown", onDocPointerDown, true);
        document.removeEventListener("keydown", onDocKeydown, true);
      }
    });

    // ── the GL map ──────────────────────────────────────────────────────
    /** Dispose the map's renderer and take its helpers back out of the
     *  scene. Called when the controller replaces the map (no second GL
     *  context is kept alive behind an SVG) and on unmount. */
    function releaseRenderer(): void {
      if (renderer) {
        renderer.dispose();
        renderer.forceContextLoss?.();
        renderer = null;
      }
      mapCamera = null;
      stripHelpers();
    }

    /** GL-surface init, safe to call repeatedly. Called from onMounted
     *  (expanded map mounts), from the expand transition and when the bar
     *  toggles back from the controller (both REBUILD the canvas element,
     *  so a surviving renderer would keep painting into the detached
     *  element and the reopened map would stay empty — detect the swap
     *  and rebuild against the live canvas, helpers included). */
    function initRenderer(): void {
      if (renderer && renderer.domElement === canvasRef.value) return;
      releaseRenderer();
      const canvas = canvasRef.value;
      if (!canvas || collapsed.value || isGizmo.value) return;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      } catch {
        renderer = null; // no WebGL: the map quietly stays empty
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(MAP_W, MAP_H);
      renderer.setClearColor(0x000000, 0);

      mapCamera = new THREE.PerspectiveCamera(48, MAP_W / MAP_H, 0.1, 10000);
      mapCamera.layers.enable(BOARD3D_HELPERS_LAYER);

      buildHelpers();
      refit();
    }
    onMounted(() => {
      removePostRender = props.engine.addPostRender(onFrame);
      bindGestures();
      window.addEventListener("pointermove", onFovMove);
      window.addEventListener("pointermove", onRollMove);
      window.addEventListener("pointerup", onFovUp);
      window.addEventListener("pointerup", onRollUp);
      window.addEventListener("pointercancel", onFovUp);
      window.addEventListener("pointercancel", onRollUp);
      window.addEventListener("blur", onWindowBlur);
      if (!collapsed.value) initRenderer();
    });
    watch(collapsed, (folded) => {
      if (!folded) {
        void nextTick(() => {
          bindGestures();
          initRenderer();
        });
      }
    });
    watch(mode, (next) => {
      if (next === "gizmo") releaseRenderer();
      else void nextTick(initRenderer);
    });

    onBeforeUnmount(() => {
      endFovDrag();
      endRollDrag();
      removePostRender?.();
      unbindGestures();
      window.removeEventListener("pointermove", onFovMove);
      window.removeEventListener("pointermove", onRollMove);
      window.removeEventListener("pointerup", onFovUp);
      window.removeEventListener("pointerup", onRollUp);
      window.removeEventListener("pointercancel", onFovUp);
      window.removeEventListener("pointercancel", onRollUp);
      window.removeEventListener("blur", onWindowBlur);
      document.removeEventListener("pointerdown", onDocPointerDown, true);
      document.removeEventListener("keydown", onDocKeydown, true);
      releaseRenderer();
    });

    // ── render ──────────────────────────────────────────────────────────

    function axisViewLabel(axis: GizmoAxis, sign: 1 | -1): string {
      // Six literal keys (the i18n usage audit pins them by name).
      if (axis === 0) {
        return sign > 0
          ? t("hikari::minimap3d.viewPosX", "View from +X")
          : t("hikari::minimap3d.viewNegX", "View from -X");
      }
      if (axis === 1) {
        return sign > 0
          ? t("hikari::minimap3d.viewPosY", "View from +Y")
          : t("hikari::minimap3d.viewNegY", "View from -Y");
      }
      return sign > 0
        ? t("hikari::minimap3d.viewPosZ", "View from +Z")
        : t("hikari::minimap3d.viewNegZ", "View from -Z");
    }

    function onHandleKey(e: KeyboardEvent, handle: GizmoHandle): void {
      if (e.key !== "Enter" && e.key !== " " && e.key !== "Spacebar") return;
      if (!steerable.value) return;
      e.preventDefault();
      e.stopPropagation();
      cancelFlight();
      snapToAxis(handle.axis, handle.sign);
    }

    /** The inset navigation ball with its concentric FOV arc. */
    function renderGizmo(): VNode {
      const view = gizmoView.value;
      const canSteer = view.steerable;
      const radius = GIZMO_BALL_RADIUS;
      const rollRad = (rollDeg.value * Math.PI) / 180;
      const [markerX, markerY] = gizmoSvgPoint(Math.sin(rollRad), Math.cos(rollRad), GIZMO_OUTER_RADIUS);
      const viewBox = `0 0 ${GIZMO_VIEWBOX_WIDTH} ${GIZMO_VIEWBOX_HEIGHT}`;
      const centre = `translate(${GIZMO_CENTER_X} ${GIZMO_CENTER_Y})`;
      const fovFraction =
        (fovDeg.value - GIZMO_FOV_MIN_DEG) / (GIZMO_FOV_MAX_DEG - GIZMO_FOV_MIN_DEG);
      const fovTrack = gizmoFovArcPath(1);
      const fovHit = gizmoFovArcHitPath();
      const fovFill = gizmoFovArcPath(fovFraction);
      const [fovThumbX, fovThumbY] = gizmoFovArcPoint(fovFraction);
      const fovShown = Math.round(fovDeg.value);
      const rollTrack = gizmoRollArcPath(1);
      const rollHit = gizmoRollArcHitPath();
      const rollFill = gizmoRollArcPath(rollFraction.value);
      const [rollThumbX, rollThumbY] = gizmoRollArcPoint(rollFraction.value);
      return (
        <div class="hk-mm3d-gizmo">
          <svg
            ref={ballRef}
            class="hk-mm3d-gizmo-ball"
            viewBox={viewBox}
            role="group"
            aria-label={t("hikari::minimap3d.ball", "Drag to orbit the view")}
          >
            <g transform={centre}>
              <circle class="hk-mm3d-gizmo-ring" r={GIZMO_OUTER_RADIUS} />
              {canSteer && (
                <circle class="hk-mm3d-gizmo-ring-hit" r={GIZMO_OUTER_RADIUS}>
                  <title>{t("hikari::minimap3d.ring", "Drag to roll the view")}</title>
                </circle>
              )}
              <circle class="hk-mm3d-gizmo-outline" r={radius} />
              {view.handles.map((handle) => {
                if (handle.sign < 0) return null;
                const [x2, y2] = gizmoSvgPoint(handle.x, handle.y, radius);
                return (
                  <line
                    key={`axis-${AXIS_CLASS[handle.axis]}`}
                    class={`hk-mm3d-gizmo-axis is-${AXIS_CLASS[handle.axis]}`}
                    x1={0}
                    y1={0}
                    x2={x2}
                    y2={y2}
                  />
                );
              })}
              <circle class="hk-mm3d-gizmo-pivot" r={2} />
              {view.handles.map((handle, index) => {
                const [cx, cy] = gizmoSvgPoint(handle.x, handle.y, radius);
                const positive = handle.sign > 0;
                // An end is live only when the board both accepts steering
                // AND can arrive at that view. The second half used to be
                // invisible: the end looked like a button (pointer cursor,
                // tab stop, no aria-disabled) and a tap did nothing, which
                // reads as a broken card rather than a view this scene does
                // not have. It is stated now — see `data-reachable`.
                const enabled = canSteer && view.reachable[index] !== false;
                return (
                  <g
                    key={`end-${AXIS_CLASS[handle.axis]}-${handle.sign > 0 ? "p" : "n"}`}
                    class={[
                      "hk-mm3d-gizmo-handle",
                      `is-${AXIS_CLASS[handle.axis]}`,
                      positive ? "is-positive" : "is-negative",
                    ].join(" ")}
                    role="button"
                    tabindex={enabled ? 0 : -1}
                    aria-disabled={!enabled || undefined}
                    aria-label={axisViewLabel(handle.axis, handle.sign)}
                    data-axis={AXIS_CLASS[handle.axis]}
                    data-sign={handle.sign > 0 ? "1" : "-1"}
                    // Only an end pointing AWAY recedes; a side-on one is as
                    // bright as one facing the eye.
                    data-depth={handle.depth < GIZMO_RECEDE_DEPTH ? "far" : "near"}
                    // MUT:axis-reachable — dropping this attribute (or
                    // reporting every end reachable) reddens the
                    // unreachable-end pins in HkMinimap3D.gizmo.test.tsx.
                    data-reachable={enabled ? "true" : "false"}
                    onKeydown={(e: KeyboardEvent) => onHandleKey(e, handle)}
                  >
                    <circle class="hk-mm3d-gizmo-disc" cx={cx} cy={cy} r={positive ? 6 : 3.5} />
                    {positive && (
                      <text class="hk-mm3d-gizmo-letter" x={cx} y={cy + 2.4}>
                        {AXIS_LETTER[handle.axis]}
                      </text>
                    )}
                  </g>
                );
              })}
              <circle class="hk-mm3d-gizmo-roll-dot" cx={markerX} cy={markerY} r={3.5} />
            </g>
          </svg>
          <div
            class="hk-mm3d-fov"
            role="slider"
            tabindex={canSteer ? 0 : -1}
            aria-orientation="vertical"
            aria-label={t("hikari::minimap3d.fov", "Field of view")}
            aria-valuemin={GIZMO_FOV_MIN_DEG}
            aria-valuemax={GIZMO_FOV_MAX_DEG}
            aria-valuenow={fovShown}
            aria-valuetext={`${fovShown}°`}
            aria-disabled={!canSteer || undefined}
            data-dragging={fovDragging.value ? "" : undefined}
            onPointerdown={onFovDown}
            onLostpointercapture={onFovLostCapture}
            onKeydown={onFovKey}
          >
            <svg class="hk-mm3d-fov-arc" viewBox={viewBox} aria-hidden="true">
              <g transform={centre}>
                <path class="hk-mm3d-fov-track" d={fovTrack} />
                {fovFill && <path class="hk-mm3d-fov-fill" d={fovFill} />}
                {canSteer && (
                  <path class="hk-mm3d-fov-hit" d={fovHit}>
                    <title>{t("hikari::minimap3d.fov", "Field of view")}</title>
                  </path>
                )}
                <circle class="hk-mm3d-fov-thumb" cx={fovThumbX} cy={fovThumbY} r={4.5} />
              </g>
              <text class="hk-mm3d-fov-caption" x={GIZMO_FOV_TEXT_X} y={GIZMO_FOV_CAPTION_Y}>
                {t("hikari::minimap3d.fovShort", "FOV")}
              </text>
              <text class="hk-mm3d-fov-value" x={GIZMO_FOV_TEXT_X} y={GIZMO_FOV_VALUE_Y}>
                {fovShown}°
              </text>
            </svg>
          </div>
          <div
            class="hk-mm3d-roll"
            role="slider"
            tabindex={canSteer ? 0 : -1}
            aria-orientation="vertical"
            aria-label={t("hikari::minimap3d.roll", "Roll")}
            aria-valuemin={GIZMO_ROLL_MIN_DEG}
            aria-valuemax={GIZMO_ROLL_MAX_DEG}
            aria-valuenow={Math.round(rollDeg.value)}
            aria-valuetext={formatRollDeg(rollDeg.value)}
            aria-disabled={!canSteer || undefined}
            data-dragging={rollDragging.value ? "" : undefined}
            onPointerdown={onRollDown}
            onLostpointercapture={onRollLostCapture}
            onKeydown={onRollKey}
          >
            <svg class="hk-mm3d-roll-arc" viewBox={viewBox} aria-hidden="true">
              <g transform={centre}>
                <path class="hk-mm3d-roll-track" d={rollTrack} />
                {rollFill && <path class="hk-mm3d-roll-fill" d={rollFill} />}
                {canSteer && (
                  <path class="hk-mm3d-roll-hit" d={rollHit}>
                    <title>{t("hikari::minimap3d.roll", "Roll")}</title>
                  </path>
                )}
                <circle class="hk-mm3d-roll-thumb" cx={rollThumbX} cy={rollThumbY} r={4.5} />
              </g>
              <text class="hk-mm3d-roll-caption" x={GIZMO_ROLL_TEXT_X} y={GIZMO_ROLL_CAPTION_Y}>
                {t("hikari::minimap3d.roll", "Roll")}
              </text>
              <text class="hk-mm3d-roll-value" x={GIZMO_ROLL_TEXT_X} y={GIZMO_ROLL_VALUE_Y}>
                {formatRollDeg(rollDeg.value)}
              </text>
            </svg>
          </div>
        </div>
      );
    }

    return () => {
      if (collapsed.value) {
        // The folded affordance, mirroring the 2D HkMinimap: a small
        // semi-transparent map-icon button pinned where the card sat.
        return (
          <button
            ref={rootRef}
            type="button"
            class="hk-minimap hk-minimap3d hk-minimap--collapsed"
            aria-label={t("hikari::zoomToolbar.expandMap", "Show minimap")}
            title={t("hikari::zoomToolbar.expandMap", "Show minimap")}
            onClick={() => toggleCollapsed(false)}
          >
            <MapIcon size={16} />
          </button>
        );
      }
      const gizmo = isGizmo.value;
      return (
        <div
          ref={rootRef}
          class="hk-minimap hk-minimap3d"
          data-minimap-mode={mode.value}
          data-dragging={dragging.value ? "" : undefined}
        >
          {gizmo ? (
            renderGizmo()
          ) : (
            <canvas ref={canvasRef} class="hk-minimap3d-canvas" width={MAP_W} height={MAP_H} />
          )}
          {/* Both modes carry the SAME three-seat bar (user ruling
              2026-12-21): the reset (restore the original camera) first
              with the mode toggle beside it at the inline-start edge, the
              map's ± zoom pair flanking the percent label as one centred
              cluster (with zoomControls), and the collapse (hide) toggle
              at the inline-end edge — both modes. The controller's roll
              triple retired with the roll arc (2026-12-20), so the two
              bars are identical and the card height matches. */}
          <div class="hk-mm-zoom-bar">
            <div class="hk-mm-bar-start">
              <button
                class="hk-mm-zoom-btn hk-mm-zoom-reset-btn"
                type="button"
                onClick={resetView}
                aria-label={t("hikari::zoomToolbar.resetView", "Reset view")}
                title={t("hikari::zoomToolbar.resetView", "Reset view")}
              >
                <RotateCcw size={11} />
              </button>
              <button
                class="hk-mm-zoom-btn hk-mm-mode-btn"
                type="button"
                onClick={toggleMode}
                aria-label={
                  gizmo
                    ? t("hikari::zoomToolbar.expandMap", "Show minimap")
                    : t("hikari::minimap3d.showController", "Show view controller")
                }
                title={
                  gizmo
                    ? t("hikari::zoomToolbar.expandMap", "Show minimap")
                    : t("hikari::minimap3d.showController", "Show view controller")
                }
              >
                {gizmo ? <MapIcon size={12} /> : <Axis3D size={12} />}
              </button>
            </div>
            {!gizmo && props.zoomControls && (
              <div class="hk-mm-bar-center">
                <button
                  class="hk-mm-zoom-btn"
                  type="button"
                  onClick={() => stepZoom(-1)}
                  disabled={!canStepOut.value}
                  aria-label={t("hikari::zoomToolbar.zoomOut", "Zoom out")}
                  title={t("hikari::zoomToolbar.zoomOut", "Zoom out")}
                >
                  <ZoomOut size={12} />
                </button>
                <button
                  class="hk-mm-zoom-label"
                  type="button"
                  aria-haspopup="dialog"
                  aria-expanded={sliderOpen.value ? "true" : "false"}
                  onClick={() => {
                    sliderOpen.value = !sliderOpen.value;
                  }}
                  title={t("hikari::zoomToolbar.zoomSlider", "Zoom level")}
                >
                  {`${zoomPercent.value}%`}
                </button>
                <button
                  class="hk-mm-zoom-btn"
                  type="button"
                  onClick={() => stepZoom(1)}
                  disabled={!canStepIn.value}
                  aria-label={t("hikari::zoomToolbar.zoomIn", "Zoom in")}
                  title={t("hikari::zoomToolbar.zoomIn", "Zoom in")}
                >
                  <ZoomIn size={12} />
                </button>
              </div>
            )}
            <div class="hk-mm-bar-end">
              {props.collapsible && (
                <button
                  class="hk-mm-zoom-btn hk-mm-collapse-btn"
                  type="button"
                  onClick={() => toggleCollapsed(true)}
                  aria-label={t("hikari::zoomToolbar.collapseMap", "Hide minimap")}
                  title={t("hikari::zoomToolbar.collapseMap", "Hide minimap")}
                >
                  <Minimize2 size={11} />
                </button>
              )}
            </div>
          </div>
          {sliderOpen.value && !gizmo && (
            <div class="hk-mm-zoom-pop">
              <HSlider
                modelValue={zoomPercent.value}
                min={MINIMAP_MIN_ZOOM_PERCENT}
                max={MINIMAP_MAX_ZOOM_PERCENT}
                step={MINIMAP_ZOOM_STEP_PERCENT}
                size="sm"
                ariaLabel={t("hikari::zoomToolbar.zoomSlider", "Zoom level")}
                formatValue={(v: number) => `${v}%`}
                onUpdate:modelValue={(v: number) => {
                  zoomPercent.value = clampMinimapZoom(v);
                }}
              />
              <div class="hk-mm-zoom-pop-scale" aria-hidden="true">
                <span>{`${MINIMAP_MIN_ZOOM_PERCENT}%`}</span>
                <span>{`${MINIMAP_MAX_ZOOM_PERCENT}%`}</span>
              </div>
            </div>
          )}
        </div>
      );
    };
  },
});
