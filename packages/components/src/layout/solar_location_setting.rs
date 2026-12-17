// hi-components/src/layout/solar_location_setting.rs
// SolarLocationSetting — mirror of the canonical Vue `HkSolarLocationSetting`:
// the solar clock's location STRATEGY card plus its editor modal (the
// user-visible, user-editable ladder: timezone → ip → manual).
//
// The stylesheet is the SAME sheet the Vue library ships
// (`packages/vue/src/components/HkSolarLocationSetting.scss`, vendored
// under `src/styles/vue-mirror/`), compiled with `no_hash` so the
// `.hk-solar-*` class names are literal and identical in both forms.
//
// DOM contract (mirrors the Vue render output one-to-one):
//
//   ── the settings card (the standard HkCard face, 2026-11-05 wave) ──
//   div.hk-card.hk-solar-setting
//     div.hk-card-header > h3.hk-card-title?             (card_title prop;
//                              None → the localized default, "" → hidden)
//     div.hk-card-body
//       div.hk-solar-row
//         div.hk-solar-summary [data-strategy]
//           span.hk-solar-summary-icon [aria-hidden=true] (the lucide glyph)
//           span.hk-solar-summary-text                    (live summary)
//         span.hk-solar-edit-wrap [title]                 (tooltip host: a
//                              disabled button drops pointer events, so the
//                              title lives here — same choice as Vue)
//           button.hk-icon-button.hk-icon-button-28
//                  .hk-icon-button-ghost.hk-solar-edit    (mirrored
//                              IconButton — size 28 / ghost; emits
//                              type="button" like the Vue twin (2026-11-06
//                              family parity))
//                  [disabled] [aria-label="Edit"]         (disabled =
//                              editor_disabled; the label stays "Edit" —
//                              the wrapper's title explains the lock)
//                  [aria-describedby]                     (disabled only —
//                              points at the reason span below)
//           span.hk-solar-edit-reason [id]                (disabled only —
//                              the visually hidden editAutoOnly text, so
//                              keyboard/AT users hear the lock too: a
//                              natively disabled control is unfocusable
//                              and never shows a tooltip)
//             span.hk-icon-button-icon
//               span[style="display:contents"] > svg       (lucide pencil, 16)
//       {mirrored Modal}                                  (teleports out in
//                                                          Vue; tree-wise a
//                                                          body child)
//   ── the editor (mirrored Modal, width "sm", Cancel/Apply footer) ──
//   div.hk-modal… > div.hk-solar-editor [data-strategy]
//     div.hk-tabs[data-variant=segmented][data-scrollable=true]
//       div.hk-tabs-scroller                             (plain div — delta)
//         div.hk-tabs-list[data-variant=segmented][data-block=true]
//                              [role=radiogroup][aria-label]
//           div.hk-tabs-indicator                        (inert — delta)
//           button.hk-tabs-trigger[type=button][role=radio][aria-checked]
//               [data-active?] [tabindex=0|-1]
//             span.hk-tabs-trigger-icon?                 (the lucide glyph)
//             span {label}
//     p.hk-solar-hint                                   (per-strategy copy)
//     div.hk-solar-detected [data-test=hk-solar-detected]? (the detected-
//                              value readout; Vue renders it for the
//                              timezone / ip drafts, the host feeds it)
//       div.hk-solar-detected-row                         (one info per line)
//         span.hk-solar-detected-label {label}
//         div.hk-solar-detected-value
//           {mirrored CopyBadge}…                         (click-to-copy tags)
//       div.hk-solar-detected-status [data-state]?        (probe note:
//         probing = mirrored Spinner, centered + hidden announcement;
//         failed / unconfigured = the visible message)
//         span {message}
//         button.hk-btn…hk-solar-detected-retry?          (retry affordance —
//                              FAILED ONLY; with no lookup source
//                              registered there is nothing to retry)
//     ── manual only ──
//     div.hk-solar-manual
//       {mirrored TimeZoneGlobe}                         (the band picker)
//       div.hk-solar-hemisphere
//         label.hk-solar-field-label                     (Hemisphere)
//         div.hk-tabs… (the segmented hemisphere strip, no icons)
//       p.hk-solar-resolved [data-test=hk-solar-resolved]? (the readout)
//
// STATE CONTRACT (the crate's zero-signal rule): Vue's engine state
// (`solarLocationStrategy` / `solarManualLocation`) and the modal's draft
// (`draftStrategy` / `draftTimeZone` / `draftHemisphere`) are ALL refs in
// Vue; the mirror takes every one of them as a CONTROLLED prop and exposes
// the activation edges — [`SolarLocationSettingProps::on_open`] (Edit),
// `on_close` (modal ✕ / Cancel), `on_strategy_change` / `on_time_zone_change`
// / `on_hemisphere_change` (the editor), and `on_apply` (OK: the host runs
// the engine setters + refresh, then emits nothing — Vue's `applied` emit
// corresponds to flipping its own state). Seeding the draft on open is the
// host's job, exactly like Vue's `seedDraft()`.
//
// Deltas vs Vue (documented, not accidental):
//   * NO ENGINE. `theme/useSolarTime.ts` (storage, `Intl`-based zone
//     offsets, the sun clock, the IP-insight probe) is not mirrored: the
//     strategy, manual location and system zone id arrive as props, and
//     the manual pane's resolved-coordinates readout is either passed in
//     ([`SolarLocationSettingProps::resolved_geo`]) or derived from the
//     standard-offset prop via [`solar_manual_location_geo`] (Vue's
//     formula — hemisphere fixes the latitude's sign, longitude =
//     standard offset / 4 — with `Intl` doing the offset in Vue and the
//     host doing it here).
//   * The reason span's id is STATIC here (`hk-solar-edit-reason`) while
//     Vue allocates a per-instance counter id (a page may mount several
//     cards). tairitsu keeps renders deterministic (no instance state), so
//     a host mounting several cards must scope its own ids — documented
//     renderer delta, the describedby wiring is identical.
//   * NO THEME ENGINE EITHER. Vue reads `useTheme().currentMode` itself
//     and disables the Edit control unless the mode is `system`; the card
//     takes [`SolarLocationSettingProps::editor_disabled`] and the host
//     feeds `current_mode != System`. The wrapper's title switches to the
//     `editAutoOnly` string while disabled (Vue picks the same string).
//   * NO READOUT ENGINE either. Vue's editor derives the detected-value
//     rows itself (the device zone's band/cities for "timezone"; the
//     IP-insight probe + its retry affordance for "ip"). The mirror takes
//     the finished rows as [`SolarLocationEditorProps::detected`] — the
//     host owns the probe and its state, the same seam as the engine
//     delta above. `None` hides the block (Vue's manual pane has none);
//     note the crate renders a Some block for ANY draft, manual
//     included — Vue-identical hosts pass None there.
//   * THE EDITOR IS ONE BODY, TWO ENTRIES (2026-11-19 direction, the
//     extraction Vue itself made: the modal moved out of the card into
//     `HkSolarLocationEditor`). [`solar_location_editor_body`] builds
//     `div.hk-solar-editor` and everything under it ONCE; this card wraps
//     it in its modal, and [`SolarLocationEditor`] — the standalone
//     entry a host without the card mounts (the theme panel's auto
//     option) — wraps the same node in the SAME `sm` modal. The card's
//     `open`/`draft_*`/`detected`/`resolved_geo`/`on_*` props are the body
//     arguments, so the two entries cannot drift; nothing is copied. The
//     editor's own props struct ([`SolarLocationEditorProps`]) is one
//     field WIDER (`open`), because a host that mounts figures out its own
//     affordance — the card is always open inside its modal.
//   * `HkTabs.scss` IS vendored now (2026-11-28, the `SegmentedTabs` SSR
//     wave) and ships through both style lanes, so this editor's strip is
//     styled by the family sheet. Its DOM hooks remain the same `hk-tabs*`
//     classes/attributes Vue's HkTabs emits for the plain options this
//     editor passes (no spans, no merged runs, no edge actions):
//     `data-variant`/`data-block`/`role=radiogroup`,
//     `role=radio` + `aria-checked` + `data-active` triggers, the roving
//     tabindex (the active trigger joins the page tab sequence). The
//     scroller wrapper is a plain `div.hk-tabs-scroller` (the
//     overlay-scrollbar viewport is not mirrored — the same delta family
//     as `basic/card.rs`'s `hk-card-body-scroll`), and the sliding
//     indicator renders WITHOUT `data-ready`: Vue gates its visibility on
//     a measured frame, and there is no measurement pairing in the crate
//     this wave, so it stays the sheet's transparent pre-measurement self
//     and a host may measure and light it up.
//   * The four glyphs (the summary's lucide `Clock` / `Globe2` / `MapPin`
//     plus the Edit action's `Pencil`, all size 16) are TRUSTED STATIC
//     MARKUP through `dangerous_inner_html` (ledger L49: an `rsx!` `svg {}`
//     child lands in the HTML namespace; `Globe2` is lucide's `earth` icon
//     under its alias — the class pair says `lucide-earth`), serialized
//     byte for byte the way `lucide-vue-next` v1 renders `<Clock
//     size={16} />`. The summary glyphs mount on their own
//     `span.hk-solar-summary-icon`; the Pencil rides the mirrored
//     `IconButton`'s `icon_slot` (so the `.hk-icon-button-icon` box is
//     preserved exactly as Vue's `icon` slot renders it) and therefore
//     needs its own `span[style="display:contents"]` mount — the standard
//     crate glyph host (`display/timeline.rs`, `display/empty_state.rs`),
//     which is layout-neutral wherever it lands.
//   * `refreshThemeClock()` on apply is the host's step (the engine call
//     it belongs to is not mirrored).
//
// I18N: every string rides `hikari_i18n::t` under
// `components.hk.solarLocationSetting.*` — the English literals are the
// canonical ones from the Vue app dictionary (`hikari::theme.solar.*` in
// `packages/vue/src/i18n/locales/en/platform.json`), re-keyed to the
// crate's component namespace (the same mapping `layout/affix_picker.rs`
// applies). Keys: title, edit, editAutoOnly, apply, cancel, cardTitle, summaryTimezone,
// summaryIp, strategyTimezone, strategyIp, strategyManual, timezoneHint,
// ipHint, manualHint, detectedZone, detectedBand, detectedOffset,
// detectedCities, detectedIp, detectedAsn, detectedOrg, detectedRegion,
// detectedIpZone, detectedSource, detectedProbing, detectedRefreshFailed,
// detectedFailed, detectedRetry, detectedUnconfigured, hemisphere, north,
// south, resolvedAt. Of these only
// title/edit/editAutoOnly/apply/cancel + cardTitle/summary*/strategy*/hints/
// hemisphere/north/south + resolvedAt are t()ed HERE (18 call sites); the detected*
// keys are BUNDLE-SIDE — hosts building the readout rows localize them — the
// crate itself never t()s them in its RENDER. (Its TESTS do feed pre-localized
// text into `message` fields and assert it renders; that is fixture data, not
// the crate translating.)

// These kernels are line-for-line ports of the upstream JS math: the negated
// comparisons, manual clamps and inline tuple types keep the port auditable
// against the source, so the idiomatic-rewrite lints are off here.
#![allow(clippy::neg_cmp_op_on_partial_ord)]
#![allow(clippy::collapsible_if)]
#![allow(clippy::type_complexity)]
#![allow(clippy::too_many_arguments)]
use hikari_i18n::t;

use crate::basic::time_zone_globe::{TimeZoneGlobe, TimeZoneGlobeProps};
use crate::basic::{
    Button, ButtonProps, ButtonSize, ButtonVariant, IconButton, IconButtonProps, IconButtonSize,
    IconButtonVariant,
};
use crate::feedback::modal::{Modal, ModalAction, ModalActionVariant, ModalProps};
use crate::feedback::{Spinner, SpinnerProps, SpinnerSize};
use crate::prelude::*;
use crate::styled::StyledComponent;
use crate::theme::copy_badge::{CopyBadge, CopyBadgeProps};

pub struct SolarLocationSettingComponent;

/// How the solar clock decides where the sun is (Vue:
/// `SolarLocationStrategy`).
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum SolarLocationStrategy {
    #[default]
    Timezone,
    Ip,
    Manual,
}

impl SolarLocationStrategy {
    /// The union token exactly as Vue stores/emits it (also the
    /// `data-strategy` attribute and the segmented option key).
    pub fn token(self) -> &'static str {
        match self {
            SolarLocationStrategy::Timezone => "timezone",
            SolarLocationStrategy::Ip => "ip",
            SolarLocationStrategy::Manual => "manual",
        }
    }
}

/// Vue's tab-key cast back into the enum (`value as SolarLocationStrategy`
/// on the trusted option keys).
pub fn solar_strategy_from_token(token: &str) -> Option<SolarLocationStrategy> {
    match token {
        "timezone" => Some(SolarLocationStrategy::Timezone),
        "ip" => Some(SolarLocationStrategy::Ip),
        "manual" => Some(SolarLocationStrategy::Manual),
        _ => None,
    }
}

/// Which half of the globe the observer stands on — a timezone pins only
/// the longitude, so the hemisphere decides the latitude's sign (Vue:
/// `SolarHemisphere`).
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum SolarHemisphere {
    #[default]
    North,
    South,
}

impl SolarHemisphere {
    /// The union token (also the segmented option key).
    pub fn token(self) -> &'static str {
        match self {
            SolarHemisphere::North => "north",
            SolarHemisphere::South => "south",
        }
    }
}

/// Vue's tab-key cast for the hemisphere group.
pub fn solar_hemisphere_from_token(token: &str) -> Option<SolarHemisphere> {
    match token {
        "north" => Some(SolarHemisphere::North),
        "south" => Some(SolarHemisphere::South),
        _ => None,
    }
}

/// Manual solar location: an IANA timezone id plus a hemisphere (Vue:
/// `SolarManualLocation`).
#[derive(Clone, PartialEq, Debug, Default)]
pub struct SolarManualLocation {
    pub time_zone: String,
    pub hemisphere: SolarHemisphere,
}

/// A geographic fix (Vue: `GeoLocation`).
#[derive(Clone, Copy, PartialEq, Debug)]
pub struct SolarGeo {
    pub lat: f64,
    pub lng: f64,
}

/// Vue's `DEFAULT_GEO_LOCATION` — the manual strategy's latitude
/// magnitude and its longitude fallback.
pub const SOLAR_DEFAULT_GEO: SolarGeo = SolarGeo {
    lat: 31.23,
    lng: 121.47,
};

/// Vue's `manualLocationOf`: the hemisphere fixes the latitude's sign and
/// the STANDARD zone offset (minutes east of UTC — `Intl`'s job in Vue,
/// the host's here) fixes the longitude at a quarter degree per minute.
pub fn solar_manual_location_geo(
    standard_offset_minutes: f64,
    hemisphere: SolarHemisphere,
) -> SolarGeo {
    SolarGeo {
        lat: match hemisphere {
            SolarHemisphere::South => -SOLAR_DEFAULT_GEO.lat,
            SolarHemisphere::North => SOLAR_DEFAULT_GEO.lat,
        },
        lng: standard_offset_minutes / 4.0,
    }
}

/// One decimal, rounding half away from zero — JavaScript's
/// `toFixed(1)` for the coordinate range this readout prints (Rust's
/// `{:.1}` rounds half to even and would print 86.25 as "86.2" where the
/// Vue form prints "86.3").
pub fn solar_format_coord(value: f64) -> String {
    format!("{:.1}", (value * 10.0).round() / 10.0)
}

/// The readout line: `t("…resolvedAt")` with `{lat}` / `{lng}` filled in,
/// in Vue's replace order.
pub fn solar_resolved_text(geo: SolarGeo) -> String {
    t(
        "components.hk.solarLocationSetting.resolvedAt",
        "Sun clock resolves to ≈ {lat}, {lng}",
    )
    .replace("{lat}", &solar_format_coord(geo.lat))
    .replace("{lng}", &solar_format_coord(geo.lng))
}

/// The strategy's localized short name (the segmented option labels).
pub fn solar_strategy_label(strategy: SolarLocationStrategy) -> String {
    match strategy {
        SolarLocationStrategy::Timezone => t(
            "components.hk.solarLocationSetting.strategyTimezone",
            "Time zone",
        ),
        SolarLocationStrategy::Ip => t(
            "components.hk.solarLocationSetting.strategyIp",
            "IP location",
        ),
        SolarLocationStrategy::Manual => t(
            "components.hk.solarLocationSetting.strategyManual",
            "Manual",
        ),
    }
}

/// The hemisphere's localized name.
pub fn solar_hemisphere_label(hemisphere: SolarHemisphere) -> String {
    match hemisphere {
        SolarHemisphere::North => t("components.hk.solarLocationSetting.north", "Northern"),
        SolarHemisphere::South => t("components.hk.solarLocationSetting.south", "Southern"),
    }
}

/// The row's live summary (Vue's `summaryText` computed): the fixed
/// policy shapes — "Auto · By time zone" for the offline default,
/// "Auto · IP location" for the network cascade — and the manual
/// strategy's stored pin (`Manual · {zone} · {hemisphere}`, falling back
/// to the system zone and the neutral north when no fix is stored —
/// Vue's `??` nullish fallbacks, so an EMPTY stored zone stays empty).
pub fn solar_summary_text(
    strategy: SolarLocationStrategy,
    manual_location: Option<&SolarManualLocation>,
    system_time_zone: &str,
) -> String {
    match strategy {
        SolarLocationStrategy::Ip => t(
            "components.hk.solarLocationSetting.summaryIp",
            "Auto · IP location",
        ),
        SolarLocationStrategy::Manual => {
            let (zone, hemisphere) = match manual_location {
                Some(location) => (location.time_zone.as_str(), location.hemisphere),
                None => (system_time_zone, SolarHemisphere::North),
            };
            format!(
                "{} · {} · {}",
                solar_strategy_label(strategy),
                zone,
                solar_hemisphere_label(hemisphere)
            )
        }
        SolarLocationStrategy::Timezone => t(
            "components.hk.solarLocationSetting.summaryTimezone",
            "Auto · By time zone",
        ),
    }
}

/// The per-strategy explanation under the segmented strip (Vue's
/// `hintText`) — the strategy's PRINCIPLE, stated without colons.
pub fn solar_strategy_hint(strategy: SolarLocationStrategy) -> String {
    match strategy {
        SolarLocationStrategy::Timezone => t(
            "components.hk.solarLocationSetting.timezoneHint",
            "Offline. The device time zone drives the estimate, with no network request and no permission prompt.",
        ),
        SolarLocationStrategy::Ip => t(
            "components.hk.solarLocationSetting.ipHint",
            "Locates over the network, trying granted browser geolocation, then an IP lookup, with the time-zone estimate as the fallback.",
        ),
        SolarLocationStrategy::Manual => t(
            "components.hk.solarLocationSetting.manualHint",
            "Pick an IANA time zone and a hemisphere; the sun clock follows them exactly.",
        ),
    }
}

/// The settings card's localized default title (Vue: the `title` prop's
/// i18n fallback — `hikari::theme.solar.cardTitle`).
pub fn solar_card_title() -> String {
    t(
        "components.hk.solarLocationSetting.cardTitle",
        "Daylight location",
    )
}

// ── the lucide glyphs (static trusted markup — see the header) ──────────

/// One lucide glyph, serialized exactly as `lucide-vue-next` renders it
/// (the 24-unit viewBox, the stroke set, the class pair, the automatic
/// `aria-hidden`); the same serializer `layout/locale_picker_popup.rs`
/// pins for its glyphs.
fn lucide_icon_svg(name: &str, size: u32, body: &str) -> String {
    format!(
        "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"{size}\" height=\"{size}\" \
         viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" \
         stroke-linecap=\"round\" stroke-linejoin=\"round\" \
         class=\"lucide lucide-{name}-icon lucide-{name}\" aria-hidden=\"true\">{body}</svg>"
    )
}

/// lucide `clock` (`<Clock size={16} />`).
pub fn solar_clock_icon_svg() -> String {
    lucide_icon_svg(
        "clock",
        16,
        r#"<circle cx="12" cy="12" r="10"></circle><path d="M12 6v6l4 2"></path>"#,
    )
}

/// lucide `earth` — `Globe2` is its alias export (`<Globe2 size={16} />`).
pub fn solar_globe_icon_svg() -> String {
    lucide_icon_svg(
        "earth",
        16,
        r#"<path d="M21.54 15H17a2 2 0 0 0-2 2v4.54"></path><path d="M7 3.34V5a3 3 0 0 0 3 3a2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17"></path><path d="M11 21.95V18a2 2 0 0 0-2-2a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05"></path><circle cx="12" cy="12" r="10"></circle>"#,
    )
}

/// lucide `map-pin` (`<MapPin size={16} />`).
pub fn solar_map_pin_icon_svg() -> String {
    lucide_icon_svg(
        "map-pin",
        16,
        r#"<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"></path><circle cx="12" cy="10" r="3"></circle>"#,
    )
}

/// lucide `pencil` (`<Pencil size={16} />`) — the Edit action's glyph,
/// passed through the mirrored `IconButton`'s `icon_slot`. Same path data
/// `layout/header_picker.rs` pins for its row verbs: size-independent, so
/// only the 16px box differs from that 14px use.
pub fn solar_pencil_icon_svg() -> String {
    lucide_icon_svg(
        "pencil",
        16,
        r#"<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"></path><path d="m15 5 4 4"></path>"#,
    )
}

/// One trusted glyph on its own `display:contents` host — the crate's
/// standard SVG mount for slots (tairitsu's element tree is HTML-namespaced,
/// so the markup has to ride `dangerous_inner_html`; see the header).
fn solar_glyph_host(markup: String) -> Element {
    VNode::Element(Box::new(
        VElement::new("span")
            .style("display:contents")
            .dangerous_inner_html(markup),
    ))
}

/// The row's summary glyph, per strategy (Vue's `summaryIcon`).
pub fn solar_summary_icon_svg(strategy: SolarLocationStrategy) -> String {
    match strategy {
        SolarLocationStrategy::Ip => solar_globe_icon_svg(),
        SolarLocationStrategy::Manual => solar_map_pin_icon_svg(),
        SolarLocationStrategy::Timezone => solar_clock_icon_svg(),
    }
}

// ── the segmented strip (HkTabs' DOM hooks — see the header) ────────────

/// One option of a segmented strip (Vue's `TabItem` for this editor: key,
/// label, optional icon vnode).
#[derive(Clone, PartialEq, Debug, Default)]
pub struct SolarSegmentedOption {
    pub key: String,
    pub label: String,
    /// The lucide glyph markup (strategy strip only).
    pub icon: Option<String>,
}

/// The strategy ladder's options, top-priority first (Vue's
/// `strategyOptions`).
pub fn solar_strategy_options() -> Vec<SolarSegmentedOption> {
    vec![
        SolarSegmentedOption {
            key: SolarLocationStrategy::Timezone.token().to_string(),
            label: solar_strategy_label(SolarLocationStrategy::Timezone),
            icon: Some(solar_clock_icon_svg()),
        },
        SolarSegmentedOption {
            key: SolarLocationStrategy::Ip.token().to_string(),
            label: solar_strategy_label(SolarLocationStrategy::Ip),
            icon: Some(solar_globe_icon_svg()),
        },
        SolarSegmentedOption {
            key: SolarLocationStrategy::Manual.token().to_string(),
            label: solar_strategy_label(SolarLocationStrategy::Manual),
            icon: Some(solar_map_pin_icon_svg()),
        },
    ]
}

/// The hemisphere group's options (Vue's `hemisphereOptions` — no icons).
pub fn solar_hemisphere_options() -> Vec<SolarSegmentedOption> {
    vec![
        SolarSegmentedOption {
            key: SolarHemisphere::North.token().to_string(),
            label: solar_hemisphere_label(SolarHemisphere::North),
            icon: None,
        },
        SolarSegmentedOption {
            key: SolarHemisphere::South.token().to_string(),
            label: solar_hemisphere_label(SolarHemisphere::South),
            icon: None,
        },
    ]
}

/// One copyable value of the editor's detected-value readout (Vue:
/// `SolarDetectedBadge`). `mono` faces technical ids in the badge mono
/// face; `wrap` renders the rectangular, soft-wrapping chip (Vue:
/// `pill={false}`) for long prose values instead of a pill.
#[derive(Clone, PartialEq, Eq, Debug, Default)]
pub struct SolarDetectedBadge {
    pub text: String,
    pub mono: bool,
    pub wrap: bool,
}

/// One "label → value tags" line of the readout (Vue:
/// `SolarDetectedRow`) — one info item per line, so long values keep
/// their own row and the two columns stay aligned.
#[derive(Clone, PartialEq, Eq, Debug, Default)]
pub struct SolarDetectedRow {
    pub label: String,
    pub badges: Vec<SolarDetectedBadge>,
}

/// The probe status line's payload (Vue's `probeStatus`): the state
/// token plus the localized message, and — for failures — the retry
/// button's label. The retry EDGE rides the top-level
/// [`SolarLocationSettingProps::on_retry_probe`] prop (the standard
/// edge-prop seam, not the payload).
///
/// `Unconfigured` is Vue's "no IP lookup source is configured" state: the
/// host registered no lookup source, so nothing was requested and there is
/// nothing to retry.
#[derive(Clone, Copy, Default, PartialEq, Eq, Debug)]
pub enum SolarProbeStatus {
    #[default]
    Probing,
    Failed,
    Unconfigured,
}

impl SolarProbeStatus {
    /// The `data-state` attribute Vue renders on the status line.
    pub fn token(self) -> &'static str {
        match self {
            SolarProbeStatus::Probing => "probing",
            SolarProbeStatus::Failed => "failed",
            SolarProbeStatus::Unconfigured => "unconfigured",
        }
    }
}

#[derive(Clone, PartialEq, Eq, Debug, Default)]
pub struct SolarDetectedStatus {
    pub status: SolarProbeStatus,
    pub message: String,
    pub retry_label: Option<String>,
}

/// The editor's detected-value readout (Vue's detected block): the rows
/// plus an optional probe status line. The host feeds it — Vue derives
/// the timezone rows from the device zone and probes the IP lookup for
/// the ip pane (engine deltas, see the header).
#[derive(Clone, PartialEq, Eq, Debug, Default)]
pub struct SolarDetectedReadout {
    pub rows: Vec<SolarDetectedRow>,
    pub status: Option<SolarDetectedStatus>,
}

/// One `hk-tabs-trigger` button: `role=radio` + `aria-checked` (the
/// segmented working mode), the `data-active` face and the roving
/// tabindex — the active trigger joins the page tab sequence, the others
/// stay arrow-reachable.
fn solar_segmented_trigger(
    option: &SolarSegmentedOption,
    active: bool,
    on_select: &Option<EventHandler<String>>,
) -> VNode {
    let mut trigger = VElement::new("button")
        .class("hk-tabs-trigger")
        .attr("type", "button")
        .attr("role", "radio")
        .attr("aria-checked", if active { "true" } else { "false" })
        .attr("tabindex", if active { "0" } else { "-1" });
    if active {
        trigger = trigger.attr("data-active", "true");
    }
    if let Some(icon) = &option.icon {
        trigger = trigger.child(VNode::Element(Box::new(
            VElement::new("span")
                .class("hk-tabs-trigger-icon")
                .dangerous_inner_html(icon.clone()),
        )));
    }
    trigger = trigger.child(VNode::Element(Box::new(
        VElement::new("span").child(VNode::Text(VText::new(option.label.as_str()))),
    )));

    let key = option.key.clone();
    let handler = on_select.clone();
    trigger = trigger.on_click(move |_event: MouseEvent| {
        if let Some(handler) = handler.as_ref() {
            handler.call(key.clone());
        }
    });
    VNode::Element(Box::new(trigger))
}

/// The segmented strip (HkTabs' DOM for this editor's plain options — see
/// the header delta): `hk-tabs` > scroller > `hk-tabs-list` radiogroup >
/// the inert indicator + one trigger per option.
fn solar_segmented_strip(
    options: &[SolarSegmentedOption],
    active_key: &str,
    aria_label: &str,
    on_select: &Option<EventHandler<String>>,
) -> VNode {
    let mut list = VElement::new("div")
        .class("hk-tabs-list")
        .attr("data-variant", "segmented")
        .attr("data-block", "true")
        .attr("role", "radiogroup")
        .attr("aria-label", aria_label);
    // Vue always mounts the sliding indicator; without `data-ready` it is
    // the sheet's transparent pre-measurement self (see the header).
    list = list.child(VNode::Element(Box::new(
        VElement::new("div").class("hk-tabs-indicator"),
    )));
    for option in options {
        list = list.child(solar_segmented_trigger(
            option,
            option.key == active_key,
            on_select,
        ));
    }

    let scroller = VElement::new("div")
        .class("hk-tabs-scroller")
        .style("overflow-x:auto")
        .child(VNode::Element(Box::new(list)));
    VNode::Element(Box::new(
        VElement::new("div")
            .class("hk-tabs")
            .attr("data-variant", "segmented")
            .attr("data-scrollable", "true")
            .child(VNode::Element(Box::new(scroller))),
    ))
}

#[define_props]
pub struct SolarLocationSettingProps {
    /// The live strategy (Vue: `solarLocationStrategy`).
    #[default]
    pub strategy: SolarLocationStrategy,

    /// The stored manual fix (Vue: `solarManualLocation`).
    pub manual_location: Option<SolarManualLocation>,

    /// The device's IANA zone id (Vue: `systemTimeZoneId()` — `Intl` is
    /// the host's job here; the default matches Vue's fallback).
    #[default("UTC".to_string())]
    pub system_time_zone: String,

    /// The settings card's header title (Vue: the `title` prop). `None`
    /// uses the localized default ([`solar_card_title`]); an EMPTY string
    /// hides the header (hosts that label their own section around the
    /// card — wowsp's titled sub-section).
    pub card_title: Option<String>,

    /// The editor's detected-value readout (Vue renders it for the
    /// timezone / ip drafts from its engine). `None` hides the block.
    /// DELTA vs Vue: the crate renders the block whenever this prop is
    /// Some — including a manual draft, where Vue ALWAYS hides it. A
    /// host mirroring Vue exactly passes `None` for manual drafts.
    pub detected: Option<SolarDetectedReadout>,

    /// The readout's retry affordance was pressed (Vue:
    /// `probeSolarIpInsight(true)` — the host owns the probe).
    pub on_retry_probe: Option<EventHandler<()>>,

    /// Editor visibility (Vue: the `open` ref — the host seeds the draft
    /// on every open, like `seedDraft()`).
    #[default]
    pub open: bool,

    /// The drafted strategy (Vue: `draftStrategy`).
    #[default]
    pub draft_strategy: SolarLocationStrategy,

    /// The drafted IANA zone id (Vue: `draftTimeZone`).
    pub draft_time_zone: String,

    /// The drafted hemisphere (Vue: `draftHemisphere`) — NEVER re-derived
    /// from the zone; picking it is the point of the manual knob.
    #[default]
    pub draft_hemisphere: SolarHemisphere,

    /// The manual pane's resolved readout. `None` hides the line (Vue
    /// derives it live from the engine; see the header delta).
    pub resolved_geo: Option<SolarGeo>,

    /// Locks the Edit control (native `disabled`) and switches the
    /// wrapper's tooltip to the `editAutoOnly` string. DELTA vs Vue: Vue
    /// derives this from `useTheme().currentMode !== "system"`; the crate
    /// has no engine, so the host feeds `current_mode != System`.
    #[default]
    pub editor_disabled: bool,

    /// The Edit button was pressed; the host seeds the draft and opens.
    pub on_open: Option<EventHandler<()>>,

    /// The modal asked to close (✕ / overlay / Cancel).
    pub on_close: Option<EventHandler<()>>,

    /// A strategy option was picked in the editor.
    pub on_strategy_change: Option<EventHandler<SolarLocationStrategy>>,

    /// A globe band was picked (Vue: `onSelectTimeZone` — the zone only,
    /// never the hemisphere).
    pub on_time_zone_change: Option<EventHandler<String>>,

    /// A hemisphere option was picked.
    pub on_hemisphere_change: Option<EventHandler<SolarHemisphere>>,

    /// OK was pressed; carries the drafted strategy. The host applies the
    /// engine setters and refreshes the theme clock (Vue's `applyDraft`).
    pub on_apply: Option<EventHandler<SolarLocationStrategy>>,
}

#[component]
pub fn SolarLocationSetting(props: SolarLocationSettingProps) -> Element {
    // ── the card body's summary + Edit line ────────────────────────────
    let summary = solar_summary_text(
        props.strategy,
        props.manual_location.as_ref(),
        &props.system_time_zone,
    );
    let summary_icon_host = VNode::Element(Box::new(
        VElement::new("span")
            .class("hk-solar-summary-icon")
            .attr("aria-hidden", "true")
            .dangerous_inner_html(solar_summary_icon_svg(props.strategy)),
    ));

    // The Edit action: an icon-only ghost square (see the header DOM
    // contract). The wrapper owns the tooltip because a disabled button
    // receives no pointer events.
    let edit_label = t("components.hk.solarLocationSetting.edit", "Edit");
    // (While disabled this string doubles as the visually hidden reason
    // text below — one lookup, three surfaces: tooltip, aria text node.)
    let edit_title = if props.editor_disabled {
        t(
            "components.hk.solarLocationSetting.editAutoOnly",
            "Switch to Auto mode to change the daylight location",
        )
    } else {
        edit_label.clone()
    };
    // The disabled-state reason for screen readers (see the header DOM
    // contract): the tooltip is mouse-only because a natively disabled
    // control is unfocusable, so the same editAutoOnly text rides a
    // visually hidden span the button references via aria-describedby.
    const SOLAR_EDIT_REASON_ID: &str = "hk-solar-edit-reason";
    let open_button = IconButton(IconButtonProps {
        variant: IconButtonVariant::Ghost,
        size: IconButtonSize::S28,
        class: "hk-solar-edit".to_string(),
        aria_label: Some(edit_label),
        aria_describedby: props
            .editor_disabled
            .then(|| SOLAR_EDIT_REASON_ID.to_string()),
        disabled: props.editor_disabled,
        icon_slot: Some(solar_glyph_host(solar_pencil_icon_svg())),
        onclick: props
            .on_open
            .clone()
            .map(|handler| EventHandler::new(move |_event: MouseEvent| handler.call(()))),
        ..Default::default()
    });
    let edit_wrap = VElement::new("span")
        .class("hk-solar-edit-wrap")
        // (cloned: the same string re-rides the reason span below)
        .attr("title", edit_title.clone())
        .child(open_button);
    let edit_wrap = if props.editor_disabled {
        VNode::Element(Box::new(
            edit_wrap.child(VNode::Element(Box::new(
                VElement::new("span")
                    .attr("id", SOLAR_EDIT_REASON_ID)
                    .class("hk-solar-edit-reason")
                    .child(VNode::Text(VText::new(&edit_title))),
            ))),
        ))
    } else {
        VNode::Element(Box::new(edit_wrap))
    };

    let row = VNode::Element(Box::new(
        VElement::new("div")
            .class("hk-solar-row")
            .child(VNode::Element(Box::new(
                VElement::new("div")
                    .class("hk-solar-summary")
                    .attr("data-strategy", props.strategy.token())
                    .child(summary_icon_host)
                    .child(VNode::Element(Box::new(
                        VElement::new("span")
                            .class("hk-solar-summary-text")
                            .child(VNode::Text(VText::new(&summary))),
                    ))),
            )))
            .child(edit_wrap),
    ));

    // ── the card (HkCard's face; see the header DOM contract) ─────────
    let mut card = VElement::new("div").class("hk-card hk-solar-setting");
    let title = match &props.card_title {
        Some(title) if title.is_empty() => None,
        Some(title) => Some(title.clone()),
        // Vue's unset prop resolves its i18n default inside the
        // component; the mirror resolves it here.
        None => Some(solar_card_title()),
    };
    if let Some(title) = &title {
        card = card.child(VNode::Element(Box::new(
            VElement::new("div")
                .class("hk-card-header")
                .child(VNode::Element(Box::new(
                    VElement::new("h3")
                        .class("hk-card-title")
                        .child(VNode::Text(VText::new(title))),
                ))),
        )));
    }

    // ── the editor ─────────────────────────────────────────────────────
    let modal_title = solar_modal_title();
    let editor = solar_location_editor_body(SolarLocationEditorProps {
        open: true,
        draft_strategy: props.draft_strategy,
        draft_time_zone: props.draft_time_zone.clone(),
        draft_hemisphere: props.draft_hemisphere,
        detected: props.detected.clone(),
        resolved_geo: props.resolved_geo,
        on_retry_probe: props.on_retry_probe.clone(),
        on_strategy_change: props.on_strategy_change.clone(),
        on_time_zone_change: props.on_time_zone_change.clone(),
        on_hemisphere_change: props.on_hemisphere_change.clone(),
        // The setting's modal wraps this body itself; the body's own
        // footer / close channels belong to the standalone entry.
        ..Default::default()
    });

    let on_close = props.on_close.clone();
    let on_apply = props.on_apply.clone();
    let apply_strategy = props.draft_strategy;
    let modal = Modal(ModalProps {
        open: props.open,
        title: Some(modal_title),
        width: "sm".to_string(),
        footer_actions: Some(vec![
            ModalAction {
                label: t("components.hk.solarLocationSetting.cancel", "Cancel"),
                variant: ModalActionVariant::Secondary,
                on_click: on_close.map(|handler| EventHandler::new(move |()| handler.call(()))),
                ..Default::default()
            },
            ModalAction {
                label: t("components.hk.solarLocationSetting.apply", "Apply"),
                variant: ModalActionVariant::Primary,
                on_click: on_apply
                    .map(|handler| EventHandler::new(move |()| handler.call(apply_strategy))),
                ..Default::default()
            },
        ]),
        on_close: props
            .on_close
            .clone()
            .map(|handler| EventHandler::new(move |_event: MouseEvent| handler.call(()))),
        children: editor,
        ..Default::default()
    });

    // Tree parity with Vue: the modal lives in the card's default slot
    // (HkModal teleports its surface out in the browser; the crate
    // renders the same tree in place).
    let body = VElement::new("div")
        .class("hk-card-body")
        .child(row)
        .child(modal);
    VNode::Element(Box::new(card.child(VNode::Element(Box::new(body)))))
}

/// The editor surface's state — the SAME contract the settings card folds
/// into its modal, lifted to a standalone entry so a host that never
/// renders the card (the theme panel's auto option) can mount the editor
/// itself. Vue spells these as the `HkSolarLocationEditor` draft refs plus
/// the setting's `open` ref; the body builder below is shared by BOTH
/// mirrors, so the two entries cannot drift apart.
///
/// `open` is carried for the standalone entry only: the body renders
/// nothing while it is false, and it is the host's cue to re-seed the
/// draft (`seedDraft()`) on the rising edge.
#[define_props]
pub struct SolarLocationEditorProps {
    /// Editor visibility (Vue: `modelValue`; the setting passes `true`
    /// because its own modal already gates it).
    #[default]
    pub open: bool,

    /// The drafted strategy (Vue: `draftStrategy`).
    #[default]
    pub draft_strategy: SolarLocationStrategy,

    /// The drafted IANA zone id (Vue: `draftTimeZone`).
    pub draft_time_zone: String,

    /// The drafted hemisphere (Vue: `draftHemisphere`) — NEVER re-derived
    /// from the zone; picking it is the point of the manual knob.
    #[default]
    pub draft_hemisphere: SolarHemisphere,

    /// The detected-value readout (Vue derives it; see
    /// [`SolarLocationSettingProps::detected`]). `None` hides the block.
    pub detected: Option<SolarDetectedReadout>,

    /// The manual pane's resolved readout. `None` hides the line.
    pub resolved_geo: Option<SolarGeo>,

    /// The readout's retry affordance was pressed.
    pub on_retry_probe: Option<EventHandler<()>>,

    /// A strategy option was picked in the editor.
    pub on_strategy_change: Option<EventHandler<SolarLocationStrategy>>,

    /// A globe band was picked (the zone only, never the hemisphere).
    pub on_time_zone_change: Option<EventHandler<String>>,

    /// A hemisphere option was picked.
    pub on_hemisphere_change: Option<EventHandler<SolarHemisphere>>,

    /// OK was pressed; carries the drafted strategy (Vue's `applied`).
    pub on_apply: Option<EventHandler<SolarLocationStrategy>>,

    /// The modal asked to close (Vue emits `update:modelValue(false)` on
    /// ✕ / Cancel / after an apply; the standalone entry calls this).
    pub on_close: Option<EventHandler<()>>,
}

/// The editor's modal title (Vue: `hikari::theme.solar.title`, also the
/// strategy strip's accessible name).
pub fn solar_modal_title() -> String {
    t(
        "components.hk.solarLocationSetting.title",
        "Sun clock location",
    )
}

/// The editor surface itself: the strategy strip, the principle line, the
/// detected readout and the manual pane — Vue's `div.hk-solar-editor`,
/// WITHOUT the modal chrome around it (see the header DOM contract).
///
/// One builder, two entries: [`SolarLocationSetting`] wraps it in its own
/// modal (it is always open there), and
/// [`crate::layout::SolarLocationEditor`] wraps it in the same modal for
/// hosts that open the editor from their own affordance. Nothing is
/// re-implemented per entry — the arguments ARE the draft, so the surface
/// renders identically wherever it came from.
pub fn solar_location_editor_body(props: SolarLocationEditorProps) -> Element {
    let title = solar_modal_title();
    let strategy_on_change = props.on_strategy_change.clone();
    let strategy_strip = solar_segmented_strip(
        &solar_strategy_options(),
        props.draft_strategy.token(),
        &title,
        &Some(EventHandler::new(move |key: String| {
            if let (Some(handler), Some(strategy)) =
                (strategy_on_change.as_ref(), solar_strategy_from_token(&key))
            {
                handler.call(strategy);
            }
        })),
    );

    let hint = VNode::Element(Box::new(VElement::new("p").class("hk-solar-hint").child(
        VNode::Text(VText::new(&solar_strategy_hint(props.draft_strategy))),
    )));

    let mut editor = VElement::new("div")
        .class("hk-solar-editor")
        .attr("data-strategy", props.draft_strategy.token());
    editor = editor.child(strategy_strip);
    editor = editor.child(hint);
    if let Some(detected) = &props.detected {
        // ── the detected-value readout: one info item per line, each
        // value a copyable tag (mirrored CopyBadge) ──
        let mut block = VElement::new("div")
            .class("hk-solar-detected")
            .attr("data-test", "hk-solar-detected");
        for row in &detected.rows {
            let mut value = VElement::new("div").class("hk-solar-detected-value");
            for badge in &row.badges {
                value = value.child(CopyBadge(CopyBadgeProps {
                    label: badge.text.clone(),
                    value: Some(badge.text.clone()),
                    mono: badge.mono,
                    pill: !badge.wrap,
                    ..Default::default()
                }));
            }
            block = block.child(VNode::Element(Box::new(
                VElement::new("div")
                    .class("hk-solar-detected-row")
                    .child(VNode::Element(Box::new(
                        VElement::new("span")
                            .class("hk-solar-detected-label")
                            .child(VNode::Text(VText::new(&row.label))),
                    )))
                    .child(VNode::Element(Box::new(value))),
            )));
        }
        if let Some(status) = &detected.status {
            let mut line = VElement::new("div")
                .class("hk-solar-detected-status")
                .attr("data-state", status.status.token());
            if status.status == SolarProbeStatus::Probing {
                // The live region is load-bearing here (review parity
                // finding): the probing row renders ONLY the hidden `sr`
                // announcement, so without role="status"/aria-live a
                // screen reader announces nothing at all — the exact job
                // that span exists to do. Vue emits both on the probing
                // row and neither on failed/unconfigured (their messages
                // are visible, not transient); the mirror matches one-to-one.
                line = line.attr("role", "status").attr("aria-live", "polite");
                // In-flight probe (2026-11-26 user direction, the same
                // change as the Vue editor): a fast probe made the visible
                // sentence read as a flicker, so the in-flight state renders
                // the centered circle — the mirrored Spinner carrying
                // HkSpinner's centered placement contract — and the i18n
                // sentence stays as the status region's hidden announcement.
                // The failure state keeps its visible copy (informative,
                // not transient) plus the retry affordance.
                // Compact circle in the one-line status row — NOT the
                // padded centered contract (1.5rem/1rem padding + an 8rem
                // floor), which would inflate this strip by several times
                // the height of the text it replaces.
                line = line.child(Spinner(SpinnerProps {
                    size: SpinnerSize::Sm,
                    ..Default::default()
                }));
                line = line.child(VNode::Element(Box::new(
                    VElement::new("span")
                        .class("hk-solar-detected-sr")
                        .child(VNode::Text(VText::new(&status.message))),
                )));
            } else {
                line = line.child(VNode::Element(Box::new(
                    VElement::new("span").child(VNode::Text(VText::new(&status.message))),
                )));
                // The retry affordance pairs with FAILED only — exactly
                // Vue's `probeStatus.kind === "failed" && <HkButton …>`.
                // An unconfigured line (or a probing one) carries no retry
                // even when a label is supplied: there is nothing to
                // retry, and a button that issues no request would lie.
                if status.status == SolarProbeStatus::Failed {
                    if let Some(label) = &status.retry_label {
                        let handler = props.on_retry_probe.clone();
                        line = line.child(Button(ButtonProps {
                            variant: ButtonVariant::Ghost,
                            size: ButtonSize::Sm,
                            class: "hk-solar-detected-retry".to_string(),
                            label: Some(label.clone()),
                            onclick: handler
                                .map(|h| EventHandler::new(move |_event: MouseEvent| h.call(()))),
                            ..Default::default()
                        }));
                    }
                }
            }
            block = block.child(VNode::Element(Box::new(line)));
        }
        editor = editor.child(VNode::Element(Box::new(block)));
    }
    if props.draft_strategy == SolarLocationStrategy::Manual {
        let hemisphere_label = t(
            "components.hk.solarLocationSetting.hemisphere",
            "Hemisphere",
        );
        let hemisphere_on_change = props.on_hemisphere_change.clone();
        let hemisphere_strip = solar_segmented_strip(
            &solar_hemisphere_options(),
            props.draft_hemisphere.token(),
            &hemisphere_label,
            &Some(EventHandler::new(move |key: String| {
                if let (Some(handler), Some(hemisphere)) = (
                    hemisphere_on_change.as_ref(),
                    solar_hemisphere_from_token(&key),
                ) {
                    handler.call(hemisphere);
                }
            })),
        );

        let globe = TimeZoneGlobe(TimeZoneGlobeProps {
            model_value: props.draft_time_zone.clone(),
            on_value_change: props.on_time_zone_change.clone(),
            ..Default::default()
        });

        let mut hemisphere_group = VElement::new("div").class("hk-solar-hemisphere");
        hemisphere_group = hemisphere_group.child(VNode::Element(Box::new(
            VElement::new("label")
                .class("hk-solar-field-label")
                .child(VNode::Text(VText::new(&hemisphere_label))),
        )));
        hemisphere_group = hemisphere_group.child(hemisphere_strip);

        let mut manual = VElement::new("div").class("hk-solar-manual");
        manual = manual.child(globe);
        manual = manual.child(VNode::Element(Box::new(hemisphere_group)));
        if let Some(geo) = props.resolved_geo {
            manual = manual.child(VNode::Element(Box::new(
                VElement::new("p")
                    .class("hk-solar-resolved")
                    .attr("data-test", "hk-solar-resolved")
                    .child(VNode::Text(VText::new(&solar_resolved_text(geo)))),
            )));
        }
        editor = editor.child(VNode::Element(Box::new(manual)));
    }

    VNode::Element(Box::new(editor))
}

/// The standalone editor entry — Vue's `HkSolarLocationEditor`: the same
/// surface [`solar_location_editor_body`] builds, wrapped in the same
/// `sm` modal (title, Cancel / Apply footer) the settings card carries.
/// A host that owns its own affordance (the theme panel's auto option,
/// any settings page) mounts this instead of the card; the card keeps its
/// own Edit button and folds the identical body into its own modal.
///
/// CONTROLLED, like every mirror here: the draft arrives as props and the
/// intents leave through `on_*` channels. Vue's two emit moments map
/// one-to-one — Cancel / the modal's ✕ → [`SolarLocationEditorProps::on_close`]
/// (`update:modelValue(false)`), Apply → [`SolarLocationEditorProps::on_apply`]
/// (`applied`, carrying the drafted strategy) — and Vue's own
/// `update:modelValue(false)` on apply is spelled as `on_close` followed
/// by `on_apply`, in Vue's order.
#[component]
pub fn SolarLocationEditor(props: SolarLocationEditorProps) -> Element {
    // ONE gate, not a copy of one: the modal's own `open` check
    // (`feedback/modal.rs` — `if !props.open { return empty_vnode() }`)
    // is the contract Vue's `modelValue` feeds, so `props.open` goes
    // straight to `ModalProps::open` and there is no second early return
    // here to drift away from it.
    let cancel_on_close = props.on_close.clone();
    let on_close = props.on_close.clone();
    let apply_on_close = props.on_close.clone();
    let on_apply = props.on_apply.clone();
    let apply_strategy = props.draft_strategy;
    Modal(ModalProps {
        open: props.open,
        title: Some(solar_modal_title()),
        width: "sm".to_string(),
        footer_actions: Some(vec![
            ModalAction {
                label: t("components.hk.solarLocationSetting.cancel", "Cancel"),
                variant: ModalActionVariant::Secondary,
                on_click: cancel_on_close
                    .map(|handler| EventHandler::new(move |()| handler.call(()))),
                ..Default::default()
            },
            ModalAction {
                label: t("components.hk.solarLocationSetting.apply", "Apply"),
                variant: ModalActionVariant::Primary,
                // Vue's apply order on THIS channel: the close is emitted
                // BEFORE `applied` (`update:modelValue(false)` then
                // `applied`), so the host that unmounts on close still
                // hears the strategy.
                on_click: on_apply.map(|handler| {
                    let close_after = apply_on_close.clone();
                    EventHandler::new(move |()| {
                        if let Some(close) = close_after.as_ref() {
                            close.call(());
                        }
                        handler.call(apply_strategy);
                    })
                }),
                ..Default::default()
            },
        ]),
        on_close: Some(EventHandler::new(move |_event: MouseEvent| {
            if let Some(close) = on_close.as_ref() {
                close.call(());
            }
        })),
        children: solar_location_editor_body(props),
        ..Default::default()
    })
}

impl StyledComponent for SolarLocationSettingComponent {
    fn styles() -> &'static str {
        // The canonical Vue sheet, compiled verbatim (no_hash keeps the
        // `.hk-solar-*` names literal so this CSS matches the Vue build).
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkSolarLocationSetting.scss", no_hash }.0
    }

    fn name() -> &'static str {
        "solar-location-setting"
    }
}

/// The standalone editor's style seat. Vue ships ONE sheet for both
/// surfaces (`HkSolarLocationEditor.tsx` imports `./HkSolarLocationSetting.scss`
/// — there is no `HkSolarLocationEditor.scss`), so this seat reuses the
/// setting's already-compiled table instead of compiling a copy.
pub struct SolarLocationEditorComponent;

impl StyledComponent for SolarLocationEditorComponent {
    fn styles() -> &'static str {
        <SolarLocationSettingComponent as StyledComponent>::styles()
    }

    fn name() -> &'static str {
        "solar-location-editor"
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The solar Edit button's full opening tag (`<button … >`), extracted
    /// from a rendered card so assertions can scope to THIS control instead
    /// of the whole document (a localized string elsewhere may legally
    /// contain the same token). Test-only by design.
    fn solar_edit_button_open_tag(html: &str) -> Option<&str> {
        // The button's FULL class string is unique to it — the bare hook
        // `hk-solar-edit` also prefixes the wrapper's `hk-solar-edit-wrap`.
        let class_at =
            html.find("hk-icon-button hk-icon-button-28 hk-icon-button-ghost hk-solar-edit")?;
        let start = html[..class_at].rfind("<button")?;
        let end = html[class_at..].find('>')? + class_at;
        Some(&html[start..=end])
    }

    #[test]
    fn solar_defaults_match_the_vue_state() {
        let props = SolarLocationSettingProps::default();
        assert_eq!(props.strategy, SolarLocationStrategy::Timezone);
        assert!(props.manual_location.is_none());
        assert_eq!(props.system_time_zone, "UTC");
        // The card header defaults to the localized title; the readout
        // block is host-fed and hidden by default.
        assert!(props.card_title.is_none());
        assert!(props.detected.is_none());
        assert!(!props.open);
        assert_eq!(props.draft_strategy, SolarLocationStrategy::Timezone);
        assert_eq!(props.draft_time_zone, "");
        // The explicit-pick contract's neutral start.
        assert_eq!(props.draft_hemisphere, SolarHemisphere::North);
        assert!(props.resolved_geo.is_none());
        // The Edit control starts enabled (Vue: `currentMode === "system"`).
        assert!(!props.editor_disabled);
        assert!(props.on_open.is_none());
        assert!(props.on_close.is_none());
        assert!(props.on_strategy_change.is_none());
        assert!(props.on_time_zone_change.is_none());
        assert!(props.on_hemisphere_change.is_none());
        assert!(props.on_apply.is_none());
    }

    #[test]
    fn solar_tokens_round_trip_the_vue_union() {
        assert_eq!(SolarLocationStrategy::Timezone.token(), "timezone");
        assert_eq!(SolarLocationStrategy::Ip.token(), "ip");
        assert_eq!(SolarLocationStrategy::Manual.token(), "manual");
        assert_eq!(SolarHemisphere::North.token(), "north");
        assert_eq!(SolarHemisphere::South.token(), "south");
        for strategy in [
            SolarLocationStrategy::Timezone,
            SolarLocationStrategy::Ip,
            SolarLocationStrategy::Manual,
        ] {
            assert_eq!(solar_strategy_from_token(strategy.token()), Some(strategy));
        }
        assert_eq!(
            solar_hemisphere_from_token(SolarHemisphere::South.token()),
            Some(SolarHemisphere::South)
        );
        assert_eq!(solar_strategy_from_token("bogus"), None);
        assert_eq!(solar_hemisphere_from_token(""), None);
    }

    #[test]
    fn solar_summary_matches_the_vue_computed() {
        // timezone: the fixed policy shape — the zone lives in the
        // editor's readout, not the summary.
        assert_eq!(
            solar_summary_text(SolarLocationStrategy::Timezone, None, "Asia/Shanghai"),
            "Auto · By time zone"
        );
        // ip: the other fixed policy shape.
        assert_eq!(
            solar_summary_text(SolarLocationStrategy::Ip, None, "UTC"),
            "Auto · IP location"
        );
        // manual without a stored fix falls back to the system zone and
        // the neutral north (Vue's `??` chain).
        assert_eq!(
            solar_summary_text(SolarLocationStrategy::Manual, None, "UTC"),
            "Manual · UTC · Northern"
        );
        let south = SolarManualLocation {
            time_zone: "Australia/Sydney".to_string(),
            hemisphere: SolarHemisphere::South,
        };
        assert_eq!(
            solar_summary_text(SolarLocationStrategy::Manual, Some(&south), "UTC"),
            "Manual · Australia/Sydney · Southern"
        );
    }

    #[test]
    fn solar_geo_and_readout_follow_vues_formula() {
        // The hemisphere fixes the latitude's sign; the standard offset
        // fixes the longitude (a quarter degree per minute).
        let north = solar_manual_location_geo(480.0, SolarHemisphere::North);
        assert_eq!(north.lat, 31.23);
        assert_eq!(north.lng, 120.0);
        let south = solar_manual_location_geo(-300.0, SolarHemisphere::South);
        assert_eq!(south.lat, -31.23);
        assert_eq!(south.lng, -75.0);
        // toFixed(1) rounds half AWAY from zero: 86.25 → "86.3" (Rust's
        // {:.1} alone would print "86.2").
        assert_eq!(solar_format_coord(31.23), "31.2");
        assert_eq!(solar_format_coord(86.25), "86.3");
        assert_eq!(solar_format_coord(-31.23), "-31.2");
        assert_eq!(solar_format_coord(121.47), "121.5");
        let text = solar_resolved_text(north);
        assert_eq!(text, "Sun clock resolves to ≈ 31.2, 120.0");
    }

    #[test]
    fn solar_strategy_hint_and_options_match_the_vue_side() {
        assert!(solar_strategy_hint(SolarLocationStrategy::Timezone).contains("Offline"));
        assert!(solar_strategy_hint(SolarLocationStrategy::Ip).contains("network"));
        assert!(solar_strategy_hint(SolarLocationStrategy::Manual).contains("IANA"));

        let strategies = solar_strategy_options();
        assert_eq!(strategies.len(), 3);
        assert_eq!(strategies[0].key, "timezone");
        assert_eq!(strategies[1].key, "ip");
        assert_eq!(strategies[2].key, "manual");
        assert!(strategies.iter().all(|option| option.icon.is_some()));

        let hemispheres = solar_hemisphere_options();
        assert_eq!(hemispheres.len(), 2);
        assert_eq!(hemispheres[0].label, "Northern");
        assert_eq!(hemispheres[1].label, "Southern");
        assert!(hemispheres.iter().all(|option| option.icon.is_none()));
    }

    #[test]
    fn solar_glyphs_are_the_lucide_serializations() {
        let clock = solar_clock_icon_svg();
        assert!(
            clock.starts_with(r#"<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" "#),
            "{clock}"
        );
        assert!(
            clock.contains(r#"class="lucide lucide-clock-icon lucide-clock""#),
            "{clock}"
        );
        // Globe2 renders as lucide's `earth` (the alias export).
        assert!(
            solar_globe_icon_svg().contains(r#"class="lucide lucide-earth-icon lucide-earth""#)
        );
        assert!(
            solar_map_pin_icon_svg()
                .contains(r#"class="lucide lucide-map-pin-icon lucide-map-pin""#)
        );
        assert!(clock.contains(r#"<circle cx="12" cy="12" r="10"></circle>"#));
        // The Edit action's Pencil (the IconButton slot glyph): same 16px
        // serializer, lucide's class pair.
        let pencil = solar_pencil_icon_svg();
        assert!(
            pencil.contains(r#"class="lucide lucide-pencil-icon lucide-pencil""#),
            "{pencil}"
        );
        assert!(
            pencil
                .starts_with(r#"<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" "#),
            "{pencil}"
        );
        // The summary glyph follows the strategy.
        assert_eq!(
            solar_summary_icon_svg(SolarLocationStrategy::Manual),
            solar_map_pin_icon_svg()
        );
    }

    #[test]
    fn solar_row_renders_the_vue_contract() {
        let html = SolarLocationSetting(SolarLocationSettingProps {
            strategy: SolarLocationStrategy::Manual,
            manual_location: Some(SolarManualLocation {
                time_zone: "Australia/Sydney".to_string(),
                hemisphere: SolarHemisphere::South,
            }),
            ..Default::default()
        })
        .render_to_html();

        for needle in [
            // The standard HkCard face: root carries both classes, the
            // localized default header rides the card-title hook.
            r#"class="hk-card hk-solar-setting""#,
            r#"class="hk-card-header""#,
            r#"class="hk-card-title""#,
            "Daylight location",
            r#"class="hk-card-body""#,
            r#"class="hk-solar-row""#,
            r#"class="hk-solar-summary""#,
            r#"data-strategy="manual""#,
            r#"class="hk-solar-summary-icon""#,
            r#"aria-hidden="true""#,
            "lucide-map-pin",
            r#"class="hk-solar-summary-text""#,
            "Manual · Australia/Sydney · Southern",
            // The Edit action: wrapper tooltip host + the mirrored
            // IconButton (28 / ghost) with the Pencil slot glyph.
            r#"class="hk-solar-edit-wrap""#,
            r#"title="Edit""#,
            r#"class="hk-icon-button hk-icon-button-28 hk-icon-button-ghost hk-solar-edit""#,
            r#"aria-label="Edit""#,
            r#"class="hk-icon-button-icon""#,
            "lucide-pencil",
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        // Icon-only: the old text pill is gone, and the button carries no
        // label text of its own (the accessible name is the aria-label).
        assert!(!html.contains("hk-btn-outline"), "{html}");
        assert!(!html.contains(">Edit<"), "{html}");
        // Default props = ENABLED (the host's `editor_disabled` is the gate);
        // without this negative arm, hardcoding `disabled: true` keeps every
        // crate test green (R3 mutation b). Scoped to the BUTTON's opening
        // tag, not the whole document: a future localized string (or an
        // unrelated `aria-disabled="false"`) must not trip this spuriously.
        let edit_open_tag =
            solar_edit_button_open_tag(&html).expect("the solar edit button renders");
        assert!(
            !edit_open_tag.contains("disabled"),
            "default props must leave the edit control enabled: {edit_open_tag}"
        );
        // Enabled also means NO reason text and NO describedby reference.
        assert!(!html.contains("hk-solar-edit-reason"), "{html}");
        assert!(!html.contains("aria-describedby"), "{html}");
        // Parity with the Vue twin (2026-11-06 family fix): an icon button is
        // never a form submitter, so this renderer emits type="button" too.
        // The old "Delta, not parity" note pinned the defect as intended.
        assert!(html.contains(r#"type="button""#), "{html}");
        // Editor closed: no editor body, no modal surface.
        assert!(!html.contains("hk-solar-editor"), "{html}");
        assert!(!html.contains("hk-modal-root"), "{html}");
    }

    #[test]
    fn solar_card_title_prop_follows_the_vue_semantics() {
        let render_with = |card_title: Option<String>| {
            SolarLocationSetting(SolarLocationSettingProps {
                card_title,
                ..Default::default()
            })
            .render_to_html()
        };
        // None → the localized default (Vue's unset prop).
        assert!(render_with(None).contains("Daylight location"));
        // Some(text) → the host's string replaces it.
        let custom = render_with(Some("日照位置".to_string()));
        assert!(custom.contains("日照位置"), "{custom}");
        assert!(!custom.contains("Daylight location"), "{custom}");
        // Some("") → the header is hidden entirely (hosts that label
        // their own section around the card).
        let hidden = render_with(Some(String::new()));
        assert!(!hidden.contains("hk-card-header"), "{hidden}");
        assert!(!hidden.contains("hk-card-title"), "{hidden}");
        // The body row still renders (with its Edit action) — only the
        // header goes away.
        assert!(hidden.contains(r#"class="hk-solar-row""#), "{hidden}");
        assert!(hidden.contains(r#"class="hk-solar-edit-wrap""#), "{hidden}");
    }

    #[test]
    fn solar_edit_disables_outside_the_auto_mode() {
        // Vue: `editorDisabled = currentMode !== "system"` — the host
        // feeds the same boolean. Disabled keeps the accessible name and
        // swaps the wrapper's tooltip to the auto-only explanation.
        let html = SolarLocationSetting(SolarLocationSettingProps {
            editor_disabled: true,
            ..Default::default()
        })
        .render_to_html();
        for needle in [
            // A boolean attribute is presence-form (disabled=""), the same
            // DOM attribute Vue's SSR writes bare (see HkSolarLocationSetting.tsx).
            r#" disabled="""#,
            r#"aria-label="Edit""#,
            r#"class="hk-icon-button hk-icon-button-28 hk-icon-button-ghost hk-solar-edit""#,
            r#"title="Switch to Auto mode to change the daylight location""#,
            // The a11y reason: the disabled control is unfocusable, so the
            // same text rides a hidden span referenced by describedby.
            r#"aria-describedby="hk-solar-edit-reason""#,
            r#"id="hk-solar-edit-reason""#,
            r#"class="hk-solar-edit-reason""#,
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        // The reason span carries the auto-only text itself.
        let reason_at = html
            .find(r#"class="hk-solar-edit-reason""#)
            .expect("reason span");
        assert!(
            html[reason_at..].contains("Switch to Auto mode to change the daylight location"),
            "the reason text follows its span: {html}"
        );
        // The enabled tooltip is gone; the glyph still renders.
        assert!(!html.contains(r#"title="Edit""#), "{html}");
        assert!(html.contains("lucide-pencil"), "{html}");
    }

    #[test]
    fn solar_detected_readout_renders_copyable_rows_and_the_probe_note() {
        let html = SolarLocationSetting(SolarLocationSettingProps {
            open: true,
            draft_strategy: SolarLocationStrategy::Ip,
            detected: Some(SolarDetectedReadout {
                rows: vec![
                    SolarDetectedRow {
                        label: "IP address".to_string(),
                        badges: vec![SolarDetectedBadge {
                            text: "203.0.113.7".to_string(),
                            mono: true,
                            ..Default::default()
                        }],
                    },
                    SolarDetectedRow {
                        label: "Network region".to_string(),
                        badges: vec![SolarDetectedBadge {
                            text: "China · Shanghai · Shanghai".to_string(),
                            wrap: true,
                            ..Default::default()
                        }],
                    },
                ],
                status: Some(SolarDetectedStatus {
                    status: SolarProbeStatus::Failed,
                    message: "Detection failed — check the network and retry".to_string(),
                    retry_label: Some("Retry".to_string()),
                }),
            }),
            ..Default::default()
        })
        .render_to_html();

        for needle in [
            r#"class="hk-solar-detected""#,
            r#"data-test="hk-solar-detected""#,
            r#"class="hk-solar-detected-row""#,
            r#"class="hk-solar-detected-label""#,
            "IP address",
            r#"class="hk-solar-detected-value""#,
            // The mirrored CopyBadge: interactive pill face, mono for
            // technical ids, the rectangular chip for the wrapping value.
            "hk-copy-badge",
            r#"role="button""#,
            r#"data-mono="""#,
            r#"data-pill="false""#,
            "203.0.113.7",
            "China · Shanghai · Shanghai",
            // The probe note with its retry affordance.
            r#"class="hk-solar-detected-status""#,
            r#"data-state="failed""#,
            "Detection failed — check the network and retry",
            "hk-solar-detected-retry",
            "hk-btn-ghost",
            ">Retry</span>",
            // Click-to-copy tooltip chrome rides the mirrored Tooltip.
            "hk-tooltip-wrapper",
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
    }

    #[test]
    fn solar_detected_readout_renders_the_probing_note_without_rows() {
        let html = SolarLocationSetting(SolarLocationSettingProps {
            open: true,
            draft_strategy: SolarLocationStrategy::Ip,
            detected: Some(SolarDetectedReadout {
                rows: Vec::new(),
                status: Some(SolarDetectedStatus {
                    message: "Detecting over the network…".to_string(),
                    ..Default::default()
                }),
            }),
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains(r#"class="hk-solar-detected""#), "{html}");
        assert!(html.contains(r#"data-state="probing""#), "{html}");
        // The probing row is the live region (parity with Vue's
        // role="status" aria-live="polite"): it renders only the hidden
        // announcement, so AT would have nothing to say without it.
        assert!(html.contains(r#"role="status""#), "{html}");
        assert!(html.contains(r#"aria-live="polite""#), "{html}");
        // The in-flight grammar is the centered circle (mirrored Spinner);
        // the probing sentence rides in the hidden announcement span.
        assert!(html.contains("hk-spinner-sm"), "{html}");
        assert!(!html.contains("hk-spinner-centered"), "{html}");
        assert!(html.contains(r#"class="hk-solar-detected-sr""#), "{html}");
        assert!(html.contains("Detecting over the network…"), "{html}");
        assert!(!html.contains("hk-spinner-text"), "{html}");
        // No retry affordance, no rows.
        assert!(!html.contains("hk-solar-detected-retry"), "{html}");
        assert!(!html.contains(r#"class="hk-solar-detected-row""#), "{html}");
    }

    #[test]
    fn solar_detected_status_tokens_match_the_vue_union() {
        assert_eq!(SolarProbeStatus::Probing.token(), "probing");
        assert_eq!(SolarProbeStatus::Failed.token(), "failed");
        assert_eq!(SolarProbeStatus::Unconfigured.token(), "unconfigured");
        // The default stays the progress state, exactly Vue's `probing`.
        assert_eq!(SolarProbeStatus::default(), SolarProbeStatus::Probing);
    }

    #[test]
    fn solar_detected_status_unconfigured_renders_without_a_retry() {
        // Vue's honest "no IP lookup source is configured" line: a visible
        // message under data-state="unconfigured" and NO retry affordance
        // (nothing was requested, so nothing can be retried). A host that
        // still supplies a label gets it as plain text — never a Button
        // and never the retry button's class.
        let message = "No IP lookup source is configured in this environment; use the timezone estimate or pick manually."
            .to_string();
        let html = SolarLocationSetting(SolarLocationSettingProps {
            open: true,
            draft_strategy: SolarLocationStrategy::Ip,
            detected: Some(SolarDetectedReadout {
                rows: Vec::new(),
                status: Some(SolarDetectedStatus {
                    status: SolarProbeStatus::Unconfigured,
                    message: message.clone(),
                    retry_label: Some("Retry".to_string()),
                }),
            }),
            ..Default::default()
        })
        .render_to_html();

        for needle in [
            r#"class="hk-solar-detected-status""#,
            r#"data-state="unconfigured""#,
            "No IP lookup source is configured in this environment",
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        // The retry affordance is structurally absent: no mirrored Button
        // (ghost face) and no retry-classed button anywhere on the line.
        assert!(!html.contains("hk-btn-ghost"), "{html}");
        assert!(
            !html.contains(r#"class="hk-solar-detected-retry""#),
            "{html}"
        );
        // "No button" is a claim about the detected LINE, not the modal —
        // the modal legitimately carries the tab radios and the footer.
        // Nor is the unconfigured line a live region: its message is
        // visible and static, exactly Vue's unconfigured row (no
        // role/aria-live).
        let detected = html
            .find(r#"data-test="hk-solar-detected""#)
            .expect("detected block in render");
        let line_end = html[detected..]
            .find(r#"class="hk-modal-footer""#)
            .map(|i| detected + i)
            .unwrap_or(html.len());
        let line = &html[detected..line_end];
        assert!(
            !line.contains("<button"),
            "no button on an unconfigured line: {line}"
        );
        assert!(
            !line.contains(r#"role="status""#),
            "not a live region: {line}"
        );
        assert!(!line.contains("aria-live"), "not a live region: {line}");
        // The probing grammar (centered circle + hidden announcement) is
        // not reused for this state.
        assert!(!html.contains("hk-spinner"), "{html}");
        assert!(!html.contains("hk-solar-detected-sr"), "{html}");
    }

    #[test]
    fn solar_editor_renders_the_manual_pane_and_the_segmented_strips() {
        let html = SolarLocationSetting(SolarLocationSettingProps {
            open: true,
            draft_strategy: SolarLocationStrategy::Manual,
            draft_time_zone: "Asia/Shanghai".to_string(),
            draft_hemisphere: SolarHemisphere::South,
            resolved_geo: Some(SolarGeo {
                lat: 31.23,
                lng: 120.0,
            }),
            ..Default::default()
        })
        .render_to_html();

        for needle in [
            r#"class="hk-solar-editor""#,
            r#"data-strategy="manual""#,
            // The card face with its localized default header.
            r#"class="hk-card hk-solar-setting""#,
            "Daylight location",
            r#"class="hk-tabs""#,
            r#"data-variant="segmented""#,
            r#"data-scrollable="true""#,
            r#"class="hk-tabs-scroller""#,
            r#"class="hk-tabs-list""#,
            r#"data-block="true""#,
            r#"role="radiogroup""#,
            r#"class="hk-tabs-indicator""#,
            r#"role="radio""#,
            r#"aria-checked="true""#,
            r#"aria-checked="false""#,
            r#"data-active="true""#,
            r#"class="hk-tabs-trigger-icon""#,
            r#"tabindex="-1""#,
            r#"class="hk-solar-hint""#,
            "Pick an IANA time zone",
            r#"class="hk-solar-manual""#,
            // The mirrored globe picker writes the same draft zone.
            "hk-timezone-globe",
            r#"data-zone="Asia/Shanghai""#,
            r#"class="hk-solar-hemisphere""#,
            r#"class="hk-solar-field-label""#,
            "Hemisphere",
            "Southern",
            r#"class="hk-solar-resolved""#,
            r#"data-test="hk-solar-resolved""#,
            "Sun clock resolves to ≈ 31.2, 120.0",
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        // The modal frame: Cancel + Apply footer, the sm preset.
        assert!(html.contains("hk-modal-title"), "{html}");
        assert!(html.contains("Sun clock location"), "{html}");
        assert!(html.contains(">Cancel<"), "{html}");
        assert!(html.contains(">Apply<"), "{html}");
    }

    #[test]
    fn solar_editor_hides_the_manual_pane_for_other_strategies() {
        let html = SolarLocationSetting(SolarLocationSettingProps {
            open: true,
            draft_strategy: SolarLocationStrategy::Ip,
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains(r#"data-strategy="ip""#), "{html}");
        assert!(!html.contains("hk-solar-manual"), "{html}");
        assert!(!html.contains("hk-timezone-globe"), "{html}");
        assert!(!html.contains("hk-solar-resolved"), "{html}");
        // The readout block is host-fed; without the prop it stays out.
        assert!(!html.contains("hk-solar-detected"), "{html}");
        // Three strategy triggers; the ip one is active.
        assert_eq!(
            html.matches(r#"class="hk-tabs-trigger""#).count(),
            3,
            "{html}"
        );
        assert!(html.contains(r#"aria-checked="true""#), "{html}");
    }

    #[test]
    fn solar_editor_entry_defaults_match_the_vue_props() {
        let props = SolarLocationEditorProps::default();
        // Vue: `modelValue: { type: Boolean, default: false }`.
        assert!(!props.open);
        assert_eq!(props.draft_strategy, SolarLocationStrategy::Timezone);
        assert_eq!(props.draft_time_zone, "");
        assert_eq!(props.draft_hemisphere, SolarHemisphere::North);
        assert!(props.detected.is_none());
        assert!(props.resolved_geo.is_none());
        assert!(props.on_retry_probe.is_none());
        assert!(props.on_strategy_change.is_none());
        assert!(props.on_time_zone_change.is_none());
        assert!(props.on_hemisphere_change.is_none());
        assert!(props.on_apply.is_none());
        assert!(props.on_close.is_none());
    }

    /// T1 — `open = true` renders EXACTLY the body the settings card
    /// renders, from the same arguments (the shared builder is the whole
    /// point of the extraction). `MUT:` delete the body call in
    /// `SolarLocationEditor` / fork a second copy of the markup.
    #[test]
    fn solar_editor_entry_renders_the_shared_editor_body_when_open() {
        let props = SolarLocationEditorProps {
            open: true,
            draft_strategy: SolarLocationStrategy::Manual,
            draft_time_zone: "Asia/Shanghai".to_string(),
            draft_hemisphere: SolarHemisphere::North,
            resolved_geo: Some(SolarGeo {
                lat: 31.23,
                lng: 120.0,
            }),
            ..Default::default()
        };
        let html = SolarLocationEditor(props.clone()).render_to_html();
        let body = solar_location_editor_body(SolarLocationEditorProps {
            open: true,
            ..props
        })
        .render_to_html();
        assert!(!body.is_empty(), "the shared body must render");
        // The body rides whole inside the modal's body slot (the modal
        // wraps it in its own scroll frame, so compare the body subtree,
        // not the whole document).
        let body_markup = body
            .strip_prefix("<div")
            .and_then(|rest| rest.find('>').map(|i| &rest[i + 1..]))
            .and_then(|rest| rest.strip_suffix("</div>"))
            .expect("the body's outer div unwraps");
        assert!(
            html.contains(body_markup),
            "the entry must render the shared body verbatim:\n{html}\n---\n{body}"
        );
        for needle in [
            r#"class="hk-solar-editor""#,
            r#"data-strategy="manual""#,
            r#"class="hk-solar-hint""#,
            r#"class="hk-solar-manual""#,
            "hk-timezone-globe",
            r#"class="hk-solar-hemisphere""#,
            "Sun clock resolves to ≈ 31.2, 120.0",
            // The modal frame both entries share.
            "Sun clock location",
            ">Cancel<",
            ">Apply<",
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        // The card's own Edit/summary row is NOT part of the editor entry
        // (the compiled CSS carries the selector text of both, which is
        // per-component, not per-render — so probe the rendered hooks).
        assert!(!html.contains(r#"class="hk-solar-row""#), "{html}");
        assert!(!html.contains(r#"class="hk-solar-summary""#), "{html}");
    }

    /// T2 — closed renders nothing at all (Vue: the modal's `modelValue`).
    /// `MUT:` drop the early return in `SolarLocationEditor`.
    #[test]
    fn solar_editor_entry_renders_nothing_when_closed() {
        let html = SolarLocationEditor(SolarLocationEditorProps {
            open: false,
            draft_strategy: SolarLocationStrategy::Manual,
            draft_time_zone: "Asia/Shanghai".to_string(),
            ..Default::default()
        })
        .render_to_html();
        assert!(html.trim().is_empty(), "closed must render nothing: {html}");
        assert!(!html.contains("hk-solar-editor"), "{html}");
        assert!(!html.contains("Sun clock location"), "{html}");
    }

    /// T3 — the emit moments: Cancel closes only; Apply closes THEN fires
    /// `applied` with the drafted strategy (Vue's `applyDraft` order).
    /// `MUT:` swap the two apply calls, or report the seed strategy
    /// instead of the drafted one.
    #[test]
    fn solar_editor_entry_fires_close_then_applied_on_apply() {
        use std::cell::RefCell;
        use std::rc::Rc;

        let log: Rc<RefCell<Vec<String>>> = Rc::new(RefCell::new(Vec::new()));
        let (close_log, apply_log) = (log.clone(), log.clone());
        let props = SolarLocationEditorProps {
            open: true,
            draft_strategy: SolarLocationStrategy::Ip,
            on_close: Some(EventHandler::new(move |(): ()| {
                close_log.borrow_mut().push("close".to_string());
            })),
            on_apply: Some(EventHandler::new(move |strategy: SolarLocationStrategy| {
                apply_log
                    .borrow_mut()
                    .push(format!("applied:{}", strategy.token()));
            })),
            ..Default::default()
        };
        let node = SolarLocationEditor(props);
        let html = node.render_to_html();
        assert!(html.contains(">Apply<"), "{html}");
        assert!(html.contains(">Cancel<"), "{html}");

        // The footer buttons carry their wired handlers; click them in
        // order (Cancel first, then Apply) and read the log.
        fn click_button(node: &Element, label: &str) -> bool {
            match node {
                VNode::Element(el) => {
                    if el.tag == "button"
                        && el.children.iter().any(|child| match child {
                            VNode::Text(text) => text.text == label,
                            _ => false,
                        })
                        && let Some(handler) = el.event_handlers.get("click")
                    {
                        handler.borrow_mut()(
                            Box::new(MouseEvent::default()) as Box<dyn tairitsu_vdom::EventData>
                        );
                        return true;
                    }
                    el.children.iter().any(|child| click_button(child, label))
                }
                VNode::Fragment(parts) => parts.iter().any(|child| click_button(child, label)),
                _ => false,
            }
        }

        assert!(click_button(&node, "Cancel"), "cancel action reachable");
        assert_eq!(
            *log.borrow(),
            vec!["close".to_string()],
            "cancel closes without applying"
        );

        log.borrow_mut().clear();
        assert!(click_button(&node, "Apply"), "apply action reachable");
        assert_eq!(
            *log.borrow(),
            vec!["close".to_string(), "applied:ip".to_string()],
            "apply must close first, then report the drafted strategy"
        );

        // Re-rendering with the closed state drops the surface.
        let closed = SolarLocationEditor(SolarLocationEditorProps {
            open: false,
            draft_strategy: SolarLocationStrategy::Ip,
            ..Default::default()
        })
        .render_to_html();
        assert!(closed.trim().is_empty(), "{closed}");
    }

    /// T4 — the card and the editor entry render ONE body: the card's
    /// modal wraps the very node the standalone entry wraps.
    /// `MUT:` fork the card's body so the two render different markup.
    #[test]
    fn solar_setting_and_the_editor_entry_share_one_body() {
        let body = solar_location_editor_body(SolarLocationEditorProps {
            open: true,
            draft_strategy: SolarLocationStrategy::Manual,
            draft_time_zone: "Asia/Shanghai".to_string(),
            ..Default::default()
        })
        .render_to_html();
        let body_markup = body
            .strip_prefix("<div")
            .and_then(|rest| rest.find('>').map(|i| &rest[i + 1..]))
            .and_then(|rest| rest.strip_suffix("</div>"))
            .expect("the body's outer div unwraps");
        let card = SolarLocationSetting(SolarLocationSettingProps {
            open: true,
            draft_strategy: SolarLocationStrategy::Manual,
            draft_time_zone: "Asia/Shanghai".to_string(),
            ..Default::default()
        })
        .render_to_html();
        let entry = SolarLocationEditor(SolarLocationEditorProps {
            open: true,
            draft_strategy: SolarLocationStrategy::Manual,
            draft_time_zone: "Asia/Shanghai".to_string(),
            ..Default::default()
        })
        .render_to_html();
        assert!(
            card.contains(body_markup),
            "the card must fold the shared body"
        );
        assert!(
            entry.contains(body_markup),
            "the entry must wrap the shared body"
        );
    }

    /// MUT:closed-gate-copied — MEASURED EVIDENCE — the closed state has ONE
    /// owner: `ModalProps::open` (`feedback/modal.rs` renders nothing when it
    /// is false). The entry passes `open: props.open` through instead of
    /// early-returning a second time, so a closed entry IS a closed modal —
    /// not a hand-rolled copy of the gate that could drift from it.
    #[test]
    fn solar_editor_entry_passes_the_closed_gate_to_the_modal() {
        let html = SolarLocationEditor(SolarLocationEditorProps {
            open: false,
            draft_strategy: SolarLocationStrategy::Manual,
            draft_time_zone: "Asia/Shanghai".to_string(),
            ..Default::default()
        })
        .render_to_html();
        assert!(html.trim().is_empty(), "{html}");
        // The same call with `open: true` is the only difference — proving
        // the gate IS the prop, not a hidden branch.
        let open_html = SolarLocationEditor(SolarLocationEditorProps {
            open: true,
            draft_strategy: SolarLocationStrategy::Manual,
            draft_time_zone: "Asia/Shanghai".to_string(),
            ..Default::default()
        })
        .render_to_html();
        assert!(
            open_html.contains(r#"class="hk-modal-root""#),
            "{open_html}"
        );
        assert!(
            open_html.contains(r#"class="hk-solar-editor""#),
            "{open_html}"
        );
    }

    #[test]
    fn solar_editor_entry_styles_reuse_the_setting_sheet() {
        assert_eq!(
            SolarLocationEditorComponent::name(),
            "solar-location-editor"
        );
        assert_eq!(
            SolarLocationEditorComponent::styles(),
            SolarLocationSettingComponent::styles(),
            "Vue ships one sheet for both surfaces"
        );
        let mut registry = crate::styled::StyleRegistry::default();
        SolarLocationEditorComponent::register(&mut registry);
        assert!(registry.has("solar-location-editor"));
    }

    #[test]
    fn solar_styles_come_from_the_canonical_vue_sheet() {
        let css = SolarLocationSettingComponent::styles();
        for needle in [
            ".hk-solar-setting",
            ".hk-solar-row",
            ".hk-solar-summary",
            ".hk-solar-summary-icon",
            ".hk-solar-summary-text",
            ".hk-solar-edit",
            ".hk-solar-edit-wrap",
            ".hk-solar-edit-reason",
            ".hk-solar-editor",
            ".hk-solar-hint",
            ".hk-solar-detected",
            ".hk-solar-detected-row",
            ".hk-solar-detected-label",
            ".hk-solar-detected-value",
            ".hk-solar-detected-status",
            ".hk-solar-detected-retry",
            ".hk-solar-manual",
            ".hk-solar-hemisphere",
            ".hk-solar-field-label",
            ".hk-solar-resolved",
        ] {
            assert!(
                css.contains(needle),
                "solar-location-setting css must carry the vue hook {needle}"
            );
        }
        assert!(
            !css.contains("CSS generation failed"),
            "scss compilation failed for the mirrored solar-location-setting sheet"
        );
        assert_eq!(
            SolarLocationSettingComponent::name(),
            "solar-location-setting"
        );
    }
}
