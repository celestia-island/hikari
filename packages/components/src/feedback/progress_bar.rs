// hi-components/src/feedback/progress_bar.rs
// ProgressBar — mirror of the canonical Vue `HkProgressBar`.
//
// The stylesheet is the SAME sheet the Vue library ships
// (`packages/vue/src/components/HkProgressBar.scss`, vendored under
// `src/styles/vue-mirror/`), compiled with `no_hash` so the
// `.hk-progress-bar*` class names are literal and identical in both forms.
// DOM contract (mirrors Vue one-to-one):
//
//   div.hk-progress-bar[data-size={size}]
//     span.hk-progress-bar-label                       (show_label OR a live
//                                                       overspend caption)
//       [ {display label} ]                           (show_label only)
//       span.hk-progress-bar-overspend-label
//           .hk-progress-bar-overspend-label-{tone}   (overspend active and
//                                                       overspend_label set)
//     div.hk-progress-bar-track [.hk-progress-bar-track--segments]
//                               [.hk-progress-bar-track--overspend]
//       ── segments mode ──
//       div.hk-progress-bar-seg [+segment.class]
//                                    (style: width %; background if color)
//       ── overspend mode (max + over_value; see progress_bar_overspend) ──
//       div.hk-progress-bar-secondary .hk-progress-bar-secondary-{status}
//                                    (style: width %, of the STRETCHED track)
//       div.hk-progress-bar-fill .hk-progress-bar-fill-{status}
//                                    (style: width %, quota share)
//       div.hk-progress-bar-overspend .hk-progress-bar-overspend-{tone}
//                                    [aria-hidden=true]
//                                    (style: inset-inline-start calc(main% +
//                                     1px); width calc(over% - 1px) — the
//                                     sheet carves the divider out of the
//                                     block, see its comment)
//       ── value mode ──
//       [div.hk-progress-bar-trail                     (ghost + trail set;
//                                    style: width %; aria-hidden=true)]
//       div.hk-progress-bar-secondary .hk-progress-bar-secondary-{status}
//                                    (style: width %; only when secondary)
//       div.hk-progress-bar-fill .hk-progress-bar-fill-{status}
//                                    (style: width %)
//       ── indeterminate ──
//       div.hk-progress-bar-indeterminate
//           .hk-progress-bar-indeterminate-{status}
//
// Replaces the retired legacy `Progress` component (`hk-progress-*`
// linear/circle variants, hand-rolled inline CSS); the ring half of the
// legacy component lives on in `progress_ring.rs` (mirror of HkProgressRing).

use crate::prelude::*;
use crate::styled::StyledComponent;

pub struct ProgressBarComponent;

/// The three status inks (Vue: `"loading" | "done" | "error"`, default
/// `loading`). Ignored in segments mode.
#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub enum ProgressBarStatus {
    #[default]
    Loading,
    Done,
    Error,
}

impl ProgressBarStatus {
    pub fn class_name(self) -> &'static str {
        match self {
            ProgressBarStatus::Loading => "loading",
            ProgressBarStatus::Done => "done",
            ProgressBarStatus::Error => "error",
        }
    }
}

/// Track size: `data-size` on the root (`xs` / `sm` / `md`, default `sm`).
#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub enum ProgressBarSize {
    Xs,
    #[default]
    Sm,
    Md,
}

impl ProgressBarSize {
    pub fn class_name(self) -> &'static str {
        match self {
            ProgressBarSize::Xs => "xs",
            ProgressBarSize::Sm => "sm",
            ProgressBarSize::Md => "md",
        }
    }
}

/// One block of a segmented progress bar (Vue: `HProgressBarSegment`).
/// `value` is a percentage (0-100); blocks lay left-to-right and their
/// values must not sum past 100.
#[derive(Clone, PartialEq, Debug, Default)]
pub struct ProgressBarSegment {
    pub value: f64,
    /// Any CSS color, including `rgb(var(--x) / a)` space syntax. `None`
    /// falls back to the theme primary background.
    pub color: Option<String>,
    /// Extra class appended to this block.
    pub class: String,
}

/// Tone of the overspend block (Vue: `OverspendTone`, default `"muted"`):
/// the muted track grey, or the error colour for a window already
/// meaningfully past quota.
#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub enum ProgressBarOverspendTone {
    #[default]
    Muted,
    Danger,
}

impl ProgressBarOverspendTone {
    /// The suffix Vue splices into `hk-progress-bar-overspend-{tone}` and
    /// `hk-progress-bar-overspend-label-{tone}`.
    pub fn class_name(self) -> &'static str {
        match self {
            ProgressBarOverspendTone::Muted => "muted",
            ProgressBarOverspendTone::Danger => "danger",
        }
    }
}

/// The three numbers Vue's `overspendGeometry` computed hands the render:
/// the stretched track (`max + overValue`) and the two shares of it.
#[derive(Clone, Copy, PartialEq, Debug)]
pub struct ProgressBarOverspend {
    /// The stretched track: `max + over`.
    pub total: f64,
    /// Quota-edge position, as a percentage of `total`.
    pub main_pct: f64,
    /// Overspend block width, as a percentage of `total`.
    pub over_pct: f64,
}

#[define_props]
pub struct ProgressBarProps {
    /// Determinate fill percentage input, scaled by `max`. `None` renders
    /// the indeterminate track.
    pub value: Option<f64>,

    /// Secondary (buffered) fill behind the primary one.
    pub secondary: Option<f64>,

    /// The `value`/`secondary` scale denominator (default 100).
    #[default(100.0)]
    pub max: f64,

    /// Fill ink.
    #[default]
    pub status: ProgressBarStatus,

    /// Track size (`data-size`).
    #[default]
    pub size: ProgressBarSize,

    /// Render the label line above the track.
    #[default]
    pub show_label: bool,

    /// Explicit label text; when empty the rounded percentage shows (and
    /// segments mode shows nothing without it).
    pub label: Option<String>,

    /// Segmented mode: when `Some` (an empty vec included) the track renders
    /// one block per segment instead of the value/secondary fills.
    pub segments: Option<Vec<ProgressBarSegment>>,

    /// Overspend amount, in the same unit as `value`/`max`: how far the
    /// measured quantity runs past `max`. Pass it explicitly when the caller
    /// clamps `value` itself (`value = min(used, quota)`, the quota-card
    /// shape); a `value` already past `max` derives `value - max` instead.
    /// `0` (or omitted) keeps the legacy single-fill bar untouched.
    pub over_value: Option<f64>,

    /// Caption for the overspend stretch ("超支 0.8 度"). Rendered next to
    /// the value label while overspend is active, in the overspend tone.
    pub overspend_label: Option<String>,

    /// Overspend block tone; see [`ProgressBarOverspendTone`].
    #[default]
    pub overspend_tone: ProgressBarOverspendTone,

    /// Trailing ghost layer (determinate value mode): a half-strength
    /// primary fill under the solid one, whose width rides the trail
    /// position prop. Off by default; the default render is identical to
    /// the legacy bar.
    #[default]
    pub ghost: bool,

    /// Debounce window (ms) for value changes, host-side: the first change
    /// of a burst applies immediately, everything landing inside the window
    /// coalesces into one trailing apply. 0 (default) is off. The runtime
    /// pacing lives in the host's animation clock, mirroring the Vue
    /// component's animation-bus window.
    #[default]
    pub debounce_ms: u32,

    /// Hold the displayed value at its running maximum - progress only
    /// ever moves forward while the pass runs; a None value clears the
    /// hold. For hosts whose event channel can deliver an older sample
    /// after a newer one.
    #[default]
    pub monotone: bool,

    /// The ghost layer's position in pct units, as animated by the host's
    /// clock (exponential approach toward value). None hides the layer.
    pub trail: Option<f64>,
}

fn clamp_pct(value: f64, max: f64) -> f64 {
    // Exactly Vue's expression: `Math.min(100, Math.max(0, value / max * 100))`.
    // A zero max therefore follows IEEE/JOOC semantics like JS — a positive
    // value becomes Infinity and clamps to 100, `0/0` stays NaN.
    ((value / max) * 100.0).clamp(0.0, 100.0)
}

/// Vue's `clampPct`: `Math.min(100, Math.max(0, n))` — an argument clamp, not
/// a ratio.
fn clamp_arg(n: f64) -> f64 {
    n.clamp(0.0, 100.0)
}

/// Vue's `roundPct`: `Math.round(n * 1e4) / 1e4`, keeping percentage widths
/// stable across float noise (4 decimals ≈ 0.1px on a 1000px track).
fn round_pct(n: f64) -> f64 {
    (n * 1e4).round() / 1e4
}

/// Vue's `overspendGeometry`: `None` on every legacy path.
///
/// The track grows to `max + overValue` so the quota edge keeps a fixed
/// visual share while the overspend stretch takes the rest — the quota-card
/// reading (a bar at 100% of quota keeps filling, just in the muted
/// "past quota" tone). Segments cannot sum past 100% and the indeterminate
/// sweep has no quantity, so neither enters this path; `over_value: 0` does
/// not either, which keeps the no-overspend render identical to the legacy
/// one.
pub fn progress_bar_overspend(
    value: Option<f64>,
    max: f64,
    over_value: Option<f64>,
    segmented: bool,
) -> Option<ProgressBarOverspend> {
    if segmented {
        return None;
    }
    let value = value?;
    // Vue: `Math.max(0, props.overValue != null ? props.overValue : value - max)`.
    let over = (over_value.unwrap_or(value - max)).max(0.0);
    // Vue's `!(over > 0)`: a zero over keeps the legacy bar, and a NaN over
    // (a NaN value, say) falls back with it rather than emitting NaN widths.
    if over.is_nan() || over <= 0.0 {
        return None;
    }
    let total = max + over;
    // A degenerate max/over pair (negative or zero total) has no meaningful
    // split — leave it to the legacy fill rather than emit NaN widths.
    if total.is_nan() || total <= 0.0 {
        return None;
    }
    Some(ProgressBarOverspend {
        total,
        // Quota edge: the consumed amount capped at `max`, so a value past
        // quota never paints past the divider.
        main_pct: round_pct(clamp_arg((value.min(max) / total) * 100.0)),
        over_pct: round_pct(clamp_arg((over / total) * 100.0)),
    })
}

/// `f64` → the same text the JS template literal would emit (`30`, not
/// `30.0`; `33.3333`, not `33.33330000…`).
fn pct_text(n: f64) -> String {
    if n.fract() == 0.0 && n.is_finite() {
        format!("{}", n as i64)
    } else {
        format!("{n}")
    }
}

#[component]
pub fn ProgressBar(props: ProgressBarProps) -> Element {
    let segmented = props.segments.is_some();
    let pct = props.value.map(|v| clamp_pct(v, props.max));
    // Vue's `overspendGeometry`; `None` on every legacy path.
    let overspend = progress_bar_overspend(props.value, props.max, props.over_value, segmented);
    // Vue's `secondaryPct`: the overlay is measured against the STRETCHED
    // track when there is one, the plain `max` otherwise.
    let secondary_pct = props
        .secondary
        .map(|v| clamp_pct(v, overspend.map_or(props.max, |g| g.total)));

    // Vue: explicit label wins; segments mode has no single value, so only
    // an explicit caller label shows there; otherwise the rounded percentage.
    let display_label = match &props.label {
        Some(label) if !label.is_empty() => label.clone(),
        _ => {
            if segmented {
                String::new()
            } else {
                match pct {
                    Some(pct) => format!("{}%", pct.round() as i64),
                    None => String::new(),
                }
            }
        }
    };

    // Vue's `overspendCaption`: the host's caption only while an overspend
    // stretch is live (an unreachable caption would be a lie about the bar).
    let overspend_caption = match (&props.overspend_label, overspend) {
        (Some(label), Some(_)) if !label.is_empty() => Some(label.clone()),
        _ => None,
    };
    let overspend_tone = props.overspend_tone.class_name();

    let mut track_classes = String::from("hk-progress-bar-track");
    if segmented {
        track_classes.push(' ');
        track_classes.push_str("hk-progress-bar-track--segments");
    }
    if overspend.is_some() {
        track_classes.push(' ');
        track_classes.push_str("hk-progress-bar-track--overspend");
    }

    let status = props.status.class_name();
    let root_size = props.size.class_name();

    // The overspend stretch's inline style: the 1px divider is CARVED out of
    // the block's inline-start edge (the sheet's comment says why), so the
    // seam stays exactly 1px whatever the track width and a sub-pixel
    // overspend ends up 0 wide.
    let overspend_style = overspend.map(|g| {
        format!(
            "inset-inline-start:calc({}% + 1px);width:calc({}% - 1px)",
            pct_text(g.main_pct),
            pct_text(g.over_pct)
        )
    });

    rsx! {
        div {
            class: "hk-progress-bar",
            "data-size": root_size,
            if let Some(caption) = overspend_caption {
                // Vue's label row with a caption: the value label (only when
                // `showLabel`) followed by the overspend caption, both inside
                // the one `.hk-progress-bar-label` span.
                span { class: "hk-progress-bar-label",
                    if props.show_label {
                        "{display_label}"
                    }
                    span { class: format!("hk-progress-bar-overspend-label hk-progress-bar-overspend-label-{overspend_tone}"),
                        "{caption}"
                    }
                }
            } else if props.show_label {
                span { class: "hk-progress-bar-label",
                    "{display_label}"
                }
            }
            div {
                class: track_classes,
                if let Some(segments) = &props.segments {
                    for (i, seg) in segments.iter().enumerate() {
                        {
                            let width = format!("{}%", seg.value.clamp(0.0, 100.0));
                            let mut style = format!("width:{width}");
                            if let Some(color) = &seg.color {
                                style.push_str(&format!(";background:{color}"));
                            }
                            let mut classes = String::from("hk-progress-bar-seg");
                            if !seg.class.is_empty() {
                                classes.push(' ');
                                classes.push_str(&seg.class);
                            }
                            rsx! {
                                div {
                                    key: i,
                                    class: classes,
                                    style: style,
                                }
                            }
                        }
                    }
                } else if let (Some(g), Some(style)) = (overspend, overspend_style) {
                    if let Some(secondary) = secondary_pct {
                        div {
                            class: format!("hk-progress-bar-secondary hk-progress-bar-secondary-{status}"),
                            style: format!("width:{}%", pct_text(secondary)),
                        }
                    }
                    div {
                        class: format!("hk-progress-bar-fill hk-progress-bar-fill-{status}"),
                        style: format!("width:{}%", pct_text(g.main_pct)),
                    }
                    div {
                        class: format!("hk-progress-bar-overspend hk-progress-bar-overspend-{overspend_tone}"),
                        style: style,
                        "aria-hidden": "true",
                    }
                } else if let Some(pct) = pct {
                    // The trailing ghost (opt-in ghost + a trail position
                    // from the host's clock): half-strength ink UNDER the
                    // solid fill, one beat behind. None hides the layer,
                    // and reduced-motion hosts simply never feed it.
                    if props.ghost {
                        if let Some(trail) = props.trail {
                            div {
                                class: "hk-progress-bar-trail",
                                style: format!("width:{}%", pct_text(clamp_arg(trail))),
                                "aria-hidden": "true",
                            }
                        }
                    }
                    if let Some(secondary) = secondary_pct {
                        div {
                            class: format!("hk-progress-bar-secondary hk-progress-bar-secondary-{status}"),
                            style: format!("width:{}%", pct_text(secondary)),
                        }
                    }
                    div {
                        class: format!("hk-progress-bar-fill hk-progress-bar-fill-{status}"),
                        style: format!("width:{}%", pct_text(pct)),
                    }
                } else {
                    div {
                        class: format!("hk-progress-bar-indeterminate hk-progress-bar-indeterminate-{status}"),
                    }
                }
            }
        }
    }
}

impl StyledComponent for ProgressBarComponent {
    fn styles() -> &'static str {
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkProgressBar.scss", no_hash }.0
    }

    fn name() -> &'static str {
        "progress-bar"
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn progress_bar_clamp_matches_the_vue_math() {
        assert_eq!(clamp_pct(50.0, 100.0), 50.0);
        assert_eq!(clamp_pct(-10.0, 100.0), 0.0);
        assert_eq!(clamp_pct(150.0, 100.0), 100.0);
        assert_eq!(clamp_pct(3.0, 4.0), 75.0);
        // Vue parity on the degenerate max: 10/0 → Infinity → clamp → 100.
        assert_eq!(clamp_pct(10.0, 0.0), 100.0);
        // 0/0 is NaN in both runtimes.
        assert!(clamp_pct(0.0, 0.0).is_nan());
    }

    #[test]
    fn progress_bar_defaults_match_the_vue_props() {
        let props = ProgressBarProps::default();
        assert_eq!(props.value, None);
        assert_eq!(props.secondary, None);
        assert_eq!(props.max, 100.0);
        assert_eq!(props.status, ProgressBarStatus::Loading);
        assert_eq!(props.size, ProgressBarSize::Sm);
        assert!(!props.show_label);
        assert_eq!(props.label, None);
        assert_eq!(props.segments, None);
        // Vue's overspend trio defaults: `overValue: null`,
        // `overspendLabel: undefined`, `overspendTone: "muted"`.
        assert_eq!(props.over_value, None);
        assert_eq!(props.overspend_label, None);
        assert_eq!(props.overspend_tone, ProgressBarOverspendTone::Muted);
    }

    #[test]
    fn progress_bar_overspend_tone_tokens_match_vue() {
        // Vue's `OverspendTone` is exactly these two variants.
        assert_eq!(ProgressBarOverspendTone::Muted.class_name(), "muted");
        assert_eq!(ProgressBarOverspendTone::Danger.class_name(), "danger");
    }

    /// Vue's `overspendGeometry`, arm by arm: the explicit `overValue`, the
    /// derived `value - max`, and every path that must stay legacy (`None`
    /// over_value on an in-quota value, `0`, segments, no value, a
    /// degenerate total).
    #[test]
    fn progress_bar_overspend_geometry_matches_the_vue_math() {
        // Explicit over on a clamped value (the quota-card shape): the track
        // stretches to max + over and the quota edge keeps its share.
        let g = progress_bar_overspend(Some(100.0), 100.0, Some(20.0), false)
            .expect("an explicit 20 over keeps an overspend band");
        assert_eq!(g.total, 120.0);
        // 100/120*100 = 83.33333… → roundPct → 83.3333
        assert_eq!(g.main_pct, 83.3333);
        // 20/120*100 = 16.66666… → roundPct → 16.6667
        assert_eq!(g.over_pct, 16.6667);

        // No explicit over: `value - max` derives it.
        let derived = progress_bar_overspend(Some(120.0), 100.0, None, false)
            .expect("a value past max derives its overspend");
        assert_eq!(derived.total, 120.0);
        // The quota edge caps at max, so it never paints past the divider.
        assert_eq!(derived.main_pct, 83.3333);
        assert_eq!(derived.over_pct, 16.6667);

        // In quota and no explicit over → the legacy single fill.
        assert_eq!(progress_bar_overspend(Some(40.0), 100.0, None, false), None);
        // `overValue: 0` keeps the legacy render byte-identical.
        assert_eq!(
            progress_bar_overspend(Some(100.0), 100.0, Some(0.0), false),
            None
        );
        // A negative explicit over is floored to 0 → legacy.
        assert_eq!(
            progress_bar_overspend(Some(100.0), 100.0, Some(-5.0), false),
            None
        );
        // Segments mode and the indeterminate sweep never enter this path.
        assert_eq!(
            progress_bar_overspend(Some(100.0), 100.0, Some(20.0), true),
            None
        );
        assert_eq!(progress_bar_overspend(None, 100.0, Some(20.0), false), None);
        // A degenerate max/over pair (a zero or negative total) has no
        // meaningful split and falls back to the legacy fill.
        assert_eq!(
            progress_bar_overspend(Some(0.0), 0.0, Some(0.0), false),
            None
        );
        assert_eq!(
            progress_bar_overspend(Some(-10.0), -20.0, Some(5.0), false),
            None
        );
    }

    /// With an explicit `overValue` the value label still reports the RAW
    /// value against `max` (Vue's `pct`, not the stretched share).
    #[test]
    fn progress_bar_overspend_keeps_the_value_label_on_the_unstretched_pct() {
        let html = ProgressBar(ProgressBarProps {
            value: Some(110.0),
            max: 100.0,
            over_value: Some(10.0),
            show_label: true,
            ..Default::default()
        })
        .render_to_html();
        // Vue clamps `pct` at 100 → "100%", while the track shows 90.9091.
        assert!(html.contains(">100%</span>"), "{html}");
        assert!(html.contains("width:90.9091%"), "{html}");
    }

    /// The no-overspend render is the legacy one, byte for byte: no overspend
    /// band, no track modifier, no caption even when `overspend_label` is
    /// set (Vue's `overspendCaption` needs the live geometry).
    ///
    /// MUT: render the band unconditionally (`overspend_style` from
    /// MUT: `props.over_value.map(..)`) → the legacy arm fails.
    /// MUT: drop the `overspend.is_some()` gate on the caption → the
    /// MUT: caption-less arm fails.
    #[test]
    fn progress_bar_without_overspend_renders_the_legacy_bar() {
        let html = ProgressBar(ProgressBarProps {
            value: Some(40.0),
            over_value: Some(0.0),
            overspend_label: Some("超支 0.8 度".to_string()),
            show_label: true,
            ..Default::default()
        })
        .render_to_html();
        for needle in [
            r#"data-size="sm""#,
            "hk-progress-bar-fill hk-progress-bar-fill-loading",
            "width:40%",
            ">40%</span>",
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        for forbidden in [
            "hk-progress-bar-overspend",
            "hk-progress-bar-track--overspend",
        ] {
            assert!(
                !html.contains(forbidden),
                "no {forbidden} without a live overspend: {html}"
            );
        }
    }

    /// The overspend render: the stretched track, the quota-edge fill, the
    /// carved 1px seam, the caption in the value label's row and the tone
    /// class on both the band and the caption.
    ///
    /// MUT: delete the overspend band node from the render → the band and
    /// MUT: seam assertions fail.
    /// MUT: hardcode the band's tone class to `-muted` → the danger arm
    /// MUT: fails.
    /// MUT: hardcode the caption's tone class to `-muted` → the danger arm
    /// MUT: fails.
    /// MUT: drop `hk-progress-bar-track--overspend` from `track_classes` →
    /// MUT: the modifier assertion fails.
    #[test]
    fn progress_bar_overspend_renders_the_band_the_seam_and_the_caption() {
        let html = ProgressBar(ProgressBarProps {
            value: Some(100.0),
            over_value: Some(25.0),
            overspend_label: Some("超支 0.8 度".to_string()),
            show_label: true,
            ..Default::default()
        })
        .render_to_html();
        for needle in [
            // The track wears the modifier the sheet's fill-squaring rule
            // keys off.
            "hk-progress-bar-track hk-progress-bar-track--overspend",
            // Quota edge: 100/125 → 80, so the fill stops at the divider.
            "hk-progress-bar-fill hk-progress-bar-fill-loading",
            "width:80%",
            // The band: 25/125 → 20%, carved by 1px at both ends.
            "hk-progress-bar-overspend hk-progress-bar-overspend-muted",
            "inset-inline-start:calc(80% + 1px);width:calc(20% - 1px)",
            r#"aria-hidden="true""#,
            // The caption rides the label row in the overspend tone.
            "hk-progress-bar-overspend-label hk-progress-bar-overspend-label-muted",
            "超支 0.8 度",
            // …beside the value label, still reported against `max`.
            "hk-progress-bar-label\">100%<span",
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }

        // The danger tone reaches BOTH class sites, not just one.
        let danger = ProgressBar(ProgressBarProps {
            value: Some(90.0),
            max: 100.0,
            over_value: Some(10.0),
            overspend_label: Some("way past quota".to_string()),
            overspend_tone: ProgressBarOverspendTone::Danger,
            ..Default::default()
        })
        .render_to_html();
        assert!(
            danger.contains("hk-progress-bar-overspend hk-progress-bar-overspend-danger"),
            "the band wears the tone: {danger}"
        );
        assert!(
            danger
                .contains("hk-progress-bar-overspend-label hk-progress-bar-overspend-label-danger"),
            "the caption wears the tone: {danger}"
        );
        assert!(
            !danger.contains("-overspend-muted"),
            "the danger tone must not leak a muted class: {danger}"
        );
        // 90 of the stretched 110 → the quota edge at 81.8182, the band at
        // 9.0909 (the same shares Vue's `roundPct` prints).
        assert!(danger.contains("width:81.8182%"), "{danger}");
        assert!(
            danger.contains("inset-inline-start:calc(81.8182% + 1px);width:calc(9.0909% - 1px)"),
            "{danger}"
        );
    }

    /// A live overspend with no caption renders the label span (holding only
    /// the value label when `show_label`), and no caption child. Vue's
    /// `renderLabel` keeps the span because `overspendCaption` decides the
    /// row's existence only when a caption is there — without one it is the
    /// legacy `showLabel`-only span.
    #[test]
    fn progress_bar_overspend_without_a_caption_keeps_the_value_label_only() {
        let html = ProgressBar(ProgressBarProps {
            value: Some(100.0),
            over_value: Some(20.0),
            show_label: true,
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains("hk-progress-bar-overspend "), "{html}");
        assert!(!html.contains("hk-progress-bar-overspend-label"), "{html}");
        assert!(
            html.contains("hk-progress-bar-label\">100%</span>"),
            "{html}"
        );

        // The secondary overlay measures against the STRETCHED track.
        let buffered = ProgressBar(ProgressBarProps {
            value: Some(100.0),
            secondary: Some(60.0),
            over_value: Some(100.0),
            ..Default::default()
        })
        .render_to_html();
        // 60 / 200 → 30.
        assert!(
            buffered.contains("hk-progress-bar-secondary hk-progress-bar-secondary-loading"),
            "{buffered}"
        );
        assert!(buffered.contains("width:30%"), "{buffered}");
    }

    #[test]
    fn progress_bar_status_and_size_tokens() {
        assert_eq!(ProgressBarStatus::Loading.class_name(), "loading");
        assert_eq!(ProgressBarStatus::Done.class_name(), "done");
        assert_eq!(ProgressBarStatus::Error.class_name(), "error");
        assert_eq!(ProgressBarSize::Xs.class_name(), "xs");
        assert_eq!(ProgressBarSize::Sm.class_name(), "sm");
        assert_eq!(ProgressBarSize::Md.class_name(), "md");
    }

    #[test]
    fn progress_bar_styles_come_from_the_canonical_vue_sheet() {
        let css = ProgressBarComponent::styles();
        assert!(
            css.contains(".hk-progress-bar") && css.contains(".hk-progress-bar-track"),
            "progress bar css must carry the vue classes"
        );
        assert!(
            !css.contains("CSS generation failed"),
            "scss compilation failed for the mirrored progress bar sheet"
        );
    }
}
