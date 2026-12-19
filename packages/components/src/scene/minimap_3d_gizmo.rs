// packages/components/src/scene/minimap_3d_gizmo.rs
// The navigation-gizmo kernels — the pure half of the canonical Vue
// `HkMinimap3D`'s VIEW CONTROLLER mode (`packages/vue/src/utils/scene3d.ts`,
// section "Navigation gizmo"), ported line for line.
//
// Vue's header states the division of labour these kernels serve: the gizmo
// is DRAWN from the main camera's pose alone (the three world axes
// expressed in the camera's own frame give every handle's screen position
// and depth; the world-up's screen direction gives the roll), while
// STEERING is deliberately NOT here — the component feeds each gesture into
// the board's own `OrbitControls` (`rotateLeft` / `rotateUp` / `dollyIn` /
// `dollyOut`) so it inherits the canvas drag's damping, polar window and
// distance window verbatim. The Rust mirror keeps the same split: this
// module is arithmetic only, and `scene::minimap_3d` turns its results into
// the card's DOM and callbacks.
//
// What is NOT here (host-owned in this crate, exactly as the 3D API is):
// `OrbitControls.rotateLeft/rotateUp/dollyIn/dollyOut`, `camera.up` writes,
// `engine.flyTo` / `frameAll` / `applyCameraConfig` and the `THREE` types.
// [`minimap_3d_gizmo_rolled_up`] returns the up vector a host writes into
// its camera; [`minimap_3d_gizmo_axis_view`] returns the position a host
// hands to its own `flyTo`; [`minimap_3d_gizmo_orbit_angles`] /
// [`minimap_3d_gizmo_dolly_request`] return the arguments of the controls
// calls the component would make.
//
// Every public item names its Vue counterpart in its own doc comment. The
// one deliberate deviation from "line for line": Vue's `gizmoUnit` takes
// `Math.hypot(x, y, z)`, the port the Euclidean norm `(x² + y² + z²).sqrt()`
// — the same value in the domain these kernels feed it (components of unit
// vectors); they only part at magnitudes near the float range's ends.
//
// New file: the gizmo mode had no Rust mirror.

// These kernels are line-for-line ports of the upstream JS math: the negated
// comparisons, manual clamp chains, index loops and inline tuple types keep the
// port auditable against the source, so the idiomatic-rewrite lints are off here.
#![allow(clippy::neg_cmp_op_on_partial_ord)]
#![allow(clippy::manual_clamp)]
#![allow(clippy::manual_range_contains)]
#![allow(clippy::needless_range_loop)]
#![allow(clippy::collapsible_if)]
#![allow(clippy::type_complexity)]

use crate::scene::board_3d::{board3d_v3_cross, board3d_v3_dot};

// ── constants (Vue: the `GIZMO_*` exports + the two private ones) ───────

/// The world axes in index order (Vue: `GIZMO_AXES`).
pub const MINIMAP_3D_GIZMO_AXES: [[f64; 3]; 3] =
    [[1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0]];

/// The controller's viewBox, matching the map canvas (Vue:
/// `GIZMO_VIEWBOX_WIDTH` / `GIZMO_VIEWBOX_HEIGHT`). 200 wide so the ball
/// sits at the CENTRE with a caption column either side: the roll arc on
/// the left mirrors the field-of-view arc on the right.
pub const MINIMAP_3D_GIZMO_VIEWBOX_WIDTH: f64 = 200.0;
pub const MINIMAP_3D_GIZMO_VIEWBOX_HEIGHT: f64 = 110.0;

/// The inset ball's centre inside that viewBox (Vue: `GIZMO_CENTER_X/Y`).
pub const MINIMAP_3D_GIZMO_CENTER_X: f64 = 100.0;
pub const MINIMAP_3D_GIZMO_CENTER_Y: f64 = 55.0;

/// The ball's outer ring radius — the roll track (Vue: `GIZMO_OUTER_RADIUS`).
pub const MINIMAP_3D_GIZMO_OUTER_RADIUS: f64 = 44.0;

/// The ball outline's radius (Vue: `GIZMO_BALL_RADIUS`).
pub const MINIMAP_3D_GIZMO_BALL_RADIUS: f64 = 33.0;

/// Press-to-hit radius around a handle centre (Vue:
/// `GIZMO_HANDLE_HIT_RADIUS`).
pub const MINIMAP_3D_GIZMO_HANDLE_HIT_RADIUS: f64 = 10.0;

/// Half-width of the roll ring's grab zone (Vue: `GIZMO_RING_HALF_WIDTH`).
pub const MINIMAP_3D_GIZMO_RING_HALF_WIDTH: f64 = 5.0;

/// Orbit sensitivity: one full `2π` sweep per this many px (Vue:
/// `GIZMO_ORBIT_PX`).
pub const MINIMAP_3D_GIZMO_ORBIT_PX: f64 = 240.0;

/// The roll ladder's floor (Vue: `GIZMO_ROLL_MIN_DEG`).
pub const MINIMAP_3D_GIZMO_ROLL_MIN_DEG: f64 = -180.0;

/// The roll ladder's ceiling (Vue: `GIZMO_ROLL_MAX_DEG`).
pub const MINIMAP_3D_GIZMO_ROLL_MAX_DEG: f64 = 180.0;

/// The field-of-view ladder's floor (Vue: `GIZMO_FOV_MIN_DEG`).
pub const MINIMAP_3D_GIZMO_FOV_MIN_DEG: f64 = 10.0;

/// The field-of-view ladder's ceiling (Vue: `GIZMO_FOV_MAX_DEG`).
pub const MINIMAP_3D_GIZMO_FOV_MAX_DEG: f64 = 120.0;

/// The visible FOV arc's radius and its independent pointer-target band
/// (Vue: `GIZMO_FOV_ARC_RADIUS` / `GIZMO_FOV_HIT_*`).
pub const MINIMAP_3D_GIZMO_FOV_ARC_RADIUS: f64 = 52.0;
pub const MINIMAP_3D_GIZMO_FOV_HIT_INNER_RADIUS: f64 = 50.0;
pub const MINIMAP_3D_GIZMO_FOV_HIT_OUTER_RADIUS: f64 = 60.0;

/// The two ride-along arcs' angular endpoints, clockwise from twelve (Vue:
/// `GIZMO_FOV_ARC` / `GIZMO_ROLL_ARC`). The FOV arc is on the card's
/// inline-end side (30°→150°); the roll arc mirrors it on the
/// inline-start side (330°→210°).
pub const MINIMAP_3D_GIZMO_FOV_ARC_START_DEG: f64 = 30.0;
pub const MINIMAP_3D_GIZMO_FOV_ARC_END_DEG: f64 = 150.0;
pub const MINIMAP_3D_GIZMO_ROLL_ARC_START_DEG: f64 = 330.0;
pub const MINIMAP_3D_GIZMO_ROLL_ARC_END_DEG: f64 = 210.0;

/// The roll arc's geometry: the same radii as the FOV arc, walked the other
/// way (Vue: `GIZMO_ROLL_ARC`).
pub const MINIMAP_3D_GIZMO_ROLL_ARC_RADIUS: f64 = 52.0;
pub const MINIMAP_3D_GIZMO_ROLL_HIT_INNER_RADIUS: f64 = 50.0;
pub const MINIMAP_3D_GIZMO_ROLL_HIT_OUTER_RADIUS: f64 = 60.0;

/// The two caption columns, mirrored across the ball: both sit the same
/// distance from the centre (`GIZMO_ARC_TEXT_OFFSET`), beyond the ball's
/// arcs and inside the card's edge.
pub const MINIMAP_3D_GIZMO_ARC_TEXT_OFFSET: f64 = 80.0;
pub const MINIMAP_3D_GIZMO_ROLL_TEXT_X: f64 =
    MINIMAP_3D_GIZMO_CENTER_X - MINIMAP_3D_GIZMO_ARC_TEXT_OFFSET;
pub const MINIMAP_3D_GIZMO_FOV_TEXT_X: f64 =
    MINIMAP_3D_GIZMO_CENTER_X + MINIMAP_3D_GIZMO_ARC_TEXT_OFFSET;
pub const MINIMAP_3D_GIZMO_FOV_CAPTION_Y: f64 = 30.0;
pub const MINIMAP_3D_GIZMO_FOV_VALUE_Y: f64 = 84.0;
pub const MINIMAP_3D_GIZMO_ROLL_CAPTION_Y: f64 = MINIMAP_3D_GIZMO_FOV_CAPTION_Y;
pub const MINIMAP_3D_GIZMO_ROLL_VALUE_Y: f64 = MINIMAP_3D_GIZMO_FOV_VALUE_Y;

/// The hair that keeps a pole view off OrbitControls' exact pole (Vue:
/// the private `GIZMO_POLE_HAIR`).
pub(crate) const MINIMAP_3D_GIZMO_POLE_HAIR: f64 = 0.001;

/// An end pointing at least this far away from the eye recedes (Vue:
/// `GIZMO_RECEDE_DEPTH`).
pub const MINIMAP_3D_GIZMO_RECEDE_DEPTH: f64 = -0.05;

/// A polar window this close to an axis view's elevation still reaches it,
/// in radians (Vue: `GIZMO_AXIS_TOLERANCE_RAD`).
pub const MINIMAP_3D_GIZMO_AXIS_TOLERANCE_RAD: f64 = 0.01;

/// OrbitControls' wheel-to-dolly base: the scale is
/// `0.95 ^ (|Δ| · 0.01)` at zoomSpeed 1 (Vue: the private `GIZMO_DOLLY_BASE`).
pub(crate) const MINIMAP_3D_GIZMO_DOLLY_BASE: f64 = 0.95;

/// The axis class tokens, in axis order (Vue:
/// `const AXIS_CLASS = ["x", "y", "z"]`).
pub const MINIMAP_3D_GIZMO_AXIS_CLASS: [&str; 3] = ["x", "y", "z"];

/// The axis letters, in axis order (Vue: `const AXIS_LETTER = ["X", "Y",
/// "Z"]`).
pub const MINIMAP_3D_GIZMO_AXIS_LETTER: [&str; 3] = ["X", "Y", "Z"];

// ── models ──────────────────────────────────────────────────────────────

/// Axis index: 0 = X, 1 = Y, 2 = Z (Vue: `type GizmoAxis = 0 | 1 | 2`).
pub type GizmoAxis = u8;

/// Handle sign: the positive (`+1`) or negative (`-1`) end of an axis
/// (Vue: `type GizmoSign = 1 | -1`).
pub type GizmoSign = i8;

/// The main camera's screen frame in world space (Vue: `interface
/// GizmoFrame`): `right` / `up` are the screen axes (unit, mutually
/// perpendicular), `back` points at the viewer (`-forward`), so a positive
/// dot with it means "towards the eye".
#[derive(Clone, Copy, PartialEq, Debug)]
pub struct GizmoFrame {
    pub right: [f64; 3],
    pub up: [f64; 3],
    pub back: [f64; 3],
}

impl Default for GizmoFrame {
    fn default() -> Self {
        GizmoFrame {
            right: [1.0, 0.0, 0.0],
            up: [0.0, 1.0, 0.0],
            back: [0.0, 0.0, 1.0],
        }
    }
}

/// One axis end as the gizmo draws it (Vue: `interface GizmoHandle`): unit
/// ball coordinates (`y` is UP here; the SVG flips it) plus the depth along
/// the view axis.
#[derive(Clone, Copy, PartialEq, Debug)]
pub struct GizmoHandle {
    pub axis: GizmoAxis,
    pub sign: GizmoSign,
    pub x: f64,
    pub y: f64,
    /// World axis · back: positive = pointing at the viewer.
    pub depth: f64,
}

impl GizmoHandle {
    /// The axis' class token (`AXIS_CLASS[handle.axis]`).
    pub fn axis_class(&self) -> &'static str {
        MINIMAP_3D_GIZMO_AXIS_CLASS[usize::from(self.axis).min(2)]
    }

    /// The axis' letter (`AXIS_LETTER[handle.axis]`).
    pub fn axis_letter(&self) -> &'static str {
        MINIMAP_3D_GIZMO_AXIS_LETTER[usize::from(self.axis).min(2)]
    }

    /// Vue's `handle.sign > 0`.
    pub fn positive(&self) -> bool {
        self.sign > 0
    }

    /// Vue's `data-depth`: only an end pointing AWAY recedes.
    pub fn depth_token(&self) -> &'static str {
        if self.depth < MINIMAP_3D_GIZMO_RECEDE_DEPTH {
            "far"
        } else {
            "near"
        }
    }
}

/// What a press on the ball hit (Vue: `type GizmoHit`).
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum GizmoHit {
    /// A handle — its index in the PAINT-ORDER list the caller passed.
    Handle(usize),
    /// The roll ring.
    Ring,
    /// The ball itself (outside the ring: still a drag surface).
    Ball,
}

/// Which way a wheel dollies the eye (Vue: `direction: "in" | "out"`).
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum GizmoDollyDirection {
    In,
    Out,
}

impl GizmoDollyDirection {
    /// The token Vue's `direction` carries.
    pub fn token(self) -> &'static str {
        match self {
            GizmoDollyDirection::In => "in",
            GizmoDollyDirection::Out => "out",
        }
    }
}

/// A wheel event as OrbitControls' dolly consumes it (Vue: `interface
/// GizmoDollyRequest`).
#[derive(Clone, Copy, PartialEq, Debug)]
pub struct GizmoDollyRequest {
    pub direction: GizmoDollyDirection,
    pub scale: f64,
}

// ── the frame + the handles (pure) ─────────────────────────────────────

/// Vue's private `gizmoUnit`: `v / |v|`, or `fallback` when the vector is
/// zero or non-finite. Note the threshold is `1e-12` on the LENGTH (not the
/// squared length), and a NaN length fails `len > 1e-12` as in JS.
fn gizmo_unit(v: [f64; 3], fallback: [f64; 3]) -> [f64; 3] {
    let len = (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]).sqrt();
    if !(len > 1e-12) {
        return fallback;
    }
    [v[0] / len, v[1] / len, v[2] / len]
}

/// Vue's private `gizmoRotate`: Rodrigues' rotation of `v` about the unit
/// axis `k` by `angle` radians.
pub(crate) fn gizmo_rotate(v: [f64; 3], k: [f64; 3], angle: f64) -> [f64; 3] {
    let cos = angle.cos();
    let sin = angle.sin();
    let kxv = board3d_v3_cross(k, v);
    let f = (1.0 - cos) * board3d_v3_dot(k, v);
    [
        v[0] * cos + kxv[0] * sin + k[0] * f,
        v[1] * cos + kxv[1] * sin + k[1] * f,
        v[2] * cos + kxv[2] * sin + k[2] * f,
    ]
}

/// Vue's `gizmoFrame`: screen frame from the camera's forward axis and up
/// vector. The up is PROJECTED (a camera's `up` need not be perpendicular
/// to its view — only its screen-up is), which is what makes a rolled
/// `camera.up` show up as a tilted frame. Degenerate inputs fall back to
/// the default camera pose.
pub fn minimap_3d_gizmo_frame(forward: [f64; 3], up: [f64; 3]) -> GizmoFrame {
    let fwd = gizmo_unit(forward, [0.0, 0.0, -1.0]);
    let right = gizmo_unit(
        board3d_v3_cross(fwd, gizmo_unit(up, [0.0, 1.0, 0.0])),
        [1.0, 0.0, 0.0],
    );
    let true_up = gizmo_unit(board3d_v3_cross(right, fwd), [0.0, 1.0, 0.0]);
    GizmoFrame {
        right,
        up: true_up,
        back: [-fwd[0], -fwd[1], -fwd[2]],
    }
}

/// Vue's `gizmoHandles`: the six axis ends in index order — +X, -X, +Y,
/// -Y, +Z, -Z. An orthographic projection of the unit axes, so
/// `x² + y² + depth² = 1` and a handle facing the eye sits near the centre
/// while a side-on one lands on the ball outline.
pub fn minimap_3d_gizmo_handles(frame: &GizmoFrame) -> Vec<GizmoHandle> {
    let mut out: Vec<GizmoHandle> = Vec::with_capacity(6);
    for axis in 0..3 {
        let world = MINIMAP_3D_GIZMO_AXES[axis];
        for sign in [1i8, -1i8] {
            let s = f64::from(sign);
            out.push(GizmoHandle {
                axis: axis as GizmoAxis,
                sign,
                x: s * board3d_v3_dot(world, frame.right),
                y: s * board3d_v3_dot(world, frame.up),
                depth: s * board3d_v3_dot(world, frame.back),
            });
        }
    }
    out
}

/// Vue's `gizmoDrawOrder`: handle indices in PAINT order — furthest first,
/// so the end nearest the eye is drawn on top. Ties keep index order (the
/// sort is stable, as `Array.prototype.sort` is since ES2019).
pub fn minimap_3d_gizmo_draw_order(handles: &[GizmoHandle]) -> Vec<usize> {
    let mut order: Vec<usize> = (0..handles.len()).collect();
    // `sort_by` is a stable merge sort, which is what "ties keep index
    // order" requires.
    order.sort_by(|a, b| {
        handles[*a]
            .depth
            .partial_cmp(&handles[*b].depth)
            .unwrap_or(std::cmp::Ordering::Equal)
    });
    order
}

/// Vue's `gizmoHandles` + `gizmoDrawOrder` in one call (the component's own
/// `gizmoDrawOrder(all).map((i) => all[i])`).
pub fn minimap_3d_gizmo_painted_handles(frame: &GizmoFrame) -> Vec<GizmoHandle> {
    let all = minimap_3d_gizmo_handles(frame);
    minimap_3d_gizmo_draw_order(&all)
        .into_iter()
        .map(|index| all[index])
        .collect()
}

// ── the horizon roll (pure) ────────────────────────────────────────────

/// Vue's `gizmoRollDeg`: the horizon roll in degrees — where the world-up
/// points on screen, measured clockwise from twelve o'clock and wrapped
/// into `(-180, 180]`. 0 = level horizon; the camera rolling CLOCKWISE by
/// θ reads as −θ. Undefined at the poles (the world-up points straight at
/// the viewer), where it reads 0.
pub fn minimap_3d_gizmo_roll_deg(frame: &GizmoFrame) -> f64 {
    // world up (0, 1, 0) · right / · up — the y components of the axes.
    wrap_roll_deg(frame.right[1].atan2(frame.up[1]) * 180.0 / std::f64::consts::PI)
}

/// Vue's `wrapRollDeg`: an angle wrapped into `(-180, 180]`; anything
/// non-finite is 0.
pub fn wrap_roll_deg(deg: f64) -> f64 {
    if !deg.is_finite() {
        return 0.0;
    }
    // JS `%` is a REMAINDER (sign follows the dividend), which is what
    // `f64::rem_euclid`'s sibling `%` operator does for floats in Rust too
    // — so the port is literally the same expression.
    let wrapped = (((deg + 180.0) % 360.0) + 360.0) % 360.0 - 180.0;
    if wrapped == -180.0 { 180.0 } else { wrapped }
}

/// Vue's `clampRollDeg`: an angle held inside `[-180, 180]` (the roll
/// arc's ladder — it STOPS at the ends instead of wrapping); anything
/// non-finite is 0.
pub fn clamp_roll_deg(deg: f64) -> f64 {
    if !deg.is_finite() {
        return 0.0;
    }
    deg.min(MINIMAP_3D_GIZMO_ROLL_MAX_DEG)
        .max(MINIMAP_3D_GIZMO_ROLL_MIN_DEG)
}

/// Vue's `gizmoRollDelta`: the shortest signed change from one roll to
/// another, in `(-180, 180]`.
pub fn minimap_3d_gizmo_roll_delta(from_deg: f64, to_deg: f64) -> f64 {
    wrap_roll_deg(to_deg - from_deg)
}

/// Vue's `gizmoSeamRoll`: +180° and −180° are ONE pose, so a readout picked
/// at the seam would flip between the two. This keeps whichever sign the
/// bar last showed: a measurement within half a degree of the seam stays
/// negative when the previous roll was. Everything else passes through
/// untouched (a NaN measurement stays NaN — the test pins that).
pub fn minimap_3d_gizmo_seam_roll(measured_deg: f64, previous_deg: f64) -> f64 {
    let at_seam = (measured_deg.abs() - MINIMAP_3D_GIZMO_ROLL_MAX_DEG).abs() < 0.5;
    if at_seam && previous_deg < 0.0 {
        -MINIMAP_3D_GIZMO_ROLL_MAX_DEG
    } else {
        measured_deg
    }
}

/// JS `Math.round` (ties toward +∞). `f64::round` does NOT agree on
/// negative halves (`(-0.5).round() == -1`, JS says `-0`), so the floor
/// form is the faithful one. Non-finite input reads 0.
pub fn minimap_3d_gizmo_js_round(value: f64) -> f64 {
    if value.is_finite() {
        (value + 0.5).floor()
    } else {
        0.0
    }
}

/// Vue's `formatRollDeg`: `rollDeg` as the bar and the slider read it — a
/// whole number of degrees (never a signed zero, never NaN).
pub fn format_roll_deg(roll_deg: f64) -> String {
    let shown = minimap_3d_gizmo_js_round(roll_deg);
    // `-0` would print `0` here because the helper already folded it.
    format!("{shown}°")
}

/// Vue's `gizmoRolledUp`: the up vector after the horizon rolls by
/// `roll_delta_deg` CLOCKWISE (the ring marker follows the pointer, so the
/// world turns with it). Roll is a rotation of `up` about the view axis; the
/// sign is the negative of the marker's because a camera rolling clockwise
/// leans the world the other way (see [`minimap_3d_gizmo_roll_deg`]). The
/// result is a unit vector.
pub fn minimap_3d_gizmo_rolled_up(
    up: [f64; 3],
    forward: [f64; 3],
    roll_delta_deg: f64,
) -> [f64; 3] {
    let axis = gizmo_unit(forward, [0.0, 0.0, -1.0]);
    let angle = -roll_delta_deg * std::f64::consts::PI / 180.0;
    gizmo_unit(
        gizmo_rotate(gizmo_unit(up, [0.0, 1.0, 0.0]), axis, angle),
        [0.0, 1.0, 0.0],
    )
}

// ── the axis-view snaps (pure) ─────────────────────────────────────────

/// Vue's private `gizmoPolarWindow`: a normalised polar window. Non-finite
/// bounds are the OrbitControls defaults (0 / π), out-of-range bounds are
/// held to the sphere, and a reversed window swaps.
fn gizmo_polar_window(min_polar: f64, max_polar: f64) -> (f64, f64) {
    let pi = std::f64::consts::PI;
    let lo = if min_polar.is_finite() {
        min_polar.min(pi).max(0.0)
    } else {
        0.0
    };
    let hi = if max_polar.is_finite() {
        max_polar.min(pi).max(0.0)
    } else {
        pi
    };
    if lo <= hi { (lo, hi) } else { (hi, lo) }
}

/// Vue's `gizmoAxisView`: the eye position for the axis view behind a
/// handle — click +X and the camera looks at the target from the +X side,
/// keeping its orbit distance. `None` when the board's polar window does not
/// reach that elevation (a turntable globe never sees a pole view), so the
/// handle stays inert. The polar ±Y views carry the topdown hair so a
/// `lookAt` is never degenerate.
pub fn minimap_3d_gizmo_axis_view(
    axis: GizmoAxis,
    sign: GizmoSign,
    target: [f64; 3],
    distance: f64,
    min_polar: f64,
    max_polar: f64,
) -> Option<[f64; 3]> {
    if !(distance > 0.0) {
        return None;
    }
    if !target.iter().all(|c| c.is_finite()) {
        return None;
    }
    if !minimap_3d_gizmo_axis_reachable(axis, sign, min_polar, max_polar) {
        return None;
    }
    let world = MINIMAP_3D_GIZMO_AXES[usize::from(axis).min(2)];
    let s = f64::from(sign);
    let dir = [
        s * world[0],
        s * world[1],
        if axis == 1 {
            MINIMAP_3D_GIZMO_POLE_HAIR
        } else {
            s * world[2]
        },
    ];
    let unit = gizmo_unit(dir, [0.0, 0.0, -1.0]);
    Some([
        target[0] + unit[0] * distance,
        target[1] + unit[1] * distance,
        target[2] + unit[2] * distance,
    ])
}

/// Vue's `gizmoAxisReachable`: whether a polar window reaches the axis view
/// behind one handle — the question `minimap_3d_gizmo_axis_view` answers by
/// returning `None`, split out so markup and tests can ask it without
/// computing a position. The elevation in question is the ideal axis
/// direction's, poles included (0 / pi/2 / pi), with
/// [`MINIMAP_3D_GIZMO_AXIS_TOLERANCE_RAD`] of slack.
pub fn minimap_3d_gizmo_axis_reachable(
    axis: GizmoAxis,
    sign: GizmoSign,
    min_polar: f64,
    max_polar: f64,
) -> bool {
    // Same junk guard as Vue's `gizmoAxisReachable`: an out-of-range axis or
    // sign is not a reachable view, it is not a view at all. Without it the
    // two faces disagree on `(3, 0)` (Rust clamps the axis to Z, TS refuses).
    if axis > 2 || (sign != 1 && sign != -1) {
        return false;
    }
    let window = gizmo_polar_window(min_polar, max_polar);
    let world = MINIMAP_3D_GIZMO_AXES[usize::from(axis).min(2)];
    let reach = (f64::from(sign) * world[1]).min(1.0).max(-1.0).acos();
    window.1 >= reach - MINIMAP_3D_GIZMO_AXIS_TOLERANCE_RAD
        && window.0 <= reach + MINIMAP_3D_GIZMO_AXIS_TOLERANCE_RAD
}

// ── the hit test + the wheel (pure) ────────────────────────────────────

/// Vue's `gizmoHitTest`: hit test in ball units — the origin is the ball
/// centre, `x` right and `y` DOWN (SVG convention). `handles` arrives in
/// PAINT order (back to front), so the front-most handle wins when two
/// overlap. Outside the ring is still the ball — the whole card is a drag
/// surface, exactly like the map.
pub fn minimap_3d_gizmo_hit_test(x: f64, y: f64, handles: &[GizmoHandle]) -> GizmoHit {
    for index in (0..handles.len()).rev() {
        let handle = handles[index];
        let dx = x - handle.x * MINIMAP_3D_GIZMO_BALL_RADIUS;
        let dy = y + handle.y * MINIMAP_3D_GIZMO_BALL_RADIUS;
        if dx * dx + dy * dy
            <= MINIMAP_3D_GIZMO_HANDLE_HIT_RADIUS * MINIMAP_3D_GIZMO_HANDLE_HIT_RADIUS
        {
            return GizmoHit::Handle(index);
        }
    }
    let radius = (x * x + y * y).sqrt();
    if (radius - MINIMAP_3D_GIZMO_OUTER_RADIUS).abs() <= MINIMAP_3D_GIZMO_RING_HALF_WIDTH {
        return GizmoHit::Ring;
    }
    GizmoHit::Ball
}

/// Vue's `gizmoDollyRequest`. `None` for a dead wheel (a zero delta). LINE
/// deltas (`delta_mode == 1`) count ×16 and PAGE deltas (`2`) ×100 — the
/// `> 0` / `< 0` tests, not truthiness, are what make a NaN delta no wheel
/// at all.
pub fn minimap_3d_gizmo_dolly_request(delta_y: f64, delta_mode: u32) -> Option<GizmoDollyRequest> {
    if !(delta_y > 0.0) && !(delta_y < 0.0) {
        return None;
    }
    let lines = if delta_mode == 1 {
        16.0
    } else if delta_mode == 2 {
        100.0
    } else {
        1.0
    };
    Some(GizmoDollyRequest {
        direction: if delta_y < 0.0 {
            GizmoDollyDirection::In
        } else {
            GizmoDollyDirection::Out
        },
        scale: MINIMAP_3D_GIZMO_DOLLY_BASE.powf((delta_y * lines).abs() * 0.01),
    })
}

/// Vue's `clampGizmoFov`: the field of view held inside the ladder; a
/// non-finite value is `fallback` (the board's own default — the camera is
/// never left with a broken projection).
pub fn clamp_gizmo_fov(deg: f64, fallback: f64) -> f64 {
    if !deg.is_finite() {
        return fallback;
    }
    deg.min(MINIMAP_3D_GIZMO_FOV_MAX_DEG)
        .max(MINIMAP_3D_GIZMO_FOV_MIN_DEG)
}

/// One of the ball's two ride-along arcs (Vue: `interface GizmoArc`).
/// Angles are clockwise from twelve o'clock; `end_deg` is the fraction-0
/// end (the bottom of the visible rail) and `start_deg` the fraction-1 end
/// (its top). `sweep` is the SVG arc flag that walks from the 0 end to the
/// 1 end without crossing the ball.
#[derive(Clone, Copy, PartialEq, Debug)]
pub struct GizmoArc {
    pub start_deg: f64,
    pub end_deg: f64,
    pub radius: f64,
    pub hit_inner: f64,
    pub hit_outer: f64,
    pub sweep: u8,
}

/// The field-of-view arc on the card's inline-end side (Vue:
/// `GIZMO_FOV_ARC`).
pub const MINIMAP_3D_GIZMO_FOV_ARC: GizmoArc = GizmoArc {
    start_deg: MINIMAP_3D_GIZMO_FOV_ARC_START_DEG,
    end_deg: MINIMAP_3D_GIZMO_FOV_ARC_END_DEG,
    radius: MINIMAP_3D_GIZMO_FOV_ARC_RADIUS,
    hit_inner: MINIMAP_3D_GIZMO_FOV_HIT_INNER_RADIUS,
    hit_outer: MINIMAP_3D_GIZMO_FOV_HIT_OUTER_RADIUS,
    sweep: 0,
};

/// The roll arc mirrored on the card's inline-start side (Vue:
/// `GIZMO_ROLL_ARC`): 330° (top, +180°) to 210° (bottom, −180°).
pub const MINIMAP_3D_GIZMO_ROLL_ARC: GizmoArc = GizmoArc {
    start_deg: MINIMAP_3D_GIZMO_ROLL_ARC_START_DEG,
    end_deg: MINIMAP_3D_GIZMO_ROLL_ARC_END_DEG,
    radius: MINIMAP_3D_GIZMO_ROLL_ARC_RADIUS,
    hit_inner: MINIMAP_3D_GIZMO_ROLL_HIT_INNER_RADIUS,
    hit_outer: MINIMAP_3D_GIZMO_ROLL_HIT_OUTER_RADIUS,
    sweep: 1,
};

/// Vue's `gizmoArcPoint` at an explicit radius. Fraction 0 is the arc's
/// `end_deg` (its lower end), fraction 1 its `start_deg` (its upper end).
pub fn minimap_3d_gizmo_arc_point_on(arc: &GizmoArc, fraction: f64, radius: f64) -> (f64, f64) {
    let f = if fraction.is_finite() {
        fraction.min(1.0).max(0.0)
    } else {
        0.0
    };
    let deg = arc.end_deg - (arc.end_deg - arc.start_deg) * f;
    let angle = deg * std::f64::consts::PI / 180.0;
    (radius * angle.sin(), -radius * angle.cos())
}

/// Vue's `gizmoArcPoint` on the arc's visible rail.
pub fn minimap_3d_gizmo_arc_point(arc: &GizmoArc, fraction: f64) -> (f64, f64) {
    minimap_3d_gizmo_arc_point_on(arc, fraction, arc.radius)
}

/// Vue's `gizmoArcFraction`: a pointer in ball-centred units to a fraction
/// of the arc's span. A pointer on the far half of the circle (outside the
/// swept sector) clamps to the nearer of the two ends.
pub fn minimap_3d_gizmo_arc_fraction(arc: &GizmoArc, x: f64, y: f64) -> f64 {
    let measured = x.atan2(-y) * 180.0 / std::f64::consts::PI;
    let span = (arc.start_deg - arc.end_deg).abs();
    let clockwise = arc.sweep == 1;
    let mut offset = if clockwise {
        ((measured - arc.end_deg) % 360.0 + 360.0) % 360.0
    } else {
        ((arc.end_deg - measured) % 360.0 + 360.0) % 360.0
    };
    if offset > span {
        offset = if offset - span > (360.0 - span) / 2.0 {
            0.0
        } else {
            span
        };
    }
    offset / span
}

/// Vue's `gizmoFovArcPoint` at an explicit radius.
pub fn minimap_3d_gizmo_fov_arc_point_on(fraction: f64, radius: f64) -> (f64, f64) {
    minimap_3d_gizmo_arc_point_on(&MINIMAP_3D_GIZMO_FOV_ARC, fraction, radius)
}

/// Vue's `gizmoFovArcPoint` on the visible rail.
pub fn minimap_3d_gizmo_fov_arc_point(fraction: f64) -> (f64, f64) {
    minimap_3d_gizmo_arc_point(&MINIMAP_3D_GIZMO_FOV_ARC, fraction)
}

/// Vue's `gizmoFovFromPoint`: a pointer in ball-centred units to a whole
/// degree. Outside the arc the nearest endpoint wins; the centre itself is
/// undefined and leaves the current value alone.
pub fn minimap_3d_gizmo_fov_from_point(x: f64, y: f64, current: f64) -> f64 {
    let fallback = clamp_gizmo_fov(current, MINIMAP_3D_GIZMO_FOV_MIN_DEG);
    if !x.is_finite() || !y.is_finite() || (x * x + y * y).sqrt() < 1e-6 {
        return fallback;
    }
    let fraction = minimap_3d_gizmo_arc_fraction(&MINIMAP_3D_GIZMO_FOV_ARC, x, y);
    minimap_3d_gizmo_js_round(
        MINIMAP_3D_GIZMO_FOV_MIN_DEG
            + fraction * (MINIMAP_3D_GIZMO_FOV_MAX_DEG - MINIMAP_3D_GIZMO_FOV_MIN_DEG),
    )
}

/// Vue's `gizmoRollArcPoint`: fraction 0 is −180° at the rail's foot,
/// fraction 1 +180° at its head.
pub fn minimap_3d_gizmo_roll_arc_point_on(fraction: f64, radius: f64) -> (f64, f64) {
    minimap_3d_gizmo_arc_point_on(&MINIMAP_3D_GIZMO_ROLL_ARC, fraction, radius)
}

/// Vue's `gizmoRollArcPoint` on the visible rail.
pub fn minimap_3d_gizmo_roll_arc_point(fraction: f64) -> (f64, f64) {
    minimap_3d_gizmo_arc_point(&MINIMAP_3D_GIZMO_ROLL_ARC, fraction)
}

/// Vue's `gizmoRollFraction`: 0 at −180°, 1 at +180°.
pub fn minimap_3d_gizmo_roll_fraction(roll_deg: f64) -> f64 {
    let clamped = clamp_roll_deg(roll_deg);
    (clamped - MINIMAP_3D_GIZMO_ROLL_MIN_DEG)
        / (MINIMAP_3D_GIZMO_ROLL_MAX_DEG - MINIMAP_3D_GIZMO_ROLL_MIN_DEG)
}

/// Vue's `gizmoRollFromPoint`: a pointer in ball-centred units to a whole
/// degree of roll, saturating at the ladder's ends.
pub fn minimap_3d_gizmo_roll_from_point(x: f64, y: f64, current: f64) -> f64 {
    let fallback = clamp_roll_deg(current);
    if !x.is_finite() || !y.is_finite() || (x * x + y * y).sqrt() < 1e-6 {
        return fallback;
    }
    let fraction = minimap_3d_gizmo_arc_fraction(&MINIMAP_3D_GIZMO_ROLL_ARC, x, y);
    minimap_3d_gizmo_js_round(
        MINIMAP_3D_GIZMO_ROLL_MIN_DEG
            + fraction * (MINIMAP_3D_GIZMO_ROLL_MAX_DEG - MINIMAP_3D_GIZMO_ROLL_MIN_DEG),
    )
}

/// Vue's `gizmoRollKeyValue`: the slider keyboard contract on the roll arc.
pub fn minimap_3d_gizmo_roll_key_value(current: f64, key: &str) -> Option<f64> {
    let value = clamp_roll_deg(current);
    let next = match key {
        "ArrowRight" | "ArrowUp" => value + 1.0,
        "ArrowLeft" | "ArrowDown" => value - 1.0,
        "PageUp" => value + 4.0,
        "PageDown" => value - 4.0,
        "Home" => return Some(MINIMAP_3D_GIZMO_ROLL_MIN_DEG),
        "End" => return Some(MINIMAP_3D_GIZMO_ROLL_MAX_DEG),
        _ => return None,
    };
    Some(clamp_roll_deg(next))
}

/// Vue's `gizmoFovKeyValue`: the linear slider's keyboard contract on the arc.
pub fn minimap_3d_gizmo_fov_key_value(current: f64, key: &str) -> Option<f64> {
    let value = clamp_gizmo_fov(current, MINIMAP_3D_GIZMO_FOV_MIN_DEG);
    let next = match key {
        "ArrowRight" | "ArrowUp" => value + 1.0,
        "ArrowLeft" | "ArrowDown" => value - 1.0,
        "PageUp" => value + 4.0,
        "PageDown" => value - 4.0,
        "Home" => return Some(MINIMAP_3D_GIZMO_FOV_MIN_DEG),
        "End" => return Some(MINIMAP_3D_GIZMO_FOV_MAX_DEG),
        _ => return None,
    };
    Some(clamp_gizmo_fov(next, MINIMAP_3D_GIZMO_FOV_MIN_DEG))
}

// ── the pointer mapping (pure) ─────────────────────────────────────────

/// Vue's `gizmoSvgPoint`: a ball-space point (x right, y up, radius 1) in
/// SVG user units — `(x, -y)` scaled by `radius`.
pub fn minimap_3d_gizmo_svg_point(x: f64, y: f64, radius: f64) -> (f64, f64) {
    (x * radius, -y * radius)
}

/// The ball's client rect, as Vue's `getBoundingClientRect()` reports the
/// parts [`minimap_3d_gizmo_ball_point`] reads.
#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub struct Minimap3DBallRect {
    pub left: f64,
    pub top: f64,
    pub width: f64,
    pub height: f64,
}

/// Vue's `gizmoBallPoint`: invert the shared viewBox's `xMidYMid meet`
/// mapping, including letterboxing, and return ball-centred user units.
pub fn minimap_3d_gizmo_ball_point(
    client_x: f64,
    client_y: f64,
    rect: &Minimap3DBallRect,
) -> (f64, f64) {
    let scale = if rect.width > 0.0 && rect.height > 0.0 {
        (rect.width / MINIMAP_3D_GIZMO_VIEWBOX_WIDTH)
            .min(rect.height / MINIMAP_3D_GIZMO_VIEWBOX_HEIGHT)
    } else {
        1.0
    };
    let left = rect.left + (rect.width - MINIMAP_3D_GIZMO_VIEWBOX_WIDTH * scale) / 2.0;
    let top = rect.top + (rect.height - MINIMAP_3D_GIZMO_VIEWBOX_HEIGHT * scale) / 2.0;
    (
        (client_x - left) / scale - MINIMAP_3D_GIZMO_CENTER_X,
        (client_y - top) / scale - MINIMAP_3D_GIZMO_CENTER_Y,
    )
}

/// The `(left, up)` pair Vue's `gizmoOrbitAngles` returns — the arguments of
/// `controls.rotateLeft` / `controls.rotateUp`.
#[derive(Clone, Copy, PartialEq, Debug)]
pub struct GizmoOrbitAngles {
    pub left: f64,
    pub up: f64,
}

/// Vue's `gizmoOrbitAngles`: a ball drag as OrbitControls' own canvas
/// formula — `2π · delta / clientHeight` — with the full sweep normalised to
/// [`MINIMAP_3D_GIZMO_ORBIT_PX`]. A non-finite delta is 0: it would poison
/// the controls' spherical coordinates for good.
pub fn minimap_3d_gizmo_orbit_angles(dx_px: f64, dy_px: f64) -> GizmoOrbitAngles {
    let radians = 2.0 * std::f64::consts::PI / MINIMAP_3D_GIZMO_ORBIT_PX;
    GizmoOrbitAngles {
        left: if dx_px.is_finite() {
            dx_px * radians
        } else {
            0.0
        },
        up: if dy_px.is_finite() {
            dy_px * radians
        } else {
            0.0
        },
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const HALF_PI: f64 = std::f64::consts::FRAC_PI_2;

    fn near(actual: f64, expected: f64) {
        assert!(
            (actual - expected).abs() < 1e-9,
            "expected {expected}, got {actual}"
        );
    }

    /// The tolerance the Vue suite uses for the trigonometry it cannot pin to
    /// an exact binary value (`toBeCloseTo(…, 6)`).
    fn near6(actual: f64, expected: f64) {
        assert!(
            (actual - expected).abs() < 1e-6,
            "expected {expected}, got {actual}"
        );
    }

    fn near_vec(actual: [f64; 3], expected: [f64; 3]) {
        for index in 0..3 {
            near(actual[index], expected[index]);
        }
    }

    /// The pose the board mounts with the default props (Vue: `const FRONT
    /// = gizmoFrame([0, 0, -1], [0, 1, 0])`).
    fn front() -> GizmoFrame {
        minimap_3d_gizmo_frame([0.0, 0.0, -1.0], [0.0, 1.0, 0.0])
    }

    fn label(handle: &GizmoHandle) -> String {
        format!(
            "{}{}",
            if handle.sign > 0 { "+" } else { "-" },
            handle.axis_letter()
        )
    }

    // ── gizmoFrame ─────────────────────────────────────────────────────

    #[test]
    fn gizmo_frame_is_the_identity_screen_frame_for_the_default_camera_pose() {
        let frame = front();
        near_vec(frame.right, [1.0, 0.0, 0.0]);
        near_vec(frame.up, [0.0, 1.0, 0.0]);
        near_vec(frame.back, [0.0, 0.0, 1.0]);
    }

    #[test]
    fn gizmo_frame_projects_the_cameras_up_so_a_rolled_up_vector_tilts_the_frame() {
        // Camera rolled 30° clockwise about the view axis: its up leans right.
        let rolled = minimap_3d_gizmo_frame(
            [0.0, 0.0, -1.0],
            [0.5, (std::f64::consts::PI / 6.0).cos(), 0.0],
        );
        near_vec(
            rolled.right,
            [(std::f64::consts::PI / 6.0).cos(), -0.5, 0.0],
        );
        near_vec(rolled.up, [0.5, (std::f64::consts::PI / 6.0).cos(), 0.0]);
        // Still an orthonormal right-handed frame (x × y = z, the viewer axis).
        let (r, u, b) = (rolled.right, rolled.up, rolled.back);
        near(r[0] * u[0] + r[1] * u[1] + r[2] * u[2], 0.0);
        near(r[1] * u[2] - r[2] * u[1], b[0]);
        near(r[2] * u[0] - r[0] * u[2], b[1]);
        near(r[0] * u[1] - r[1] * u[0], b[2]);
    }

    #[test]
    fn gizmo_frame_looks_down_deterministically_when_up_is_parallel_to_the_view() {
        // Straight down (the topdown preset) with the world-up as up: the
        // cross product vanishes, so the fallbacks decide — screen-right is
        // +X and screen-up ends up pointing at −Z (world).
        let topdown = minimap_3d_gizmo_frame([0.0, -1.0, 0.0], [0.0, 1.0, 0.0]);
        near_vec(topdown.right, [1.0, 0.0, 0.0]);
        near_vec(topdown.up, [0.0, 0.0, -1.0]);
        near_vec(topdown.back, [0.0, 1.0, 0.0]);
    }

    #[test]
    fn gizmo_frame_falls_back_to_the_default_pose_on_junk_instead_of_nan() {
        let junk = minimap_3d_gizmo_frame([f64::NAN, 0.0, 0.0], [0.0, 0.0, 0.0]);
        let base = front();
        near_vec(junk.right, base.right);
        near_vec(junk.up, base.up);
        near_vec(junk.back, base.back);
    }

    // ── gizmoHandles ───────────────────────────────────────────────────

    #[test]
    fn gizmo_handles_lay_out_the_six_ends_for_the_front_view_in_index_order() {
        let handles = minimap_3d_gizmo_handles(&front());
        let labels: Vec<String> = handles.iter().map(label).collect();
        assert_eq!(labels, vec!["+X", "-X", "+Y", "-Y", "+Z", "-Z"]);
        near_vec(
            [handles[0].x, handles[0].y, handles[0].depth],
            [1.0, 0.0, 0.0],
        );
        near_vec(
            [handles[1].x, handles[1].y, handles[1].depth],
            [-1.0, 0.0, 0.0],
        );
        near_vec(
            [handles[2].x, handles[2].y, handles[2].depth],
            [0.0, 1.0, 0.0],
        );
        near_vec(
            [handles[3].x, handles[3].y, handles[3].depth],
            [0.0, -1.0, 0.0],
        );
        // +Z points AT the viewer: dead centre, positive depth.
        near_vec(
            [handles[4].x, handles[4].y, handles[4].depth],
            [0.0, 0.0, 1.0],
        );
        near_vec(
            [handles[5].x, handles[5].y, handles[5].depth],
            [0.0, 0.0, -1.0],
        );
    }

    #[test]
    fn gizmo_handles_match_the_hand_derived_corner_view() {
        // Eye on the +X+Y+Z diagonal.
        let s = 1.0 / 3.0_f64.sqrt();
        let frame = minimap_3d_gizmo_frame([-s, -s, -s], [0.0, 1.0, 0.0]);
        let handles = minimap_3d_gizmo_handles(&frame);
        let inv = |n: f64| 1.0 / n.sqrt();
        near_vec(
            [handles[0].x, handles[0].y, handles[0].depth],
            [inv(2.0), -inv(6.0), inv(3.0)],
        );
        near_vec(
            [handles[2].x, handles[2].y, handles[2].depth],
            [0.0, 2.0 * inv(6.0), inv(3.0)],
        );
        near_vec(
            [handles[4].x, handles[4].y, handles[4].depth],
            [-inv(2.0), -inv(6.0), inv(3.0)],
        );
    }

    #[test]
    fn gizmo_handles_are_an_orthographic_projection_of_an_orthonormal_triad() {
        let poses: [([f64; 3], [f64; 3]); 3] = [
            ([0.0, 0.0, -1.0], [0.0, 1.0, 0.0]),
            ([-0.4, -0.3, -0.87], [0.1, 0.98, 0.15]),
            ([0.2, -0.9, 0.39], [0.5, 0.5, 0.7]),
        ];
        for (forward, up) in poses {
            let handles = minimap_3d_gizmo_handles(&minimap_3d_gizmo_frame(forward, up));
            // Each end is a unit vector in the camera frame …
            for handle in &handles {
                near(
                    handle.x * handle.x + handle.y * handle.y + handle.depth * handle.depth,
                    1.0,
                );
            }
            // … and the triad projects onto exactly two screen units of area.
            let mut screen_sq = 0.0;
            for handle in handles.iter().filter(|end| end.sign > 0) {
                screen_sq += handle.x * handle.x + handle.y * handle.y;
            }
            near(screen_sq, 2.0);
        }
    }

    // ── gizmoDrawOrder ─────────────────────────────────────────────────

    #[test]
    fn gizmo_draw_order_paints_the_far_ends_first_and_keeps_ties_in_index_order() {
        let handles = [
            GizmoHandle {
                axis: 0,
                sign: 1,
                x: 0.0,
                y: 0.0,
                depth: 0.2,
            },
            GizmoHandle {
                axis: 1,
                sign: 1,
                x: 0.0,
                y: 0.0,
                depth: -0.5,
            },
            GizmoHandle {
                axis: 2,
                sign: 1,
                x: 0.0,
                y: 0.0,
                depth: 0.9,
            },
            GizmoHandle {
                axis: 0,
                sign: -1,
                x: 0.0,
                y: 0.0,
                depth: 0.2,
            },
        ];
        assert_eq!(minimap_3d_gizmo_draw_order(&handles), vec![1, 0, 3, 2]);
        assert!(minimap_3d_gizmo_draw_order(&[]).is_empty());
    }

    // ── horizon roll ───────────────────────────────────────────────────

    #[test]
    fn gizmo_roll_deg_reads_zero_level_and_the_cameras_opposite_for_a_roll() {
        near(minimap_3d_gizmo_roll_deg(&front()), 0.0);
        // Camera rolled clockwise by 30°: the world leans the other way.
        near(
            minimap_3d_gizmo_roll_deg(&minimap_3d_gizmo_frame(
                [0.0, 0.0, -1.0],
                [0.5, (std::f64::consts::PI / 6.0).cos(), 0.0],
            )),
            -30.0,
        );
        near(
            minimap_3d_gizmo_roll_deg(&minimap_3d_gizmo_frame(
                [0.0, 0.0, -1.0],
                [-0.5, (std::f64::consts::PI / 6.0).cos(), 0.0],
            )),
            30.0,
        );
        near6(
            minimap_3d_gizmo_roll_deg(&minimap_3d_gizmo_frame([0.0, 0.0, -1.0], [1.0, 0.0, 0.0])),
            -90.0,
        );
    }

    #[test]
    fn gizmo_roll_deg_is_measured_on_screen_so_the_same_roll_reads_the_same_from_any_azimuth() {
        // A camera looking along a diagonal, rolled 45°: the world-up still
        // sits 45° clockwise of the screen's vertical.
        let q = std::f64::consts::FRAC_1_SQRT_2;
        let diagonal: [f64; 3] = [-q, 0.0, -q];
        near6(
            minimap_3d_gizmo_roll_deg(&minimap_3d_gizmo_frame(diagonal, [0.0, 1.0, 0.0])),
            0.0,
        );
        near6(
            minimap_3d_gizmo_roll_deg(&minimap_3d_gizmo_frame(
                diagonal,
                minimap_3d_gizmo_rolled_up([0.0, 1.0, 0.0], diagonal, 45.0),
            )),
            45.0,
        );
    }

    #[test]
    fn wrap_roll_deg_wraps_into_the_half_open_half_turn() {
        assert_eq!(wrap_roll_deg(190.0), -170.0);
        assert_eq!(wrap_roll_deg(-190.0), 170.0);
        assert_eq!(wrap_roll_deg(180.0), 180.0);
        assert_eq!(wrap_roll_deg(-180.0), 180.0);
        assert_eq!(wrap_roll_deg(540.0), 180.0);
        assert_eq!(wrap_roll_deg(0.0), 0.0);
        assert_eq!(wrap_roll_deg(f64::NAN), 0.0);
    }

    #[test]
    fn clamp_roll_deg_holds_the_ladder_and_zeroes_junk() {
        assert_eq!(clamp_roll_deg(200.0), 180.0);
        assert_eq!(clamp_roll_deg(-200.0), -180.0);
        assert_eq!(clamp_roll_deg(12.5), 12.5);
        assert_eq!(clamp_roll_deg(f64::INFINITY), 0.0);
    }

    #[test]
    fn gizmo_roll_fraction_and_arc_mirror_the_fov_arc_and_map_whole_degrees() {
        assert_eq!(MINIMAP_3D_GIZMO_ROLL_MIN_DEG, -180.0);
        assert_eq!(MINIMAP_3D_GIZMO_ROLL_MAX_DEG, 180.0);
        assert_eq!(minimap_3d_gizmo_roll_fraction(0.0), 0.5);
        assert_eq!(minimap_3d_gizmo_roll_fraction(-180.0), 0.0);
        assert_eq!(minimap_3d_gizmo_roll_fraction(180.0), 1.0);
        assert_eq!(minimap_3d_gizmo_roll_fraction(f64::NAN), 0.5);
        // 330°→210°, walked clockwise through 270°: the foot is −180°, the
        // head +180°, mirrored against the FOV arc across the ball.
        assert_eq!(MINIMAP_3D_GIZMO_ROLL_ARC_START_DEG, 330.0);
        assert_eq!(MINIMAP_3D_GIZMO_ROLL_ARC_END_DEG, 210.0);
        assert_eq!(MINIMAP_3D_GIZMO_ROLL_ARC_RADIUS, 52.0);
        assert_eq!(MINIMAP_3D_GIZMO_ROLL_ARC.sweep, 1);
        let half = 52.0 * (std::f64::consts::PI / 6.0).cos();
        let low = minimap_3d_gizmo_roll_arc_point(0.0);
        near(low.0, -26.0);
        near(low.1, half);
        let mid = minimap_3d_gizmo_roll_arc_point(0.5);
        near(mid.0, -52.0);
        near(mid.1, 0.0);
        let high = minimap_3d_gizmo_roll_arc_point(1.0);
        near(high.0, -26.0);
        near(high.1, -half);
        // MUT:roll-arc-pointer-direction — mid-arc is 0°, top +180°, bottom −180°.
        assert_eq!(minimap_3d_gizmo_roll_from_point(-52.0, 0.0, 0.0), 0.0);
        assert_eq!(minimap_3d_gizmo_roll_from_point(-26.0, -45.033, 0.0), 180.0);
        assert_eq!(minimap_3d_gizmo_roll_from_point(-26.0, 45.033, 0.0), -180.0);
        assert_eq!(minimap_3d_gizmo_roll_from_point(52.0, -52.0, 0.0), 180.0);
        assert_eq!(minimap_3d_gizmo_roll_from_point(0.0, -52.0, 0.0), 180.0);
        assert_eq!(minimap_3d_gizmo_roll_from_point(0.0, 52.0, 0.0), -180.0);
        assert_eq!(minimap_3d_gizmo_roll_from_point(0.0, 0.0, 25.0), 25.0);
        assert_eq!(minimap_3d_gizmo_roll_from_point(f64::NAN, 0.0, 25.0), 25.0);
        // The slider keyboard contract on the roll arc.
        assert_eq!(minimap_3d_gizmo_roll_key_value(0.0, "ArrowUp"), Some(1.0));
        assert_eq!(
            minimap_3d_gizmo_roll_key_value(0.0, "ArrowRight"),
            Some(1.0)
        );
        assert_eq!(
            minimap_3d_gizmo_roll_key_value(0.0, "ArrowDown"),
            Some(-1.0)
        );
        assert_eq!(
            minimap_3d_gizmo_roll_key_value(0.0, "ArrowLeft"),
            Some(-1.0)
        );
        assert_eq!(minimap_3d_gizmo_roll_key_value(0.0, "PageUp"), Some(4.0));
        assert_eq!(minimap_3d_gizmo_roll_key_value(0.0, "PageDown"), Some(-4.0));
        assert_eq!(minimap_3d_gizmo_roll_key_value(0.0, "Home"), Some(-180.0));
        assert_eq!(minimap_3d_gizmo_roll_key_value(0.0, "End"), Some(180.0));
        assert_eq!(
            minimap_3d_gizmo_roll_key_value(180.0, "ArrowUp"),
            Some(180.0)
        );
        assert_eq!(
            minimap_3d_gizmo_roll_key_value(-180.0, "ArrowDown"),
            Some(-180.0)
        );
        assert_eq!(minimap_3d_gizmo_roll_key_value(0.0, "Enter"), None);
        assert_eq!(MINIMAP_3D_GIZMO_ROLL_TEXT_X, 20.0);
    }

    #[test]
    fn gizmo_roll_delta_takes_the_short_way_round() {
        assert_eq!(minimap_3d_gizmo_roll_delta(10.0, 350.0), -20.0);
        assert_eq!(minimap_3d_gizmo_roll_delta(170.0, -170.0), 20.0);
        assert_eq!(minimap_3d_gizmo_roll_delta(0.0, 0.0), 0.0);
        assert_eq!(minimap_3d_gizmo_roll_delta(0.0, 180.0), 180.0);
        assert_eq!(minimap_3d_gizmo_roll_delta(0.0, -180.0), 180.0);
    }

    #[test]
    fn gizmo_seam_roll_keeps_the_readouts_sign_at_the_180_degree_seam() {
        // +180 and −180 are one pose: the bar keeps whichever it last showed …
        assert_eq!(minimap_3d_gizmo_seam_roll(180.0, 15.0), 180.0);
        assert_eq!(minimap_3d_gizmo_seam_roll(-179.8, -165.0), -180.0);
        assert_eq!(minimap_3d_gizmo_seam_roll(179.96, -172.0), -180.0);
        // … but never moves a roll that is not AT the seam …
        assert_eq!(minimap_3d_gizmo_seam_roll(-179.4, -172.0), -179.4);
        assert_eq!(minimap_3d_gizmo_seam_roll(150.0, -172.0), 150.0);
        assert_eq!(minimap_3d_gizmo_seam_roll(-90.0, 90.0), -90.0);
        // … and junk stays junk-free rather than becoming a plausible angle.
        assert!(minimap_3d_gizmo_seam_roll(f64::NAN, -172.0).is_nan());
    }

    #[test]
    fn format_roll_deg_formats_whole_degrees_without_a_signed_zero() {
        assert_eq!(format_roll_deg(0.0), "0°");
        assert_eq!(format_roll_deg(-0.4), "0°");
        assert_eq!(format_roll_deg(12.6), "13°");
        assert_eq!(format_roll_deg(-30.0), "-30°");
        assert_eq!(format_roll_deg(f64::NAN), "0°");
        assert_eq!(format_roll_deg(f64::INFINITY), "0°");
    }

    // ── gizmoRolledUp ──────────────────────────────────────────────────

    #[test]
    fn gizmo_rolled_up_rolls_the_up_vector_the_way_the_ring_marker_is_dragged() {
        let deg = std::f64::consts::PI / 180.0;
        near_vec(
            minimap_3d_gizmo_rolled_up([0.0, 1.0, 0.0], [0.0, 0.0, -1.0], 30.0),
            [-0.5, (30.0 * deg).cos(), 0.0],
        );
        near_vec(
            minimap_3d_gizmo_rolled_up([0.0, 1.0, 0.0], [0.0, 0.0, -1.0], -30.0),
            [0.5, (30.0 * deg).cos(), 0.0],
        );
    }

    #[test]
    fn gizmo_rolled_up_round_trips_through_gizmo_roll_deg() {
        for roll in [-135.0, -90.0, -30.0, 30.0, 90.0, 170.0] {
            let up = minimap_3d_gizmo_rolled_up([0.0, 1.0, 0.0], [0.0, 0.0, -1.0], roll);
            near6(
                minimap_3d_gizmo_roll_deg(&minimap_3d_gizmo_frame([0.0, 0.0, -1.0], up)),
                roll,
            );
        }
    }

    #[test]
    fn gizmo_rolled_up_accumulates_keeps_unit_length_and_is_periodic() {
        let once = minimap_3d_gizmo_rolled_up([0.0, 1.0, 0.0], [0.0, 0.0, -1.0], 100.0);
        let twice = minimap_3d_gizmo_rolled_up(once, [0.0, 0.0, -1.0], 100.0);
        near6(
            minimap_3d_gizmo_roll_deg(&minimap_3d_gizmo_frame([0.0, 0.0, -1.0], twice)),
            200.0 - 360.0,
        );
        let skewed = minimap_3d_gizmo_rolled_up([0.2, 0.9, 0.4], [0.3, -0.5, 0.8], 37.0);
        near(
            (skewed[0] * skewed[0] + skewed[1] * skewed[1] + skewed[2] * skewed[2]).sqrt(),
            1.0,
        );
        near_vec(
            minimap_3d_gizmo_rolled_up([0.0, 1.0, 0.0], [0.0, 0.0, -1.0], 360.0),
            [0.0, 1.0, 0.0],
        );
        // A non-perpendicular up (the camera's own up, not its screen-up)
        // keeps its angle to the view axis while it turns.
        let skew = minimap_3d_gizmo_rolled_up([0.0, 0.6, 0.8], [0.0, 0.0, -1.0], 90.0);
        near(skew[2], 0.8);
    }

    #[test]
    fn gizmo_rolled_up_survives_junk_by_rolling_the_level_default_pose() {
        // A junk up / forward fall back to (0, 1, 0) looking down −Z — and
        // the roll still applies to that pose (never a NaN vector).
        let junk = minimap_3d_gizmo_rolled_up([f64::NAN, 0.0, 0.0], [0.0, 0.0, 0.0], 30.0);
        near_vec(
            junk,
            minimap_3d_gizmo_rolled_up([0.0, 1.0, 0.0], [0.0, 0.0, -1.0], 30.0),
        );
        let deg = std::f64::consts::PI / 180.0;
        near_vec(junk, [-0.5, (30.0 * deg).cos(), 0.0]);
    }

    // ── gizmoAxisView ──────────────────────────────────────────────────

    const TARGET: [f64; 3] = [1.0, 2.0, 3.0];

    /// The view, asserted present — a regression to `None` fails loudly.
    fn view(axis: GizmoAxis, sign: GizmoSign, min_polar: f64, max_polar: f64) -> [f64; 3] {
        minimap_3d_gizmo_axis_view(axis, sign, TARGET, 10.0, min_polar, max_polar).unwrap_or_else(
            || {
                panic!(
                    "axis {axis} sign {sign} window [{min_polar}, {max_polar}] must be reachable"
                )
            },
        )
    }

    #[test]
    fn gizmo_axis_view_parks_the_eye_on_the_clicked_axis_keeping_the_orbit_distance() {
        let pi = std::f64::consts::PI;
        near_vec(view(0, 1, 0.0, pi), [11.0, 2.0, 3.0]);
        near_vec(view(0, -1, 0.0, pi), [-9.0, 2.0, 3.0]);
        near_vec(view(2, -1, 0.0, pi), [1.0, 2.0, -7.0]);
    }

    #[test]
    fn gizmo_axis_view_gives_the_pole_views_the_topdown_hair() {
        let pi = std::f64::consts::PI;
        let norm = (1.0 + 0.001 * 0.001_f64).sqrt();
        near_vec(
            view(1, 1, 0.0, pi),
            [1.0, 2.0 + 10.0 / norm, 3.0 + (10.0 * 0.001) / norm],
        );
        near_vec(
            view(1, -1, 0.0, pi),
            [1.0, 2.0 - 10.0 / norm, 3.0 + (10.0 * 0.001) / norm],
        );
    }

    #[test]
    fn gizmo_axis_view_refuses_the_views_a_polar_window_cannot_reach() {
        let pi = std::f64::consts::PI;
        // A turntable globe pinned to its equator: the four side views are
        // exactly on the ring, the poles are not.
        assert!(minimap_3d_gizmo_axis_view(0, 1, TARGET, 10.0, HALF_PI, HALF_PI).is_some());
        assert!(minimap_3d_gizmo_axis_view(2, -1, TARGET, 10.0, HALF_PI, HALF_PI).is_some());
        assert!(minimap_3d_gizmo_axis_view(1, 1, TARGET, 10.0, HALF_PI, HALF_PI).is_none());
        assert!(minimap_3d_gizmo_axis_view(1, -1, TARGET, 10.0, HALF_PI, HALF_PI).is_none());
        // An upper hemisphere only.
        assert!(minimap_3d_gizmo_axis_view(1, 1, TARGET, 10.0, HALF_PI, pi).is_none());
        assert!(minimap_3d_gizmo_axis_view(1, -1, TARGET, 10.0, HALF_PI, pi).is_some());
        // A window that starts just above the equator (past the tolerance)
        // has no side views at all — and the pole above it is still reachable.
        let short = HALF_PI + MINIMAP_3D_GIZMO_AXIS_TOLERANCE_RAD * 2.0;
        assert!(minimap_3d_gizmo_axis_view(0, 1, TARGET, 10.0, short, pi).is_none());
        assert!(minimap_3d_gizmo_axis_view(1, -1, TARGET, 10.0, short, pi).is_some());
        // … but one within the tolerance does.
        let near_enough = HALF_PI + MINIMAP_3D_GIZMO_AXIS_TOLERANCE_RAD / 2.0;
        assert!(minimap_3d_gizmo_axis_view(0, 1, TARGET, 10.0, near_enough, pi).is_some());
    }

    #[test]
    fn gizmo_axis_view_normalises_windows_like_the_boards_props_and_shrugs_off_junk() {
        let pi = std::f64::consts::PI;
        // Reversed bounds swap instead of pinning the eye.
        assert!(minimap_3d_gizmo_axis_view(1, 1, TARGET, 10.0, HALF_PI, 0.0).is_some());
        // Non-finite bounds are the OrbitControls defaults.
        assert!(minimap_3d_gizmo_axis_view(1, 1, TARGET, 10.0, f64::NAN, f64::NAN).is_some());
        // No usable distance / target ⇒ no view (never a NaN pose).
        assert!(minimap_3d_gizmo_axis_view(0, 1, TARGET, 0.0, 0.0, pi).is_none());
        assert!(minimap_3d_gizmo_axis_view(0, 1, TARGET, -4.0, 0.0, pi).is_none());
        assert!(minimap_3d_gizmo_axis_view(0, 1, TARGET, f64::NAN, 0.0, pi).is_none());
        assert!(minimap_3d_gizmo_axis_view(0, 1, [f64::NAN, 0.0, 0.0], 10.0, 0.0, pi).is_none());
    }

    #[test]
    fn gizmo_axis_reachable_refuses_junk_like_its_vue_twin() {
        let pi = std::f64::consts::PI;
        // Same junk guard as Vue's `gizmoAxisReachable`: an out-of-range
        // axis or sign is not a reachable view, it is not a view at all.
        // Without this the two faces disagree — Rust clamped (3 → Z), TS
        // refused — and `minimap_3d_gizmo_axis_view(3, …)` handed back a
        // pose for an end that does not exist.
        assert!(!minimap_3d_gizmo_axis_reachable(3, 1, 0.0, pi));
        assert!(!minimap_3d_gizmo_axis_reachable(0, 0, 0.0, pi));
        assert!(!minimap_3d_gizmo_axis_reachable(0, 2, 0.0, pi));
        assert!(minimap_3d_gizmo_axis_view(3, 1, TARGET, 10.0, 0.0, pi).is_none());
        // …and the real ends still answer normally.
        assert!(minimap_3d_gizmo_axis_reachable(0, 1, HALF_PI, HALF_PI));
        assert!(!minimap_3d_gizmo_axis_reachable(1, 1, HALF_PI, HALF_PI));
    }

    // ── gizmoHitTest ───────────────────────────────────────────────────

    #[test]
    fn gizmo_hit_test_prefers_the_front_most_handle_where_two_overlap() {
        let painted = minimap_3d_gizmo_painted_handles(&front());
        // Paint order back → front: −Z, then the four side-on ends in index
        // order (+X −X +Y −Y, all at depth 0), then +Z on top.
        let labels: Vec<String> = painted.iter().map(label).collect();
        assert_eq!(labels, vec!["-Z", "+X", "-X", "+Y", "-Y", "+Z"]);
        for (index, depth) in [-1.0, 0.0, 0.0, 0.0, 0.0, 1.0].into_iter().enumerate() {
            near(painted[index].depth, depth);
        }
        // +Z, on top of −Z.
        assert_eq!(
            minimap_3d_gizmo_hit_test(0.0, 0.0, &painted),
            GizmoHit::Handle(5)
        );
    }

    #[test]
    fn gizmo_hit_test_hits_a_handle_within_its_slop_and_the_ring_outside_the_outline() {
        let painted = minimap_3d_gizmo_painted_handles(&front());
        let radius = MINIMAP_3D_GIZMO_BALL_RADIUS;
        let plus_x = painted
            .iter()
            .position(|h| h.axis == 0 && h.sign > 0)
            .expect("+X is painted");
        assert_eq!(
            minimap_3d_gizmo_hit_test(radius - 2.0, 2.0, &painted),
            GizmoHit::Handle(plus_x)
        );
        assert_eq!(
            minimap_3d_gizmo_hit_test(radius + 6.0, -7.0, &painted),
            GizmoHit::Handle(plus_x)
        );
        // MUT:arc-hit-priority — (41, 3) is on the ring band (r ≈ 41.1)
        // and 8.5 units from +X: the handle must win over the ring.
        assert_eq!(
            minimap_3d_gizmo_hit_test(41.0, 3.0, &painted),
            GizmoHit::Handle(plus_x)
        );
        // +Y sits at the top of the outline; a press on the ring above it —
        // past the handle's slop — is a roll, not a snap.
        let plus_y = painted
            .iter()
            .position(|h| h.axis == 1 && h.sign > 0)
            .expect("+Y is painted");
        assert_eq!(
            minimap_3d_gizmo_hit_test(0.0, -(radius + 6.0), &painted),
            GizmoHit::Handle(plus_y)
        );
        assert_eq!(
            minimap_3d_gizmo_hit_test(0.0, -MINIMAP_3D_GIZMO_OUTER_RADIUS, &painted),
            GizmoHit::Ring
        );
        assert_eq!(
            minimap_3d_gizmo_hit_test(MINIMAP_3D_GIZMO_OUTER_RADIUS, 0.0, &painted),
            GizmoHit::Ring
        );
        assert_eq!(
            minimap_3d_gizmo_hit_test(
                0.0,
                -(MINIMAP_3D_GIZMO_OUTER_RADIUS + MINIMAP_3D_GIZMO_RING_HALF_WIDTH),
                &painted,
            ),
            GizmoHit::Ring
        );
    }

    #[test]
    fn gizmo_hit_test_falls_through_to_the_ball_which_is_the_whole_drag_surface() {
        let painted = minimap_3d_gizmo_painted_handles(&front());
        assert_eq!(
            minimap_3d_gizmo_hit_test(0.0, -20.0, &painted),
            GizmoHit::Ball
        );
        assert_eq!(
            minimap_3d_gizmo_hit_test(0.0, -(MINIMAP_3D_GIZMO_OUTER_RADIUS + 6.0), &painted),
            GizmoHit::Ball
        );
        assert_eq!(
            minimap_3d_gizmo_hit_test(70.0, 70.0, &painted),
            GizmoHit::Ball
        );
        assert_eq!(
            minimap_3d_gizmo_hit_test(f64::NAN, 0.0, &painted),
            GizmoHit::Ball
        );
        assert_eq!(minimap_3d_gizmo_hit_test(0.0, 0.0, &[]), GizmoHit::Ball);
    }

    // ── gizmoDollyRequest ──────────────────────────────────────────────

    #[test]
    fn gizmo_dolly_request_mirrors_orbit_controls_wheel_contract() {
        // One notch: 0.95 either way.
        assert_eq!(
            minimap_3d_gizmo_dolly_request(-100.0, 0),
            Some(GizmoDollyRequest {
                direction: GizmoDollyDirection::In,
                scale: 0.95,
            })
        );
        assert_eq!(
            minimap_3d_gizmo_dolly_request(100.0, 0),
            Some(GizmoDollyRequest {
                direction: GizmoDollyDirection::Out,
                scale: 0.95,
            })
        );
        // LINE-mode deltas count ×16 (Firefox's ±3 per notch).
        let line = minimap_3d_gizmo_dolly_request(-3.0, 1).expect("a line wheel");
        assert_eq!(line.direction, GizmoDollyDirection::In);
        near(line.scale, 0.95_f64.powf(0.48));
        // PAGE-mode deltas count ×100.
        let page = minimap_3d_gizmo_dolly_request(1.0, 2).expect("a page wheel");
        assert_eq!(page.direction, GizmoDollyDirection::Out);
        near(page.scale, 0.95_f64.powf(1.0));
    }

    #[test]
    fn gizmo_dolly_request_ignores_a_dead_wheel() {
        assert_eq!(minimap_3d_gizmo_dolly_request(0.0, 0), None);
        assert_eq!(minimap_3d_gizmo_dolly_request(f64::NAN, 0), None);
    }

    // ── FOV ladder ─────────────────────────────────────────────────────

    #[test]
    fn gizmo_fov_ladder_is_ten_to_a_hundred_and_twenty_and_falls_back_on_junk() {
        assert_eq!(MINIMAP_3D_GIZMO_FOV_MIN_DEG, 10.0);
        assert_eq!(MINIMAP_3D_GIZMO_FOV_MAX_DEG, 120.0);
        assert_eq!(clamp_gizmo_fov(45.0, 45.0), 45.0);
        assert_eq!(clamp_gizmo_fov(5.0, 45.0), 10.0);
        assert_eq!(clamp_gizmo_fov(200.0, 45.0), 120.0);
        assert_eq!(clamp_gizmo_fov(f64::NAN, 60.0), 60.0);
        assert_eq!(clamp_gizmo_fov(f64::INFINITY, 38.0), 38.0);
    }

    #[test]
    fn gizmo_fov_arc_points_grow_up_the_right_hand_sweep() {
        assert_eq!(MINIMAP_3D_GIZMO_FOV_ARC_START_DEG, 30.0);
        assert_eq!(MINIMAP_3D_GIZMO_FOV_ARC_END_DEG, 150.0);
        assert_eq!(MINIMAP_3D_GIZMO_FOV_ARC_RADIUS, 52.0);
        let low = minimap_3d_gizmo_fov_arc_point(0.0);
        let mid = minimap_3d_gizmo_fov_arc_point(0.5);
        let high = minimap_3d_gizmo_fov_arc_point(1.0);
        near(low.0, 26.0);
        near(low.1, 52.0 * (std::f64::consts::PI / 6.0).cos());
        near(mid.0, 52.0);
        near(mid.1, 0.0);
        near(high.0, 26.0);
        near(high.1, -52.0 * (std::f64::consts::PI / 6.0).cos());
        assert_eq!(MINIMAP_3D_GIZMO_FOV_HIT_INNER_RADIUS, 50.0);
        assert_eq!(MINIMAP_3D_GIZMO_FOV_HIT_OUTER_RADIUS, 60.0);
    }

    #[test]
    fn gizmo_fov_pointer_and_keyboard_mapping_match_the_vue_arc() {
        // MUT:arc-pointer-direction — mid-arc is 65°, top 120°, bottom 10°.
        assert_eq!(minimap_3d_gizmo_fov_from_point(52.0, 0.0, 45.0), 65.0);
        assert_eq!(minimap_3d_gizmo_fov_from_point(26.0, -45.033, 45.0), 120.0);
        assert_eq!(minimap_3d_gizmo_fov_from_point(26.0, 45.033, 45.0), 10.0);
        assert_eq!(minimap_3d_gizmo_fov_from_point(-52.0, -52.0, 45.0), 120.0);
        assert_eq!(minimap_3d_gizmo_fov_from_point(-52.0, 52.0, 45.0), 10.0);
        assert_eq!(minimap_3d_gizmo_fov_from_point(0.0, 0.0, 45.0), 45.0);
        assert_eq!(minimap_3d_gizmo_fov_from_point(f64::NAN, 0.0, 45.0), 45.0);
        assert_eq!(minimap_3d_gizmo_fov_key_value(45.0, "ArrowUp"), Some(46.0));
        assert_eq!(
            minimap_3d_gizmo_fov_key_value(45.0, "ArrowDown"),
            Some(44.0)
        );
        assert_eq!(minimap_3d_gizmo_fov_key_value(45.0, "PageUp"), Some(49.0));
        assert_eq!(minimap_3d_gizmo_fov_key_value(45.0, "PageDown"), Some(41.0));
        assert_eq!(minimap_3d_gizmo_fov_key_value(45.0, "Home"), Some(10.0));
        assert_eq!(minimap_3d_gizmo_fov_key_value(45.0, "End"), Some(120.0));
        assert_eq!(minimap_3d_gizmo_fov_key_value(45.0, "Enter"), None);
    }

    // ── gizmo pointer mapping ──────────────────────────────────────────

    #[test]
    fn gizmo_ball_point_maps_a_pointer_around_the_inset_ball_at_any_rendered_size() {
        let intrinsic = Minimap3DBallRect {
            left: 0.0,
            top: 0.0,
            width: 200.0,
            height: 110.0,
        };
        assert_eq!(
            minimap_3d_gizmo_ball_point(100.0, 55.0, &intrinsic),
            (0.0, 0.0)
        );
        assert_eq!(
            minimap_3d_gizmo_ball_point(100.0, 11.0, &intrinsic),
            (0.0, -44.0)
        );
        assert_eq!(
            minimap_3d_gizmo_ball_point(133.0, 55.0, &intrinsic),
            (33.0, 0.0)
        );
        let doubled = Minimap3DBallRect {
            left: 0.0,
            top: 0.0,
            width: 400.0,
            height: 220.0,
        };
        assert_eq!(
            minimap_3d_gizmo_ball_point(266.0, 110.0, &doubled),
            (33.0, 0.0)
        );
        assert_eq!(
            minimap_3d_gizmo_ball_point(266.0, 100.0, &doubled),
            (33.0, -5.0)
        );
        // MUT:arc-ball-letterbox — a TALLER host letterboxes the 200×110
        // drawing on its vertical axis (the card is fixed-width 200px).
        let letterboxed = Minimap3DBallRect {
            left: 0.0,
            top: 0.0,
            width: 200.0,
            height: 220.0,
        };
        assert_eq!(
            minimap_3d_gizmo_ball_point(100.0, 110.0, &letterboxed),
            (0.0, 0.0)
        );
        let offset = Minimap3DBallRect {
            left: 345.0,
            top: 245.0,
            width: 200.0,
            height: 110.0,
        };
        assert_eq!(
            minimap_3d_gizmo_ball_point(445.0, 300.0, &offset),
            (0.0, 0.0)
        );
        let flat = Minimap3DBallRect {
            left: 0.0,
            top: 0.0,
            width: 0.0,
            height: 0.0,
        };
        let (x, y) = minimap_3d_gizmo_ball_point(100.0, 55.0, &flat);
        assert!(x.is_finite() && y.is_finite());
        assert_eq!(MINIMAP_3D_GIZMO_VIEWBOX_WIDTH, 200.0);
        assert_eq!(MINIMAP_3D_GIZMO_VIEWBOX_HEIGHT, 110.0);
        assert_eq!(MINIMAP_3D_GIZMO_CENTER_X, 100.0);
        assert_eq!(MINIMAP_3D_GIZMO_CENTER_Y, 55.0);
    }

    #[test]
    fn gizmo_orbit_angles_turn_a_drag_into_the_controls_own_angles_and_drop_a_broken_delta() {
        let angles = minimap_3d_gizmo_orbit_angles(40.0, 25.0);
        near(
            angles.left,
            2.0 * std::f64::consts::PI * 40.0 / MINIMAP_3D_GIZMO_ORBIT_PX,
        );
        near(
            angles.up,
            2.0 * std::f64::consts::PI * 25.0 / MINIMAP_3D_GIZMO_ORBIT_PX,
        );
        assert_eq!(
            minimap_3d_gizmo_orbit_angles(0.0, 0.0),
            GizmoOrbitAngles { left: 0.0, up: 0.0 }
        );
        assert_eq!(
            minimap_3d_gizmo_orbit_angles(f64::NAN, f64::INFINITY),
            GizmoOrbitAngles { left: 0.0, up: 0.0 }
        );
    }

    // ── the geometry constants ─────────────────────────────────────────

    #[test]
    fn gizmo_geometry_constants_pin_the_ball_and_the_sensitivities_the_card_draws_with() {
        assert_eq!(
            MINIMAP_3D_GIZMO_AXES,
            [[1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0]]
        );
        assert_eq!(MINIMAP_3D_GIZMO_BALL_RADIUS, 33.0);
        assert_eq!(MINIMAP_3D_GIZMO_OUTER_RADIUS, 44.0);
        assert_eq!(MINIMAP_3D_GIZMO_ORBIT_PX, 240.0);
        // Side-on ends sit at depth 0: the recede threshold clears the
        // floating-point noise around it, so they never flicker to "far".
        const { assert!(MINIMAP_3D_GIZMO_RECEDE_DEPTH < -0.01) };
        const { assert!(MINIMAP_3D_GIZMO_RECEDE_DEPTH > -0.2) };
        assert_eq!(minimap_3d_gizmo_svg_point(1.0, 1.0, 10.0), (10.0, -10.0));
        assert_eq!(minimap_3d_gizmo_svg_point(-0.5, 0.25, 38.0), (-19.0, -9.5));
    }

    #[test]
    fn gizmo_handle_tokens_match_the_component_classes() {
        let painted = minimap_3d_gizmo_painted_handles(&front());
        // +Z is nearest the eye: "near"; −Z points away: "far".
        let plus_z = painted
            .iter()
            .find(|h| h.axis == 2 && h.sign > 0)
            .expect("+Z");
        let minus_z = painted
            .iter()
            .find(|h| h.axis == 2 && h.sign < 0)
            .expect("-Z");
        assert_eq!(plus_z.depth_token(), "near");
        assert_eq!(minus_z.depth_token(), "far");
        assert_eq!(plus_z.axis_class(), "z");
        assert_eq!(plus_z.axis_letter(), "Z");
        assert!(plus_z.positive());
        assert!(!minus_z.positive());
    }
}
