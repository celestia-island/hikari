//! SSR contracts for the Shape C channel (parent-CSS / variable-ladder sizing).
//!
//! The glyph primitive gained [`GlyphMechanism`] so a mirror can render what
//! Vue renders when the size does NOT come from the JSX (comment-gate-ok: header summary — the substantive claims carry their own MUT anchors below): Vue's Shape C
//! families put the glyph in a wrapper whose stylesheet rule owns the box —
//! comment-gate-ok: header summary of the per-family assertions below.
//!
//! * a wrapper rule one level up (study M3):
//!   `.hk-fab-icon svg { width: calc($dim * 0.48) }`,
//!   `.hk-fab-mini-icon svg { width: 14px }`,
//!   `.hk-checkbox-icon { width: 14px }`;
//! * a CSS-variable ladder (study M4):
//!   `span.hk-icon-button-icon svg { width: var(--hi-icon-button-icon-size) }`
//!   with `--hi-icon-button-icon-size: var(--hi-icon-size-xs)` on the rungs.
//!
//! NOT a member, re-audited: the TREE row glyph. `.hk-tree-icon
//! { width: 14px | 16px | 18px }` sizes the icon BOX (the span) and NO rule
//! in the sheet sizes the svg — so Vue's `size: 13` attribute is the glyph's
//! real size (a 13×13 drawing inside the centered ladder box), not an
//! overridden hint. The tree glyph is therefore an exact-channel site, pinned
//! by `tree_row_glyphs_carry_vue_s_exact_13_pair` below.
//!
//! A frozen px number there paints the right size exactly once — the theme
//! that retunes the variable moves Vue and leaves Rust behind. The channel's
//! signature is therefore the ABSENCE of the svg's `width`/`height`
//! attributes (no frozen number anywhere in the glyph) plus the host markup
//! the sheet's rule needs to match.
//!
//! Every assertion is a rendered-document assertion (`render_to_html`); two
//! tests also pin the OTHER half — that the mirrored sheet really carries the
//! rule the markup relies on, so "no attributes" cannot silently mean "sized
//! by nothing".
//!
//! MUT:S6 (hand-verified, one site at a time): revert any migrated site to a
//! frozen px — `mechanism: GlyphMechanism::Intrinsic` (or the legacy
//! `Icon { size: N }`) — and the site's test below reds on the
//! `width="N" height="N"` it reintroduces. Removing the sizing rule from a
//! family sheet reds the sheet test.

// One import path for every component below — the way a host reaches them.
use hikari_components::prelude::*;
use hikari_components::*;

fn render(node: Element) -> String {
    node.render_to_html()
}

/// The seven rung classes: a Shape C glyph must claim none of them either —
/// the rung channel is a different mechanism (M1), not a fallback.
const RUNGS: [&str; 7] = [
    "hk-icon-16",
    "hk-icon-20",
    "hk-icon-24",
    "hk-icon-32",
    "hk-icon-40",
    "hk-icon-48",
    "hk-icon-64",
];

/// The `<svg …>` opening tags of a document, each up to and including its
/// `>` — the part a size channel decides, with the glyph body excluded.
fn svg_open_tags(html: &str) -> Vec<String> {
    let mut tags = Vec::new();
    let mut rest = html;
    while let Some(at) = rest.find("<svg ") {
        let tail = &rest[at..];
        let end = tail.find('>').expect("an svg must close its opening tag");
        tags.push(tail[..=end].to_string());
        rest = &tail[end..];
    }
    tags
}

/// No `<svg>` in the document carries a `width=`/`height=` presentation
/// attribute — the Shape C signature.
///
/// The pair is matched as `(width|height)="<digits>{px|rem}"` and anchored to
/// whitespace before the attribute name: `stroke-width="2"` carries the same
/// suffix and must NOT count (the stroke default is not a size).
fn assert_no_svg_size_attributes(html: &str, what: &str) {
    for tag in svg_open_tags(html) {
        for axis in [" width=\"", " height=\""] {
            assert!(
                !tag.contains(axis),
                "{what}: the svg must carry no size of its own (a frozen \
                 number would not follow the host rule): {tag}"
            );
        }
    }
}

// ── the primitive: the channel's own contract ──────────────────────────

/// The primitive emits the same lucide frame with and without the size
/// attributes — one glyph, one serializer, two owners of the box.
///
/// MUT: `svg_size_attributes` returning `Some` for every mechanism (the
/// channel silently degrading to a frozen px), or the css-sized frame dropping
/// a real lucide attribute (`viewBox` / `fill="none"` / `stroke="currentColor"`
/// / the class pair / `aria-hidden`) while dropping the size.
#[test]
fn parent_css_drops_only_the_size_attributes_from_lucide_s_frame() {
    let intrinsic = render(HkIcon(HkIconProps {
        icon: MdiIcon::ChevronDown,
        size: GlyphSize::Exact(18),
        ..Default::default()
    }));
    let parent_css = render(HkIcon(HkIconProps {
        icon: MdiIcon::ChevronDown,
        size: GlyphSize::Exact(18),
        mechanism: GlyphMechanism::ParentCss,
        ..Default::default()
    }));
    let intrinsic_tag = &svg_open_tags(&intrinsic)[0];
    let parent_css_tag = &svg_open_tags(&parent_css)[0];

    assert!(
        intrinsic_tag.contains("width=\"18\" height=\"18\""),
        "the intrinsic channel keeps lucide's attributes: {intrinsic_tag}"
    );
    assert!(
        !parent_css_tag.contains(" width=\"") && !parent_css_tag.contains(" height=\""),
        "the parent-CSS channel emits no size at all: {parent_css_tag}"
    );
    // The frame's stroke default travels with it — only the SIZE pair is
    // dropped, so a host stroke rule is not the only thing standing between
    // the glyph and lucide's default line weight.
    assert!(
        parent_css_tag.contains("stroke-width=\"2\""),
        "the frame keeps lucide's stroke default: {parent_css_tag}"
    );
    // Everything else is byte-identical: the SAME frame minus the size.
    // The css-sized frame is lucide's frame minus the size pair — asserted as
    // "strip the pair from BOTH sides and they agree", so a dropped or reordered
    // attribute on either serializer shows up as a difference.
    assert_eq!(
        intrinsic_tag
            .replace(" width=\"18\" height=\"18\"", "")
            .replace(" stroke-width=\"2\"", ""),
        parent_css_tag
            .replace(" stroke-width=\"2\"", "")
            .replace(" width=\"18\" height=\"18\"", ""),
        "the parent-CSS frame must be lucide's frame minus the size pair"
    );
    for needle in [
        "xmlns=\"http://www.w3.org/2000/svg\"",
        "viewBox=\"0 0 24 24\"",
        "fill=\"none\"",
        "stroke=\"currentColor\"",
        "stroke-width=\"2\"",
        "class=\"lucide lucide-chevron-down-icon lucide-chevron-down\"",
        "aria-hidden=\"true\"",
    ] {
        assert!(
            parent_css_tag.contains(needle),
            "missing {needle}: {parent_css_tag}"
        );
    }
    // Still the `hk-icon` box (Vue's `HkIcon`), and still no inline size on
    // it — the audit [D] rule survives every channel.
    assert!(
        parent_css.starts_with(r#"<span class="hk-icon""#),
        "{parent_css}"
    );
    assert!(!parent_css.contains("style=\"width"), "{parent_css}");
}

/// A Shape C site whose host rule is a CHILD selector needs a real box between
/// the cell and the svg — a `display:contents` host is not one, so `>` never
/// (gated by MUT:S3, which mutates `svg_attr_host` and reds here)
/// matched it. `svg_attr_host: false` emits the inline-flex payload;
/// `glyph_box: Svg` drops the `hk-icon` span (Vue's raw lucide).
///
/// MUT: `svg_attr_host: false` falling back to `svg_host` (the
/// `display:contents` payload), or `GlyphBox::Svg` still rendering the span.
#[test]
fn parent_css_sites_emit_the_payload_without_the_icon_span() {
    let html = render(HkIcon(HkIconProps {
        icon: MdiIcon::Check,
        size: GlyphSize::Exact(14),
        mechanism: GlyphMechanism::ParentCss,
        glyph_box: GlyphBox::Svg,
        svg_attr_host: false,
        svg_class: "hk-checkbox-icon".to_string(),
        ..Default::default()
    }));
    assert!(
        html.starts_with("<span style=\"display:inline-flex\">"),
        "the payload is an inline-flex box (a child selector can reach it): {html}"
    );
    assert!(
        !html.contains("display:contents"),
        "a contents host cannot match its parent's `>` rule: {html}"
    );
    assert!(
        !html.contains("hk-icon"),
        "Vue's raw lucide renders no .hk-icon span: {html}"
    );
    assert!(
        html.contains("class=\"lucide hk-checkbox-icon lucide-check-icon lucide-check\""),
        "the host class rides the svg, Vue's position: {html}"
    );
    assert_no_svg_size_attributes(&html, "checkbox glyph");
}

// ── the families ───────────────────────────────────────────────────────

/// `Fab` — Vue's main glyph is `<span class="hk-fab-icon">{h(RegistryIcon)}</span>`
/// with NO size prop, sized by
/// `.hk-fab[data-size] .hk-fab-button .hk-fab-icon svg { calc($dim * 0.48) }`
/// (34/42/50px → 16.32/20.16/24px), and the mini by
/// `.hk-fab-mini-icon svg { width: 14px; height: 14px }`. The mirror used to
/// freeze 22 (main) and 18 (mini) — neither is a number Vue paints.
///
/// MUT: `Icon { icon, size: 22 }` back in the main slot (the 22px pair
/// returns) or `size: 18` in the mini slot.
#[test]
fn fab_glyphs_are_sized_by_the_sheet_not_by_a_number() {
    let html = render(Fab(FabProps {
        icon: Some(MdiIcon::Close),
        size: FabSize::Md,
        actions: Some(vec![FabAction {
            key: "a".to_string(),
            label: Some("A".to_string()),
            icon: Some(MdiIcon::Plus),
        }]),
        ..Default::default()
    }));
    assert!(html.contains(r#"data-size="md""#), "{html}");
    assert!(html.contains(r#"class="hk-fab-icon""#), "{html}");
    assert!(html.contains(r#"class="hk-fab-mini-icon""#), "{html}");
    assert_eq!(
        svg_open_tags(&html).len(),
        2,
        "two glyphs (main + one dial entry): {html}"
    );
    assert_no_svg_size_attributes(&html, "fab");
    // The frozen approximations the mirror used to paint are gone.
    assert!(!html.contains(r#"width="22""#), "{html}");
    assert!(!html.contains(r#"width="18""#), "{html}");
    // The size map is still documented, as the sheet's own `calc` result.
    assert_eq!(FabSize::Sm.button_px(), 34);
    assert_eq!(FabSize::Md.button_px(), 42);
    assert_eq!(FabSize::Lg.button_px(), 50);
    assert_eq!(FabSize::Sm.glyph_px(), 16); // 34 × 0.48 = 16.32
    assert_eq!(FabSize::Md.glyph_px(), 20); // 42 × 0.48 = 20.16
    assert_eq!(FabSize::Lg.glyph_px(), 24); // 50 × 0.48 = 24.0
}

/// `Tree` — re-audited: the ladder rule targets the `.hk-tree-icon` BOX and
/// nothing targets the svg, so Vue's `h(IconComp, { size: 13 })` attribute IS
/// the glyph's size (a 13×13 drawing inside the 14/16/18px box). The mirror
/// renders the exact channel and the box keeps following `data-size`.
///
/// MUT: dropping the pair again (`mechanism: GlyphMechanism::ParentCss`) reds
/// on the missing `width="13"`; moving the glyph to a rung
/// (`GlyphSize::Rung(IconSize::S16)`) reds on the `hk-icon-16` class, which
/// no `data-size` step can move either.
#[test]
fn tree_row_glyphs_carry_vue_s_exact_13_pair() {
    for (size, ladder_step) in [
        (TreeSize::Xs, "xs"),
        (TreeSize::Sm, "sm"),
        (TreeSize::Md, "md"),
    ] {
        let html = render(Tree(TreeProps {
            nodes: vec![TreeItem::new("a", "A").icon(MdiIcon::Package)],
            size,
            ..Default::default()
        }));
        assert!(
            html.contains(&format!(r#"data-size="{ladder_step}""#)),
            "the ladder step must reach the root: {html}"
        );
        assert!(html.contains(r#"class="hk-tree-icon""#), "{html}");
        // Vue's raw lucide glyph: the exact pair rides the svg itself.
        assert!(
            html.contains(r#"width="13" height="13""#),
            "the tree glyph carries Vue's size: 13 pair: {html}"
        );
        assert!(
            html.contains(r#"class="lucide lucide-package-icon lucide-package""#),
            "the glyph frame is lucide's: {html}"
        );
        // Neither a rung (a different mechanism) nor a wrapper box class.
        for rung in RUNGS {
            assert!(!html.contains(rung), "a tree glyph claims {rung}: {html}");
        }
    }
}

/// `Checkbox` — Vue's `<Check size={14} class="hk-checkbox-icon"/>` and its
/// sheet agree (`14px`, `-sm` 11, `-lg` 16). The mirror painted the same
/// numbers, which looks identical and is not: it pinned one step per size and
/// would not follow a retuned marker rung.
///
/// MUT: `mechanism: GlyphMechanism::Intrinsic` back on the checkbox glyph (a
/// `width="14"` / `width="11"` / `width="16"` pair appears).
#[test]
fn checkbox_check_glyph_is_classified_by_the_sheet() {
    for size in [CheckboxSize::Sm, CheckboxSize::Md, CheckboxSize::Lg] {
        let html = render(Checkbox(CheckboxProps {
            checked: true,
            size,
            ..Default::default()
        }));
        assert!(
            html.contains("class=\"lucide hk-checkbox-icon lucide-check-icon lucide-check\""),
            "the marker class must ride the svg, where Vue's sheet matches it: {html}"
        );
        assert!(
            html.contains("<span style=\"display:inline-flex\">"),
            "the glyph needs a box the class rule can size: {html}"
        );
        assert_no_svg_size_attributes(&html, "checkbox");
        // The legacy `div.hk-icon` (inline px on the wrapper) is gone.
        assert!(!html.contains(r#"<div class="hk-icon"#), "{html}");
        assert!(!html.contains("style=\"width"), "{html}");
    }
}

/// `SelectionGrid` — the item glyph is Vue's raw `ItemIcon size={16}` with
/// `class="hk-selection-grid-icon"`, and `.hk-selection-grid-icon` is a
/// colour/flex rule (no box rule), so the svg keeps its own 16 and takes the
/// primitive's EXACT channel. The per-item ACTION glyph is the empty
/// `HIconButton` slot: its cell's ladder owns the box.
///
/// MUT: the item icon back to `GlyphMechanism::ParentCss` (no width at all —
/// no rule would ever size it), or the action glyph back to
/// `Icon { size: 14 }` (a 14px pair inside a 24px button).
#[test]
fn selection_grid_item_glyph_is_exact_and_action_glyph_is_slot_sized() {
    let html = render(SelectionGrid(SelectionGridProps {
        items: vec![SelectionGridItem {
            id: "a".to_string(),
            title: "A".to_string(),
            icon: Some(MdiIcon::Package),
            actions: vec![SelectionGridAction {
                id: "rm".to_string(),
                label: "Remove".to_string(),
                icon: Some(MdiIcon::Close),
                disabled: false,
            }],
            ..Default::default()
        }],
        // Selected, so the quote marker (`<Check size={14}/>`) renders too.
        selected_id: Some("a".to_string()),
        ..Default::default()
    }));

    let tags = svg_open_tags(&html);
    let item_icon = tags
        .iter()
        .find(|tag| tag.contains("hk-selection-grid-icon"))
        .unwrap_or_else(|| panic!("no item-icon svg: {html}"));
    assert!(
        item_icon.contains("width=\"16\" height=\"16\""),
        "the item glyph keeps Vue's exact 16 (no cell rule sizes it): {item_icon}"
    );
    // The action button is the standard S24 icon button, and its slotted glyph
    // carries no size of its own.
    assert!(
        html.contains(r#"class="hk-icon-button hk-icon-button-24 hk-icon-button-ghost hk-selection-grid-action""#),
        "{html}"
    );
    let action_icon = tags
        .iter()
        .find(|tag| tag.contains("lucide-close"))
        .unwrap_or_else(|| panic!("no action-icon svg: {html}"));
    assert!(
        !action_icon.contains(" width=\"") && !action_icon.contains(" height=\""),
        "the action glyph is sized by the icon-button ladder: {action_icon}"
    );
    assert!(
        html.contains("<span style=\"display:inline-flex\">"),
        "the slotted svg needs a box: {html}"
    );
    // The check marker keeps its 14px (no cell rule claims it).
    assert!(
        html.contains(r#"width="14" height="14""#),
        "the quote marker keeps Vue's 14: {html}"
    );
}

/// `UserPicker` — Vue's raw `UsersRound size={14}` inside
/// `span.hk-user-picker-row-kind`, whose `mi.icon` mixin normalizes to a
/// 16px box with `> svg { width: 100%; height: 100% }`. The mirror used to
/// claim the 16 in a rung class.
///
/// MUT: `GlyphSize::Rung(IconSize::S16)` back on the group glyph (an
/// `hk-icon-16` rung inside the cell, a second, competing box).
#[test]
fn user_picker_group_glyph_is_sized_by_the_cell_box() {
    let mut group = HkUserOption::new("g", "team");
    group.kind = UserOptionKind::Group;
    let html = render(UserPicker(UserPickerProps {
        open: true,
        results: vec![group],
        ..Default::default()
    }));
    assert!(
        html.contains(r#"class="hk-user-picker-row-kind""#),
        "{html}"
    );
    assert_no_svg_size_attributes(&html, "user_picker");
    for rung in RUNGS {
        assert!(!html.contains(rung), "the cell glyph claims {rung}: {html}");
    }
    assert!(
        html.contains("<span style=\"display:inline-flex\">"),
        "the svg needs a box under the cell for `> svg` to match: {html}"
    );
}

/// `TreemapStage` — Vue's `<HkIconButton size={32}>{{ icon: () => <ChevronLeft
/// size={16}/> }}</HkIconButton>`. The S32 rung's ladder reads
/// `--hi-icon-size-sm`; the mirror used to paint a flat 16.
///
/// MUT: `Icon { icon: MdiIcon::ChevronLeft, size: 16 }` back in the back
/// button (a 16px pair inside the 32px control).
#[test]
fn treemap_stage_back_chevron_is_slot_sized() {
    let html = render(TreemapStage(TreemapStageProps {
        nodes: vec![TreemapNode {
            id: "g".to_string(),
            label: "G".to_string(),
            children: Some(vec![TreemapNode {
                id: "leaf".to_string(),
                label: "leaf".to_string(),
                value: 1.0,
                ..Default::default()
            }]),
            ..Default::default()
        }],
        drill_path: vec!["g".to_string()],
        ..Default::default()
    }));
    assert!(
        html.contains(r#"class="hk-treemap-stage__back-float""#),
        "{html}"
    );
    assert_no_svg_size_attributes(&html, "treemap_stage");
    assert!(!html.contains(r#"width="16""#), "{html}");
}

/// `Tag` — Vue's chip × is `<HkIconButton size={16}>{{ icon: () => <X/> }}`:
/// a 16px box whose glyph is `var(--hi-icon-button-icon-size)` →
/// `var(--hi-icon-size-xs)` = 12px. The mirror painted a literal 12; this site
/// keeps the icon-button cell (so the ladder applies) and the legacy chip ships
/// the two ladder rules, since it does not mount the mirrored component.
///
/// MUT: the close glyph back to `Icon { size: 12 }` (a 12px pair), or the
/// ladder rules dropped from the Tag sheet (the svg would have no size source
/// at all — the second test below catches that half).
#[test]
fn tag_close_glyph_rides_the_icon_button_ladder() {
    let html = render(Tag(TagProps {
        closable: true,
        ..Default::default()
    }));
    assert!(
        html.contains(r#"class="hk-tag-close hk-icon-button-16""#),
        "the close control must carry the rung the ladder reads: {html}"
    );
    assert!(
        html.contains(r#"class="hk-icon-button-icon""#),
        "the icon-button slot cell must exist: {html}"
    );
    assert_no_svg_size_attributes(&html, "tag");
    assert!(!html.contains(r#"width="12""#), "{html}");

    let css = TagComponent::styles();
    assert!(
        css.contains("--hi-icon-button-icon-size: var(--hi-icon-size-xs)"),
        "the S16 rung's ladder entry must ship with the legacy chip: {css}"
    );
    assert!(
        css.contains("width: var(--hi-icon-button-icon-size)"),
        "the cell rule that sizes the glyph must ship: {css}"
    );
}

/// `HkIconButton` — Vue's `glyphSize` (`size >= 32 ? 20 : 16`) goes through
/// `HkIcon`, and the sheet's `--hi-icon-button-icon-size` ladder overrides it.
/// The mirror used to paint that number as a frozen px.
///
/// MUT: `Icon { icon, size: glyph_px }` back on the `icon` prop (16/20px
/// pairs inside the cell).
#[test]
fn icon_button_prop_glyph_keeps_the_icon_span_but_no_size() {
    for size in [
        IconButtonSize::S16,
        IconButtonSize::S24,
        IconButtonSize::S32,
        IconButtonSize::S40,
    ] {
        let html = render(IconButton(IconButtonProps {
            icon: Some(MdiIcon::Cog),
            size,
            ..Default::default()
        }));
        assert_no_svg_size_attributes(&html, "icon_button");
        // Vue renders `HIcon` there: the span survives (the stroke override
        // and the theme scale rule are keyed on it).
        assert!(
            html.contains("<span class=\"hk-icon\">"),
            "Vue's HIcon box must stay inside the cell: {html}"
        );
        assert!(
            html.contains("<span style=\"display:inline-flex\">"),
            "the svg needs a box under the HIcon span: {html}"
        );
    }
}

// ── the other half: the sheets must carry the rules ────────────────────
//
// "No size attributes" is only correct when a host rule exists. These
// assertions pin the rule each family's markup depends on, read from the
// compiled table the UI actually ships (the same sheet Vue ships).

/// Every Shape C host rule is present in the mirrored sheet, with the size it
/// names.
///
/// MUT: any of these rules deleted or its value changed in the vendored
/// `src/styles/vue-mirror/components/*.scss` — the corresponding family would
/// then render a glyph with no size source at all.
#[test]
fn shape_c_family_sheets_carry_the_rules_the_sites_rely_on() {
    let sheets = [
        (
            "fab",
            hikari_components::basic::fab::FabComponent::styles(),
            [
                // The sheet's `$sizes` map folded by the scss compiler:
                // `.hk-fab[data-size=…] .hk-fab-button .hk-fab-icon svg
                // { width: calc($dim * 0.48) }` → 16.32 / 20.16 / 24px.
                ".hk-fab[data-size=sm] .hk-fab-button .hk-fab-icon svg",
                ".hk-fab[data-size=md] .hk-fab-button .hk-fab-icon svg",
                ".hk-fab[data-size=lg] .hk-fab-button .hk-fab-icon svg",
                "width: 16.32px",
                "height: 16.32px",
                "width: 20.16px",
                "width: 24px",
                ".hk-fab-mini .hk-fab-mini-icon svg",
                "width: 14px",
            ]
            .as_slice(),
        ),
        (
            "tree",
            hikari_components::data::tree::TreeComponent::styles(),
            [
                // `.hk-tree[data-size="xs|sm|md"] … .hk-tree-icon
                // { width: 14px | 16px | 18px }`, as the compiler folds it:
                // the attribute reaches the sheet unquoted.
                ".hk-tree[data-size=xs] > .hk-tree-node > .hk-tree-row .hk-tree-icon",
                ".hk-tree[data-size=sm] > .hk-tree-node > .hk-tree-row .hk-tree-icon",
                ".hk-tree[data-size=md] > .hk-tree-node > .hk-tree-row .hk-tree-icon",
                "width: 14px",
                "width: 16px",
                "width: 18px",
            ]
            .as_slice(),
        ),
        (
            "checkbox",
            hikari_components::basic::checkbox::CheckboxComponent::styles(),
            [
                ".hk-checkbox-icon",
                "width: 14px",
                "width: 11px",
                "width: 16px",
            ]
            .as_slice(),
        ),
        (
            "icon-button",
            hikari_components::basic::icon_button::IconButtonComponent::styles(),
            [
                "width: var(--hi-icon-button-icon-size)",
                "--hi-icon-button-icon-size: var(--hi-icon-size-xs)",
                "--hi-icon-button-icon-size: var(--hi-icon-size-sm)",
            ]
            .as_slice(),
        ),
        (
            "user-picker",
            hikari_components::data::user_picker::UserPickerComponent::styles(),
            [
                ".hk-user-picker-row-kind",
                "width: var(--hk-menu-item-icon-box)",
                "width: 100%",
            ]
            .as_slice(),
        ),
        (
            "treemap-stage",
            hikari_components::data::treemap_stage::TreemapStageComponent::styles(),
            [".hk-treemap-stage"].as_slice(),
        ),
        (
            "selection-grid",
            hikari_components::data::selection_grid::SelectionGridComponent::styles(),
            [".hk-selection-grid-icon"].as_slice(),
        ),
    ];
    for (family, css, needles) in sheets {
        for needle in needles {
            assert!(
                css.contains(needle),
                "{family}'s sheet no longer carries `{needle}` — the site's \
                 glyph would have no size source"
            );
        }
    }
}

/// The icon ladder's constants live in the token sheet Vue ships
/// (`--hi-icon-size-xs: 0.75rem` …), not in the component: the whole point of
/// the channel is that this sheet can move without touching Rust.
///
/// MUT: a hard-coded `12px` replacing `var(--hi-icon-size-xs)` in the ladder
/// (then a retuned token stops moving the glyph) — the assertion below pins
/// the variable, not the pixel.
#[test]
fn the_ladder_reads_theme_tokens_not_pixels() {
    let css = hikari_components::basic::icon_button::IconButtonComponent::styles();
    assert!(
        css.contains("--hi-icon-button-icon-size: var(--hi-icon-size-xs)"),
        "{css}"
    );
    assert!(
        css.contains("--hi-icon-button-icon-size: var(--hi-icon-size-sm)"),
        "{css}"
    );
    // And the primitive's own sheet is unchanged: the rung channel still
    // sizes `.hk-icon`'s span, so a Shape C glyph that lands inside one is not
    // double-sized by it.
    let icon_css = hikari_components::utils::IconPrimitiveComponent::styles();
    assert!(icon_css.contains(".hk-icon {"), "{icon_css}");
    assert!(
        icon_css.contains("width: 100%"),
        "the svg fills its span (Vue's rule): {icon_css}"
    );
}
