/**
 * scene3d — pure math behind HkBoard3D / HkMinimap3D.
 *
 * Everything in here is dependency-free (no three import) so the geometry
 * is unit-testable in happy-dom and reusable from shaders-less contexts:
 *
 *  - `hashIdToUnit` / `lerpPalette` — stable "slide a palette by id" colour
 *    assignment (fleet stars/planets key their hue off the node id);
 *  - `orbitDelta` — pointer-drag → spherical angles for the 3D minimap
 *    (the minimap eye rides a SPHERE centred on the main camera);
 *  - `fitDistance` / `viewPlaneHalfExtents` / `planeCorners` — camera-fit
 *    and view-plane (frustum footprint) geometry for the minimap overlay;
 *  - the `gizmo*` / `GIZMO_*` family — the 3D minimap's view-controller
 *    mode: the world axes projected into the main camera's frame (every
 *    handle's screen position and depth), the horizon roll, the axis-view
 *    snap poses and the hit test.
 */

export type Vec3 = [number, number, number];

/** Layer the minimap-only helpers (main-camera glyph, view-plane frame)
 *  live on — the main camera never enables it, the minimap camera does.
 *  (Lives here, not in HkBoard3D.tsx, so the minimap doesn't need a
 *  runtime import of the board — the two components stay acyclic.) */
export const BOARD3D_HELPERS_LAYER = 1;

/** Layer the main-camera-only gizmos live on — the hover frame. The
 *  minimap camera never enables it, so a pointer affordance stays out of
 *  the map render while the page's own eye still sees it. */
export const BOARD3D_MAIN_LAYER = 2;

/** FNV-1a 32-bit hash of a string folded into [0, 1). Stable across runs
 *  and platforms — the same node id always lands on the same palette stop. */
export function hashIdToUnit(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    // FNV prime multiply via shifts (32-bit).
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  // Second fold so the low bits (which dominate the /2^32 result) depend
  // on every character — without it short ids cluster.
  h ^= h >>> 13;
  h = (h * 0x5bd1e995) >>> 0;
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

function hexToRgb(hex: string): Vec3 {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return [1, 1, 1];
  const v = parseInt(m[1], 16);
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}

/**
 * Slide along an evenly-spaced hex palette: t=0 → first stop, t=1 → last
 * stop, linear interpolation between adjacent stops. Returns linear-space
 * rgb in [0,1]. A degenerate palette (empty) yields white; a single stop
 * yields that stop.
 */
export function lerpPalette(palette: string[], t: number): Vec3 {
  if (palette.length === 0) return [1, 1, 1];
  if (palette.length === 1) return hexToRgb(palette[0]);
  // A non-finite position is a caller bug, not a colour: clamp it to the
  // first stop instead of indexing the palette with NaN (which would
  // throw from hexToRgb) — same tolerance clampMinimapZoom shows.
  const clamped = Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0;
  const x = clamped * (palette.length - 1);
  const i = Math.min(palette.length - 2, Math.floor(x));
  const f = x - i;
  const a = hexToRgb(palette[i]);
  const b = hexToRgb(palette[i + 1]);
  return [
    a[0] + (b[0] - a[0]) * f,
    a[1] + (b[1] - a[1]) * f,
    a[2] + (b[2] - a[2]) * f,
  ];
}

/** Combined helper: id → stable palette colour. */
export function paletteColorForId(id: string, palette: string[]): Vec3 {
  return lerpPalette(palette, hashIdToUnit(id));
}

// ── Minimap spherical orbit ─────────────────────────────────────────────

/** Hard polar clamps keep the minimap eye off the exact poles (where the
 *  azimuth is degenerate and the view would flip). */
export const MINIMAP_MIN_POLAR = 0.12;
export const MINIMAP_MAX_POLAR = Math.PI - 0.12;

/** Radians of orbit per dragged pixel: one full drag across the minimap
 *  (~160 px) sweeps a little over a half-turn. */
export const MINIMAP_DRAG_RADIANS_PER_PX = (Math.PI * 1.25) / 160;

/**
 * Drag-to-orbit for the 3D minimap: the pointer delta (CSS px) rotates the
 * minimap eye around the sphere centred on the MAIN camera. Horizontal drag
 * sweeps azimuth, vertical drag sweeps polar (clamped off the poles).
 */
export function orbitDelta(
  theta: number,
  phi: number,
  dxPx: number,
  dyPx: number,
): { theta: number; phi: number } {
  const t = theta + dxPx * MINIMAP_DRAG_RADIANS_PER_PX;
  // Vertical drag DOWN lowers the eye (moving the view under the scene),
  // matching the "grab the sphere" feel of the main orbit controls.
  const p = phi + dyPx * MINIMAP_DRAG_RADIANS_PER_PX;
  return {
    theta: t,
    phi: Math.min(MINIMAP_MAX_POLAR, Math.max(MINIMAP_MIN_POLAR, p)),
  };
}

/** Eye position on the sphere around `center`. */
export function sphericalPosition(
  center: Vec3,
  theta: number,
  phi: number,
  radius: number,
): Vec3 {
  const sp = Math.sin(phi);
  return [
    center[0] + radius * sp * Math.sin(theta),
    center[1] + radius * Math.cos(phi),
    center[2] + radius * sp * Math.cos(theta),
  ];
}

// ── Fit / frustum geometry ──────────────────────────────────────────────

/**
 * Distance at which a sphere of `radius` exactly fills a `fovDeg` vertical
 * field of view, honouring the horizontal narrowing when aspect < 1.
 */
export function fitDistance(radius: number, fovDeg: number, aspect: number): number {
  if (!(radius > 0) || !(fovDeg > 0) || !(aspect > 0)) return 1;
  const vfov = (fovDeg * Math.PI) / 180;
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
  const fov = Math.min(vfov, hfov);
  return radius / Math.sin(fov / 2);
}

/** Half extents of the view plane `dist` in front of the camera — the
 *  "what the main view is looking at" quad the minimap draws. */
export function viewPlaneHalfExtents(
  fovDeg: number,
  aspect: number,
  dist: number,
): { halfW: number; halfH: number } {
  const halfH = Math.tan(((fovDeg / 2) * Math.PI) / 180) * dist;
  return { halfW: halfH * aspect, halfH };
}

/** The four corners (±right·halfW ±up·halfH around `center`), ordered
 *  top-left, top-right, bottom-right, bottom-left as seen by the camera. */
export function planeCorners(
  center: Vec3,
  right: Vec3,
  up: Vec3,
  halfW: number,
  halfH: number,
): [Vec3, Vec3, Vec3, Vec3] {
  const at = (sr: number, su: number): Vec3 => [
    center[0] + right[0] * halfW * sr + up[0] * halfH * su,
    center[1] + right[1] * halfW * sr + up[1] * halfH * su,
    center[2] + right[2] * halfW * sr + up[2] * halfH * su,
  ];
  return [at(-1, 1), at(1, 1), at(1, -1), at(-1, -1)];
}

// ── Hover frame (the 8-corner selection box) ────────────────────────────

/** Corner arm length, as a fraction of the side it runs along. */
export const HOVER_BOX_ARM_RATIO = 0.24;

/** Breathing room between the object's bounds and its frame. */
export const HOVER_BOX_PADDING = 1.08;

/** Floor on a degenerate axis — a flat card or a zero-thickness plane
 *  must still read as a box instead of collapsing onto one line. As a
 *  fraction of the box's LONGEST side. */
export const HOVER_BOX_MIN_EXTENT_RATIO = 0.12;

/**
 * The line-segment positions of a hover frame for a box of `size`
 * centred on the origin: EIGHT CORNERS, three arms each (8 × 3 × 2 = 48
 * vertices). Corner brackets rather than a full wireframe — the frame
 * reads as a box around the object without drawing a cage over it.
 *
 * Each arm runs along one axis and is HOVER_BOX_ARM_RATIO of THAT axis,
 * which is what makes the geometry scale-invariant: the built-in frame
 * builds a unit box and scales it by `size`, so a consumer building its
 * own frame from this helper gets the same bracket.
 *
 * Degenerate sizes (non-finite, ≤ 0) are treated as 0; callers that care
 * about a zero-size box collapse check it before building the frame.
 */
export function hoverBoxSegments(size: Vec3): Float32Array {
  const [sx, sy, sz] = [0, 1, 2].map((i) => {
    const v = size[i];
    return Number.isFinite(v) && v > 0 ? v : 0;
  }) as Vec3;
  const arms: Vec3 = [
    HOVER_BOX_ARM_RATIO * sx,
    HOVER_BOX_ARM_RATIO * sy,
    HOVER_BOX_ARM_RATIO * sz,
  ];
  const out = new Float32Array(8 * 3 * 2 * 3);
  let at = 0;
  for (const ix of [-1, 1]) {
    for (const iy of [-1, 1]) {
      for (const iz of [-1, 1]) {
        const corner: Vec3 = [(ix * sx) / 2, (iy * sy) / 2, (iz * sz) / 2];
        for (let axis = 0; axis < 3; axis += 1) {
          // One arm per axis, all pointing INWARD from the corner (the
          // sign flip is what makes the bracket hug the box).
          const tip: Vec3 = [corner[0], corner[1], corner[2]];
          tip[axis] -= [ix, iy, iz][axis] * arms[axis];
          out[at] = corner[0];
          out[at + 1] = corner[1];
          out[at + 2] = corner[2];
          out[at + 3] = tip[0];
          out[at + 4] = tip[1];
          out[at + 5] = tip[2];
          at += 6;
        }
      }
    }
  }
  return out;
}

/** Minimap zoom-ladder governance: the ± buttons step the view-radius
 *  factor by a fixed 15% rung inside [50%, 250%] of the auto-fit radius. */
export const MINIMAP_ZOOM_STEP_PERCENT = 15;
export const MINIMAP_MIN_ZOOM_PERCENT = 50;
export const MINIMAP_MAX_ZOOM_PERCENT = 250;

export function clampMinimapZoom(percent: number): number {
  if (!Number.isFinite(percent)) return 100;
  return Math.min(MINIMAP_MAX_ZOOM_PERCENT, Math.max(MINIMAP_MIN_ZOOM_PERCENT, percent));
}

// ── Navigation gizmo (the 3D minimap's view-controller mode) ───────────
//
// The gizmo is drawn from the MAIN camera's pose alone: the three world
// axes expressed in the camera's own frame give every handle's screen
// position and depth, and the world-up's screen direction gives the roll.
//
// Steering deliberately does NOT live here. The gizmo drives the board's
// own OrbitControls through its public `rotateLeft` / `rotateUp` /
// `dollyIn` / `dollyOut`, so it inherits the canvas drag's damping, polar
// and distance windows verbatim — one implementation path for one gesture.
// Roll is the one pose the controls do not own: it is `camera.up` rotated
// about the view axis (OrbitControls caches its up→Y frame at construction
// and re-aims the camera with `lookAt` every frame, so a rolled up vector
// tilts the horizon while orbit, clamps and flights keep working unchanged).

/** Axis index: 0 = X, 1 = Y, 2 = Z. */
export type GizmoAxis = 0 | 1 | 2;

/** Handle sign: the positive (+) or negative (−) end of an axis. */
export type GizmoSign = 1 | -1;

/** The world axes in index order — the gizmo's three labelled directions. */
export const GIZMO_AXES: readonly Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

/** The ball's geometry in SVG user units. The whole controller keeps the
 *  map canvas' 160×110 footprint; the ball itself is inset at (52, 55), so
 *  its roll ring has breathing room on every side. */
export const GIZMO_VIEWBOX_WIDTH = 160;
export const GIZMO_VIEWBOX_HEIGHT = 110;
export const GIZMO_CENTER_X = 52;
export const GIZMO_CENTER_Y = 55;
export const GIZMO_OUTER_RADIUS = 44;
export const GIZMO_BALL_RADIUS = 33;

/** Press-to-hit radius around a handle centre (disc + slop), and the
 *  half-width of the roll ring's grab zone — both in user units. */
export const GIZMO_HANDLE_HIT_RADIUS = 10;
export const GIZMO_RING_HALF_WIDTH = 5;

/** Orbit sensitivity. OrbitControls sweeps 2π per canvas height; the ball
 *  is ~110 px tall, so one full sweep is normalised to this many pixels
 *  (≈165° across the ball) — the canvas' "grab the scene" pace without
 *  its twitchiness on a tiny surface. */
export const GIZMO_ORBIT_PX = 240;

/** The roll ladder: the bar's ± rungs and the slider pop's bounds. */
export const GIZMO_ROLL_STEP_DEG = 15;
export const GIZMO_ROLL_MIN_DEG = -180;
export const GIZMO_ROLL_MAX_DEG = 180;

/** The field-of-view ladder and the right-hand arc it rides. Angles are
 *  clockwise from twelve o'clock: 30° is the upper (wide-lens) end, 150°
 *  the lower (narrow-lens) end. */
export const GIZMO_FOV_MIN_DEG = 10;
export const GIZMO_FOV_MAX_DEG = 120;
export const GIZMO_FOV_ARC_RADIUS = 52;
export const GIZMO_FOV_HIT_INNER_RADIUS = 50;
export const GIZMO_FOV_HIT_OUTER_RADIUS = 60;
export const GIZMO_FOV_ARC_START_DEG = 30;
export const GIZMO_FOV_ARC_END_DEG = 150;
export const GIZMO_FOV_TEXT_X = 132;
export const GIZMO_FOV_CAPTION_Y = 30;
export const GIZMO_FOV_VALUE_Y = 84;

/** The hair that keeps a pole view off OrbitControls' exact pole — the
 *  same trick as the board's topdown preset (`ct.z + 0.001`). */
const GIZMO_POLE_HAIR = 0.001;

/** An end pointing at least this far AWAY from the eye recedes (dimmed);
 *  a side-on one sits at depth 0, where floating-point noise would
 *  otherwise flicker it between the two tints. */
export const GIZMO_RECEDE_DEPTH = -0.05;

/** A polar window that comes this close to an axis view's elevation (in
 *  radians) still counts as reaching it. */
export const GIZMO_AXIS_TOLERANCE_RAD = 0.01;

/** OrbitControls' wheel-to-dolly contract: LINE deltas count ×16 and PAGE
 *  deltas ×100, and the scale is `0.95 ^ (|Δ| · 0.01)` at zoomSpeed 1. */
const GIZMO_DOLLY_BASE = 0.95;

function gizmoCross(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function gizmoDot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/** `v / |v|`, or `fallback` when the vector is zero or non-finite. */
function gizmoUnit(v: Vec3, fallback: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]);
  if (!(len > 1e-12)) return fallback;
  return [v[0] / len, v[1] / len, v[2] / len];
}

/** Rodrigues' rotation of `v` about the unit axis `k` by `angle` radians. */
function gizmoRotate(v: Vec3, k: Vec3, angle: number): Vec3 {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const kxv = gizmoCross(k, v);
  const f = (1 - cos) * gizmoDot(k, v);
  return [
    v[0] * cos + kxv[0] * sin + k[0] * f,
    v[1] * cos + kxv[1] * sin + k[1] * f,
    v[2] * cos + kxv[2] * sin + k[2] * f,
  ];
}

/** The main camera's screen frame in world space: `right` / `up` are the
 *  screen axes (unit, mutually perpendicular), `back` points at the viewer
 *  (−forward), so a positive dot with it means "towards the eye". */
export interface GizmoFrame {
  right: Vec3;
  up: Vec3;
  back: Vec3;
}

/**
 * Screen frame from the camera's forward axis and up vector. The up is
 * PROJECTED (a camera's `up` need not be perpendicular to its view — only
 * its screen-up is), which is what makes a rolled `camera.up` show up as a
 * tilted frame. Degenerate inputs fall back to the default camera pose.
 */
export function gizmoFrame(forward: Vec3, up: Vec3): GizmoFrame {
  const fwd = gizmoUnit(forward, [0, 0, -1]);
  const right = gizmoUnit(gizmoCross(fwd, gizmoUnit(up, [0, 1, 0])), [1, 0, 0]);
  const trueUp = gizmoUnit(gizmoCross(right, fwd), [0, 1, 0]);
  return { right, up: trueUp, back: [-fwd[0], -fwd[1], -fwd[2]] };
}

/** One axis end as the gizmo draws it: unit-disc screen coordinates (`y`
 *  is UP here; the SVG flips it) plus the depth along the view axis. */
export interface GizmoHandle {
  axis: GizmoAxis;
  sign: GizmoSign;
  x: number;
  y: number;
  /** World axis · back: positive = pointing at the viewer. */
  depth: number;
}

/**
 * The six axis ends in index order: +X, −X, +Y, −Y, +Z, −Z. An
 * orthographic projection of the unit axes, so `x² + y² + depth² = 1` and
 * a handle facing the eye sits near the centre while a side-on one lands
 * on the ball outline.
 */
export function gizmoHandles(frame: GizmoFrame): GizmoHandle[] {
  const out: GizmoHandle[] = [];
  for (let axis = 0; axis < 3; axis += 1) {
    const world = GIZMO_AXES[axis];
    for (const sign of [1, -1] as const) {
      out.push({
        axis: axis as GizmoAxis,
        sign,
        x: sign * gizmoDot(world, frame.right),
        y: sign * gizmoDot(world, frame.up),
        depth: sign * gizmoDot(world, frame.back),
      });
    }
  }
  return out;
}

/** Handle indices in PAINT order: furthest first, so the end nearest the
 *  eye is drawn on top. Ties keep index order (the sort is stable). */
export function gizmoDrawOrder(handles: readonly GizmoHandle[]): number[] {
  return handles
    .map((handle, index) => ({ handle, index }))
    .sort((a, b) => a.handle.depth - b.handle.depth)
    .map((entry) => entry.index);
}

/**
 * Horizon roll in degrees: where the world-up points on screen, measured
 * clockwise from twelve o'clock and wrapped into (−180, 180]. 0 = level
 * horizon; the camera rolling CLOCKWISE by θ reads as −θ (tilt your head
 * right and the world leans left). Undefined at the poles (the world-up
 * points straight at the viewer), where it reads 0.
 */
export function gizmoRollDeg(frame: GizmoFrame): number {
  // world up (0, 1, 0) · right / · up — the y components of the axes.
  return wrapRollDeg((Math.atan2(frame.right[1], frame.up[1]) * 180) / Math.PI);
}

/** An angle wrapped into (−180, 180]; anything non-finite is 0. */
export function wrapRollDeg(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  const wrapped = ((((deg + 180) % 360) + 360) % 360) - 180;
  return wrapped === -180 ? 180 : wrapped;
}

/** An angle held inside [−180, 180] (the stepper / slider ladder — it
 *  STOPS at the ends instead of wrapping); anything non-finite is 0. */
export function clampRollDeg(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  return Math.min(GIZMO_ROLL_MAX_DEG, Math.max(GIZMO_ROLL_MIN_DEG, deg));
}

/** One bar rung: `direction` is +1 (clockwise) or −1. `null` when the
 *  clamped target does not move (the ladder is already at that end). A
 *  junk current roll counts as level, so the rung still lands on the grid. */
export function gizmoStepRoll(rollDeg: number, direction: number): number | null {
  const current = clampRollDeg(rollDeg);
  const next = clampRollDeg(current + direction * GIZMO_ROLL_STEP_DEG);
  return next === current ? null : next;
}

/** The shortest signed change from one roll to another, in (−180, 180]. */
export function gizmoRollDelta(fromDeg: number, toDeg: number): number {
  return wrapRollDeg(toDeg - fromDeg);
}

/**
 * +180° and −180° are ONE pose, so a readout picked at the seam would flip
 * between the two. This keeps whichever sign the bar last showed: a
 * measurement within half a degree of the seam stays negative when the
 * previous roll was. Everything else passes through untouched.
 */
export function gizmoSeamRoll(measuredDeg: number, previousDeg: number): number {
  const atSeam = Math.abs(Math.abs(measuredDeg) - GIZMO_ROLL_MAX_DEG) < 0.5;
  return atSeam && previousDeg < 0 ? -GIZMO_ROLL_MAX_DEG : measuredDeg;
}

/** `rollDeg` as the bar and the slider read it: a whole number of degrees
 *  (never a signed zero, never NaN). */
export function formatRollDeg(rollDeg: number): string {
  const rounded = Number.isFinite(rollDeg) ? Math.round(rollDeg) : 0;
  return `${rounded === 0 ? 0 : rounded}°`;
}

/**
 * The up vector after the horizon rolls by `rollDeltaDeg` CLOCKWISE (the
 * ring marker follows the pointer, so the world turns with it). Roll is a
 * rotation of `up` about the view axis; the sign is the negative of the
 * marker's because a camera rolling clockwise leans the world the other
 * way (see `gizmoRollDeg`). The result is a unit vector.
 */
export function gizmoRolledUp(up: Vec3, forward: Vec3, rollDeltaDeg: number): Vec3 {
  const axis = gizmoUnit(forward, [0, 0, -1]);
  const angle = ((-rollDeltaDeg * Math.PI) / 180);
  return gizmoUnit(gizmoRotate(gizmoUnit(up, [0, 1, 0]), axis, angle), [0, 1, 0]);
}

/** A normalised polar window: non-finite bounds are the OrbitControls
 *  defaults (0 / π), out-of-range bounds are held to the sphere, and a
 *  reversed window swaps (same discipline as the board's props). */
function gizmoPolarWindow(
  minPolar: number,
  maxPolar: number,
): { min: number; max: number } {
  const lo = Number.isFinite(minPolar) ? Math.min(Math.PI, Math.max(0, minPolar)) : 0;
  const hi = Number.isFinite(maxPolar) ? Math.min(Math.PI, Math.max(0, maxPolar)) : Math.PI;
  return lo <= hi ? { min: lo, max: hi } : { min: hi, max: lo };
}

/**
 * The eye position for the axis view behind a handle — click +X and the
 * camera looks at the target from the +X side, keeping its orbit distance.
 * `null` when the board's polar window does not reach that elevation (a
 * turntable globe never sees a pole view), so the handle stays inert.
 * The polar ±Y views carry the topdown hair so `lookAt` is never degenerate.
 */
export function gizmoAxisView(
  axis: GizmoAxis,
  sign: GizmoSign,
  target: Vec3,
  distance: number,
  minPolar: number,
  maxPolar: number,
): Vec3 | null {
  if (!(distance > 0)) return null;
  if (!target.every(Number.isFinite)) return null;
  if (!gizmoAxisReachable(axis, sign, minPolar, maxPolar)) return null;
  const world = GIZMO_AXES[axis];
  const dir: Vec3 = [
    sign * world[0],
    sign * world[1],
    axis === 1 ? GIZMO_POLE_HAIR : sign * world[2],
  ];
  const unit = gizmoUnit(dir, [0, 0, -1]);
  return [
    target[0] + unit[0] * distance,
    target[1] + unit[1] * distance,
    target[2] + unit[2] * distance,
  ];
}

/**
 * Whether a polar window reaches the axis view behind one handle — the
 * question `gizmoAxisView` answers by returning `null`, split out so a
 * host or a test can ask it without computing a position.
 *
 * The elevation in question is the ideal axis direction's, poles included
 * (0 / π/2 / π). A turntable globe pinned to its equator reaches the two
 * side views and neither pole; a window that stops short of the pole
 * reaches neither pole either. "Reaches" allows
 * {@link GIZMO_AXIS_TOLERANCE_RAD} of slack, so a window that stops a
 * hair short still counts.
 */
export function gizmoAxisReachable(
  axis: GizmoAxis,
  sign: GizmoSign,
  minPolar: number,
  maxPolar: number,
): boolean {
  if (axis !== 0 && axis !== 1 && axis !== 2) return false;
  if (sign !== 1 && sign !== -1) return false;
  const window = gizmoPolarWindow(minPolar, maxPolar);
  const world = GIZMO_AXES[axis];
  const reach = Math.acos(Math.min(1, Math.max(-1, sign * world[1])));
  return (
    window.max >= reach - GIZMO_AXIS_TOLERANCE_RAD &&
    window.min <= reach + GIZMO_AXIS_TOLERANCE_RAD
  );
}

/** What a press on the ball hit, in priority order: a handle (its index in
 *  the list given), the roll ring, or the ball itself. */
export type GizmoHit =
  | { kind: "handle"; index: number }
  | { kind: "ring" }
  | { kind: "ball" };

/**
 * Hit test in ball units: the origin is the ball centre, `x` right and `y`
 * DOWN (SVG convention). `handles` arrives in PAINT order (back to front),
 * so the front-most handle wins when two overlap. Outside the ring is still
 * the ball — the whole card is a drag surface, exactly like the map.
 */
export function gizmoHitTest(
  x: number,
  y: number,
  handles: readonly GizmoHandle[],
): GizmoHit {
  for (let i = handles.length - 1; i >= 0; i -= 1) {
    const handle = handles[i];
    const dx = x - handle.x * GIZMO_BALL_RADIUS;
    const dy = y + handle.y * GIZMO_BALL_RADIUS;
    if (dx * dx + dy * dy <= GIZMO_HANDLE_HIT_RADIUS * GIZMO_HANDLE_HIT_RADIUS) {
      return { kind: "handle", index: i };
    }
  }
  const radius = Math.hypot(x, y);
  if (Math.abs(radius - GIZMO_OUTER_RADIUS) <= GIZMO_RING_HALF_WIDTH) {
    return { kind: "ring" };
  }
  return { kind: "ball" };
}

/** A wheel event as OrbitControls' dolly consumes it: which way to move
 *  and by how much. `null` for a dead wheel (a zero delta). */
export interface GizmoDollyRequest {
  direction: "in" | "out";
  scale: number;
}

export function gizmoDollyRequest(deltaY: number, deltaMode: number): GizmoDollyRequest | null {
  // `> 0` / `< 0` (not truthiness): a NaN delta is no wheel at all.
  if (!(deltaY > 0) && !(deltaY < 0)) return null;
  const lines = deltaMode === 1 ? 16 : deltaMode === 2 ? 100 : 1;
  return {
    direction: deltaY < 0 ? "in" : "out",
    scale: Math.pow(GIZMO_DOLLY_BASE, Math.abs(deltaY * lines) * 0.01),
  };
}

/** Field of view held inside the ladder; a non-finite value is `fallback`
 *  (the board's own default — the camera is never left with a broken
 *  projection, the same rule as `applyCameraConfig`). */
export function clampGizmoFov(deg: number, fallback: number): number {
  if (!Number.isFinite(deg)) return fallback;
  return Math.min(GIZMO_FOV_MAX_DEG, Math.max(GIZMO_FOV_MIN_DEG, deg));
}

/** A point on the FOV arc relative to the ball's centre. Fraction 0 is the
 *  lower, narrow-lens end; fraction 1 is the upper, wide-lens end. */
export function gizmoFovArcPoint(fraction: number, radius = GIZMO_FOV_ARC_RADIUS): [number, number] {
  const f = Number.isFinite(fraction) ? Math.min(1, Math.max(0, fraction)) : 0;
  const deg = GIZMO_FOV_ARC_END_DEG - (GIZMO_FOV_ARC_END_DEG - GIZMO_FOV_ARC_START_DEG) * f;
  const angle = (deg * Math.PI) / 180;
  return [radius * Math.sin(angle), -radius * Math.cos(angle)];
}

function gizmoArcNumber(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return rounded === 0 ? 0 : rounded;
}

/** SVG path from the narrow-lens end to `fraction`. An empty path at zero
 *  keeps the fill from painting a round dot at the ladder's floor. */
export function gizmoFovArcPath(fraction: number): string {
  const f = Number.isFinite(fraction) ? Math.min(1, Math.max(0, fraction)) : 0;
  if (f <= 0) return "";
  const [x0, y0] = gizmoFovArcPoint(0);
  const [x1, y1] = gizmoFovArcPoint(f);
  const r = GIZMO_FOV_ARC_RADIUS;
  return `M ${gizmoArcNumber(x0)} ${gizmoArcNumber(y0)} A ${r} ${r} 0 0 0 ${gizmoArcNumber(x1)} ${gizmoArcNumber(y1)}`;
}

/** A filled annular sector for the arc's pointer target. Its inner edge is
 *  outside the roll ring's grab band; only the visible rail is concentric. */
export function gizmoFovArcHitPath(): string {
  const inner = GIZMO_FOV_HIT_INNER_RADIUS;
  const outer = GIZMO_FOV_HIT_OUTER_RADIUS;
  const [ox0, oy0] = gizmoFovArcPoint(0, outer);
  const [ox1, oy1] = gizmoFovArcPoint(1, outer);
  const [ix0, iy0] = gizmoFovArcPoint(0, inner);
  const [ix1, iy1] = gizmoFovArcPoint(1, inner);
  return [
    `M ${gizmoArcNumber(ox0)} ${gizmoArcNumber(oy0)}`,
    `A ${outer} ${outer} 0 0 0 ${gizmoArcNumber(ox1)} ${gizmoArcNumber(oy1)}`,
    `L ${gizmoArcNumber(ix1)} ${gizmoArcNumber(iy1)}`,
    `A ${inner} ${inner} 0 0 1 ${gizmoArcNumber(ix0)} ${gizmoArcNumber(iy0)}`,
    "Z",
  ].join(" ");
}

/** Resolve a pointer in ball-centred units to a whole-degree lens. Outside
 *  the arc the nearest endpoint wins; the centre itself is undefined and
 *  leaves the current value alone. */
export function gizmoFovFromPoint(x: number, y: number, current: number): number {
  const fallback = clampGizmoFov(current, GIZMO_FOV_MIN_DEG);
  if (!Number.isFinite(x) || !Number.isFinite(y) || Math.hypot(x, y) < 1e-6) return fallback;
  const measured = (Math.atan2(x, -y) * 180) / Math.PI;
  const angle =
    measured < GIZMO_FOV_ARC_START_DEG
      ? measured < -90
        ? GIZMO_FOV_ARC_END_DEG
        : GIZMO_FOV_ARC_START_DEG
      : Math.min(GIZMO_FOV_ARC_END_DEG, measured);
  const fraction =
    (GIZMO_FOV_ARC_END_DEG - angle) / (GIZMO_FOV_ARC_END_DEG - GIZMO_FOV_ARC_START_DEG);
  return Math.round(GIZMO_FOV_MIN_DEG + fraction * (GIZMO_FOV_MAX_DEG - GIZMO_FOV_MIN_DEG));
}

/** The linear slider's keyboard contract, unchanged on the arc. */
export function gizmoFovKeyValue(current: number, key: string): number | null {
  const value = clampGizmoFov(current, GIZMO_FOV_MIN_DEG);
  switch (key) {
    case "ArrowRight":
    case "ArrowUp":
      return clampGizmoFov(value + 1, GIZMO_FOV_MIN_DEG);
    case "ArrowLeft":
    case "ArrowDown":
      return clampGizmoFov(value - 1, GIZMO_FOV_MIN_DEG);
    case "PageUp":
      return clampGizmoFov(value + 4, GIZMO_FOV_MIN_DEG);
    case "PageDown":
      return clampGizmoFov(value - 4, GIZMO_FOV_MIN_DEG);
    case "Home":
      return GIZMO_FOV_MIN_DEG;
    case "End":
      return GIZMO_FOV_MAX_DEG;
    default:
      return null;
  }
}

/** A ball-space point (x right, y up, radius 1) in SVG user units:
 *  (x, −y) scaled by `radius`. */
export function gizmoSvgPoint(x: number, y: number, radius: number): [number, number] {
  return [x * radius, -y * radius];
}

/** A pointer position relative to the ball's centre, in SVG user units.
 *  `preserveAspectRatio="xMidYMid meet"` is inverted explicitly, including
 *  any letterboxing when a host changes the card's aspect ratio. */
export function gizmoBallPoint(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
): { x: number; y: number } {
  const scale =
    rect.width > 0 && rect.height > 0
      ? Math.min(rect.width / GIZMO_VIEWBOX_WIDTH, rect.height / GIZMO_VIEWBOX_HEIGHT)
      : 1;
  const left = rect.left + (rect.width - GIZMO_VIEWBOX_WIDTH * scale) / 2;
  const top = rect.top + (rect.height - GIZMO_VIEWBOX_HEIGHT * scale) / 2;
  return {
    x: (clientX - left) / scale - GIZMO_CENTER_X,
    y: (clientY - top) / scale - GIZMO_CENTER_Y,
  };
}

/** A ball drag as OrbitControls' own canvas formula — `2π · delta /
 *  clientHeight` — with the full sweep normalised to GIZMO_ORBIT_PX: the
 *  `rotateLeft` / `rotateUp` angles the board's controls are fed. A
 *  non-finite delta is 0: it would poison the controls' spherical
 *  coordinates for good. */
export function gizmoOrbitAngles(dxPx: number, dyPx: number): { left: number; up: number } {
  const radians = (Math.PI * 2) / GIZMO_ORBIT_PX;
  return {
    left: Number.isFinite(dxPx) ? dxPx * radians : 0,
    up: Number.isFinite(dyPx) ? dyPx * radians : 0,
  };
}
