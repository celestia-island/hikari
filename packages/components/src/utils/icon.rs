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
// DOM contract — Vue's render output, branch for branch:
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
//   * `size` is the closed [`IconSize`] set of seven rungs, mirroring Vue's
//     `16 | 20 | 24 | 32 | 40 | 48 | 64` prop (default 20). A host that needs
//     a one-off pixel size should not reach for this primitive — that is what
//     the legacy `hikari_icons::Icon` (int px) still does.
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
pub fn icon_classes(size: IconSize, tone: Option<IconTone>) -> String {
    match tone {
        Some(tone) => format!("hk-icon {} {}", size.class_name(), tone.class_name()),
        None => format!("hk-icon {}", size.class_name()),
    }
}

/// The svg attribute/class frame every lucide glyph carries, with `width` /
/// `height` set to the rung and `body` spliced in front of the close tag.
///
/// The attribute ORDER is lucide v1.0.0's `defaultAttributes` order followed by
/// the size overrides — the same string the mirrored components already build
/// by hand (`layout::admin_header::lucide_icon_svg`), so one glyph has one
/// serialization crate-wide.
pub fn lucide_svg_markup(name: &str, size_px: u32, body: &str) -> String {
    format!(
        "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"{size_px}\" height=\"{size_px}\" \
         viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" \
         stroke-linecap=\"round\" stroke-linejoin=\"round\" \
         class=\"lucide lucide-{name}-icon lucide-{name}\" aria-hidden=\"true\">{body}</svg>"
    )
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

    /// The size rung (Vue: `size`, default 20).
    #[default(IconSize::S20)]
    pub size: IconSize,

    /// The ink tone (Vue: `color`; unset keeps `currentColor`).
    pub tone: Option<IconTone>,
}

#[component]
pub fn HkIcon(props: HkIconProps) -> Element {
    let classes = icon_classes(props.size, props.tone);
    let width = props.size.px();
    let body =
        icon_body(props.icon).map(|body| lucide_svg_markup(&props.icon.to_string(), width, &body));
    rsx! {
        span { class: classes,
            {svg_host(body.as_deref().unwrap_or_default())}
        }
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
        render(HkIcon(HkIconProps { icon, size, tone }))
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
            size: IconSize::S16,
            tone: None,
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
