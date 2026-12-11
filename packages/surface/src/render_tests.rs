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
fn the_default_icon_draws_vues_default_shape() {
    // The branch review round 6 found: with no `icon`, this renderer used to
    // fall through to `packages/components`'s own default -- a 48px INBOX glyph
    // with no class and no `aria-hidden` -- while Vue drew
    // `<Package size={48} stroke-width={1.5}/>`. Pinned at the unit level so the
    // parity suite is not the only thing holding it.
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

    // The GEOMETRY, not just the class and the size. Pointing the default branch
    // at another real glyph (`MdiIcon::Mail`) keeps every assertion above true
    // while drawing a different picture; only an end-to-end `--check` caught it
    // (measured in review round 10). The committed Vue fixture is the ground
    // truth for which paths the default must draw.
    let vue_default: serde_json::Value =
        serde_json::from_str(VUE_ICON_BODIES).expect("the Vue fixture is JSON");
    let vue_package = vue_default
        .get("package")
        .and_then(|value| value.as_str())
        .expect("the fixture carries `package`");
    let start = html.find("<svg").expect("the empty state renders an svg");
    let end = html.find("</svg>").expect("the svg is closed") + "</svg>".len();
    // BODY only: the frame legitimately differs between the two branches (the
    // default is 48px at stroke 1.5, a named glyph is 24px at 2), and that
    // difference is pinned by the assertions above. What must match is the set of
    // paths the glyph draws.
    assert_eq!(
        body_drawing(&html[start..end]),
        body_drawing(vue_package),
        "the default glyph must draw the PACKAGE geometry, not merely carry its class"
    );
}

/// The Vue side's own svg for every word, written by
/// `packages/vue/src/surface/iconBodies.dump.test.ts` and committed.
const VUE_ICON_BODIES: &str = include_str!("../fixtures/icon-bodies.vue.json");

/// Reduce an `<svg>` to its DRAWING: element tags and their attributes, with
/// attribute order normalized.
///
/// The FRAME is part of the drawing and is compared: its class triple,
/// `viewBox`, `fill`, `stroke`, `stroke-width`, `stroke-linecap`,
/// `stroke-linejoin`, `width`, `height` and `aria-hidden`. An earlier version
/// started at the first `>`, which silently dropped the whole opening tag: with
/// `stroke-width`, `viewBox`, `fill`, `stroke`, the size attributes and
/// `aria-hidden` all excluded, changing every one of them across all 21 words
/// stayed green (measured in review round 8). That is the round-3 lesson
/// inverted — the attributes that MATTER were the ones being truncated away —
/// and it contradicted the renderer's own claim that the 32px box and the
/// stroke are what the two sides agree on.
///
/// Attribute ORDER is the only thing legitimately different (tairitsu sorts,
/// Vue writes template order), so the raw strings cannot be compared directly.
fn drawing(svg: &str) -> String {
    // Start at the OPENING tag, not after it.
    let inner_start = svg.find("<svg").expect("an svg has an opening tag");
    let inner_end = svg.rfind("</svg>").expect("an svg has a close tag");
    let inner = &svg[inner_start..inner_end];

    let mut out = String::new();
    let mut rest = inner;
    while let Some(open) = rest.find('<') {
        let after = &rest[open + 1..];
        let Some(close) = after.find('>') else { break };
        let tag_and_attrs = &after[..close];
        // A closing tag (`</path>`, which Vue writes and tairitsu never does) is
        // not a drawing instruction; the OPEN tag already contributed.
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
            let Some(end) = value_rest.find(quote) else {
                break;
            };
            attrs.push(format!("{name}={}", &value_rest[..end]));
            cursor = value_rest[end + 1..].trim_start();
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

/// The DRAWING of one svg's contents, with the frame dropped.
///
/// Used where the two sides are expected to differ in the frame on purpose (the
/// default glyph is 48px at stroke 1.5; a named glyph is 24px at 2) but must
/// still draw the same paths.
fn body_drawing(svg: &str) -> String {
    let start = svg.find('>').expect("an svg has a tag close") + 1;
    let end = svg.rfind("</svg>").expect("an svg has a close tag");
    drawing(&format!("<svg>{}</svg>", &svg[start..end]))
}

/// Pull one word's svg out of the committed JSON without a JSON dependency
/// beyond `serde_json`, which this crate already has.
fn vue_svg(bodies: &serde_json::Value, word: &str) -> String {
    bodies
        .get(word)
        .and_then(|v| v.as_str())
        .unwrap_or_else(|| panic!("the Vue fixture has no entry for `{word}`"))
        .to_string()
}

#[test]
fn every_word_draws_the_same_picture_as_vue_not_just_the_same_class() {
    // Round 7: comparing `lucide-*` class names passed for every word in the
    // vocabulary at the time while `arrow-up` rendered a CIRCLED arrow on the
    // Rust side (`lucide_map.py`
    // redirects it to `circle-arrow-up`) and a plain one in Vue. The class was
    // identical because it is derived from the wire word, not from the module
    // that actually drew. This compares the DRAWING.
    let bodies: serde_json::Value =
        serde_json::from_str(VUE_ICON_BODIES).expect("the Vue fixture is JSON");

    let mut checked = 0;
    for icon in SurfaceIcon::ALL {
        let word = wire_word(*icon);

        let rust_html = render_icon(*icon).render_to_html();
        let rust_svg_start = rust_html.find("<svg").expect("an svg");
        let rust_svg_end = rust_html.rfind("</svg>").expect("a close") + 6;
        let rust_svg = &rust_html[rust_svg_start..rust_svg_end];

        let vue = vue_svg(&bodies, &word);
        assert_eq!(
            drawing(rust_svg),
            drawing(&vue),
            "`{word}` must draw the same picture on both sides\n  rust: {rust_svg}\n  vue : {vue}"
        );
        checked += 1;
    }
    assert_eq!(
        checked,
        bodies.as_object().expect("an object").len(),
        "every word in the contract must have a compared picture"
    );
}

/// Every attribute `drawing()` claims to compare, as (name, baseline, mutated).
///
/// THE SINGLE SOURCE OF TRUTH for the self-check below. It was a hand-written
/// subset inside the test, and a subset cannot hold "every frame attribute is
/// compared": `xmlns`, `stroke-linecap` and `stroke-linejoin` were missing, and
/// teaching `drawing()` to ignore any of those three left the test green
/// (measured in review round 10) — while `drawing()`'s own docstring named them.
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

/// The baseline svg, assembled FROM `FRAME_ATTRIBUTES` so the two cannot drift.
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
    // `drawing()` is the comparator the whole icon comparison rests on, and it
    // had nobody watching IT: slipping
    // `attrs.retain(|a| !a.starts_with("stroke-width="))` in before `attrs.sort()`
    // left 31/31 green (review round 9). The same shape as round 4 ("equal names
    // != equal shapes"), one level up: the blind spot was the comparison itself.
    //
    // The FIRST version of this test hard-coded a subset of the attributes and
    // therefore could not notice `xmlns`, `stroke-linecap` or `stroke-linejoin`
    // being dropped (review round 10). The list now comes from
    // `FRAME_ATTRIBUTES`, and the test asserts the exact number of cases so a
    // silently shortened list fails here.
    let baseline = frame_svg(&[]);
    let reduced = drawing(&baseline);
    assert!(!reduced.is_empty(), "the reducer returned nothing");
    assert_eq!(
        reduced,
        drawing(&baseline),
        "the reducer is not deterministic"
    );

    // The list itself must not shrink without this test noticing.
    assert_eq!(
        FRAME_ATTRIBUTES.len(),
        11,
        "every frame attribute `drawing()` compares must appear here"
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
    // accidentally comparing only the frame.
    let inner = baseline.replace(r#"<path d="M1 2"/>"#, r#"<path d="M3 4"/>"#);
    assert_ne!(inner, baseline, "the inner-path substitution did not apply");
    assert_ne!(drawing(&inner), reduced, "drawing() IGNORES the glyph body");
}
