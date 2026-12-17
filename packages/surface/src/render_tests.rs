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
    FilterBarMode, FilterBarNode, FlexGap, PagerNode, PaginationSize, SurfaceIcon,
};
use crate::render::{
    NODE_ATTRIBUTE, NodeTable, RenderError, SURFACE_FRAME_CLASS, render_icon, render_node,
    render_surface, render_surface_frame,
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
/// explicit rename; measured, a `#[serde(rename = "bell-ring")]`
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
    // Twelve controls in the flipped fixture render disabled: the `frozen`
    // button (the boolean convention's presence form), the `loading`
    // loadMore's own button, the table row whose `actions` is `"disabled"`,
    // and the `pager-disabled` bar's seven squares and two arrows plus its
    // sizer select. Each carries one empty-value presence attribute
    // (`disabled=""`), the same DOM value Vue's SSR writes bare; the old
    // `="disabled"` spelling is a parity diff. No other control is disabled.
    // MUT:reverting the Button family's `boolean_attr` to `="disabled"`
    // reddens the count (0 presence attributes) and the negative pin below.
    assert_eq!(
        html.matches(r#" disabled="""#).count(),
        12,
        "exactly the fixture's twelve disabled controls must carry the presence attribute: {html}"
    );
    assert!(
        !html.contains(r#"disabled="disabled""#),
        "boolean attributes are presence-form, never name=name: {html}"
    );
    // The fixture now exercises the three glyph states the old gap table kept
    // off: the drag grip, the row-actions ellipsis, and the loading ring.
    // MUT:dropping any of the three glyph renderers reds its needle here
    // (verified by the round-1 mutation lane: ring re-wrapped, grip emptied,
    // ellipsis boxed each fail parity AND this assertion).
    for needle in [
        "lucide-grip-vertical",
        "lucide-ellipsis",
        "hk-btn-ring",
        "hk-table-drag-handle",
        "hk-table-manage-cell",
    ] {
        assert!(html.contains(needle), "missing {needle}: {html}");
    }
    // The ring is the button's DIRECT child (no wrapper span); the grip is
    // directly in its handle; the ellipsis directly in its icon box.
    assert!(!html.contains("<span><svg"), "no wrapped glyph: {html}");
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

/// The popover shape is DECLARED and REFUSED, on BOTH sides.
///
/// Review round 1 found this asymmetric in the worst way: the Rust
/// renderer returned `RenderError::UnsupportedKind` while the TSX host
/// hard-coded `mode: "inline"` and never read `node.mode`, so a producer
/// shipping `popover` got an error card on one host and a silently
/// DIFFERENT page on the other. Round 3 then found the fixed refusal
/// pinned by nothing. This test asserts the Rust half; the TSX half is
/// pinned by `HkSurfaceHost.test.ts` "refuses a filterBar/popover node by
/// name" (round 6).
///
/// MUT: `if node.mode == FilterBarMode::Popover` -> `if false` leaves the
/// popover node rendering the inline bar, so this test goes red.
#[test]
fn the_popover_filter_shape_is_refused_by_name() {
    let table = NodeTable::new([ComponentNode::FilterBar(FilterBarNode {
        id: "f".into(),
        children: Vec::new(),
        action: None,
        mode: FilterBarMode::Popover,
        active_count: 1,
        label: None,
        disabled: false,
    })]);

    let error = render_surface(&table).expect_err("popover must not render");
    assert!(
        matches!(&error, RenderError::UnsupportedKind { kind, .. } if *kind == "filterBar/popover"),
        "the refusal must NAME the shape, got {error:?}"
    );
    // The inline shape still renders, so the refusal is not a blanket one.
    let inline = NodeTable::new([ComponentNode::FilterBar(FilterBarNode {
        id: "f".into(),
        children: Vec::new(),
        action: None,
        mode: FilterBarMode::Inline,
        active_count: 1,
        label: None,
        disabled: false,
    })]);
    let html = render_surface(&inline).expect("inline renders");
    assert!(html.contains("hk-filter-bar"), "{html}");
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
    // The FRAME. The DRAWING is compared by
    // `the_default_glyph_draws_the_same_picture_as_vue` below, which reads the
    // committed dump; what this test pins is the branch itself — with no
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

    // The GEOMETRY (which paths the glyph draws) is pinned one step further, in
    // `every_word_draws_the_same_picture_as_vue_not_just_the_same_class`, which
    // compares this branch's drawing against the committed Vue dump
    // (`fixtures/icon-bodies.vue.json`, entry `default`). What the assertions
    // above pin is the FRAME: the branch this test exists for is falling
    // through to `packages/components`'s own default, which is a 48px INBOX
    // glyph with no class and no `aria-hidden`.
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

/// The Vue side's own drawings, written by
/// `packages/vue/src/surface/iconBodies.dump.test.ts` and committed.
///
/// Two sections: `named` carries one `span.hk-icon.hk-icon-32` box per
/// contract word, `default` the bare 48px svg the empty state draws when the
/// wire word is absent. Both are compared; see the two tests below.
///
/// Kept equal to what Vue draws by `scripts/sync-icon-bodies.py --check`, which
/// renders by TWO independent routes — that dump test, and a probe the script
/// writes and deletes — and requires them to agree before comparing either to
/// this file. A dump test that reads the fixture back instead of drawing it
/// looks perfectly in sync to itself, so one route cannot certify anything.
/// MUT:icon-dump-readback
///
/// What that does NOT cover: a coordinated edit of BOTH the dump test and the
/// script. The probe's source lives in the script, so rewriting it to read this
/// file makes both routes agree on a forgery — the trust root is ultimately the
/// script's own bytes, and both routes also share one HkIcon / lucide
/// installation. Those are edits to the GATE, visible in a diff; they are
/// review's job, not a property this gate can test for itself.
const VUE_ICON_BODIES: &str = include_str!("../fixtures/icon-bodies.vue.json");

/// One svg's DRAWING: every element tag with its attributes, attribute order
/// normalized, closing tags dropped.
///
/// The FRAME is part of the drawing and is compared. A reducer that starts at
/// the first `>` instead of at `<svg` drops the whole opening tag, and then
/// the stroke, the viewBox, the fill, the size attributes and `aria-hidden` are
/// all outside the comparison -- the attributes that matter become the ones
/// truncated away. `the_comparator_refuses_to_ignore_a_frame_attribute` is what
/// holds this: it substitutes each of them in turn and requires a difference.
///
/// Attribute order is not part of the comparison: tairitsu sorts the attributes
/// it builds and Vue writes them in template order, so the reducer sorts each
/// element's attributes before joining them. Everything else about the two
/// spellings is compared as-is. MUT:icon-drawing-drops-frame
///
/// # A limit, stated rather than implied: this is FLAT
///
/// The reducer walks the elements in document order and drops the tree, so it
/// cannot tell `<g><path/></g>` from `<g></g><path/>` — same tags, same
/// attributes, same sequence, different structure. That is safe for what it
/// compares today because lucide emits no grouping elements at all (the packed
/// archive carries only `path` / `circle` / `rect` / `line` / `polyline` and
/// friends, never a `<g>`); it would stop being safe the moment a glyph drew
/// with a transform on a group. The day that happens this reducer needs a
/// nesting-aware walk, not a patch to its string form.
fn drawing(svg: &str) -> String {
    // Start at the OPENING tag, not after it.
    let start = svg.find("<svg").expect("an svg has an opening tag");
    let end = svg.rfind("</svg>").expect("an svg has a close tag");
    let inner = &svg[start..end];

    let mut out = String::new();
    let mut rest = inner;
    while let Some(open) = rest.find('<') {
        let after = &rest[open + 1..];
        let Some(close) = after.find('>') else { break };
        let tag_and_attrs = &after[..close];
        // A closing tag (`</path>`, which Vue writes and tairitsu does not)
        // is not a drawing instruction; the OPEN tag already contributed.
        if tag_and_attrs.trim_start().starts_with('/') {
            rest = &after[close + 1..];
            continue;
        }
        let tag = tag_and_attrs
            .split_whitespace()
            .next()
            .unwrap_or("")
            .trim_end_matches('/');
        let mut attrs: Vec<String> = Vec::new();
        let mut cursor = tag_and_attrs[tag.len()..].trim_start();
        while let Some(eq) = cursor.find('=') {
            let name = cursor[..eq].trim().to_string();
            let after_eq = cursor[eq + 1..].trim_start();
            let Some(quote) = after_eq.chars().next() else {
                break;
            };
            if quote != '"' && quote != '\'' {
                break;
            }
            let value_rest = &after_eq[1..];
            let Some(value_end) = value_rest.find(quote) else {
                break;
            };
            attrs.push(format!("{name}={}", &value_rest[..value_end]));
            cursor = value_rest[value_end + 1..].trim_start();
        }
        attrs.sort();
        out.push_str(tag);
        out.push('|');
        out.push_str(&attrs.join("|"));
        out.push('\n');
        rest = &after[close + 1..];
    }
    out
}

/// Pull one entry out of the committed dump, by section and name.
fn vue_entry<'a>(bodies: &'a serde_json::Value, section: &str, name: &str) -> &'a str {
    bodies
        .get(section)
        .and_then(|section| section.get(name))
        .and_then(|value| value.as_str())
        .unwrap_or_else(|| panic!("the Vue fixture has no `{section}.{name}` entry"))
}

/// The BOX a named glyph sits in, as the renderer draws it.
///
/// The rung class is what owns the pixel size -- `.hk-icon-32` is
/// `width: 2rem` in the sheet, and `.hk-icon svg` fills it -- so the class is
/// the box, and the svg's own `width="24"` is lucide's viewBox rather than the
/// visible size. MUT:icon-box-rung
fn box_drawing(html: &str) -> String {
    let start = html.find("<span").expect("the named branch renders a span");
    let span_end = html.rfind("</span>").expect("the span is closed");
    let open_end = html[start..].find('>').expect("the span has an open tag") + start + 1;
    let opening = &html[start..open_end - 1];
    let class = opening
        .split("class=\"")
        .nth(1)
        .and_then(|rest| rest.split('"').next())
        .unwrap_or_else(|| panic!("the icon box carries no class: {html}"));
    // No host element of our own between the rung and the glyph: the span's
    // content starts AT the svg and ends at its close tag, and carries one svg
    // opening tag. That is the property that keeps the two sides' descendant
    // paths aligned -- a wrapper added here would paint nothing and shift every
    // path below it -- so it is asserted rather than assumed.
    let inner = &html[open_end..span_end];
    assert!(
        inner.starts_with("<svg") && inner.ends_with("</svg>"),
        "the icon box must hold the svg and nothing else: {html}"
    );
    assert_eq!(
        inner.matches("<svg").count(),
        1,
        "the icon box must hold exactly one svg: {html}"
    );
    format!("span[{class}]")
}

/// The empty state's DEFAULT glyph, as the renderer draws it.
fn rust_default_glyph() -> String {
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
    render_node(&table, table.get("e").unwrap()).unwrap()
}

#[test]
fn every_word_draws_the_same_picture_as_vue_not_just_the_same_class() {
    // The defect this test exists for: a word's `lucide-*` class triple is
    // derived from the WIRE WORD, not from the module that actually drew it, so
    // two renderers can agree on every class and draw different shapes.
    //
    // # The motivating case is no longer in the vocabulary
    //
    // `arrow-up` was exactly that: `scripts/icons/lucide_map.py` redirected it
    // to `circle-arrow-up`, so Rust drew a circled arrow under the
    // `lucide-arrow-up` class while Vue drew lucide's plain one. It was removed
    // from `SurfaceIcon` in the contract slice precisely because of this, and
    // today all 21 remaining words map to themselves in that table. So no word
    // in the shipped catalogue exercises the defect RIGHT NOW — the comparison
    // is insurance, not a live catch.
    //
    // What keeps it honest is `MUT:icon-bell-forgery`, which reintroduces the
    // defect synthetically (redirect `bell`, repack, hand-edit the fixture to
    // match) and is the reason the freshness gate below renders by two routes.
    // A reader should not mistake a green run here for "the redirect class of
    // bug is impossible"; it means no redirect is currently in the catalogue,
    // and the next one to be added would red this test.
    //
    // `SurfaceIcon::ALL` is the walk. The fixture's word set is pinned to it in
    // both directions, so a word deleted from the vocabulary
    // (MUT:icon-rust-vocabulary-deletes-a-word) leaves an entry the fixture
    // cannot explain, and a word the fixture never dumped
    // (MUT:icon-fixture-drops-a-word) is a red. Entry CONTENTS are compared
    // below, one word at a time, so a same-length substitution
    // (MUT:icon-fixture-substitutes-an-entry) is caught too.
    let bodies: serde_json::Value =
        serde_json::from_str(VUE_ICON_BODIES).expect("the Vue fixture is JSON");

    let named = bodies
        .get("named")
        .and_then(|value| value.as_object())
        .expect("the Vue fixture carries a named section");
    let mut dumped: Vec<String> = named.keys().cloned().collect();
    dumped.sort();
    let mut vocabulary: Vec<String> = SurfaceIcon::ALL
        .iter()
        .map(|icon| wire_word(*icon))
        .collect();
    vocabulary.sort();
    assert_eq!(
        dumped, vocabulary,
        "the fixture must dump exactly the contract's words: a missing entry leaves a word \
         un-compared, and an extra one means the fixture was written against another vocabulary"
    );

    let mut checked = 0;
    for icon in SurfaceIcon::ALL {
        let word = wire_word(*icon);
        let rust = render_icon(*icon).render_to_html();
        let vue = vue_entry(&bodies, "named", &word);

        // The BOX first: the rung class owns the pixels, so a word that moved
        // from the 32 rung to another one would draw the same svg at a
        // different size (MUT:icon-box-rung), and the svg's own size attribute
        // is part of the drawing compared next (MUT:icon-named-svg-size).
        assert_eq!(
            box_drawing(&rust),
            box_drawing(vue),
            "`{word}` must sit in the same BOX on both sides\n  rust: {rust}\n  vue : {vue}"
        );
        assert_eq!(
            drawing(&rust),
            drawing(vue),
            "`{word}` must draw the same picture on both sides\n  rust: {rust}\n  vue : {vue}"
        );
        checked += 1;
    }
    // `checked == named.len()` would be a tautology: the set equality above
    // already forces the two key sets to match, so the loop visits every entry
    // by construction.
    //
    // The literal below is DEFENCE IN DEPTH, not the primary pin. A sliced
    // `SurfaceIcon::ALL` would already red
    // `every_word_draws_the_glyph_its_wire_name_names` (:481, over the same
    // iterator), which bites first; this one repeats the number so this test does
    // not depend on a neighbour to notice that its own walk shrank. Being a
    // literal, it needs an edit when the vocabulary changes — that is the cost,
    // and it is the point.
    assert_eq!(checked, 21, "every word in the contract must be walked");
}

#[test]
fn the_default_glyph_draws_the_same_picture_as_vue() {
    // The SECOND branch, and the reason the fixture carries a default section
    // at all. The named glyphs are all 24px at stroke 2 inside an `hk-icon-32`
    // box; the empty state's default is a bare 48px svg at stroke 1.5 with no
    // box of its own, so a fixture holding only the named entries would leave
    // this drawing un-compared.
    // MUT:icon-default-branch-size
    let bodies: serde_json::Value =
        serde_json::from_str(VUE_ICON_BODIES).expect("the Vue fixture is JSON");
    let vue = vue_entry(&bodies, "default", "svg");
    let rust = rust_default_glyph();
    let start = rust
        .find("<svg")
        .expect("the default branch renders an svg");
    let end = rust.rfind("</svg>").expect("the svg is closed") + "</svg>".len();
    assert_eq!(
        drawing(&rust[start..end]),
        drawing(vue),
        "the default glyph must draw the same picture on both sides\n  rust: {}\n  vue : {vue}",
        &rust[start..end]
    );
}

/// Every frame attribute the comparator must NOT ignore, as
/// (name, baseline, mutated).
///
/// THE LIST THE SELF-CHECK BELOW WALKS. It is a data table rather than a set of
/// hand-written cases because a hand-written subset cannot hold "every frame
/// attribute is compared": whatever the subset leaves out is what the
/// comparator could then be taught to ignore with nothing noticing. The
/// self-check pins this table's length, so shrinking it fails there.
/// MUT:icon-frame-attributes-subset
const FRAME_ATTRIBUTES: &[(&str, &str, &str)] = &[
    (
        "xmlns",
        "http://www.w3.org/2000/svg",
        "http://example.invalid/ns",
    ),
    ("width", "24", "16"),
    ("height", "24", "16"),
    ("viewBox", "0 0 24 24", "0 0 48 48"),
    ("fill", "none", "currentColor"),
    ("stroke", "currentColor", "red"),
    ("stroke-width", "2", "9"),
    ("stroke-linecap", "round", "square"),
    ("stroke-linejoin", "round", "bevel"),
    (
        "class",
        "lucide lucide-bell-icon lucide-bell",
        "lucide lucide-tag-icon lucide-tag",
    ),
    ("aria-hidden", "true", "false"),
];

/// A baseline svg assembled FROM `FRAME_ATTRIBUTES`, so the table and the
/// sample cannot drift.
fn frame_svg(overrides: &[(&str, &str)]) -> String {
    let mut attrs = String::new();
    for (name, baseline, _) in FRAME_ATTRIBUTES {
        let value = overrides
            .iter()
            .find(|(n, _)| n == name)
            .map(|(_, v)| *v)
            .unwrap_or(*baseline);
        attrs.push_str(&format!(" {name}=\"{value}\" "));
    }
    format!("<svg{attrs}><path d=\"M1 2\"/></svg>")
}

#[test]
fn the_comparator_refuses_to_ignore_a_frame_attribute() {
    // The comparator is what the whole icon comparison rests on, and nothing was
    // watching IT: skipping the opening tag (MUT:icon-drawing-drops-frame) left
    // every word green, because the two renderers agree about the body either
    // way. A filter that drops one attribute from the reduction
    // (MUT:icon-comparator-ignores-stroke-width) has the same shape. So the
    // comparator gets its own controls.
    let baseline = frame_svg(&[]);
    let reduced = drawing(&baseline);
    assert!(!reduced.is_empty(), "the reducer returned nothing");
    assert_eq!(
        reduced,
        drawing(&baseline),
        "the reducer is not deterministic"
    );

    // The table itself must not shrink without this test noticing.
    assert_eq!(
        FRAME_ATTRIBUTES.len(),
        11,
        "every frame attribute the comparator claims to compare must appear here"
    );

    for (name, baseline_value, mutated_value) in FRAME_ATTRIBUTES {
        assert_ne!(
            baseline_value, mutated_value,
            "the {name} case does not actually change anything"
        );
        let mutated = frame_svg(&[(name, mutated_value)]);
        assert_ne!(mutated, baseline, "the {name} substitution did not apply");
        assert_ne!(
            drawing(&mutated),
            reduced,
            "drawing() IGNORES {name}: svgs differing only there reduce equal"
        );
    }

    // A difference BELOW the frame must still be visible, so the reducer is not
    // comparing only the frame.
    let inner = baseline.replace("<path d=\"M1 2\"/>", "<path d=\"M3 4\"/>");
    assert_ne!(inner, baseline, "the inner-path substitution did not apply");
    assert_ne!(drawing(&inner), reduced, "drawing() IGNORES the glyph body");
}

#[test]
fn the_pager_renders_its_bar_with_the_active_square() {
    // MUT:pager-render-arm-dropped — deleting the `pager` arm makes
    // render_node refuse the kind and this first expectation fails.
    let table = NodeTable::new([ComponentNode::Pager(PagerNode {
        id: "pages".into(),
        children: Vec::new(),
        action: None,
        page: 5,
        page_count: 20,
        total: Some(97),
        page_size: Some(5),
        disabled: false,
        size: PaginationSize::Medium,
        show_total: true,
        show_sizer: false,
        siblings: 1,
    })]);

    let html = render_surface(&table).expect("the pager renders");
    for needle in [
        // The seat rides the bar's own root.
        "data-surface-node=\"pages\"",
        "class=\"hk-pagination hk-pagination-md\"",
        "aria-label=\"Pagination\"",
        // The active square is the current page, marked for AT.
        "aria-current=\"page\"",
        ">5<",
        // A long run collapses: both ellipsis marks and the last anchor.
        "hk-pagination-ellipsis",
        ">20<",
        // The read-out the fixture's flags asked for.
        "hk-pagination-total",
        "21–25 of 97",
        // The lucide chevrons through the primitive's own helpers.
        "lucide-chevron-left",
        "lucide-chevron-right",
    ] {
        assert!(html.contains(needle), "missing {needle}: {html}");
    }
    // The sizer was not asked for.
    assert!(!html.contains("hk-pagination-size-select"), "{html}");
}

#[test]
fn the_pager_disabled_refuses_every_control() {
    let table = NodeTable::new([ComponentNode::Pager(PagerNode {
        id: "pages".into(),
        children: Vec::new(),
        action: None,
        page: 3,
        page_count: 5,
        total: None,
        page_size: None,
        disabled: true,
        size: PaginationSize::Medium,
        show_total: false,
        show_sizer: true,
        siblings: 1,
    })]);

    let html = render_surface(&table).expect("the pager renders");
    // Every button and the sizer carry the presence-form disabled.
    assert!(
        !html.contains("aria-label=\"Previous page\" type=\"button\""),
        "{html}"
    );
    assert!(
        !html.contains("aria-label=\"Next page\" type=\"button\""),
        "{html}"
    );
    assert!(
        !html.contains("aria-current=\"page\" type=\"button\""),
        "{html}"
    );
    assert!(
        html.contains("<select disabled=\"\" class=\"hk-pagination-size-select\">"),
        "{html}"
    );
}

#[test]
fn the_pager_size_rung_follows_the_wire_word() {
    let table = NodeTable::new([ComponentNode::Pager(PagerNode {
        id: "pages".into(),
        children: Vec::new(),
        action: None,
        page: 1,
        page_count: 3,
        total: None,
        page_size: None,
        disabled: false,
        size: PaginationSize::Small,
        show_total: false,
        show_sizer: false,
        siblings: 1,
    })]);

    let html = render_surface(&table).expect("the pager renders");
    assert!(
        html.contains("class=\"hk-pagination hk-pagination-sm\""),
        "{html}"
    );
}
