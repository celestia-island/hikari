// packages/components/src/layout/scroll_scope.rs
//
// The scroll-scope / wheel-arbiter PURE half — the Rust counterpart of the
// pure functions in Vue's `packages/vue/src/composables/useScrollScope.ts`,
// which is the ONLY authority for the semantics: `wheelDeltaPixels`,
// `arbitrateWheel`, `remainingScrollRange`, `exhaustedToward` and the
// residual-relay arithmetic of `installScrollScopeArbitration`'s `onWheel`.
// This file is a line-for-line port — when Vue changes a rule, the change
// lands here in the same breath and the two stay one table.
//
// ── the 2026-12-28 ruling (superseding #1791) ──────────────────────────
//
// The slice it answers (2026-12): with a trackpad pointer resting on
// HkSidebar's body, every vertical wheel notch was consumed by the sidebar's
// own `overflow-y: auto` — the page stood still while the sidebar "scrolled".
// The #1791 ruling that followed — primary viewport first, the panel only
// once the primary was exhausted — was reported as a defect in turn
// (2026-12-28: "the sidebar has to wait for the content to scroll to its
// end"). The 2026-12-28 USER RULING supersedes it: the POINTER'S surface goes
// first, with a same-event hand-off. The panel under the pointer keeps the
// gesture while it still has range; when it runs out the primary takes the
// event, and a gesture that runs past the panel's end feeds its residual
// straight on to the primary inside the SAME event.
//
// Vocabulary (Vue: the module header's):
//   - SCOPE — one composed view's scroll scope (Vue: provided by HkFaceShell
//     in document mode; stage mode provides NOTHING — its faces own their
//     scrolling and no arbiter may second-guess it). On the Rust half the
//     markers are `data-hk-scroll-scope` on the shell root and
//     `data-hk-scroll-role` on each participating scroller.
//   - PRIMARY — the view's main content viewport (FaceShell's
//     `div.s-admin-shell-scroll`). The RELAY target: the arbiter feeds it the
//     gesture once the pointer's panel is exhausted toward it, or the
//     residual of a gesture the panel could not absorb.
//   - PANEL — a side region (the sidebar body — the pointer's own surface):
//     its wheel events may be driven by the arbiter while it has range, and
//     handed off to the primary when it does not.
//   - OVERLAY — everything else (modals, popovers, selects, tables). Never
//     arbitrated: a popup's wheel is the pointer's most specific intent.
//
// ── the arbiter decision table (in order — the first hit wins) ─────────
//
//   1. ctrl/meta held                     → native (browser zoom chord)
//   2. deltaY = 0 or |deltaX| > |deltaY|  → native (horizontal intent;
//      deltaMode scaling multiplies BOTH axes by the same factor, so the
//      dominance comparison is scale-invariant and runs on raw deltas)
//   3. no registered element in `path`    → native
//   4. deepest hit's role ≠ panel         → native (primary/overlay are
//      already the pointer's best intent)
//   5. the deepest hit is a panel EXHAUSTED toward the gesture (remaining
//      range ≤ 0.5px) with a primary that has more than ε of range toward the
//      gesture → scroll{first: primary, second: null}: the WHOLE converted
//      pixel distance goes to the primary (a remainder past the primary's own
//      end is dropped). Otherwise → native — the panel keeps the event, and
//      its `overscroll-behavior: contain` already blocks chaining. (An
//      unscrollable panel lands here too: its range is 0 ≤ ε.)
//   6. the deepest hit is a panel with range toward the gesture (> 0.5px) and
//      a primary with more than ε of range toward the gesture →
//      scroll{first: panel, second: primary}: the shell drives the panel by
//      the gesture's pixel distance CLAMPED to the panel's remaining range and
//      feeds the residual straight into the primary inside the SAME event —
//      itself clamped to the primary's remaining range. Otherwise → native —
//      the panel scrolls natively and nobody can take the residual.
//
// ANY verdict needs a usable primary — present with more than ε of range
// toward the gesture; without one the event is native, so a panel with range
// scrolls natively and nothing can relay a residual.
//
// ── the scroll the shell performs (`plan_scroll`) ─────────────────────
//
// Mirrors `installScrollScopeArbitration`'s `onWheel` body: the gesture's
// pixel distance is `wheel_delta_pixels(event, primary.client_height)` — ONE
// page is one PRIMARY viewport whichever scroller the verdict names (adv R1
// S2-1: a basis following `first` jumped 500px→300px across a 0.5px ε
// boundary in page mode). `down = y >= 0`; `requested = |y|`; the first
// scroller gets `applied = min(requested, remaining(first, down))`; the
// residual (`requested - applied`) rides into the second only as far as that
// scroller still has range, and only when its share clears the ε floor (the
// ≤ ε floor keeps a deterministic no-op `scrollBy` off the wire). A residual
// the second cannot travel drops — native chaining would hand it to ancestors,
// which the ruling has no reach into.
//
// Known boundary (accepted for the slice, Vue R1): step 2 lets only a
// vertical-dominant (or tied) gesture arbitrate. A diagonal gesture whose
// |deltaX| DOMINATES goes native; today's panels are vertical-only scrollers.
// Vertical only, by construction: no horizontal delta is ever arbitrated, and
// deltaMode conversion feeds only the scrolled DISTANCE, never a decision.
//
// ── slice boundary ─────────────────────────────────────────────────────
//
// PURE ONLY: no DOM, no listener, no `preventDefault`, no registration. The
// DOM half is its own slice: it watches the markers `FaceShell` renders
// (`data-hk-scroll-scope` on the shell root; `data-hk-scroll-role="primary"`
// on the content viewport; a host marks a sidebar scroller
// `data-hk-scroll-role="panel"` because this crate ships no HkSidebar
// mirror), builds a [`RegistrySnapshot`] plus the pointer's element path,
// reads the geometries, calls [`arbitrate_wheel`] and then [`plan_scroll`].
// On wasip2 a plan's delta is applied as `set_element_scroll_top(current +
// delta)` — the synchronous equivalent of Vue's `scrollBy({top, behavior:
// "auto"})`, which tairitsu-web does not expose.

/// One line-pixel of a Firefox line-mode wheel (`delta_mode == 1`): the same 40
/// the Vue side shares between `useOptionStrip.ts`'s `WHEEL_LINE_PX` and
/// `useScrollScope.ts`'s `SCROLL_WHEEL_LINE_PX`; a second literal here would let
/// the two drift apart silently.
pub const WHEEL_LINE_PX: f64 = 40.0;

/// Vue `useScrollScope.ts`'s own name for [`WHEEL_LINE_PX`], kept so a reader
/// keyed on the Vue export finds the same constant.
pub const SCROLL_WHEEL_LINE_PX: f64 = WHEEL_LINE_PX;

/// Sub-pixel slack for measuring "no range left" (Vue: the module-private
/// `EXHAUSTED_EPSILON_PX`): a fraction of a pixel cannot render as scroll travel,
/// so reading it as range would spend the gesture on an invisible move. The R1
/// fix retired the old ±1px window, which read a real 1px of remaining travel as
/// exhausted and swallowed the viewport's last pixel.
pub const EXHAUSTED_EPSILON_PX: f64 = 0.5;

/// A scroller's role in its scope (Vue: `ScrollRole`). Only [`ScrollRole::Panel`]
/// is ever arbitrated — a pointer over the primary or over an overlay is already
/// pointing at its most specific scroller.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ScrollRole {
    /// The view's main content viewport (Vue: HkScrollContainer's viewport;
    /// Rust: FaceShell's `div.s-admin-shell-scroll`).
    Primary,
    /// A side region — the sidebar body, the pointer's own surface.
    Panel,
    /// Everything else (modals, popovers, selects, tables): a registered role
    /// the arbiter leaves to native scrolling.
    Overlay,
}

impl ScrollRole {
    /// The DOM-marker spelling (`data-hk-scroll-role` value).
    pub fn as_str(self) -> &'static str {
        match self {
            ScrollRole::Primary => "primary",
            ScrollRole::Panel => "panel",
            ScrollRole::Overlay => "overlay",
        }
    }

    /// Parse a `data-hk-scroll-role` marker value. An unknown spelling is `None`
    /// — an element whose marker names no role is not in the registry (Vue: an
    /// element with no registry entry is not arbitrated).
    pub fn from_token(token: &str) -> Option<Self> {
        match token {
            "primary" => Some(ScrollRole::Primary),
            "panel" => Some(ScrollRole::Panel),
            "overlay" => Some(ScrollRole::Overlay),
            _ => None,
        }
    }
}

/// A scroller's identity inside a scope snapshot: the DOM layer's element handle
/// (`event.target` / the WIT element id on wasip2; a test picks any number). Vue
/// keys its registry Map by the ELEMENT itself; the pure half carries that
/// identity as an id so a snapshot serializes.
pub type ScrollerId = u64;

/// The three geometry numbers the arbiter and planner read off one scroller
/// (Vue: `el.scrollTop`, `el.scrollHeight`, `el.clientHeight`).
///
/// FINITE INPUT PREMISE: these are CSSOM layout values, finite by construction.
/// Rust's `f64::min`/`max` drop a NaN operand while JavaScript's `Math.min`/`max`
/// propagate it, so a NaN geometry has no Vue-equivalent answer; none is
/// reachable from the DOM half and none is promised here.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct ScrollGeometry {
    /// `el.scrollTop` — how far the scroller is already scrolled.
    pub scroll_top: f64,
    /// `el.scrollHeight` — the scroller's full content height.
    pub scroll_height: f64,
    /// `el.clientHeight` — the scroller's visible viewport height (also the
    /// page-mode conversion basis when this scroller is the primary).
    pub client_height: f64,
}

/// A scroller the arbiter or planner can name: its identity plus the geometry
/// measured on it. (Vue holds the ELEMENT and reads geometry live; the pure half
/// takes the measured snapshot instead.)
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Scroller {
    /// The scroller's element identity.
    pub element: ScrollerId,
    /// The geometry measured on that element.
    pub geometry: ScrollGeometry,
}

/// One live registration in the scope snapshot (Vue: a `Map<HTMLElement,
/// ScrollRole>` entry, plus the geometry read from that element).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct RegistryEntry {
    /// The registered element's identity.
    pub element: ScrollerId,
    /// The role it registered with.
    pub role: ScrollRole,
    /// The geometry measured on it.
    pub geometry: ScrollGeometry,
}

/// A read-only snapshot of the scope's live registry (Vue: `ScrollScopeRegistry`,
/// the Map of participating scrollers). Pairs of element id, role and geometry
/// are the form the DOM layer can feed directly; a re-registration of the same
/// element updates its pair in place, so the LAST entry for an id wins (Vue's
/// `Map.set`).
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct RegistrySnapshot<'a> {
    entries: &'a [RegistryEntry],
}

impl<'a> RegistrySnapshot<'a> {
    /// Snapshot `entries`. Duplicate element ids are legal: the last entry wins,
    /// mirroring a Map whose `set` replaced the earlier registration.
    pub const fn new(entries: &'a [RegistryEntry]) -> Self {
        Self { entries }
    }

    /// The entry registered for `element`; the last registration wins.
    pub fn entry(&self, element: ScrollerId) -> Option<&'a RegistryEntry> {
        self.entries
            .iter()
            .rev()
            .find(|entry| entry.element == element)
    }

    /// The DEEPEST registered element along `path` — `path` runs innermost →
    /// outermost (Vue: `event.composedPath()`; on the Rust half the target chain
    /// or the composed handles), so the FIRST id the snapshot knows is the
    /// deepest hit. `None` when nothing on the path is registered.
    pub fn deepest(&self, path: &[ScrollerId]) -> Option<&'a RegistryEntry> {
        path.iter().find_map(|element| self.entry(*element))
    }
}

/// The minimal wheel-event surface the pure arbiter reads (Vue: `WheelEventLike`
/// minus `composedPath()`, which the pure half takes as the separate `path`
/// argument). `delta_mode`: 0 pixels, 1 lines, 2 pages (3 viewport passes
/// through like 0) — `tairitsu_vdom::WheelEvent.delta_mode`'s spelling.
///
/// FINITE INPUT PREMISE: `delta_x`/`delta_y` are finite browser-converted
/// numbers; a NaN delta has no Vue-equivalent answer under Rust's `min`/`max`
/// rules and is neither reachable nor promised here.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct WheelInput {
    /// Horizontal delta, in `delta_mode`'s unit.
    pub delta_x: f64,
    /// Vertical delta, in `delta_mode`'s unit.
    pub delta_y: f64,
    /// 0 pixels, 1 lines, 2 pages, 3 viewport.
    pub delta_mode: u32,
    /// ctrl held — a zoom chord, never a scroll intent.
    pub ctrl_key: bool,
    /// meta held — a zoom chord, never a scroll intent.
    pub meta_key: bool,
}

/// A wheel gesture's deltas normalized into CSS pixels (Vue:
/// `wheelDeltaPixels`'s `{x, y}`).
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct WheelPixels {
    /// Horizontal pixel delta.
    pub x: f64,
    /// Vertical pixel delta.
    pub y: f64,
}

/// The outcome of [`arbitrate_wheel`] (Vue: `WheelArbitration`). `Native` is
/// untouched browser behaviour; a `Scroll` verdict names the FIRST scroller the
/// shell drives — the deepest panel under the pointer, or the primary when that
/// panel is exhausted toward the gesture — and the SECOND scroller the residual
/// may ride on to (the primary, when the panel took the gesture and can relay;
/// `None` only when the primary took the whole event — a panel gesture with
/// nobody to relay to is NATIVE, never a verdict).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum WheelArbitration {
    /// Leave the event to the browser.
    Native,
    /// Drive `first`, then feed the residual to `second` when one is named.
    Scroll {
        /// The scroller the shell drives FIRST (Vue: `verdict.first`).
        first: ScrollerId,
        /// The scroller the residual may ride on to, if any.
        second: Option<ScrollerId>,
    },
}

/// The scroll the shell performs for a `Scroll` verdict: signed deltas already
/// clamped to each scroller's remaining range.
///
/// The deltas are the `top` of Vue's `scrollBy({top, behavior: "auto"})` — on
/// wasip2, ADD them to the scroller's `scroll_top` (`get_element_scroll_top`,
/// then `set_element_scroll_top`).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct ScrollPlan {
    /// The verdict's `first` scroller.
    pub first: ScrollerId,
    /// Signed pixels to write to `first` (positive toward the content's end,
    /// negative toward its start).
    pub first_delta: f64,
    /// The residual ride: the verdict's `second` scroller and its signed share,
    /// present ONLY when the share clears the ε floor (Vue:
    /// `secondShare > EXHAUSTED_EPSILON_PX` keeps a deterministic no-op
    /// `scrollBy` off the wire).
    pub second: Option<(ScrollerId, f64)>,
}

/// Normalize a wheel event's deltas into CSS pixels (Vue: `wheelDeltaPixels`).
/// `delta_mode` 0 passes through; 1 (lines) scales by [`SCROLL_WHEEL_LINE_PX`];
/// 2 (pages — effectively extinct, kept for honesty) scales by the page height
/// in pixels, passing through untouched when no measurable page height is
/// available (a zero-height scroller cannot scroll anyway).
pub fn wheel_delta_pixels(event: &WheelInput, page_px: f64) -> WheelPixels {
    let factor = if event.delta_mode == 1 {
        SCROLL_WHEEL_LINE_PX
    } else if event.delta_mode == 2 && page_px > 0.0 {
        page_px
    } else {
        1.0
    };
    WheelPixels {
        x: event.delta_x * factor,
        y: event.delta_y * factor,
    }
}

/// How many pixels `geometry` can still travel toward the gesture's direction:
/// UP measures the distance to the content's top, DOWN the distance to its
/// bottom. Never negative (Vue: `remainingScrollRange`).
pub fn remaining_scroll_range(geometry: &ScrollGeometry, down: bool) -> f64 {
    let max = geometry.scroll_height - geometry.client_height;
    if down {
        (max - geometry.scroll_top).max(0.0)
    } else {
        geometry.scroll_top.max(0.0)
    }
}

/// Whether `geometry` is EXHAUSTED toward the gesture's direction: at most ε
/// (0.5px) of sub-pixel travel remains — unrenderable as a scroll, which is what
/// hands a panel's gesture to the primary, and what decides whether either
/// scroller may take (or relay) the gesture at all (Vue: `exhaustedToward`).
pub fn exhausted_toward(geometry: &ScrollGeometry, down: bool) -> bool {
    remaining_scroll_range(geometry, down) <= EXHAUSTED_EPSILON_PX
}

/// The PURE arbiter (Vue: `arbitrateWheel`). Reads only the registry snapshot,
/// the pointer's element path, the primary's scroll geometry and the event's own
/// numbers — performs no scrolling, prevents nothing. The shell performs the
/// scroll [`plan_scroll`] returns.
///
/// `path` runs innermost → outermost (Vue: `event.composedPath()`); `primary` is
/// the scope's primary scroller (Vue: `scope.primary.value`, `None` when none is
/// registered). The verdict names element ids where Vue names the elements
/// themselves.
///
/// See the module header for the full decision table.
pub fn arbitrate_wheel(
    registry: RegistrySnapshot<'_>,
    path: &[ScrollerId],
    primary: Option<&Scroller>,
    event: &WheelInput,
) -> WheelArbitration {
    // 1. A ctrl/meta wheel is a zoom chord, never a scroll intent.
    if event.ctrl_key || event.meta_key {
        return WheelArbitration::Native;
    }
    // 2. Vertical intent only. (Delta scaling is per-EVENT, so both axes share
    //    one delta_mode and one factor — the raw comparison is the normalized
    //    one.) Documented boundary: a DIAGONAL gesture whose |deltaX| dominates
    //    goes native — the panel scrolls that form natively (module header).
    if event.delta_y == 0.0 || event.delta_x.abs() > event.delta_y.abs() {
        return WheelArbitration::Native;
    }
    // 3. Deepest registered element under the pointer: `path` runs innermost →
    //    outermost, so the FIRST registry hit is the deepest.
    let Some(deepest) = registry.deepest(path) else {
        return WheelArbitration::Native;
    };
    // 4. Only panels arbitrate — a pointer over the primary or over an overlay
    //    is already pointing at its most specific scroller.
    if deepest.role != ScrollRole::Panel {
        return WheelArbitration::Native;
    }
    // 5/6. Pointer surface first (2026-12-28 ruling, superseding #1791's
    //    primary-first table): the panel under the pointer takes the gesture
    //    while it has range toward the gesture, and the primary is the relay /
    //    the taker once that range is gone. ANY verdict needs a usable primary —
    //    present with more than ε of range toward the gesture; without one the
    //    event is native, so a panel with range scrolls natively and its
    //    `overscroll-behavior: contain` stops the chain at its edge.
    let down = event.delta_y > 0.0;
    let usable_primary = primary.filter(|scroller| !exhausted_toward(&scroller.geometry, down));
    if exhausted_toward(&deepest.geometry, down) {
        // 5. The panel is at its edge toward the gesture: the primary takes the
        //    WHOLE converted pixel distance (the shell drops a remainder past the
        //    primary's own end). Without a usable primary the panel keeps the
        //    event whole.
        return match usable_primary {
            Some(primary) => WheelArbitration::Scroll {
                first: primary.element,
                second: None,
            },
            None => WheelArbitration::Native,
        };
    }
    // 6. The panel has room: it goes FIRST, together with the primary as the
    //    relay for whatever the panel cannot absorb within the same event.
    //    Without a usable primary there is nobody to relay to — native.
    match usable_primary {
        Some(primary) => WheelArbitration::Scroll {
            first: deepest.element,
            second: Some(primary.element),
        },
        None => WheelArbitration::Native,
    }
}

/// The scroll the shell performs for a [`WheelArbitration`] verdict (Vue:
/// `installScrollScopeArbitration`'s `onWheel` scroll arithmetic). `None` for
/// [`WheelArbitration::Native`] — there is nothing to scroll.
///
/// `primary` is the live primary scroller — the verdict guarantees one on every
/// `Scroll` branch — and `panel` is the deepest registered panel the verdict was
/// arbitrated from (its id is `verdict.first` when the panel leads, and the
/// primary's id is `verdict.second` when the residual rides over). A verdict
/// naming an id neither scroller carries yields `None`: both ids are resolved up
/// front, so an unknown relay id fails the whole plan even when the residual is
/// zero.
///
/// The shell calls `event.preventDefault()` exactly when this returns `Some`
/// (Vue: `preventDefault` sits on the scroll branch only — a native decision
/// never prevents the event).
pub fn plan_scroll(
    verdict: WheelArbitration,
    event: &WheelInput,
    primary: &Scroller,
    panel: &Scroller,
) -> Option<ScrollPlan> {
    let WheelArbitration::Scroll { first, second } = verdict else {
        return None;
    };
    // The scroll. The verdict guarantees `first` has more than ε of range
    // toward the gesture, so `applied` is positive — and a LIVE primary (both
    // scroll branches require one), so the page-mode conversion basis is ALWAYS
    // the primary's height: one page is one primary viewport whether the gesture
    // lands on the panel, on the primary, or crosses the hand-off mid-gesture
    // (Vue: `primary ? primary.clientHeight : first.clientHeight`).
    let pixels = wheel_delta_pixels(event, primary.geometry.client_height);
    let down = pixels.y >= 0.0;
    let requested = pixels.y.abs();
    let applied = requested.min(remaining_scroll_range(
        scroller_geometry(first, primary, panel)?,
        down,
    ));
    let residual = requested - applied;
    // Resolve the relay id BEFORE any residual check: a verdict naming an id
    // neither scroller carries yields `None` whole, not a plan with its relay
    // silently dropped — so an unknown second id fails the plan even when the
    // residual is empty.
    let second_geometry = match second {
        Some(id) => Some((id, scroller_geometry(id, primary, panel)?)),
        None => None,
    };
    let second = second_geometry.and_then(|(id, geometry)| {
        if residual <= 0.0 {
            return None;
        }
        // The residual rides on into the SECOND scroller only as far as that
        // scroller still has range: native chaining would hand the remainder to
        // ancestors, which this ruling has no reach into — a direction the relay
        // cannot travel simply drops the residual. The ≤ ε floor keeps the
        // deterministic no-op `scrollBy` off the wire.
        let second_room = remaining_scroll_range(geometry, down);
        let second_share = residual.min(second_room);
        if second_share > EXHAUSTED_EPSILON_PX {
            Some((id, signed(second_share, down)))
        } else {
            None
        }
    });
    Some(ScrollPlan {
        first,
        first_delta: signed(applied, down),
        second,
    })
}

/// The geometry a verdict's element id names, when the id is one of the two the
/// arbiter can name (the primary or the deepest panel).
fn scroller_geometry<'a>(
    id: ScrollerId,
    primary: &'a Scroller,
    panel: &'a Scroller,
) -> Option<&'a ScrollGeometry> {
    if id == primary.element {
        Some(&primary.geometry)
    } else if id == panel.element {
        Some(&panel.geometry)
    } else {
        None
    }
}

/// Sign a magnitude toward the gesture: `down` writes `+magnitude`, up writes
/// `-magnitude` (Vue: `down ? magnitude : -magnitude`).
fn signed(magnitude: f64, down: bool) -> f64 {
    if down { magnitude } else { -magnitude }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A mid-range scrollable primary: a 500px window over 1000px content,
    /// parked at 100px — 100px of upward range, 400px of downward range
    /// (Vue's `SCROLLABLE` fixture).
    const SCROLLABLE: ScrollGeometry = ScrollGeometry {
        scroll_top: 100.0,
        scroll_height: 1000.0,
        client_height: 500.0,
    };

    /// A mid-range scrollable panel: a 300px window over 1000px content,
    /// parked mid-way — 200px of upward range, 500px of downward range
    /// (Vue's `PANEL_MID` fixture).
    const PANEL_MID: ScrollGeometry = ScrollGeometry {
        scroll_top: 200.0,
        scroll_height: 1000.0,
        client_height: 300.0,
    };

    const PRIMARY_ID: ScrollerId = 1;
    const PANEL_ID: ScrollerId = 2;

    fn geometry(scroll_top: f64, scroll_height: f64, client_height: f64) -> ScrollGeometry {
        ScrollGeometry {
            scroll_top,
            scroll_height,
            client_height,
        }
    }

    fn scroller(element: ScrollerId, geometry: ScrollGeometry) -> Scroller {
        Scroller { element, geometry }
    }

    /// The scope's primary fixture (Vue: the `primary()` helper).
    fn primary() -> Scroller {
        scroller(PRIMARY_ID, SCROLLABLE)
    }

    fn entry(element: ScrollerId, role: ScrollRole, geometry: ScrollGeometry) -> RegistryEntry {
        RegistryEntry {
            element,
            role,
            geometry,
        }
    }

    fn panel_entry(geometry: ScrollGeometry) -> RegistryEntry {
        entry(PANEL_ID, ScrollRole::Panel, geometry)
    }

    /// A wheel event with only `delta_y` set (Vue: `fakeWheel({ deltaY })`).
    fn wheel(delta_y: f64) -> WheelInput {
        WheelInput {
            delta_y,
            ..WheelInput::default()
        }
    }

    /// The panel leads a gesture it can travel; the primary is its relay
    /// (Vue: `scroll(panel, prim)`).
    fn scroll_first_panel() -> WheelArbitration {
        WheelArbitration::Scroll {
            first: PANEL_ID,
            second: Some(PRIMARY_ID),
        }
    }

    /// An exhausted panel hands the whole gesture to the primary, no relay
    /// (Vue: `scroll(prim, null)`).
    fn scroll_first_primary() -> WheelArbitration {
        WheelArbitration::Scroll {
            first: PRIMARY_ID,
            second: None,
        }
    }

    // ── wheelDeltaPixels (deltaMode conversion) ─────────────────────────

    #[test]
    fn wheel_delta_pixels_passes_delta_mode_0_through_untouched() {
        let event = WheelInput {
            delta_x: -12.0,
            delta_y: 100.0,
            ..WheelInput::default()
        };
        assert_eq!(
            wheel_delta_pixels(&event, 480.0),
            WheelPixels { x: -12.0, y: 100.0 }
        );
    }

    #[test]
    fn wheel_delta_pixels_scales_line_mode_by_the_shared_constant() {
        assert_eq!(WHEEL_LINE_PX, 40.0);
        assert_eq!(SCROLL_WHEEL_LINE_PX, WHEEL_LINE_PX);
        let event = WheelInput {
            delta_x: 2.0,
            delta_y: 3.0,
            delta_mode: 1,
            ..WheelInput::default()
        };
        assert_eq!(
            wheel_delta_pixels(&event, 480.0),
            WheelPixels { x: 80.0, y: 120.0 }
        );
    }

    #[test]
    fn wheel_delta_pixels_scales_page_mode_by_the_page_height() {
        let event = WheelInput {
            delta_y: 1.0,
            delta_mode: 2,
            ..WheelInput::default()
        };
        assert_eq!(
            wheel_delta_pixels(&event, 480.0),
            WheelPixels { x: 0.0, y: 480.0 }
        );
    }

    #[test]
    fn wheel_delta_pixels_passes_page_mode_through_without_a_measurable_page() {
        let event = WheelInput {
            delta_y: 1.0,
            delta_mode: 2,
            ..WheelInput::default()
        };
        assert_eq!(
            wheel_delta_pixels(&event, 0.0),
            WheelPixels { x: 0.0, y: 1.0 }
        );
    }

    #[test]
    fn wheel_delta_pixels_passes_viewport_mode_and_negative_pages_through() {
        // Vue has no deltaMode 3 branch: a viewport-mode (3) event falls
        // through the factor-1 path exactly like mode 0.
        let viewport = WheelInput {
            delta_x: 2.0,
            delta_y: 7.0,
            delta_mode: 3,
            ..WheelInput::default()
        };
        assert_eq!(
            wheel_delta_pixels(&viewport, 480.0),
            WheelPixels { x: 2.0, y: 7.0 }
        );
        // A negative page height is not measurable either: mode 2 falls
        // through untouched, the same as the zero-page path above.
        let page = WheelInput {
            delta_y: 1.0,
            delta_mode: 2,
            ..WheelInput::default()
        };
        assert_eq!(
            wheel_delta_pixels(&page, -480.0),
            WheelPixels { x: 0.0, y: 1.0 }
        );
    }

    // ── the remaining / exhausted helpers ───────────────────────────────

    #[test]
    fn remaining_scroll_range_measures_both_directions_and_clamps_at_zero() {
        assert_eq!(remaining_scroll_range(&PANEL_MID, true), 500.0);
        assert_eq!(remaining_scroll_range(&PANEL_MID, false), 200.0);
        // An over-scrolled position reports no range instead of a negative one.
        let over = geometry(1200.0, 1000.0, 300.0);
        assert_eq!(remaining_scroll_range(&over, true), 0.0);
        // An unscrollable scroller has zero range either way.
        let fits = geometry(0.0, 1000.0, 1000.0);
        assert_eq!(remaining_scroll_range(&fits, true), 0.0);
        assert_eq!(remaining_scroll_range(&fits, false), 0.0);
    }

    #[test]
    fn exhausted_toward_sits_on_the_half_pixel_epsilon() {
        // 0.5px of downward room is the boundary itself → exhausted; 0.6px is not.
        assert!(exhausted_toward(&geometry(699.5, 1000.0, 300.0), true));
        assert!(!exhausted_toward(&geometry(699.4, 1000.0, 300.0), true));
        // The upward mirror: 0.5px below the top is exhausted, 0.6px is not.
        assert!(exhausted_toward(&geometry(0.5, 1000.0, 300.0), false));
        assert!(!exhausted_toward(&geometry(0.6, 1000.0, 300.0), false));
    }

    #[test]
    fn role_tokens_round_trip_through_the_dom_marker_spelling() {
        for (role, token) in [
            (ScrollRole::Primary, "primary"),
            (ScrollRole::Panel, "panel"),
            (ScrollRole::Overlay, "overlay"),
        ] {
            assert_eq!(role.as_str(), token);
            assert_eq!(ScrollRole::from_token(token), Some(role));
        }
        assert_eq!(ScrollRole::from_token(""), None);
        assert_eq!(ScrollRole::from_token("sidebar"), None);
    }

    #[test]
    fn the_snapshot_names_the_deepest_registered_element_on_the_path() {
        let registry = [
            panel_entry(PANEL_MID),
            entry(3, ScrollRole::Overlay, ScrollGeometry::default()),
        ];
        let snapshot = RegistrySnapshot::new(&registry);
        // Innermost → outermost: the overlay sits closer to the pointer than
        // the panel, so it is the deepest hit.
        let hit = snapshot.deepest(&[9, 3, PANEL_ID]).expect("the overlay");
        assert_eq!(hit.element, 3);
        assert_eq!(hit.role, ScrollRole::Overlay);
        let hit = snapshot.deepest(&[9, PANEL_ID]).expect("the panel");
        assert_eq!(hit.element, PANEL_ID);
        assert_eq!(snapshot.deepest(&[9, 8]), None);
        assert_eq!(
            snapshot.entry(PANEL_ID).map(|entry| entry.role),
            Some(ScrollRole::Panel)
        );
        assert_eq!(snapshot.entry(9), None);
    }

    // ── arbitrateWheel — the pure decision table ────────────────────────

    // MUT:panel-first — the #1791 primary-first table named the primary as the
    // first scroller here; only the 2026-12-28 pointer-surface-first table
    // names the pointer's panel first with the primary as its relay, so
    // restoring the old table reds this test.
    #[test]
    fn a_travelable_panel_takes_the_gesture_and_names_the_primary_as_its_relay() {
        let panel = [panel_entry(PANEL_MID)];
        let prim = primary();
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                Some(&prim),
                &wheel(100.0)
            ),
            scroll_first_panel()
        );
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                Some(&prim),
                &wheel(-100.0)
            ),
            scroll_first_panel()
        );
    }

    // MUT:exhausted-panel-takes-primary — the #1791 table redirected a panel
    // gesture without ever looking at the panel's range; the new table hands an
    // EXHAUSTED panel's gesture to the primary with NO relay, so restoring the
    // old table reds this test in both directions.
    #[test]
    fn an_exhausted_panel_hands_the_whole_gesture_to_the_primary_with_no_relay() {
        let panel = [panel_entry(ScrollGeometry::default())];
        let prim = primary();
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                Some(&prim),
                &wheel(100.0)
            ),
            scroll_first_primary()
        );
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                Some(&prim),
                &wheel(-100.0)
            ),
            scroll_first_primary()
        );
    }

    #[test]
    fn the_panel_edge_is_direction_specific() {
        // The bottom edge (scrollTop 700 over 1000px content, 300px window):
        // DOWN is exhausted and hands over, UP still scrolls the panel first.
        let panel = [panel_entry(geometry(700.0, 1000.0, 300.0))];
        let prim = primary();
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                Some(&prim),
                &wheel(-100.0)
            ),
            scroll_first_panel()
        );
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                Some(&prim),
                &wheel(100.0)
            ),
            scroll_first_primary()
        );
    }

    #[test]
    fn a_panel_with_range_and_no_usable_primary_stays_native() {
        let panel = [panel_entry(PANEL_MID)];
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                None,
                &wheel(100.0)
            ),
            WheelArbitration::Native
        );
        let exhausted_primary = scroller(PRIMARY_ID, geometry(500.0, 1000.0, 500.0));
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                Some(&exhausted_primary),
                &wheel(100.0)
            ),
            WheelArbitration::Native
        );
        // Direction-specific: the same bottom-edge primary has room UP, so an
        // upward gesture still has its relay partner.
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                Some(&exhausted_primary),
                &wheel(-100.0)
            ),
            WheelArbitration::Scroll {
                first: PANEL_ID,
                second: Some(PRIMARY_ID)
            }
        );
    }

    #[test]
    fn an_exhausted_panel_with_no_usable_primary_is_native() {
        let panel = [panel_entry(ScrollGeometry::default())];
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                None,
                &wheel(100.0)
            ),
            WheelArbitration::Native
        );
        let at_bottom = scroller(PRIMARY_ID, geometry(500.0, 1000.0, 500.0));
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                Some(&at_bottom),
                &wheel(100.0)
            ),
            WheelArbitration::Native
        );
        // An UNSCROLLABLE primary (zero range) lands on the same criterion.
        let fits = scroller(PRIMARY_ID, geometry(0.0, 500.0, 500.0));
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                Some(&fits),
                &wheel(100.0)
            ),
            WheelArbitration::Native
        );
    }

    #[test]
    fn eps_on_the_panel_side_exhausts_at_half_a_pixel_and_not_before() {
        let prim = primary();
        // Panel down room = 0.5px — the ε boundary itself → the primary leads.
        let half = [panel_entry(geometry(699.5, 1000.0, 300.0))];
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&half),
                &[PANEL_ID],
                Some(&prim),
                &wheel(100.0)
            ),
            scroll_first_primary()
        );
        // 0.6px and 1px are travelable range → the panel leads with its relay.
        let crumbs = [panel_entry(geometry(699.4, 1000.0, 300.0))];
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&crumbs),
                &[PANEL_ID],
                Some(&prim),
                &wheel(100.0)
            ),
            scroll_first_panel()
        );
        let one_left = [panel_entry(geometry(699.0, 1000.0, 300.0))];
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&one_left),
                &[PANEL_ID],
                Some(&prim),
                &wheel(100.0)
            ),
            scroll_first_panel()
        );
        // Top-edge mirror: 1px below the top still owns an upward gesture…
        let nearly_top = [panel_entry(geometry(1.0, 1000.0, 300.0))];
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&nearly_top),
                &[PANEL_ID],
                Some(&prim),
                &wheel(-100.0)
            ),
            scroll_first_panel()
        );
        // …while 0px is exhausted upward → the primary leads.
        let top = [panel_entry(geometry(0.0, 1000.0, 300.0))];
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&top),
                &[PANEL_ID],
                Some(&prim),
                &wheel(-100.0)
            ),
            scroll_first_primary()
        );
    }

    #[test]
    fn eps_on_the_primary_side_makes_a_half_pixel_primary_no_relay_partner() {
        let panel = [panel_entry(PANEL_MID)];
        let half = scroller(PRIMARY_ID, geometry(499.5, 1000.0, 500.0));
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                Some(&half),
                &wheel(100.0)
            ),
            WheelArbitration::Native
        );
        let crumbs = scroller(PRIMARY_ID, geometry(499.4, 1000.0, 500.0));
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                Some(&crumbs),
                &wheel(100.0)
            ),
            WheelArbitration::Scroll {
                first: PANEL_ID,
                second: Some(PRIMARY_ID)
            }
        );
        // The same criterion governs the taker of an exhausted panel's gesture.
        let exhausted = [panel_entry(ScrollGeometry::default())];
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&exhausted),
                &[PANEL_ID],
                Some(&half),
                &wheel(100.0)
            ),
            WheelArbitration::Native
        );
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&exhausted),
                &[PANEL_ID],
                Some(&crumbs),
                &wheel(100.0)
            ),
            scroll_first_primary()
        );
        // Top-edge mirror: 0.6px below the top is travelable upward.
        let near_top = scroller(PRIMARY_ID, geometry(0.6, 1000.0, 500.0));
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                Some(&near_top),
                &wheel(-100.0)
            ),
            WheelArbitration::Scroll {
                first: PANEL_ID,
                second: Some(PRIMARY_ID)
            }
        );
    }

    #[test]
    fn never_arbitrates_overlay_or_primary_role_elements() {
        let prim = primary();
        let overlay = [entry(7, ScrollRole::Overlay, ScrollGeometry::default())];
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&overlay),
                &[7],
                Some(&prim),
                &wheel(100.0)
            ),
            WheelArbitration::Native
        );
        let primary_role = [entry(7, ScrollRole::Primary, ScrollGeometry::default())];
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&primary_role),
                &[7],
                Some(&prim),
                &wheel(100.0)
            ),
            WheelArbitration::Native
        );
    }

    #[test]
    fn passes_wheel_events_over_unregistered_subtrees_through() {
        let panel = [panel_entry(PANEL_MID)];
        let prim = primary();
        let stranger = 9;
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[stranger],
                Some(&prim),
                &wheel(100.0)
            ),
            WheelArbitration::Native
        );
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&[]),
                &[stranger],
                Some(&prim),
                &wheel(100.0)
            ),
            WheelArbitration::Native
        );
    }

    #[test]
    fn passes_horizontal_dominant_gestures_through() {
        let panel = [panel_entry(PANEL_MID)];
        let prim = primary();
        let wide = WheelInput {
            delta_x: 120.0,
            delta_y: 100.0,
            ..WheelInput::default()
        };
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                Some(&prim),
                &wide
            ),
            WheelArbitration::Native
        );
        let sideways = WheelInput {
            delta_x: 100.0,
            delta_y: 0.0,
            ..WheelInput::default()
        };
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                Some(&prim),
                &sideways
            ),
            WheelArbitration::Native
        );
    }

    #[test]
    fn treats_an_exact_diagonal_as_vertical_intent() {
        let panel = [panel_entry(PANEL_MID)];
        let prim = primary();
        let tie = WheelInput {
            delta_x: 100.0,
            delta_y: 100.0,
            ..WheelInput::default()
        };
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                Some(&prim),
                &tie
            ),
            scroll_first_panel()
        );
    }

    #[test]
    fn ignores_a_zero_vertical_delta() {
        let panel = [panel_entry(PANEL_MID)];
        let prim = primary();
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                Some(&prim),
                &wheel(0.0)
            ),
            WheelArbitration::Native
        );
    }

    #[test]
    fn never_touches_the_zoom_chords() {
        let panel = [panel_entry(PANEL_MID)];
        let prim = primary();
        let ctrl = WheelInput {
            delta_y: 100.0,
            ctrl_key: true,
            ..WheelInput::default()
        };
        let meta = WheelInput {
            delta_y: 100.0,
            meta_key: true,
            ..WheelInput::default()
        };
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                Some(&prim),
                &ctrl
            ),
            WheelArbitration::Native
        );
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                Some(&prim),
                &meta
            ),
            WheelArbitration::Native
        );
    }

    #[test]
    fn decides_identically_in_line_mode() {
        // Line mode changes no decision: delta scaling is per-event, so the
        // dominance comparison is scale-invariant.
        let panel = [panel_entry(PANEL_MID)];
        let prim = primary();
        let lines = WheelInput {
            delta_y: 3.0,
            delta_mode: 1,
            ..WheelInput::default()
        };
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&panel),
                &[PANEL_ID],
                Some(&prim),
                &lines
            ),
            scroll_first_panel()
        );
        let top = [panel_entry(geometry(0.0, 1000.0, 300.0))];
        let prim_top = scroller(PRIMARY_ID, geometry(0.0, 1000.0, 500.0));
        let lines_up = WheelInput {
            delta_y: -3.0,
            delta_mode: 1,
            ..WheelInput::default()
        };
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&top),
                &[PANEL_ID],
                Some(&prim_top),
                &lines_up
            ),
            WheelArbitration::Native
        );
    }

    #[test]
    fn hears_the_deepest_registered_element() {
        let prim = primary();
        // Inner panel registered alongside an outer overlay → the panel's
        // gesture arbitrates, and the verdict names the INNER panel first.
        let mixed = [
            entry(10, ScrollRole::Overlay, ScrollGeometry::default()),
            entry(11, ScrollRole::Panel, PANEL_MID),
        ];
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&mixed),
                &[11, 10],
                Some(&prim),
                &wheel(100.0)
            ),
            WheelArbitration::Scroll {
                first: 11,
                second: Some(PRIMARY_ID)
            }
        );
        // Inner overlay registered alongside an outer panel → the popup wins.
        let inverted = [
            entry(10, ScrollRole::Panel, PANEL_MID),
            entry(11, ScrollRole::Overlay, ScrollGeometry::default()),
        ];
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&inverted),
                &[11, 10],
                Some(&prim),
                &wheel(100.0)
            ),
            WheelArbitration::Native
        );
    }

    #[test]
    fn the_arbiter_reads_the_deepest_panels_own_range() {
        // Two panels on the path: the deepest (11) is exhausted toward the
        // gesture while the outer one (10) still has range. The deepest hit's
        // own geometry decides → the primary takes the whole gesture.
        let prim = primary();
        let registry = [
            entry(10, ScrollRole::Panel, PANEL_MID),
            entry(11, ScrollRole::Panel, ScrollGeometry::default()),
        ];
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&registry),
                &[11, 10],
                Some(&prim),
                &wheel(100.0)
            ),
            scroll_first_primary()
        );
    }

    #[test]
    fn re_registering_the_same_element_follows_the_last_registration() {
        let prim = primary();
        let el = 7;
        let as_overlay = [entry(el, ScrollRole::Overlay, PANEL_MID)];
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&as_overlay),
                &[el],
                Some(&prim),
                &wheel(100.0)
            ),
            WheelArbitration::Native
        );
        let reregistered = [
            entry(el, ScrollRole::Overlay, PANEL_MID),
            entry(el, ScrollRole::Panel, PANEL_MID),
        ];
        assert_eq!(
            arbitrate_wheel(
                RegistrySnapshot::new(&reregistered),
                &[el],
                Some(&prim),
                &wheel(100.0)
            ),
            WheelArbitration::Scroll {
                first: el,
                second: Some(PRIMARY_ID)
            }
        );
    }

    // ── plan_scroll — the residual relay the shell performs ─────────────

    fn primary_scroller() -> Scroller {
        scroller(PRIMARY_ID, SCROLLABLE)
    }

    fn panel_scroller(geometry: ScrollGeometry) -> Scroller {
        scroller(PANEL_ID, geometry)
    }

    // MUT:shell-panel-first — under the #1791 primary-first table this gesture
    // landed on the primary with the panel untouched; only the 2026-12-28
    // table drives the pointer's panel first, and the plan names it as `first`.
    #[test]
    fn the_panel_absorbs_what_it_can_travel_and_the_primary_gets_no_residual() {
        // The panel's downward room is 500 > the 120px gesture: the panel
        // absorbs it all, and the primary gets no residual.
        let plan = plan_scroll(
            scroll_first_panel(),
            &wheel(120.0),
            &primary_scroller(),
            &panel_scroller(PANEL_MID),
        )
        .expect("a scroll plan");
        assert_eq!(plan.first, PANEL_ID);
        assert_eq!(plan.first_delta, 120.0);
        assert_eq!(plan.second, None);
    }

    #[test]
    fn one_gesture_crosses_the_boundary_clamped_to_the_panel_with_the_residual_on_the_primary() {
        // Panel down room = 1000 − 300 − 420 = 280; the gesture wants 600: the
        // panel gets its exact 280, the primary's relay takes the 320.
        let plan = plan_scroll(
            scroll_first_panel(),
            &wheel(600.0),
            &primary_scroller(),
            &panel_scroller(geometry(420.0, 1000.0, 300.0)),
        )
        .expect("a scroll plan");
        assert_eq!(plan.first, PANEL_ID);
        assert_eq!(plan.first_delta, 280.0);
        assert_eq!(plan.second, Some((PRIMARY_ID, 320.0)));
    }

    #[test]
    fn the_upward_crossing_mirrors_clamped_to_the_panels_scroll_top() {
        // Panel up room = scrollTop 500 (max 700); the gesture wants 600 up:
        // the panel gets 500, the primary relay its 100.
        let plan = plan_scroll(
            scroll_first_panel(),
            &wheel(-600.0),
            &primary_scroller(),
            &panel_scroller(geometry(500.0, 1000.0, 300.0)),
        )
        .expect("a scroll plan");
        assert_eq!(plan.first, PANEL_ID);
        assert_eq!(plan.first_delta, -500.0);
        assert_eq!(plan.second, Some((PRIMARY_ID, -100.0)));
    }

    #[test]
    fn a_partial_panel_room_splits_the_gesture_exactly() {
        // Panel down room = 1000 − 300 − 620 = 80; gesture 300 → panel 80,
        // primary 220.
        let plan = plan_scroll(
            scroll_first_panel(),
            &wheel(300.0),
            &primary_scroller(),
            &panel_scroller(geometry(620.0, 1000.0, 300.0)),
        )
        .expect("a scroll plan");
        assert_eq!(plan.first_delta, 80.0);
        assert_eq!(plan.second, Some((PRIMARY_ID, 220.0)));
    }

    #[test]
    fn the_relays_own_range_clamps_the_residual() {
        // Panel down room = 500 (scrollTop 200, max 700): gesture 600 → panel
        // takes 500, residual 100. Primary down room = 500 − 420 = 80, so the
        // relay takes exactly 80 and a remainder past its own end is dropped.
        let prim = scroller(PRIMARY_ID, geometry(420.0, 1000.0, 500.0));
        let plan = plan_scroll(
            scroll_first_panel(),
            &wheel(600.0),
            &prim,
            &panel_scroller(PANEL_MID),
        )
        .expect("a scroll plan");
        assert_eq!(plan.first_delta, 500.0);
        assert_eq!(plan.second, Some((PRIMARY_ID, 80.0)));
    }

    // MUT:eps-floor — deleting the `second_share > EXHAUSTED_EPSILON_PX` floor
    // puts deterministic no-op relays on the wire (0.25px below ε, and the
    // EXACT 0.5px boundary share below), and both pins red.
    #[test]
    fn a_sub_epsilon_residual_is_dropped() {
        // Panel down room = 0.75px (above ε → it owns the gesture); a 1px
        // gesture leaves a 0.25px residual → below ε → no relay call.
        let plan = plan_scroll(
            scroll_first_panel(),
            &wheel(1.0),
            &primary_scroller(),
            &panel_scroller(geometry(699.25, 1000.0, 300.0)),
        )
        .expect("a scroll plan");
        assert!((plan.first_delta - 0.75).abs() < 1e-9, "{plan:?}");
        assert_eq!(plan.second, None);
        // The EXACT ε boundary: a 0.5px residual (panel room 0.75, gesture
        // 1.25) is still DROPPED — the floor is strict `>`, not `>=`; a
        // `>=` mutation puts a 0.5px scrollBy on the wire and reds here
        // (mut-lane probe B, rv-scrollrust-mut).
        let plan = plan_scroll(
            scroll_first_panel(),
            &wheel(1.25),
            &primary_scroller(),
            &panel_scroller(geometry(699.25, 1000.0, 300.0)),
        )
        .expect("a scroll plan");
        assert!((plan.first_delta - 0.75).abs() < 1e-9, "{plan:?}");
        assert_eq!(plan.second, None);
    }

    #[test]
    fn half_a_pixel_of_panel_room_is_exhausted_and_the_primary_takes_the_whole_gesture() {
        // The panel's 0.5px down room is the ε boundary → the verdict hands the
        // whole 600px gesture to the primary, clamped to its own 400px room;
        // the panel is untouched and no relay is named.
        let panel_geometry = geometry(699.5, 1000.0, 300.0);
        let verdict = arbitrate_wheel(
            RegistrySnapshot::new(&[panel_entry(panel_geometry)]),
            &[PANEL_ID],
            Some(&primary_scroller()),
            &wheel(600.0),
        );
        assert_eq!(verdict, scroll_first_primary());
        let plan = plan_scroll(
            verdict,
            &wheel(600.0),
            &primary_scroller(),
            &panel_scroller(panel_geometry),
        )
        .expect("a scroll plan");
        assert_eq!(plan.first, PRIMARY_ID);
        assert_eq!(plan.first_delta, 400.0);
        assert_eq!(plan.second, None);
    }

    #[test]
    fn a_fully_exhausted_panel_hands_the_gesture_to_the_primary() {
        let panel_geometry = geometry(700.0, 1000.0, 300.0);
        let verdict = arbitrate_wheel(
            RegistrySnapshot::new(&[panel_entry(panel_geometry)]),
            &[PANEL_ID],
            Some(&primary_scroller()),
            &wheel(100.0),
        );
        assert_eq!(verdict, scroll_first_primary());
        let plan = plan_scroll(
            verdict,
            &wheel(100.0),
            &primary_scroller(),
            &panel_scroller(panel_geometry),
        )
        .expect("a scroll plan");
        assert_eq!(plan.first, PRIMARY_ID);
        assert_eq!(plan.first_delta, 100.0);
        assert_eq!(plan.second, None);
    }

    #[test]
    fn a_primary_that_cannot_travel_turns_a_roomy_panel_native_and_the_relay_returns_at_one_pixel()
    {
        // Primary at its bottom: 0.5px down is the ε boundary (no relay) while
        // the panel has range DOWN — nobody can take the residual → native.
        let half = scroller(PRIMARY_ID, geometry(499.5, 1000.0, 500.0));
        let verdict = arbitrate_wheel(
            RegistrySnapshot::new(&[panel_entry(PANEL_MID)]),
            &[PANEL_ID],
            Some(&half),
            &wheel(100.0),
        );
        assert_eq!(verdict, WheelArbitration::Native);
        assert_eq!(
            plan_scroll(verdict, &wheel(100.0), &half, &panel_scroller(PANEL_MID)),
            None
        );
        // 1px of primary room makes the relay exist again: panel first, relay last.
        let one = scroller(PRIMARY_ID, geometry(499.0, 1000.0, 500.0));
        let verdict = arbitrate_wheel(
            RegistrySnapshot::new(&[panel_entry(PANEL_MID)]),
            &[PANEL_ID],
            Some(&one),
            &wheel(600.0),
        );
        assert_eq!(verdict, scroll_first_panel());
        let plan = plan_scroll(verdict, &wheel(600.0), &one, &panel_scroller(PANEL_MID))
            .expect("a scroll plan");
        assert_eq!(plan.first, PANEL_ID);
        assert_eq!(plan.first_delta, 500.0);
        assert_eq!(plan.second, Some((PRIMARY_ID, 1.0)));
    }

    #[test]
    fn a_gesture_over_the_primary_role_stays_native_with_no_plan() {
        let registry = [entry(PRIMARY_ID, ScrollRole::Primary, SCROLLABLE)];
        let verdict = arbitrate_wheel(
            RegistrySnapshot::new(&registry),
            &[PRIMARY_ID],
            Some(&primary_scroller()),
            &wheel(100.0),
        );
        assert_eq!(verdict, WheelArbitration::Native);
        assert_eq!(
            plan_scroll(
                verdict,
                &wheel(100.0),
                &primary_scroller(),
                &panel_scroller(PANEL_MID),
            ),
            None
        );
    }

    #[test]
    fn converts_line_mode_by_the_shared_line_constant() {
        // 3 lines × 40px = 120: the panel's downward room absorbs it all.
        let lines = WheelInput {
            delta_y: 3.0,
            delta_mode: 1,
            ..WheelInput::default()
        };
        let plan = plan_scroll(
            scroll_first_panel(),
            &lines,
            &primary_scroller(),
            &panel_scroller(PANEL_MID),
        )
        .expect("a scroll plan");
        assert_eq!(plan.first_delta, 120.0);
        assert_eq!(plan.second, None);
    }

    // MUT:page-mode-primary-basis — the conversion basis is the PRIMARY's
    // height (500), stable across the hand-off; a basis following `first` makes
    // one page 300px on the panel branch and jumps at the ε boundary (adv R1
    // S2-1). Restoring that basis reds both page-mode tests below.
    #[test]
    fn page_mode_converts_against_the_primarys_height() {
        // One page = the primary's 500px client height; the panel's 500px down
        // room absorbs it all.
        let page = WheelInput {
            delta_y: 1.0,
            delta_mode: 2,
            ..WheelInput::default()
        };
        let plan = plan_scroll(
            scroll_first_panel(),
            &page,
            &primary_scroller(),
            &panel_scroller(PANEL_MID),
        )
        .expect("a scroll plan");
        assert_eq!(plan.first_delta, 500.0);
        assert_eq!(plan.second, None);
    }

    #[test]
    fn page_mode_keeps_one_basis_across_the_epsilon_hand_off() {
        let page = WheelInput {
            delta_y: 1.0,
            delta_mode: 2,
            ..WheelInput::default()
        };
        // Exhausted side: the panel's down room is exactly 0.5px → the primary
        // takes the whole 500px page, clamped to its own 400px room.
        let exhausted_geometry = geometry(699.5, 1000.0, 300.0);
        let verdict = arbitrate_wheel(
            RegistrySnapshot::new(&[panel_entry(exhausted_geometry)]),
            &[PANEL_ID],
            Some(&primary_scroller()),
            &page,
        );
        assert_eq!(verdict, scroll_first_primary());
        let plan = plan_scroll(
            verdict,
            &page,
            &primary_scroller(),
            &panel_scroller(exhausted_geometry),
        )
        .expect("a scroll plan");
        assert_eq!(plan.first, PRIMARY_ID);
        assert_eq!(plan.first_delta, 400.0);
        assert_eq!(plan.second, None);
        // Panel-first side: 0.6px of room — the SAME 500px request (the basis
        // did not jump): the panel takes 0.6 and the primary relays its 400.
        let crumbs_geometry = geometry(699.4, 1000.0, 300.0);
        let verdict = arbitrate_wheel(
            RegistrySnapshot::new(&[panel_entry(crumbs_geometry)]),
            &[PANEL_ID],
            Some(&primary_scroller()),
            &page,
        );
        assert_eq!(verdict, scroll_first_panel());
        let plan = plan_scroll(
            verdict,
            &page,
            &primary_scroller(),
            &panel_scroller(crumbs_geometry),
        )
        .expect("a scroll plan");
        assert!((plan.first_delta - 0.6).abs() < 1e-6, "{plan:?}");
        assert_eq!(plan.second, Some((PRIMARY_ID, 400.0)));
    }

    #[test]
    fn a_verdict_naming_an_unknown_scroller_yields_no_plan() {
        let stray = WheelArbitration::Scroll {
            first: 99,
            second: Some(PRIMARY_ID),
        };
        assert_eq!(
            plan_scroll(
                stray,
                &wheel(100.0),
                &primary_scroller(),
                &panel_scroller(PANEL_MID),
            ),
            None
        );
        // An unknown SECOND id is a malformed verdict too: the whole plan is
        // `None` rather than a plan whose relay was silently dropped — on the
        // panel-first path with a relayable residual AND when the residual is
        // empty.
        let stray_relay = WheelArbitration::Scroll {
            first: PANEL_ID,
            second: Some(99),
        };
        assert_eq!(
            plan_scroll(
                stray_relay,
                &wheel(600.0),
                &primary_scroller(),
                &panel_scroller(geometry(600.0, 1000.0, 300.0)),
            ),
            None
        );
        let stray_empty_relay = WheelArbitration::Scroll {
            first: PRIMARY_ID,
            second: Some(99),
        };
        assert_eq!(
            plan_scroll(
                stray_empty_relay,
                &wheel(100.0),
                &primary_scroller(),
                &panel_scroller(PANEL_MID),
            ),
            None
        );
    }
}
