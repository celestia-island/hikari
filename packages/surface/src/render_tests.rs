//! Pins for the static parity renderer (`render`, behind the `render` feature).
//!
//! These assert the properties the parity COMPARATOR relies on: the seat every
//! node carries, the frame both renderers must agree on, the fail-closed errors,
//! and that the fixture this repository ships decodes and renders. They do not
//! compare against Vue — that is `scripts/surface_parity.py`'s job, and it runs
//! the two side by side.

use serde_json::json;

use crate::SurfaceMessage;
use crate::component::{
    Align, ButtonNode, ButtonVariant, ColumnNode, ComponentNode, EmptyStateFit, EmptyStateNode,
    FlexGap, SurfaceIcon,
};
use crate::render::{
    NODE_ATTRIBUTE, NodeTable, RenderError, SURFACE_FRAME_CLASS, render_icon, render_node,
    render_surface_frame,
};
use hikari_components::utils::icon::LUCIDE_SVG_ATTRIBUTES;
use hikari_components::utils::icon::lucide_svg_attributes;

fn fixture() -> SurfaceMessage {
    serde_json::from_str(include_str!("../fixtures/batch1.surface.json"))
        .expect("the shipped fixture decodes")
}

fn fixture_table() -> NodeTable {
    let SurfaceMessage::OpenSurface { components, .. } = fixture() else {
        panic!("the fixture is an openSurface");
    };
    NodeTable::new(components)
}

fn column(id: &str, children: Vec<&str>) -> ComponentNode {
    ComponentNode::Column(ColumnNode {
        id: id.to_string(),
        children: children.into_iter().map(str::to_string).collect(),
        action: None,
        gap: FlexGap::None,
        align: Align::Start,
    })
}

fn button(id: &str) -> ComponentNode {
    ComponentNode::Button(ButtonNode {
        id: id.to_string(),
        children: Vec::new(),
        action: None,
        label: id.to_string(),
        variant: ButtonVariant::Primary,
        disabled: false,
    })
}

/// The wire word for a variant, taken from SERDE.
///
/// The expectation this suite checks is `wire word == lucide name`, so the word
/// half must come from the wire definition — `serde(rename_all = "kebab-case")`,
/// including any per-variant `serde(rename)` — and NOT from a hand-rolled
/// PascalCase -> kebab transform over `Debug`. Those agree today and would
/// silently disagree the moment a variant carries an acronym, a digit or an
/// explicit rename; measured in review round 7, a `#[serde(rename = "bell-ring")]`
/// on `Bell` left every Rust suite green while Vue resolved `bell-ring` to
/// `lucide-info`.
fn wire_word(icon: SurfaceIcon) -> String {
    serde_json::to_value(icon)
        .expect("a vocabulary word serializes")
        .as_str()
        .expect("it serializes as a string")
        .to_string()
}

#[test]
fn every_rendered_node_carries_the_alignment_seat() {
    let table = fixture_table();
    let html = render_surface_frame(&table, "surface-batch1", crate::CATALOG_REVISION)
        .expect("the fixture renders");
    for node in table.iter() {
        assert!(
            html.contains(&format!("{NODE_ATTRIBUTE}=\"{}\"", node.id())),
            "node {} must carry its seat: {html}",
            node.id()
        );
    }
}

#[test]
fn the_frame_carries_the_class_and_the_two_seats() {
    let table = NodeTable::new([button("only")]);
    let html = render_surface_frame(&table, "s-1", "hikari-surface@0.0.0").unwrap();
    assert!(
        html.starts_with(&format!("<div class=\"{SURFACE_FRAME_CLASS}\"")),
        "the frame must open with the shared class: {html}"
    );
    assert!(html.contains("data-surface-id=\"s-1\""), "{html}");
    assert!(
        html.contains("data-surface-revision=\"hikari-surface@0.0.0\""),
        "{html}"
    );
}

#[test]
fn an_empty_state_renders_its_panel_and_its_action_slot() {
    let table = NodeTable::new([
        ComponentNode::EmptyState(EmptyStateNode {
            id: "empty".to_string(),
            children: vec!["go".to_string()],
            action: None,
            title: Some("Nothing yet".to_string()),
            description: Some("Make one.".to_string()),
            icon: None,
            loading: false,
            fit: EmptyStateFit::Fill,
            boxed: true,
        }),
        button("go"),
    ]);
    let html = render_node(&table, table.get("empty").unwrap()).unwrap();
    for needle in [
        "hk-empty-state hk-empty-state--fill",
        "hk-empty-state--boxed",
        "hk-empty-title",
        "Nothing yet",
        "hk-empty-desc",
        "Make one.",
        "hk-empty-action",
        // The child node renders INSIDE the action slot.
        "data-surface-node=\"go\"",
    ] {
        assert!(html.contains(needle), "missing {needle}: {html}");
    }
}

#[test]
fn the_loading_variant_omits_the_text_and_shows_a_status_region() {
    let table = NodeTable::new([ComponentNode::EmptyState(EmptyStateNode {
        id: "empty".to_string(),
        children: Vec::new(),
        action: None,
        title: Some("ignored".to_string()),
        description: None,
        icon: None,
        loading: true,
        fit: EmptyStateFit::Page,
        boxed: false,
    })]);
    let html = render_node(&table, table.get("empty").unwrap()).unwrap();
    assert!(html.contains("role=\"status\""), "{html}");
    assert!(html.contains("hk-empty-sr-only"), "{html}");
    assert!(!html.contains("hk-empty-title"), "{html}");
    assert!(!html.contains("ignored"), "{html}");
}

#[test]
fn a_layout_box_emits_the_full_flex_class_list_including_the_defaults() {
    // The TSX host writes the same list; a class either side omits is a parity
    // failure the comparator reports, so the Rust half is pinned at the source.
    let table = NodeTable::new([column("c", Vec::new())]);
    let html = render_node(&table, table.get("c").unwrap()).unwrap();
    for needle in [
        "hk-flex",
        "hk-flex-col",
        "hk-items-start",
        "hk-justify-start",
        "hk-flex-nowrap",
    ] {
        assert!(html.contains(needle), "missing {needle}: {html}");
    }
    assert!(
        !html.contains("hk-flex-1"),
        "a surface layout box is not a `flex: 1` child: {html}"
    );
}

#[test]
fn the_shipped_fixture_renders_every_kind_it_names() {
    let table = fixture_table();
    let html = render_surface_frame(&table, "surface-batch1", crate::CATALOG_REVISION).unwrap();
    for needle in [
        "hk-surface",
        "hk-card",
        "hk-empty-state",
        "hk-empty-action",
        "hk-divider",
        "hk-flex-row",
        "hk-btn-primary",
    ] {
        assert!(html.contains(needle), "missing {needle}: {html}");
    }
    assert!(
        !html.contains("hk-surface-error"),
        "the fixture must render, not fail closed: {html}"
    );
}

#[test]
fn a_cycle_is_an_error_not_a_stack_overflow() {
    // Two nodes that claim each other; neither is a root.
    let table = NodeTable::new([column("a", vec!["b"]), column("b", vec!["a"])]);
    assert_eq!(
        render_node(&table, table.get("a").unwrap()),
        Err(RenderError::Cycle {
            id: "a".to_string()
        })
    );
    // The whole-surface render falls back to the first node so the cycle is
    // REPORTED instead of the tree vanishing behind an empty page.
    assert_eq!(
        render_surface_frame(&table, "s", "r").unwrap_err(),
        RenderError::Cycle {
            id: "a".to_string()
        }
    );
}

#[test]
fn a_dangling_child_is_an_error() {
    let table = NodeTable::new([column("a", vec!["missing"])]);
    assert_eq!(
        render_node(&table, table.get("a").unwrap()).unwrap_err(),
        RenderError::UnknownChild {
            parent: "a".to_string(),
            child: "missing".to_string(),
        }
    );
}

#[test]
fn the_two_unsupported_kinds_are_refused_by_name() {
    // statCard / trendChart are in the catalog but not in this renderer; a
    // fixture that grows one must fail loudly rather than render half a page.
    let raw = json!({
        "kind": "statCard",
        "id": "kpi",
        "label": "Inlet",
        "value": "12",
        "children": []
    });
    let node: ComponentNode = serde_json::from_value(raw).unwrap();
    let table = NodeTable::new([node]);
    assert_eq!(
        render_node(&table, table.get("kpi").unwrap()),
        Err(RenderError::UnsupportedKind {
            id: "kpi".to_string(),
            kind: "statCard",
        })
    );

    // The second one, for the same reason. The test's NAME has always claimed
    // both kinds while only `statCard` was exercised — the `trendChart` half
    // was unverified, which is exactly the sort of asynchrony between a name
    // and its assertions this suite exists to prevent.
    let raw = json!({
        "kind": "trendChart",
        "id": "chart",
        "pens": [],
        "children": []
    });
    let node: ComponentNode = serde_json::from_value(raw).unwrap();
    let table = NodeTable::new([node]);
    assert_eq!(
        render_node(&table, table.get("chart").unwrap()),
        Err(RenderError::UnsupportedKind {
            id: "chart".to_string(),
            kind: "trendChart",
        })
    );
}

#[test]
fn an_empty_table_is_an_error() {
    assert_eq!(
        render_surface_frame(&NodeTable::default(), "s", "r"),
        Err(RenderError::Empty)
    );
}

#[test]
fn roots_are_the_nodes_nothing_claims() {
    let table = NodeTable::new([column("root", vec!["kid"]), button("kid"), button("orphan")]);
    let ids: Vec<&str> = table.roots().iter().map(|node| node.id()).collect();
    // WIRE order, not id order: `root` is pushed first and `orphan` second, so
    // that is the order the frame emits them in — the same order the Vue host
    // walks its `Map`.
    assert_eq!(ids, vec!["root", "orphan"], "roots keep wire order");
}

#[test]
fn a_named_icon_resolves_to_a_real_glyph_not_the_silent_fallback() {
    // The `From<&str>` impl on `MdiIcon` falls back to `Alert` on an unknown
    // word, so a
    // renderer that routed the wire name through it would draw the WRONG
    // glyph and say nothing. The contract's own enum removes the possibility:
    // the name is typed, and this pins that the renderer maps it to the
    // intended glyph.
    let table = NodeTable::new([ComponentNode::EmptyState(EmptyStateNode {
        id: "empty".to_string(),
        children: Vec::new(),
        action: None,
        title: Some("Nothing yet".to_string()),
        description: None,
        icon: Some(SurfaceIcon::Table),
        loading: false,
        fit: EmptyStateFit::Page,
        boxed: false,
    })]);
    let html = render_node(&table, table.get("empty").unwrap()).unwrap();
    assert!(
        html.contains("lucide-table"),
        "the named icon must draw its own glyph: {html}"
    );
    assert!(
        !html.contains("lucide-alert"),
        "it must not fall back to the Alert glyph: {html}"
    );
    // THE BOX carries the size, not the svg attribute: the rung emits
    // `hk-icon-32` and the sheet sizes it (`.hk-icon-32 { width: 2rem }` plus
    // `.hk-icon svg { width:100% }`), exactly as Vue does. Pinning the CLASS is
    // what pins the box; pinning the attribute NUMBER would pin a spelling
    // difference between the two sides and invite the round-3 mistake of
    // "fixing" it into a real size change.
    assert!(
        html.contains("hk-icon hk-icon-32"),
        "the box must carry the 32 rung: {html}"
    );
    assert!(
        html.contains("lucide-table-icon"),
        "the svg must carry its lucide class pair: {html}"
    );
    // The <svg> is the box's DIRECT child, with no `display:contents` host:
    // that extra span is what used to shift every descendant path.
    assert!(
        !html.contains("display:contents"),
        "no display:contents host: {html}"
    );
    assert!(html.contains("viewBox=\"0 0 24 24\""), "{html}");
}

#[test]
fn an_unknown_icon_name_is_a_deserialization_error() {
    // The closed vocabulary is the point: a producer cannot name a glyph the
    // other side would resolve differently.
    let raw = json!({
        "kind": "emptyState",
        "id": "e",
        "icon": "definitely-not-a-glyph",
        "children": []
    });
    let error = serde_json::from_value::<ComponentNode>(raw).unwrap_err();
    assert!(
        error.to_string().contains("definitely-not-a-glyph"),
        "the error must name the rejected icon, got: {error}"
    );
}

#[test]
fn two_roots_render_in_wire_order() {
    // The contract ships a FLAT list; the entry points are derived from it and
    // must come out in the SAME order on both sides. A `BTreeMap` here would
    // sort by id and silently disagree with the Vue host's `Map`.
    let table = NodeTable::new([button("zeta"), button("alpha")]);
    let ids: Vec<&str> = table.roots().iter().map(|node| node.id()).collect();
    assert_eq!(
        ids,
        vec!["zeta", "alpha"],
        "roots keep wire order, not id order"
    );
    let html = render_surface_frame(&table, "s", "r").unwrap();
    let zeta = html
        .find("data-surface-node=\"zeta\"")
        .expect("zeta rendered");
    let alpha = html
        .find("data-surface-node=\"alpha\"")
        .expect("alpha rendered");
    assert!(
        zeta < alpha,
        "the frame must emit roots in wire order: {html}"
    );
}

#[test]
fn every_surface_icon_resolves_to_its_own_glyph() {
    // The gate on `mdi_icon`'s exhaustive match. Without this walk a `_` arm
    // restores the silent `MdiIcon::Alert` fallback and every other test stays
    // green (measured in review round 2: 74/74). Two directions are pinned:
    //
    // * every variant in `ALL` renders a glyph, and one that fell back to
    //   `Alert` would be caught by name;
    // * the glyphs are all DISTINCT, so a copy-paste arm mapping two words to
    //   one glyph is caught too (a per-variant existence check cannot see it).
    //
    // That second property is enforced INSIDE the loop (the `seen.insert`
    // panics on a duplicate). It used to also be re-asserted after the loop as
    // `seen.len() == COUNT`, which is a TAUTOLOGY: the loop inserts one entry
    // per variant, so the length always equals `ALL.len()`, which IS `COUNT`.
    // Removed in review round 6.
    // `COUNT` derives from `ALL`, so `assert_eq!(ALL.len(), COUNT)` would be a
    // tautology — the REAL guard is the `const` proof in `component.rs` (the
    // macro generates both from one list) plus the distinct-glyph walk below.
    // What is asserted here is the one thing neither of those says: that the
    // vocabulary actually has the size this suite claims.

    let mut seen: std::collections::BTreeMap<String, SurfaceIcon> =
        std::collections::BTreeMap::new();
    for icon in SurfaceIcon::ALL {
        assert!(
            !format!("{icon:?}").is_empty(),
            "every variant has a Debug name the map keys on"
        );
        let table = NodeTable::new([ComponentNode::EmptyState(EmptyStateNode {
            id: "e".to_string(),
            children: Vec::new(),
            action: None,
            title: None,
            description: None,
            icon: Some(*icon),
            loading: false,
            fit: EmptyStateFit::Page,
            boxed: false,
        })]);
        let html = render_node(&table, table.get("e").unwrap()).unwrap();

        // The lucide class pair names the glyph that was actually drawn, so
        // this reads the RENDERING rather than trusting the mapping table.
        let Some(start) = html.find("lucide-") else {
            panic!("{icon:?} rendered no lucide glyph: {html}");
        };
        let rest = &html[start + "lucide-".len()..];
        let glyph = rest
            .split("-icon")
            .next()
            .expect("split always yields one piece")
            .to_string();
        assert_ne!(
            glyph, "alert",
            "{icon:?} fell back to the Alert glyph: {html}"
        );
        if let Some(previous) = seen.insert(glyph.clone(), *icon) {
            panic!("{icon:?} and {previous:?} both draw `{glyph}`");
        }
    }
}

#[test]
fn every_word_draws_the_glyph_its_wire_name_names() {
    // The gate the distinct-glyph walk cannot be: that one only notices two
    // words COLLIDING. A word pointing at a different, real glyph
    // (`Bell => MdiIcon::BellOutline`) kept every test green and rendered a
    // different picture than Vue (measured in review round 6).
    //
    // The invariant that makes the two sides agree is that the WIRE WORD is
    // the lucide name: `arrow-right` renders `lucide-arrow-right`, and Vue's
    // `iconByName` PascalCases the same word to the same lucide component.
    // So each word must render its OWN class pair, read back from the markup.
    let mut walked = 0;
    for icon in SurfaceIcon::ALL {
        walked += 1;
        let word = wire_word(*icon);
        let html = render_icon(*icon).render_to_html();
        let expected = format!("lucide lucide-{word}-icon lucide-{word}");
        assert!(
            html.contains(&expected),
            "{word} must draw `{expected}`, got: {html}"
        );
        assert!(
            !html.contains("lucide-alert"),
            "{word} fell back to the Alert glyph: {html}"
        );
    }
    // The LENGTH PIN. Without it, slicing the walk (e.g. `&SurfaceIcon::ALL[..21]`)
    // leaves the dropped word permanently ungated while every assertion above
    // still passes — the same "the gate only covers what it happens to visit"
    // defect this suite exists to catch, reproduced inside the new test.
    //
    // A LITERAL, not `SurfaceIcon::COUNT`: asserting the loop ran `COUNT` times is
    // a tautology (the loop iterates `ALL`, and `COUNT` is `ALL.len()`), so it
    // would keep passing if the walk were sliced. The number below must equal the
    // `SurfaceIcon` vocabulary size; changing the vocabulary is supposed to make
    // someone edit it here as well.
    assert_eq!(walked, 21, "every word in the catalog must be walked");
}

#[test]
fn the_default_icon_draws_the_package_frame_vue_uses() {
    // The FRAME, not the drawing (the drawing comparison is the icon slice; see
    // the tail of this function). The branch this test exists for: with no
    // `icon`, this renderer used to
    // fall through to `packages/components`'s own default -- a 48px INBOX glyph
    // with no class and no `aria-hidden` -- while Vue drew
    // `<Package size={48} stroke-width={1.5}/>`. Pinned at the unit level so the
    // parity suite is not the place that holds it.
    let table = NodeTable::new([ComponentNode::EmptyState(EmptyStateNode {
        id: "e".to_string(),
        children: Vec::new(),
        action: None,
        title: None,
        description: None,
        icon: None,
        loading: false,
        fit: EmptyStateFit::Page,
        boxed: false,
    })]);
    let html = render_node(&table, table.get("e").unwrap()).unwrap();
    assert!(
        html.contains("class=\"lucide lucide-package-icon lucide-package\""),
        "the default glyph must be the PACKAGE triple Vue draws: {html}"
    );
    assert!(
        html.contains("width=\"48\"") && html.contains("stroke-width=\"1.5\""),
        "48px at stroke 1.5, like HkEmptyState's own default: {html}"
    );
    assert!(
        html.contains("aria-hidden=\"true\""),
        "hidden from AT: {html}"
    );
    // And NOT the inbox the mirror's own default would draw.
    assert!(
        !html.contains("polyline points=\"22 12\""),
        "the inbox glyph must not appear: {html}"
    );

    // The GEOMETRY (which paths the glyph draws) is NOT pinned here. That
    // comparison needs the committed Vue-side drawing table
    // (`fixtures/icon-bodies.vue.json`), which belongs to the icon slice: this
    // slice pins the FRAME (glyph class triple, size, stroke, aria-hidden) and
    // lets the parity comparator compare the drawing of every glyph the shipped
    // fixture actually uses. A glyph no fixture exercises is therefore
    // un-compared until that slice lands — stated rather than implied.
    //
    // What the four assertions above already rule out is the branch this test
    // exists for: falling through to `packages/components`'s own default, which
    // is a 48px INBOX glyph with no class and no `aria-hidden`.
    let start = html.find("<svg").expect("the empty state renders an svg");
    let end = html.find("</svg>").expect("the svg is closed");
    assert!(
        html[start..end].contains("<path d=\"M11 21.73"),
        "the PACKAGE geometry, not another file icon: {html}"
    );
}

/// The attributes of an `html` string's first `<svg>` open tag, in source order.
///
/// A tiny reader on purpose: the point is to compare what was RENDERED against
/// the one list, not to reuse the renderer's own serializer (which would make
/// the check tautological).
fn svg_attributes(html: &str) -> Vec<(String, String)> {
    let start = html.find("<svg").expect("the markup carries an svg");
    let end = html[start..].find('>').expect("the tag is closed") + start;
    let tag = &html[start + "<svg".len()..end];
    let mut attributes = Vec::new();
    let mut rest = tag.trim();
    while !rest.is_empty() {
        let eq = rest
            .find('=')
            .expect("every attribute here is spelled name=value");
        let name = rest[..eq].trim().to_string();
        let after = rest[eq + 1..].trim_start();
        let quote = after.chars().next().expect("a value is quoted");
        assert!(quote == '"' || quote == '\'', "unquoted value for {name}");
        let value_rest = &after[1..];
        let close = value_rest.find(quote).expect("the quote is closed");
        attributes.push((name, value_rest[..close].to_string()));
        rest = value_rest[close + 1..].trim();
    }
    attributes
}

/// The frame a lucide glyph must carry, as an ORDERED list of name/value pairs.
///
/// A `BTreeMap` was the first shape and it was blind by construction: a
/// duplicate `.attr(name, same_value)` call written back into a branch folds
/// into the map and compares equal, so "the frame came from the list" would
/// hold for a branch that spells the frame itself. A Vec keeps the COUNT and
/// the pair SET — `assert_frame` sorts both sides, so order is not part of the
/// comparison — and the count is what makes a duplicate visible.
fn frame(size: u32, stroke: &str, class: &str) -> Vec<(String, String)> {
    lucide_svg_attributes(Some(size), stroke, class)
        .into_iter()
        .map(|(name, value)| (name.to_string(), value))
        .collect()
}

/// Assert that a rendered `<svg>` carries exactly `expected`, once each.
fn assert_frame(html: &str, expected: &[(String, String)], label: &str) {
    let rendered = svg_attributes(html);
    // Every name appears ONCE. The two branches reach the wire differently and
    // of the two, one can carry a duplicate at all: the NAMED branch embeds a
    // markup STRING, where a second `viewBox=...` survives verbatim, so this is
    // the assertion that catches it (measured: duplicating `viewBox` in
    // `lucide_svg_attributes`' prefix reds this line). The DEFAULT branch
    // builds a `VElement`, and the renderer folds a repeated name — a second
    // `.attr("width", "48")` there leaves the output unchanged, so the
    // duplicate has no wire form to detect. Stated rather than implied.
    let mut names: Vec<&String> = rendered.iter().map(|(name, _)| name).collect();
    names.sort();
    let total = names.len();
    names.dedup();
    assert_eq!(
        names.len(),
        total,
        "{label}: a frame attribute is rendered twice: {rendered:?}"
    );
    // Order-insensitive on the pairs themselves (the renderer sorts), but the
    // COUNT and the exact pair set come from the list.
    let mut got = rendered;
    let mut want = expected.to_vec();
    got.sort();
    want.sort();
    assert_eq!(got, want, "{label}: frame differs from the shared list");
}

#[test]
fn both_icon_frames_come_from_the_one_attribute_list() {
    // The attribute NAMES this renderer and the two markup producers draw come
    // from `hikari_components::utils::icon::LUCIDE_SVG_ATTRIBUTES`. Both icon
    // branches of the empty state go through it, so this reads each RENDERED
    // `<svg>` back and compares it to the list: an attribute hand-written into
    // either branch shows up here by name, rather than only on the glyph the
    // parity fixture happens to draw.
    //
    // The list itself is the frame lucide's own `defaultAttributes` describes,
    // in lucide's order. That JS file is not vendored in this repository, so
    // this test pins what it CAN: that no Rust producer adds, drops or renames
    // a frame attribute. Stated as a limit, not as coverage.
    let names: Vec<&str> = LUCIDE_SVG_ATTRIBUTES
        .iter()
        .map(|(name, _)| *name)
        .collect();
    assert_eq!(
        names,
        vec![
            "xmlns",
            "viewBox",
            "fill",
            "stroke",
            "stroke-width",
            "stroke-linecap",
            "stroke-linejoin",
        ],
        "the lucide frame set is the contract both branches render"
    );

    // The NAMED branch: 24px at the sheet's stroke 2, inside the 32 rung.
    let named = render_icon(SurfaceIcon::Table).render_to_html();
    assert_frame(
        &named,
        &frame(24, "2", "lucide lucide-table-icon lucide-table"),
        "the named branch",
    );

    // The DEFAULT branch: Vue's `<Package size={48} stroke-width={1.5}/>`.
    let table = NodeTable::new([ComponentNode::EmptyState(EmptyStateNode {
        id: "e".to_string(),
        children: Vec::new(),
        action: None,
        title: None,
        description: None,
        icon: None,
        loading: false,
        fit: EmptyStateFit::Page,
        boxed: false,
    })]);
    let default = render_node(&table, table.get("e").unwrap()).unwrap();
    assert_frame(
        &default,
        &frame(48, "1.5", "lucide lucide-package-icon lucide-package"),
        "the default branch",
    );

    // The two branches carry the same attribute names; the size and the stroke
    // are the values that differ, so a difference anywhere else would mean a
    // second source for the names.
    // SORTED, because the two branches reach the wire differently: the named
    // branch embeds a markup string (list order) and the default branch builds
    // a `VElement` (the renderer sorts). Source order is not the property under
    // test here; the NAME SET is.
    let mut named_names: Vec<String> = svg_attributes(&named)
        .into_iter()
        .map(|(name, _)| name)
        .collect();
    let mut default_names: Vec<String> = svg_attributes(&default)
        .into_iter()
        .map(|(name, _)| name)
        .collect();
    named_names.sort();
    default_names.sort();
    assert_eq!(
        named_names, default_names,
        "both branches must carry the same attribute NAMES"
    );
}
