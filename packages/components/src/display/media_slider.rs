// packages/components/src/display/media_slider.rs
// MediaSlider — mirror of the canonical Vue `HkMediaSlider` (the generic
// draggable `0..1` track both the seek bar and the volume track are built on).
//
// The stylesheet is the SAME sheet the Vue library ships
// (`packages/vue/src/components/HkMediaSlider.scss`, vendored under
// `src/styles/vue-mirror/`), compiled with `no_hash` so every
// `.hk-media-slider*` class name is literal and identical in both forms.
//
// DOM contract (mirrors Vue's render output one-to-one):
//
//   div.hk-media-slider [.hk-media-slider--range] [.is-disabled] data-size={md|sm}
//          role="slider" (single track) | role="group" (range)
//          tabindex="-1" (single track only) [aria-label]
//          aria-valuenow aria-valuemin="0" aria-valuemax="100"
//          (single track only) [+host class]  (pointerdown/move/up — L88 delta)
//     (root carries an inline --hk-media-slider-rail-inset:{6}px var)
//     div.hk-media-slider-buffered style="width:calc(F% - Npx)"  (buffered > 0)
//     div.hk-media-slider-fill     style="width:calc(F% - Npx)"   (single track)
//     div.hk-media-slider-selection style="left:…;width:…"        (range)
//     div.hk-media-slider-thumb    style="left:calc(F% ± Npx)"
//         single track: decoration only — no role, no name, no value, no tabindex
//         range: role="slider" tabindex="0" (unless disabled) [aria-label]
//                aria-valuenow aria-valuemin aria-valuemax, one per end
//
// Rail geometry (2026-11-11, mirrored from Vue): the drawable rail is inset
// by the thumb radius (6px) at each end — a thumb parked on 0/1 rests ON the
// rail and the fill/buffered bars are pills matching the rail's caps at both
// ends (2026-12-23 user report: the former flat start squared off the rail's
// left cap).
//
// Vue prop mapping: `ratio` → [`MediaSliderProps::ratio`], `ratioEnd` →
// [`MediaSliderProps::ratio_end`] (its presence switches the range form),
// `buffered` / `disabled` / `ariaLabel` / `size` one-to-one, `update:ratio` →
// [`MediaSliderProps::on_update_ratio`] and `update:ratioEnd` →
// [`MediaSliderProps::on_update_ratio_end`]. The position math is Vue's helper by
// helper: `ratioFrom` / the rail calc emitters / `Math.round(ratio*100)`
// all live in the free functions below so they are testable without a DOM.
//
// State contract (the tairitsu 0.5.22 limit this wave works under): the only
// non-reactive bits are two module-level `thread_local!` cells keyed per
// instance (the house pattern from `basic/slider.rs`) — the drag flag and, in
// the range form, WHICH end is being dragged. Neither ever drives
// rendering, so no `Signal`/`use_state` is involved. The track value is
// controlled-only: `ratio` (and `ratioEnd`) in, one callback out per end.
//
// Behaviour deltas vs Vue (documented, not accidental):
//   * POINTER-FAMILY BINDINGS. The track binds `pointerdown` / `pointermove` /
//     `pointerup` and every handler takes the typed `PointerEvent` — bound to
//     the pointer family (tairitsu-web ≥ 0.6.0 typed `PointerEvent`), so a
//     mouse, a pen and a touch pointer all drive the seek. `pointercancel` is
//     not bound: the mirror has no gesture to abort beyond the drag latch,
//     which the `buttons == 0` recovery already clears.
//   * Vue attaches `pointermove` / `pointerup` / `pointercancel` to `window` on
//     mount so a drag keeps tracking outside the track, and calls
//     `setPointerCapture`. A component here cannot own window listeners —
//     `tairitsu_vdom::DomOps` is element-scoped, with no document/window
//     registration seam — and no pointer-capture method exists in 0.6.x, so
//     tracking rides the root element's own pointer events: a drag that leaves
//     the track stops emitting until the pointer returns, and a drag that
//     leaves the element recovers on `buttons == 0`.
//   * A RELEASE OUTSIDE THE TRACK IS NOT LOST: the root `pointerup` ends a
//     release inside the track, and a `pointermove` reporting `buttons == 0`
//     ends a drag whose release happened elsewhere (Vue's window `pointerup`
//     edge, recovered from the button state — the same guard `basic/slider.rs`,
//     `scene/minimap.rs` and `basic/color_picker.rs` carry).
//   * Vue measures its `trackRef` with `getBoundingClientRect()`. The mirror
//     uses the host-provided measurement of the event's `currentTarget`
//     (`tairitsu_vdom::get_bounding_client_rect`); a host that cannot measure
//     (non-DOM build → zero rect) and a rail no wider than its two insets
//     both degrade the pointer arms to a no-op instead of emitting a bogus
//     ratio (Vue's `null` for the same two cases).
//   * The rendered widths/offsets are NOT clamped here: Vue paints
//     `ratio * 100`% verbatim and leaves clamping to the pointer path and the
//     owning player (`media_player::media_player_progress_pct`).
//   * RANGE FORM (`ratio_end: Some`): both runtimes render the selection band,
//     two thumbs (role=slider, tabindex=0 unless disabled), the localized
//     `start` / `end` accessible names (i18n keys
//     `components.hk.mediaSlider.start|end`), a thumb press that CLAIMS its own
//     end WITHOUT emitting (the docs' "fires on the press" is the track),
//     and the arrow-key stepping (5%, 1% with Shift, clamped to the other
//     end). An exact mid-rail tie goes to the start on both sides.

use tairitsu_vdom::{DomHandle, PointerEvent, get_bounding_client_rect};

use crate::prelude::*;
use crate::styled::StyledComponent;

pub struct MediaSliderComponent;

/// The two track heights (Vue: `"md" | "sm"`, default `md`) — `data-size`.
#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub enum MediaSliderSize {
    #[default]
    Md,
    Sm,
}

impl MediaSliderSize {
    /// The root's `data-size` value exactly as Vue emits it.
    pub fn token(self) -> &'static str {
        match self {
            MediaSliderSize::Md => "md",
            MediaSliderSize::Sm => "sm",
        }
    }
}

/// The thumb radius: the thumb is 12px at every size (the sheet's
/// `.hk-media-slider-thumb`), so the drawable rail insets 6px per end. Must
/// match Vue's `RAIL_INSET_PX` and the sheet's inline var fallback
/// (`--hk-media-slider-rail-inset`).
pub const MEDIA_SLIDER_RAIL_INSET_PX: f64 = 6.0;

/// Vue round4: `Math.round(n * 1e4) / 1e4` — kills the float dust of the
/// linear calc expansion (ties toward +∞ like JS `Math.round`).
fn media_slider_round4(value: f64) -> f64 {
    (value * 1e4 + 0.5).floor() / 1e4
}

/// Vue's `ratioFrom(event)`: clamp the pointer position across the measured
/// INSET rail into `0..1` (2026-11-11 rail-inset geometry — a thumb parked on
/// 0/1 must rest ON the rail). A zero-width rect, or one thinner than both
/// insets (an unmeasurable host), answers `0`, never a division blow-up.
pub fn media_slider_ratio_from_pointer(
    client_x: f64,
    rect_left: f64,
    rect_width: f64,
    inset_px: f64,
) -> f64 {
    let rail = rect_width - inset_px * 2.0;
    if rect_width <= 0.0 || rail <= 0.0 {
        return 0.0;
    }
    ((client_x - rect_left - inset_px) / rail).clamp(0.0, 1.0)
}

/// The fill/buffered width along the rail: `railLength·f` as the linear
/// calc expansion `calc(F% - Npx)` — the exact string Vue emits (Rust's
/// shortest float rendering matches JS number-to-string here).
pub fn media_slider_rail_width(ratio: f64, inset_px: f64) -> String {
    let px = media_slider_round4(inset_px * 2.0 * ratio);
    format!("calc({}% - {px}px)", media_slider_round4(ratio * 100.0))
}

/// The thumb center ON the rail: `inset + railLength·f` as
/// `calc(F% ± Npx)`.
pub fn media_slider_rail_pos(ratio: f64, inset_px: f64) -> String {
    let px = media_slider_round4(inset_px * (1.0 - 2.0 * ratio));
    let op = if px < 0.0 { " - " } else { " + " };
    format!(
        "calc({}%{op}{}px)",
        media_slider_round4(ratio * 100.0),
        px.abs()
    )
}

/// `aria-valuenow={Math.round(ratio * 100)}`. JS `Math.round` rounds ties
/// toward `+∞`, while `f64::round` rounds them away from zero — the ratio is
/// non-negative, but the helper stays exact for the clamped domain.
pub fn media_slider_aria_value(ratio: f64) -> i64 {
    if !ratio.is_finite() {
        return 0;
    }
    (ratio * 100.0 + 0.5).floor() as i64
}

/// The root class list: `.hk-media-slider`, the `is-disabled` modifier, then
/// the host class last (Vue's attribute fallthrough order).
pub fn media_slider_root_classes(disabled: bool, class: &str) -> String {
    let mut classes = String::from("hk-media-slider");
    if disabled {
        classes.push_str(" is-disabled");
    }
    if !class.is_empty() {
        classes.push(' ');
        classes.push_str(class);
    }
    classes
}

/// The root class list with the range form folded in: Vue's order is
/// base, range modifier, then the disabled modifier and the host class.
pub fn media_slider_root_classes_for(is_range: bool, disabled: bool, class: &str) -> String {
    let base = media_slider_root_classes(disabled, class);
    if is_range {
        base.replacen(
            "hk-media-slider",
            "hk-media-slider hk-media-slider--range",
            1,
        )
    } else {
        base
    }
}

thread_local! {
    /// WHICH sliders are being dragged, keyed by [`MediaSliderProps::instance_key`].
    /// A single global flag would make every slider on the page share the drag
    /// (a seek drag sliding over the volume bar would emit volume ratios), and
    /// an outside release could leave it stuck `true` forever.
    static MEDIA_SLIDER_DRAGGING: std::cell::RefCell<std::collections::BTreeSet<String>> =
        const { std::cell::RefCell::new(std::collections::BTreeSet::new()) };
}

fn media_slider_is_dragging(instance_key: &str) -> bool {
    MEDIA_SLIDER_DRAGGING.with(|set| set.borrow().contains(instance_key))
}

fn set_media_slider_dragging(instance_key: &str, value: bool) {
    MEDIA_SLIDER_DRAGGING.with(|set| {
        let mut set = set.borrow_mut();
        if value {
            set.insert(instance_key.to_string());
        } else {
            set.remove(instance_key);
        }
    });
}

/// The pointer's `0..1` ratio across the measured track, or `None` when there
/// is no position to report: the host cannot measure the element (non-DOM
/// builds report a zero-width rect), or the track is no wider than its two
/// insets (a rail thinner than 12px) — Vue's `null` for the same two cases.
fn media_slider_pointer_ratio(client_x: i32, current_target: Option<u64>) -> Option<f64> {
    let handle = current_target?;
    let rect = get_bounding_client_rect(DomHandle::from_raw(handle));
    // Vue's ratioFrom answers null for BOTH degenerate cases
    // (`width <= 0` and `rail <= 0`, the latter meaning a track no wider
    // than its two 6px insets); mirroring only the first let a 10px rail
    // emit a bogus 0.0.
    if rect.width <= 2.0 * MEDIA_SLIDER_RAIL_INSET_PX {
        return None;
    }
    Some(media_slider_ratio_from_pointer(
        f64::from(client_x),
        rect.x,
        rect.width,
        MEDIA_SLIDER_RAIL_INSET_PX,
    ))
}

#[define_props]
pub struct MediaSliderProps {
    /// Registry slot for the drag flag — one entry per slider instance (see
    /// the module header's state contract).
    #[default]
    pub instance_key: String,

    /// Controlled position across the track, `0..1` (required upstream;
    /// `0.0` here because Rust props need a `Default`).
    #[default(0.0)]
    pub ratio: f64,

    /// Secondary (buffered) fill behind the played fill, `0..1`; the bar is
    /// only rendered above zero, exactly like Vue.
    #[default(0.0)]
    pub buffered: f64,

    /// The end of a selected range; `Some` turns the track into the range
    /// form (two thumbs and a selection band instead of the fill), exactly
    /// like Vue's `ratioEnd`.
    pub ratio_end: Option<f64>,

    #[default]
    pub disabled: bool,

    /// `aria-label` (Vue: `ariaLabel`); omitted when `None`.
    pub aria_label: Option<String>,

    #[default]
    pub size: MediaSliderSize,

    /// Vue attribute fallthrough onto the root `<div>`: the control bar's
    /// `.hk-media-controls-seek` / `.hk-media-controls-vol` hooks ride here.
    #[default]
    pub class: String,

    /// Emitted continuously while dragging (Vue: `update:ratio`).
    pub on_update_ratio: Option<EventHandler<f64>>,

    /// Emitted while the END thumb of a range moves (Vue: `update:ratioEnd`).
    pub on_update_ratio_end: Option<EventHandler<f64>>,
}

/// Vue's `emitAt(which, ratio)` in range mode: the start never crosses the
/// end and the end never crosses the start. `which_end` is `false` for the
/// start thumb. The single track never calls this (it has no end to pin to).
pub fn media_slider_clamp_end(which_end: bool, ratio: f64, start: f64, end: f64) -> f64 {
    if which_end {
        ratio.max(start)
    } else {
        ratio.min(end)
    }
}

/// Vue's `onDown` end pick: the end nearest to the press wins, and a
/// press exactly between the two ends ties to the START (Vue's `<=`).
pub fn media_slider_nearest_end(ratio: f64, start: f64, end: f64) -> bool {
    // false = start, true = end
    (ratio - end).abs() < (ratio - start).abs()
}

/// Vue's `onThumbKey`: ArrowRight/ArrowLeft step the given end by
/// 5% (1% with Shift), clamped to 0..1 and then to the other end in range
/// mode. `None` for any other key (the browser keeps it).
pub fn media_slider_key_step(
    key: &str,
    shift: bool,
    which_end: bool,
    start: f64,
    end: f64,
) -> Option<(bool, f64)> {
    let dir = match key {
        "ArrowRight" => 1.0,
        "ArrowLeft" => -1.0,
        _ => return None,
    };
    let step = if shift { 0.01 } else { 0.05 };
    let base = if which_end { end } else { start };
    let next = (base + dir * step).clamp(0.0, 1.0);
    Some((
        which_end,
        media_slider_clamp_end(which_end, next, start, end),
    ))
}
thread_local! {
    /// WHICH end of a range slider is being dragged (keyed like the drag
    /// flag): `true` = the end thumb. Only read in range mode.
    static MEDIA_SLIDER_DRAG_END: std::cell::RefCell<std::collections::BTreeMap<String, bool>> =
        const { std::cell::RefCell::new(std::collections::BTreeMap::new()) };
}

#[component]
pub fn MediaSlider(props: MediaSliderProps) -> Element {
    let disabled = props.disabled;
    let is_range = props.ratio_end.is_some();
    let end_value = props.ratio_end.unwrap_or(props.ratio);

    // Vue's `commit`: forward the freshly measured ratio, clamped to the
    // other end in range mode.
    let on_update = props.on_update_ratio.clone();
    let on_update_end = props.on_update_ratio_end.clone();
    let commit = move |which_end: bool, ratio: f64, start: f64, end: f64| {
        let value = if is_range {
            media_slider_clamp_end(which_end, ratio, start, end)
        } else {
            ratio
        };
        if which_end {
            if let Some(handler) = on_update_end.as_ref() {
                handler.call(value);
            }
        } else if let Some(handler) = on_update.as_ref() {
            handler.call(value);
        }
    };

    let drag_key_down = props.instance_key.clone();
    let commit_down = commit.clone();
    let start_down = props.ratio;
    let end_down = end_value;
    let handle_pointer_down = move |event: PointerEvent| {
        if disabled {
            return;
        }
        set_media_slider_dragging(&drag_key_down, true);
        if let Some(ratio) = media_slider_pointer_ratio(event.client_x, event.current_target) {
            let which_end = is_range && media_slider_nearest_end(ratio, start_down, end_down);
            MEDIA_SLIDER_DRAG_END.with(|m| m.borrow_mut().insert(drag_key_down.clone(), which_end));
            commit_down(which_end, ratio, start_down, end_down);
        }
    };

    let drag_key_move = props.instance_key.clone();
    let commit_move = commit.clone();
    let start_move = props.ratio;
    let end_move = end_value;
    let handle_pointer_move = move |event: PointerEvent| {
        if disabled || !media_slider_is_dragging(&drag_key_move) {
            return;
        }
        // Vue's window `pointerup`: a move with no held button means the drag
        // ended OUTSIDE this slider, so the flag must clear instead of staying
        // stuck (which would keep emitting on later hovers).
        if event.buttons == 0 {
            set_media_slider_dragging(&drag_key_move, false);
            // The dragged end goes with the drag (Vue clears both on its
            // window pointerup edge); a stale end must not outlive it.
            MEDIA_SLIDER_DRAG_END.with(|m| m.borrow_mut().remove(&drag_key_move));
            return;
        }
        if let Some(ratio) = media_slider_pointer_ratio(event.client_x, event.current_target) {
            let which_end =
                MEDIA_SLIDER_DRAG_END.with(|m| *m.borrow().get(&drag_key_move).unwrap_or(&false));
            commit_move(which_end, ratio, start_move, end_move);
        }
    };

    let drag_key_up = props.instance_key.clone();
    let handle_pointer_up = move |_: PointerEvent| {
        set_media_slider_dragging(&drag_key_up, false);
        MEDIA_SLIDER_DRAG_END.with(|m| m.borrow_mut().remove(&drag_key_up));
    };

    let fill_style = format!(
        "width:{}",
        media_slider_rail_width(props.ratio, MEDIA_SLIDER_RAIL_INSET_PX)
    );
    let thumb_style = format!(
        "left:{}",
        media_slider_rail_pos(props.ratio, MEDIA_SLIDER_RAIL_INSET_PX)
    );
    let end_thumb_style = format!(
        "left:{}",
        media_slider_rail_pos(end_value, MEDIA_SLIDER_RAIL_INSET_PX)
    );
    let buffered_style = format!(
        "width:{}",
        media_slider_rail_width(props.buffered, MEDIA_SLIDER_RAIL_INSET_PX)
    );
    let aria_value = media_slider_aria_value(props.ratio).to_string();
    let aria_end_value = media_slider_aria_value(end_value).to_string();
    let selection_style = format!(
        "left:{};width:{}",
        media_slider_rail_pos(props.ratio, MEDIA_SLIDER_RAIL_INSET_PX),
        media_slider_rail_width(
            (end_value - props.ratio).max(0.0),
            MEDIA_SLIDER_RAIL_INSET_PX
        )
    );
    // Vue's `onThumbKey` / `onThumbDown`: a thumb press claims its OWN
    // end (even when the two overlap) and stops the track's nearest-end
    // rule; the arrow keys step that end.
    let key_commit = commit.clone();
    let key_start = props.ratio;
    let key_end = end_value;
    let thumb_key = std::rc::Rc::new(move |which_end: bool, event: KeyboardEvent| {
        if disabled {
            return;
        }
        if let Some((end, value)) =
            media_slider_key_step(&event.key, event.shift_key, which_end, key_start, key_end)
        {
            event.prevent_default();
            key_commit(end, value, key_start, key_end);
        }
    });
    let drag_key_thumb = props.instance_key.clone();
    let thumb_down = std::rc::Rc::new(move |which_end: bool, event: PointerEvent| {
        if disabled {
            return;
        }
        event.stop_propagation();
        set_media_slider_dragging(&drag_key_thumb, true);
        MEDIA_SLIDER_DRAG_END.with(|m| m.borrow_mut().insert(drag_key_thumb.clone(), which_end));
        // The press only CLAIMS the end — it does not commit: the thumb
        // is 12px wide, so a press on it measures a degenerate rail (the
        // docs' "fires on the press" is about the track). Vue does the
        // same; the first move commits.
    });
    // Bound on both thumbs (the single-track start thumb too): the
    // handlers no-op outside range mode, which keeps the rsx attribute
    // list unconditional.
    let (down_s, down_e) = (thumb_down.clone(), thumb_down.clone());
    let (key_s, key_e) = (thumb_key.clone(), thumb_key.clone());
    let thumb_down_start = move |e: PointerEvent| {
        if is_range {
            down_s(false, e)
        }
    };
    let thumb_key_start = move |e: KeyboardEvent| {
        if is_range {
            key_s(false, e)
        }
    };
    let thumb_down_end = move |e: PointerEvent| {
        if is_range {
            down_e(true, e)
        }
    };
    let thumb_key_end = move |e: KeyboardEvent| {
        if is_range {
            key_e(true, e)
        }
    };
    let root_class = media_slider_root_classes_for(is_range, disabled, &props.class);
    let start_word = hikari_i18n::t("components.hk.mediaSlider.start", "start");
    let end_word = hikari_i18n::t("components.hk.mediaSlider.end", "end");
    let start_label = is_range.then(|| match props.aria_label.clone() {
        Some(l) => format!("{l} {start_word}"),
        None => start_word,
    });
    let end_label = is_range.then(|| match props.aria_label.clone() {
        Some(l) => format!("{l} {end_word}"),
        None => end_word,
    });

    rsx! {
        div {
            class: root_class,
            style: format!("--hk-media-slider-rail-inset:{MEDIA_SLIDER_RAIL_INSET_PX}px"),
            "data-size": props.size.token(),
            "role": if is_range { "group" } else { "slider" },
            tabindex: if is_range { None } else { Some("-1".to_string()) },
            "aria-label": props.aria_label.clone(),
            "aria-valuenow": if is_range { None } else { Some(aria_value.clone()) },
            "aria-valuemin": if is_range { None } else { Some("0".to_string()) },
            "aria-valuemax": if is_range { None } else { Some("100".to_string()) },
            onpointerdown: handle_pointer_down,
            onpointermove: handle_pointer_move,
            onpointerup: handle_pointer_up,
            if props.buffered > 0.0 {
                div {
                    class: "hk-media-slider-buffered",
                    style: buffered_style,
                }
            }
            if is_range {
                div {
                    class: "hk-media-slider-selection",
                    style: selection_style,
                }
            } else {
                div {
                    class: "hk-media-slider-fill",
                    style: fill_style,
                }
            }
            div {
                class: "hk-media-slider-thumb",
                role: if is_range { Some("slider") } else { None },
                tabindex: if is_range && !disabled { Some("0".to_string()) } else { None },
                "aria-label": if is_range { start_label } else { None },
                "aria-valuenow": if is_range { Some(aria_value.clone()) } else { None },
                "aria-valuemin": if is_range { Some("0".to_string()) } else { None },
                "aria-valuemax": if is_range { Some(aria_end_value.clone()) } else { None },
                // Bound always; the handlers no-op on the single track (Vue
                // binds them only in range mode).
                onpointerdown: thumb_down_start,
                onkeydown: thumb_key_start,
                style: thumb_style,
            }
            if is_range {
                div {
                    class: "hk-media-slider-thumb",
                    role: "slider",
                    tabindex: if disabled { None } else { Some("0".to_string()) },
                    "aria-label": end_label,
                    "aria-valuenow": aria_end_value,
                    "aria-valuemin": aria_value,
                    "aria-valuemax": "100",
                    onpointerdown: thumb_down_end,
                    onkeydown: thumb_key_end,
                    style: end_thumb_style,
                }
            }
        }
    }
}

impl StyledComponent for MediaSliderComponent {
    fn styles() -> &'static str {
        // The canonical Vue sheet, compiled verbatim (no_hash keeps the
        // `.hk-media-slider*` names literal so this CSS matches the Vue build).
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkMediaSlider.scss", no_hash }.0
    }

    fn name() -> &'static str {
        "media-slider"
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn count(haystack: &str, needle: &str) -> usize {
        haystack.matches(needle).count()
    }

    #[test]
    fn media_slider_size_tokens_match_the_vue_data_sizes() {
        assert_eq!(MediaSliderSize::Md.token(), "md");
        assert_eq!(MediaSliderSize::Sm.token(), "sm");
        assert_eq!(MediaSliderSize::default(), MediaSliderSize::Md);
    }

    #[test]
    fn media_slider_defaults_match_the_vue_props() {
        let props = MediaSliderProps::default();
        assert_eq!(props.ratio, 0.0);
        assert_eq!(props.buffered, 0.0);
        assert_eq!(props.ratio_end, None);
        assert!(!props.disabled);
        assert_eq!(props.aria_label, None);
        assert_eq!(props.size, MediaSliderSize::Md);
        assert_eq!(props.class, "");
        assert!(props.on_update_ratio.is_none());
        assert!(props.on_update_ratio_end.is_none());
    }

    #[test]
    fn media_slider_range_clamps_each_end_against_the_other() {
        // The start pins at the end, the end pins at the start.
        assert_eq!(media_slider_clamp_end(false, 0.9, 0.2, 0.8), 0.8);
        assert_eq!(media_slider_clamp_end(false, 0.5, 0.2, 0.8), 0.5);
        assert_eq!(media_slider_clamp_end(true, 0.1, 0.2, 0.8), 0.2);
        assert_eq!(media_slider_clamp_end(true, 0.6, 0.2, 0.8), 0.6);
    }

    #[test]
    fn media_slider_key_step_moves_the_chosen_end_and_ignores_other_keys() {
        // Right / left on the chosen end, Shift's finer step, clamped
        // to the other end in range mode; other keys are left to the host.
        assert_eq!(
            media_slider_key_step("ArrowRight", false, false, 0.2, 0.8),
            Some((false, 0.25))
        );
        assert_eq!(
            media_slider_key_step("ArrowLeft", false, true, 0.2, 0.8),
            Some((true, 0.75))
        );
        assert_eq!(
            media_slider_key_step("ArrowRight", true, true, 0.2, 0.8),
            Some((true, 0.81))
        );
        // The end cannot step past its start.
        assert_eq!(
            media_slider_key_step("ArrowLeft", false, true, 0.2, 0.22),
            Some((true, 0.2))
        );
        assert_eq!(media_slider_key_step("Enter", false, false, 0.2, 0.8), None);
        // Saturates at the ends of the track.
        assert_eq!(
            media_slider_key_step("ArrowRight", false, false, 0.98, 0.99),
            Some((false, 0.99))
        );
        assert_eq!(
            media_slider_key_step("ArrowLeft", false, true, 0.01, 0.02),
            Some((true, 0.01))
        );
        assert_eq!(
            media_slider_key_step("ArrowLeft", false, false, 0.01, 0.8),
            Some((false, 0.0))
        );
    }

    #[test]
    fn media_slider_nearest_end_picks_the_closer_thumb() {
        // A press nearer the end grabs the end; nearer the start grabs the start.
        assert!(media_slider_nearest_end(0.7, 0.2, 0.8));
        assert!(!media_slider_nearest_end(0.3, 0.2, 0.8));
        // Exactly between the two ends ties to the START, the same way as
        // Vue's `<=`.
        // (0.5, 0.2, 0.8) is NOT an exact tie in f64 (the two distances differ
        // by an ulp); (0.5, 0.25, 0.75) is.
        assert!(!media_slider_nearest_end(0.5, 0.25, 0.75));
    }

    // ---- event-level pins (the image_viewer.rs precedent) ----
    //
    // The handlers are bound into `VElement.event_handlers`; a registered
    // rect makes the pointer path measurable, so the press / drag end are
    // observable without a browser. Each test pins one contract:
    //   * a thumb press CLAIMS its end and emits nothing (the move does);
    //   * `pointerup` CLEARS the dragged end, so a later unmeasurable press
    //     cannot leave a stale end for the next move;
    //   * the range thumb names come from the locale bundle and a disabled
    //     range drops both Tab stops.
    // The width is keyed by the element handle: `register_wit_functions` is
    // process-global and `cargo test` runs these in parallel, so a single
    // shared width would let one test move while another is mid-drag.
    static TEST_RECTS: std::sync::Mutex<std::collections::BTreeMap<u64, f64>> =
        std::sync::Mutex::new(std::collections::BTreeMap::new());

    unsafe fn test_rect(id: u64) -> tairitsu_vdom::platform::DomRect {
        let width = TEST_RECTS
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .get(&id)
            .copied()
            .unwrap_or(0.0);
        tairitsu_vdom::platform::DomRect {
            x: 0.0,
            y: 0.0,
            width,
            height: 6.0,
        }
    }

    unsafe fn test_style(_id: u64, _name: &str, _value: &str) -> Result<(), String> {
        Ok(())
    }

    unsafe fn test_attr(_id: u64, _name: &str, _value: &str) {}

    fn set_test_rect(id: u64, width: f64) {
        TEST_RECTS
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .insert(id, width);
    }

    fn register_test_host() {
        // The pointers are plain fns living for the whole test binary.
        unsafe {
            tairitsu_vdom::register_wit_functions(test_style, test_rect, test_attr);
        }
    }

    fn slider_element<'a>(node: &'a VNode, class: &str) -> Option<&'a VElement> {
        match node {
            VNode::Element(el) => {
                if el
                    .class
                    .static_classes
                    .split_whitespace()
                    .any(|c| c == class)
                {
                    return Some(el);
                }
                el.children.iter().find_map(|c| slider_element(c, class))
            }
            _ => None,
        }
    }

    fn slider_thumbs<'a>(node: &'a VNode, out: &mut Vec<&'a VElement>) {
        if let VNode::Element(el) = node {
            if el
                .class
                .static_classes
                .split_whitespace()
                .any(|c| c == "hk-media-slider-thumb")
            {
                out.push(el);
            }
            for c in &el.children {
                slider_thumbs(c, out);
            }
        }
    }

    fn slider_fire(el: &VElement, event: &str, payload: PointerEvent) {
        let handler = el
            .event_handlers
            .get(event)
            .unwrap_or_else(|| panic!("no {event} listener is bound"));
        (handler.borrow_mut())(Box::new(payload));
    }

    type SliderLog = std::rc::Rc<std::cell::RefCell<Vec<(bool, f64)>>>;

    fn slider_range_with_log(instance_key: &str) -> (VNode, SliderLog) {
        let log: SliderLog = std::rc::Rc::new(std::cell::RefCell::new(Vec::new()));
        let (start_log, end_log) = (log.clone(), log.clone());
        let vnode = MediaSlider(MediaSliderProps {
            instance_key: instance_key.to_string(),
            ratio: 0.2,
            ratio_end: Some(0.8),
            aria_label: Some("Segment".to_string()),
            on_update_ratio: Some(EventHandler::new(move |v: f64| {
                start_log.borrow_mut().push((false, v))
            })),
            on_update_ratio_end: Some(EventHandler::new(move |v: f64| {
                end_log.borrow_mut().push((true, v))
            })),
            ..Default::default()
        });
        (vnode, log)
    }

    #[test]
    fn media_slider_thumb_press_claims_its_end_without_emitting() {
        register_test_host();
        set_test_rect(11, 200.0);
        let (vnode, log) = slider_range_with_log("thumb-press");
        let mut all = Vec::new();
        slider_thumbs(&vnode, &mut all);
        assert_eq!(all.len(), 2, "the range renders two thumbs");
        // The end thumb's own press handler must exist and stay silent.
        slider_fire(
            all[1],
            "pointerdown",
            PointerEvent::new()
                .client_x(160)
                .buttons(1)
                .current_target(11),
        );
        assert!(log.borrow().is_empty(), "a thumb press emits nothing");
        // The first MOVE commits that end.
        let root = slider_element(&vnode, "hk-media-slider").expect("root");
        slider_fire(
            root,
            "pointermove",
            PointerEvent::new()
                .client_x(160)
                .buttons(1)
                .current_target(11),
        );
        let m = log.borrow().clone();
        assert_eq!(m.len(), 1, "the first move emits once: {m:?}");
        assert!(m[0].0, "the dragged end is the END: {m:?}");
        assert!((m[0].1 - (160.0 - 6.0) / 188.0).abs() < 1e-9, "{m:?}");
        slider_fire(root, "pointerup", PointerEvent::new().client_x(160));
    }

    #[test]
    fn media_slider_pointerup_clears_the_dragged_end() {
        register_test_host();
        set_test_rect(12, 200.0);
        let (vnode, log) = slider_range_with_log("pointerup");
        let mut all = Vec::new();
        slider_thumbs(&vnode, &mut all);
        let root = slider_element(&vnode, "hk-media-slider").expect("root");
        // Press the end thumb, then release: the dragged end is cleared.
        slider_fire(
            all[1],
            "pointerdown",
            PointerEvent::new()
                .client_x(160)
                .buttons(1)
                .current_target(12),
        );
        slider_fire(root, "pointerup", PointerEvent::new().client_x(160));
        // A press that CANNOT measure inserts no end but still arms the drag...
        set_test_rect(12, 0.0);
        slider_fire(
            root,
            "pointerdown",
            PointerEvent::new()
                .client_x(100)
                .buttons(1)
                .current_target(12),
        );
        // ...and the next measurable move must fall back to the START, not the
        // stale end.
        set_test_rect(12, 200.0);
        slider_fire(
            root,
            "pointermove",
            PointerEvent::new()
                .client_x(100)
                .buttons(1)
                .current_target(12),
        );
        let log = log.borrow().clone();
        assert_eq!(log.len(), 1, "one emission: {log:?}");
        assert!(
            !log[0].0,
            "the stale end must not survive pointerup: {log:?}"
        );
        slider_fire(root, "pointerup", PointerEvent::new().client_x(100));
    }

    #[test]
    fn media_slider_thin_rail_emits_nothing_from_a_press_or_move() {
        register_test_host();
        // 10px is thinner than both 6px insets: no position to report,
        // exactly like Vue's null for the same track.
        set_test_rect(13, 10.0);
        let (vnode, log) = slider_range_with_log("thin-rail");
        let root = slider_element(&vnode, "hk-media-slider").expect("root");
        slider_fire(
            root,
            "pointerdown",
            PointerEvent::new()
                .client_x(5)
                .buttons(1)
                .current_target(13),
        );
        slider_fire(
            root,
            "pointermove",
            PointerEvent::new()
                .client_x(5)
                .buttons(1)
                .current_target(13),
        );
        assert!(
            log.borrow().is_empty(),
            "a rail too thin to measure emits nothing: {:?}",
            log.borrow()
        );
        slider_fire(
            root,
            "pointerup",
            PointerEvent::new().client_x(5).current_target(13),
        );
        // The threshold is the two insets exactly: 12px is still too thin,
        // 13px reports a position.
        set_test_rect(13, 12.0);
        slider_fire(
            root,
            "pointerdown",
            PointerEvent::new()
                .client_x(6)
                .buttons(1)
                .current_target(13),
        );
        assert!(
            log.borrow().is_empty(),
            "12px is still too thin: {:?}",
            log.borrow()
        );
        set_test_rect(13, 13.0);
        slider_fire(
            root,
            "pointerdown",
            PointerEvent::new()
                .client_x(6)
                .buttons(1)
                .current_target(13),
        );
        assert_eq!(
            log.borrow().len(),
            1,
            "13px reports a position: {:?}",
            log.borrow()
        );
        slider_fire(
            root,
            "pointerup",
            PointerEvent::new().client_x(6).current_target(13),
        );
    }

    #[test]
    fn media_slider_release_elsewhere_clears_the_dragged_end_too() {
        register_test_host();
        set_test_rect(14, 200.0);
        let (vnode, log) = slider_range_with_log("elsewhere");
        let mut all = Vec::new();
        slider_thumbs(&vnode, &mut all);
        let root = slider_element(&vnode, "hk-media-slider").expect("root");
        // Press the END thumb, then a move with no held button: the drag
        // ended elsewhere and the dragged end must go with it.
        slider_fire(
            all[1],
            "pointerdown",
            PointerEvent::new()
                .client_x(160)
                .buttons(1)
                .current_target(14),
        );
        slider_fire(
            root,
            "pointermove",
            PointerEvent::new()
                .client_x(160)
                .buttons(0)
                .current_target(14),
        );
        assert!(
            log.borrow().is_empty(),
            "a buttonless move emits nothing: {:?}",
            log.borrow()
        );
        // The stale END can only show through the unmeasurable-press path:
        // a press that cannot measure inserts no end but still arms the drag,
        // so a surviving END would make the next move drag the END. With
        // the release-elsewhere clear it falls back to the START.
        set_test_rect(14, 0.0);
        slider_fire(
            root,
            "pointerdown",
            PointerEvent::new()
                .client_x(50)
                .buttons(1)
                .current_target(14),
        );
        assert!(
            log.borrow().is_empty(),
            "an unmeasurable press emits nothing: {:?}",
            log.borrow()
        );
        set_test_rect(14, 200.0);
        slider_fire(
            root,
            "pointermove",
            PointerEvent::new()
                .client_x(50)
                .buttons(1)
                .current_target(14),
        );
        let log = log.borrow().clone();
        assert_eq!(log.len(), 1, "one emission: {log:?}");
        assert!(
            !log[0].0,
            "the stale END must not survive a release elsewhere: {log:?}"
        );
        slider_fire(
            root,
            "pointerup",
            PointerEvent::new().client_x(160).current_target(14),
        );
    }

    #[test]
    fn media_slider_range_names_and_tab_stops_follow_the_locale_and_disabled() {
        // No track label: bare localized words, no leading space.
        let bare = MediaSlider(MediaSliderProps {
            ratio: 0.2,
            ratio_end: Some(0.8),
            ..Default::default()
        });
        let mut all = Vec::new();
        slider_thumbs(&bare, &mut all);
        let labels: Vec<String> = all
            .iter()
            .map(|el| {
                el.attributes
                    .iter()
                    .find(|(k, _)| k.as_str() == "aria-label")
                    .map(|(_, v)| v.clone())
                    .unwrap_or_default()
            })
            .collect();
        assert_eq!(labels, vec!["start".to_string(), "end".to_string()]);
        assert!(
            all.iter().all(|el| el
                .attributes
                .iter()
                .any(|(k, v)| k == "tabindex" && v == "0")),
            "an enabled range keeps both thumbs as Tab stops"
        );
        // Disabled: no Tab stops.
        let off = MediaSlider(MediaSliderProps {
            ratio: 0.2,
            ratio_end: Some(0.8),
            disabled: true,
            ..Default::default()
        });
        let mut off_thumbs = Vec::new();
        slider_thumbs(&off, &mut off_thumbs);
        assert_eq!(
            off_thumbs.len(),
            2,
            "a disabled range still renders both thumbs"
        );
        assert!(
            off_thumbs
                .iter()
                .all(|el| !el.attributes.iter().any(|(k, _)| k == "tabindex")),
            "a disabled range drops its Tab stops"
        );
    }
    #[test]
    fn media_slider_root_classes_carry_the_range_modifier_in_vue_order() {
        assert_eq!(
            media_slider_root_classes_for(true, true, "host"),
            "hk-media-slider hk-media-slider--range is-disabled host"
        );
        assert_eq!(
            media_slider_root_classes_for(false, false, ""),
            "hk-media-slider"
        );
    }

    #[test]
    fn media_slider_range_form_renders_band_and_two_thumbs() {
        let html = MediaSlider(MediaSliderProps {
            ratio: 0.25,
            ratio_end: Some(0.75),
            aria_label: Some("Segment".to_string()),
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains("hk-media-slider--range"));
        assert!(html.contains("hk-media-slider-selection"));
        assert!(!html.contains("hk-media-slider-fill"));
        // Two thumbs carry the slider role; the root is a group.
        assert_eq!(count(&html, "role=\"slider\""), 2);
        assert!(html.contains("role=\"group\""));
        // Each thumb's name sits on the thumb that carries its value:
        // "start" with 25, "end" with 75 (not just both words somewhere).
        let start_at = html.find("Segment start").expect("start label");
        let val_at = html[start_at..]
            .find("aria-valuenow=\"25\"")
            .expect("25 after start");
        assert!(val_at < 200, "the start label and its value are one thumb");
        let end_at = html.find("Segment end").expect("end label");
        let end_val = html[end_at..]
            .find("aria-valuenow=\"75\"")
            .expect("75 after end");
        assert!(end_val < 200, "the end label and its value are one thumb");
        assert!(html.contains("aria-valuemin=\"25\""));
    }

    #[test]
    fn media_slider_single_track_is_untouched_without_ratio_end() {
        let html = MediaSlider(MediaSliderProps {
            ratio: 0.25,
            ..Default::default()
        })
        .render_to_html();
        assert!(!html.contains("hk-media-slider--range"));
        assert!(html.contains("hk-media-slider-fill"));
        assert!(!html.contains("hk-media-slider-selection"));
    }

    #[test]
    fn media_slider_ratio_from_pointer_clamps_into_the_inset_rail() {
        // 200px rect, 6px insets → a 188px drawable rail.
        assert_eq!(
            media_slider_ratio_from_pointer(206.0, 200.0, 200.0, 6.0),
            0.0
        );
        assert_eq!(
            media_slider_ratio_from_pointer(394.0, 200.0, 200.0, 6.0),
            1.0
        );
        assert_eq!(
            media_slider_ratio_from_pointer(300.0, 200.0, 200.0, 6.0),
            0.5
        );
        // Out-of-rail pointers saturate (never extrapolate).
        assert_eq!(media_slider_ratio_from_pointer(0.0, 200.0, 200.0, 6.0), 0.0);
        assert_eq!(
            media_slider_ratio_from_pointer(900.0, 200.0, 200.0, 6.0),
            1.0
        );
        // A zero/negative-width rect, or one thinner than both insets,
        // answers 0 instead of dividing by zero.
        assert_eq!(media_slider_ratio_from_pointer(250.0, 200.0, 0.0, 6.0), 0.0);
        assert_eq!(
            media_slider_ratio_from_pointer(250.0, 200.0, -10.0, 6.0),
            0.0
        );
        assert_eq!(
            media_slider_ratio_from_pointer(250.0, 200.0, 10.0, 6.0),
            0.0
        );
    }

    #[test]
    fn media_slider_rail_emission_matches_the_vue_strings() {
        // Endpoints park the thumb ON the rail; the fill closes it off.
        assert_eq!(media_slider_rail_width(0.0, 6.0), "calc(0% - 0px)");
        assert_eq!(media_slider_rail_width(1.0, 6.0), "calc(100% - 12px)");
        assert_eq!(media_slider_rail_pos(0.0, 6.0), "calc(0% + 6px)");
        assert_eq!(media_slider_rail_pos(1.0, 6.0), "calc(100% - 6px)");
        // Quarter/half values (the html contract tests' ratios).
        assert_eq!(media_slider_rail_width(0.25, 6.0), "calc(25% - 3px)");
        assert_eq!(media_slider_rail_width(0.5, 6.0), "calc(50% - 6px)");
        assert_eq!(media_slider_rail_pos(0.25, 6.0), "calc(25% + 3px)");
        assert_eq!(media_slider_rail_pos(0.5, 6.0), "calc(50% + 0px)");
    }

    #[test]
    fn media_slider_aria_value_uses_js_rounding() {
        assert_eq!(media_slider_aria_value(0.0), 0);
        assert_eq!(media_slider_aria_value(0.5), 50);
        assert_eq!(media_slider_aria_value(1.0), 100);
        // Ties round toward +∞ (JS `Math.round`), not to even.
        assert_eq!(media_slider_aria_value(0.005), 1);
        assert_eq!(media_slider_aria_value(0.125), 13);
        // Non-finite input cannot produce a bogus aria value.
        assert_eq!(media_slider_aria_value(f64::NAN), 0);
        assert_eq!(media_slider_aria_value(f64::INFINITY), 0);
    }

    #[test]
    fn media_slider_root_classes_carry_the_disabled_and_host_modifiers() {
        assert_eq!(media_slider_root_classes(false, ""), "hk-media-slider");
        assert_eq!(
            media_slider_root_classes(true, ""),
            "hk-media-slider is-disabled"
        );
        assert_eq!(
            media_slider_root_classes(false, "hk-media-controls-seek"),
            "hk-media-slider hk-media-controls-seek"
        );
        assert_eq!(
            media_slider_root_classes(true, "hk-media-controls-vol"),
            "hk-media-slider is-disabled hk-media-controls-vol"
        );
    }

    #[test]
    fn media_slider_renders_the_vue_dom_contract() {
        let html = MediaSlider(MediaSliderProps {
            ratio: 0.25,
            buffered: 0.5,
            aria_label: Some("Seek".to_string()),
            class: "hk-media-controls-seek".to_string(),
            ..Default::default()
        })
        .render_to_html();

        assert!(
            html.contains("hk-media-slider hk-media-controls-seek"),
            "{html}"
        );
        assert!(html.contains(r#"data-size="md""#), "{html}");
        assert!(html.contains(r#"role="slider""#), "{html}");
        assert!(html.contains(r#"tabindex="-1""#), "{html}");
        assert!(html.contains(r#"aria-label="Seek""#), "{html}");
        assert!(html.contains(r#"aria-valuenow="25""#), "{html}");
        assert!(html.contains(r#"aria-valuemin="0""#), "{html}");
        assert!(html.contains(r#"aria-valuemax="100""#), "{html}");
        // The secondary fill only exists above zero (Vue's `buffered > 0`).
        assert_eq!(count(&html, "hk-media-slider-buffered"), 1, "{html}");
        // The inset-rail geometry: the rail var on the root, the buffered
        // and fill widths anchored at the rail start, the thumb ON the rail.
        assert!(html.contains("--hk-media-slider-rail-inset:6px"), "{html}");
        assert!(html.contains("width:calc(50% - 6px)"), "{html}");
        assert!(html.contains("hk-media-slider-fill"), "{html}");
        assert!(html.contains("width:calc(25% - 3px)"), "{html}");
        assert!(html.contains("hk-media-slider-thumb"), "{html}");
        assert!(html.contains("left:calc(25% + 3px)"), "{html}");
    }

    #[test]
    fn media_slider_omits_the_buffered_bar_at_zero_and_marks_disabled() {
        let html = MediaSlider(MediaSliderProps {
            ratio: 1.0,
            disabled: true,
            size: MediaSliderSize::Sm,
            ..Default::default()
        })
        .render_to_html();

        assert!(!html.contains("hk-media-slider-buffered"), "{html}");
        assert!(html.contains("hk-media-slider is-disabled"), "{html}");
        assert!(html.contains(r#"data-size="sm""#), "{html}");
        assert!(html.contains(r#"aria-valuenow="100""#), "{html}");
        assert!(html.contains("width:calc(100% - 12px)"), "{html}");
        assert!(html.contains("left:calc(100% - 6px)"), "{html}");
        // No aria-label attribute at all when the host gives none.
        assert!(!html.contains("aria-label"), "{html}");
    }

    #[test]
    fn media_slider_drag_registry_is_per_instance() {
        // R3 M5b restored the global-flag behaviour and every gate stayed green;
        // this pins the per-key semantics (one slider never marks another).
        set_media_slider_dragging("a", true);
        assert!(media_slider_is_dragging("a"));
        assert!(!media_slider_is_dragging("b"));
        set_media_slider_dragging("b", true);
        set_media_slider_dragging("a", false);
        assert!(!media_slider_is_dragging("a"));
        assert!(media_slider_is_dragging("b"));
        set_media_slider_dragging("b", false);
        assert!(!media_slider_is_dragging("b"));
    }

    #[test]
    fn media_slider_styles_come_from_the_canonical_vue_sheet() {
        let css = MediaSliderComponent::styles();
        // Selector spelling stays quote-agnostic here: the mirrored sheet is
        // compiled by the scss macro, so only the names/hooks are asserted.
        for needle in [
            ".hk-media-slider",
            ".hk-media-slider-buffered",
            ".hk-media-slider-fill",
            ".hk-media-slider-thumb",
            "data-size",
            ".is-disabled",
        ] {
            assert!(
                css.contains(needle),
                "media-slider css must carry the vue hook {needle}"
            );
        }
        assert!(
            !css.contains("CSS generation failed"),
            "scss compilation failed for the mirrored media-slider sheet"
        );
    }
}
