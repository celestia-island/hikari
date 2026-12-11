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
    FlexGap,
};
use crate::render::{
    NODE_ATTRIBUTE, NodeTable, RenderError, SURFACE_FRAME_CLASS, render_node, render_surface_frame,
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
    assert_eq!(ids, vec!["orphan", "root"], "roots come back in id order");
}
