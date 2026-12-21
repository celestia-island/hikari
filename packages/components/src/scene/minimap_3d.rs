// packages/components/src/scene/minimap_3d.rs
// Minimap3D — mirror of the canonical Vue `HkMinimap3D`: the stereoscopic
// corner minimap of `HkBoard3D` (main-camera glyph, view-plane frame and the
// object markers live on the GL canvas; this file owns the CARD around them,
// the zoom bar, the slider pop and the collapse affordance).
//
// Two sheets are in play, exactly like the Vue component (which imports both):
// this card's own `HkMinimap3D.scss` (vendored under `src/styles/vue-mirror/`,
// listed in `manifest.tsv`, compiled with `no_hash` — it only carries
// `.hk-minimap3d-canvas`) and the SHARED chrome sheet `HkMinimap.scss`
// (`.hk-minimap`, `.hk-mm-*`). A registry host therefore registers BOTH this
// component and `scene::minimap` — the same sub-sheet relationship the Vue
// build gets from its double import, and the same shape the treemap stage
// documents for its cells.
//
// Vue ships the card in TWO modes (2026-12-02): `mode="map"` is the
// stereoscopic renderer described above; `mode="gizmo"` is the VIEW
// CONTROLLER — a navigation ball drawn in SVG from the main camera's pose
// alone (so no second GL context is kept alive) plus its two mirrored
// ride-along arcs — the roll slider on the inline-start side and the
// field-of-view slider on the inline-end side — its kernels ported into
// `scene::minimap_3d_gizmo`.
//
// DOM contract (mirrors the Vue render output one-to-one; what the mirror
// does NOT carry is listed delta by delta below — Vue's document-level pop
// dismissal, its pointer capture, and the axis ends' keyboard activation,
// which an inner-HTML SVG takes no listener for):
//
//   button.hk-minimap.hk-minimap3d.hk-minimap--collapsed[aria-label][title]
//     span[style="display:contents"] > lucide map svg (16px)
//
//   div.hk-minimap.hk-minimap3d[data-minimap-mode="map"|"gizmo"][data-dragging]
//     canvas.hk-minimap3d-canvas[width=200][height=110]        (map mode)
//         — or the HOST-INJECTED canvas slot (see the header deltas)
//     div.hk-mm3d-gizmo                                        (gizmo mode)
//       span[style="display:contents"] > the BALL markup (see below)
//       div.hk-mm3d-fov[role=slider][tabindex][aria-*]       (FOV slider)
//         span[style="display:contents"] > the FOV ARC markup (see below)
//       div.hk-mm3d-roll[role=slider][tabindex][aria-*]      (Roll slider)
//         span[style="display:contents"] > the ROLL ARC markup (see below)
//     div.hk-mm-zoom-bar
//       div.hk-mm-bar-start                                 (start seat)
//         button.hk-mm-zoom-btn.hk-mm-zoom-reset-btn[aria-label="Reset view"]
//         button.hk-mm-zoom-btn.hk-mm-mode-btn[aria-label="Show view controller"|"Show minimap"]
//       div.hk-mm-bar-center                                (map mode only)
//         button.hk-mm-zoom-btn[disabled] aria-label="Zoom out"
//         button.hk-mm-zoom-label[aria-haspopup=dialog][aria-expanded][title] "100%"
//         button.hk-mm-zoom-btn[disabled] aria-label="Zoom in"
//       div.hk-mm-bar-end                                   (end seat)
//         button.hk-mm-zoom-btn.hk-mm-collapse-btn[aria-label="Hide minimap"] (collapsible)
//         — the three seats are the user ruling 2026-12-21: the reset first
//           (the mode toggle beside it) at the inline-start edge, the
//           [− percent +] cluster centred, the collapse (hide) toggle at
//           the inline-end edge. The controller renders the start and end
//           seats only and its roll triple retired with the roll arc
//           (2026-12-20).
//     div.hk-mm-zoom-pop                                  (sliderOpen, map mode only)
//       div.hk-slider…                                    (the MIRRORED `Slider`, size sm)
//       div.hk-mm-zoom-pop-scale[aria-hidden="true"] > span "50%" span "250%"
//
// The ball is one trusted markup string mounted through
// `dangerous_inner_html` on its own `style="display:contents"` host (the
// crate-wide SVG rule — an `rsx!` `svg {}` child would be an HTML element).
// Its subtree, in Vue's paint order:
//
//   svg.hk-mm3d-gizmo-ball[viewBox="0 0 200 110"][role=group][aria-label]
//     g[transform="translate(100 55)"]
//       circle.hk-mm3d-gizmo-ring[r=44]
//       circle.hk-mm3d-gizmo-ring-hit[r=44] > title            (steerable only)
//       circle.hk-mm3d-gizmo-outline[r=33]
//       line.hk-mm3d-gizmo-axis.is-x|.is-y|.is-z[x1=0 y1=0 x2 y2]  (one per +end)
//       circle.hk-mm3d-gizmo-pivot[r=2]
//       g.hk-mm3d-gizmo-handle.is-{x|y|z}.is-positive|is-negative
//           [role=button][tabindex=0|-1][aria-disabled=true?][aria-label]
//           [data-reachable=true|false]
//           [data-axis=x|y|z][data-sign=1|-1][data-depth=near|far]   (six, back→front)
//         circle.hk-mm3d-gizmo-disc[cx cy r=6|3.5]
//         text.hk-mm3d-gizmo-letter[x y] "X|Y|Z"                (positive only)
//       circle.hk-mm3d-gizmo-roll-dot[cx cy r=3.5]
//
//   div.hk-mm3d-roll > span > svg.hk-mm3d-roll-arc[aria-hidden=true]   (mirror)
//     g[transform="translate(100 55)"]
//       path.hk-mm3d-roll-track / .hk-mm3d-roll-fill
//       path.hk-mm3d-roll-hit > title                        (steerable only)
//       circle.hk-mm3d-roll-thumb[r=4.5]
//     text.hk-mm3d-roll-caption[x=20][y=30] "Roll"
//     text.hk-mm3d-roll-value[x=20][y=84] "0°"
//
//   div.hk-mm3d-fov > span > svg.hk-mm3d-fov-arc[aria-hidden=true]
//     g[transform="translate(100 55)"]
//       path.hk-mm3d-fov-track / .hk-mm3d-fov-fill
//       path.hk-mm3d-fov-hit > title                         (steerable only)
//       circle.hk-mm3d-fov-thumb[r=4.5]
//     text.hk-mm3d-fov-caption[x=180][y=30]
//     text.hk-mm3d-fov-value[x=180][y=84]
//
// Vue prop mapping: `engine` has NO Rust counterpart — the renderer, the
// scene graph, the `THREE.WebGLRenderer`, the helper layer, the marker meshes,
// the `OrbitControls` (`rotateLeft` / `rotateUp` / `dollyIn` / `dollyOut`),
// `camera.up`, `flyTo` / `frameAll` / `applyCameraConfig` and the post-render
// hook are all HOST state (see the deltas). The mirror takes the map camera as
// CONTROLLED props (`theta` / `phi` / `zoom_percent`), the main camera's pose
// for the controller (`camera`) plus the roll the host measured
// (`roll_deg`), the host's canvas as a slot, and reports every gesture as a
// callback:
//
//   map mode   `on_zoom_to(percent)` (wheel / ± / slider), `on_orbit(theta, phi)`
//              (drag);
//   both       `on_reset` (the whole camera intent — see below),
//              `on_collapsed_change`, `on_slider_open_change`, `on_mode_change`;
//   gizmo mode `on_steer(dx, dy)` (ball drag, px), `on_roll(delta_deg)` (ring
//              drag or a roll-arc move, already wrapped),
//              `on_roll_to(target_deg)` (the roll arc's absolute pick, already
//              clamped), `on_axis_view(axis, sign)`
//              (an axis-end tap), `on_fov(deg)` (the FOV arc, already
//              clamped), `on_dolly(request)` (wheel) and
//              `on_cancel_flight(())` (fired once per press).
//
// Deltas vs Vue (documented, one per deviation):
//   * [D] POINTER-FAMILY BINDINGS. The card binds `pointerdown` /
//     `pointermove` / `pointerup` — bound to the pointer family (tairitsu-web
//     ≥ 0.6.0 typed `PointerEvent`), so a mouse, a pen and a touch pointer all
//     drive orbit / steer / roll — and the abort listens on the generic
//     `pointercancel` channel (typed payload; the handler reads none of it).
//     No pointer-capture method exists in 0.6.x, so a drag that leaves the
//     card stops emitting until the pointer returns (the card IS the root —
//     its `pointerup` is the root-level fallback), and a press released
//     OUTSIDE the card is caught by the `buttons == 0` guard on the next
//     move/leave instead of orbiting on a bare hover. The zoom-bar / pop
//     chrome marks ride the SAME `pointerdown` family: the mark only tells the
//     card's own press "this came from the chrome", so it has to arrive on the
//     channel the card's drag chain listens to. `mouseleave` stays on the
//     mouse family — it is a hover read, not a gesture step.
//   * [D] WHEEL STEPS NOTHING. The wheel is typed on this wire since
//     tairitsu 0.5.24 — real `deltaY` reaches the handler (the binding is
//     `on_wheel`, corrected alongside #1042) — so Vue's sign-test rung COULD
//     run; the mirror deliberately does not step the ladder. It keeps Vue's
//     own reason for binding `onWheel` (`stopPropagation` +
//     `preventDefault`: stop the page scroll, keep the gesture off the
//     board) and reads none of the payload: the host drives the zoom
//     through `zoom_percent` / `on_zoom_to` (the ± buttons and the slider
//     still step it).
//   * [D] THE CANVAS IS THE HOST'S. Vue builds a second `THREE.WebGLRenderer`
//     against its own `<canvas>` (`MAP_W` × `MAP_H`, alpha, `setClearColor(0,
//     0)`), and re-inits it whenever a fold/unfold cycle rebuilds the element.
//     WebGL is not available to this crate: the host injects the finished
//     canvas through [`Minimap3DProps::canvas`], and when it injects nothing
//     the mirror renders Vue's bare shell (`canvas.hk-minimap3d-canvas` with
//     the same `width`/`height` attributes) so a host that resolves the
//     element by class still finds it.
//   * [D] EVERY 3D API IS HOST-OWNED, one by one: the `PerspectiveCamera`
//     (fov 48, near 0.1, far 10000) and `mapCamera.layers.enable(HELPERS)`;
//     the camera glyph (wireframe cone + octahedron at opacity 0.9/0.55,
//     depth-test off, renderOrder 999); the view-plane `LineSegments`; the
//     per-object marker meshes (dot/cube, `markerColor` default `#7ecbff`,
//     `marker: "none"` skipping); `getWorldPosition` / `Box3.getBoundingSphere`
//     reads; `addPostRender` / `removePostRender`; `renderer.dispose()` +
//     `forceContextLoss()` on unmount; the helper-layer `disposeNode` sweep.
//     None of it is mirrored — what IS mirrored is the pure math those calls
//     consume (see the next delta), so a host reproduces Vue's pose exactly.
//   * [D] THE SCENE3D KERNELS ARE SHARED, NOT RE-DERIVED. `utils/scene3d.ts`'s
//     minimap half already has a Rust mirror in `scene::board_3d`
//     ([`board3d_orbit_delta`] ≡ `orbitDelta`, [`board3d_spherical_position`]
//     ≡ `sphericalPosition`, [`board3d_fit_distance`] ≡ `fitDistance`,
//     [`board3d_view_plane_half_extents`] ≡ `viewPlaneHalfExtents`, plus the
//     polar clamps and the vec3 helpers). This file adds ONLY what is unique
//     to the minimap: the zoom ladder ([`minimap_3d_clamp_zoom`] ≡
//     `clampMinimapZoom`), the seeding ([`minimap_3d_seed_angles`]), the
//     auto-fit radius ([`minimap_3d_fit_radius`] / [`minimap_3d_orbit_radius`]),
//     the view-plane quad + frame segments ([`minimap_3d_view_plane`] /
//     [`minimap_3d_plane_frame_segments`] ≡ `planeCorners` + the line list),
//     the marker scale clamp ([`minimap_3d_marker_scale`]) and the refit
//     throttle ([`minimap_3d_refit_due`], Vue's `REFIT_MS = 300`).
//   * [D] `theta` / `phi` ARE CONTROLLED and the drag still accumulates: the
//     drag registry carries the running angles (seeded from the props on
//     `pointerdown`), so a host that does not echo every `on_orbit` back still
//     gets Vue's continuous orbit; when the host DOES echo them back, each new
//     press re-seeds from the props. Vue owns both angles in plain `let`s.
//   * [D] `collapsed` is CONTROLLED (Vue: a local ref seeded by
//     `defaultCollapsed`), and `sliderOpen` likewise. Vue's lazy renderer init
//     on first expand and its "skip frames while collapsed" are HOST concerns
//     here, because the renderer is.
//   * [D] NO DOCUMENT-LEVEL POP DISMISSAL (Vue: capture-phase `pointerdown` /
//     `keydown` on `document`). The crate has no document listener seam, so
//     Escape / outside-click belong to the host through
//     `on_slider_open_change` — the same degradation the 2D mirror and
//     `feedback/persistent_toast.rs` document.
//   * [D] NO POINTER CAPTURE (`setPointerCapture` does not exist in
//     tairitsu-vdom 0.6.x), so a drag that leaves the card stops until the
//     pointer returns; `pointerup` on the card and the `buttons == 0` guard
//     still end it.
//   * [D] the reset button (a control in BOTH modes) reports THREE facts of
//     Vue's `resetView` (`seeded = false`, `zoomPercent = 100`,
//     `sliderOpen = false`) as `on_reset` + `on_zoom_to(100)` +
//     `on_slider_open_change(false)`; the ladder and the pop messages are
//     harmless in the controller, which owns neither.
//   * [D] the zoom chrome never arms an orbit: Vue tests
//     `target.closest(".hk-mm-zoom-bar") || target.closest(".hk-mm-zoom-pop")`.
//     The bar and the pop mark the gesture in `scene::minimap`'s registry from
//     their own `pointerdown` (which runs first) and the card consumes the
//     mark — the shared card chrome's single mechanism, not a second one.
//   * [D] `aria-label`s / `title`s read `components.hk.minimap3d.*` +
//     `components.hk.zoomToolbar.resetView` through `hikari_i18n::t` (Vue
//     hard-codes the same `zoomToolbar.*` literals). The fallbacks are
//     those same words, so the English DOM is identical; the keys were NEW
//     in the wave that introduced this mirror (listed in its receipt).
//   * [D] THE CONTROLLER'S BINDINGS JOIN THE SAME POINTER FAMILY. Vue's
//     controller adds a `pointercancel` arm; the mirror reaches the same
//     states with `pointerup` + the `buttons == 0` guard + `pointercancel`,
//     so a cancelled gesture cannot leave a press armed.
//   * [D] THE FOV ARC IS AN HTML SLIDER OVER DECORATIVE SVG. Its pointer
//     target is a filled annular sector (inner r=50, outer r=60), outside
//     the roll ring's grab band. Vue captures the pointer and listens for
//     `pointerup` / `pointercancel` / `lostpointercapture` / `blur`; the
//     mirror's wrapper marks the chrome press and arms `Minimap3DGizmoDrag::Fov`,
//     while the card's ordinary move/up/cancel chain reports `on_fov`. The
//     wrapper's `keydown` is a direct binding, so arrows / PageUp / PageDown /
//     Home / End keep the linear slider contract in both forms.
//   * [D] `mode` IS CONTROLLED (Vue: a local `mode` ref seeded by
//     `defaultMode`, i.e. `HkBoard3D`'s `minimapDefaultMode`). The bar's
//     toggle fires `on_mode_change(target)`; the host echoes it back as the
//     `mode` prop. Echoing the prop is also what re-renders the card — Vue's
//     own `mode` write does that itself.
//   * [D] THE GIZMO'S STEERING IS REPORTED, NEVER PERFORMED. Vue mutates the
//     board's own `OrbitControls` / `camera.up` / engine flights in place;
//     here each of those becomes one callback with the already-resolved
//     numbers the controls call would take ([`minimap_3d_gizmo_orbit_angles`]
//     for `rotateLeft`/`rotateUp`, [`minimap_3d_gizmo_dolly_request`] for
//     `dollyIn`/`dollyOut`, [`clamp_gizmo_fov`] for `applyCameraConfig`,
//     [`minimap_3d_gizmo_rolled_up`] for the `camera.up` write). The HOST
//     keeps the polar window and decides whether an axis view is reachable —
//     it is the only side that owns `controls.minPolarAngle` /
//     `maxPolarAngle` (`minimap_3d_gizmo_axis_view` implements the test).
//   * [D] `roll_deg` IS CONTROLLED: it is the number the roll arc prints and
//     the angle its thumb and fill are drawn from. Vue keeps `rollPending` /
//     `rollShown` and computes it in `syncGizmo` from the live camera; the
//     host does the same with [`minimap_3d_gizmo_roll_deg`] +
//     [`minimap_3d_gizmo_seam_roll`] and feeds the result back. The mirror
//     still keeps the ONE piece of Vue state the DOM needs between writes —
//     a thread_local "pending roll" (`MINIMAP_3D_PENDING_ROLL`, the same
//     house pattern as the orbit drag registry), so two writes inside one
//     frame compose (an absolute pick measures its delta against the LIVE
//     roll, not the stale prop) instead of both landing on the same
//     "current" value. It is cleared when a render sees the host-echoed
//     `roll_deg` move off the base it was computed from, and by both mode and
//     fold transitions (see below).
//   * [D] THE AXIS ENDS ARE NOT KEYBOARD-ACTIVATABLE. Vue binds `keydown` on
//     each `<g role="button" tabindex="0">`; the ball arrives as one
//     `dangerous_inner_html` string, so no per-node listener can be attached.
//     The `role`, `tabindex`, `aria-disabled` and `aria-label` attributes are
//     still emitted byte for byte (the DOM contract and the a11y tree are
//     what a host or a test reads), but activating an end needs a pointer:
//     a press-and-release inside the handle's slop fires `on_axis_view`. A
//     host that wants keyboard parity owns the key handling of the SVG it
//     could re-emit.
//   * [D] THE MAP'S WHEEL DELTA IS UNCHANGED, THE CONTROLLER'S IS REAL. In
//     `map` mode the wheel still steps nothing (see the delta above); in
//     `gizmo` mode — and only while `steerable` — the typed `deltaY` /
//     `delta_mode` feed [`minimap_3d_gizmo_dolly_request`] and one
//     `on_dolly` fires per wheel event whose request is not `None`.
//   * [D] THE CONTROLLER'S BAR IS THE START + END SEATS. The roll triple
//     (⟲ / "0°" label / ⟳ and its slider pop) retired with the roll arc
//     (user ruling 2026-12-20), so `minimap_3d_bar_items` branches by mode and
//     the controller never builds a pop; the start seat — reset, mode — and
//     the end seat's collapse are the same in both modes (2026-12-21), the
//     map adds the centred [− percent +] cluster between them, and Vue's
//     reset fires its three facts.
//   * [D] THE RESET BUTTON IS A CONTROL IN BOTH MODES (user ruling
//     2026-12-20). Vue's reset additionally levels the horizon and restores
//     the mounted lens in place; the mirror is CONTROLLED, so those writes
//     are the host's: `on_reset` is the whole intent (the host fits its
//     camera), alongside the map ladder's `on_zoom_to(100)` and the pop
//     close. A read-out board (`steerable == false`) has no camera write in
//     Vue either — the host's own reset still runs.
//   * [D] A MODE SWITCH DISMISSES WHAT BELONGS TO THE MODE IT LEAVES: the
//     pop closes, any in-flight gesture ends (the controller's `drag = null`)
//     and the pending roll is dropped, THEN `on_mode_change(target)` fires.
//     Vue's GL lifecycle tail (`releaseRenderer()` on the way into `gizmo`,
//     `nextTick(initRenderer)` on the way out) is HOST state: there is no
//     renderer here to release or rebuild, and no second GL context is ever
//     created.
//   * [D] A NON-STEERABLE CONTROLLER IS A READ-OUT. With `steerable == false`
//     a press on the card never arms a gesture and never fires
//     `on_cancel_flight` (Vue's `preventDefault()` + early return); no ring
//     grab zone is drawn (`hk-mm3d-gizmo-ring-hit`), every end carries
//     `aria-disabled="true"` and `tabindex="-1"`, and both arc sliders
//     (`.hk-mm3d-roll`, `.hk-mm3d-fov`) carry `aria-disabled="true"` +
//     `tabindex="-1"` with no annular hit path, so neither a pointer nor a
//     key changes the roll or the lens.
//   * [D] THE BALL IS MEASURED BY THE HOST. Vue reads
//     `ballRef.getBoundingClientRect()` at press time; a WASI mirror cannot
//     measure an element it did not create, so the host passes
//     `ball_rect` (the same pattern as `Board3DProps::canvas_rect`). Without
//     it the pointer maps 1:1 from the client origin — which would be a FAKE
//     HIT — so the mirror degrades to `GizmoHit::Ball`, i.e. an orbit, which
//     is what a pointer anywhere on the card means anyway.
//   * [D] `camera` IS THE CONTROLLED MAIN-CAMERA POSE. Vue reads
//     `camera.getWorldDirection()` / `camera.up` / `camera.fov` every frame;
//     the same three facts arrive as [`Minimap3DCamera::forward`],
//     [`Minimap3DCamera::up`] and [`Minimap3DCamera::fov`], so the ball's
//     `x`/`y`/`depth` and the FOV read-out are Vue's exactly. The fov is
//     shown through [`clamp_gizmo_fov`] against this same prop (Vue re-arms
//     its `defaultFov` from the board's own lens), and a lens outside the
//     ladder is displayed clamped but never written back.
//   * the glyphs / bar classes / disabled guards / order are the SHARED card
//     machinery from `scene::minimap` — Vue's two cards share the sheet
//     verbatim, and both resets speak the same `zoomToolbar.resetView`
//     wording since the 2026-12-21 normalization. The only divergence is
//     the label namespace for the remaining rungs. The controller's own
//     rungs extend it minimally: `MinimapGlyph::Axis3D` / `MapBar` (Vue's
//     `size={12}`) and `MinimapBarItem::Mode`.
//   * the object registry (`engine.objects()`) and the selection are HOST data.
//     [`Minimap3DMarker`] carries the same fields Vue's registry does (kind,
//     colour, radius, `content`) plus `selected`, and
//     [`minimap_3d_marker_geometry`] resolves the per-marker scale Vue applies
//     — the marker tint for a selected object is the host's own draw call, as
//     it is in Vue (there is no DOM marker layer in either form).
//
// New file: the family had no Rust minimap-3D card.

// These kernels are line-for-line ports of the upstream JS math: the negated
// comparisons, manual clamp chains, index loops and inline tuple types keep the
// port auditable against the source, so the idiomatic-rewrite lints are off here.
#![allow(clippy::neg_cmp_op_on_partial_ord)]
#![allow(clippy::manual_clamp)]
#![allow(clippy::manual_range_contains)]
#![allow(clippy::needless_range_loop)]
#![allow(clippy::collapsible_if)]
#![allow(clippy::type_complexity)]
use std::cell::Cell;

use hikari_i18n::t;
use tairitsu_vdom::{PointerEvent, WheelEvent};

use crate::basic::slider::{Slider, SliderSize};
use crate::prelude::*;
use crate::scene::board_3d::{
    BOARD3D_DEFAULT_FOV, BOARD3D_MINIMAP_MAX_POLAR, BOARD3D_MINIMAP_MIN_POLAR,
    board3d_fit_distance, board3d_orbit_delta, board3d_spherical_position, board3d_v3_cross,
    board3d_v3_length, board3d_v3_normalize_or, board3d_v3_sub, board3d_view_plane_half_extents,
};
use crate::scene::minimap::{
    MinimapBarItem, MinimapGlyph, minimap_bar_center, minimap_bar_end, minimap_bar_item_classes,
    minimap_bar_item_disabled, minimap_bar_item_glyph, minimap_can_step_in, minimap_can_step_out,
    minimap_escape_attr, minimap_format_percent, minimap_glyph_markup, minimap_mark_chrome_press,
    minimap_number, minimap_step_zoom, minimap_take_chrome_press,
};
use crate::scene::minimap_3d_gizmo::{
    GizmoArc, GizmoDollyRequest, GizmoFrame, GizmoHandle, GizmoHit, MINIMAP_3D_GIZMO_BALL_RADIUS,
    MINIMAP_3D_GIZMO_CENTER_X, MINIMAP_3D_GIZMO_CENTER_Y, MINIMAP_3D_GIZMO_FOV_ARC,
    MINIMAP_3D_GIZMO_FOV_ARC_RADIUS, MINIMAP_3D_GIZMO_FOV_CAPTION_Y, MINIMAP_3D_GIZMO_FOV_MAX_DEG,
    MINIMAP_3D_GIZMO_FOV_MIN_DEG, MINIMAP_3D_GIZMO_FOV_TEXT_X, MINIMAP_3D_GIZMO_FOV_VALUE_Y,
    MINIMAP_3D_GIZMO_OUTER_RADIUS, MINIMAP_3D_GIZMO_ROLL_ARC, MINIMAP_3D_GIZMO_ROLL_ARC_RADIUS,
    MINIMAP_3D_GIZMO_ROLL_CAPTION_Y, MINIMAP_3D_GIZMO_ROLL_MAX_DEG, MINIMAP_3D_GIZMO_ROLL_MIN_DEG,
    MINIMAP_3D_GIZMO_ROLL_TEXT_X, MINIMAP_3D_GIZMO_ROLL_VALUE_Y, MINIMAP_3D_GIZMO_VIEWBOX_HEIGHT,
    MINIMAP_3D_GIZMO_VIEWBOX_WIDTH, Minimap3DBallRect, clamp_gizmo_fov, clamp_roll_deg,
    format_roll_deg, minimap_3d_gizmo_arc_point_on, minimap_3d_gizmo_ball_point,
    minimap_3d_gizmo_dolly_request, minimap_3d_gizmo_fov_arc_point_on,
    minimap_3d_gizmo_fov_from_point, minimap_3d_gizmo_fov_key_value, minimap_3d_gizmo_frame,
    minimap_3d_gizmo_hit_test, minimap_3d_gizmo_js_round, minimap_3d_gizmo_painted_handles,
    minimap_3d_gizmo_roll_arc_point_on, minimap_3d_gizmo_roll_delta,
    minimap_3d_gizmo_roll_fraction, minimap_3d_gizmo_roll_from_point,
    minimap_3d_gizmo_roll_key_value, minimap_3d_gizmo_svg_point, wrap_roll_deg,
};
use crate::styled::StyledComponent;

/// Press→release travel (Manhattan px) that still counts as a tap on an axis
/// end rather than the start of a drag (Vue: `const CLICK_SLOP_PX = 4`).
pub const MINIMAP_3D_CLICK_SLOP_PX: f64 = 4.0;

pub struct Minimap3DComponent;

// ── canvas + frame constants (Vue: MAP_W / MAP_H / REFIT_MS) ────────────

/// The map canvas' width in px (`const MAP_W = 200` — the card is a 200px
/// surface and the cabinet's controller draws on the same 200×110 viewBox).
pub const MINIMAP_3D_MAP_W: u32 = 200;

/// The map canvas' height in px (`const MAP_H = 110`).
pub const MINIMAP_3D_MAP_H: u32 = 110;

/// The auto-fit throttle: "re-fit the auto radius at ~3 Hz" (`REFIT_MS`).
pub const MINIMAP_3D_REFIT_MS: f64 = 300.0;

/// The map camera's own vertical FOV (`new THREE.PerspectiveCamera(48, …)`).
pub const MINIMAP_3D_MAP_FOV: f64 = 48.0;

// ── the zoom ladder (Vue: MINIMAP_ZOOM_STEP/MIN/MAX_PERCENT) ────────────

/// The ±/wheel rung: "100% = everything fits, higher = closer" (`15`).
pub const MINIMAP_3D_ZOOM_STEP_PERCENT: f64 = 15.0;

/// The ladder floor (`MINIMAP_MIN_ZOOM_PERCENT = 50`).
pub const MINIMAP_3D_MIN_ZOOM_PERCENT: f64 = 50.0;

/// The ladder ceiling (`MINIMAP_MAX_ZOOM_PERCENT = 250`).
pub const MINIMAP_3D_MAX_ZOOM_PERCENT: f64 = 250.0;

/// The resting rung (`zoomPercent = ref(100)`).
pub const MINIMAP_3D_DEFAULT_ZOOM_PERCENT: f64 = 100.0;

/// The polar seed Vue starts the map eye at (`let phi = 1.1`).
pub const MINIMAP_3D_DEFAULT_POLAR: f64 = 1.1;

// ── fit + marker constants (Vue: `refit` / `markerFor` / `syncMarkers`) ──

/// "the orbit distance plus a little breathing room" (`* 1.05`).
pub const MINIMAP_3D_FIT_PADDING: f64 = 1.05;

/// The auto-fit radius never drops below this (`Math.max(r, 1)`).
pub const MINIMAP_3D_FIT_FLOOR: f64 = 1.0;

/// The orbit radius never drops below this (`Math.max(base * …, 1)`).
pub const MINIMAP_3D_ORBIT_RADIUS_FLOOR: f64 = 1.0;

/// "A star reads bigger than a satellite": marker scale = radius × this.
pub const MINIMAP_3D_MARKER_SCALE_RATIO: f64 = 0.25;

/// The marker scale clamp (`Math.min(3, Math.max(0.6, …))`).
pub const MINIMAP_3D_MARKER_MIN_SCALE: f64 = 0.6;
pub const MINIMAP_3D_MARKER_MAX_SCALE: f64 = 3.0;

/// Vue's default marker tint (`def.markerColor ?? "#7ecbff"`).
pub const MINIMAP_3D_DEFAULT_MARKER_COLOR: &str = "#7ecbff";

/// A degenerate camera→target distance is floored here
/// (`Math.max(camera.position.distanceTo(controls.target), 0.001)`).
pub const MINIMAP_3D_TARGET_DISTANCE_FLOOR: f64 = 0.001;

// ── class names (the DOM contract, pinned by the tests) ─────────────────

/// The card's root classes (Vue: `class="hk-minimap hk-minimap3d"`).
pub const MINIMAP_3D_ROOT_CLASS: &str = "hk-minimap hk-minimap3d";

/// The folded affordance's root classes (Vue:
/// `class="hk-minimap hk-minimap3d hk-minimap--collapsed"`).
pub const MINIMAP_3D_COLLAPSED_CLASS: &str = "hk-minimap hk-minimap3d hk-minimap--collapsed";

// ── the two modes + the controller's class names ───────────────────────

/// Which form the card is in (Vue: `export type Minimap3DMode = "map" |
/// "gizmo"`, seeded by `defaultMode`).
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum Minimap3DMode {
    /// The stereoscopic GL map (the standing card).
    #[default]
    Map,
    /// The navigation ball that steers the board's own orbit.
    Gizmo,
}

impl Minimap3DMode {
    /// The `data-minimap-mode` token (Vue's `:data-minimap-mode={mode.value}`).
    pub fn token(self) -> &'static str {
        match self {
            Minimap3DMode::Map => "map",
            Minimap3DMode::Gizmo => "gizmo",
        }
    }

    /// Vue's `isGizmo` computed.
    pub fn is_gizmo(self) -> bool {
        matches!(self, Minimap3DMode::Gizmo)
    }

    /// The other mode (Vue's `toggleMode`: `mode.value = isGizmo ? "map" :
    /// "gizmo"`).
    pub fn toggled(self) -> Minimap3DMode {
        match self {
            Minimap3DMode::Map => Minimap3DMode::Gizmo,
            Minimap3DMode::Gizmo => Minimap3DMode::Map,
        }
    }
}

/// The controller's block (Vue: `<div class="hk-mm3d-gizmo">`).
pub const MINIMAP_3D_GIZMO_ROOT_CLASS: &str = "hk-mm3d-gizmo";

/// The navigation ball's `<svg>` (Vue: `<svg class="hk-mm3d-gizmo-ball" …>`).
pub const MINIMAP_3D_GIZMO_BALL_CLASS: &str = "hk-mm3d-gizmo-ball";

/// The accessible field-of-view arc slider (Vue: `<div class="hk-mm3d-fov">`).
pub const MINIMAP_3D_FOV_CLASS: &str = "hk-mm3d-fov";

/// The accessible roll arc slider, mirrored to the FOV arc on the card's
/// inline-start side (Vue: `<div class="hk-mm3d-roll">`).
pub const MINIMAP_3D_ROLL_CLASS: &str = "hk-mm3d-roll";

/// The roll marker's radius (Vue: `<circle … r={3.5} />`).
pub const MINIMAP_3D_GIZMO_ROLL_DOT_RADIUS: f64 = 3.5;

/// The negative end's disc radius (Vue: `<circle … r={positive ? 6 : 3.5} />`).
pub const MINIMAP_3D_GIZMO_NEGATIVE_DISC_RADIUS: f64 = 3.5;

/// The positive end's disc radius — it carries the letter.
pub const MINIMAP_3D_GIZMO_POSITIVE_DISC_RADIUS: f64 = 6.0;

/// The centre pivot's radius (Vue: `<circle class="hk-mm3d-gizmo-pivot" r={2} />`).
pub const MINIMAP_3D_GIZMO_PIVOT_RADIUS: f64 = 2.0;

/// The controller `<svg>`'s shared viewBox string (Vue:
/// `viewBox="0 0 200 110"`).
pub fn minimap_3d_gizmo_view_box() -> String {
    let width = minimap_number(MINIMAP_3D_GIZMO_VIEWBOX_WIDTH);
    let height = minimap_number(MINIMAP_3D_GIZMO_VIEWBOX_HEIGHT);
    format!("0 0 {width} {height}")
}

/// The ball/arc centre transform inside the shared viewBox.
pub fn minimap_3d_gizmo_centre_transform() -> String {
    format!(
        "translate({} {})",
        minimap_number(MINIMAP_3D_GIZMO_CENTER_X),
        minimap_number(MINIMAP_3D_GIZMO_CENTER_Y)
    )
}

/// One axis end's `aria-label` (Vue's `axisViewLabel`): six literal keys, so
/// the i18n usage audit can pin them by name.
pub fn minimap_3d_axis_view_label(axis: u8, sign: i8) -> String {
    match (axis, sign > 0) {
        (0, true) => t("components.hk.minimap3d.viewPosX", "View from +X"),
        (0, false) => t("components.hk.minimap3d.viewNegX", "View from -X"),
        (1, true) => t("components.hk.minimap3d.viewPosY", "View from +Y"),
        (1, false) => t("components.hk.minimap3d.viewNegY", "View from -Y"),
        (_, true) => t("components.hk.minimap3d.viewPosZ", "View from +Z"),
        (_, false) => t("components.hk.minimap3d.viewNegZ", "View from -Z"),
    }
}

/// The ball's `aria-label` (Vue: `t("hikari::minimap3d.ball", …)`).
pub fn minimap_3d_ball_label() -> String {
    t("components.hk.minimap3d.ball", "Drag to orbit the view")
}

/// The roll ring's `<title>` (Vue: `t("hikari::minimap3d.ring", …)`).
pub fn minimap_3d_ring_label() -> String {
    t("components.hk.minimap3d.ring", "Drag to roll the view")
}

/// The FOV arc's caption (Vue: `t("hikari::minimap3d.fovShort", "FOV")`).
pub fn minimap_3d_fov_short_label() -> String {
    t("components.hk.minimap3d.fovShort", "FOV")
}

/// The FOV arc's `aria-label` (Vue: `t("hikari::minimap3d.fov", …)`).
pub fn minimap_3d_fov_label() -> String {
    t("components.hk.minimap3d.fov", "Field of view")
}

/// The mode toggle's label for the CURRENT mode: in the map it offers the
/// controller, in the controller it offers the map back (Vue:
/// `minimap3d.showController` / `zoomToolbar.expandMap`).
pub fn minimap_3d_mode_label(mode: Minimap3DMode) -> String {
    match mode {
        Minimap3DMode::Map => t(
            "components.hk.minimap3d.showController",
            "Show view controller",
        ),
        Minimap3DMode::Gizmo => t("components.hk.minimap3d.expandMap", "Show minimap"),
    }
}

/// The bar rung glyphs per mode, in Vue's own call sites: the map's zoom
/// icons, or the controller's rotation pair (`size={12}` each).
pub fn minimap_3d_bar_item_glyph_mode(
    item: MinimapBarItem,
    mode: Minimap3DMode,
) -> Option<MinimapGlyph> {
    match (mode, item) {
        (Minimap3DMode::Map, _) => minimap_bar_item_glyph(item),
        // `Show minimap` — the map icon at the bar's own 12px. The
        // controller's bar is the shared start seat (reset, mode) plus the
        // end seat's collapse since the roll triple retired (user rulings
        // 2026-12-20 / 2026-12-21).
        (Minimap3DMode::Gizmo, MinimapBarItem::Mode) => Some(MinimapGlyph::MapBar),
        (Minimap3DMode::Gizmo, _) => minimap_bar_item_glyph(item),
    }
}

/// The bar rung labels per mode (Vue's inline ternaries).
pub fn minimap_3d_bar_item_label_mode(item: MinimapBarItem, mode: Minimap3DMode) -> String {
    match (mode, item) {
        (Minimap3DMode::Map, _) => minimap_3d_bar_item_label(item),
        (Minimap3DMode::Gizmo, MinimapBarItem::Mode) => minimap_3d_mode_label(mode),
        // The collapse affordance is mode-independent (Vue: the shared
        // `zoomToolbar.collapseMap`).
        (Minimap3DMode::Gizmo, MinimapBarItem::Collapse) => {
            minimap_3d_bar_item_label(MinimapBarItem::Collapse)
        }
        // The controller's bar never builds these (they retired with the
        // roll triple); the arms exist to keep the match exhaustive.
        (Minimap3DMode::Gizmo, _) => minimap_3d_bar_item_label(item),
    }
}

/// The bar's children in Vue's DOM order. Both modes carry the SAME shape
/// The 3D bar's START seat, in Vue's DOM order inside `.hk-mm-bar-start`:
/// the reset (always, both modes — user ruling 2026-12-20), then the mode
/// toggle. The collapse moved to the END seat (user ruling 2026-12-21).
pub fn minimap_3d_bar_start() -> Vec<MinimapBarItem> {
    vec![MinimapBarItem::Reset, MinimapBarItem::Mode]
}

/// The 3D bar's CENTRE seat: the map's [− percent +] cluster (map mode
/// only) — the same cluster the 2D card renders.
pub fn minimap_3d_bar_center() -> Vec<MinimapBarItem> {
    minimap_bar_center()
}

/// The 3D bar's END seat: the collapse (hide) toggle when `collapsible`,
/// in both modes (user ruling 2026-12-21).
pub fn minimap_3d_bar_end(collapsible: bool) -> Vec<MinimapBarItem> {
    minimap_bar_end(collapsible)
}

/// The bar's children flattened across its three seats in Vue's DOM order
/// (user ruling 2026-12-21): start (reset, mode) → the map's centred
/// [− percent +] cluster (map mode only) → the end collapse. The
/// controller renders the start and end seats only.
///
/// The mirror has always drawn the map's zoom triple unconditionally (the
/// Vue `zoomControls` prop has no Rust field — see the parity baseline),
/// so the map branch keeps that shape; the map's own ladder gates are the
/// disabled guards.
pub fn minimap_3d_bar_items(mode: Minimap3DMode, collapsible: bool) -> Vec<MinimapBarItem> {
    let mut items = minimap_3d_bar_start();
    if !mode.is_gizmo() {
        items.extend(minimap_3d_bar_center());
    }
    items.extend(minimap_3d_bar_end(collapsible));
    items
}

/// Vue's disabled guard for ONE bar child in this card's two modes.
/// `steerable` / `roll_deg` stay in the signature for the hosts that were
/// written against the roll triple — the controller's bar has no disabled
/// child since the triple retired (user ruling 2026-12-20).
pub fn minimap_3d_bar_item_disabled(
    item: MinimapBarItem,
    mode: Minimap3DMode,
    _steerable: bool,
    zoom_percent: f64,
    _roll_deg: f64,
) -> bool {
    match (mode, item) {
        (Minimap3DMode::Map, _) => minimap_bar_item_disabled(
            item,
            true,
            true,
            zoom_percent,
            MINIMAP_3D_MIN_ZOOM_PERCENT,
            MINIMAP_3D_MAX_ZOOM_PERCENT,
        ),
        // The controller's bar is the shared start seat — reset, mode —
        // plus the end seat's collapse, and none of them has a disabled
        // guard. (The roll triple's `!canSteer || !canRollOut` guards
        // retired with the roll arc, user ruling 2026-12-20.)
        (Minimap3DMode::Gizmo, _) => false,
    }
}

/// The ball's trusted markup (Vue: `renderGizmo`'s `<svg>` subtree), one
/// string for a `dangerous_inner_html` host.
///
/// This is the three-argument form `hikari-components` 0.6.x ships. It
/// assumes the board asking for markup also wires `on_axis_view`, which was
/// true while every end was steering-only; a caller that knows the wiring
/// should use [`minimap_3d_gizmo_ball_markup_with`], or a `data-reachable`
/// end can swallow the press it announced.
pub fn minimap_3d_gizmo_ball_markup(
    handles: &[GizmoHandle],
    roll_deg: f64,
    steerable: bool,
) -> String {
    minimap_3d_gizmo_ball_markup_with(handles, roll_deg, steerable, true)
}

/// [`minimap_3d_gizmo_ball_markup`], told whether a press will reach an
/// `on_axis_view` handler.
pub fn minimap_3d_gizmo_ball_markup_with(
    handles: &[GizmoHandle],
    roll_deg: f64,
    steerable: bool,
    // Whether a press will reach a handler at all. The mirror cannot know
    // which views a host can fly to, but it CAN know that a board with no
    // `on_axis_view` swallows every press — an end announced live on such
    // a board is the same lie the Vue card refuses to tell.
    axis_view_wired: bool,
) -> String {
    let mut svg = String::with_capacity(512);
    svg.push_str(&format!(
        r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="{}" class="{}" role="group" aria-label="{}">"#,
        minimap_3d_gizmo_view_box(),
        MINIMAP_3D_GIZMO_BALL_CLASS,
        minimap_escape_attr(&minimap_3d_ball_label()),
    ));
    svg.push_str(&format!(
        r#"<g transform="{}">"#,
        minimap_3d_gizmo_centre_transform()
    ));
    // The roll track, then its (invisible) grab zone — steerable only.
    svg.push_str(&format!(
        r#"<circle class="hk-mm3d-gizmo-ring" r="{}"></circle>"#,
        minimap_number(MINIMAP_3D_GIZMO_OUTER_RADIUS),
    ));
    if steerable {
        svg.push_str(&format!(
            r#"<circle class="hk-mm3d-gizmo-ring-hit" r="{}"><title>{}</title></circle>"#,
            minimap_number(MINIMAP_3D_GIZMO_OUTER_RADIUS),
            minimap_escape_attr(&minimap_3d_ring_label()),
        ));
    }
    svg.push_str(&format!(
        r#"<circle class="hk-mm3d-gizmo-outline" r="{}"></circle>"#,
        minimap_number(MINIMAP_3D_GIZMO_BALL_RADIUS),
    ));
    // One axis line to every POSITIVE end, in handle order.
    for handle in handles.iter().filter(|handle| handle.sign > 0) {
        let (x2, y2) = minimap_3d_gizmo_svg_point(handle.x, handle.y, MINIMAP_3D_GIZMO_BALL_RADIUS);
        svg.push_str(&format!(
            r#"<line class="hk-mm3d-gizmo-axis is-{}" x1="0" y1="0" x2="{}" y2="{}"></line>"#,
            handle.axis_class(),
            minimap_number(x2),
            minimap_number(y2),
        ));
    }
    svg.push_str(&format!(
        r#"<circle class="hk-mm3d-gizmo-pivot" r="{}"></circle>"#,
        minimap_number(MINIMAP_3D_GIZMO_PIVOT_RADIUS),
    ));
    // The six ends, in the PAINT order they arrived in (back → front).
    for handle in handles {
        let (cx, cy) = minimap_3d_gizmo_svg_point(handle.x, handle.y, MINIMAP_3D_GIZMO_BALL_RADIUS);
        let positive = handle.sign > 0;
        let radius = if positive {
            MINIMAP_3D_GIZMO_POSITIVE_DISC_RADIUS
        } else {
            MINIMAP_3D_GIZMO_NEGATIVE_DISC_RADIUS
        };
        // The mirror has no polar window to read and its contract is
        // REPORTED, NEVER PERFORMED — the host's `on_axis_view` decides.
        // So an end is live while the board steers AND a handler is wired:
        // with no handler a press goes nowhere, and an end announced live
        // there is the same lie the Vue card refuses to tell.
        //
        // ONE predicate drives all three markers, as it does in Vue
        // (`enabled = canSteer && view.reachable[index]`): a reachable end
        // is the only one that takes a tab stop or drops aria-disabled, so
        // a read-out and an unwired board both announce the same thing to
        // assistive tech that the paint says.
        let reachable = steerable && axis_view_wired;
        let disabled = if reachable {
            String::new()
        } else {
            r#" aria-disabled="true""#.to_string()
        };
        svg.push_str(&format!(
            r#"<g class="hk-mm3d-gizmo-handle is-{} {}" role="button" tabindex="{}"{disabled} aria-label="{}" data-axis="{}" data-sign="{}" data-depth="{}" data-reachable="{}">"#,
            handle.axis_class(),
            if positive { "is-positive" } else { "is-negative" },
            if reachable { 0 } else { -1 },
            minimap_escape_attr(&minimap_3d_axis_view_label(handle.axis, handle.sign)),
            handle.axis_class(),
            if positive { 1 } else { -1 },
            handle.depth_token(),
            if reachable { "true" } else { "false" },
        ));
        svg.push_str(&format!(
            r#"<circle class="hk-mm3d-gizmo-disc" cx="{}" cy="{}" r="{}"></circle>"#,
            minimap_number(cx),
            minimap_number(cy),
            minimap_number(radius),
        ));
        if positive {
            // Vue: `y={cy + 2.4}` — the letter is optically centred in the
            // disc.
            svg.push_str(&format!(
                r#"<text class="hk-mm3d-gizmo-letter" x="{}" y="{}">{}</text>"#,
                minimap_number(cx),
                minimap_number(cy + 2.4),
                handle.axis_letter(),
            ));
        }
        svg.push_str("</g>");
    }
    // The roll marker: twelve o'clock at a level horizon, following the
    // pointer clockwise as the roll grows.
    let roll_rad = roll_deg * std::f64::consts::PI / 180.0;
    let (marker_x, marker_y) = minimap_3d_gizmo_svg_point(
        roll_rad.sin(),
        roll_rad.cos(),
        MINIMAP_3D_GIZMO_OUTER_RADIUS,
    );
    svg.push_str(&format!(
        r#"<circle class="hk-mm3d-gizmo-roll-dot" cx="{}" cy="{}" r="{}"></circle>"#,
        minimap_number(marker_x),
        minimap_number(marker_y),
        minimap_number(MINIMAP_3D_GIZMO_ROLL_DOT_RADIUS),
    ));
    svg.push_str("</g></svg>");
    svg
}

/// Vue's `gizmoArcPath`, formatted through the mirror's SVG number helper.
pub fn minimap_3d_gizmo_arc_path(arc: &GizmoArc, fraction: f64) -> String {
    let f = if fraction.is_finite() {
        fraction.min(1.0).max(0.0)
    } else {
        0.0
    };
    if f <= 0.0 {
        return String::new();
    }
    let (x0, y0) = minimap_3d_gizmo_arc_point_on(arc, 0.0, arc.radius);
    let (x1, y1) = minimap_3d_gizmo_arc_point_on(arc, f, arc.radius);
    format!(
        "M {} {} A {} {} 0 0 {} {} {}",
        minimap_number(x0),
        minimap_number(y0),
        minimap_number(arc.radius),
        minimap_number(arc.radius),
        arc.sweep,
        minimap_number(x1),
        minimap_number(y1)
    )
}

/// Vue's `gizmoArcHitPath`: a filled annular sector for the arc's target.
pub fn minimap_3d_gizmo_arc_hit_path(arc: &GizmoArc) -> String {
    let (inner, outer) = (arc.hit_inner, arc.hit_outer);
    let (ox0, oy0) = minimap_3d_gizmo_arc_point_on(arc, 0.0, outer);
    let (ox1, oy1) = minimap_3d_gizmo_arc_point_on(arc, 1.0, outer);
    let (ix0, iy0) = minimap_3d_gizmo_arc_point_on(arc, 0.0, inner);
    let (ix1, iy1) = minimap_3d_gizmo_arc_point_on(arc, 1.0, inner);
    let back = if arc.sweep == 0 { 1 } else { 0 };
    format!(
        "M {} {} A {} {} 0 0 {} {} {} L {} {} A {} {} 0 0 {} {} {} Z",
        minimap_number(ox0),
        minimap_number(oy0),
        minimap_number(outer),
        minimap_number(outer),
        arc.sweep,
        minimap_number(ox1),
        minimap_number(oy1),
        minimap_number(ix1),
        minimap_number(iy1),
        minimap_number(inner),
        minimap_number(inner),
        back,
        minimap_number(ix0),
        minimap_number(iy0)
    )
}

/// Vue's `gizmoFovArcPath`, formatted through the mirror's SVG number helper.
pub fn minimap_3d_fov_arc_path(fraction: f64) -> String {
    minimap_3d_gizmo_arc_path(&MINIMAP_3D_GIZMO_FOV_ARC, fraction)
}

/// Vue's `gizmoFovArcHitPath`: a filled annular sector outside the roll band.
pub fn minimap_3d_fov_arc_hit_path() -> String {
    minimap_3d_gizmo_arc_hit_path(&MINIMAP_3D_GIZMO_FOV_ARC)
}

/// Vue's `gizmoRollArcPath`: from the −180° foot up to `fraction`.
pub fn minimap_3d_roll_arc_path(fraction: f64) -> String {
    minimap_3d_gizmo_arc_path(&MINIMAP_3D_GIZMO_ROLL_ARC, fraction)
}

/// The roll arc's annular-sector pointer target.
pub fn minimap_3d_roll_arc_hit_path() -> String {
    minimap_3d_gizmo_arc_hit_path(&MINIMAP_3D_GIZMO_ROLL_ARC)
}

/// The roll arc's caption (Vue: `t("hikari::minimap3d.roll", "Roll")`).
pub fn minimap_3d_roll_label() -> String {
    t("components.hk.minimap3d.roll", "Roll")
}

/// The decorative SVG inside the accessible `.hk-mm3d-roll` HTML slider —
/// the field-of-view arc's mirror across the ball. Vue: `renderGizmo`'s
/// second arc block.
pub fn minimap_3d_roll_arc_markup(roll_deg: f64, steerable: bool) -> String {
    let fraction = minimap_3d_gizmo_roll_fraction(roll_deg);
    let track = minimap_3d_roll_arc_path(1.0);
    let fill = minimap_3d_roll_arc_path(fraction);
    let (thumb_x, thumb_y) =
        minimap_3d_gizmo_roll_arc_point_on(fraction, MINIMAP_3D_GIZMO_ROLL_ARC_RADIUS);
    let mut svg = format!(
        r#"<svg xmlns="http://www.w3.org/2000/svg" class="hk-mm3d-roll-arc" viewBox="{}" aria-hidden="true"><g transform="{}">"#,
        minimap_3d_gizmo_view_box(),
        minimap_3d_gizmo_centre_transform()
    );
    svg.push_str(&format!(
        r#"<path class="hk-mm3d-roll-track" d="{track}"></path>"#
    ));
    if !fill.is_empty() {
        svg.push_str(&format!(
            r#"<path class="hk-mm3d-roll-fill" d="{fill}"></path>"#
        ));
    }
    if steerable {
        svg.push_str(&format!(
            r#"<path class="hk-mm3d-roll-hit" d="{}"><title>{}</title></path>"#,
            minimap_3d_roll_arc_hit_path(),
            minimap_escape_attr(&minimap_3d_roll_label())
        ));
    }
    svg.push_str(&format!(
        r#"<circle class="hk-mm3d-roll-thumb" cx="{}" cy="{}" r="4.5"></circle></g>"#,
        minimap_number(thumb_x),
        minimap_number(thumb_y)
    ));
    svg.push_str(&format!(
        r#"<text class="hk-mm3d-roll-caption" x="{}" y="{}">{}</text>"#,
        minimap_number(MINIMAP_3D_GIZMO_ROLL_TEXT_X),
        minimap_number(MINIMAP_3D_GIZMO_ROLL_CAPTION_Y),
        minimap_escape_attr(&minimap_3d_roll_label())
    ));
    svg.push_str(&format!(
        r#"<text class="hk-mm3d-roll-value" x="{}" y="{}">{}</text></svg>"#,
        minimap_number(MINIMAP_3D_GIZMO_ROLL_TEXT_X),
        minimap_number(MINIMAP_3D_GIZMO_ROLL_VALUE_Y),
        format_roll_deg(minimap_3d_effective_roll(roll_deg))
    ));
    svg
}

/// The decorative SVG inside the accessible `.hk-mm3d-fov` HTML slider.
pub fn minimap_3d_fov_arc_markup(camera: &Minimap3DCamera, steerable: bool) -> String {
    let fov = minimap_3d_fov_value(camera);
    let fraction = (fov - MINIMAP_3D_GIZMO_FOV_MIN_DEG)
        / (MINIMAP_3D_GIZMO_FOV_MAX_DEG - MINIMAP_3D_GIZMO_FOV_MIN_DEG);
    let track = minimap_3d_fov_arc_path(1.0);
    let fill = minimap_3d_fov_arc_path(fraction);
    let (thumb_x, thumb_y) =
        minimap_3d_gizmo_fov_arc_point_on(fraction, MINIMAP_3D_GIZMO_FOV_ARC_RADIUS);
    let mut svg = format!(
        r#"<svg xmlns="http://www.w3.org/2000/svg" class="hk-mm3d-fov-arc" viewBox="{}" aria-hidden="true"><g transform="{}">"#,
        minimap_3d_gizmo_view_box(),
        minimap_3d_gizmo_centre_transform()
    );
    svg.push_str(&format!(
        r#"<path class="hk-mm3d-fov-track" d="{track}"></path>"#
    ));
    if !fill.is_empty() {
        svg.push_str(&format!(
            r#"<path class="hk-mm3d-fov-fill" d="{fill}"></path>"#
        ));
    }
    if steerable {
        svg.push_str(&format!(
            r#"<path class="hk-mm3d-fov-hit" d="{}"><title>{}</title></path>"#,
            minimap_3d_fov_arc_hit_path(),
            minimap_escape_attr(&minimap_3d_fov_label())
        ));
    }
    svg.push_str(&format!(
        r#"<circle class="hk-mm3d-fov-thumb" cx="{}" cy="{}" r="4.5"></circle></g>"#,
        minimap_number(thumb_x),
        minimap_number(thumb_y)
    ));
    svg.push_str(&format!(
        r#"<text class="hk-mm3d-fov-caption" x="{}" y="{}">{}</text>"#,
        minimap_number(MINIMAP_3D_GIZMO_FOV_TEXT_X),
        minimap_number(MINIMAP_3D_GIZMO_FOV_CAPTION_Y),
        minimap_escape_attr(&minimap_3d_fov_short_label())
    ));
    svg.push_str(&format!(
        r#"<text class="hk-mm3d-fov-value" x="{}" y="{}">{}°</text></svg>"#,
        minimap_number(MINIMAP_3D_GIZMO_FOV_TEXT_X),
        minimap_number(MINIMAP_3D_GIZMO_FOV_VALUE_Y),
        minimap_number(minimap_3d_fov_readout(camera))
    ));
    svg
}

/// The pop's scale captions per mode (`50%` … `250%`, or `-180°` … `180°`).
pub fn minimap_3d_pop_scale_labels(mode: Minimap3DMode) -> (String, String) {
    match mode {
        Minimap3DMode::Map => (
            minimap_format_percent(MINIMAP_3D_MIN_ZOOM_PERCENT),
            minimap_format_percent(MINIMAP_3D_MAX_ZOOM_PERCENT),
        ),
        Minimap3DMode::Gizmo => (
            format_roll_deg(MINIMAP_3D_GIZMO_ROLL_MIN_DEG),
            format_roll_deg(MINIMAP_3D_GIZMO_ROLL_MAX_DEG),
        ),
    }
}

/// The label button's text per mode: the zoom percent, or the roll.
pub fn minimap_3d_label_text(mode: Minimap3DMode, zoom_percent: f64, roll_deg: f64) -> String {
    match mode {
        Minimap3DMode::Map => minimap_format_percent(zoom_percent),
        Minimap3DMode::Gizmo => format_roll_deg(roll_deg),
    }
}

/// The FOV arc's value, clamped to the ladder (Vue: `clampGizmoFov(
/// camera.fov, defaultFov)` — `defaultFov` starts as the board's default
/// lens, 45, before any page write moves it; the mirror has no page).
pub fn minimap_3d_fov_value(camera: &Minimap3DCamera) -> f64 {
    clamp_gizmo_fov(camera.fov, BOARD3D_DEFAULT_FOV)
}

/// The FOV arc's read-out (Vue: `Math.round(fovDeg.value)°`).
pub fn minimap_3d_fov_readout(camera: &Minimap3DCamera) -> f64 {
    minimap_3d_gizmo_js_round(minimap_3d_fov_value(camera))
}

/// The controller's roll arc, expressed as ONE "pending roll" (Vue:
/// `rollPending`): a value written here wins over the props until the host
/// echoes it back, so two keyboard rungs or a press-and-move inside one
/// frame each compose on the previous write.
pub fn minimap_3d_pending_roll() -> Option<f64> {
    MINIMAP_3D_PENDING_ROLL.with(|pending| pending.get().map(|(shown, _)| shown))
}

/// Record the roll the roll arc just asked for.
pub fn minimap_3d_set_pending_roll(roll_deg: Option<f64>) {
    // No base: dropped at the next render (see `minimap_3d_confirm_roll`).
    MINIMAP_3D_PENDING_ROLL.with(|pending| {
        pending.set(roll_deg.map(|shown| (shown, f64::NAN)));
    });
}

/// Vue's `rollDeg` computed: `rollPending ?? gizmoView.rollDeg`.
pub fn minimap_3d_effective_roll(roll_deg: f64) -> f64 {
    minimap_3d_pending_roll().unwrap_or(roll_deg)
}

/// Hold a roll the card just asked for, computed from the `base` prop
/// (Vue: `rollPending.value = …`).
fn minimap_3d_hold_roll(shown: f64, base: f64) {
    MINIMAP_3D_PENDING_ROLL.with(|pending| pending.set(Some((shown, base))));
}

/// The render's half of Vue's `syncGizmo`: a pending write is confirmed —
/// cleared — once the host's `roll_deg` differs from the prop it was
/// computed from. An echo that has not moved keeps it (the host simply has
/// not re-measured yet).
pub fn minimap_3d_confirm_roll(roll_deg: f64) {
    let confirmed = MINIMAP_3D_PENDING_ROLL.with(|pending| {
        match pending.get() {
            // A NaN base (a bare `minimap_3d_set_pending_roll`) never
            // matches: it is dropped at the next render.
            Some((_, base)) => base != roll_deg || base.is_nan(),
            None => false,
        }
    });
    if confirmed {
        minimap_3d_set_pending_roll(None);
    }
}

/// One controller roll write (Vue's `rollBy` tail): a `delta` turns the
/// horizon and the bar's base (`rollShown`) moves with it — read through
/// [`minimap_3d_effective_roll`], so a second write before the frame that
/// confirms the first continues from the first. Returns the roll now shown.
pub fn minimap_3d_commit_roll(roll_deg: f64, delta: f64) -> f64 {
    let shown = clamp_roll_deg(minimap_3d_effective_roll(roll_deg) + delta);
    minimap_3d_hold_roll(shown, roll_deg);
    shown
}

/// The roll arc's absolute pick (Vue's `pickRoll`): the angle named
/// outright, seam side included.
pub fn minimap_3d_pick_roll(target_deg: f64, roll_deg: f64) -> f64 {
    let shown = clamp_roll_deg(target_deg);
    minimap_3d_hold_roll(shown, roll_deg);
    shown
}

// ── models ─────────────────────────────────────────────────────────────

/// A marker kind (Vue: `def.marker?: "dot" | "cube" | "none"`).
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum Minimap3DMarkerKind {
    /// `THREE.SphereGeometry(0.9, 8, 6)` at opacity 0.9 (the default).
    #[default]
    Dot,
    /// `THREE.BoxGeometry(1.6, 1.6, 1.6)`, wireframe at opacity 0.85.
    Cube,
    /// No mesh at all (`markerFor` returns `null`).
    None,
}

impl Minimap3DMarkerKind {
    /// The token Vue's object definitions use.
    pub fn token(self) -> &'static str {
        match self {
            Minimap3DMarkerKind::Dot => "dot",
            Minimap3DMarkerKind::Cube => "cube",
            Minimap3DMarkerKind::None => "none",
        }
    }

    /// Whether a mesh is built for this kind.
    pub fn visible(self) -> bool {
        !matches!(self, Minimap3DMarkerKind::None)
    }
}

/// One entry of the host's object registry (`engine.objects()`): everything
/// Vue reads off a `Board3DObject` definition plus the world position the
/// engine would resolve through `getWorldPosition`.
#[derive(Clone, PartialEq, Debug)]
pub struct Minimap3DMarker {
    /// Registry id (`markerMeshes` key / `userData.mm3dId`).
    pub id: String,
    /// World position (`def.object.getWorldPosition`).
    pub position: [f64; 3],
    /// The object's bounding-sphere radius (`Box3.getBoundingSphere`).
    pub radius: f64,
    /// Which mesh Vue builds (default `Dot`).
    pub kind: Minimap3DMarkerKind,
    /// Marker tint (`def.markerColor`, defaulting to `#7ecbff` when empty).
    pub color: String,
    /// Whether the object participates in the auto-fit (`def.content !== false`).
    pub content: bool,
    /// The host's selection flag for this object. Vue tints a selected marker
    /// in its own draw path; the model carries the fact so the host's marker
    /// layer can do the same (see the header).
    pub selected: bool,
}

impl Minimap3DMarker {
    /// A default marker: sphere, default tint, content, nothing selected.
    pub fn new(id: &str, position: [f64; 3], radius: f64) -> Self {
        Self {
            id: id.to_string(),
            position,
            radius,
            kind: Minimap3DMarkerKind::Dot,
            color: MINIMAP_3D_DEFAULT_MARKER_COLOR.to_string(),
            content: true,
            selected: false,
        }
    }

    /// The resolved tint: Vue's `def.markerColor ?? "#7ecbff"` — an empty
    /// string falls back to the default, an explicit colour wins.
    pub fn resolved_color(&self) -> &str {
        if self.color.is_empty() {
            MINIMAP_3D_DEFAULT_MARKER_COLOR
        } else {
            &self.color
        }
    }

    /// The mesh scale Vue applies (`Math.min(3, Math.max(0.6, r * 0.25))`).
    pub fn scale(&self) -> f64 {
        minimap_3d_marker_scale(self.radius)
    }
}

/// One marker as the host's draw call consumes it: the resolved kind, tint,
/// scale, selection flag and position, with `None`-kind entries dropped.
#[derive(Clone, PartialEq, Debug)]
pub struct Minimap3DMarkerGeometry {
    pub id: String,
    pub position: [f64; 3],
    pub scale: f64,
    pub kind: Minimap3DMarkerKind,
    pub color: String,
    pub selected: bool,
}

/// The host's main camera pose — the fields Vue reads off
/// `engine.camera` + `controls.target` for the minimap's helper geometry.
#[derive(Clone, Copy, PartialEq, Debug)]
pub struct Minimap3DCamera {
    /// `camera.position`.
    pub position: [f64; 3],
    /// `controls.target` (the orbit centre).
    pub target: [f64; 3],
    /// The camera's forward axis (Vue derives it from `camera.quaternion`,
    /// which is a 3D object the host owns — the axis is passed directly).
    pub forward: [f64; 3],
    /// The camera's up axis.
    pub up: [f64; 3],
    /// `camera.fov` (degrees).
    pub fov: f64,
    /// `camera.aspect`.
    pub aspect: f64,
}

impl Default for Minimap3DCamera {
    fn default() -> Self {
        Self {
            position: [0.0, 0.0, 10.0],
            target: [0.0, 0.0, 0.0],
            forward: [0.0, 0.0, -1.0],
            up: [0.0, 1.0, 0.0],
            fov: 45.0,
            aspect: 1.0,
        }
    }
}

/// The view-plane footprint the minimap draws ("查看平面范围"): the quad `dist`
/// in front of the eye plus the four edges back to it.
#[derive(Clone, Copy, PartialEq, Debug)]
pub struct Minimap3DPlane {
    /// The eye (`camera.position`).
    pub eye: [f64; 3],
    /// The quad's centre (`eye + forward * dist`).
    pub center: [f64; 3],
    /// `dist` — the eye→target distance, floored at
    /// [`MINIMAP_3D_TARGET_DISTANCE_FLOOR`].
    pub distance: f64,
    /// Half width (`viewPlaneHalfExtents.…halfW`).
    pub half_w: f64,
    /// Half height.
    pub half_h: f64,
    /// Top-left, top-right, bottom-right, bottom-left (Vue's `planeCorners`).
    pub corners: [[f64; 3]; 4],
}

/// One line segment of the view-plane frame, as `[from, to]`.
pub type Minimap3DSegment = ([f64; 3], [f64; 3]);

// ── the zoom ladder (pure) ─────────────────────────────────────────────

/// Vue's `clampMinimapZoom`: a non-finite percent is 100, everything else is
/// held inside `[50, 250]`.
pub fn minimap_3d_clamp_zoom(percent: f64) -> f64 {
    if !percent.is_finite() {
        return MINIMAP_3D_DEFAULT_ZOOM_PERCENT;
    }
    percent
        .max(MINIMAP_3D_MIN_ZOOM_PERCENT)
        .min(MINIMAP_3D_MAX_ZOOM_PERCENT)
}

/// One ±/wheel rung: `direction` is +1 (in) or -1 (out). `None` when the
/// clamped target does not move (Vue re-assigns the same value, which is not
/// an observable change — the shared helper's contract).
pub fn minimap_3d_step_zoom(percent: f64, direction: i32) -> Option<f64> {
    minimap_step_zoom(
        percent,
        direction,
        MINIMAP_3D_ZOOM_STEP_PERCENT,
        MINIMAP_3D_MIN_ZOOM_PERCENT,
        MINIMAP_3D_MAX_ZOOM_PERCENT,
    )
}

/// Vue's `canStepIn` for the 3D ladder.
pub fn minimap_3d_can_step_in(percent: f64) -> bool {
    minimap_can_step_in(true, percent, MINIMAP_3D_MAX_ZOOM_PERCENT)
}

/// Vue's `canStepOut` for the 3D ladder.
pub fn minimap_3d_can_step_out(percent: f64) -> bool {
    minimap_can_step_out(true, percent, MINIMAP_3D_MIN_ZOOM_PERCENT)
}

/// The root class list: the card's own classes, plus the collapsed modifier
/// when folded (Vue's `v-if` splits two literal class strings).
pub fn minimap_3d_root_classes(collapsed: bool) -> &'static str {
    if collapsed {
        MINIMAP_3D_COLLAPSED_CLASS
    } else {
        MINIMAP_3D_ROOT_CLASS
    }
}

/// The `aria-label` / `title` of one bar child, in this card's i18n
/// namespace. The reset button speaks the shared `zoomToolbar.resetView`
/// ("Reset view") — the same wording the 2D card uses (user ruling
/// 2026-12-21).
pub fn minimap_3d_bar_item_label(item: MinimapBarItem) -> String {
    match item {
        MinimapBarItem::StepOut => t("components.hk.minimap3d.zoomOut", "Zoom out"),
        MinimapBarItem::StepIn => t("components.hk.minimap3d.zoomIn", "Zoom in"),
        MinimapBarItem::Label => t("components.hk.minimap3d.zoomSlider", "Zoom level"),
        MinimapBarItem::Reset => t("components.hk.zoomToolbar.resetView", "Reset view"),
        MinimapBarItem::Collapse => t("components.hk.minimap3d.collapseMap", "Hide minimap"),
        // Only the controller mode has a mode rung; the mode-aware resolver
        // below speaks it (`minimap_3d_bar_item_label_mode`).
        MinimapBarItem::Mode => minimap_3d_mode_label(Minimap3DMode::Map),
    }
}

/// The collapsible glyph's label (Vue: `zoomToolbar.expandMap`).
pub fn minimap_3d_expand_label() -> String {
    t("components.hk.minimap3d.expandMap", "Show minimap")
}

// ── the auto-fit (pure) ────────────────────────────────────────────────

/// Vue's `refit`: start from the orbit distance plus the fit padding, grow to
/// cover every content object (`distance + sphere radius`), floor at 1.
pub fn minimap_3d_fit_radius(orbit_distance: f64, content: &[(f64, f64)]) -> f64 {
    let mut radius = orbit_distance * MINIMAP_3D_FIT_PADDING;
    if !radius.is_finite() {
        radius = MINIMAP_3D_FIT_FLOOR;
    }
    for (distance, sphere_radius) in content {
        if !distance.is_finite() || !sphere_radius.is_finite() {
            continue;
        }
        radius = radius.max(distance + sphere_radius);
    }
    radius.max(MINIMAP_3D_FIT_FLOOR)
}

/// The `(distance, radius)` pairs Vue's `refit` walks: every CONTENT object's
/// distance from the eye plus its bounding-sphere radius.
pub fn minimap_3d_fit_inputs(
    camera_position: [f64; 3],
    markers: &[Minimap3DMarker],
) -> Vec<(f64, f64)> {
    markers
        .iter()
        .filter(|marker| marker.content && marker.radius.is_finite())
        .map(|marker| {
            (
                board3d_v3_length(board3d_v3_sub(marker.position, camera_position)),
                marker.radius,
            )
        })
        .collect()
}

/// The map eye's orbit radius: `max(fitDistance(fit, fov, aspect) * (100 /
/// zoom), 1)` — 100% fits everything, a higher rung pulls the eye closer.
pub fn minimap_3d_orbit_radius(
    fit_radius: f64,
    fov_deg: f64,
    aspect: f64,
    zoom_percent: f64,
) -> f64 {
    let base = board3d_fit_distance(fit_radius, fov_deg, aspect);
    let zoom = minimap_3d_clamp_zoom(zoom_percent);
    (base * (MINIMAP_3D_DEFAULT_ZOOM_PERCENT / zoom)).max(MINIMAP_3D_ORBIT_RADIUS_FLOOR)
}

/// The refit throttle: has [`MINIMAP_3D_REFIT_MS`] elapsed since the last fit?
pub fn minimap_3d_refit_due(now_ms: f64, last_refit_ms: f64) -> bool {
    if !now_ms.is_finite() || !last_refit_ms.is_finite() {
        return true;
    }
    now_ms - last_refit_ms >= MINIMAP_3D_REFIT_MS
}

/// Vue's marker scale: `Math.min(3, Math.max(0.6, radius * 0.25))`.
pub fn minimap_3d_marker_scale(sphere_radius: f64) -> f64 {
    if !sphere_radius.is_finite() {
        return MINIMAP_3D_MARKER_MIN_SCALE;
    }
    (sphere_radius * MINIMAP_3D_MARKER_SCALE_RATIO)
        .max(MINIMAP_3D_MARKER_MIN_SCALE)
        .min(MINIMAP_3D_MARKER_MAX_SCALE)
}

/// The host's draw list: every marker with a mesh, resolved to its kind,
/// tint, scale and selection flag (`marker: "none"` markers are dropped).
pub fn minimap_3d_marker_geometry(markers: &[Minimap3DMarker]) -> Vec<Minimap3DMarkerGeometry> {
    markers
        .iter()
        .filter(|marker| marker.kind.visible())
        .map(|marker| Minimap3DMarkerGeometry {
            id: marker.id.clone(),
            position: marker.position,
            scale: marker.scale(),
            kind: marker.kind,
            color: marker.resolved_color().to_string(),
            selected: marker.selected,
        })
        .collect()
}

// ── the seeding + the view plane (pure) ────────────────────────────────

/// Vue's `!seeded` block: azimuth from the eye→target offset's `(x, z)` and
/// the polar angle from its normalized `y`, clamped off the poles.
/// `offset` is `camera.position - controls.target`.
pub fn minimap_3d_seed_angles(offset: [f64; 3]) -> (f64, f64) {
    // Vue: `theta = Math.atan2(off.x, off.z)` — the azimuth is measured off +Z.
    let theta = offset[0].atan2(offset[2]);
    let length = board3d_v3_length(offset).max(1e-6);
    let ratio = (offset[1] / length).max(-1.0).min(1.0);
    let phi = ratio
        .acos()
        .max(BOARD3D_MINIMAP_MIN_POLAR)
        .min(BOARD3D_MINIMAP_MAX_POLAR);
    (theta, phi)
}

/// The eye→target distance, floored at
/// [`MINIMAP_3D_TARGET_DISTANCE_FLOOR`].
pub fn minimap_3d_camera_distance(camera: &Minimap3DCamera) -> f64 {
    board3d_v3_length(board3d_v3_sub(camera.position, camera.target))
        .max(MINIMAP_3D_TARGET_DISTANCE_FLOOR)
}

/// Vue's `planeCorners`: the four quad corners (top-left, top-right,
/// bottom-right, bottom-left as the camera sees them).
pub fn minimap_3d_plane_corners(
    center: [f64; 3],
    right: [f64; 3],
    up: [f64; 3],
    half_w: f64,
    half_h: f64,
) -> [[f64; 3]; 4] {
    let at = |sr: f64, su: f64| -> [f64; 3] {
        [
            center[0] + right[0] * half_w * sr + up[0] * half_h * su,
            center[1] + right[1] * half_w * sr + up[1] * half_h * su,
            center[2] + right[2] * half_w * sr + up[2] * half_h * su,
        ]
    };
    [at(-1.0, 1.0), at(1.0, 1.0), at(1.0, -1.0), at(-1.0, -1.0)]
}

/// The view-plane footprint: Vue's `dist` / `planeCenter` /
/// `viewPlaneHalfExtents` / `right` / `trueUp` / `planeCorners` block from
/// `updateHelpersAndCamera`, minus the `THREE` objects.
pub fn minimap_3d_view_plane(camera: &Minimap3DCamera) -> Minimap3DPlane {
    let distance = minimap_3d_camera_distance(camera);
    let forward = board3d_v3_normalize_or(camera.forward, [0.0, 0.0, -1.0]);
    let center = [
        camera.position[0] + forward[0] * distance,
        camera.position[1] + forward[1] * distance,
        camera.position[2] + forward[2] * distance,
    ];
    let (half_w, half_h) = board3d_view_plane_half_extents(camera.fov, camera.aspect, distance);
    let right = board3d_v3_normalize_or(
        board3d_v3_cross(forward, board3d_v3_normalize_or(camera.up, [0.0, 1.0, 0.0])),
        [1.0, 0.0, 0.0],
    );
    let true_up = board3d_v3_normalize_or(board3d_v3_cross(right, forward), [0.0, 1.0, 0.0]);
    Minimap3DPlane {
        eye: camera.position,
        center,
        distance,
        half_w,
        half_h,
        corners: minimap_3d_plane_corners(center, right, true_up, half_w, half_h),
    }
}

/// The `LineSegments` position list Vue uploads: four spokes (eye → corner)
/// followed by the four quad edges (corner *i* → corner *i+1*, closing the
/// loop). Eight segments, in that order.
pub fn minimap_3d_plane_frame_segments(plane: &Minimap3DPlane) -> Vec<Minimap3DSegment> {
    let mut segments: Vec<Minimap3DSegment> = Vec::with_capacity(8);
    for corner in plane.corners.iter() {
        segments.push((plane.eye, *corner));
    }
    for index in 0..4 {
        segments.push((plane.corners[index], plane.corners[(index + 1) % 4]));
    }
    segments
}

/// The map eye's world position for a rung: the spherical helper around the
/// MAIN camera (`sphericalPosition(center = camera.position, theta, phi,
/// radius)`), so "dragging reads as walking around the operator's viewpoint".
pub fn minimap_3d_map_eye(camera: &Minimap3DCamera, theta: f64, phi: f64, radius: f64) -> [f64; 3] {
    board3d_spherical_position(camera.position, theta, phi, radius)
}

// ── the orbit drag registry (non-reactive house pattern) ───────────────

thread_local! {
    /// The in-flight orbit: `(card handle, last client x, last client y,
    /// running theta, running phi)`. The angles accumulate here so a host that
    /// does not echo every `on_orbit` back still gets Vue's continuous orbit.
    static MINIMAP_3D_DRAG: Cell<Option<(u64, i32, i32, f64, f64)>> =
        const { Cell::new(None) };
    /// The controller's roll write that no re-measurement has confirmed yet
    /// (Vue: the `rollPending` ref): `(shown, the roll_deg prop it was
    /// computed from)`. The same house pattern as the orbit registry: it is
    /// NOT render state, it is the one fact Vue keeps outside its props so
    /// two rungs in one frame are two rungs. A pending write lives until the
    /// host's echo MOVES off that base — the frame that re-measures the pose
    /// is authoritative again (Vue's `syncGizmo` clearing `rollPending`).
    static MINIMAP_3D_PENDING_ROLL: Cell<Option<(f64, f64)>> = const { Cell::new(None) };
    /// The controller's gesture in flight (Vue: the `Drag` union — `map` and
    /// `orbit` track the last pointer position, `roll` tracks the pointer's
    /// angle around the ball, `press` is a tap on an axis end that has not yet
    /// become a drag).
    static MINIMAP_3D_GIZMO_DRAG: Cell<Option<Minimap3DGizmoDrag>> =
        const { Cell::new(None) };
}

/// Vue's `type Drag` for the controller half (`map` is the existing
/// [`minimap_3d_drag_begin`] registry).
#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Minimap3DGizmoDrag {
    /// A ball drag: the last client position.
    Orbit { last_x: i32, last_y: i32 },
    /// A ring drag: the last pointer angle around the ball, in radians.
    Roll { last_angle: f64 },
    /// The concentric FOV arc's drag (the pointer maps from the ball rect).
    Fov,
    /// The mirrored roll arc's drag (same pointer mapping).
    RollArc,
    /// A tap on an axis end that has not yet become a drag.
    Press {
        axis: u8,
        sign: i8,
        start_x: i32,
        start_y: i32,
    },
}

/// Arm the controller's gesture (Vue: `drag = { … }`).
pub fn minimap_3d_gizmo_drag_begin(drag: Minimap3DGizmoDrag) {
    MINIMAP_3D_GIZMO_DRAG.with(|slot| slot.set(Some(drag)));
}

/// The gesture in flight, if any (Vue: `drag`).
pub fn minimap_3d_gizmo_drag() -> Option<Minimap3DGizmoDrag> {
    MINIMAP_3D_GIZMO_DRAG.with(|slot| slot.get())
}

/// Replace the gesture in flight (Vue's `drag = { kind: "orbit", … }` after a
/// press travels past the click slop).
pub fn minimap_3d_gizmo_drag_set(drag: Option<Minimap3DGizmoDrag>) {
    MINIMAP_3D_GIZMO_DRAG.with(|slot| slot.set(drag));
}

/// End any controller gesture (Vue: `drag = null; dragging.value = false`).
pub fn minimap_3d_gizmo_drag_end() {
    MINIMAP_3D_GIZMO_DRAG.with(|slot| slot.set(None));
}

/// Whether a controller gesture is in flight (the `data-dragging` hook, the
/// controller half).
pub fn minimap_3d_gizmo_is_dragging() -> bool {
    MINIMAP_3D_GIZMO_DRAG.with(|slot| slot.get().is_some())
}

/// Vue's `ballPoint()`: the pointer in BALL units. Without a host-measured
/// [`Minimap3DBallRect`] Vue's own helper would map 1:1 from the client
/// origin — a FAKE hit — so the mirror reports "the ball" instead (see the
/// header delta).
fn minimap_3d_ball_point(
    rect: Option<Minimap3DBallRect>,
    client_x: i32,
    client_y: i32,
) -> Option<(f64, f64)> {
    let rect = rect?;
    Some(minimap_3d_gizmo_ball_point(
        f64::from(client_x),
        f64::from(client_y),
        &rect,
    ))
}

/// Arm the orbit for `surface`, seeding the running angles from the props.
pub fn minimap_3d_drag_begin(
    surface: Option<u64>,
    client_x: i32,
    client_y: i32,
    theta: f64,
    phi: f64,
) {
    let Some(surface) = surface else {
        return;
    };
    MINIMAP_3D_DRAG.with(|drag| drag.set(Some((surface, client_x, client_y, theta, phi))));
}

/// Advance the orbit by this event's pointer delta and return the new
/// `(theta, phi)`. `None` when this surface is not the one dragging.
pub fn minimap_3d_drag_orbit(
    surface: Option<u64>,
    client_x: i32,
    client_y: i32,
) -> Option<(f64, f64)> {
    let surface = surface?;
    MINIMAP_3D_DRAG.with(|drag| match drag.get() {
        Some((owner, last_x, last_y, theta, phi)) if owner == surface => {
            let (theta, phi) = board3d_orbit_delta(
                theta,
                phi,
                f64::from(client_x - last_x),
                f64::from(client_y - last_y),
            );
            drag.set(Some((owner, client_x, client_y, theta, phi)));
            Some((theta, phi))
        }
        _ => None,
    })
}

/// End the orbit (Vue: `onUp` / `onPointercancel`).
pub fn minimap_3d_drag_end() {
    MINIMAP_3D_DRAG.with(|drag| drag.set(None));
}

/// Whether an orbit is in flight (the `data-dragging` hook).
pub fn minimap_3d_is_dragging() -> bool {
    MINIMAP_3D_DRAG.with(|drag| drag.get().is_some())
}

/// Vue's presence-attribute marker (`dragging ? "" : undefined`).
fn minimap_3d_marker_attr(flag: bool) -> Option<&'static str> {
    if flag { Some("") } else { None }
}

/// Vue's `toggleCollapsed(true)` tail for this card: the pop closes
/// (`if (next) sliderOpen.value = false`) and any mid-drag dies (a collapse
/// swaps the element, so no release can reach the new root — the same
/// hardening the 2D card's `toggleCollapsed` documents), then the collapse
/// intent fires. Extracted so the tests can pin the exact emit order.
fn minimap_3d_collapse_intent(
    on_slider_open_change: &Option<EventHandler<bool>>,
    on_collapsed_change: &Option<EventHandler<bool>>,
) {
    if let Some(handler) = on_slider_open_change.as_ref() {
        handler.call(false);
    }
    minimap_3d_drag_end();
    if let Some(handler) = on_collapsed_change.as_ref() {
        handler.call(true);
    }
}

// ── render assembly ────────────────────────────────────────────────────

/// A glyph mounted through `dangerous_inner_html` on its own
/// `style="display:contents"` host (the crate-wide SVG rule).
fn minimap_3d_glyph_host(markup: &str) -> VNode {
    rsx! {
        span {
            style: "display:contents",
            dangerous_inner_html: markup,
        }
    }
}

// ── props ──────────────────────────────────────────────────────────────

#[define_props]
pub struct Minimap3DProps {
    /// The HOST's render canvas (see the header). When `None` the mirror
    /// renders Vue's bare `canvas.hk-minimap3d-canvas` shell instead.
    pub canvas: Option<Element>,

    /// The folded state (Vue: the local `collapsed` ref seeded by
    /// `defaultCollapsed`); controlled here.
    #[default]
    pub collapsed: bool,

    /// Grow the minimize button in the zoom bar (Vue: `collapsible`).
    #[default]
    pub collapsible: bool,

    /// Whether the slider pop is open (Vue's local `sliderOpen`); controlled
    /// here (see the header).
    #[default]
    pub slider_open: bool,

    /// The map ladder's current rung (Vue's local `zoomPercent` ref).
    #[default(MINIMAP_3D_DEFAULT_ZOOM_PERCENT)]
    pub zoom_percent: f64,

    /// The map eye's azimuth on the sphere centred on the main camera
    /// (Vue's local `theta`; seed it with [`minimap_3d_seed_angles`]).
    #[default]
    pub theta: f64,

    /// The map eye's polar angle (Vue's local `phi`, seeded at `1.1`).
    #[default(MINIMAP_3D_DEFAULT_POLAR)]
    pub phi: f64,

    /// Zoom request with an already clamped percent (Vue: the wheel / ± /
    /// slider writes into `zoomPercent`).
    pub on_zoom_to: Option<EventHandler<f64>>,

    /// Orbit request with the running `(theta, phi)` (Vue: the drag mutation).
    pub on_orbit: Option<EventHandler<(f64, f64)>>,

    /// Reset intent (user ruling 2026-12-20: the button is a control in BOTH
    /// modes). Vue's `resetView` reseeds the map eye, lands the ladder on
    /// 100%, closes the pop, levels the horizon and restores the mounted
    /// lens, then calls its host callback. The mirror is controlled, so that
    /// whole camera intent is this one call — the zoom and the pop arrive
    /// through their own channels (see the header).
    pub on_reset: Option<EventHandler<MouseEvent>>,

    /// Collapse intent (Vue's `toggleCollapsed`).
    pub on_collapsed_change: Option<EventHandler<bool>>,

    /// Slider-pop open/close intent (Vue's local `sliderOpen` writes).
    pub on_slider_open_change: Option<EventHandler<bool>>,

    /// Which form the card is in (Vue's local `mode` ref, seeded by
    /// `defaultMode`); controlled here — echo `on_mode_change` back.
    #[default]
    pub mode: Minimap3DMode,

    /// Mode-switch intent with the mode being switched TO (Vue's
    /// `toggleMode`).
    pub on_mode_change: Option<EventHandler<Minimap3DMode>>,

    /// The main camera's pose — the controller draws the ball and the FOV
    /// read-out from it (Vue reads `engine.camera` every frame). `Default`
    /// is the front pose Vue mounts with.
    #[default]
    pub camera: Minimap3DCamera,

    /// Whether the board accepts steering (Vue: `controls.enabled !== false`).
    /// `false` makes the controller a read-out: no gestures, no ring grab
    /// zone, and both the roll and the FOV arc disabled.
    #[default(true)]
    pub steerable: bool,

    /// The horizon roll in degrees, as the bar prints it. The host measures
    /// it per frame with [`minimap_3d_gizmo_roll_deg`] +
    /// [`minimap_3d_gizmo_seam_roll`] and feeds it back (Vue keeps
    /// `rollShown` / `rollPending` internally).
    #[default(0.0)]
    pub roll_deg: f64,

    /// The navigation ball's client rect, so a press maps into ball units
    /// (Vue: `ballRef.getBoundingClientRect()`). Without it a press degrades
    /// to an orbit instead of inventing a hit (header delta).
    pub ball_rect: Option<Minimap3DBallRect>,

    /// A ball drag, in CSS px (Vue: `controls.rotateLeft` / `rotateUp` via
    /// [`minimap_3d_gizmo_orbit_angles`]).
    pub on_steer: Option<EventHandler<(f64, f64)>>,

    /// A ring drag's swept angle in degrees, already wrapped (Vue: `rollBy`).
    pub on_roll: Option<EventHandler<f64>>,

    /// An absolute roll target, already clamped to the ladder (Vue: the roll
    /// arc's `pickRoll`).
    pub on_roll_to: Option<EventHandler<f64>>,

    /// An axis-end tap: `(axis 0|1|2, sign ±1)`. Whether the board can reach
    /// that view is the host's call ([`minimap_3d_gizmo_axis_view`]).
    pub on_axis_view: Option<EventHandler<(u8, i8)>>,

    /// A clamped field-of-view target (Vue: `applyCameraConfig({ fov })`).
    pub on_fov: Option<EventHandler<f64>>,

    /// A wheel dolly request (Vue: `controls.dollyIn` / `dollyOut`).
    pub on_dolly: Option<EventHandler<GizmoDollyRequest>>,

    /// The engine's tween cancel, fired once per press (Vue: `cancelFlight` —
    /// `flyTo(current pose, 0)`).
    pub on_cancel_flight: Option<EventHandler<()>>,
}

/// One round bar button in this card's two modes: the glyph and the label
/// follow Vue's inline ternaries, the classes follow the shared card chrome.
fn minimap_3d_mode_bar_button(
    item: MinimapBarItem,
    mode: Minimap3DMode,
    disabled: bool,
    onclick: EventHandler<MouseEvent>,
) -> VNode {
    let label = minimap_3d_bar_item_label_mode(item, mode);
    let inner = match minimap_3d_bar_item_glyph_mode(item, mode) {
        Some(glyph) => minimap_3d_glyph_host(&minimap_glyph_markup(glyph)),
        None => empty_vnode(),
    };
    rsx! {
        button {
            class: minimap_bar_item_classes(item),
            "type": "button",
            "aria-label": label.clone(),
            title: label,
            disabled: boolean_attr(disabled),
            onclick: move |event: MouseEvent| onclick.call(event),
            {inner}
        }
    }
}

#[component]
pub fn Minimap3D(props: Minimap3DProps) -> Element {
    // ── the folded affordance (a plain button, never a drag surface) ────
    if props.collapsed {
        let label = minimap_3d_expand_label();
        let on_expand = props.on_collapsed_change.clone();
        let glyph = minimap_3d_glyph_host(&minimap_glyph_markup(MinimapGlyph::Map));
        return rsx! {
            button {
                class: minimap_3d_root_classes(true),
                "type": "button",
                "aria-label": label.clone(),
                title: label,
                onclick: move |_event: MouseEvent| {
                    if let Some(handler) = on_expand.as_ref() {
                        handler.call(false);
                    }
                },
                {glyph}
            }
        };
    }

    // ── the card's controlled state (all `Copy`, so handlers snapshot it) ─
    let mode = props.mode;
    let is_gizmo = mode.is_gizmo();
    let steerable = props.steerable;
    // The frame's measurement is authoritative again (Vue's `syncGizmo`
    // clearing `rollPending`), then `rollPending ?? gizmoView.rollDeg`.
    minimap_3d_confirm_roll(props.roll_deg);
    // `roll_prop` is what the host echoed; `roll_deg` is what the bar shows
    // (a pending write included). A new write is held against the PROP: the
    // frame that re-measures is the one whose echo moves off it.
    let roll_prop = props.roll_deg;
    let roll_deg = minimap_3d_effective_roll(roll_prop);
    let zoom_percent = props.zoom_percent;
    let theta = props.theta;
    let phi = props.phi;
    let slider_open = props.slider_open;
    let ball_rect = props.ball_rect;

    // ── the surface above the bar: the map's canvas, or the controller ───
    let surface_node = if is_gizmo {
        // Vue: `gizmoFrame(camera.getWorldDirection(), camera.up)`.
        let frame: GizmoFrame = minimap_3d_gizmo_frame(props.camera.forward, props.camera.up);
        let handles = minimap_3d_gizmo_painted_handles(&frame);
        let ball_markup = minimap_3d_gizmo_ball_markup_with(
            &handles,
            roll_deg,
            steerable,
            props.on_axis_view.is_some(),
        );
        let fov = minimap_3d_fov_value(&props.camera);
        let fov_shown = minimap_3d_fov_readout(&props.camera);
        let fov_arc_markup = minimap_3d_fov_arc_markup(&props.camera, steerable);
        let fov_pointer_down = {
            let on_fov = props.on_fov.clone();
            move |event: PointerEvent| {
                // The descendant marks the press before the card sees it, the
                // same single chrome-arbitration path as the zoom bar.
                minimap_mark_chrome_press();
                if !steerable {
                    return;
                }
                let Some((x, y)) = minimap_3d_ball_point(ball_rect, event.client_x, event.client_y)
                else {
                    return;
                };
                minimap_3d_gizmo_drag_begin(Minimap3DGizmoDrag::Fov);
                if let Some(handler) = on_fov.as_ref() {
                    handler.call(minimap_3d_gizmo_fov_from_point(x, y, fov));
                }
            }
        };
        let fov_key_down = {
            let on_fov = props.on_fov.clone();
            move |event: KeyboardEvent| {
                if !steerable {
                    return;
                }
                let Some(next) = minimap_3d_gizmo_fov_key_value(fov, event.key.as_str()) else {
                    return;
                };
                event.prevent_default();
                event.stop_propagation();
                if let Some(handler) = on_fov.as_ref() {
                    handler.call(next);
                }
            }
        };
        let fov_dragging = matches!(minimap_3d_gizmo_drag(), Some(Minimap3DGizmoDrag::Fov));
        // The roll arc mirrors the FOV arc on the card's inline-start side
        // (user ruling 2026-12-20): the controller's roll is this absolute
        // slider, and the bar's roll triple retired with it.
        let roll_arc_markup = minimap_3d_roll_arc_markup(roll_deg, steerable);
        let roll_shown = minimap_3d_gizmo_js_round(roll_deg);
        let roll_pointer_down = {
            let on_roll_to = props.on_roll_to.clone();
            let on_roll = props.on_roll.clone();
            move |event: PointerEvent| {
                minimap_mark_chrome_press();
                if !steerable {
                    return;
                }
                let Some((x, y)) = minimap_3d_ball_point(ball_rect, event.client_x, event.client_y)
                else {
                    return;
                };
                minimap_3d_gizmo_drag_begin(Minimap3DGizmoDrag::RollArc);
                // Vue's `pickRoll`: the rail names the angle outright.
                let current = minimap_3d_effective_roll(roll_deg);
                let target = minimap_3d_gizmo_roll_from_point(x, y, current);
                if let Some(handler) = on_roll_to.as_ref() {
                    handler.call(clamp_roll_deg(target));
                }
                let delta = minimap_3d_gizmo_roll_delta(current, target);
                if delta != 0.0 {
                    if let Some(handler) = on_roll.as_ref() {
                        handler.call(delta);
                    }
                }
                minimap_3d_pick_roll(target, roll_prop);
            }
        };
        let roll_key_down = {
            let on_roll_to = props.on_roll_to.clone();
            let on_roll = props.on_roll.clone();
            move |event: KeyboardEvent| {
                if !steerable {
                    return;
                }
                let current = minimap_3d_effective_roll(roll_deg);
                let Some(next) = minimap_3d_gizmo_roll_key_value(current, event.key.as_str())
                else {
                    return;
                };
                event.prevent_default();
                event.stop_propagation();
                if let Some(handler) = on_roll_to.as_ref() {
                    handler.call(clamp_roll_deg(next));
                }
                let delta = minimap_3d_gizmo_roll_delta(current, next);
                if delta != 0.0 {
                    if let Some(handler) = on_roll.as_ref() {
                        handler.call(delta);
                    }
                }
                minimap_3d_pick_roll(next, roll_prop);
            }
        };
        let roll_dragging = matches!(minimap_3d_gizmo_drag(), Some(Minimap3DGizmoDrag::RollArc));
        rsx! {
            div {
                class: MINIMAP_3D_GIZMO_ROOT_CLASS,
                // The ball and arc are trusted static markup on the crate's
                // `display:contents` SVG hosts (header's DOM contract).
                span {
                    style: "display:contents",
                    dangerous_inner_html: ball_markup,
                }
                div {
                    class: MINIMAP_3D_FOV_CLASS,
                    role: "slider",
                    tabindex: if steerable { 0 } else { -1 },
                    "aria-orientation": "vertical",
                    "aria-label": minimap_3d_fov_label(),
                    "aria-valuemin": MINIMAP_3D_GIZMO_FOV_MIN_DEG,
                    "aria-valuemax": MINIMAP_3D_GIZMO_FOV_MAX_DEG,
                    "aria-valuenow": fov_shown,
                    "aria-valuetext": format!("{fov_shown}°"),
                    "aria-disabled": if steerable { None } else { Some("true") },
                    "data-dragging": minimap_3d_marker_attr(fov_dragging),
                    onpointerdown: fov_pointer_down,
                    onkeydown: fov_key_down,
                    span {
                        style: "display:contents",
                        dangerous_inner_html: fov_arc_markup,
                    }
                }
                div {
                    class: MINIMAP_3D_ROLL_CLASS,
                    role: "slider",
                    tabindex: if steerable { 0 } else { -1 },
                    "aria-orientation": "vertical",
                    "aria-label": minimap_3d_roll_label(),
                    "aria-valuemin": MINIMAP_3D_GIZMO_ROLL_MIN_DEG,
                    "aria-valuemax": MINIMAP_3D_GIZMO_ROLL_MAX_DEG,
                    "aria-valuenow": roll_shown,
                    "aria-valuetext": format_roll_deg(roll_deg),
                    "aria-disabled": if steerable { None } else { Some("true") },
                    "data-dragging": minimap_3d_marker_attr(roll_dragging),
                    onpointerdown: roll_pointer_down,
                    onkeydown: roll_key_down,
                    span {
                        style: "display:contents",
                        dangerous_inner_html: roll_arc_markup,
                    }
                }
            }
        }
    } else {
        match props.canvas.clone() {
            Some(canvas) => canvas,
            None => rsx! {
                canvas {
                    class: "hk-minimap3d-canvas",
                    width: MINIMAP_3D_MAP_W,
                    height: MINIMAP_3D_MAP_H,
                }
            },
        }
    };

    // ── the bar (three seats, user ruling 2026-12-20: controls start seat
    //    [reset, mode, collapse?] → label (map) → zoom end seat [out, in]
    //    (map); the controller keeps the start seat only and its roll
    //    triple retired with the roll arc) ──────────────────────────────
    let step_out_handler = {
        let on_zoom_to = props.on_zoom_to.clone();
        move |_event: MouseEvent| {
            if let Some(percent) = minimap_3d_step_zoom(zoom_percent, -1) {
                if let Some(handler) = on_zoom_to.as_ref() {
                    handler.call(minimap_3d_clamp_zoom(percent));
                }
            }
        }
    };
    let step_in_handler = {
        let on_zoom_to = props.on_zoom_to.clone();
        move |_event: MouseEvent| {
            if let Some(percent) = minimap_3d_step_zoom(zoom_percent, 1) {
                if let Some(handler) = on_zoom_to.as_ref() {
                    handler.call(minimap_3d_clamp_zoom(percent));
                }
            }
        }
    };
    let reset_handler = {
        let on_reset = props.on_reset.clone();
        let on_zoom_to = props.on_zoom_to.clone();
        let on_slider_open_change = props.on_slider_open_change.clone();
        move |event: MouseEvent| {
            // Vue's `resetView` (user ruling 2026-12-20 — the reset is in
            // BOTH modes): land the ladder on 100%, dismiss the pop, then
            // hand the camera reset to the host (the call order below). Vue
            // also levels the horizon and restores the mounted lens in
            // place; the mirror is controlled, so `on_reset` is that whole
            // intent.
            if let Some(handler) = on_zoom_to.as_ref() {
                handler.call(MINIMAP_3D_DEFAULT_ZOOM_PERCENT);
            }
            if let Some(handler) = on_slider_open_change.as_ref() {
                handler.call(false);
            }
            if let Some(handler) = on_reset.as_ref() {
                handler.call(event);
            }
        }
    };
    let mode_handler = {
        let on_mode_change = props.on_mode_change.clone();
        let on_slider_open_change = props.on_slider_open_change.clone();
        move |_event: MouseEvent| {
            // Vue's `toggleMode`: the pop and any in-flight gesture belong to
            // the mode being left, so they go first.
            minimap_3d_gizmo_drag_end();
            minimap_3d_set_pending_roll(None);
            if let Some(handler) = on_slider_open_change.as_ref() {
                handler.call(false);
            }
            if let Some(handler) = on_mode_change.as_ref() {
                handler.call(mode.toggled());
            }
        }
    };
    let collapse_handler = {
        let collapse_slider = props.on_slider_open_change.clone();
        let collapse_collapsed = props.on_collapsed_change.clone();
        move |_event: MouseEvent| {
            // Vue: `toggleCollapsed(true)` also dismisses the pop (and any
            // mid-drag dies with the swapped element).
            minimap_3d_collapse_intent(&collapse_slider, &collapse_collapsed);
            minimap_3d_gizmo_drag_end();
            minimap_3d_set_pending_roll(None);
        }
    };
    let label_handler = {
        let on_slider_open_change = props.on_slider_open_change.clone();
        move |_event: MouseEvent| {
            if let Some(handler) = on_slider_open_change.as_ref() {
                handler.call(!slider_open);
            }
        }
    };

    let label_text = minimap_3d_label_text(mode, zoom_percent, roll_deg);
    let label_title = minimap_3d_bar_item_label_mode(MinimapBarItem::Label, mode);
    let aria_expanded = if slider_open {
        "true".to_string()
    } else {
        "false".to_string()
    };
    let label_node = rsx! {
        button {
            class: minimap_bar_item_classes(MinimapBarItem::Label),
            "type": "button",
            "aria-haspopup": "dialog",
            "aria-expanded": aria_expanded,
            title: label_title.clone(),
            onclick: label_handler,
            "{label_text}"
        }
    };

    // The bar's three seats (user ruling 2026-12-21): the reset first with
    // the mode toggle beside it at the inline-start edge, the map's
    // [− percent +] cluster centred (map mode only), and the collapse (hide)
    // toggle at the inline-end edge — both modes.
    let mut start_nodes: Vec<VNode> = Vec::with_capacity(2);
    for item in minimap_3d_bar_start() {
        let disabled = minimap_3d_bar_item_disabled(item, mode, steerable, zoom_percent, roll_deg);
        let node = match item {
            MinimapBarItem::Reset => minimap_3d_mode_bar_button(
                item,
                mode,
                disabled,
                EventHandler::new(reset_handler.clone()),
            ),
            MinimapBarItem::Mode => minimap_3d_mode_bar_button(
                item,
                mode,
                disabled,
                EventHandler::new(mode_handler.clone()),
            ),
            _ => continue,
        };
        start_nodes.push(node);
    }
    let mut center_nodes: Vec<VNode> = Vec::with_capacity(3);
    for item in minimap_3d_bar_center() {
        let node = match item {
            MinimapBarItem::Label => label_node.clone(),
            MinimapBarItem::StepOut => {
                let disabled =
                    minimap_3d_bar_item_disabled(item, mode, steerable, zoom_percent, roll_deg);
                minimap_3d_mode_bar_button(
                    item,
                    mode,
                    disabled,
                    EventHandler::new(step_out_handler.clone()),
                )
            }
            MinimapBarItem::StepIn => {
                let disabled =
                    minimap_3d_bar_item_disabled(item, mode, steerable, zoom_percent, roll_deg);
                minimap_3d_mode_bar_button(
                    item,
                    mode,
                    disabled,
                    EventHandler::new(step_in_handler.clone()),
                )
            }
            _ => continue,
        };
        center_nodes.push(node);
    }
    let center_seat: VNode = if is_gizmo {
        empty_vnode()
    } else {
        rsx! {
            div {
                class: "hk-mm-bar-center",
                {VNode::Fragment(center_nodes)}
            }
        }
    };
    let mut end_nodes: Vec<VNode> = Vec::with_capacity(1);
    for item in minimap_3d_bar_end(props.collapsible) {
        let disabled = minimap_3d_bar_item_disabled(item, mode, steerable, zoom_percent, roll_deg);
        let node = match item {
            MinimapBarItem::Collapse => minimap_3d_mode_bar_button(
                item,
                mode,
                disabled,
                EventHandler::new(collapse_handler.clone()),
            ),
            _ => continue,
        };
        end_nodes.push(node);
    }
    let bar_node = rsx! {
        div {
            class: "hk-mm-zoom-bar",
            // The mark is set before the card's own press handler runs.
            onpointerdown: move |_event: PointerEvent| minimap_mark_chrome_press(),
            div {
                class: "hk-mm-bar-start",
                {VNode::Fragment(start_nodes)}
            }
            {center_seat}
            div {
                class: "hk-mm-bar-end",
                {VNode::Fragment(end_nodes)}
            }
        }
    };

    // ── the slider pop (the map's zoom ladder) ──────────────────────────
    // The controller's pop retired with its label button: the roll arc IS
    // the roll's slider now (user ruling 2026-12-20).
    let pop_node = if slider_open && !is_gizmo {
        let (min_label, max_label) = minimap_3d_pop_scale_labels(mode);
        let slider_node = {
            let on_zoom_to = props.on_zoom_to.clone();
            let on_input = EventHandler::new(move |value: f64| {
                if let Some(handler) = on_zoom_to.as_ref() {
                    handler.call(minimap_3d_clamp_zoom(value));
                }
            });
            let format_value = Callback::new(minimap_format_percent);
            rsx! {
                Slider {
                    value: minimap_3d_clamp_zoom(zoom_percent),
                    min: MINIMAP_3D_MIN_ZOOM_PERCENT,
                    max: MINIMAP_3D_MAX_ZOOM_PERCENT,
                    step: MINIMAP_3D_ZOOM_STEP_PERCENT,
                    size: SliderSize::Sm,
                    aria_label: Some(label_title.clone()),
                    format_value: Some(format_value),
                    on_input: Some(on_input),
                }
            }
        };
        rsx! {
            div {
                class: "hk-mm-zoom-pop",
                // Same chrome mark as the bar, on the same pointer channel.
                onpointerdown: move |_event: PointerEvent| minimap_mark_chrome_press(),
                {slider_node}
                div {
                    class: "hk-mm-zoom-pop-scale",
                    "aria-hidden": "true",
                    span { "{min_label}" }
                    span { "{max_label}" }
                }
            }
        }
    } else {
        empty_vnode()
    };

    // ── gestures ────────────────────────────────────────────────────────
    let pointer_down = {
        let on_orbit = props.on_orbit.clone();
        let on_slider_open_change = props.on_slider_open_change.clone();
        let on_steer = props.on_steer.clone();
        let on_roll = props.on_roll.clone();
        let on_cancel_flight = props.on_cancel_flight.clone();
        move |event: PointerEvent| {
            // A press in the zoom chrome leaves everything alone (Vue's
            // `closest(".hk-mm-zoom-bar")` guard, shared with the 2D card).
            if minimap_take_chrome_press() {
                return;
            }
            if slider_open {
                if let Some(handler) = on_slider_open_change.as_ref() {
                    handler.call(false);
                }
            }
            if !is_gizmo {
                event.stop_propagation();
                event.prevent_default();
                minimap_3d_drag_begin(
                    event.current_target,
                    event.client_x,
                    event.client_y,
                    theta,
                    phi,
                );
                return;
            }
            // A controller on a non-interactive board is a read-out only —
            // no gesture is armed and no flight is cancelled.
            if !steerable {
                event.prevent_default();
                return;
            }
            event.stop_propagation();
            event.prevent_default();
            // Vue's `cancelFlight()` — once per press, before the hit test.
            if let Some(handler) = on_cancel_flight.as_ref() {
                handler.call(());
            }
            let point = minimap_3d_ball_point(ball_rect, event.client_x, event.client_y);
            let hit = match point {
                Some((x, y)) => {
                    let frame = minimap_3d_gizmo_frame(props.camera.forward, props.camera.up);
                    let handles = minimap_3d_gizmo_painted_handles(&frame);
                    minimap_3d_gizmo_hit_test(x, y, &handles)
                }
                // No measurement ⇒ no hit to invent (header delta).
                None => GizmoHit::Ball,
            };
            let drag = match hit {
                GizmoHit::Handle(index) => {
                    let frame = minimap_3d_gizmo_frame(props.camera.forward, props.camera.up);
                    let handles = minimap_3d_gizmo_painted_handles(&frame);
                    let handle = handles.get(index).copied().unwrap_or(GizmoHandle {
                        axis: 0,
                        sign: 1,
                        x: 0.0,
                        y: 0.0,
                        depth: 0.0,
                    });
                    Minimap3DGizmoDrag::Press {
                        axis: handle.axis,
                        sign: handle.sign,
                        start_x: event.client_x,
                        start_y: event.client_y,
                    }
                }
                GizmoHit::Ring => {
                    let (x, y) = point.unwrap_or((0.0, 0.0));
                    Minimap3DGizmoDrag::Roll {
                        last_angle: y.atan2(x),
                    }
                }
                GizmoHit::Ball => Minimap3DGizmoDrag::Orbit {
                    last_x: event.client_x,
                    last_y: event.client_y,
                },
            };
            minimap_3d_gizmo_drag_begin(drag);
            let _ = (&on_steer, &on_roll);
        }
    };
    let pointer_move = {
        let on_orbit = props.on_orbit.clone();
        let on_steer = props.on_steer.clone();
        let on_roll = props.on_roll.clone();
        let on_roll_to = props.on_roll_to.clone();
        let on_fov = props.on_fov.clone();
        move |event: PointerEvent| {
            // No implicit capture (no `setPointerCapture` in 0.6.x): a press
            // released outside the card never delivered its pointerup — an
            // armed drag must not orbit on a bare hover.
            if event.buttons == 0 {
                minimap_3d_drag_end();
                minimap_3d_gizmo_drag_end();
                return;
            }
            if !is_gizmo {
                let Some((next_theta, next_phi)) =
                    minimap_3d_drag_orbit(event.current_target, event.client_x, event.client_y)
                else {
                    return;
                };
                event.stop_propagation();
                if let Some(handler) = on_orbit.as_ref() {
                    handler.call((next_theta, next_phi));
                }
                return;
            }
            let Some(drag) = minimap_3d_gizmo_drag() else {
                return;
            };
            event.stop_propagation();
            match drag {
                Minimap3DGizmoDrag::Orbit { last_x, last_y } => {
                    let dx = f64::from(event.client_x - last_x);
                    let dy = f64::from(event.client_y - last_y);
                    minimap_3d_gizmo_drag_set(Some(Minimap3DGizmoDrag::Orbit {
                        last_x: event.client_x,
                        last_y: event.client_y,
                    }));
                    if let Some(handler) = on_steer.as_ref() {
                        handler.call((dx, dy));
                    }
                }
                Minimap3DGizmoDrag::Roll { last_angle } => {
                    // SVG angles grow clockwise on screen — the marker's own
                    // direction — so the swept angle is the roll, wrapped
                    // across the ±π seam.
                    let Some((x, y)) =
                        minimap_3d_ball_point(ball_rect, event.client_x, event.client_y)
                    else {
                        return;
                    };
                    let angle = y.atan2(x);
                    let swept = wrap_roll_deg((angle - last_angle) * 180.0 / std::f64::consts::PI);
                    minimap_3d_gizmo_drag_set(Some(Minimap3DGizmoDrag::Roll { last_angle: angle }));
                    if swept != 0.0 {
                        if let Some(handler) = on_roll.as_ref() {
                            handler.call(swept);
                        }
                        minimap_3d_commit_roll(roll_prop, swept);
                    }
                }
                Minimap3DGizmoDrag::Fov => {
                    let Some((x, y)) =
                        minimap_3d_ball_point(ball_rect, event.client_x, event.client_y)
                    else {
                        return;
                    };
                    if let Some(handler) = on_fov.as_ref() {
                        let current = minimap_3d_fov_value(&props.camera);
                        handler.call(minimap_3d_gizmo_fov_from_point(x, y, current));
                    }
                }
                Minimap3DGizmoDrag::RollArc => {
                    // The roll rail is an ABSOLUTE slider (Vue:
                    // `pickRoll(gizmoRollFromPoint(…))`): every move names the
                    // angle outright, seam side included.
                    let Some((x, y)) =
                        minimap_3d_ball_point(ball_rect, event.client_x, event.client_y)
                    else {
                        return;
                    };
                    let current = minimap_3d_effective_roll(roll_prop);
                    let target = minimap_3d_gizmo_roll_from_point(x, y, current);
                    if let Some(handler) = on_roll_to.as_ref() {
                        handler.call(clamp_roll_deg(target));
                    }
                    let delta = minimap_3d_gizmo_roll_delta(current, target);
                    if delta != 0.0 {
                        if let Some(handler) = on_roll.as_ref() {
                            handler.call(delta);
                        }
                    }
                    minimap_3d_pick_roll(target, roll_prop);
                }
                Minimap3DGizmoDrag::Press {
                    start_x, start_y, ..
                } => {
                    // A tap that travelled past the slop is a drag, not a
                    // snap — and the travel beyond the slop already orbits, so
                    // nothing is swallowed.
                    let dx = f64::from(event.client_x - start_x);
                    let dy = f64::from(event.client_y - start_y);
                    if dx.abs() + dy.abs() > MINIMAP_3D_CLICK_SLOP_PX {
                        let over_x =
                            dx - dx.clamp(-MINIMAP_3D_CLICK_SLOP_PX, MINIMAP_3D_CLICK_SLOP_PX);
                        let over_y =
                            dy - dy.clamp(-MINIMAP_3D_CLICK_SLOP_PX, MINIMAP_3D_CLICK_SLOP_PX);
                        minimap_3d_gizmo_drag_set(Some(Minimap3DGizmoDrag::Orbit {
                            last_x: event.client_x,
                            last_y: event.client_y,
                        }));
                        if let Some(handler) = on_steer.as_ref() {
                            handler.call((over_x, over_y));
                        }
                    }
                }
            }
        }
    };
    let pointer_up = {
        let on_axis_view = props.on_axis_view.clone();
        move |event: PointerEvent| {
            if !is_gizmo {
                minimap_3d_drag_end();
                return;
            }
            // Vue's `onUp` returns early when nothing is in flight: a bare
            // release on the card is nobody's gesture.
            let Some(held) = minimap_3d_gizmo_drag() else {
                return;
            };
            minimap_3d_gizmo_drag_end();
            event.stop_propagation();
            if let Minimap3DGizmoDrag::Press { axis, sign, .. } = held {
                if steerable {
                    if let Some(handler) = on_axis_view.as_ref() {
                        handler.call((axis, sign));
                    }
                }
            }
        }
    };
    // The wheel arrives typed, with real deltas. In `map` mode this card does
    // not step its ladder on it — keeping the gesture from reaching the board
    // underneath is the whole job of the binding. In `gizmo` mode (and only
    // while steerable) it is the controller's dolly.
    let wheel_handler = {
        let on_dolly = props.on_dolly.clone();
        let on_cancel_flight = props.on_cancel_flight.clone();
        move |event: WheelEvent| {
            event.stop_propagation();
            event.prevent_default();
            if !is_gizmo || !steerable {
                return;
            }
            let Some(request) = minimap_3d_gizmo_dolly_request(event.delta_y, event.delta_mode)
            else {
                return;
            };
            if let Some(handler) = on_cancel_flight.as_ref() {
                handler.call(());
            }
            if let Some(handler) = on_dolly.as_ref() {
                handler.call(request);
            }
        }
    };

    // The card IS the drag surface and the release root (the pointer family —
    // see the header's pointer delta): pointerdown arms, pointermove orbits,
    // pointerup ends, the `pointercancel` channel aborts (typed payload, the
    // handler reads none of it), and a mouseleave with the button already up
    // catches the outside release (a hover read, so it stays on the mouse
    // family).
    let dragging = if is_gizmo {
        minimap_3d_gizmo_is_dragging()
    } else {
        minimap_3d_is_dragging()
    };
    let card = VElement::new("div")
        .class(minimap_3d_root_classes(false))
        .attr("data-minimap-mode", mode.token())
        .attr("data-dragging", minimap_3d_marker_attr(dragging))
        .on_pointerdown(pointer_down)
        .on_pointermove(pointer_move)
        .on_pointerup(pointer_up)
        .on_event("pointercancel", move |_event: Box<dyn EventData>| {
            minimap_3d_drag_end();
            minimap_3d_gizmo_drag_end();
        })
        .on_wheel(wheel_handler)
        .on_mouseleave(move |event: MouseEvent| {
            if event.buttons == 0 {
                minimap_3d_drag_end();
                minimap_3d_gizmo_drag_end();
            }
        })
        .child(surface_node)
        .child(bar_node)
        .child(pop_node);
    VNode::Element(Box::new(card))
}

impl StyledComponent for Minimap3DComponent {
    fn styles() -> &'static str {
        // This card's own sheet. The shared chrome (`.hk-minimap`,
        // `.hk-mm-*`) lives in `scene::minimap`'s sheet, exactly as the Vue
        // component imports HkMinimap.scss alongside HkMinimap3D.scss.
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkMinimap3D.scss", no_hash }.0
    }

    fn name() -> &'static str {
        "minimap-3d"
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::scene::board_3d::board3d_minimap_classes;
    use crate::scene::minimap::MinimapComponent;

    fn approx(actual: f64, expected: f64) {
        assert!(
            (actual - expected).abs() < 1e-9,
            "expected {expected}, got {actual}"
        );
    }

    fn marker(id: &str, position: [f64; 3], radius: f64) -> Minimap3DMarker {
        Minimap3DMarker::new(id, position, radius)
    }

    #[test]
    fn minimap_3d_defaults_match_the_vue_props() {
        let props = Minimap3DProps::default();
        assert!(props.canvas.is_none());
        // Vue: `collapsible` / `defaultCollapsed` both default to false.
        assert!(!props.collapsed);
        assert!(!props.collapsible);
        assert!(!props.slider_open);
        assert_eq!(props.zoom_percent, 100.0);
        assert_eq!(props.theta, 0.0);
        // Vue: `let phi = 1.1`.
        assert_eq!(props.phi, 1.1);
        assert!(props.on_zoom_to.is_none());
        assert!(props.on_orbit.is_none());
        assert!(props.on_reset.is_none());
        assert!(props.on_collapsed_change.is_none());
        assert!(props.on_slider_open_change.is_none());
        // Vue's `const MAP_W / MAP_H / REFIT_MS` — the card is a 200×110
        // surface in BOTH modes, so the canvas the mirror shells out is the
        // same width the controller's viewBox uses.
        assert_eq!(MINIMAP_3D_MAP_W, 200);
        assert_eq!(MINIMAP_3D_MAP_H, 110);
        assert_eq!(MINIMAP_3D_REFIT_MS, 300.0);
        // scene3d.ts's ladder.
        assert_eq!(MINIMAP_3D_ZOOM_STEP_PERCENT, 15.0);
        assert_eq!(MINIMAP_3D_MIN_ZOOM_PERCENT, 50.0);
        assert_eq!(MINIMAP_3D_MAX_ZOOM_PERCENT, 250.0);
    }

    #[test]
    fn minimap_3d_class_names_match_the_vue_roots() {
        // Vue: two literal class strings (card / collapsed).
        assert_eq!(minimap_3d_root_classes(false), "hk-minimap hk-minimap3d");
        assert_eq!(
            minimap_3d_root_classes(true),
            "hk-minimap hk-minimap3d hk-minimap--collapsed"
        );
        // Drift guard: the board's dock helper speaks the same strings.
        assert_eq!(
            minimap_3d_root_classes(false),
            board3d_minimap_classes(false)
        );
        assert_eq!(minimap_3d_root_classes(true), board3d_minimap_classes(true));
        // The bar chrome is the shared card family.
        assert_eq!(
            minimap_bar_item_classes(MinimapBarItem::StepOut),
            "hk-mm-zoom-btn"
        );
        assert_eq!(
            minimap_bar_item_classes(MinimapBarItem::Reset),
            "hk-mm-zoom-btn hk-mm-zoom-reset-btn"
        );
        // The 3D reset button speaks the board's wording, not the 2D's.
        assert_eq!(
            minimap_3d_bar_item_label(MinimapBarItem::Reset),
            "Reset view"
        );
        assert_eq!(
            minimap_3d_bar_item_label(MinimapBarItem::StepOut),
            "Zoom out"
        );
        assert_eq!(minimap_3d_bar_item_label(MinimapBarItem::StepIn), "Zoom in");
        assert_eq!(
            minimap_3d_bar_item_label(MinimapBarItem::Collapse),
            "Hide minimap"
        );
        assert_eq!(minimap_3d_expand_label(), "Show minimap");
    }

    #[test]
    fn minimap_3d_zoom_ladder_runs_50_to_250_in_15_rungs() {
        // clampMinimapZoom: non-finite → 100, otherwise held in [50, 250].
        assert_eq!(minimap_3d_clamp_zoom(100.0), 100.0);
        assert_eq!(minimap_3d_clamp_zoom(10.0), 50.0);
        assert_eq!(minimap_3d_clamp_zoom(400.0), 250.0);
        assert_eq!(minimap_3d_clamp_zoom(f64::NAN), 100.0);
        assert_eq!(minimap_3d_clamp_zoom(f64::INFINITY), 100.0);

        // ±15 rungs, clamped like Vue's `clampMinimapZoom(percent ± 15)`.
        assert_eq!(minimap_3d_step_zoom(100.0, 1), Some(115.0));
        assert_eq!(minimap_3d_step_zoom(100.0, -1), Some(85.0));
        assert_eq!(minimap_3d_step_zoom(245.0, 1), Some(250.0));
        assert_eq!(minimap_3d_step_zoom(55.0, -1), Some(50.0));
        // At the bounds the rung does not move ⇒ no request at all.
        assert_eq!(minimap_3d_step_zoom(250.0, 1), None);
        assert_eq!(minimap_3d_step_zoom(50.0, -1), None);
        assert_eq!(minimap_3d_step_zoom(100.0, 0), None);

        // The endpoint guards match, with the shared 1e-9 slack.
        assert!(minimap_3d_can_step_in(249.0));
        assert!(!minimap_3d_can_step_in(250.0));
        assert!(minimap_3d_can_step_out(51.0));
        assert!(!minimap_3d_can_step_out(50.0));
    }

    #[test]
    fn minimap_3d_auto_fit_and_orbit_radius_follow_the_vue_math() {
        // `refit`: orbit distance × 1.05, grown by content, floored at 1.
        approx(minimap_3d_fit_radius(10.0, &[]), 10.5);
        approx(minimap_3d_fit_radius(10.0, &[(20.0, 2.0)]), 22.0);
        approx(minimap_3d_fit_radius(0.0, &[]), 1.0);
        // Non-finite input never poisons the radius.
        approx(minimap_3d_fit_radius(10.0, &[(f64::NAN, 1.0)]), 10.5);

        // `fitInputs`: content markers only, distance + radius.
        let markers = vec![
            marker("a", [0.0, 0.0, 4.0], 1.0),
            Minimap3DMarker {
                content: false,
                ..marker("b", [0.0, 0.0, 100.0], 9.0)
            },
            marker("c", [3.0, 4.0, 0.0], 0.5),
        ];
        let inputs = minimap_3d_fit_inputs([0.0, 0.0, 0.0], &markers);
        assert_eq!(inputs.len(), 2, "the non-content marker is skipped");
        approx(inputs[0].0, 4.0);
        approx(inputs[0].1, 1.0);
        approx(inputs[1].0, 5.0);

        // The eye's orbit radius: 100% fits everything, higher pulls closer.
        let base = minimap_3d_orbit_radius(10.0, MINIMAP_3D_MAP_FOV, 200.0 / 110.0, 100.0);
        approx(
            base,
            board3d_fit_distance(10.0, MINIMAP_3D_MAP_FOV, 200.0 / 110.0),
        );
        let closer = minimap_3d_orbit_radius(10.0, MINIMAP_3D_MAP_FOV, 200.0 / 110.0, 250.0);
        assert!(closer < base, "a higher rung pulls the eye closer");
        approx(closer * 2.5, base);
        // The floor keeps a degenerate fit off the target.
        approx(
            minimap_3d_orbit_radius(0.0, MINIMAP_3D_MAP_FOV, 1.0, 100.0),
            1.0,
        );
        // A wild zoom percent is clamped first.
        approx(
            minimap_3d_orbit_radius(10.0, MINIMAP_3D_MAP_FOV, 1.0, 1e9),
            minimap_3d_orbit_radius(10.0, MINIMAP_3D_MAP_FOV, 1.0, 250.0),
        );

        // The 300 ms refit window.
        assert!(!minimap_3d_refit_due(299.0, 0.0));
        assert!(minimap_3d_refit_due(300.0, 0.0));
        assert!(minimap_3d_refit_due(1000.0, 700.0));
        assert!(minimap_3d_refit_due(f64::NAN, 0.0));
    }

    #[test]
    fn minimap_3d_marker_models_resolve_kind_colour_and_scale() {
        // The scale clamp: radius × 0.25 inside [0.6, 3].
        approx(minimap_3d_marker_scale(10.0), 2.5);
        approx(minimap_3d_marker_scale(100.0), 3.0);
        approx(minimap_3d_marker_scale(0.1), 0.6);
        approx(minimap_3d_marker_scale(f64::NAN), 0.6);

        // Kinds: dot / cube are drawn, none is dropped.
        assert_eq!(Minimap3DMarkerKind::Dot.token(), "dot");
        assert_eq!(Minimap3DMarkerKind::Cube.token(), "cube");
        assert_eq!(Minimap3DMarkerKind::None.token(), "none");
        assert!(Minimap3DMarkerKind::Dot.visible());
        assert!(!Minimap3DMarkerKind::None.visible());

        let mut blank = marker("blank", [0.0, 0.0, 0.0], 2.0);
        blank.color = String::new();
        assert_eq!(blank.resolved_color(), MINIMAP_3D_DEFAULT_MARKER_COLOR);
        let tinted = Minimap3DMarker {
            color: "#ff0000".to_string(),
            ..marker("tinted", [1.0, 0.0, 0.0], 2.0)
        };
        assert_eq!(tinted.resolved_color(), "#ff0000");

        // The host's draw list: kind None dropped, scale + selection carried.
        let drawn = minimap_3d_marker_geometry(&[
            marker("a", [0.0, 0.0, 0.0], 2.0),
            Minimap3DMarker {
                kind: Minimap3DMarkerKind::None,
                ..marker("hidden", [0.0, 0.0, 0.0], 2.0)
            },
            Minimap3DMarker {
                kind: Minimap3DMarkerKind::Cube,
                selected: true,
                ..marker("picked", [1.0, 2.0, 3.0], 4.0)
            },
        ]);
        assert_eq!(drawn.len(), 2);
        assert_eq!(drawn[0].kind, Minimap3DMarkerKind::Dot);
        approx(drawn[0].scale, 0.6);
        assert!(!drawn[0].selected);
        assert_eq!(drawn[1].id, "picked");
        assert_eq!(drawn[1].kind, Minimap3DMarkerKind::Cube);
        assert_eq!(drawn[1].position, [1.0, 2.0, 3.0]);
        assert!(drawn[1].selected, "the host's selection rides the model");
        approx(drawn[1].scale, 1.0);
    }

    #[test]
    fn minimap_3d_seed_angles_match_the_vue_seeding_block() {
        // Vue: theta = atan2(off.x, off.z), phi = acos(clamp(off.y / |off|)).
        let (theta, phi) = minimap_3d_seed_angles([0.0, 0.0, 10.0]);
        approx(theta, 0.0);
        approx(phi, std::f64::consts::FRAC_PI_2);

        // Straight up / down clamps off the poles (0.12 … π - 0.12).
        let (_, up) = minimap_3d_seed_angles([0.0, 10.0, 0.0]);
        approx(up, BOARD3D_MINIMAP_MIN_POLAR);
        let (_, down) = minimap_3d_seed_angles([0.0, -10.0, 0.0]);
        approx(down, BOARD3D_MINIMAP_MAX_POLAR);

        // A quarter turn on +X.
        let (theta, phi) = minimap_3d_seed_angles([10.0, 0.0, 0.0]);
        approx(theta, std::f64::consts::FRAC_PI_2);
        approx(phi, std::f64::consts::FRAC_PI_2);

        // A degenerate offset never divides by zero.
        let (_, phi) = minimap_3d_seed_angles([0.0, 0.0, 0.0]);
        assert!(phi.is_finite());
    }

    #[test]
    fn minimap_3d_view_plane_and_frame_follow_the_vue_helpers() {
        let camera = Minimap3DCamera {
            position: [0.0, 0.0, 10.0],
            target: [0.0, 0.0, 0.0],
            forward: [0.0, 0.0, -1.0],
            up: [0.0, 1.0, 0.0],
            fov: 90.0,
            aspect: 1.0,
        };
        let plane = minimap_3d_view_plane(&camera);
        approx(plane.distance, 10.0);
        // Forward is -Z, so the quad sits at z = 0 (the target).
        assert_eq!(plane.center, [0.0, 0.0, 0.0]);
        // 90° vfov, aspect 1 ⇒ halfH = tan(45°) * 10 = 10.
        approx(plane.half_h, 10.0);
        approx(plane.half_w, 10.0);
        // Corners: top-left, top-right, bottom-right, bottom-left.
        approx(plane.corners[0][0], -10.0);
        approx(plane.corners[0][1], 10.0);
        approx(plane.corners[1][0], 10.0);
        approx(plane.corners[1][1], 10.0);
        approx(plane.corners[2][1], -10.0);
        approx(plane.corners[3][0], -10.0);

        // Eight segments: four spokes to the eye, then the quad edges.
        let segments = minimap_3d_plane_frame_segments(&plane);
        assert_eq!(segments.len(), 8);
        assert_eq!(segments[0].0, plane.eye);
        assert_eq!(segments[0].1, plane.corners[0]);
        assert_eq!(segments[3].1, plane.corners[3]);
        assert_eq!(segments[4], (plane.corners[0], plane.corners[1]));
        assert_eq!(segments[7], (plane.corners[3], plane.corners[0]));

        // The degenerate eye→target distance is floored, never zero.
        let degenerate = Minimap3DCamera {
            position: [0.0, 0.0, 0.0],
            target: [0.0, 0.0, 0.0],
            ..camera
        };
        approx(
            minimap_3d_camera_distance(&degenerate),
            MINIMAP_3D_TARGET_DISTANCE_FLOOR,
        );

        // The map eye is the spherical helper around the main camera.
        let eye = minimap_3d_map_eye(&camera, 0.0, std::f64::consts::FRAC_PI_2, 3.0);
        approx(eye[0], 0.0);
        approx(eye[1], 0.0);
        approx(eye[2], 13.0);
    }

    #[test]
    fn minimap_3d_orbit_registry_accumulates_like_the_vue_refs() {
        minimap_3d_drag_begin(None, 0, 0, 0.0, 1.1);
        assert!(!minimap_3d_is_dragging());
        assert!(minimap_3d_drag_orbit(Some(3), 10, 10).is_none());

        // A press seeds from the props, then every move advances the angles.
        minimap_3d_drag_begin(Some(3), 100, 100, 0.0, 1.1);
        assert!(minimap_3d_is_dragging());
        let (theta, phi) = minimap_3d_drag_orbit(Some(3), 140, 100).expect("orbit");
        let step = f64::from(40) * std::f64::consts::PI * 1.25 / 160.0;
        approx(theta, step);
        approx(phi, 1.1);
        // Accumulation: the next move continues from the running angles.
        let (theta_2, _) = minimap_3d_drag_orbit(Some(3), 180, 100).expect("orbit");
        approx(theta_2, step * 2.0);
        // A different surface never steals the drag.
        assert!(minimap_3d_drag_orbit(Some(4), 999, 999).is_none());
        minimap_3d_drag_end();
        assert!(!minimap_3d_is_dragging());
        assert!(minimap_3d_drag_orbit(Some(3), 200, 100).is_none());
    }

    #[test]
    fn minimap_3d_collapse_intent_closes_the_pop_and_ends_the_drag() {
        use std::cell::RefCell;
        use std::rc::Rc;

        let seen: Rc<RefCell<Vec<String>>> = Rc::new(RefCell::new(Vec::new()));
        let slider_log = Rc::clone(&seen);
        let on_slider_open_change = Some(EventHandler::new(move |open: bool| {
            slider_log.borrow_mut().push(format!("slider:{open}"));
        }));
        let collapsed_log = Rc::clone(&seen);
        let on_collapsed_change = Some(EventHandler::new(move |collapsed: bool| {
            collapsed_log
                .borrow_mut()
                .push(format!("collapsed:{collapsed}"));
        }));

        // Vue's `toggleCollapsed(true)`: the pop closes, a mid-drag dies with
        // the swapped element, then the collapse intent fires.
        minimap_3d_drag_begin(Some(5), 8, 8, 0.0, 1.1);
        assert!(minimap_3d_is_dragging());
        minimap_3d_collapse_intent(&on_slider_open_change, &on_collapsed_change);
        assert!(!minimap_3d_is_dragging());
        assert_eq!(
            seen.borrow().clone(),
            vec!["slider:false".to_string(), "collapsed:true".to_string(),]
        );
    }

    #[test]
    fn minimap_3d_renders_the_vue_dom_contract() {
        let html = Minimap3D(Minimap3DProps {
            zoom_percent: 115.0,
            collapsible: true,
            ..Default::default()
        })
        .render_to_html();

        // The card and its bare canvas shell (no host slot given).
        assert!(
            html.contains(r#"class="hk-minimap hk-minimap3d""#),
            "{html}"
        );
        assert!(
            html.contains(r#"class="hk-minimap3d-canvas""#),
            "the canvas shell is Vue's own node: {html}"
        );
        // The canvas' intrinsic bitmap is the map surface's own size (Vue:
        // `width={MAP_W} height={MAP_H}` at 200×110; the CSS stretches it to
        // the card).
        assert!(
            html.contains(&format!(r#"width="{}""#, MINIMAP_3D_MAP_W)),
            "{html}"
        );
        assert!(html.contains(r#"width="200""#), "{html}");
        assert!(html.contains(r#"height="110""#), "{html}");
        assert!(!html.contains("data-dragging="), "{html}");

        // The three seats (user ruling 2026-12-21): the reset first (mode
        // toggle beside it) at the start, the [− percent +] cluster centred,
        // the collapse (hide) toggle at the end.
        let start = html.find(r#"class="hk-mm-bar-start""#).expect("start seat");
        let reset = html.find(r#"aria-label="Reset view""#).expect("reset");
        let out = html.find(r#"aria-label="Zoom out""#).expect("zoom out");
        let label = html.find(r#"class="hk-mm-zoom-label""#).expect("label");
        let into = html.find(r#"aria-label="Zoom in""#).expect("zoom in");
        let end = html.find(r#"class="hk-mm-bar-end""#).expect("end seat");
        let collapse = html.find(r#"aria-label="Hide minimap""#).expect("collapse");
        assert!(
            start < reset
                && reset < out
                && out < label
                && label < into
                && into < end
                && end < collapse,
            "Vue's order is start (reset) → centre (out, label, in) → end (collapse): {html}"
        );
        assert!(html.contains(">115%<"), "{html}");
        assert!(html.contains(r#"aria-haspopup="dialog""#), "{html}");
        assert!(html.contains(r#"aria-expanded="false""#), "{html}");
        assert!(html.contains(r#"title="Zoom level""#), "{html}");
        // Closed pop ⇒ no slider and no captions.
        assert!(!html.contains("hk-mm-zoom-pop"), "{html}");
    }

    #[test]
    fn minimap_3d_renders_the_host_canvas_slot_and_the_slider_pop() {
        let host_canvas = rsx! {
            canvas { class: "host-gl", width: 200u32, height: 110u32 }
        };
        let html = Minimap3D(Minimap3DProps {
            canvas: Some(host_canvas),
            slider_open: true,
            ..Default::default()
        })
        .render_to_html();

        // The injected canvas REPLACES Vue's shell (the host owns its GL
        // surface) — the card is still the dock the board expects.
        assert!(html.contains(r#"class="host-gl""#), "{html}");
        assert!(!html.contains("hk-minimap3d-canvas"), "{html}");

        // The pop: mirrored slider between the 3D ladder's bounds.
        assert!(html.contains(r#"class="hk-mm-zoom-pop""#), "{html}");
        assert!(html.contains(r#"class="hk-slider""#), "{html}");
        assert!(html.contains(r#"data-size="sm""#), "{html}");
        assert!(html.contains(r#"aria-valuemin="50""#), "{html}");
        assert!(html.contains(r#"aria-valuemax="250""#), "{html}");
        assert!(html.contains(r#"aria-expanded="true""#), "{html}");
        assert!(html.contains(">50%<") && html.contains(">250%<"), "{html}");
    }

    #[test]
    fn minimap_3d_renders_the_collapsed_affordance() {
        let html = Minimap3D(Minimap3DProps {
            collapsed: true,
            collapsible: true,
            ..Default::default()
        })
        .render_to_html();

        assert!(
            html.contains(r#"class="hk-minimap hk-minimap3d hk-minimap--collapsed""#),
            "{html}"
        );
        assert!(html.contains(r#"type="button""#), "{html}");
        assert!(html.contains(r#"aria-label="Show minimap""#), "{html}");
        assert!(html.contains("lucide-map"), "{html}");
        // Folded: no canvas, no bar.
        assert!(!html.contains("hk-minimap3d-canvas"), "{html}");
        assert!(!html.contains("hk-mm-zoom-bar"), "{html}");
    }

    #[test]
    fn minimap_3d_styles_come_from_its_own_sheet_and_the_shared_chrome() {
        let css = Minimap3DComponent::styles();
        assert!(
            css.contains(".hk-minimap3d-canvas"),
            "the 3D sheet carries the canvas rule: {css}"
        );
        assert!(
            !css.contains("CSS generation failed"),
            "scss compilation failed for the mirrored minimap-3d sheet"
        );
        // The chrome is the 2D card's sheet (Vue imports both), so a host
        // registering only this component gets an unstyled card — the
        // two-registration contract the header documents.
        assert!(!css.contains(".hk-mm-zoom-bar"), "{css}");
        let shared = MinimapComponent::styles();
        for class in [
            ".hk-minimap {",
            "width: 200px",
            ".hk-mm-zoom-bar",
            ".hk-mm-bar-start",
            ".hk-mm-bar-center",
            ".hk-mm-bar-end",
            ".hk-mm-zoom-btn",
            ".hk-mm-zoom-label",
            ".hk-mm-zoom-pop",
            ".hk-minimap--collapsed",
        ] {
            assert!(
                shared.contains(class),
                "the shared minimap sheet must carry {class:?}"
            );
        }
        assert_eq!(Minimap3DComponent::name(), "minimap-3d");
    }

    // ── the view controller (ported from HkMinimap3D.gizmo.test.tsx) ───

    use crate::scene::minimap_3d_gizmo::{
        GizmoDollyDirection, minimap_3d_gizmo_axis_view, minimap_3d_gizmo_orbit_angles,
        minimap_3d_gizmo_seam_roll,
    };
    use std::cell::RefCell;
    use std::rc::Rc;

    /// A recorder for one callback: every payload, in order.
    #[derive(Clone)]
    struct Log<T>(Rc<RefCell<Vec<T>>>);

    impl<T> Default for Log<T> {
        fn default() -> Self {
            Log(Rc::new(RefCell::new(Vec::new())))
        }
    }

    impl<T> Log<T> {
        fn handler(&self) -> EventHandler<T>
        where
            T: 'static,
        {
            let seen = Rc::clone(&self.0);
            EventHandler::new(move |value: T| seen.borrow_mut().push(value))
        }

        fn seen(&self) -> Vec<T>
        where
            T: Clone,
        {
            self.0.borrow().clone()
        }

        fn len(&self) -> usize {
            self.0.borrow().len()
        }
    }

    /// The card's props with every callback logged, in the controller mode.
    fn gizmo_props(config: &GizmoScene) -> Minimap3DProps {
        Minimap3DProps {
            mode: Minimap3DMode::Gizmo,
            steerable: config.steerable,
            collapsible: config.collapsible,
            camera: config.camera,
            roll_deg: config.roll_deg,
            ball_rect: config.ball_rect,
            on_steer: Some(config.steer.handler()),
            on_roll: Some(config.roll.handler()),
            on_roll_to: Some(config.roll_to.handler()),
            on_axis_view: Some(config.axis_view.handler()),
            on_fov: Some(config.fov.handler()),
            on_dolly: Some(config.dolly.handler()),
            on_cancel_flight: Some(config.cancel_flight.handler()),
            on_reset: Some(config.reset.handler()),
            on_zoom_to: Some(config.zoom_to.handler()),
            on_orbit: Some(config.orbit.handler()),
            on_slider_open_change: Some(config.slider_open.handler()),
            on_mode_change: Some(config.mode_change.handler()),
            ..Default::default()
        }
    }

    /// Everything a controller test observes.
    struct GizmoScene {
        steerable: bool,
        collapsible: bool,
        camera: Minimap3DCamera,
        roll_deg: f64,
        ball_rect: Option<Minimap3DBallRect>,
        steer: Log<(f64, f64)>,
        roll: Log<f64>,
        roll_to: Log<f64>,
        axis_view: Log<(u8, i8)>,
        fov: Log<f64>,
        dolly: Log<GizmoDollyRequest>,
        cancel_flight: Log<()>,
        reset: Log<MouseEvent>,
        zoom_to: Log<f64>,
        orbit: Log<(f64, f64)>,
        slider_open: Log<bool>,
        mode_change: Log<Minimap3DMode>,
    }

    impl Default for GizmoScene {
        fn default() -> Self {
            GizmoScene {
                steerable: true,
                collapsible: false,
                // The front pose the board mounts with (Vue's `makeEngine`).
                camera: Minimap3DCamera {
                    position: [0.0, 0.0, 20.0],
                    target: [0.0, 0.0, 0.0],
                    forward: [0.0, 0.0, -1.0],
                    up: [0.0, 1.0, 0.0],
                    fov: 45.0,
                    aspect: 16.0 / 9.0,
                },
                roll_deg: 0.0,
                // The pin Vue's `pinBall` writes: the controller's top-left
                // corner at the client origin, 200×110 units, so the ball's
                // centre (100, 55) is the client point (100, 55).
                ball_rect: Some(Minimap3DBallRect {
                    left: 0.0,
                    top: 0.0,
                    width: 200.0,
                    height: 110.0,
                }),
                steer: Log::default(),
                roll: Log::default(),
                roll_to: Log::default(),
                axis_view: Log::default(),
                fov: Log::default(),
                dolly: Log::default(),
                cancel_flight: Log::default(),
                reset: Log::default(),
                zoom_to: Log::default(),
                orbit: Log::default(),
                slider_open: Log::default(),
                mode_change: Log::default(),
            }
        }
    }

    /// The first element carrying `class` in a rendered VNode tree.
    fn find_class<'a>(node: &'a VNode, class: &str) -> Option<&'a VElement> {
        match node {
            VNode::Element(el) => {
                let classes = el
                    .attributes
                    .get("class")
                    .unwrap_or(&el.class.static_classes);
                if classes.split_whitespace().any(|c| c == class) {
                    return Some(el);
                }
                el.children
                    .iter()
                    .find_map(|child| find_class(child, class))
            }
            VNode::Fragment(children) => children.iter().find_map(|child| find_class(child, class)),
            _ => None,
        }
    }

    /// The card as the host would mount it, with its handlers reachable.
    /// `render_to_html` drops listeners, so the tests reach into the VNode
    /// tree the way the wire does.
    struct Mounted {
        node: VNode,
    }

    impl Mounted {
        fn new(props: Minimap3DProps) -> Self {
            Mounted {
                node: Minimap3D(props),
            }
        }

        fn html(&self) -> String {
            self.node.render_to_html()
        }

        /// The root `div.hk-minimap.hk-minimap3d` element.
        fn root(&self) -> &VElement {
            match &self.node {
                VNode::Element(el) => el,
                other => panic!("the card must render an element, got {other:?}"),
            }
        }

        /// Fire one event on the root with a boxed payload (the wheel's
        /// typed `WheelEvent`, or anything else the card binds).
        fn fire_with(&self, event: &str, data: Box<dyn EventData>) {
            let root = self.root();
            let handler = root
                .event_handlers
                .get(event)
                .unwrap_or_else(|| panic!("the card binds `{event}`"));
            let mut borrowed = handler.borrow_mut();
            (*borrowed)(data);
        }

        /// Fire one pointer event on the root (the drag surface — the card
        /// binds the pointer family, so its payload is a `PointerEvent`).
        fn fire_pointer(&self, event: &str, data: PointerEvent) {
            self.fire_with(event, Box::new(data));
        }

        /// The first element carrying `class`, in document order.
        fn element_with_class(&self, class: &str) -> Option<&VElement> {
            find_class(&self.node, class)
        }

        /// Fire an event on the FOV / roll slider wrapper (or another classed
        /// node).
        fn fire_with_on_class(&self, class: &str, event: &str, data: Box<dyn EventData>) {
            let element = self
                .element_with_class(class)
                .unwrap_or_else(|| panic!("an element with class {class:?}"));
            let handler = element
                .event_handlers
                .get(event)
                .unwrap_or_else(|| panic!("{class:?} binds `{event}`"));
            let mut borrowed = handler.borrow_mut();
            (*borrowed)(data);
        }

        /// The bar's buttons, in DOM order.
        fn bar_buttons(&self) -> Vec<&VElement> {
            fn walk<'a>(node: &'a VNode, out: &mut Vec<&'a VElement>) {
                match node {
                    VNode::Element(el) => {
                        if el.tag == "button" {
                            out.push(el);
                        }
                        for child in &el.children {
                            walk(child, out);
                        }
                    }
                    VNode::Fragment(children) => {
                        for child in children {
                            walk(child, out);
                        }
                    }
                    _ => {}
                }
            }
            let mut out = Vec::new();
            walk(&self.node, &mut out);
            out
        }

        /// Click one bar button by its `aria-label`.
        fn click_bar(&self, label: &str) {
            let button = self
                .bar_buttons()
                .into_iter()
                .find(|button| {
                    button.attributes.get("aria-label").map(String::as_str) == Some(label)
                })
                .unwrap_or_else(|| panic!("no bar button labelled {label:?}"));
            let handler = button
                .event_handlers
                .get("click")
                .expect("a bar button always binds click");
            let mut borrowed = handler.borrow_mut();
            (*borrowed)(Box::new(mouse(0, 0)));
        }
    }

    /// A mouse event with the fields the card reads — the `click` channel and
    /// the `pointercancel` payload (both stay on their own family).
    fn mouse(x: i32, y: i32) -> MouseEvent {
        let mut event = MouseEvent::default();
        event.client_x = x;
        event.client_y = y;
        event.button = 0;
        event.buttons = 1;
        event
    }

    /// A pointer event with the fields the card reads (the press / move /
    /// release chain).
    fn pointer(x: i32, y: i32) -> PointerEvent {
        let mut event = PointerEvent::default();
        event.client_x = x;
        event.client_y = y;
        event.button = 0;
        event.buttons = 1;
        event
    }

    /// A wheel event with the fields the card reads.
    fn wheel(delta_y: f64, delta_mode: u32) -> WheelEvent {
        let mut event = WheelEvent::default();
        event.delta_y = delta_y;
        event.delta_mode = delta_mode;
        event
    }

    /// The six axis ends of a rendered ball, in paint order, as
    /// `(sign, axis, depth)`.
    fn rendered_ends(html: &str) -> Vec<(String, String, String)> {
        let mut out = Vec::new();
        let mut rest = html;
        while let Some(at) = rest.find(r#"class="hk-mm3d-gizmo-handle is-"#) {
            rest = &rest[at..];
            let grab = |key: &str| -> String {
                let needle = format!(r#"{key}=""#);
                let start = rest.find(&needle).expect("the attribute is emitted") + needle.len();
                let end = start + rest[start..].find('"').expect("a closed attribute");
                rest[start..end].to_string()
            };
            out.push((grab("data-sign"), grab("data-axis"), grab("data-depth")));
            rest = &rest[1..];
        }
        out
    }

    #[test]
    fn minimap_3d_mounts_as_the_map_with_the_controller_one_toggle_away() {
        let html = Minimap3D(Minimap3DProps {
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains(r#"class="hk-minimap3d-canvas""#), "{html}");
        assert!(!html.contains("hk-mm3d-gizmo-ball"), "{html}");
        assert!(
            html.contains(r#"data-minimap-mode="map""#),
            "the root names its mode: {html}"
        );
        // Action semantics, like the collapse affordance in the same bar: the
        // button shows what a click brings.
        assert!(
            html.contains(r#"aria-label="Show view controller""#),
            "{html}"
        );
        assert!(html.contains("lucide-axis-3d"), "{html}");
        // The map's own zoom stepper is intact.
        assert!(html.contains(">100%<"), "{html}");
        assert!(html.contains(r#"title="Zoom level""#), "{html}");
    }

    #[test]
    fn minimap_3d_controller_draws_the_ball_and_drops_the_gl_canvas() {
        let scene = GizmoScene {
            collapsible: true,
            ..Default::default()
        };
        let mounted = Mounted::new(gizmo_props(&scene));
        let html = mounted.html();

        assert!(
            !html.contains("hk-minimap3d-canvas"),
            "the canvas is gone: {html}"
        );
        assert!(html.contains(r#"class="hk-mm3d-gizmo""#), "{html}");
        assert!(html.contains("hk-mm3d-gizmo-ball"), "{html}");
        assert!(html.contains(r#"class="hk-mm3d-fov""#), "{html}");
        assert!(html.contains(r#"data-minimap-mode="gizmo""#), "{html}");
        // The 200×110 shared viewBox, the ball at its centre, the two
        // mirrored caption columns (roll at x=20, FOV at x=180) — and the
        // roll read-out lives on the LEFT arc now, not on the bar.
        assert!(
            html.contains(r#"viewBox="0 0 200 110""#),
            "the controller shares the 200×110 surface: {html}"
        );
        assert!(
            html.contains(r#"transform="translate(100 55)""#),
            "the ball sits at (100, 55): {html}"
        );
        // The roll arc: an accessible HTML slider over its decorative SVG.
        assert!(
            html.contains(r#"class="hk-mm3d-roll""#),
            "the roll arc is drawn: {html}"
        );
        assert!(
            html.contains(r#"aria-label="Roll""#),
            "the roll arc announces itself: {html}"
        );
        assert!(html.contains(r#"aria-valuemin="-180""#), "{html}");
        assert!(html.contains(r#"aria-valuemax="180""#), "{html}");
        assert!(html.contains(r#"aria-valuetext="0°""#), "{html}");
        assert!(
            html.contains(r#"<text class="hk-mm3d-roll-caption" x="20" y="30">Roll</text>"#),
            "the roll caption sits in the left column: {html}"
        );
        assert!(
            html.contains(r#"<text class="hk-mm3d-roll-value" x="20" y="84">0°</text>"#),
            "the roll read-out sits in the left column: {html}"
        );
        assert!(
            html.contains(r#"class="hk-mm3d-roll-track" d="M -26 45.03 A 52 52 0 0 1 -26 -45.03""#),
            "the roll rail mirrors the FOV rail: {html}"
        );
        assert!(html.contains("hk-mm3d-roll-thumb"), "{html}");
        assert!(html.contains("hk-mm3d-roll-hit"), "{html}");
        // The FOV column mirrors it at x=180.
        assert!(
            html.contains(r#"<text class="hk-mm3d-fov-caption" x="180" y="30">FOV</text>"#),
            "{html}"
        );
        assert!(
            html.contains(r#"<text class="hk-mm3d-fov-value" x="180" y="84">45°</text>"#),
            "{html}"
        );
        // The bar is the start seat (reset, mode, collapse) only since the
        // roll triple retired.
        assert!(
            !html.contains("hk-mm-slot-placeholder"),
            "the roll triple's inert slot retired with it: {html}"
        );
        assert!(
            !html.contains(r#"aria-label="Roll counterclockwise""#),
            "the roll stepper retired: {html}"
        );
        assert!(!html.contains(r#"aria-label="Roll clockwise""#), "{html}");
        assert!(
            !html.contains(r#"title="Roll angle""#),
            "the roll label pop retired: {html}"
        );
        // The toggle now offers the map back, with the map glyph.
        assert!(html.contains(r#"aria-label="Show minimap""#), "{html}");
        assert!(
            html.contains(r#"class="hk-mm-zoom-btn hk-mm-mode-btn""#),
            "{html}"
        );
        assert!(html.contains("lucide-map"), "{html}");
        // The fold affordance survives the switch.
        assert!(
            html.contains(r#"class="hk-mm-zoom-btn hk-mm-collapse-btn""#),
            "{html}"
        );
        // Exactly three bar buttons: reset, mode, then collapse. Nothing else.
        let buttons = mounted.bar_buttons();
        let labels: Vec<String> = buttons
            .iter()
            .map(|button| {
                button
                    .attributes
                    .get("aria-label")
                    .cloned()
                    .unwrap_or_default()
            })
            .collect();
        assert_eq!(
            labels,
            vec![
                "Reset view".to_string(),
                "Show minimap".to_string(),
                "Hide minimap".to_string()
            ],
            "the controller's bar is reset + mode + collapse only"
        );
        assert!(
            !mounted.html().contains(r#"class="hk-mm-zoom-label""#),
            "no label pop button in the controller"
        );
        let icon_of = |label: &str| -> String {
            let button = buttons
                .iter()
                .find(|button| {
                    button.attributes.get("aria-label").map(String::as_str) == Some(label)
                })
                .unwrap_or_else(|| panic!("no {label:?} button"));
            button
                .children
                .iter()
                .find_map(|child| match child {
                    VNode::Element(el) => el.inner_html.clone(),
                    _ => None,
                })
                .unwrap_or_else(|| panic!("{label:?} button carries no glyph"))
        };
        // The remaining bar glyphs: mode → map icon at the bar's own 12px,
        // collapse → lucide minimize-2 at 11px.
        let mode_glyph = icon_of("Show minimap");
        assert!(mode_glyph.contains("lucide-map"), "{mode_glyph}");
        assert!(mode_glyph.contains("width=\"12\""), "{mode_glyph}");
        let fold_glyph = icon_of("Hide minimap");
        assert!(
            !fold_glyph.is_empty(),
            "the fold affordance keeps its glyph"
        );
    }

    #[test]
    fn minimap_3d_controller_mounts_straight_into_the_mode_without_a_canvas() {
        let scene = GizmoScene {
            camera: Minimap3DCamera {
                fov: 38.0,
                ..Minimap3DCamera::default()
            },
            ..Default::default()
        };
        let html = Mounted::new(gizmo_props(&scene)).html();
        assert!(!html.contains("hk-minimap3d-canvas"), "{html}");
        assert!(html.contains("hk-mm3d-gizmo-ball"), "{html}");
        // The FOV read-out follows the board's lens, in the RIGHT column
        // (x = 180, mirroring the roll column at x = 20).
        assert!(
            html.contains(r#"<text class="hk-mm3d-fov-value" x="180" y="84">38°</text>"#),
            "{html}"
        );
    }

    #[test]
    fn minimap_3d_controller_draws_the_six_ends_for_the_front_pose_lettered_and_in_paint_order() {
        let html = Mounted::new(gizmo_props(&GizmoScene::default())).html();
        assert!(
            html.contains(r#"aria-label="Drag to orbit the view""#),
            "the ball announces itself: {html}"
        );
        // +X right on the outline, +Y up, +Z dead centre facing the eye.
        assert!(
            html.contains(r#"aria-label="View from +X" data-axis="x""#),
            "{html}"
        );
        let ends = rendered_ends(&html);
        assert_eq!(ends.len(), 6, "{html}");
        // Back → front: −Z (away) is painted first, +Z (towards the eye) last.
        assert_eq!(
            ends[0],
            ("-1".to_string(), "z".to_string(), "far".to_string())
        );
        assert_eq!(
            ends[5],
            ("1".to_string(), "z".to_string(), "near".to_string())
        );
        // Side-on ends are not dimmed.
        for (sign, axis, depth) in [
            ("1", "x", "near"),
            ("-1", "x", "near"),
            ("1", "y", "near"),
            ("-1", "y", "near"),
        ] {
            assert!(
                ends.contains(&(sign.to_string(), axis.to_string(), depth.to_string())),
                "{axis}{sign} at depth {depth} is missing from {ends:?}"
            );
        }
        // Three axis lines, one to each positive end.
        assert_eq!(
            html.matches(r#"class="hk-mm3d-gizmo-axis is-"#).count(),
            3,
            "{html}"
        );
        // Every end is a labelled button; the positive ones carry their letter.
        for axis in ["x", "y", "z"] {
            let upper = axis.to_uppercase();
            assert!(
                html.contains(&format!(r#"aria-label="View from +{upper}""#)),
                "{html}"
            );
            assert!(
                html.contains(&format!(r#"aria-label="View from -{upper}""#)),
                "{html}"
            );
            assert!(html.contains(r#"class="hk-mm3d-gizmo-letter""#), "{html}");
        }
        assert!(html.contains(">X</text>"), "{html}");
        assert!(html.contains(">Y</text>"), "{html}");
        assert!(html.contains(">Z</text>"), "{html}");
        // The roll marker sits at twelve o'clock for a level horizon.
        assert!(
            html.contains(r#"class="hk-mm3d-gizmo-roll-dot" cx="0" cy="-44" r="3.5""#),
            "{html}"
        );
    }

    #[test]
    fn minimap_3d_controller_follows_the_camera_pose_and_carries_the_roll() {
        // Vue's "follows the camera every frame": look at the scene from +X.
        let scene = GizmoScene {
            camera: Minimap3DCamera {
                position: [20.0, 0.0, 0.0],
                forward: [-1.0, 0.0, 0.0],
                ..Minimap3DCamera::default()
            },
            ..Default::default()
        };
        let html = Mounted::new(gizmo_props(&scene)).html();
        // +X now faces the eye (centre), screen-right is world −Z.
        assert!(
            html.contains(r#"aria-label="View from +X" data-axis="x" data-sign="1" data-depth="near" data-reachable="true"><circle class="hk-mm3d-gizmo-disc" cx="0" cy="0" r="6""#),
            "{html}"
        );
        assert!(
            html.contains(r#"aria-label="View from +Z" data-axis="z" data-sign="1" data-depth="near" data-reachable="true"><circle class="hk-mm3d-gizmo-disc" cx="-33" cy="0" r="6""#),
            "{html}"
        );
        // A 90° roll puts the marker at three o'clock and the ROLL ARC's
        // read-out at 90° — the bar has no label button any more.
        let rolled = GizmoScene {
            roll_deg: 90.0,
            ..Default::default()
        };
        let html = Mounted::new(gizmo_props(&rolled)).html();
        assert!(
            html.contains(r#"class="hk-mm3d-gizmo-roll-dot" cx="44" cy="0" r="3.5""#),
            "{html}"
        );
        assert!(
            html.contains(r#"<text class="hk-mm3d-roll-value" x="20" y="84">90°</text>"#),
            "{html}"
        );
        assert!(html.contains(r#"aria-valuetext="90°""#), "{html}");
        assert!(html.contains(r#"aria-valuenow="90""#), "{html}");
    }

    /// The bar's buttons, in DOM order, as their `aria-label` (an unlabelled
    /// button — the map's percent label — is reported by its class instead).
    fn bar_labels(mounted: &Mounted) -> Vec<String> {
        mounted
            .bar_buttons()
            .into_iter()
            .map(|button| {
                button
                    .attributes
                    .get("aria-label")
                    .cloned()
                    .unwrap_or_else(|| button.class.static_classes.clone())
            })
            .collect()
    }

    #[test]
    fn minimap_3d_controller_bar_is_the_start_seat_while_the_map_adds_the_label_and_zoom() {
        // The controller's roll triple (⟲ / "0°" label / ⟳) retired with the
        // roll arc (user ruling 2026-12-20): the start seat — reset, mode —
        // plus the END seat's collapse (user ruling 2026-12-21). The map adds
        // the centred [− percent +] cluster between them.
        let mounted = Mounted::new(gizmo_props(&GizmoScene {
            collapsible: true,
            ..Default::default()
        }));
        assert_eq!(
            bar_labels(&mounted),
            vec![
                "Reset view".to_string(),
                "Show minimap".to_string(),
                "Hide minimap".to_string()
            ]
        );
        let html = mounted.html();
        assert!(
            !html.contains("hk-mm-slot-placeholder"),
            "the inert fourth slot retired with the roll triple: {html}"
        );
        assert!(!html.contains("hk-mm-zoom-label"), "{html}");
        // Without `collapsible` the controller's bar is the mode toggle alone.
        let bare = Mounted::new(gizmo_props(&GizmoScene::default()));
        assert_eq!(
            bar_labels(&bare),
            vec!["Reset view".to_string(), "Show minimap".to_string()]
        );
        // The MAP lays out the same way: reset, mode → out, label, in → collapse.
        let mounted = Mounted::new(Minimap3DProps {
            collapsible: true,
            ..Default::default()
        });
        assert_eq!(
            bar_labels(&mounted),
            vec![
                "Reset view".to_string(),
                "Show view controller".to_string(),
                "Zoom out".to_string(),
                "hk-mm-zoom-label".to_string(),
                "Zoom in".to_string(),
                "Hide minimap".to_string(),
            ]
        );
        // `minimap_3d_bar_items` is the single source of that shape.
        assert_eq!(
            minimap_3d_bar_items(Minimap3DMode::Gizmo, true),
            vec![
                MinimapBarItem::Reset,
                MinimapBarItem::Mode,
                MinimapBarItem::Collapse
            ]
        );
        assert_eq!(
            minimap_3d_bar_items(Minimap3DMode::Gizmo, false),
            vec![MinimapBarItem::Reset, MinimapBarItem::Mode]
        );
        assert_eq!(
            minimap_3d_bar_items(Minimap3DMode::Map, true),
            vec![
                MinimapBarItem::Reset,
                MinimapBarItem::Mode,
                MinimapBarItem::StepOut,
                MinimapBarItem::Label,
                MinimapBarItem::StepIn,
                MinimapBarItem::Collapse,
            ]
        );
        // No controller bar child is ever disabled, whatever the roll / lens.
        for (steerable, zoom, roll) in [
            (true, 100.0, 0.0),
            (false, 50.0, -180.0),
            (true, 250.0, 180.0),
        ] {
            for item in minimap_3d_bar_items(Minimap3DMode::Gizmo, true) {
                assert!(
                    !minimap_3d_bar_item_disabled(
                        item,
                        Minimap3DMode::Gizmo,
                        steerable,
                        zoom,
                        roll
                    ),
                    "the controller bar's {item:?} has no disabled guard"
                );
            }
        }
    }

    #[test]
    fn minimap_3d_controller_roll_pop_retired_but_the_map_pop_is_still_the_zoom_ladder() {
        // `slider_open` used to buy the controller a roll slider pop; the
        // roll arc IS its slider now, so the flag changes nothing in gizmo
        // mode (Vue: the pop is rendered inside the map branch only).
        let mut props = gizmo_props(&GizmoScene::default());
        props.slider_open = true;
        let mounted = Mounted::new(props);
        let html = mounted.html();
        assert!(!html.contains(r#"class="hk-mm-zoom-pop""#), "{html}");
        assert!(!html.contains(r#"aria-label="Roll angle""#), "{html}");
        assert!(
            !html.contains("<span>-180\u{00b0}</span><span>180\u{00b0}</span>"),
            "{html}"
        );
        // The roll ladder lives on the arc's own aria range instead.
        assert!(html.contains(r#"class="hk-mm3d-roll""#), "{html}");
        assert!(html.contains(r#"aria-valuemin="-180""#), "{html}");
        assert!(html.contains(r#"aria-valuemax="180""#), "{html}");
        // The map's pop is still the zoom ladder.
        let html = Minimap3D(Minimap3DProps {
            slider_open: true,
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains(r#"aria-valuemin="50""#), "{html}");
        assert!(html.contains(">50%<") && html.contains(">250%<"), "{html}");
    }

    // ── the roll rail's pointer targets ───────────────────────────────
    //
    // The rail spans 210°→330° clockwise from twelve for −180°→+180°, so a
    // RAIL angle maps to `-180 + (angle - 210) * 3` degrees of roll. Vue's
    // `rollEvent` walks it with float client coordinates; this card's
    // `PointerEvent` carries `i32`, so each target below is an INTEGER client
    // point chosen to land on a whole degree (ball units = client − (100, 55)).
    // The degree each one names is spelled out on the line.

    /// The rail's foot, −180°: ball (−29, 50), rail angle ≈ 210.1°.
    const RAIL_FLOOR: (i32, i32) = (71, 105);
    /// A quarter up the rail, −90°: ball (−50, 29), rail angle ≈ 240°.
    const RAIL_MINUS_90: (i32, i32) = (50, 84);
    /// The rail's middle, 0°: ball (−60, 0), rail angle 270°.
    const RAIL_MID: (i32, i32) = (40, 55);
    /// 60°: ball (−55, −20), rail angle 290°.
    const RAIL_PLUS_60: (i32, i32) = (45, 35);
    /// +90°: ball (−50, −29), rail angle 300°.
    const RAIL_PLUS_90: (i32, i32) = (50, 26);
    /// The rail's head, +180°: ball (−29, −52), rail angle ≈ 329.9°.
    const RAIL_CEILING: (i32, i32) = (71, 3);

    /// A pointer event at a client point.
    fn roll_pointer(at: (i32, i32)) -> PointerEvent {
        pointer(at.0, at.1)
    }

    /// Press the roll arc at a client point (the arc marks the chrome press,
    /// then the card arms `RollArc`).
    fn press_roll_arc(mounted: &Mounted, at: (i32, i32)) {
        mounted.fire_with_on_class("hk-mm3d-roll", "pointerdown", Box::new(roll_pointer(at)));
        mounted.fire_pointer("pointerdown", roll_pointer(at));
    }

    #[test]
    fn minimap_3d_controller_drags_the_roll_arc_as_an_absolute_slider() {
        minimap_3d_set_pending_roll(None);
        minimap_3d_gizmo_drag_end();
        let scene = GizmoScene::default();
        let mounted = Mounted::new(gizmo_props(&scene));
        let html = mounted.html();
        // The arc's own DOM contract: an accessible slider over a mirrored
        // rail, its caption and read-out in the LEFT column (x = 20).
        assert!(html.contains(r#"class="hk-mm3d-roll""#), "{html}");
        assert!(html.contains(r#"aria-label="Roll""#), "{html}");
        assert!(html.contains(r#"aria-orientation="vertical""#), "{html}");
        assert!(html.contains(r#"aria-valuemin="-180""#), "{html}");
        assert!(html.contains(r#"aria-valuemax="180""#), "{html}");
        assert!(html.contains(r#"aria-valuenow="0""#), "{html}");
        assert!(html.contains(r#"aria-valuetext="0°""#), "{html}");
        assert!(
            html.contains(r#"<text class="hk-mm3d-roll-caption" x="20" y="30">Roll</text>"#),
            "{html}"
        );
        assert!(
            html.contains(r#"class="hk-mm3d-roll-track" d="M -26 45.03 A 52 52 0 0 1 -26 -45.03""#),
            "MUT:roll-arc-mirror — the rail mirrors the FOV arc: {html}"
        );
        // Foot = −180°, then up the rail — absolute, not relative.
        press_roll_arc(&mounted, RAIL_FLOOR);
        assert_eq!(scene.roll_to.seen(), vec![-180.0]);
        assert!(matches!(
            minimap_3d_gizmo_drag(),
            Some(Minimap3DGizmoDrag::RollArc)
        ));
        // The press names −180° absolutely. Its DELTA is the shortest way
        // round from a level horizon — and +180° and −180° are one pose, so
        // `wrap_roll_deg` reports +180 (the seam sign lives on the read-out,
        // not on the delta).
        assert_eq!(scene.roll.seen(), vec![180.0]);
        mounted.fire_pointer("pointermove", roll_pointer(RAIL_MINUS_90));
        // MUT:roll-realtime — every move is a direct absolute write.
        assert_eq!(scene.roll_to.seen(), vec![-180.0, -90.0]);
        mounted.fire_pointer("pointermove", roll_pointer(RAIL_PLUS_90));
        assert_eq!(scene.roll_to.seen(), vec![-180.0, -90.0, 90.0]);
        // The deltas the host applies to `camera.up`, in the shortest signed
        // direction: level → −180 is the +180 seam, then −180 → −90 is +90,
        // then −90 → +90 is +180.
        let deltas = scene.roll.seen();
        assert_eq!(deltas.len(), 3, "{deltas:?}");
        assert!((deltas[0] - 180.0).abs() < 1e-9, "{deltas:?}");
        assert!((deltas[1] - 90.0).abs() < 1e-9, "{deltas:?}");
        assert!((deltas[2] - 180.0).abs() < 1e-9, "{deltas:?}");
        // The card's own read-out is the pending write, before the host
        // echoes it: a fresh render against the SAME (stale) props prints 90°.
        assert_eq!(minimap_3d_pending_roll(), Some(90.0));
        let html = Mounted::new(gizmo_props(&scene)).html();
        assert_eq!(
            minimap_3d_pending_roll(),
            Some(90.0),
            "the echo has not moved"
        );
        assert!(html.contains(r#"aria-valuetext="90°""#), "{html}");
        assert!(
            html.contains(r#"<text class="hk-mm3d-roll-value" x="20" y="84">90°</text>"#),
            "{html}"
        );
        mounted.fire_pointer("pointerup", roll_pointer(RAIL_PLUS_90));
        assert!(minimap_3d_gizmo_drag().is_none());
        // A frame that re-measures (the host echo moved) confirms and drops it.
        let echoed = GizmoScene {
            roll_deg: 90.0,
            ..Default::default()
        };
        let _ = Mounted::new(gizmo_props(&echoed)).html();
        assert_eq!(minimap_3d_pending_roll(), None);
        minimap_3d_set_pending_roll(None);
        minimap_3d_gizmo_drag_end();
    }

    #[test]
    fn minimap_3d_controller_roll_arc_keyboard_is_the_linear_slider_contract_and_saturates() {
        minimap_3d_set_pending_roll(None);
        minimap_3d_gizmo_drag_end();
        let scene = GizmoScene::default();
        let mounted = Mounted::new(gizmo_props(&scene));
        // The roll arc is a real slider: 1° arrows, 4° PageUp/PageDown,
        // Home/End to the ends, and the ladder STOPS at ±180° instead of
        // wrapping.
        let press_key = |key: &str| {
            mounted.fire_with_on_class(
                "hk-mm3d-roll",
                "keydown",
                Box::new(KeyboardEvent::default().key(key)),
            );
        };
        for (key, expected) in [
            ("ArrowUp", 1.0),
            ("PageUp", 5.0),
            ("ArrowDown", 4.0),
            ("PageDown", 0.0),
            ("End", 180.0),
            ("Home", -180.0),
            // The ladder stops at its floor: a further ArrowDown is a no-op.
            ("ArrowDown", -180.0),
        ] {
            press_key(key);
            assert_eq!(
                *scene.roll_to.seen().last().unwrap_or(&0.0),
                expected,
                "key {key} on the roll arc"
            );
        }
        // Home went to −180: the reported deltas walked the shortest way.
        // At the floor an ArrowDown reports no delta at all.
        let before = scene.roll.seen().len();
        press_key("ArrowDown");
        assert_eq!(scene.roll.seen().len(), before, "the floor fires no delta");
        // Every keyboard step also re-deltaed the host back toward level.
        press_key("End");
        assert_eq!(*scene.roll_to.seen().last().unwrap(), 180.0);
        // An unknown key changes nothing.
        let count = scene.roll_to.seen().len();
        press_key("Enter");
        assert_eq!(scene.roll_to.seen().len(), count);
        // The arc renders the seam sign it was told to show (a −180° pose).
        let low = GizmoScene {
            roll_deg: -180.0,
            ..Default::default()
        };
        let html = Mounted::new(gizmo_props(&low)).html();
        assert!(html.contains(r#"aria-valuetext="-180°""#), "{html}");
        assert!(
            html.contains(r#"<text class="hk-mm3d-roll-value" x="20" y="84">-180°</text>"#),
            "{html}"
        );
        // +180 and −180 are one pose; the seam keeps whichever sign was shown.
        assert_eq!(minimap_3d_gizmo_seam_roll(-180.0, -172.0), -180.0);
        minimap_3d_set_pending_roll(None);
        minimap_3d_gizmo_drag_end();
    }

    #[test]
    fn minimap_3d_controller_reset_carries_the_host_intent_and_the_map_channels() {
        // The reset is a control in BOTH modes (user ruling 2026-12-20):
        // the controller's start seat carries it, and a press reports the
        // host intent plus the map ladder's reset channels.
        let scene = GizmoScene::default();
        let mounted = Mounted::new(gizmo_props(&scene));
        let html = mounted.html();
        assert!(!html.contains("hk-mm-slot-placeholder"), "{html}");
        assert!(html.contains(r#"hk-mm-zoom-reset-btn"#), "{html}");
        assert!(
            mounted.bar_buttons().iter().any(|button| {
                button.attributes.get("aria-label").map(String::as_str) == Some("Reset view")
            }),
            "{html}"
        );
        mounted.click_bar("Reset view");
        assert_eq!(scene.reset.len(), 1);
        assert_eq!(scene.zoom_to.seen(), vec![100.0]);
        assert_eq!(scene.slider_open.seen(), vec![false]);
        // The reset never writes the lens directly; the host owns the
        // camera on its own `on_reset`.
        assert!(scene.fov.seen().is_empty());
    }

    #[test]
    fn minimap_3d_map_reset_fires_the_host_intent_and_the_zoom_ladder() {
        let scene = GizmoScene::default();
        let mounted = Mounted::new(Minimap3DProps {
            on_reset: Some(scene.reset.handler()),
            on_zoom_to: Some(scene.zoom_to.handler()),
            on_fov: Some(scene.fov.handler()),
            ..Default::default()
        });
        mounted.click_bar("Reset view");
        assert_eq!(scene.reset.len(), 1);
        assert_eq!(scene.zoom_to.seen(), vec![100.0]);
        assert!(scene.fov.seen().is_empty());
    }

    #[test]
    fn minimap_3d_controller_is_a_read_out_on_a_non_interactive_board() {
        let scene = GizmoScene {
            steerable: false,
            ..Default::default()
        };
        let mounted = Mounted::new(gizmo_props(&scene));
        let html = mounted.html();
        // The ends are still drawn where the camera points …
        assert!(html.contains(r#"aria-label="View from +X""#), "{html}");
        // … but nothing steers: no roll grab zone, no keyboard tab stop, the
        // read-only announcement on every end.
        assert!(
            !html.contains("hk-mm3d-gizmo-ring-hit"),
            "no roll grab zone: {html}"
        );
        assert!(
            html.matches(r#"tabindex="-1""#).count() >= 6,
            "every end is out of the tab order: {html}"
        );
        assert!(
            html.matches(r#"aria-disabled="true""#).count() >= 6,
            "every end announces the read-out: {html}"
        );
        assert!(!html.contains(r#"tabindex="0""#), "{html}");
        // The reach marker follows the same rule on this side: a board
        // that does not steer reaches nothing (the Vue card says the same
        // for a host that declares no axisView, and the mirror has no
        // polar window to read - it reports, never performs).
        assert!(
            html.matches(r#"data-reachable="false""#).count() >= 6,
            "every end states it is unreachable: {html}"
        );
        assert!(!html.contains(r#"data-reachable="true""#), "{html}");
        // BOTH arc sliders are disabled read-outs with no annular hit target.
        let roll_slider = mounted
            .element_with_class("hk-mm3d-roll")
            .expect("the roll arc wrapper");
        assert_eq!(
            roll_slider
                .attributes
                .get("aria-disabled")
                .map(String::as_str),
            Some("true"),
            "the roll arc announces the read-out"
        );
        assert_eq!(
            roll_slider.attributes.get("tabindex").map(String::as_str),
            Some("-1"),
            "the roll arc is out of the tab order"
        );
        assert!(
            !html.contains("hk-mm3d-roll-hit"),
            "no roll arc pointer target: {html}"
        );
        assert!(html.contains(r#"class="hk-mm3d-fov""#), "{html}");
        assert!(
            !html.contains("hk-mm3d-fov-hit"),
            "no FOV arc pointer target: {html}"
        );
        let fov_slider = mounted
            .element_with_class("hk-mm3d-fov")
            .expect("the FOV arc wrapper");
        assert_eq!(
            fov_slider
                .attributes
                .get("aria-disabled")
                .map(String::as_str),
            Some("true")
        );
        assert_eq!(
            fov_slider.attributes.get("tabindex").map(String::as_str),
            Some("-1")
        );
        // Neither a pointer on the arc nor a keyboard rung changes the roll.
        minimap_3d_set_pending_roll(None);
        minimap_3d_gizmo_drag_end();
        press_roll_arc(&mounted, RAIL_FLOOR);
        mounted.fire_pointer("pointermove", roll_pointer(RAIL_PLUS_90));
        mounted.fire_pointer("pointerup", roll_pointer(RAIL_PLUS_90));
        for key in ["ArrowUp", "PageDown", "Home", "End"] {
            mounted.fire_with_on_class(
                "hk-mm3d-roll",
                "keydown",
                Box::new(KeyboardEvent::default().key(key)),
            );
        }
        assert!(
            scene.roll_to.seen().is_empty(),
            "{:?}",
            scene.roll_to.seen()
        );
        assert!(scene.roll.seen().is_empty(), "{:?}", scene.roll.seen());
        assert!(scene.fov.seen().is_empty(), "{:?}", scene.fov.seen());
        assert!(minimap_3d_gizmo_drag().is_none());
        // The mode toggle is not steering: it stays active.
        let buttons = mounted.bar_buttons();
        let toggle = buttons
            .iter()
            .find(|button| {
                button.attributes.get("aria-label").map(String::as_str) == Some("Show minimap")
            })
            .expect("the mode rung");
        assert!(
            !toggle.attributes.contains_key("disabled"),
            "the mode rung is not a steering control"
        );
        assert!(
            !html.contains(r#"class="hk-mm-zoom-btn hk-mm-zoom-label""#),
            "{html}"
        );
        assert!(!html.contains("hk-mm-slot-placeholder"), "{html}");
    }

    #[test]
    fn minimap_3d_gizmo_ends_are_unreachable_when_no_axis_handler_is_wired() {
        // A steerable board with NO `on_axis_view` swallows every press:
        // `pointer_up` looks the handler up and returns without doing
        // anything. Announcement has to match — six ends claiming to be
        // live would be the very "looks live, tap does nothing" defect the
        // Vue card's `data-reachable` exists to report.
        let scene = GizmoScene {
            steerable: true,
            ..Default::default()
        };
        let mut props = gizmo_props(&scene);
        props.on_axis_view = None;
        let html = Mounted::new(props).html();
        assert!(
            html.matches(r#"data-reachable="false""#).count() >= 6,
            "every end states it has no handler: {html}"
        );
        assert!(!html.contains(r#"data-reachable="true""#), "{html}");
        // ONE predicate drives all three markers, as in Vue: an end that
        // cannot be flown to is also out of the tab order and announced
        // disabled, so a screen-reader user is told the same thing the
        // paint says. (Scoped to the handles: the FOV slider keeps its own
        // tab stop, which is the read-out's business, not this one's.)
        assert!(
            html.matches(r#"role="button" tabindex="-1""#).count() >= 6,
            "every end leaves the tab order: {html}"
        );
        assert!(
            html.matches(r#"aria-disabled="true""#).count() >= 6,
            "every end announces it cannot be reached: {html}"
        );

        // With the handler wired the same board reports them reachable.
        let wired = Mounted::new(gizmo_props(&scene)).html();
        assert!(
            wired.matches(r#"data-reachable="true""#).count() >= 6,
            "every end is reachable once a handler is wired: {wired}"
        );
        // …and the other two markers follow it back: a live end takes a tab
        // stop and drops aria-disabled. Pinning all three keeps a constant
        // "-1" or an unconditional aria-disabled from slipping through,
        // which data-reachable alone would not catch.
        assert!(
            wired.matches(r#"role="button" tabindex="0""#).count() >= 6,
            "every reachable end is back in the tab order: {wired}"
        );
        assert!(!wired.contains(r#"aria-disabled="true""#), "{wired}");
    }

    #[test]
    fn minimap_3d_gizmo_ball_markup_three_arg_form_keeps_the_steering_only_rule() {
        // `minimap_3d_gizmo_ball_markup` is the shape hikari-components
        // 0.6.x published; a consumer that calls it must keep getting the
        // steering-only answer. Flipping its delegation argument reddens
        // this.
        let frame = minimap_3d_gizmo_frame([0.0, 0.0, -1.0], [0.0, 1.0, 0.0]);
        let handles = minimap_3d_gizmo_painted_handles(&frame);
        let markup = minimap_3d_gizmo_ball_markup(&handles, 0.0, true);
        assert!(
            markup.matches(r#"data-reachable="true""#).count() >= 6,
            "a steerable board through the old entry point is reachable: {markup}"
        );
        let read_only = minimap_3d_gizmo_ball_markup(&handles, 0.0, false);
        assert!(
            read_only.matches(r#"data-reachable="false""#).count() >= 6,
            "a read-out board is not: {read_only}"
        );
    }

    #[test]
    fn minimap_3d_read_out_controller_never_arms_a_gesture_or_cancels_a_flight() {
        let scene = GizmoScene {
            steerable: false,
            ..Default::default()
        };
        let mounted = Mounted::new(gizmo_props(&scene));
        minimap_3d_gizmo_drag_end();
        minimap_3d_drag_end();
        // A press on the ball, on the ring and on an axis end: none of them
        // arms anything, and none cancels a flight. Ball units (10, 10),
        // (0, −44) and (33, 0) map to client (110, 65), (100, 11), (133, 55).
        for (x, y) in [(110, 65), (100, 11), (133, 55)] {
            mounted.fire_pointer("pointerdown", pointer(x, y));
        }
        assert!(minimap_3d_gizmo_drag().is_none());
        assert!(!minimap_3d_gizmo_is_dragging());
        assert_eq!(scene.cancel_flight.len(), 0);
        // A wheel is not a dolly either.
        mounted.fire_with("wheel", Box::new(wheel(-100.0, 0)));
        assert!(scene.dolly.seen().is_empty());
        // The roll arc still reads the roll — a read-out, not a dead card.
        let html = mounted.html();
        assert!(
            html.contains(r#"<text class="hk-mm3d-roll-value" x="20" y="84">0°</text>"#),
            "{html}"
        );
    }

    #[test]
    fn minimap_3d_controller_ball_drag_steers_by_the_pointer_delta() {
        minimap_3d_gizmo_drag_end();
        let scene = GizmoScene::default();
        let mounted = Mounted::new(gizmo_props(&scene));
        // Ball units (10, 10) — clear of every end and off the ring — map to
        // client (110, 65): the ball's centre is (100, 55) in the 200×110
        // surface.
        mounted.fire_pointer("pointerdown", pointer(110, 65));
        // The engine's tween cancel goes first, once.
        assert_eq!(scene.cancel_flight.len(), 1);
        assert!(matches!(
            minimap_3d_gizmo_drag(),
            Some(Minimap3DGizmoDrag::Orbit { .. })
        ));
        mounted.fire_pointer("pointermove", pointer(150, 90));
        mounted.fire_pointer("pointerup", pointer(150, 90));
        // 40 px sideways, 25 px down — one segment, in that order.
        assert_eq!(scene.steer.seen(), vec![(40.0, 25.0)]);
        // The engine's own angles for that delta (2π per 240 px).
        let angles = minimap_3d_gizmo_orbit_angles(40.0, 25.0);
        assert!((angles.left - 2.0 * std::f64::consts::PI * 40.0 / 240.0).abs() < 1e-12);
        assert!((angles.up - 2.0 * std::f64::consts::PI * 25.0 / 240.0).abs() < 1e-12);
        assert!(!minimap_3d_gizmo_is_dragging());
        // A tap, not a press: no axis view was fired.
        assert!(scene.axis_view.seen().is_empty());
        minimap_3d_gizmo_drag_end();
    }

    #[test]
    fn minimap_3d_controller_ball_drag_accumulates_move_by_move() {
        minimap_3d_gizmo_drag_end();
        let scene = GizmoScene::default();
        let mounted = Mounted::new(gizmo_props(&scene));
        // (15, 0) in ball units, clear of every end ⇒ client (115, 55).
        mounted.fire_pointer("pointerdown", pointer(115, 55));
        for step in 1..=4 {
            mounted.fire_pointer("pointermove", pointer(115 + step * 10, 55));
        }
        mounted.fire_pointer("pointerup", pointer(155, 55));
        // 40 px in four moves is four 10 px deltas — the same total the
        // engine composes into one arc.
        assert_eq!(
            scene.steer.seen(),
            vec![(10.0, 0.0), (10.0, 0.0), (10.0, 0.0), (10.0, 0.0)]
        );
        minimap_3d_gizmo_drag_end();
    }

    #[test]
    fn minimap_3d_controller_without_a_measured_ball_degrades_to_the_ball() {
        minimap_3d_gizmo_drag_end();
        let scene = GizmoScene {
            ball_rect: None,
            ..Default::default()
        };
        let mounted = Mounted::new(gizmo_props(&scene));
        // Even a press straight on where +Z would be (the ball centre, client
        // (100, 55)) is an orbit: the mirror never invents a hit it cannot
        // measure.
        mounted.fire_pointer("pointerdown", pointer(100, 55));
        assert!(matches!(
            minimap_3d_gizmo_drag(),
            Some(Minimap3DGizmoDrag::Orbit { .. })
        ));
        mounted.fire_pointer("pointerup", pointer(100, 55));
        assert!(scene.axis_view.seen().is_empty());
        // MUT:arc-unmeasured-no-drag — no fake FOV / roll-arc gesture without
        // a rect: the FOV arc sits at (152, 55) and the roll arc at (48, 55).
        mounted.fire_with_on_class("hk-mm3d-fov", "pointerdown", Box::new(pointer(152, 55)));
        mounted.fire_pointer("pointerdown", pointer(152, 55));
        mounted.fire_with_on_class("hk-mm3d-roll", "pointerdown", Box::new(pointer(48, 55)));
        mounted.fire_pointer("pointerdown", pointer(48, 55));
        assert!(scene.fov.seen().is_empty());
        assert!(scene.roll_to.seen().is_empty());
        assert!(scene.roll.seen().is_empty());
        minimap_3d_gizmo_drag_end();
    }

    #[test]
    fn minimap_3d_controller_ring_drag_rolls_the_swept_angle_and_wraps_the_seam() {
        minimap_3d_gizmo_drag_end();
        let scene = GizmoScene::default();
        let mounted = Mounted::new(gizmo_props(&scene));
        // The marker at twelve o'clock is ball (0, −44) ⇒ client (100, 11).
        mounted.fire_pointer("pointerdown", pointer(100, 11));
        assert!(matches!(
            minimap_3d_gizmo_drag(),
            Some(Minimap3DGizmoDrag::Roll { .. })
        ));
        // The marker's angle is `atan2(y, x)` in BALL units (y down), so
        // twelve o'clock is −90° and three o'clock is 0°. Vue's vector makes
        // that clockwise quarter in two +45° moves: ball (36, −36) and
        // ball (44, 0), i.e. client (136, 19) and (144, 55).
        mounted.fire_pointer("pointermove", pointer(136, 19));
        mounted.fire_pointer("pointermove", pointer(144, 55));
        mounted.fire_pointer("pointerup", pointer(144, 55));
        let rolled = scene.roll.seen();
        assert_eq!(rolled.len(), 2, "{rolled:?}");
        assert!((rolled[0] - 45.0).abs() < 1e-9, "{rolled:?}");
        assert!((rolled[1] - 45.0).abs() < 1e-9, "{rolled:?}");
        // The bar's read-out follows the writes.
        assert_eq!(minimap_3d_pending_roll(), Some(90.0));
        // Wrapping: a sweep across the −90° seam is a few degrees, never a
        // 350° lurch (the marker's own angle grows through 0).
        let before = (-4.0_f64).atan2(-49.84).to_degrees();
        let after = (-4.0_f64).atan2(-49.9999).to_degrees();
        let wrapped = wrap_roll_deg(after - before);
        assert!(wrapped.abs() < 10.0, "got {wrapped}");
        minimap_3d_set_pending_roll(None);
        minimap_3d_gizmo_drag_end();
    }

    #[test]
    fn minimap_3d_controller_axis_end_tap_flies_to_the_axis_view() {
        minimap_3d_gizmo_drag_end();
        let scene = GizmoScene::default();
        let mounted = Mounted::new(gizmo_props(&scene));
        // +X sits at ball (33, 0) ⇒ client (133, 55).
        mounted.fire_pointer("pointerdown", pointer(133, 55));
        assert!(matches!(
            minimap_3d_gizmo_drag(),
            Some(Minimap3DGizmoDrag::Press {
                axis: 0,
                sign: 1,
                ..
            })
        ));
        mounted.fire_pointer("pointerup", pointer(133, 55));
        assert_eq!(scene.axis_view.seen(), vec![(0, 1)]);
        // Only the press's flight cancel — the host decides whether the view
        // is reachable.
        assert_eq!(scene.cancel_flight.len(), 1);
        assert!(scene.steer.seen().is_empty());
        // The polar window that lets the host fly: the front pose's target
        // and distance.
        let view =
            minimap_3d_gizmo_axis_view(0, 1, [0.0, 0.0, 0.0], 20.0, 0.0, std::f64::consts::PI)
                .expect("+X is reachable");
        assert_eq!(view, [20.0, 0.0, 0.0]);
        minimap_3d_gizmo_drag_end();
    }

    #[test]
    fn minimap_3d_controller_press_that_travels_becomes_a_drag_not_a_snap() {
        minimap_3d_gizmo_drag_end();
        let scene = GizmoScene::default();
        let mounted = Mounted::new(gizmo_props(&scene));
        // +X at client (133, 55); a 10 px travel is past the 4 px slop.
        mounted.fire_pointer("pointerdown", pointer(133, 55));
        mounted.fire_pointer("pointermove", pointer(143, 55));
        mounted.fire_pointer("pointerup", pointer(143, 55));
        // Only the press's flight cancel — never an axis view.
        assert_eq!(scene.cancel_flight.len(), 1);
        assert!(scene.axis_view.seen().is_empty());
        // 10 px of travel: the first 4 are the tap slop, the other 6 orbit.
        assert_eq!(scene.steer.seen(), vec![(6.0, 0.0)]);
        minimap_3d_gizmo_drag_end();
    }

    #[test]
    fn minimap_3d_controller_wheel_dollies_by_the_controls_own_scale() {
        minimap_3d_gizmo_drag_end();
        let scene = GizmoScene::default();
        let mounted = Mounted::new(gizmo_props(&scene));
        mounted.fire_with("wheel", Box::new(wheel(-100.0, 0)));
        let seen = scene.dolly.seen();
        assert_eq!(seen.len(), 1);
        assert_eq!(seen[0].direction, GizmoDollyDirection::In);
        assert!((seen[0].scale - 0.95).abs() < 1e-12);
        mounted.fire_with("wheel", Box::new(wheel(100.0, 0)));
        assert_eq!(scene.dolly.seen()[1].direction, GizmoDollyDirection::Out);
        // Firefox: three lines.
        mounted.fire_with("wheel", Box::new(wheel(-3.0, 1)));
        assert!(
            (scene.dolly.seen()[2].scale - 0.95_f64.powf(0.48)).abs() < 1e-12,
            "{:?}",
            scene.dolly.seen()
        );
        // A dead wheel fires nothing… and the map's bar is not a zoom bar
        // here.
        mounted.fire_with("wheel", Box::new(wheel(0.0, 0)));
        assert_eq!(scene.dolly.len(), 3);
        // Each dolly cancels an in-flight camera flight first.
        assert_eq!(scene.cancel_flight.len(), 3);
        // The card still keeps the gesture off the board underneath.
        assert!(
            mounted
                .html()
                .contains(r#"<text class="hk-mm3d-roll-value" x="20" y="84">0°</text>"#)
        );
        minimap_3d_gizmo_drag_end();
    }

    #[test]
    fn minimap_3d_map_wheel_still_steps_nothing() {
        let scene = GizmoScene::default();
        let mounted = Mounted::new(Minimap3DProps {
            on_dolly: Some(scene.dolly.handler()),
            on_zoom_to: Some(scene.zoom_to.handler()),
            ..Default::default()
        });
        mounted.fire_with("wheel", Box::new(wheel(-100.0, 0)));
        assert!(scene.dolly.seen().is_empty());
        assert!(scene.zoom_to.seen().is_empty(), "map wheel steps nothing");
    }

    #[test]
    fn minimap_3d_controller_fov_is_the_concentric_arc_slider() {
        let scene = GizmoScene::default();
        let mounted = Mounted::new(gizmo_props(&scene));
        let html = mounted.html();
        assert!(html.contains(r#"class="hk-mm3d-fov-arc""#), "{html}");
        assert!(
            html.contains(r#"class="hk-mm3d-fov-track" d="M 26 45.03 A 52 52 0 0 0 26 -45.03""#),
            "{html}"
        );
        assert!(html.contains(r#"class="hk-mm3d-fov-hit" d="M 30 51.96 A 60 60 0 0 0 30 -51.96 L 25 -43.3 A 50 50 0 0 1 25 43.3 Z""#), "{html}");
        assert!(!html.contains(r#"class="hk-slider is-vertical""#), "{html}");
        assert!(html.contains(r#"aria-orientation="vertical""#), "{html}");
        assert!(html.contains(r#"aria-label="Field of view""#), "{html}");
        assert!(html.contains(r#"aria-valuemin="10""#), "{html}");
        assert!(html.contains(r#"aria-valuemax="120""#), "{html}");
        assert!(html.contains(r#"aria-valuenow="45""#), "{html}");
        assert!(html.contains(r#"aria-valuetext="45°""#), "{html}");
        assert!(
            html.contains(r#"<text class="hk-mm3d-fov-caption" x="180" y="30">FOV</text>"#),
            "{html}"
        );
        // A lens outside the ladder is SHOWN clamped …
        let clamped = GizmoScene {
            camera: Minimap3DCamera {
                fov: 5.0,
                ..Minimap3DCamera::default()
            },
            ..Default::default()
        };
        let html = Mounted::new(gizmo_props(&clamped)).html();
        assert!(html.contains(r#"aria-valuenow="10""#), "{html}");
        assert!(html.contains(">10°<"), "{html}");
        // … and never written back.
        assert!(clamped.fov.seen().is_empty());
    }

    #[test]
    fn minimap_3d_controller_fov_drag_releases_and_keyboard_steps() {
        minimap_3d_gizmo_drag_end();
        let scene = GizmoScene::default();
        let mounted = Mounted::new(gizmo_props(&scene));
        // MUT:arc-mirror-release — mid-arc is 65°, the upper end is 120°.
        // Ball (52, 0) ⇒ client (152, 55); the upper end ball (26, −45) ⇒
        // client (126, 10), and the lower side ⇒ client (126, 100).
        mounted.fire_with_on_class("hk-mm3d-fov", "pointerdown", Box::new(pointer(152, 55)));
        mounted.fire_pointer("pointerdown", pointer(152, 55));
        assert!(matches!(
            minimap_3d_gizmo_drag(),
            Some(Minimap3DGizmoDrag::Fov)
        ));
        assert_eq!(scene.fov.seen(), vec![65.0]);
        assert!(scene.steer.seen().is_empty());
        mounted.fire_pointer("pointermove", pointer(126, 10));
        assert_eq!(scene.fov.seen(), vec![65.0, 120.0]);
        mounted.fire_pointer("pointerup", pointer(126, 10));
        assert!(minimap_3d_gizmo_drag().is_none());
        mounted.fire_pointer("pointermove", pointer(126, 100));
        assert_eq!(scene.fov.seen(), vec![65.0, 120.0]);
        for (key, expected) in [("Home", 10.0), ("End", 120.0), ("PageDown", 41.0)] {
            mounted.fire_with_on_class(
                "hk-mm3d-fov",
                "keydown",
                Box::new(KeyboardEvent::default().key(key)),
            );
            assert_eq!(scene.fov.seen().last(), Some(&expected));
        }
        minimap_3d_gizmo_drag_end();
    }

    #[test]
    fn minimap_3d_controller_fov_pointercancel_releases() {
        minimap_3d_gizmo_drag_end();
        let scene = GizmoScene::default();
        let mounted = Mounted::new(gizmo_props(&scene));
        mounted.fire_with_on_class("hk-mm3d-fov", "pointerdown", Box::new(pointer(152, 55)));
        mounted.fire_pointer("pointerdown", pointer(152, 55));
        assert!(matches!(
            minimap_3d_gizmo_drag(),
            Some(Minimap3DGizmoDrag::Fov)
        ));
        // MUT:arc-mirror-pointercancel — cancellation must end the armed Fov drag.
        mounted.fire_with("pointercancel", Box::new(pointer(152, 55)));
        assert!(minimap_3d_gizmo_drag().is_none());
        mounted.fire_pointer("pointermove", pointer(126, 10));
        assert_eq!(scene.fov.seen(), vec![65.0]);
        minimap_3d_gizmo_drag_end();
    }

    #[test]
    fn minimap_3d_mode_toggle_dismisses_the_pop_and_reports_the_target() {
        minimap_3d_set_pending_roll(None);
        minimap_3d_gizmo_drag_begin(Minimap3DGizmoDrag::Fov);
        let scene = GizmoScene::default();
        let mounted = Mounted::new(gizmo_props(&scene));
        mounted.click_bar("Show minimap");
        // The pop and the in-flight gesture belong to the mode being left.
        assert_eq!(scene.slider_open.seen(), vec![false]);
        assert!(minimap_3d_gizmo_drag().is_none());
        assert_eq!(scene.mode_change.seen(), vec![Minimap3DMode::Map]);
        // And the other direction, from the map.
        let mounted = Mounted::new(Minimap3DProps {
            on_mode_change: Some(scene.mode_change.handler()),
            ..Default::default()
        });
        mounted.click_bar("Show view controller");
        assert_eq!(
            scene.mode_change.seen(),
            vec![Minimap3DMode::Map, Minimap3DMode::Gizmo]
        );
        minimap_3d_gizmo_drag_end();
        minimap_3d_set_pending_roll(None);
    }

    #[test]
    fn minimap_3d_renders_the_pending_roll_before_the_host_echoes_it() {
        minimap_3d_set_pending_roll(None);
        // Vue: `rollPending ?? gizmoView.rollDeg`.
        assert_eq!(minimap_3d_effective_roll(15.0), 15.0);
        minimap_3d_set_pending_roll(Some(30.0));
        assert_eq!(minimap_3d_effective_roll(15.0), 30.0);
        // A render that sees the echo confirms and clears it.
        let echoed = GizmoScene {
            roll_deg: 30.0,
            ..Default::default()
        };
        let html = Mounted::new(gizmo_props(&echoed)).html();
        assert!(
            html.contains(r#"<text class="hk-mm3d-roll-value" x="20" y="84">30°</text>"#),
            "{html}"
        );
        assert!(html.contains(r#"aria-valuetext="30°""#), "{html}");
        assert_eq!(minimap_3d_pending_roll(), None);
        assert_eq!(minimap_3d_effective_roll(30.0), 30.0);
        minimap_3d_set_pending_roll(None);
    }

    #[test]
    fn minimap_3d_controller_defaults_match_the_vue_props() {
        let props = Minimap3DProps::default();
        assert_eq!(props.mode, Minimap3DMode::Map);
        assert!(props.steerable);
        assert_eq!(props.roll_deg, 0.0);
        assert!(props.ball_rect.is_none());
        assert_eq!(props.camera, Minimap3DCamera::default());
        // The front pose Vue's `FRONT_VIEW` is built from.
        let camera = props.camera;
        assert_eq!(camera.position, [0.0, 0.0, 10.0]);
        assert_eq!(camera.target, [0.0, 0.0, 0.0]);
        assert_eq!(camera.forward, [0.0, 0.0, -1.0]);
        assert_eq!(camera.up, [0.0, 1.0, 0.0]);
        assert_eq!(camera.fov, 45.0);
        assert_eq!(camera.aspect, 1.0);
        assert!(props.on_mode_change.is_none());
        assert!(props.on_steer.is_none());
        assert!(props.on_roll.is_none());
        assert!(props.on_roll_to.is_none());
        assert!(props.on_axis_view.is_none());
        assert!(props.on_fov.is_none());
        assert!(props.on_dolly.is_none());
        assert!(props.on_cancel_flight.is_none());
    }

    #[test]
    fn minimap_3d_style_sheets_carry_the_controller_block() {
        let css = Minimap3DComponent::styles();
        for needle in [
            ".hk-mm3d-gizmo",
            ".hk-mm3d-gizmo-ball",
            ".hk-mm3d-gizmo-ring",
            ".hk-mm3d-gizmo-ring-hit",
            ".hk-mm3d-gizmo-outline",
            ".hk-mm3d-gizmo-axis",
            ".hk-mm3d-gizmo-handle",
            ".hk-mm3d-gizmo-disc",
            ".hk-mm3d-gizmo-letter",
            ".hk-mm3d-gizmo-roll-dot",
            // The two mirrored arc sliders: the roll one is NEW with the
            // 200×110 card, and every part of its rail has a rule.
            ".hk-mm3d-fov",
            ".hk-mm3d-fov-value",
            ".hk-mm3d-roll",
            ".hk-mm3d-roll-arc",
            ".hk-mm3d-roll-track",
            ".hk-mm3d-roll-fill",
            ".hk-mm3d-roll-hit",
            ".hk-mm3d-roll-thumb",
            ".hk-mm3d-roll-caption",
            ".hk-mm3d-roll-value",
            // The card is a 200×110 surface in both modes (the SCSS compiler
            // prints the ratio without spaces around the slash).
            "aspect-ratio: 200/110",
        ] {
            assert!(
                css.contains(needle),
                "the controller's sheet must carry {needle}"
            );
        }
        // The disabled read-out styling covers BOTH arcs (the SCSS compiler
        // drops the quotes around the attribute value).
        assert!(css.contains(".hk-mm3d-fov[aria-disabled=true]"), "{css}");
        assert!(css.contains(".hk-mm3d-roll[aria-disabled=true]"), "{css}");
        // The retired inert fourth slot left no rule behind.
        assert!(!css.contains("hk-mm-slot-placeholder"), "{css}");
        // The card width lives in the shared card sheet, so both cards stay
        // one size; this sheet carries no width override (user ruling
        // 2026-12-20).
        assert!(!css.contains(".hk-minimap3d[data-minimap-mode]"), "{css}");
    }

    #[test]
    fn minimap_3d_controller_lens_readout_is_a_whole_degree_over_the_clamped_lens() {
        // Vue: `clampGizmoFov(camera.fov, defaultFov)` feeds the slider and
        // `Math.round(fovDeg.value)°` is the read-out — a 44.6° lens is
        // shown as 45°, never as "44.6°".
        let lens = |fov: f64| {
            Mounted::new(gizmo_props(&GizmoScene {
                camera: Minimap3DCamera {
                    fov,
                    ..Minimap3DCamera::default()
                },
                ..Default::default()
            }))
            .html()
        };
        assert!(lens(44.6).contains(">45°<"), "{}", lens(44.6));
        assert!(lens(44.6).contains(r#"aria-valuenow="45""#));
        assert!(lens(120.0).contains(">120°<"));
        assert!(lens(200.0).contains(">120°<"), "clamped to the ceiling");
        assert!(lens(5.0).contains(">10°<"), "clamped to the floor");
        // A broken lens falls back to the board's default (45), never NaN.
        assert!(lens(f64::NAN).contains(">45°<"), "{}", lens(f64::NAN));
        assert!(lens(f64::NAN).contains(r#"aria-valuenow="45""#));
        assert_eq!(
            minimap_3d_fov_readout(&Minimap3DCamera {
                fov: 44.6,
                ..Minimap3DCamera::default()
            }),
            45.0
        );
        assert_eq!(minimap_3d_fov_value(&Minimap3DCamera::default()), 45.0);
        // JS `Math.round`: ties go toward +∞, negative halves included.
        assert_eq!(minimap_3d_gizmo_js_round(2.5), 3.0);
        assert_eq!(minimap_3d_gizmo_js_round(-2.5), -2.0);
        assert_eq!(minimap_3d_gizmo_js_round(f64::NAN), 0.0);
    }

    #[test]
    fn minimap_3d_controller_releases_every_roll_drag_edge_without_leaking_into_orbit() {
        // Vue: `releases every roll drag edge without leaking into orbit`.
        // Four ways a roll-arc drag can end — `pointerup`, `pointercancel`,
        // the card's `mouseleave` with the button already up (the outside
        // release), and an ordinary move on the arc — each leaves the card
        // with no gesture armed and no orbit stolen from the ball.
        for edge in ["up", "cancel", "leave"] {
            minimap_3d_set_pending_roll(None);
            minimap_3d_gizmo_drag_end();
            let scene = GizmoScene::default();
            let mounted = Mounted::new(gizmo_props(&scene));
            press_roll_arc(&mounted, RAIL_MID);
            assert_eq!(scene.roll_to.seen(), vec![0.0], "the press names 0°");
            mounted.fire_pointer("pointermove", roll_pointer(RAIL_PLUS_90));
            assert!(matches!(
                minimap_3d_gizmo_drag(),
                Some(Minimap3DGizmoDrag::RollArc)
            ));
            // The move wrote the absolute angle (and its delta) once.
            assert_eq!(scene.roll_to.seen(), vec![0.0, 90.0]);
            assert_eq!(scene.roll.seen(), vec![90.0]);
            // A render taken WHILE the drag is armed carries the presence
            // marker on the roll slider (Vue's `data-dragging` is reactive;
            // the mirror snapshots it at render time, so this is a fresh
            // mount of the same props).
            let during = Mounted::new(gizmo_props(&scene));
            let roll_node = during
                .element_with_class("hk-mm3d-roll")
                .expect("the roll slider");
            assert!(
                roll_node.attributes.contains_key("data-dragging"),
                "the roll slider carries data-dragging while the drag is armed"
            );
            match edge {
                "up" => mounted.fire_pointer("pointerup", roll_pointer(RAIL_PLUS_90)),
                "cancel" => {
                    mounted.fire_with("pointercancel", Box::new(roll_pointer(RAIL_PLUS_90)))
                }
                _ => {
                    // A mouseleave with `buttons == 0` (the release happened
                    // outside the card, where no pointerup reached it).
                    let mut leave = mouse(300, 55);
                    leave.buttons = 0;
                    mounted.fire_with("mouseleave", Box::new(leave));
                }
            }
            assert!(
                minimap_3d_gizmo_drag().is_none(),
                "{edge} must release the roll-arc drag"
            );
            // MUT:roll-release-edges — a post-release move must never change
            // the roll (and never become an orbit).
            mounted.fire_pointer("pointermove", roll_pointer(RAIL_FLOOR));
            assert_eq!(
                scene.roll_to.seen(),
                vec![0.0, 90.0],
                "{edge}: no write after the release"
            );
            assert_eq!(scene.roll.seen(), vec![90.0], "{edge}");
            assert!(
                scene.steer.seen().is_empty(),
                "{edge} never became an orbit"
            );
            minimap_3d_set_pending_roll(None);
            minimap_3d_gizmo_drag_end();
        }
    }

    #[test]
    fn minimap_3d_controller_roll_arc_picks_the_angle_outright() {
        minimap_3d_set_pending_roll(None);
        // Vue's `pickRoll(180)` from a −90° pose — now reached by pressing
        // the arc's head: the absolute target is reported, the shortest way
        // round is the delta, and the rail shows the picked seam side before
        // the host echoes it.
        assert_eq!(minimap_3d_pick_roll(180.0, -90.0), 180.0);
        assert_eq!(minimap_3d_effective_roll(-90.0), 180.0);
        assert_eq!(minimap_3d_gizmo_roll_delta(-90.0, 180.0), -90.0);
        // The next pick continues from the pending value, not the stale prop.
        assert_eq!(minimap_3d_pick_roll(-180.0, -90.0), -180.0);
        assert_eq!(minimap_3d_pending_roll(), Some(-180.0));
        minimap_3d_set_pending_roll(None);
        // … and the same pick through the real DOM: pressing the rail's head
        // from a level pose names +180° outright (never a relative step).
        minimap_3d_gizmo_drag_end();
        let scene = GizmoScene::default();
        let mounted = Mounted::new(gizmo_props(&scene));
        press_roll_arc(&mounted, RAIL_CEILING);
        assert_eq!(scene.roll_to.seen(), vec![180.0]);
        assert_eq!(scene.roll.seen(), vec![180.0]);
        assert_eq!(minimap_3d_pending_roll(), Some(180.0));
        // The foot names the other seam side (pending cleared first: from the
        // head's +180 the foot's −180 is the SAME pose, i.e. a zero delta).
        minimap_3d_set_pending_roll(None);
        let low = GizmoScene::default();
        let mounted = Mounted::new(gizmo_props(&low));
        press_roll_arc(&mounted, RAIL_FLOOR);
        assert_eq!(low.roll_to.seen(), vec![-180.0]);
        // The delta is the +180 seam again — the read-out keeps the picked side.
        assert_eq!(low.roll.seen(), vec![180.0]);
        assert_eq!(minimap_3d_pending_roll(), Some(-180.0));
        minimap_3d_set_pending_roll(None);
        minimap_3d_gizmo_drag_end();
    }

    #[test]
    fn minimap_3d_controller_composes_a_key_rung_and_an_arc_pick_in_one_unconfirmed_frame() {
        // MUT:C2-pick-base — Vue: "a keyboard rung with no frame after it,
        // then a drag to 60°: the absolute write is measured against the LIVE
        // roll, so the camera lands on 60 — not on 61".
        minimap_3d_set_pending_roll(None);
        minimap_3d_gizmo_drag_end();
        let scene = GizmoScene::default();
        let mounted = Mounted::new(gizmo_props(&scene));
        // A keyboard rung with no frame after it: pending against the prop
        // it was computed from (0), and the LIVE roll is already 1°.
        mounted.fire_with_on_class(
            "hk-mm3d-roll",
            "keydown",
            Box::new(KeyboardEvent::default().key("ArrowUp")),
        );
        assert_eq!(scene.roll_to.seen(), vec![1.0]);
        assert_eq!(scene.roll.seen(), vec![1.0]);
        assert_eq!(minimap_3d_pending_roll(), Some(1.0));
        let live = minimap_3d_effective_roll(0.0);
        assert_eq!(live, 1.0);
        // Now press the arc at 60° (ball angle 60° clockwise from twelve): its
        // delta is measured against the LIVE roll (1), so 59 — landing on 60,
        // never on 61.
        let before = scene.roll_to.seen().len();
        press_roll_arc(&mounted, RAIL_PLUS_60);
        assert_eq!(scene.roll_to.seen()[before], 60.0);
        assert_eq!(scene.roll.seen()[before], 59.0);
        assert_eq!(minimap_3d_pending_roll(), Some(60.0));
        assert_eq!(minimap_3d_effective_roll(0.0), 60.0);
        // The frame that re-measures (the echo moves) confirms and drops it.
        minimap_3d_confirm_roll(60.0);
        assert_eq!(minimap_3d_pending_roll(), None);
        assert_eq!(minimap_3d_effective_roll(60.0), 60.0);
        // The same composition on the kernels alone (no DOM): a +15° delta
        // then a pick at 60°.
        minimap_3d_set_pending_roll(None);
        assert_eq!(minimap_3d_commit_roll(0.0, 15.0), 15.0);
        assert_eq!(minimap_3d_pending_roll(), Some(15.0));
        let live = minimap_3d_effective_roll(0.0);
        assert_eq!(live, 15.0);
        assert_eq!(minimap_3d_gizmo_roll_delta(live, 60.0), 45.0);
        assert_eq!(minimap_3d_pick_roll(60.0, 0.0), 60.0);
        assert_eq!(minimap_3d_effective_roll(0.0), 60.0);
        minimap_3d_set_pending_roll(None);
        minimap_3d_gizmo_drag_end();
    }

    #[test]
    fn minimap_3d_controller_release_without_a_gesture_is_nobodys() {
        minimap_3d_set_pending_roll(None);
        minimap_3d_gizmo_drag_end();
        let scene = GizmoScene::default();
        let card = Mounted::new(gizmo_props(&scene));
        // Vue's `onUp` returns early when nothing is in flight: no snap.
        card.fire_pointer("pointerup", pointer(38, 55));
        assert!(scene.axis_view.seen().is_empty());
        assert!(!minimap_3d_gizmo_is_dragging());
    }
}
