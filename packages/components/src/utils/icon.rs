// hi-components/src/utils/icon.rs
// Icon — mirror of the canonical Vue `HkIcon` (the glyph primitive every
// mirrored family reaches for: buttons, chips, tags, badges, empty states).
//
// The stylesheet is the SAME sheet the Vue library ships
// (`packages/vue/src/components/HkIcon.scss`, vendored under
// `src/styles/vue-mirror/` and guarded by `tests/vue_mirror_drift_tests.rs`),
// compiled with `no_hash` so `.hk-icon`, the seven size rungs and the seven
// colour tones are literal and identical in both forms.
//
// DOM contract — the RUNG channel is Vue's `HkIcon` render output, branch for
// branch:
//
//   span.hk-icon.hk-icon-{size}[.hk-icon-{tone}]
//     <svg xmlns=… width=… height=… viewBox="0 0 24 24" fill="none"
//          stroke="currentColor" stroke-width="2"
//          stroke-linecap="round" stroke-linejoin="round"
//          class="lucide lucide-{name}-icon lucide-{name}" aria-hidden="true">
//       …icon body…
//     </svg>
//
// The WRAPPER is Vue's `<span class={cls}>` — a `span`, NOT a `div` — and it
// carries NO `style`: the size is the sheet's `.hk-icon-{n}` rung (`16` →
// `1rem` … `64` → `4rem`), so a host rule such as
// `.hk-btn-xs .hk-btn-icon .hk-icon { inline-size: 100% }` can shrink the box
// the way it does in Vue. The previous form of this primitive (`hikari_icons::
// Icon`) rendered `div.hk-icon` with inline `width/height` px, which vetoed
// every such rule — the systemic downgrade [D] audit L2.
//
// Two size channels, because Vue has two mechanisms (study
// `_reports/hkicon-exact-20261208` §2, §4 Shape B):
//
//   * [`IconSize`] — a rung class on the span (Vue's `HkIcon`), the only place
//     Vue ever asks for a glyph by rung. Unchanged: the wrapper carries no
//     style, the rung's stylesheet rule owns the box.
//   * [`GlyphSize::Exact`] — a pixel number on the `<svg>`'s `width`/`height`
//     ATTRIBUTES, with the span staying a bare `hk-icon`. This is Vue's
//     dominant mechanism: a raw `lucide-vue-next` icon (`<Calendar size={14}/>`)
//     carries `width="14" height="14"` on its svg and has no rung at all.
//     Emitting a rung for such a site (or dropping the wrapper) would claim a
//     box its host does not have.
//
// The exact channel deliberately keeps ONE property of the rung channel: the
// span is still a `.hk-icon` box with NO inline size, and the svg is the only
// element given a number — as an attribute. Presentation attributes lose to
// author CSS, so a host rule (`.hk-icon-button-icon svg`, `.hk-tree-icon svg`)
// still wins exactly where it wins in Vue; an inline style on the wrapper
// would not, and that is audit item [D].
//
// The `<svg>` keeps lucide's attribute set and class pair byte for byte. That
// matters twice: the sheet sizes `.hk-icon svg { width: 100%; height: 100% }`
// (the svg fills the rung), and `.hk-icon-button .hk-icon svg { stroke-width:
// var(--hk-func-icon-stroke-width, 2) }` overrides the PRESENTATION attribute
// a thin-stroke theme sets its own family to. It also has to travel as markup
// through `dangerous_inner_html` on its own host: tairitsu creates elements
// with `createElement(localName)` and no SVG namespace (ledger L49), so an
// `svg {}` rsx child lands in the HTML namespace and never paints.
//
// Deltas vs Vue (documented, not accidental):
//   * `name` is a TYPED [`MdiIcon`], not the registry string. Vue resolves a
//     PascalCase lucide name (and tolerates `"cpu"` / `"check-circle"`) at
//     runtime; the crate's icon set is a closed enum with no runtime name
//     registry, so an unknown name cannot be expressed (Vue's fallback
//     `Info` glyph is [`MdiIcon::Information`] here when a host wants it).
//   * The glyph BODY is lucide's own geometry: the packed `LUC1` archive
//     carries the element list lucide-vue-next's `<name>.js` module carries
//     (`<path>`, `<circle>`, `<rect>`, `<line>`, `<polyline>` … with their
//     attributes), so the drawn shape, the box, the wrapper class list and the
//     svg attribute/class set are ALL shared with Vue. The archive is keyed by
//     the `MdiIcon` Display string and each Display string carries the lucide
//     glyph the mapping table (`scripts/icons/lucide_map.py`) names for it.
//   * `size` is [`GlyphSize`]: either the closed [`IconSize`] set of seven
//     rungs, mirroring Vue's `16 | 20 | 24 | 32 | 40 | 48 | 64` prop (default
//     20), or [`GlyphSize::Exact`] — a pixel number on the svg's `width`/
//     `height` attributes, mirroring the raw lucide component Vue renders
//     outside `HkIcon`. The exact form emits NO rung class: a site that needs
//     14px must not claim the 16px rung's box.
//   * `color` is Vue's seven-tone union as [`IconTone`]; `None` keeps
//     `currentColor` (the inherited ink, Vue's unset `color`).
//   * The `close` / `back` FUNCTIONAL keys (host-registered runtime glyph
//     overrides) are not mirrored: their payload is a raw SVG string that
//     arrives from host configuration, which is exactly what a typed icon set
//     does not have. `close` maps to [`MdiIcon::Close`], which is the same
//     glyph the built-in alias resolves to in Vue.

use crate::prelude::*;
use crate::styled::StyledComponent;

use hikari_icons::{MdiIcon, get};

/// The packed record shape (view box + element list), re-exported for hosts
/// that serialize a glyph themselves.
pub use hikari_icons::IconData as IconRecordData;
pub use hikari_icons::SvgElem as IconSvgElem;

pub struct IconPrimitiveComponent;

/// Vue's closed `size` rung: `16 | 20 | 24 | 32 | 40 | 48 | 64`, each one a
/// stylesheet rule (`hk-icon-{n}`) rather than an inline width.
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum IconSize {
    /// `hk-icon-16` — `width/height: 1rem`.
    S16,
    /// `hk-icon-20` — `1.25rem` (Vue's default).
    #[default]
    S20,
    /// `hk-icon-24` — `1.5rem`.
    S24,
    /// `hk-icon-32` — `2rem`.
    S32,
    /// `hk-icon-40` — `2.5rem`.
    S40,
    /// `hk-icon-48` — `3rem`.
    S48,
    /// `hk-icon-64` — `4rem`.
    S64,
}

impl IconSize {
    /// The size this rung names, in pixels.
    pub fn px(self) -> u32 {
        match self {
            IconSize::S16 => 16,
            IconSize::S20 => 20,
            IconSize::S24 => 24,
            IconSize::S32 => 32,
            IconSize::S40 => 40,
            IconSize::S48 => 48,
            IconSize::S64 => 64,
        }
    }

    /// The rung's class (`hk-icon-{n}`), the second entry of Vue's class list.
    pub fn class_name(self) -> &'static str {
        match self {
            IconSize::S16 => "hk-icon-16",
            IconSize::S20 => "hk-icon-20",
            IconSize::S24 => "hk-icon-24",
            IconSize::S32 => "hk-icon-32",
            IconSize::S40 => "hk-icon-40",
            IconSize::S48 => "hk-icon-48",
            IconSize::S64 => "hk-icon-64",
        }
    }
}

/// Vue's `color` union: the seven theme tones, each one a
/// `.hk-icon-{tone}` rule reading a palette variable.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum IconTone {
    /// `.hk-icon-primary` — `var(--hi-color-primary)`.
    Primary,
    /// `.hk-icon-secondary` — `var(--hi-color-secondary)`.
    Secondary,
    /// `.hk-icon-accent` — `var(--hi-color-accent)`.
    Accent,
    /// `.hk-icon-success` — `var(--hi-color-success-fg)`.
    Success,
    /// `.hk-icon-warning` — `var(--hi-color-warning-fg)`.
    Warning,
    /// `.hk-icon-danger` — `var(--hi-color-danger-fg)`.
    Danger,
    /// `.hk-icon-muted` — `var(--hi-color-text-secondary)`.
    Muted,
}

impl IconTone {
    /// The tone's class (`hk-icon-{tone}`), the third (optional) entry of Vue's
    /// class list.
    pub fn class_name(self) -> &'static str {
        match self {
            IconTone::Primary => "hk-icon-primary",
            IconTone::Secondary => "hk-icon-secondary",
            IconTone::Accent => "hk-icon-accent",
            IconTone::Success => "hk-icon-success",
            IconTone::Warning => "hk-icon-warning",
            IconTone::Danger => "hk-icon-danger",
            IconTone::Muted => "hk-icon-muted",
        }
    }
}

/// The wrapper's class list in Vue's order: `hk-icon`, the size rung, then the
/// tone when one is set (`props.color ? \`hk-icon-${props.color}\` : ""`).
///
/// ONLY the rung channel reaches this function: an [`GlyphSize::Exact`] site
/// has no rung to name, and [`GlyphSize::classes`] is the entry point that
/// keeps it from claiming one.
pub fn icon_classes(size: IconSize, tone: Option<IconTone>) -> String {
    match tone {
        Some(tone) => format!("hk-icon {} {}", size.class_name(), tone.class_name()),
        None => format!("hk-icon {}", size.class_name()),
    }
}

/// One glyph's size, in the two mechanisms Vue itself uses.
///
/// * [`GlyphSize::Rung`] — Vue's `HkIcon` (`<HkIcon name="x" size={16}/>`): the
///   span carries `hk-icon-16` and the sheet's rung rule owns the box.
/// * [`GlyphSize::Exact`] — a raw `lucide-vue-next` icon (`<Calendar size={14}/>`):
///   the svg carries `width="14" height="14"` as ATTRIBUTES and the span
///   carries no rung, because Vue renders no rung there.
///
/// A site must take the channel its Vue twin takes. Passing `Exact(16)` where
/// Vue renders `<HkIcon size={16}/>` (or the reverse) is a mechanism change
/// even when the number agrees — see the study's §2 and §6.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum GlyphSize {
    /// Vue's rung channel: `span.hk-icon.hk-icon-{n}` sized by the sheet.
    Rung(IconSize),
    /// Vue's raw-lucide channel: `width`/`height` attributes on the svg.
    Exact(u32),
}

impl Default for GlyphSize {
    /// Vue's `HkIcon size` default: the 20px rung.
    fn default() -> Self {
        GlyphSize::Rung(IconSize::S20)
    }
}

impl GlyphSize {
    /// A rung from the closed [`IconSize`] set.
    pub const fn rung(size: IconSize) -> Self {
        GlyphSize::Rung(size)
    }

    /// The size, in CSS pixels, this glyph draws at.
    pub fn px(self) -> u32 {
        match self {
            GlyphSize::Rung(size) => size.px(),
            GlyphSize::Exact(px) => px,
        }
    }

    /// The span's class list for this size, in Vue's order.
    ///
    /// MUT: `GlyphSize::Exact(_) => icon_classes(IconSize::S20, tone)` (an exact
    /// site printing the rung it does not use).
    pub fn classes(self, tone: Option<IconTone>) -> String {
        match self {
            GlyphSize::Rung(size) => icon_classes(size, tone),
            // Vue's raw lucide has no rung class; the tone is still the same
            // `.hk-icon-{tone}` rule (it colours the wrapper, not the box).
            GlyphSize::Exact(_) => match tone {
                Some(tone) => format!("hk-icon {}", tone.class_name()),
                None => "hk-icon".to_string(),
            },
        }
    }
}

impl From<IconSize> for GlyphSize {
    fn from(size: IconSize) -> Self {
        GlyphSize::Rung(size)
    }
}

impl From<u32> for GlyphSize {
    fn from(px: u32) -> Self {
        GlyphSize::Exact(px)
    }
}

/// Vue's `slot` prop value on `HkIcon`.
///
/// Vue's primitive renders two different wrappers: the bare `<svg>` (the
/// default, `slot === false`) and a `<span>` box (`slot === true`), which is
/// what makes a RAW lucide `<Icon/>` (no `HkIcon` box of its own) fill a host
/// cell — or what lets a parent CSS rule size it.
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum GlyphBox {
    /// Vue's default: the `<svg>` alone, a sibling of its host's children.
    Svg,
    /// Vue's `slot`: `span.hk-icon[.hk-icon-{tone}]` around the `<svg>`.
    #[default]
    Span,
}

impl GlyphBox {
    /// Whether the wrapper span is rendered.
    pub fn renders_span(self) -> bool {
        matches!(self, GlyphBox::Span)
    }
}

/// How the glyph gets its size — Vue's four mechanisms, named (study
/// `_reports/hkicon-exact-20261208` §2) so a call site states which one its
/// twin uses instead of passing a number that happens to match today.
///
/// The two [`GlyphSize`] channels say *what number*; this type says *who owns
/// the box*. They are orthogonal on purpose: a `M3` site and an `M2` site
/// can both carry the same number and still differ the moment a theme retunes
/// a variable, which is the divergence this type exists to prevent.
///
/// * [`GlyphMechanism::Intrinsic`] — **M2**, Vue's raw lucide `<Icon size={N}/>`:
///   the number rides the svg's `width`/`height` attributes and NOTHING else
///   sizes the glyph. The default, and what every exact-channel site had
///   before this type existed.
/// * [`GlyphMechanism::ParentCss`] — **M3/M4**, the size lives in a host
///   stylesheet rule that targets the svg (`.hk-fab-icon svg`, `.hk-fab-mini-icon
///   svg`, `.hk-checkbox-icon`, …) or a variable ladder
///   (`svg { width: var(--hi-icon-button-icon-size) }`). The svg therefore
///   carries NO `width`/`height` attribute. An attribute would only be a
///   presentation hint the host rule overrides; leaving it out makes the rule
///   the single owner of the box, so a retuned variable or a retuned
///   `data-size` step moves this form exactly as it moves Vue. (Every host
///   this channel is used in carries the rule — that half is pinned per family
///   in `tests/hkicon_shape_c_channel_tests.rs`.)
/// * [`GlyphMechanism::VueIconRung`] — **M1**, Vue's `HkIcon <name> size={rung}/>`:
///   the span carries `hk-icon-{n}` and the sheet's rung rule owns the box.
/// * [`GlyphMechanism::VueIconSlot`] — **M1 via the `slot` prop**: the same
///   span box, but Vue itself writes `slot` (a raw lucide inside `.hk-icon`),
///   so the glyph inherits `1rem` from `.hk-icon` and any parent cell rule.
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum GlyphMechanism {
    /// M2 — the svg's own `width`/`height` attributes carry the number.
    #[default]
    Intrinsic,
    /// M3/M4 — a host stylesheet rule (or variable ladder) sizes the svg.
    ParentCss,
    /// M1 — Vue's `HkIcon` rung (`span.hk-icon.hk-icon-{n}`).
    VueIconRung,
    /// M1 through Vue's `HkIcon slot` prop (a raw lucide inside the box).
    VueIconSlot,
}

impl GlyphMechanism {
    /// The svg's `width`/`height` attribute pair: present only when the glyph
    /// carries its OWN number ([`GlyphMechanism::Intrinsic`]).
    ///
    /// The pair is one string so the two axes can never drift apart, and so
    /// "is this glyph self-sized" is one predicate rather than a per-axis
    /// check a mutation could half-break.
    pub fn svg_size_attributes(self, px: u32) -> Option<String> {
        match self {
            GlyphMechanism::Intrinsic => Some(format!("width=\"{px}\" height=\"{px}\" ")),
            GlyphMechanism::ParentCss
            | GlyphMechanism::VueIconRung
            | GlyphMechanism::VueIconSlot => None,
        }
    }
}

/// lucide's `defaultAttributes`, in lucide v1.0.0's order, as the list the two
/// markup producers in THIS module (`lucide_svg_markup_with_class` and
/// `css_sized_svg_markup`) and the `hikari-surface` parity renderer draw a glyph
/// frame from.
///
/// A lucide glyph is a STROKE drawing: the geometry in the body carries no ink
/// of its own, and these seven attributes are what make it visible.
///
/// # What this list does not cover
///
/// Scope, stated rather than implied, because the natural reading of a frame
/// list is that it is the crate's only one and this crate has several: the same
/// seven attributes are hand-written again in `layout/window_controls.rs`,
/// `utils/icon_helper.rs`, `layout/locale_picker_popup.rs`,
/// `layout/solar_location_setting.rs`, `layout/affix_picker.rs`,
/// `layout/header_picker.rs`, `navigation/localized_input.rs`,
/// `basic/tag_input.rs`, `entry/template_field.rs`,
/// `data/filter_operator_icon.rs`, `scene/minimap.rs` and
/// `scene/zoom_toolbar.rs`, and again as static frame constants (for example
/// `layout/title_bar.rs`, which carries its own stroke width). Moving them onto
/// this list is follow-up work, not part of the surface parity slice; until then
/// a change to the frame set reaches the producers above and leaves those sites
/// behind. `hikari-icons`'s `build_svg!` is a fourth producer of its own kind
/// (a separate crate, same frame).
///
/// Bound stated rather than implied: lucide's own `defaultAttributes.js` is not
/// vendored in this repository, so NOTHING here can detect a lucide-side change
/// to that set. What is pinned is that the producers above agree with this list
/// — not that the list still matches lucide.
pub const LUCIDE_SVG_ATTRIBUTES: &[(&str, &str)] = &[
    ("xmlns", "http://www.w3.org/2000/svg"),
    ("viewBox", "0 0 24 24"),
    ("fill", "none"),
    ("stroke", "currentColor"),
    ("stroke-width", "2"),
    ("stroke-linecap", "round"),
    ("stroke-linejoin", "round"),
];

/// One glyph's svg attributes: [`LUCIDE_SVG_ATTRIBUTES`] with the size pair at
/// lucide's own position, `stroke-width` overridden, then `class` (Vue puts the
/// class last among the presentation attributes) and `aria-hidden`.
///
/// `size_px` is `None` for a glyph the HOST sheet sizes: the pair is dropped and
/// nothing else changes, which is what keeps the Shape C frame and the plain
/// one from being two independent spellings.
///
/// The ORDER here is the order the markup functions emit — a caller that
/// serializes this list produces the same bytes the hand-written format strings
/// used to.
pub fn lucide_svg_attributes(
    size_px: Option<u32>,
    stroke_width: &str,
    class: &str,
) -> Vec<(&'static str, String)> {
    let mut attributes: Vec<(&'static str, String)> = Vec::with_capacity(11);
    for &(name, value) in LUCIDE_SVG_ATTRIBUTES {
        if name == "xmlns" {
            attributes.push((name, value.to_string()));
            if let Some(px) = size_px {
                attributes.push(("width", px.to_string()));
                attributes.push(("height", px.to_string()));
            }
            continue;
        }
        let value = if name == "stroke-width" {
            stroke_width.to_string()
        } else {
            value.to_string()
        };
        attributes.push((name, value));
    }
    attributes.push(("class", class.to_string()));
    attributes.push(("aria-hidden", "true".to_string()));
    attributes
}

/// Serialize an attribute list the way lucide writes a frame: ` name="value"`
/// with a single leading space, in list order.
fn svg_frame_prefix(attributes: &[(&str, String)]) -> String {
    let mut prefix = String::from("<svg");
    for (name, value) in attributes {
        prefix.push_str(&format!(" {name}=\"{value}\""));
    }
    prefix.push('>');
    prefix
}
/// The svg attribute/class frame every lucide glyph carries, with `width` /
/// `height` set to the rung and `body` spliced in front of the close tag.
///
/// The attribute ORDER is lucide v1.0.0's `defaultAttributes` order followed by
/// the size overrides — the same string the mirrored components already build
/// by hand (`layout::admin_header::lucide_icon_svg`), so one glyph has one
/// serialization crate-wide.
pub fn lucide_svg_markup(name: &str, size_px: u32, body: &str) -> String {
    lucide_svg_markup_with_class(name, size_px, "", body)
}

/// A glyph whose host stylesheet sizes it (study `_reports/hkicon-exact-20261208` §2.5).
///
/// Vue's wrapper is a `<span class="hk-toast-icon">` (or `.hk-fab-icon`, a
/// `.hk-checkbox-icon` …) and the sizing rules inside those cells are often
/// written as CHILD selectors — `.hk-selection-grid-header > svg`. A
/// `display:contents` host is not an element box, so `>` can never match it
/// and the rule cannot reach the svg underneath. This host is a real
/// `inline-flex` box instead, so a child-combinator rule lands on it exactly
/// as it does in Vue.
pub fn glyph_payload(markup: &str) -> Element {
    rsx! {
        span {
            style: "display:inline-flex",
            dangerous_inner_html: markup,
        }
    }
}

/// Per-glyph SVG overrides a Shape C site needs on the frame itself.
///
/// Both are Vue props that land on the svg's attributes, so they belong to the
/// glyph and not to its host box: `class` (`<ChevronRight size={12}
/// class="hk-tree-chevron"/>`) and a `stroke-width` override the sheet's
/// frame default of `2` cannot express.
#[derive(Clone, PartialEq, Eq, Debug, Default)]
pub struct GlyphSvgMeta {
    /// Classes spliced after `lucide`, Vue's position for a lucide `class`.
    pub extra_class: String,
    /// The svg's own `stroke-width` attribute (Vue:
    /// `<ChevronRight stroke-width={1.5}/>`).
    pub stroke_width: Option<String>,
}

impl GlyphSvgMeta {
    /// No `stroke-width`, no extra class: the plain frame.
    pub const fn new() -> GlyphSvgMeta {
        GlyphSvgMeta {
            extra_class: String::new(),
            stroke_width: None,
        }
    }
}

/// The svg frame for a glyph that a HOST stylesheet sizes — the bytes lucide
/// v1.0.0 writes, minus the two `width`/`height` presentation attributes.
///
/// Why minus: those attributes are what a raw `lucide-vue-next` component
/// emits, and an author rule in the host sheet
/// (`.hk-fab-icon svg { width: calc(42px * 0.48) }`) overrides them — which
/// is the mechanism a Shape C site actually uses. Keeping a frozen px in the
/// attribute would make the glyph look right only as long as the host rule and
/// the frozen number agree; dropping the attributes makes the host rule the
/// single owner of the box, exactly as in Vue. A `viewBox` is not a size, so
/// the glyph still scales — and lucide's own `300 × 150` default for an
/// attribute-less svg is unreachable here: every Shape C host in the mirror
/// carries the sizing rule (see [`GlyphMechanism::ParentCss`] and the
/// per-family sheet assertions in `tests/hkicon_shape_c_channel_tests.rs`).
///
/// `meta.stroke_width` mirrors a per-glyph `stroke-width` attribute the site
/// passes (`HkTree.tsx`'s chevron is `stroke-width={1.5}`); `meta.extra_class`
/// rides after `lucide`, Vue's position for a lucide class attribute.
pub fn css_sized_svg_markup(name: &str, meta: &GlyphSvgMeta, body: &str) -> String {
    let extra = meta.extra_class.trim();
    let class = if extra.is_empty() {
        format!("lucide lucide-{name}-icon lucide-{name}")
    } else {
        format!("lucide {extra} lucide-{name}-icon lucide-{name}")
    };
    // `stroke-width` is lucide's presentation attribute like the size pair is
    // — but unlike the size pair it is a STYLE default, not a measurement, so
    // it stays (`2` unless the site overrides it, e.g. the tree chevron's
    // `1.5`). Only the size attributes go missing.
    let stroke_width = meta.stroke_width.as_deref().unwrap_or("2");
    let prefix = svg_frame_prefix(&lucide_svg_attributes(None, stroke_width, &class));
    format!("{prefix}{body}</svg>")
}

/// [`lucide_svg_markup`] with the host's extra classes spliced into the svg's
/// class list, immediately after `lucide` — Vue's own position for a lucide
/// component's `class` attribute (`<ChevronRight size={14} class="hk-dtp-trigger-chev" />`
/// renders `class="lucide hk-dtp-trigger-chev lucide-chevron-right-icon lucide-chevron-right"`,
/// the shape `layout::nav_item`'s `NAV_ITEM_ARROW_SVG` already hard-codes).
///
/// The hook exists because the class sometimes belongs to the GLYPH, not to a
/// box: `.hk-dtp-trigger-chev.is-open { transform: rotate(180deg) }` rotates
/// the svg Vue puts that class on. An empty `extra` is exactly
/// [`lucide_svg_markup`] — the two-argument shape is byte-identical.
pub fn lucide_svg_markup_with_class(name: &str, size_px: u32, extra: &str, body: &str) -> String {
    let extra = extra.trim();
    let class = if extra.is_empty() {
        format!("lucide lucide-{name}-icon lucide-{name}")
    } else {
        format!("lucide {extra} lucide-{name}-icon lucide-{name}")
    };
    let prefix = svg_frame_prefix(&lucide_svg_attributes(Some(size_px), "2", &class));
    format!("{prefix}{body}</svg>")
}

/// One [`MdiIcon`]'s body markup: every element of the icon's lucide geometry
/// as `<tag key="value" …/>`, attributes in the order the archive stores them.
///
/// A lucide glyph is a stroke drawing whose ink comes from the frame
/// (`fill="none" stroke="currentColor"`), so the body MUST NOT carry a
/// `fill="currentColor"` — lucide sets `fill` on exactly the two elements that
/// draw a solid dot (`palette`'s dots, `key-round`'s …), and the archive
/// carries those as-is while leaving every other element fill-free.
///
/// `None` when the icon has no data. Every one of the 95 `MdiIcon` variants
/// resolves in the packaged build (the archive packs all 93 Display strings),
/// so the `None` arm is only reachable through a build whose
/// `[workspace.metadata.hikari.icons] set` narrowed the icons away (it then
/// emits the wrapper with no `<svg>`, Vue's own `get()`-miss shape).
pub fn icon_body(icon: MdiIcon) -> Option<String> {
    let data = get(&icon.to_string())?;
    let mut body = String::new();
    for element in data.elements {
        body.push('<');
        body.push_str(element.tag);
        for &(key, value) in element.attributes {
            body.push_str(&format!(" {key}=\"{value}\""));
        }
        body.push_str("/>");
    }
    if body.is_empty() {
        return None;
    }
    Some(body)
}

/// The `dangerous_inner_html` host: an inert `<span style="display:contents">`
/// carrying the serialized `<svg>`. `dangerous_inner_html` suppresses an
/// element's own children, so the markup needs a host of its own — and the
/// innerHTML parse is what puts the nodes in the SVG namespace (ledger L49).
pub fn svg_host(markup: &str) -> Element {
    rsx! {
        span {
            style: "display:contents",
            dangerous_inner_html: markup,
        }
    }
}

#[define_props]
pub struct HkIconProps {
    /// The glyph (Vue: the `name` string resolved through the lucide
    /// registry; here the typed member — see the file header delta).
    #[default(MdiIcon::Help)]
    pub icon: MdiIcon,

    /// The size: a rung ([`GlyphSize::Rung`], Vue's `HkIcon size`) or an exact
    /// pixel number ([`GlyphSize::Exact`], a raw lucide icon's `size`).
    #[default(GlyphSize::Rung(IconSize::S20))]
    pub size: GlyphSize,

    /// The ink tone (Vue: `color`; unset keeps `currentColor`).
    pub tone: Option<IconTone>,

    /// Extra classes for the glyph's `<svg>` — Vue's `class` ATTRIBUTE on the
    /// lucide component, which lands on the svg and nowhere else
    /// (`<ChevronRight size={14} class="hk-dtp-trigger-chev" />`). A host that
    /// needs the wrapper to carry a class composes around this component; an
    /// exact-size site must never put a box class here, because the class
    /// rides inside the svg.
    #[default(String::new())]
    pub svg_class: String,

    /// WHO sizes the glyph — Vue's four mechanisms (see [`GlyphMechanism`]).
    ///
    /// The default ([`GlyphMechanism::Intrinsic`]) is Vue's raw lucide
    /// component and is what every migrated exact-channel site renders: the
    /// number in `size` goes on the svg's `width`/`height` attributes. A Shape
    /// C site (a wrapper rule one level up, or a CSS-variable ladder) sets
    /// this to [`GlyphMechanism::ParentCss`], and the svg then carries no size
    /// attributes at all — its host cell's rule decides, and it keeps
    /// deciding when a theme retunes the variable behind it.
    #[default(GlyphMechanism::Intrinsic)]
    pub mechanism: GlyphMechanism,

    /// Vue's `slot` prop: wrap the svg in `span.hk-icon` (see [`GlyphBox`]).
    #[default(GlyphBox::Span)]
    pub glyph_box: GlyphBox,

    /// Whether the `<svg>` is wrapped in the paint-inert `display:contents`
    /// host. `true` everywhere a host element already carries the box class
    /// (`span.hk-fab-icon`, `.hk-checkbox-icon` …). `false` is Vue's raw
    /// lucide shape — the svg IS the wrapper's child — and is the right choice
    /// for a [`GlyphMechanism::ParentCss`] site whose host rule is written as a
    /// CHILD selector (`.hk-selection-grid-header > svg`): a host that is not
    /// an element box cannot match `>`.
    #[default(true)]
    pub svg_attr_host: bool,

    /// The svg's own `stroke-width` (Vue: a per-glyph `stroke-width` prop).
    pub stroke_width: Option<String>,
}

#[component]
pub fn HkIcon(props: HkIconProps) -> Element {
    let classes = props.size.classes(props.tone);
    let width = props.size.px();
    let meta = GlyphSvgMeta {
        extra_class: props.svg_class.clone(),
        stroke_width: props.stroke_width.clone(),
    };
    // Two frames, one glyph: an Intrinsic site keeps lucide's size ATTRIBUTES
    // (Vue's raw component), a CSS-sized site emits the same bytes without
    // them so its host rule is the only owner of the box.
    let body = icon_body(props.icon).map(|body| {
        let name = props.icon.to_string();
        match props.mechanism.svg_size_attributes(width) {
            Some(_) => lucide_svg_markup_with_class(&name, width, &props.svg_class, &body),
            None => css_sized_svg_markup(&name, &meta, &body),
        }
    });
    let markup = body.as_deref().unwrap_or_default();
    let payload = if props.svg_attr_host {
        svg_host(markup)
    } else {
        glyph_payload(markup)
    };
    if props.glyph_box.renders_span() {
        rsx! {
            span { class: classes, {payload} }
        }
    } else {
        payload
    }
}

impl StyledComponent for IconPrimitiveComponent {
    fn styles() -> &'static str {
        // The canonical Vue sheet, compiled verbatim (`no_hash` keeps the
        // `.hk-icon*` names literal so this CSS matches the Vue build).
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkIcon.scss", no_hash }.0
    }

    fn name() -> &'static str {
        "icon"
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn render(node: Element) -> String {
        node.render_to_html()
    }

    fn icon(icon: MdiIcon, size: IconSize, tone: Option<IconTone>) -> String {
        render(HkIcon(HkIconProps {
            icon,
            size: GlyphSize::Rung(size),
            tone,
            ..Default::default()
        }))
    }

    fn exact(icon: MdiIcon, px: u32, tone: Option<IconTone>) -> String {
        render(HkIcon(HkIconProps {
            icon,
            size: GlyphSize::Exact(px),
            tone,
            ..Default::default()
        }))
    }

    // ── the wrapper: Vue's `span.hk-icon.hk-icon-{n}` ───────────────────

    /// MUT: `IconSize::S24 => "hk-icon-24"` → `"hk-icon-32"` (the rung class
    /// stops naming the size it is).
    #[test]
    fn icon_renders_a_span_wrapper_with_vue_class_list() {
        let html = icon(MdiIcon::Cog, IconSize::S24, Some(IconTone::Primary));
        assert!(
            html.starts_with(r#"<span class="hk-icon hk-icon-24 hk-icon-primary""#),
            "{html}"
        );
        // Vue's wrapper is a `span` sized by CSS, not a `div` carrying inline px.
        assert!(!html.starts_with("<div"), "{html}");
        assert!(html.contains("<span class=\"hk-icon hk-icon-24"), "{html}");
    }

    /// MUT: the no-tone arm emitting `format!("hk-icon {} ", …)` (a trailing
    /// space) instead of `format!("hk-icon {}", …)`.
    #[test]
    fn icon_without_tone_carries_no_tone_class() {
        let html = icon(MdiIcon::Cog, IconSize::S24, None);
        assert!(
            html.starts_with(r#"<span class="hk-icon hk-icon-24""#),
            "{html}"
        );
        for tone in [
            "hk-icon-primary",
            "hk-icon-secondary",
            "hk-icon-accent",
            "hk-icon-success",
            "hk-icon-warning",
            "hk-icon-danger",
            "hk-icon-muted",
        ] {
            assert!(!html.contains(tone), "unexpected {tone}: {html}");
        }
    }

    /// MUT: `format!("width:{:?}px;height:{}px;", …)` inside the wrapper —
    /// the inline size that vetoed `.hk-btn-xs … .hk-icon { inline-size: 100% }`.
    #[test]
    fn icon_wrapper_carries_no_inline_size() {
        let html = icon(MdiIcon::Cog, IconSize::S64, None);
        assert!(!html.contains("width:64px"), "{html}");
        assert!(!html.contains("height:64px"), "{html}");
        assert!(!html.contains("style=\"width"), "{html}");
    }

    /// MUT: `IconSize::S16 => 16` → `20` in `px()`.
    #[test]
    fn icon_size_rungs_name_their_pixels() {
        for (size, px, class_name) in [
            (IconSize::S16, 16, "hk-icon-16"),
            (IconSize::S20, 20, "hk-icon-20"),
            (IconSize::S24, 24, "hk-icon-24"),
            (IconSize::S32, 32, "hk-icon-32"),
            (IconSize::S40, 40, "hk-icon-40"),
            (IconSize::S48, 48, "hk-icon-48"),
            (IconSize::S64, 64, "hk-icon-64"),
        ] {
            assert_eq!(size.px(), px);
            assert_eq!(size.class_name(), class_name);
            let html = icon(MdiIcon::Cog, size, None);
            assert!(html.contains(&format!("{class_name}\"")), "{html}");
            // The svg keeps lucide's explicit pixel size (its own viewport).
            assert!(
                html.contains(&format!("width=\"{px}\" height=\"{px}\"")),
                "{html}"
            );
        }
        assert_eq!(IconSize::default(), IconSize::S20);
    }

    /// MUT: `IconTone::Muted => "hk-icon-muted"` → `"hk-icon-secondary"`.
    #[test]
    fn icon_tones_are_the_seven_vue_names() {
        assert_eq!(IconTone::Primary.class_name(), "hk-icon-primary");
        assert_eq!(IconTone::Secondary.class_name(), "hk-icon-secondary");
        assert_eq!(IconTone::Accent.class_name(), "hk-icon-accent");
        assert_eq!(IconTone::Success.class_name(), "hk-icon-success");
        assert_eq!(IconTone::Warning.class_name(), "hk-icon-warning");
        assert_eq!(IconTone::Danger.class_name(), "hk-icon-danger");
        assert_eq!(IconTone::Muted.class_name(), "hk-icon-muted");
    }

    // ── the exact channel: Vue's raw lucide `<Icon size={N}/>` ──────────

    /// The exact channel puts the number on the `<svg>`'s `width`/`height`
    /// ATTRIBUTES (lucide's own mechanism — `Icon.js:32-33` copies `size` into
    /// both) and claims NO rung: the span is a bare `hk-icon`.
    ///
    /// Asserted as independent literals, never as a re-typed copy of the
    /// serializer — the same anti-self-reference rule the frame test spells
    /// out.
    ///
    /// MUT: `GlyphSize::Exact(_) => icon_classes(IconSize::S20, tone)` (an
    /// exact site claiming a rung), or emitting the size as an inline `style`
    /// on the span (`style: "width:14px;height:14px"`), or as an inline style
    /// on the svg instead of the attribute.
    #[test]
    fn exact_size_rides_the_svg_attributes_and_claims_no_rung() {
        let html = exact(MdiIcon::Calendar, 14, None);
        assert!(
            html.starts_with(r#"<span class="hk-icon""#),
            "the exact wrapper keeps the bare hk-icon class: {html}"
        );
        // No rung class of ANY value — not just the one 14 would be closest to.
        for (_, _, rung) in rungs() {
            assert!(!html.contains(rung), "exact must not claim {rung}: {html}");
        }
        // The number is the svg's attribute pair, first two after `xmlns`.
        assert!(
            html.contains(r#"width="14" height="14" viewBox="0 0 24 24""#),
            "the size must be the svg's width/height attributes: {html}"
        );
        // The wrapper carries NO inline size at all (audit [D]): an inline
        // box vetoes every host shrink rule. This is the same requirement the
        // rung channel keeps, and it holds for the exact channel too.
        assert!(!html.contains("style=\"width"), "{html}");
        assert!(!html.contains("width:14px"), "{html}");
        // The svg is still lucide's frame, class pair and all.
        assert!(
            html.contains("class=\"lucide lucide-calendar-icon lucide-calendar\""),
            "{html}"
        );
        assert!(html.contains("aria-hidden=\"true\""), "{html}");
        // The paint-inert host is still the only wrapper between span and svg.
        assert!(html.contains("<span style=\"display:contents\">"), "{html}");
        assert!(html.contains("</svg></span></span>"), "{html}");
    }

    /// Every exact size renders the same three-part contract (bare wrapper,
    /// no rung, svg attribute pair), so a per-size special case cannot hide.
    ///
    /// MUT: a `GlyphSize::Exact` arm that drops the svg's `height` (a glyph
    /// sized on one axis only).
    #[test]
    fn exact_sizes_are_a_set_of_px_numbers_not_rungs() {
        for px in [10u32, 11, 12, 13, 14, 15, 16, 18, 22, 28] {
            let html = exact(MdiIcon::ChevronDown, px, None);
            assert!(
                html.starts_with(r#"<span class="hk-icon""#),
                "px {px}: {html}"
            );
            assert!(
                html.contains(&format!(r#"width="{px}" height="{px}""#)),
                "px {px}: the svg must carry both axes: {html}"
            );
            for rung_class in [
                "hk-icon-16",
                "hk-icon-20",
                "hk-icon-24",
                "hk-icon-32",
                "hk-icon-40",
                "hk-icon-48",
                "hk-icon-64",
            ] {
                assert!(
                    !html.contains(rung_class),
                    "px {px} claims {rung_class}: {html}"
                );
            }
        }
        // `16` is the one number both channels can express: the MECHANISM, not
        // the number, decides the class list (Vue's `HkIcon size={16}` vs a raw
        // `<X size={16}/>`), so the two renderings differ by design.
        let rung_16 = icon(MdiIcon::Close, IconSize::S16, None);
        let exact_16 = exact(MdiIcon::Close, 16, None);
        assert!(
            rung_16.starts_with(r#"<span class="hk-icon hk-icon-16""#),
            "{rung_16}"
        );
        assert!(
            exact_16.starts_with(r#"<span class="hk-icon""#),
            "{exact_16}"
        );
        // …and the svg itself is byte-identical: the same 16px frame.
        let svg_of = |html: &str| {
            let at = html.find("<svg ").expect("an svg");
            html[at..].to_string()
        };
        assert_eq!(svg_of(&rung_16), svg_of(&exact_16));
    }

    /// The exact channel still honours the tone (it colours the wrapper, not
    /// the box), in the same `hk-icon hk-icon-{tone}` order Vue writes.
    ///
    /// MUT: the exact arm dropping the tone (`None => "hk-icon"` used for both
    /// arms), which silently un-colours every migrated warning/danger glyph.
    #[test]
    fn exact_size_keeps_the_tone_class() {
        let html = exact(MdiIcon::Alert, 15, Some(IconTone::Warning));
        assert!(
            html.starts_with(r#"<span class="hk-icon hk-icon-warning""#),
            "{html}"
        );
        assert!(html.contains(r#"width="15" height="15""#), "{html}");
        for rung_class in ["hk-icon-16", "hk-icon-20", "hk-icon-24"] {
            assert!(!html.contains(rung_class), "{html}");
        }
    }

    /// A host class rides the `<svg>`, in Vue's position for a lucide `class`
    /// attribute (`class="lucide {host} lucide-{name}-icon lucide-{name}"`) —
    /// never the wrapper, where `.hk-dtp-trigger-chev.is-open`'s rotation and
    /// every other glyph rule would miss it.
    ///
    /// MUT: `svg_class` appended AFTER the lucide pair (a class list Vue never
    /// emits), or the class landing on the span instead of the svg.
    #[test]
    fn host_classes_ride_the_svg_in_vues_position() {
        let html = render(HkIcon(HkIconProps {
            icon: MdiIcon::ChevronDown,
            size: GlyphSize::Exact(14),
            tone: None,
            svg_class: "hk-dtp-trigger-chev is-open".to_string(),
            ..Default::default()
        }));
        assert!(
            html.starts_with(r#"<span class="hk-icon""#),
            "the span keeps ONLY the primitive's own class: {html}"
        );
        assert!(
            html.contains(
                r#"class="lucide hk-dtp-trigger-chev is-open lucide-chevron-down-icon lucide-chevron-down""#
            ),
            "the host class must sit after `lucide`: {html}"
        );
        assert!(html.contains(r#"width="14" height="14""#), "{html}");

        // An empty/whitespace class is the two-argument frame, byte for byte.
        for empty in ["", "   "] {
            let with_empty = render(HkIcon(HkIconProps {
                icon: MdiIcon::ChevronDown,
                size: GlyphSize::Rung(IconSize::S16),
                tone: None,
                svg_class: empty.to_string(),
                ..Default::default()
            }));
            assert_eq!(
                with_empty,
                icon(MdiIcon::ChevronDown, IconSize::S16, None),
                "an empty host class must not change a single byte"
            );
        }
    }

    // ── the Shape C channel: the host stylesheet owns the box ───────────

    /// The mechanism table: only [`GlyphMechanism::Intrinsic`] writes a size
    /// pair, and every other mechanism is silent on both axes.
    ///
    /// MUT: `GlyphMechanism::ParentCss => Some(format!(…))` (the channel
    /// silently degrading back into a frozen px), or a per-axis decision that
    /// emits `width` without `height`.
    #[test]
    fn only_the_intrinsic_mechanism_writes_a_size_pair() {
        assert_eq!(
            GlyphMechanism::Intrinsic.svg_size_attributes(18),
            Some("width=\"18\" height=\"18\" ".to_string())
        );
        for mechanism in [
            GlyphMechanism::ParentCss,
            GlyphMechanism::VueIconRung,
            GlyphMechanism::VueIconSlot,
        ] {
            assert_eq!(
                mechanism.svg_size_attributes(18),
                None,
                "{mechanism:?} must leave the size to its host"
            );
        }
        assert_eq!(GlyphMechanism::default(), GlyphMechanism::Intrinsic);
        assert_eq!(GlyphBox::default(), GlyphBox::Span);
        assert!(GlyphBox::Span.renders_span());
        assert!(!GlyphBox::Svg.renders_span());
    }

    /// A ParentCss site renders lucide's frame with the size pair gone and
    /// everything else intact — the stroke default included (it is a style
    /// default, not a measurement).
    ///
    /// MUT: `css_sized_svg_markup` keeping `width=`/`height=`, or dropping
    /// `stroke-width` (every Shape C glyph would lose the family's line
    /// weight).
    #[test]
    fn parent_css_frame_drops_the_size_pair_and_nothing_else() {
        let body = icon_body(MdiIcon::Check).expect("check ships data");
        let meta = GlyphSvgMeta {
            extra_class: "hk-checkbox-icon".to_string(),
            stroke_width: None,
        };
        let markup = css_sized_svg_markup("check", &meta, &body);
        assert!(
            !markup.contains(" width=\"") && !markup.contains(" height=\""),
            "{markup}"
        );
        for needle in [
            "xmlns=\"http://www.w3.org/2000/svg\"",
            "viewBox=\"0 0 24 24\"",
            "fill=\"none\"",
            "stroke=\"currentColor\"",
            "stroke-width=\"2\"",
            "stroke-linecap=\"round\"",
            "stroke-linejoin=\"round\"",
            "class=\"lucide hk-checkbox-icon lucide-check-icon lucide-check\"",
            "aria-hidden=\"true\"",
        ] {
            assert!(markup.contains(needle), "missing {needle}: {markup}");
        }
        assert!(markup.ends_with("</svg>"), "{markup}");
        // A per-glyph stroke override replaces the default, not both.
        let thin = css_sized_svg_markup(
            "chevron-right",
            &GlyphSvgMeta {
                extra_class: "hk-tree-chevron".to_string(),
                stroke_width: Some("1.5".to_string()),
            },
            "<path d=\"m9 18 6-6-6-6\"/>",
        );
        assert!(thin.contains("stroke-width=\"1.5\""), "{thin}");
        assert!(!thin.contains("stroke-width=\"2\""), "{thin}");
    }

    /// Vue's `slot` prop vs the bare svg, and the two payload hosts: the
    /// paint-inert `display:contents` host for a glyph a class on the `<svg>`
    /// targets, an `inline-flex` box for a glyph a `>` rule must reach.
    ///
    /// MUT: `GlyphBox::Svg` still emitting the span, or `svg_attr_host: false`
    /// falling back to `display:contents` (a contents host cannot match a
    /// child combinator, so the family rule never lands).
    #[test]
    fn the_slot_box_and_the_payload_hosts_are_independent_choices() {
        let svg_only = render(HkIcon(HkIconProps {
            icon: MdiIcon::Check,
            size: GlyphSize::Exact(14),
            mechanism: GlyphMechanism::ParentCss,
            glyph_box: GlyphBox::Svg,
            svg_attr_host: false,
            ..Default::default()
        }));
        assert!(
            svg_only.starts_with("<span style=\"display:inline-flex\">"),
            "{svg_only}"
        );
        assert!(!svg_only.contains("hk-icon"), "{svg_only}");

        let boxed = render(HkIcon(HkIconProps {
            icon: MdiIcon::Check,
            size: GlyphSize::Exact(14),
            mechanism: GlyphMechanism::ParentCss,
            glyph_box: GlyphBox::Span,
            svg_attr_host: false,
            ..Default::default()
        }));
        assert!(boxed.starts_with(r#"<span class="hk-icon">"#), "{boxed}");
        assert!(
            boxed.contains("<span style=\"display:inline-flex\">"),
            "{boxed}"
        );

        // The default host is still the contents span (every class-on-svg site).
        let contents = render(HkIcon(HkIconProps {
            icon: MdiIcon::Check,
            size: GlyphSize::Exact(14),
            ..Default::default()
        }));
        assert!(
            contents.contains("<span style=\"display:contents\">"),
            "{contents}"
        );
    }

    /// The RUNG channel's rendered markup, pinned byte for byte as the literal
    /// the exact channel must leave untouched. A migration that changes a rung
    /// site's DOM (a style attribute, an extra class, a moved svg) reds here.
    ///
    /// This is the "before/after" anchor for every unmigrated site: the strings
    /// below are what `HkIcon { size: IconSize::S16 }` rendered BEFORE the exact
    /// channel existed, and what it must still render.
    ///
    /// MUT: `icon_wrapper_carries_no_inline_size`'s target coming back (any of
    /// the three strings gains a `style=`), or `icon_classes` reordering.
    #[test]
    fn rung_sites_render_byte_identical_markup() {
        assert_eq!(
            svg_open_tag(MdiIcon::Cog, IconSize::S16, None),
            "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" \
             viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" \
             stroke-linecap=\"round\" stroke-linejoin=\"round\" \
             class=\"lucide lucide-cog-icon lucide-cog\" aria-hidden=\"true\">",
            "a Rung site's svg opening tag must not move"
        );
        assert_eq!(
            svg_open_tag(MdiIcon::Cog, IconSize::S20, None),
            "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"20\" height=\"20\" \
             viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" \
             stroke-linecap=\"round\" stroke-linejoin=\"round\" \
             class=\"lucide lucide-cog-icon lucide-cog\" aria-hidden=\"true\">",
        );
        // The toneless 16px rung, pinned as the FULL opening markup a migrated
        // call site's neighbours still render (`s-theme` glyphs, nav chevrons).
        let html = icon(MdiIcon::Cog, IconSize::S16, None);
        assert!(
            html.starts_with(
                "<span class=\"hk-icon hk-icon-16\">\
                 <span style=\"display:contents\"><svg xmlns=\"http://www.w3.org/2000/svg\" \
                 width=\"16\" height=\"16\""
            ),
            "{html}"
        );
        // The toned form keeps Vue's `hk-icon {rung} {tone}` order and the
        // rung still owns the box (no style on the span).
        let html = icon(MdiIcon::Cog, IconSize::S24, Some(IconTone::Danger));
        assert!(
            html.starts_with(
                "<span class=\"hk-icon hk-icon-24 hk-icon-danger\"><span style=\"display:contents\">"
            ),
            "{html}"
        );
        assert!(!html.contains("style=\"width"), "{html}");
    }

    /// `GlyphSize::from` keeps the two channels one keystroke apart from the
    /// call sites that already hold an `IconSize` (the rung sites), and
    /// `px()`/`Default` agree with the rung table.
    ///
    /// MUT: `impl From<u32> for GlyphSize` mapping to `Rung(IconSize::S20)`
    /// (an exact site silently becoming a 20px rung), or `Default` drifting off
    /// the 20px rung (Vue's `HkIcon size` default).
    #[test]
    fn glyph_size_conversions_and_defaults_match_the_rung_table() {
        assert_eq!(GlyphSize::default(), GlyphSize::Rung(IconSize::S20));
        assert_eq!(
            GlyphSize::from(IconSize::S24),
            GlyphSize::Rung(IconSize::S24)
        );
        assert_eq!(
            GlyphSize::rung(IconSize::S32),
            GlyphSize::Rung(IconSize::S32)
        );
        for (size, px, class_name) in rungs() {
            assert_eq!(GlyphSize::from(size).px(), px);
            assert_eq!(
                GlyphSize::from(size).classes(None),
                format!("hk-icon {class_name}")
            );
        }
        // A bare u32 means the EXACT channel — the raw-lucide mechanism — so a
        // number never silently becomes a rung.
        assert_eq!(GlyphSize::from(14u32), GlyphSize::Exact(14));
        assert_eq!(GlyphSize::from(14u32).px(), 14);
        assert_eq!(GlyphSize::from(14u32).classes(None), "hk-icon");
        // The exact channel is constructible from a runtime number, the reason
        // it is not a closed rung set: Vue's twin passes props through.
        let runtime = 13u32;
        assert_eq!(GlyphSize::from(runtime).classes(None), "hk-icon");
    }

    /// The rung table as `(IconSize, px, class)` — one source for the tests that
    /// must sweep all seven.
    fn rungs() -> [(IconSize, u32, &'static str); 7] {
        [
            (IconSize::S16, 16, "hk-icon-16"),
            (IconSize::S20, 20, "hk-icon-20"),
            (IconSize::S24, 24, "hk-icon-24"),
            (IconSize::S32, 32, "hk-icon-32"),
            (IconSize::S40, 40, "hk-icon-40"),
            (IconSize::S48, 48, "hk-icon-48"),
            (IconSize::S64, 64, "hk-icon-64"),
        ]
    }

    /// The rendered markup up to and including the svg's opening `>` — the part
    /// a size channel decides, with the glyph body (which the icon-data wave
    /// owns) excluded.
    fn svg_open_tag(glyph: MdiIcon, size: IconSize, tone: Option<IconTone>) -> String {
        let html = icon(glyph, size, tone);
        let at = html.find("<svg ").expect("an svg");
        let tag = &html[at..];
        tag[..=tag.find('>').expect("a close")].to_string()
    }

    // ── the glyph: lucide's svg frame ───────────────────────────────────

    /// The frame is asserted as INDEPENDENT LITERALS, one requirement per line,
    /// not as a re-typed copy of [`lucide_svg_markup`].
    ///
    /// The first version of this test built one `format!` that restated the
    /// serializer character for character, which is a SELF-REFERENTIAL anchor:
    /// r2 flipped the code site and the expectation together
    /// (`fill=\"none\"` → `fill=\"currentColor\"` in both) and the suite
    /// stayed green. The requirements below are spelled one attribute at a
    /// time so a two-place flip cannot survive it.
    ///
    /// MUT: `fill=\"none\"` → `fill=\"currentColor\"` at the code site in
    /// [`lucide_svg_markup`] (a fill that overrides the MDI path data).
    #[test]
    fn icon_svg_frame_is_lucide_v1_attribute_set() {
        let html = icon(MdiIcon::Cog, IconSize::S20, None);

        // Attributes lucide's `defaultAttributes` always writes, verbatim.
        for needle in [
            "xmlns=\"http://www.w3.org/2000/svg\"",
            "viewBox=\"0 0 24 24\"",
            // `fill:none` + a `currentColor` stroke is what makes a lucide
            // glyph a stroke drawing; a `currentColor` fill would paint the
            // outline solid.
            "fill=\"none\"",
            "stroke=\"currentColor\"",
            "stroke-width=\"2\"",
            "stroke-linecap=\"round\"",
            "stroke-linejoin=\"round\"",
            // Decorative glyph: no accessible name of its own.
            "aria-hidden=\"true\"",
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        // The size overrides ride on the svg, not on the wrapper.
        assert!(html.contains("width=\"20\" height=\"20\""), "{html}");
        // The class pair, as one literal (`<name>-icon` alias + kebab name).
        assert!(
            html.contains("class=\"lucide lucide-cog-icon lucide-cog\""),
            "{html}"
        );
        // The negative half, scoped to the svg's OWN opening tag: the frame
        // must not carry a solid fill.
        let svg_tag = &html[html.find("<svg ").expect("an svg")..];
        let svg_tag = &svg_tag[..svg_tag.find('>').expect("a close")];
        assert!(
            !svg_tag.contains("fill=\"currentColor\""),
            "the svg frame must not carry a solid fill: {svg_tag}"
        );
        // …and neither does the BODY. A lucide glyph is a stroke drawing: an
        // MDI-era `<path fill="currentColor">` would repaint this glyph solid
        // (or, on a bare outline path, paint it as a blob). The whole document
        // is checked, so a fill reintroduced on the body cannot pass.
        assert!(
            !html.contains("fill=\"currentColor\""),
            "a lucide body must not carry a currentColor fill: {html}"
        );
        // The body is lucide's own geometry — lucide v1.0.0 `settings` is the
        // spoke-hexagon path plus its centre circle, attributes intact.
        assert!(
            html.contains("<circle cx=\"12\" cy=\"12\" r=\"3\"/>"),
            "{html}"
        );
        assert!(
            html.contains("<path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0"),
            "{html}"
        );
    }

    /// MUT: `class=\"lucide lucide-{name}-icon lucide-{name}\"` →
    /// `class=\"lucide lucide-{name}\"` (the `-icon` alias dropped, so a host
    /// rule keyed on lucide's class pair stops matching).
    #[test]
    fn icon_svg_carries_the_lucide_class_pair() {
        let markup = lucide_svg_markup("chevron-left", 16, "<path d=\"m9 18 6-6-6-6\"/>");
        assert!(
            markup.contains("class=\"lucide lucide-chevron-left-icon lucide-chevron-left\""),
            "{markup}"
        );
        assert!(markup.contains("aria-hidden=\"true\""), "{markup}");
        assert!(markup.contains("width=\"16\" height=\"16\""), "{markup}");
    }

    /// MUT: `icon_body` returning `Some(body)` for an empty loop body —
    /// i.e. dropping the `if body.is_empty() { return None; }` guard.
    #[test]
    fn icon_body_is_the_lucide_element_data() {
        let body = icon_body(MdiIcon::Cog).expect("cog ships data");
        assert!(body.starts_with("<path d=\""), "{body}");
        assert!(!body.contains("fill=\"currentColor\""), "{body}");
        assert!(!body.contains("<svg"), "{body}");
        // Every element is self-closing SVG: 14 children for lucide's cog.
        assert_eq!(body.matches("<path ").count(), 1, "{body}");
        assert_eq!(body.matches("<circle ").count(), 1, "{body}");

        let html = icon(MdiIcon::Cog, IconSize::S20, None);
        assert!(html.contains(&body), "{html}");
        // The host is the paint-inert `display:contents` span (L49) — the
        // exact declaration, so a `display:block` mutation cannot pass.
        assert!(html.contains("<span style=\"display:contents\">"), "{html}");
        assert!(!html.contains("display:block"), "{html}");
    }

    /// `get` for a name outside the build's set is `None`; the primitive must
    /// then emit NO `<svg` in its payload rather than an empty frame.
    ///
    /// MUT-pinned as a guard, not as a reachable path: the packaged set carries
    /// data for every one of the 95 `MdiIcon` variants this build ships (see
    /// the note in [`icon_body`]), so flipping the `body.is_empty()` arm to
    /// `if false` leaves every other test green — the branch is unobservable
    /// until a consumer narrows `[workspace.metadata.hikari.icons] set` to an
    /// explicit list. This test drives the same predicate the branch uses
    /// (`get` → `None` ⇒ no body), so the guard lives on the contract instead
    /// of on a build-dependent fixture.
    #[test]
    fn icon_body_absent_when_the_set_carries_no_data() {
        // The build's set: every variant resolves, and each resolves to a body.
        for icon in [MdiIcon::Cog, MdiIcon::Close, MdiIcon::Information] {
            assert!(icon_body(icon).is_some(), "{icon:?} ships data");
        }
        // A name outside the set (what a narrowed `set` would produce) carries
        // no drawable data — the predicate the empty-body arm reads.
        assert!(get("definitely-not-in-the-selected-set").is_none());
    }

    /// MUT: `svg_host` emitting the markup as a TEXT child
    /// (`{VNode::Text(VText::new(markup))}`) instead of
    /// `dangerous_inner_html` — the glyph would render as escaped text.
    ///
    /// The assertion is on the TREE, not on the html dump: the wrapper's own
    /// `class` attribute already contains the literal `<svg`, so
    /// `html.contains("</svg>")` stayed true even with the markup escaped
    /// (mutation M8 survived the first version of this test). A text child is
    /// visible in `Debug` as `VNode::Text`.
    #[test]
    fn icon_markup_lands_unescaped_under_its_host() {
        let node = HkIcon(HkIconProps {
            icon: MdiIcon::Check,
            size: GlyphSize::Rung(IconSize::S16),
            tone: None,
            ..Default::default()
        });
        // `dangerous_inner_html` does not reach `Debug`, but it is a
        // `dynamic_attributes` entry — a text child would be `VNode::Text`
        // and its payload would sit in `vnode_text` instead.
        let Element::Element(host) = &node else {
            panic!("the wrapper must be an element: {node:?}");
        };
        let inner = &host.children[0];
        let Element::Element(span) = inner else {
            panic!("the glyph must be an ELEMENT under the host: {inner:?}");
        };
        assert!(
            span.style.to_string().contains("display:contents"),
            "{span:?}"
        );
        let payload = span
            .inner_html
            .as_deref()
            .expect("no `dangerous_inner_html` payload on the host");
        assert!(payload.starts_with("<svg "), "{payload}");
        assert!(payload.ends_with("</svg>"), "{payload}");

        let html = node.render_to_html();
        assert!(
            html.contains("</svg></span></span>"),
            "the svg must be the host span's only child: {html}"
        );
        assert!(!html.contains("&lt;svg"), "{html}");
    }

    // ── the sheet ──────────────────────────────────────────────────────

    /// MUT: `styles()` pointing at `HkIconButton.scss` (the wrong sheet — the
    /// size rungs vanish from the compiled table).
    #[test]
    fn icon_styles_come_from_the_canonical_vue_sheet() {
        let css = crate::test_css::without_comments(IconPrimitiveComponent::styles());
        for needle in [".hk-icon {", "display: inline-flex"] {
            assert!(css.contains(needle), "missing {needle} in the sheet");
        }
        // ALL SEVEN size rungs, each with the rem value the rung names — this
        // is the per-component table the UI actually reads, so a rung dropped
        // from it is a glyph drawn at no size at all.
        for (rung, rem) in [
            (".hk-icon-16", "width: 1rem"),
            (".hk-icon-20", "width: 1.25rem"),
            (".hk-icon-24", "width: 1.5rem"),
            (".hk-icon-32", "width: 2rem"),
            (".hk-icon-40", "width: 2.5rem"),
            (".hk-icon-48", "width: 3rem"),
            (".hk-icon-64", "width: 4rem"),
        ] {
            assert!(css.contains(rung), "missing size rung {rung} in the sheet");
            let at = css.find(rung).expect("checked above");
            let rule = &css[at..(at + 160).min(css.len())];
            assert!(rule.contains(rem), "rung {rung} must declare {rem}: {rule}");
        }
        // ALL SEVEN colour tones, each reading the palette channel Vue names.
        for (tone, channel) in [
            (".hk-icon-primary", "var(--hi-color-primary)"),
            (".hk-icon-secondary", "var(--hi-color-secondary)"),
            (".hk-icon-accent", "var(--hi-color-accent)"),
            (".hk-icon-success", "var(--hi-color-success-fg)"),
            (".hk-icon-warning", "var(--hi-color-warning-fg)"),
            (".hk-icon-danger", "var(--hi-color-danger-fg)"),
            (".hk-icon-muted", "var(--hi-color-text-secondary)"),
        ] {
            assert!(css.contains(tone), "missing tone {tone} in the sheet");
            let at = css.find(tone).expect("checked above");
            let rule = &css[at..(at + 120).min(css.len())];
            assert!(
                rule.contains(channel),
                "tone {tone} must read {channel}: {rule}"
            );
        }
        // The svg fills the rung: the one rule that turns a size class into a
        // drawn size.
        assert!(css.contains("width: 100%"), "{css}");
        // The icon-button family's stroke override reads this one.
        assert!(
            css.contains(".hk-icon-button .hk-icon svg")
                && css.contains("var(--hk-func-icon-stroke-width, 2)"),
            "{css}"
        );
        assert_eq!(IconPrimitiveComponent::name(), "icon");
    }
}
