//! Known-answer vectors for the surface contract.
//!
//! The pins here are the contract's teeth: wire discriminants, the closed
//! kind set, the pointer rules and the revision constant. The cross-language
//! test additionally reads the *generated* TypeScript and checks the same
//! field names and discriminants appear there, so a Rust edit that forgets to
//! regenerate (or a generator quirk that drops a tag) fails here rather than
//! in a host.

use serde_json::{Value, json};

#[cfg(feature = "ts")]
use super::view::ComponentNodeView;
use super::*;

/// The screen the demo producer builds: a header card holding a title, two
/// KPIs in a row, a trend chart, a tag row and two action buttons.
fn demo_screen() -> Value {
    json!({
        "type": "openSurface",
        "surfaceId": "surface-demo",
        "catalogRevision": CATALOG_REVISION,
        "components": [
            {
                "kind": "column",
                "id": "root",
                "gap": "gap4",
                "align": "stretch",
                "children": ["header", "kpis", "chart", "tags", "roster", "filters", "tail", "empty", "actions", "pages"]
            },
            {
                "kind": "card",
                "id": "header",
                "title": "Plant overview",
                "padded": true,
                "children": []
            },
            {
                "kind": "row",
                "id": "kpis",
                "gap": "gap3",
                "wrap": "wrapReverse",
                "align": "center",
                "children": ["inlet", "outlet"]
            },
            {
                "kind": "statCard",
                "id": "inlet",
                "label": "Inlet",
                "value": "12.5",
                "tone": "success",
                "hint": "°C",
                "unit": "°C",
                "pct": 62.5,
                "children": []
            },
            {
                "kind": "statCard",
                "id": "outlet",
                "label": "Outlet",
                "value": "8.1",
                "tone": "muted",
                "children": []
            },
            {
                "kind": "trendChart",
                "id": "chart",
                "pens": [{
                    "label": "Inlet",
                    "data": [{"time": 1.0, "value": 12.5}, {"time": 2.0, "value": 12.9}],
                    "thresholds": {"hh": 30.0, "h": 25.0, "l": 5.0, "ll": 0.0}
                }],
                "height": "240px",
                "timeWindowMs": 300000.0,
                "showThresholds": true,
                "children": []
            },
            {
                "kind": "tag",
                "id": "status",
                "label": "Online",
                "variant": "success",
                "children": []
            },
            {
                "kind": "table",
                "id": "roster",
                "caption": "Channels",
                "size": "medium",
                "bordered": false,
                "striped": true,
                "hover": true,
                "sortable": true,
                "stickyHeader": true,
                "selectable": true,
                "draggable": false,
                "manageable": false,
                "columns": [
                    {
                        "key": "name",
                        "title": "Name",
                        "width": "160px",
                        "sortable": true,
                        "sticky": "start",
                        "singleLine": false
                    },
                    {
                        "key": "value",
                        "title": "Value",
                        "sortable": false,
                        "align": "right",
                        "singleLine": false
                    }
                ],
                "rows": [
                    {"key": "c-1", "cells": ["Inlet", "12.5"], "actions": "on"},
                    {"key": "c-2", "cells": ["Outlet", "8.1"], "actions": "disabled"}
                ],
                "action": {
                    "event": "sort_roster",
                    "context": {"column": "/roster/sortColumn"}
                },
                "children": []
            },
            {
                "kind": "filterBar",
                "id": "filters",
                "mode": "inline",
                "activeCount": 1,
                "label": "Channel filters",
                "disabled": false,
                "action": {"event": "reset_filters", "context": {}},
                "children": ["filter"]
            },
            {
                "kind": "loadMore",
                "id": "tail",
                "state": "idle",
                "shown": 2,
                "total": 19,
                "action": {"event": "load_more", "context": {}},
                "children": []
            },
            {
                "kind": "pager",
                "id": "pages",
                "page": 5,
                "pageCount": 20,
                "total": 97,
                "pageSize": 5,
                "disabled": false,
                "size": "medium",
                "showTotal": true,
                "showSizer": false,
                "siblings": 1,
                "action": {"event": "go_to_page", "context": {}},
                "children": []
            },
            {
                "kind": "divider",
                "id": "rule",
                "children": []
            },
            {
                "kind": "emptyState",
                "id": "empty",
                "title": "No channel selected",
                "description": "Pick one to see its trend.",
                "loading": false,
                "fit": "page",
                "boxed": false,
                "action": {"event": "pick_channel", "context": {}},
                "children": []
            },
            {
                "kind": "button",
                "id": "filter",
                "label": "Filter channel",
                "variant": "primary",
                "disabled": false,
                "action": {
                    "event": "filter_channel",
                    "context": {"channel": "/selected/channel"}
                },
                "children": []
            },
            {
                "kind": "button",
                "id": "reset",
                "label": "Reset",
                "variant": "outline",
                "disabled": false,
                "action": {"event": "reset", "context": {}},
                "children": []
            }
        ],
        "data": {
            "selected": {"channel": "inlet"},
            "temps": {"inlet": [12.5, 12.9], "outlet": [8.1, 8.0]},
            "roster": {"sortColumn": "name"}
        }
    })
}

// ---------------------------------------------------------------------------
// serde goldens
// ---------------------------------------------------------------------------

#[test]
fn golden_open_surface_round_trips_every_kind() {
    let raw = demo_screen();
    let message: SurfaceMessage = serde_json::from_value(raw.clone()).expect("demo screen decodes");

    let SurfaceMessage::OpenSurface {
        surface_id,
        catalog_revision,
        components,
        ..
    } = &message
    else {
        panic!("wrong variant: {message:?}");
    };
    assert_eq!(surface_id.as_str(), "surface-demo");
    assert_eq!(catalog_revision, CATALOG_REVISION);

    // Every catalog kind appears in the demo screen (buttons twice: one per
    // action the screen offers).
    let mut kinds: Vec<&str> = components.iter().map(ComponentNode::kind).collect();
    kinds.sort_unstable();
    kinds.dedup();
    let mut expected = COMPONENT_KINDS.to_vec();
    expected.sort_unstable();
    assert_eq!(
        kinds, expected,
        "the demo screen must exercise the whole catalog"
    );

    // Re-encoding reproduces the same object (defaults are already explicit,
    // so nothing is dropped and nothing unexpected appears).
    let encoded = serde_json::to_value(&message).unwrap();
    assert_eq!(
        encoded, raw,
        "openSurface must survive a round trip verbatim"
    );
}

#[test]
fn golden_patch_data_round_trips() {
    let raw = json!({
        "type": "patchData",
        "surfaceId": "surface-demo",
        "set": {
            "/temps/inlet/0": 12.7,
            "/status": "ok"
        },
        "removals": ["/temps/outlet"]
    });
    let message: SurfaceMessage = serde_json::from_value(raw.clone()).expect("patchData decodes");
    let SurfaceMessage::PatchData {
        surface_id,
        set,
        removals: _,
    } = &message
    else {
        panic!("wrong variant: {message:?}");
    };
    assert_eq!(surface_id.as_str(), "surface-demo");
    assert_eq!(set.len(), 2);
    assert_eq!(
        set.get(&DataRef::parse("/temps/inlet/0").unwrap()),
        Some(&json!(12.7))
    );
    // `BTreeMap` orders pointers, so re-encoding is stable and lossless.
    let encoded = serde_json::to_value(&message).unwrap();
    assert_eq!(encoded, raw, "patchData must survive a round trip verbatim");
}

#[test]
fn golden_patch_components_and_close_round_trip() {
    let patch = json!({
        "type": "patchComponents",
        "surfaceId": "surface-demo",
        "upserts": [{
            "kind": "statCard",
            "id": "inlet",
            "label": "Inlet",
            "value": "12.7",
            "tone": "warning",
            "children": []
        }],
        "removals": ["rule"]
    });
    let message: SurfaceMessage = serde_json::from_value(patch.clone()).unwrap();
    assert_eq!(serde_json::to_value(&message).unwrap(), patch);

    let close = json!({"type": "closeSurface", "surfaceId": "surface-demo"});
    let message: SurfaceMessage = serde_json::from_value(close.clone()).unwrap();
    assert_eq!(message.type_name(), "closeSurface");
    assert_eq!(serde_json::to_value(&message).unwrap(), close);
}

#[test]
fn unknown_kind_is_a_decode_error() {
    let raw = json!({
        "type": "openSurface",
        "surfaceId": "s",
        "catalogRevision": CATALOG_REVISION,
        "components": [{"kind": "webview", "id": "evil", "children": []}],
        "data": {}
    });
    let error = serde_json::from_value::<SurfaceMessage>(raw).unwrap_err();
    let text = error.to_string();
    assert!(
        text.contains("webview"),
        "the error must name the rejected kind, got: {text}"
    );
}

#[test]
fn unknown_message_type_is_a_decode_error() {
    let raw = json!({"type": "replaceSurface", "surfaceId": "s"});
    let error = serde_json::from_value::<SurfaceMessage>(raw).unwrap_err();
    assert!(
        error.to_string().contains("replaceSurface"),
        "the error must name the rejected type, got: {error}"
    );
}

#[test]
fn unknown_field_of_a_known_kind_is_tolerated() {
    // Deliberate: the props whitelist is held by the revision handshake, not
    // by `deny_unknown_fields` (which cannot combine with the internal tag).
    let raw = json!({
        "kind": "tag",
        "id": "t",
        "label": "x",
        "variant": "info",
        "onclick": "alert(1)",
        "children": []
    });
    let node: ComponentNode = serde_json::from_value(raw).expect("extra fields are ignored");
    assert_eq!(node.kind(), "tag");
}

#[test]
fn defaults_apply_when_optional_fields_are_absent() {
    let raw = json!({"kind": "row", "id": "r"});
    let ComponentNode::Row(row) = serde_json::from_value(raw).unwrap() else {
        panic!("expected a row");
    };
    assert_eq!(row.gap, FlexGap::None);
    assert_eq!(row.align, Align::Start);
    assert_eq!(row.wrap, Wrap::NoWrap, "rows keep one line by default");
    assert!(row.children.is_empty());
    assert!(row.action.is_none());

    let raw = json!({"kind": "card", "id": "c"});
    let ComponentNode::Card(card) = serde_json::from_value(raw).unwrap() else {
        panic!("expected a card");
    };
    assert!(card.padded, "cards pad their body by default");

    // The view twin must agree on that same default: a host built on the
    // view shape (the generated TypeScript) and a Rust consumer of the wire
    // shape must not read a different `padded` for the same node (M-C1).
    let view: view::CardNodeView =
        serde_json::from_value(json!({"id": "c", "children": [], "title": null}))
            .expect("the view twin decodes a node without `padded`");
    assert!(
        view.padded,
        "CardNodeView must default `padded` to true, like CardNode"
    );

    let raw = json!({"kind": "trendChart", "id": "t"});
    let ComponentNode::TrendChart(chart) = serde_json::from_value(raw).unwrap() else {
        panic!("expected a trend chart");
    };
    assert_eq!(chart.height, "240px");
    assert_eq!(chart.time_window_ms, 300_000.0);
    assert!(chart.show_thresholds);
}

// ---------------------------------------------------------------------------
// Wire vocabulary pins
// ---------------------------------------------------------------------------

#[test]
fn discriminants_are_camel_case_on_the_wire() {
    let open: Value = serde_json::to_value(SurfaceMessage::CloseSurface {
        surface_id: SurfaceId::new("s"),
    })
    .unwrap();
    assert_eq!(open["type"], json!("closeSurface"));
    assert_eq!(open["surfaceId"], json!("s"));

    let node = ComponentNode::StatCard(StatCardNode {
        id: "k".into(),
        children: Vec::new(),
        action: None,
        label: "l".into(),
        value: "v".into(),
        tone: StatTone::Warning,
        hint: None,
        unit: Some("%".into()),
        pct: Some(1.5),
    });
    let encoded = serde_json::to_value(&node).unwrap();
    assert_eq!(encoded["kind"], json!("statCard"));
    assert_eq!(encoded["tone"], json!("warning"));
    assert_eq!(encoded["unit"], json!("%"));
    assert!(
        encoded.get("hint").is_none(),
        "absent options are not serialized"
    );
    assert_eq!(encoded["pct"], json!(1.5));

    // Every variant's tag is the published name.
    let open = SurfaceMessage::OpenSurface {
        surface_id: SurfaceId::new("s"),
        catalog_revision: CATALOG_REVISION.to_string(),
        components: Vec::new(),
        data: json!({}),
    };
    assert_eq!(open.type_name(), "openSurface");
    assert_eq!(SURFACE_MESSAGE_TYPES.len(), 4);

    // Per-kind: build one minimal node of each kind, serialize it, and check
    // the wire discriminant against the literal list *and* the accessor.
    let nodes = one_node_per_kind();
    assert_eq!(nodes.len(), COMPONENT_KINDS.len());
    for (node, expected) in nodes.iter().zip(COMPONENT_KINDS) {
        assert_eq!(
            node.kind(),
            *expected,
            "the accessor must agree with the list"
        );
        let encoded = serde_json::to_value(node).unwrap();
        assert_eq!(
            encoded["kind"],
            json!(expected),
            "the serde tag must agree with the catalog list"
        );
    }
    // The catalog list is exactly the set the constructors produce — a kind
    // added to the enum without a constructor (or vice versa) is a failure.
    let mut derived: Vec<&str> = nodes.iter().map(ComponentNode::kind).collect();
    derived.sort_unstable();
    let mut listed: Vec<&str> = COMPONENT_KINDS.to_vec();
    listed.sort_unstable();
    assert_eq!(derived, listed);
}

/// One minimal node per catalog kind, in the same order as
/// [`COMPONENT_KINDS`]. Built by hand, not decoded, so the constructors and
/// the wire form are pinned together.
fn one_node_per_kind() -> Vec<ComponentNode> {
    let tail = || (Vec::new(), None);
    let (children, action) = tail();
    vec![
        ComponentNode::Card(CardNode {
            id: "c".into(),
            children: children.clone(),
            action: action.clone(),
            title: None,
            padded: true,
        }),
        ComponentNode::Row(RowNode {
            id: "r".into(),
            children: children.clone(),
            action: action.clone(),
            gap: FlexGap::None,
            wrap: Wrap::NoWrap,
            align: Align::Start,
        }),
        ComponentNode::Column(ColumnNode {
            id: "col".into(),
            children: children.clone(),
            action: action.clone(),
            gap: FlexGap::None,
            align: Align::Start,
        }),
        ComponentNode::StatCard(StatCardNode {
            id: "s".into(),
            children: children.clone(),
            action: action.clone(),
            label: String::new(),
            value: String::new(),
            tone: StatTone::Muted,
            hint: None,
            unit: None,
            pct: None,
        }),
        ComponentNode::TrendChart(TrendChartNode {
            id: "t".into(),
            children: children.clone(),
            action: action.clone(),
            pens: Vec::new(),
            height: "240px".into(),
            time_window_ms: 300_000.0,
            show_thresholds: true,
        }),
        ComponentNode::Button(ButtonNode {
            id: "b".into(),
            children: children.clone(),
            action: action.clone(),
            label: String::new(),
            variant: ButtonVariant::Primary,
            disabled: false,
        }),
        ComponentNode::Tag(TagNode {
            id: "g".into(),
            children: children.clone(),
            action: action.clone(),
            label: String::new(),
            variant: TagVariant::Default,
        }),
        ComponentNode::Divider(DividerNode {
            id: "d".into(),
            children: children.clone(),
            action: action.clone(),
        }),
        ComponentNode::EmptyState(EmptyStateNode {
            id: "e".into(),
            children: children.clone(),
            action: action.clone(),
            title: None,
            description: None,
            icon: None,
            loading: false,
            fit: EmptyStateFit::Page,
            boxed: false,
        }),
        ComponentNode::Table(TableNode {
            id: "tbl".into(),
            children,
            action,
            columns: Vec::new(),
            rows: Vec::new(),
            caption: None,
            size: TableSize::Medium,
            bordered: false,
            striped: false,
            hover: false,
            sortable: false,
            sticky_header: false,
            selectable: false,
            draggable: false,
            copy_cells: None,
            manageable: false,
            empty_text: None,
        }),
        ComponentNode::FilterBar(FilterBarNode {
            id: "filters".into(),
            children: Vec::new(),
            action: None,
            mode: FilterBarMode::Inline,
            active_count: 0,
            label: None,
            disabled: false,
        }),
        ComponentNode::LoadMore(LoadMoreNode {
            id: "tail".into(),
            children: Vec::new(),
            action: None,
            state: LoadMoreState::Idle,
            shown: None,
            total: None,
        }),
        ComponentNode::Pager(PagerNode {
            id: "pager".into(),
            children: Vec::new(),
            action: None,
            page: 5,
            page_count: 20,
            total: None,
            page_size: None,
            disabled: false,
            size: PaginationSize::Medium,
            show_total: false,
            show_sizer: false,
            siblings: 1,
        }),
    ]
}

#[test]
fn catalog_revision_is_version_derived() {
    assert_eq!(
        CATALOG_REVISION,
        format!("hikari-surface@{}", env!("CARGO_PKG_VERSION"))
    );
    assert!(CATALOG_REVISION.starts_with("hikari-surface@"));
    let (_, version) = CATALOG_REVISION.split_once('@').unwrap();
    let parts: Vec<&str> = version.split('.').collect();
    assert_eq!(
        parts.len(),
        3,
        "revision must carry a three-part version: {version}"
    );
    assert!(parts.iter().all(|part| part.parse::<u64>().is_ok()));
}

/// Write the revision handshake source — the TypeScript twin of
/// [`CATALOG_REVISION`].
///
/// `CATALOG_REVISION` is a `concat!` of the crate version, so no ts-rs
/// attribute can emit it: it is a value, not a type. A host that renders a
/// surface still has to know which revision it speaks, and a web host holds the
/// npm package rather than the crate — so the constant ships as one generated
/// line next to the bindings, and the barrel re-exports it as a value.
///
/// The detection does NOT come from this writer. It regenerates the file, so a
/// stale copy is repaired on disk — but the assertion below reads the committed
/// content through `include_str!`, frozen at compile time, so a run that first
/// rewrites the file and then compares still sees the stale bytes and fails.
/// (Observed 2026-12-07: the writer reported ok immediately before the
/// mismatched assertion failed.) The `export_bindings_` prefix still matters —
/// the checks workflow filters on it to make the regeneration happen at all —
/// but it is the contract test, not a subsequent `git diff`, that catches drift.
///
/// The root is anchored on the crate's own manifest directory, two levels above
/// it — the same base the ts-rs export tests use for their `export_to` paths,
/// so both land in one `packages/vue/src/generated/`. The contents are a crate
/// constant rather than an environment read, which is what keeps this file
/// identical no matter which of the two anchors a run resolves.
///
/// The committed revision source says the same thing as the constant.
///
/// Read with `include_str!` for the same reason as the bindings above: the
/// export test in this process rewrites the file, and a concurrent open could
/// see it truncated mid-write. Freezing it at compile time also makes the pin
/// *bite* — the embedded text is the pre-regeneration file, so editing
/// `CATALOG_REVISION` (or the packaging version) without committing the
/// regenerated file fails here.
#[cfg(feature = "ts")]
#[test]
fn export_bindings_catalog_revision() {
    const PATH: &str = "packages/vue/src/generated/CatalogRevision.ts";
    let declaration = format!("export const SURFACE_CATALOG_REVISION = \"{CATALOG_REVISION}\";\n");

    let workspace_root = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../..")
        .canonicalize()
        .expect("the crate lives two levels below the workspace root");
    let path = std::path::absolute(workspace_root.join(PATH))
        .unwrap_or_else(|error| panic!("{PATH} cannot be resolved: {error}"));

    // Idempotent: an identical file is left untouched, so a no-op
    // regeneration does not churn the mtime of a tracked file.
    if std::fs::read(&path).ok().as_deref() != Some(declaration.as_bytes()) {
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent)
                .unwrap_or_else(|error| panic!("{} cannot be created: {error}", parent.display()));
        }
        std::fs::write(&path, &declaration)
            .unwrap_or_else(|error| panic!("{} cannot be written: {error}", path.display()));
    }
}

#[cfg(feature = "ts")]
#[test]
fn generated_catalog_revision_matches_the_constant() {
    const COMMITTED: &str = include_str!("../../vue/src/generated/CatalogRevision.ts");
    assert_eq!(
        COMMITTED,
        format!("export const SURFACE_CATALOG_REVISION = \"{CATALOG_REVISION}\";\n"),
        "packages/vue/src/generated/CatalogRevision.ts must carry the crate's CATALOG_REVISION \
         ({CATALOG_REVISION}); regenerate with `cargo test -p hikari-surface --lib \
         --features ts export_bindings`"
    );
    assert!(
        BARREL
            .contains("export { SURFACE_CATALOG_REVISION } from \"./generated/CatalogRevision\";"),
        "packages/vue/src/index.ts must re-export SURFACE_CATALOG_REVISION as a value"
    );
}

// ---------------------------------------------------------------------------
// DataRef
// ---------------------------------------------------------------------------

#[test]
fn data_ref_rejects_malformed_pointers() {
    assert_eq!(DataRef::parse("").unwrap_err(), DataRefError::Empty);
    assert_eq!(
        DataRef::parse("temps/0").unwrap_err(),
        DataRefError::MissingLeadingSlash
    );
    assert_eq!(
        DataRef::parse(".").unwrap_err(),
        DataRefError::MissingLeadingSlash
    );
    assert_eq!(
        DataRef::parse("/temps//value").unwrap_err(),
        DataRefError::EmptySegment { index: 1 }
    );
    assert_eq!(
        DataRef::parse("//leading").unwrap_err(),
        DataRefError::EmptySegment { index: 0 }
    );
    assert_eq!(
        DataRef::parse("/trailing/").unwrap_err(),
        DataRefError::EmptySegment { index: 1 }
    );
    assert_eq!(
        DataRef::parse("/").unwrap_err(),
        DataRefError::EmptySegment { index: 0 }
    );
    assert_eq!(
        DataRef::parse("/a~2b").unwrap_err(),
        DataRefError::InvalidEscape { index: 2 }
    );
    assert_eq!(
        DataRef::parse("/a~").unwrap_err(),
        DataRefError::InvalidEscape { index: 2 }
    );
}

#[test]
fn data_ref_accepts_the_rfc6901_shapes() {
    for pointer in [
        "/a",
        "/a/b",
        "/temps/0",
        "/a~0b",
        "/a~1b/c",
        "/ünïcode/ключ",
    ] {
        let parsed = DataRef::parse(pointer).unwrap_or_else(|error| panic!("{pointer}: {error}"));
        assert_eq!(parsed.as_str(), pointer);
        assert_eq!(serde_json::to_value(&parsed).unwrap(), json!(pointer));
    }
}

#[test]
fn data_ref_validation_happens_on_deserialize() {
    let error = serde_json::from_value::<DataRef>(json!("temps/0")).unwrap_err();
    assert!(
        error.to_string().contains("must start with '/'"),
        "deserialization must validate, got: {error}"
    );

    // Inside a patch too — the wire is the boundary that matters.
    let raw = json!({
        "type": "patchData",
        "surfaceId": "s",
        "set": {},
        "removals": ["../escape"]
    });
    assert!(serde_json::from_value::<SurfaceMessage>(raw).is_err());
}

#[test]
fn data_pointer_walks_the_data_model() {
    let document = json!({
        "selected": {"channel": "inlet"},
        "temps": {"inlet": [12.5, 12.9]}
    });

    let index = DataRef::parse("/temps/inlet/1").unwrap();
    assert_eq!(
        index.pointer().resolve(&document).unwrap(),
        Some(&json!(12.9)),
        "array indices walk like keys"
    );

    let missing = DataRef::parse("/temps/outlet/0").unwrap();
    assert_eq!(missing.pointer().resolve(&document).unwrap(), None);

    let not_an_index = DataRef::parse("/temps/inlet/outlet").unwrap();
    assert_eq!(
        not_an_index.pointer().resolve(&document).unwrap_err(),
        PointerMismatch::NotAnIndex { depth: 2 }
    );

    let through_scalar = DataRef::parse("/selected/channel/more").unwrap();
    assert_eq!(
        through_scalar.pointer().resolve(&document).unwrap_err(),
        PointerMismatch::NotContainer { depth: 2 }
    );

    assert_eq!(
        DataRef::parse("/temps/inlet/0")
            .unwrap()
            .pointer()
            .segments()
            .map(Segment::as_str)
            .collect::<Vec<_>>(),
        ["temps", "inlet", "0"]
    );

    // Escapes decode: `~1` is `/`, `~0` is `~`.
    let pointer = DataRef::parse("/a~1b/c~0d").unwrap();
    assert_eq!(
        pointer
            .pointer()
            .segments()
            .map(Segment::as_str)
            .collect::<Vec<_>>(),
        ["a~1b", "c~0d"],
        "segments come back undecoded"
    );
}

// ---------------------------------------------------------------------------
// Cross-language: the committed TypeScript must say the same thing
// ---------------------------------------------------------------------------

// The bindings are read with `include_str!`, not at run time.
//
// The same libtest process runs these reads and the 34 `export_bindings_*`
// tests, which *rewrite* `packages/vue/src/generated/`; a reader that opened
// the files concurrently could see one truncated mid-write (measured: one
// failure per 40 runs). `include_str!` freezes them at compile time, so there
// is nothing to race. It also sharpens the check: a stale committed binding
// no longer matches a changed Rust declaration, because the embedded text is
// the *pre-regeneration* file.

/// The one generated binding whose text the checks read, by name.
#[cfg(feature = "ts")]
#[derive(Clone, Copy)]
enum Generated {
    /// `SurfaceMessage.ts` — the four message variants.
    SurfaceMessage,
    /// `ComponentNode.ts` — the eight catalog kinds.
    ComponentNode,
    /// `CardNode.ts`.
    CardNode,
    /// `RowNode.ts`.
    RowNode,
    /// `ColumnNode.ts`.
    ColumnNode,
    /// `StatCardNode.ts`.
    StatCardNode,
    /// `TrendChartNode.ts`.
    TrendChartNode,
    /// `ButtonNode.ts`.
    ButtonNode,
    /// `TagNode.ts`.
    TagNode,
    /// `DividerNode.ts`.
    DividerNode,
    /// `TrendPen.ts`.
    TrendPen,
    /// `TrendPoint.ts`.
    TrendPoint,
    /// `TrendThresholds.ts`.
    TrendThresholds,
    /// `TypedAction.ts`.
    TypedAction,
    /// `StatTone.ts`.
    StatTone,
    /// `ButtonVariant.ts`.
    ButtonVariant,
    /// `TagVariant.ts`.
    TagVariant,
    /// `FlexGap.ts`.
    FlexGap,
    /// `Wrap.ts`.
    Wrap,
    /// `Align.ts`.
    Align,
    /// `ActionableNode.ts` — the flattened node tail.
    ActionableNode,
    /// `ButtonNodeView.ts`.
    ButtonNodeView,
    /// `CardNodeView.ts`.
    CardNodeView,
    /// `ColumnNodeView.ts`.
    ColumnNodeView,
    /// `ComponentNodeView.ts`.
    ComponentNodeView,
    /// `DividerNodeView.ts`.
    DividerNodeView,
    /// `NodeFields.ts` — the bare id/children bundle.
    NodeFields,
    /// `PatchComponents.ts`.
    PatchComponents,
    /// `PatchData.ts`.
    PatchData,
    /// `RowNodeView.ts`.
    RowNodeView,
    /// `StatCardNodeView.ts`.
    StatCardNodeView,
    /// `SurfaceId.ts`.
    SurfaceId,
    /// `TagNodeView.ts`.
    TagNodeView,
    /// `TrendChartNodeView.ts`.
    TrendChartNodeView,
    /// `EmptyStateNode.ts`.
    EmptyStateNode,
    /// `EmptyStateNodeView.ts`.
    EmptyStateNodeView,
    /// `EmptyStateFit.ts`.
    EmptyStateFit,
    /// `SurfaceIcon.ts`.
    SurfaceIcon,
    /// `TableNode.ts`.
    TableNode,
    /// `TableNodeView.ts`.
    TableNodeView,
    /// `TableColumn.ts`.
    TableColumn,
    /// `TableRow.ts`.
    TableRow,
    /// `TableSize.ts`.
    TableSize,
    /// `TableRowActions.ts`.
    TableRowActions,
    /// `SortDirection.ts`.
    SortDirection,
    /// `ColumnAlign.ts`.
    ColumnAlign,
    /// `ColumnSticky.ts`.
    ColumnSticky,
    /// `FilterBarNode.ts`.
    FilterBarNode,
    /// `FilterBarNodeView.ts`.
    FilterBarNodeView,
    /// `FilterBarMode.ts`.
    FilterBarMode,
    /// `LoadMoreNode.ts`.
    LoadMoreNode,
    /// `LoadMoreNodeView.ts`.
    LoadMoreNodeView,
    /// `LoadMoreState.ts`.
    LoadMoreState,
    /// `PagerNode.ts`.
    PagerNode,
    /// `PagerNodeView.ts`.
    PagerNodeView,
    /// `PaginationSize.ts`.
    PaginationSize,
}

#[cfg(feature = "ts")]
impl Generated {
    /// The binding's file name.
    const fn file(self) -> &'static str {
        match self {
            Self::SurfaceMessage => "SurfaceMessage.ts",
            Self::ComponentNode => "ComponentNode.ts",
            Self::CardNode => "CardNode.ts",
            Self::RowNode => "RowNode.ts",
            Self::ColumnNode => "ColumnNode.ts",
            Self::StatCardNode => "StatCardNode.ts",
            Self::TrendChartNode => "TrendChartNode.ts",
            Self::ButtonNode => "ButtonNode.ts",
            Self::TagNode => "TagNode.ts",
            Self::DividerNode => "DividerNode.ts",
            Self::TrendPen => "TrendPen.ts",
            Self::TrendPoint => "TrendPoint.ts",
            Self::TrendThresholds => "TrendThresholds.ts",
            Self::TypedAction => "TypedAction.ts",
            Self::StatTone => "StatTone.ts",
            Self::ButtonVariant => "ButtonVariant.ts",
            Self::TagVariant => "TagVariant.ts",
            Self::FlexGap => "FlexGap.ts",
            Self::Wrap => "Wrap.ts",
            Self::Align => "Align.ts",
            Self::ActionableNode => "ActionableNode.ts",
            Self::ButtonNodeView => "ButtonNodeView.ts",
            Self::CardNodeView => "CardNodeView.ts",
            Self::ColumnNodeView => "ColumnNodeView.ts",
            Self::ComponentNodeView => "ComponentNodeView.ts",
            Self::DividerNodeView => "DividerNodeView.ts",
            Self::NodeFields => "NodeFields.ts",
            Self::PatchComponents => "PatchComponents.ts",
            Self::PatchData => "PatchData.ts",
            Self::RowNodeView => "RowNodeView.ts",
            Self::StatCardNodeView => "StatCardNodeView.ts",
            Self::SurfaceId => "SurfaceId.ts",
            Self::TagNodeView => "TagNodeView.ts",
            Self::TrendChartNodeView => "TrendChartNodeView.ts",
            Self::EmptyStateNode => "EmptyStateNode.ts",
            Self::EmptyStateNodeView => "EmptyStateNodeView.ts",
            Self::EmptyStateFit => "EmptyStateFit.ts",
            Self::SurfaceIcon => "SurfaceIcon.ts",
            Self::TableNode => "TableNode.ts",
            Self::TableNodeView => "TableNodeView.ts",
            Self::TableColumn => "TableColumn.ts",
            Self::TableRow => "TableRow.ts",
            Self::TableSize => "TableSize.ts",
            Self::TableRowActions => "TableRowActions.ts",
            Self::SortDirection => "SortDirection.ts",
            Self::ColumnAlign => "ColumnAlign.ts",
            Self::ColumnSticky => "ColumnSticky.ts",
            Self::FilterBarNode => "FilterBarNode.ts",
            Self::FilterBarNodeView => "FilterBarNodeView.ts",
            Self::FilterBarMode => "FilterBarMode.ts",
            Self::LoadMoreNode => "LoadMoreNode.ts",
            Self::LoadMoreNodeView => "LoadMoreNodeView.ts",
            Self::LoadMoreState => "LoadMoreState.ts",
            Self::PagerNode => "PagerNode.ts",
            Self::PagerNodeView => "PagerNodeView.ts",
            Self::PaginationSize => "PaginationSize.ts",
        }
    }

    /// The file name without its `.ts` suffix — the generated type's own name.
    const fn file_stem(self) -> &'static str {
        match self {
            Self::ActionableNode => "ActionableNode",
            Self::Align => "Align",
            Self::ButtonNode => "ButtonNode",
            Self::ButtonNodeView => "ButtonNodeView",
            Self::ButtonVariant => "ButtonVariant",
            Self::CardNode => "CardNode",
            Self::CardNodeView => "CardNodeView",
            Self::ColumnNode => "ColumnNode",
            Self::ColumnNodeView => "ColumnNodeView",
            Self::ComponentNode => "ComponentNode",
            Self::ComponentNodeView => "ComponentNodeView",
            Self::DividerNode => "DividerNode",
            Self::DividerNodeView => "DividerNodeView",
            Self::EmptyStateFit => "EmptyStateFit",
            Self::EmptyStateNode => "EmptyStateNode",
            Self::EmptyStateNodeView => "EmptyStateNodeView",
            Self::FlexGap => "FlexGap",
            Self::NodeFields => "NodeFields",
            Self::PatchComponents => "PatchComponents",
            Self::PatchData => "PatchData",
            Self::RowNode => "RowNode",
            Self::RowNodeView => "RowNodeView",
            Self::StatCardNode => "StatCardNode",
            Self::StatCardNodeView => "StatCardNodeView",
            Self::StatTone => "StatTone",
            Self::SurfaceIcon => "SurfaceIcon",
            Self::SurfaceId => "SurfaceId",
            Self::SurfaceMessage => "SurfaceMessage",
            Self::TagNode => "TagNode",
            Self::TagNodeView => "TagNodeView",
            Self::TagVariant => "TagVariant",
            Self::TrendChartNode => "TrendChartNode",
            Self::TrendChartNodeView => "TrendChartNodeView",
            Self::TrendPen => "TrendPen",
            Self::TrendPoint => "TrendPoint",
            Self::TrendThresholds => "TrendThresholds",
            Self::TypedAction => "TypedAction",
            Self::Wrap => "Wrap",
            Self::TableNode => "TableNode",
            Self::TableNodeView => "TableNodeView",
            Self::TableColumn => "TableColumn",
            Self::TableRow => "TableRow",
            Self::TableSize => "TableSize",
            Self::TableRowActions => "TableRowActions",
            Self::SortDirection => "SortDirection",
            Self::ColumnAlign => "ColumnAlign",
            Self::ColumnSticky => "ColumnSticky",
            Self::FilterBarNode => "FilterBarNode",
            Self::FilterBarNodeView => "FilterBarNodeView",
            Self::FilterBarMode => "FilterBarMode",
            Self::LoadMoreNode => "LoadMoreNode",
            Self::LoadMoreNodeView => "LoadMoreNodeView",
            Self::LoadMoreState => "LoadMoreState",
            Self::PagerNode => "PagerNode",
            Self::PagerNodeView => "PagerNodeView",
            Self::PaginationSize => "PaginationSize",
        }
    }

    /// The exported TypeScript type name — the file stem, by construction.
    const fn type_name(self) -> &'static str {
        self.file_stem()
    }

    /// The binding's committed text, embedded at compile time.
    const fn text(self) -> &'static str {
        match self {
            Self::SurfaceMessage => include_str!("../../vue/src/generated/SurfaceMessage.ts"),
            Self::ComponentNode => include_str!("../../vue/src/generated/ComponentNode.ts"),
            Self::CardNode => include_str!("../../vue/src/generated/CardNode.ts"),
            Self::RowNode => include_str!("../../vue/src/generated/RowNode.ts"),
            Self::ColumnNode => include_str!("../../vue/src/generated/ColumnNode.ts"),
            Self::StatCardNode => include_str!("../../vue/src/generated/StatCardNode.ts"),
            Self::TrendChartNode => include_str!("../../vue/src/generated/TrendChartNode.ts"),
            Self::ButtonNode => include_str!("../../vue/src/generated/ButtonNode.ts"),
            Self::TagNode => include_str!("../../vue/src/generated/TagNode.ts"),
            Self::DividerNode => include_str!("../../vue/src/generated/DividerNode.ts"),
            Self::TrendPen => include_str!("../../vue/src/generated/TrendPen.ts"),
            Self::TrendPoint => include_str!("../../vue/src/generated/TrendPoint.ts"),
            Self::TrendThresholds => include_str!("../../vue/src/generated/TrendThresholds.ts"),
            Self::TypedAction => include_str!("../../vue/src/generated/TypedAction.ts"),
            Self::StatTone => include_str!("../../vue/src/generated/StatTone.ts"),
            Self::ButtonVariant => include_str!("../../vue/src/generated/ButtonVariant.ts"),
            Self::TagVariant => include_str!("../../vue/src/generated/TagVariant.ts"),
            Self::FlexGap => include_str!("../../vue/src/generated/FlexGap.ts"),
            Self::Wrap => include_str!("../../vue/src/generated/Wrap.ts"),
            Self::Align => include_str!("../../vue/src/generated/Align.ts"),
            Self::ActionableNode => include_str!("../../vue/src/generated/ActionableNode.ts"),
            Self::ButtonNodeView => include_str!("../../vue/src/generated/ButtonNodeView.ts"),
            Self::CardNodeView => include_str!("../../vue/src/generated/CardNodeView.ts"),
            Self::ColumnNodeView => include_str!("../../vue/src/generated/ColumnNodeView.ts"),
            Self::ComponentNodeView => include_str!("../../vue/src/generated/ComponentNodeView.ts"),
            Self::DividerNodeView => include_str!("../../vue/src/generated/DividerNodeView.ts"),
            Self::EmptyStateFit => include_str!("../../vue/src/generated/EmptyStateFit.ts"),
            Self::EmptyStateNode => include_str!("../../vue/src/generated/EmptyStateNode.ts"),
            Self::EmptyStateNodeView => {
                include_str!("../../vue/src/generated/EmptyStateNodeView.ts")
            }
            Self::NodeFields => include_str!("../../vue/src/generated/NodeFields.ts"),
            Self::PatchComponents => include_str!("../../vue/src/generated/PatchComponents.ts"),
            Self::PatchData => include_str!("../../vue/src/generated/PatchData.ts"),
            Self::RowNodeView => include_str!("../../vue/src/generated/RowNodeView.ts"),
            Self::StatCardNodeView => include_str!("../../vue/src/generated/StatCardNodeView.ts"),
            Self::SurfaceIcon => include_str!("../../vue/src/generated/SurfaceIcon.ts"),
            Self::SurfaceId => include_str!("../../vue/src/generated/SurfaceId.ts"),
            Self::TagNodeView => include_str!("../../vue/src/generated/TagNodeView.ts"),
            Self::TrendChartNodeView => {
                include_str!("../../vue/src/generated/TrendChartNodeView.ts")
            }
            Self::TableNode => include_str!("../../vue/src/generated/TableNode.ts"),
            Self::TableNodeView => include_str!("../../vue/src/generated/TableNodeView.ts"),
            Self::TableColumn => include_str!("../../vue/src/generated/TableColumn.ts"),
            Self::TableRow => include_str!("../../vue/src/generated/TableRow.ts"),
            Self::TableSize => include_str!("../../vue/src/generated/TableSize.ts"),
            Self::TableRowActions => include_str!("../../vue/src/generated/TableRowActions.ts"),
            Self::SortDirection => include_str!("../../vue/src/generated/SortDirection.ts"),
            Self::ColumnAlign => include_str!("../../vue/src/generated/ColumnAlign.ts"),
            Self::ColumnSticky => include_str!("../../vue/src/generated/ColumnSticky.ts"),
            Self::FilterBarNode => include_str!("../../vue/src/generated/FilterBarNode.ts"),
            Self::FilterBarNodeView => include_str!("../../vue/src/generated/FilterBarNodeView.ts"),
            Self::FilterBarMode => include_str!("../../vue/src/generated/FilterBarMode.ts"),
            Self::LoadMoreNode => include_str!("../../vue/src/generated/LoadMoreNode.ts"),
            Self::LoadMoreNodeView => include_str!("../../vue/src/generated/LoadMoreNodeView.ts"),
            Self::LoadMoreState => include_str!("../../vue/src/generated/LoadMoreState.ts"),
            Self::PagerNode => include_str!("../../vue/src/generated/PagerNode.ts"),
            Self::PagerNodeView => include_str!("../../vue/src/generated/PagerNodeView.ts"),
            Self::PaginationSize => include_str!("../../vue/src/generated/PaginationSize.ts"),
        }
    }
}

/// Every binding the crate exports — the single list the content pins walk.
///
/// `ALL_GENERATED` is a HAND-WRITTEN copy of the `Generated` enum. The enum
/// itself cannot lose a variant (every `match` on it is exhaustive), but this
/// ARRAY can lose a row: the content pins then simply stop covering that
/// binding and the suite stays green — measured here (MUT:M2): deleting the
/// `EmptyStateNode` row (and `DividerNode`, which predates this batch) left
/// every test passing.
///
/// It is pinned the only way a hand-written list can be: against the OTHER
/// two hand-written lists, in `barrel_reexports_every_generated_binding`.
/// That test already cross-checks its `files` row count against the crate's
/// `#[ts(export)]` ATTRIBUTE count (read from source, not copied), so
/// routing this array's length through the same comparison means a deletion
/// has to be made in three places to hide, not one.
#[cfg(feature = "ts")]
const ALL_GENERATED: [Generated; 56] = [
    Generated::ActionableNode,
    Generated::Align,
    Generated::ButtonNode,
    Generated::ButtonNodeView,
    Generated::ButtonVariant,
    Generated::CardNode,
    Generated::CardNodeView,
    Generated::ColumnNode,
    Generated::ColumnNodeView,
    Generated::ComponentNode,
    Generated::ComponentNodeView,
    Generated::DividerNode,
    Generated::DividerNodeView,
    Generated::EmptyStateFit,
    Generated::EmptyStateNode,
    Generated::EmptyStateNodeView,
    Generated::FlexGap,
    Generated::NodeFields,
    Generated::PatchComponents,
    Generated::PatchData,
    Generated::RowNode,
    Generated::RowNodeView,
    Generated::StatCardNode,
    Generated::StatCardNodeView,
    Generated::StatTone,
    Generated::SurfaceIcon,
    Generated::SurfaceId,
    Generated::SurfaceMessage,
    Generated::TagNode,
    Generated::TagNodeView,
    Generated::TagVariant,
    Generated::TrendChartNode,
    Generated::TrendChartNodeView,
    Generated::TrendPen,
    Generated::TrendPoint,
    Generated::TrendThresholds,
    Generated::TypedAction,
    Generated::Wrap,
    Generated::TableNode,
    Generated::TableNodeView,
    Generated::TableColumn,
    Generated::TableRow,
    Generated::TableSize,
    Generated::TableRowActions,
    Generated::SortDirection,
    Generated::ColumnAlign,
    Generated::ColumnSticky,
    Generated::FilterBarNode,
    Generated::FilterBarNodeView,
    Generated::FilterBarMode,
    Generated::LoadMoreNode,
    Generated::LoadMoreNodeView,
    Generated::LoadMoreState,
    Generated::PagerNode,
    Generated::PagerNodeView,
    Generated::PaginationSize,
];

#[cfg(feature = "ts")]
fn rendered(name: Generated) -> String {
    use ts_rs::TS;
    name.render(|cfg| match name {
        Generated::ActionableNode => view::ActionableNode::export_to_string(cfg),
        Generated::Align => Align::export_to_string(cfg),
        Generated::ButtonNode => ButtonNode::export_to_string(cfg),
        Generated::ButtonNodeView => view::ButtonNodeView::export_to_string(cfg),
        Generated::ButtonVariant => ButtonVariant::export_to_string(cfg),
        Generated::CardNode => CardNode::export_to_string(cfg),
        Generated::CardNodeView => view::CardNodeView::export_to_string(cfg),
        Generated::ColumnNode => ColumnNode::export_to_string(cfg),
        Generated::ColumnNodeView => view::ColumnNodeView::export_to_string(cfg),
        Generated::ComponentNode => ComponentNode::export_to_string(cfg),
        Generated::ComponentNodeView => view::ComponentNodeView::export_to_string(cfg),
        Generated::DividerNode => DividerNode::export_to_string(cfg),
        Generated::DividerNodeView => view::DividerNodeView::export_to_string(cfg),
        Generated::EmptyStateFit => EmptyStateFit::export_to_string(cfg),
        Generated::EmptyStateNode => EmptyStateNode::export_to_string(cfg),
        Generated::EmptyStateNodeView => view::EmptyStateNodeView::export_to_string(cfg),
        Generated::SurfaceIcon => SurfaceIcon::export_to_string(cfg),
        Generated::FlexGap => FlexGap::export_to_string(cfg),
        Generated::NodeFields => view::NodeFields::export_to_string(cfg),
        Generated::PatchComponents => PatchComponents::export_to_string(cfg),
        Generated::PatchData => PatchData::export_to_string(cfg),
        Generated::RowNode => RowNode::export_to_string(cfg),
        Generated::RowNodeView => view::RowNodeView::export_to_string(cfg),
        Generated::StatCardNode => StatCardNode::export_to_string(cfg),
        Generated::StatCardNodeView => view::StatCardNodeView::export_to_string(cfg),
        Generated::StatTone => StatTone::export_to_string(cfg),
        Generated::SurfaceId => SurfaceId::export_to_string(cfg),
        Generated::SurfaceMessage => view::SurfaceMessageView::export_to_string(cfg),
        Generated::TagNode => TagNode::export_to_string(cfg),
        Generated::TagNodeView => view::TagNodeView::export_to_string(cfg),
        Generated::TagVariant => TagVariant::export_to_string(cfg),
        Generated::TrendChartNode => TrendChartNode::export_to_string(cfg),
        Generated::TrendChartNodeView => view::TrendChartNodeView::export_to_string(cfg),
        Generated::TrendPen => TrendPen::export_to_string(cfg),
        Generated::TrendPoint => TrendPoint::export_to_string(cfg),
        Generated::TrendThresholds => TrendThresholds::export_to_string(cfg),
        Generated::TypedAction => TypedAction::export_to_string(cfg),
        Generated::Wrap => Wrap::export_to_string(cfg),
        Generated::TableNode => TableNode::export_to_string(cfg),
        Generated::TableNodeView => view::TableNodeView::export_to_string(cfg),
        Generated::TableColumn => TableColumn::export_to_string(cfg),
        Generated::TableRow => TableRow::export_to_string(cfg),
        Generated::TableSize => TableSize::export_to_string(cfg),
        Generated::TableRowActions => TableRowActions::export_to_string(cfg),
        Generated::SortDirection => SortDirection::export_to_string(cfg),
        Generated::ColumnAlign => ColumnAlign::export_to_string(cfg),
        Generated::ColumnSticky => ColumnSticky::export_to_string(cfg),
        Generated::FilterBarNode => FilterBarNode::export_to_string(cfg),
        Generated::FilterBarNodeView => view::FilterBarNodeView::export_to_string(cfg),
        Generated::FilterBarMode => FilterBarMode::export_to_string(cfg),
        Generated::LoadMoreNode => LoadMoreNode::export_to_string(cfg),
        Generated::LoadMoreNodeView => view::LoadMoreNodeView::export_to_string(cfg),
        Generated::LoadMoreState => LoadMoreState::export_to_string(cfg),
        Generated::PagerNode => PagerNode::export_to_string(cfg),
        Generated::PagerNodeView => view::PagerNodeView::export_to_string(cfg),
        Generated::PaginationSize => PaginationSize::export_to_string(cfg),
    })
}

#[cfg(feature = "ts")]
const fn generated(name: Generated) -> &'static str {
    name.text()
}

#[cfg(feature = "ts")]
impl Generated {
    /// Render this type from the CURRENT Rust declaration — the same
    /// `TS::export_to_string` machinery the export tests use, minus the file.
    fn render(
        &self,
        f: impl FnOnce(&ts_rs::Config) -> Result<String, ts_rs::ExportError>,
    ) -> String {
        let cfg = ts_rs::Config::from_env();
        f(&cfg).unwrap_or_else(|error| panic!("{} failed to render: {error}", self.file()))
    }
}

#[cfg(feature = "ts")]
const BARREL: &str = include_str!("../../vue/src/index.ts");

// The crate's own sources, embedded so the export-attribute count is a
// compile-time fact. Each export attribute produces exactly one binding file,
// which is what lets the barrel check below pin three independently written
// lists against each other instead of trusting any one of them.
#[cfg(feature = "ts")]
const SOURCE_COMPONENT: &str = include_str!("component.rs");
#[cfg(feature = "ts")]
const SOURCE_MESSAGE: &str = include_str!("message.rs");
#[cfg(feature = "ts")]
const SOURCE_LIB: &str = include_str!("lib.rs");
#[cfg(feature = "ts")]
const SOURCE_DATA_REF: &str = include_str!("data_ref.rs");

#[cfg(feature = "ts")]
const SOURCES: [&str; 4] = [
    SOURCE_COMPONENT,
    SOURCE_MESSAGE,
    SOURCE_LIB,
    SOURCE_DATA_REF,
];

/// This file's own source, so the barrel test can pin the hand-written
/// writer tests by name (see the value-target loop in
/// `barrel_reexports_every_generated_binding`).
#[cfg(feature = "ts")]
const TESTS_SOURCE: &str = include_str!("tests.rs");

/// `PascalCase` → `snake_case`, this file's own convention for naming the
/// hand writer test of a generated binding (`CatalogRevision` →
/// `catalog_revision`). Note: ts-rs' own generated test names lowercase the
/// type name without underscores — these hand writers are named by this
/// helper, not by ts-rs.
#[cfg(feature = "ts")]
fn snake_case(name: &str) -> String {
    let mut out = String::with_capacity(name.len() + 8);
    for (index, ch) in name.chars().enumerate() {
        if ch.is_ascii_uppercase() {
            if index > 0 {
                out.push('_');
            }
            out.extend(ch.to_lowercase());
        } else {
            out.push(ch);
        }
    }
    out
}

/// How many export attributes `source` really carries.
///
/// The marker is the clause `ts(export,` — a type that also derives `TS`
/// spells both in one attribute list, so the export lives inside
/// `#[cfg_attr(…, derive(ts_rs::TS), ts(export, export_to = …))]` rather than
/// in an attribute of its own.
///
/// Comments are stripped first, line by line: a commented-out attribute is not
/// an exporter, and counting it would make the check fail *open* — deleting a
/// live attribute and leaving its comment behind would keep the count right
/// while the crate lost a binding (M-E). The two directions are not symmetric
/// and the asymmetry is deliberate: prose that mentions the attribute is
/// tolerated (a comment naming `ts(export,` no longer counts, as it should),
/// while a commented-out exporter is caught. Over-reporting is a nuisance;
/// under-reporting is the bug this check exists for.
///
/// Known limit: only `//` and `///` are stripped. A `/* … */` block comment
/// is not, so an exporter commented out that way would still count — no such
/// form exists in this crate, and a future one would need a scanner, not a
/// matcher.
#[cfg(feature = "ts")]
fn export_attributes(source: &str) -> usize {
    source
        .lines()
        .map(strip_line_comment)
        .filter(|line| line.contains("ts(export,"))
        .count()
}

/// `line` without its `//` comment (docs included) and its trailing newline.
#[cfg(feature = "ts")]
fn strip_line_comment(line: &str) -> &str {
    match line.find("//") {
        Some(index) => &line[..index],
        None => line,
    }
}

/// The `./generated/X` targets the barrel re-exports, in first-seen order.
///
/// Scoped to the contract's own re-export lines — `export type { … }` and its
/// value sibling — rather than every line naming `./generated/`: the counts
/// this list feeds are compared against the crate's `#[ts(export)]` attribute
/// count, which only describes the ts-rs *types*. `CatalogRevision.ts` is a
/// generated value with no attribute, so a comment or a line of any other
/// shape naming it must not move the count. Reading arbitrary lines was how
/// the first draft of that file broke this check.
#[cfg(feature = "ts")]
fn barrel_targets(barrel: &str) -> Vec<&str> {
    const MARKERS: [&str; 2] = ["export type {", "export {"];
    let mut targets = Vec::new();
    for line in barrel.lines() {
        let line = strip_line_comment(line);
        if !MARKERS.iter().any(|marker| line.starts_with(marker)) {
            continue;
        }
        let Some(start) = line.find("./generated/") else {
            continue;
        };
        let rest = &line[start + "./generated/".len()..];
        let Some(end) = rest.find('"') else {
            continue;
        };
        let target = &rest[..end];
        if !targets.contains(&target) {
            targets.push(target);
        }
    }
    targets
}

#[cfg(feature = "ts")]
#[test]
fn generated_message_tags_match_the_wire_discriminants() {
    let text = generated(Generated::SurfaceMessage);
    assert!(
        text.contains("export type SurfaceMessage ="),
        "the generated type must be named SurfaceMessage:\n{text}"
    );
    for tag in SURFACE_MESSAGE_TYPES {
        assert!(
            text.contains(&format!("\"type\": \"{tag}\"")),
            "SurfaceMessage.ts must carry the discriminant {tag}:\n{text}"
        );
    }
    for field in [
        "surfaceId",
        "catalogRevision",
        "components",
        "data",
        "upserts",
    ] {
        assert!(
            text.contains(field),
            "SurfaceMessage.ts must carry {field}:\n{text}"
        );
    }
    assert!(
        text.contains("set: Record<string, unknown>,") && text.contains("removals: Array<string>,"),
        "SurfaceMessage.ts must carry the patchData payload:\n{text}"
    );
}

#[cfg(feature = "ts")]
#[test]
fn generated_node_tags_match_the_catalog() {
    let text = generated(Generated::ComponentNode);
    assert!(
        text.contains("export type ComponentNode ="),
        "the generated type must be named ComponentNode:\n{text}"
    );
    for kind in COMPONENT_KINDS {
        assert!(
            text.contains(&format!("\"kind\": \"{kind}\"")),
            "ComponentNode.ts must carry the discriminant {kind}:\n{text}"
        );
    }
}

#[cfg(feature = "ts")]
#[test]
fn generated_node_props_match_the_wire_fields() {
    // Per-kind props reach their own files under the wire names. A `?` marks
    // an optional field; either spelling satisfies the pin.
    //
    // The table below is HAND-WRITTEN, so it also needs an exhaustiveness pin:
    // dropping a row would otherwise silently stop testing that kind, and the
    // suite would stay green (measured, MUT:M1: deleting the `divider` row, or the new
    // `emptyState` row, left every test passing). `covered` is checked
    // against the wire-node table the content pin already walks, so the two
    // hand-written lists have to agree.
    let mut covered: Vec<&str> = Vec::new();
    for (file, fields) in [
        (
            Generated::CardNode,
            &["id", "children", "action", "title", "padded"][..],
        ),
        (
            Generated::RowNode,
            &["id", "children", "gap", "wrap", "align"][..],
        ),
        (
            Generated::ColumnNode,
            &["id", "children", "gap", "align"][..],
        ),
        (
            Generated::StatCardNode,
            &[
                "id", "children", "label", "value", "tone", "hint", "unit", "pct",
            ][..],
        ),
        (
            Generated::TrendChartNode,
            &[
                "id",
                "children",
                "pens",
                "height",
                "timeWindowMs",
                "showThresholds",
            ][..],
        ),
        (
            Generated::ButtonNode,
            &["id", "children", "label", "variant", "disabled", "action"][..],
        ),
        (
            Generated::TagNode,
            &["id", "children", "label", "variant"][..],
        ),
        (Generated::DividerNode, &["id", "children"][..]),
        (
            Generated::EmptyStateNode,
            &[
                "id",
                "children",
                "title",
                "description",
                "icon",
                "loading",
                "fit",
                "boxed",
            ][..],
        ),
        (
            Generated::TableNode,
            &[
                "id",
                "children",
                "action",
                "columns",
                "rows",
                "caption",
                "size",
                "bordered",
                "striped",
                "hover",
                "sortable",
                "selectable",
                "draggable",
                "copyCells",
                "manageable",
                "emptyText",
            ][..],
        ),
        (
            Generated::FilterBarNode,
            &["id", "children", "mode", "activeCount", "label", "disabled"][..],
        ),
        (
            Generated::LoadMoreNode,
            &["id", "children", "action", "state", "shown", "total"][..],
        ),
        (
            Generated::PagerNode,
            &[
                "id",
                "children",
                "action",
                "page",
                "pageCount",
                "total",
                "pageSize",
                "disabled",
                "size",
                "showTotal",
                "showSizer",
                "siblings",
            ][..],
        ),
    ] {
        covered.push(file.file());
        let text = file.text();
        for field in fields {
            assert!(
                text.contains(&format!("{field}: ")) || text.contains(&format!("{field}?: ")),
                "{} must carry the field {field}:\n{text}",
                file.file()
            );
        }
    }

    // Every catalog kind has a props row. A new kind that forgets one is a
    // failure here rather than a quietly thinner check.
    let mut expected: Vec<String> = COMPONENT_KINDS
        .iter()
        .map(|kind| {
            let stem: String = {
                // `emptyState` -> `EmptyStateNode`; every catalog kind is a
                // lowerCamel word whose node is its PascalCase + `Node`.
                let mut chars = kind.chars();
                let first = chars.next().expect("a kind is never empty").to_uppercase();
                first.chain(chars).collect::<String>() + "Node"
            };
            format!("{stem}.ts")
        })
        .collect();
    expected.sort();
    covered.sort_unstable();
    covered.dedup();
    assert_eq!(
        covered, expected,
        "the props pin must name one row per catalog kind"
    );

    // The series types the chart references carry their own fields.
    for (file, required, optional) in [
        (
            Generated::TrendPen,
            &["label", "data"][..],
            &["thresholds"][..],
        ),
        (Generated::TrendPoint, &["time", "value"][..], &[][..]),
        (
            Generated::TrendThresholds,
            &[][..],
            &["hh", "h", "l", "ll"][..],
        ),
        (Generated::TypedAction, &["event", "context"][..], &[][..]),
    ] {
        let text = file.text();
        for field in required {
            assert!(
                text.contains(&format!("{field}: ")),
                "{} must carry the field {field}:\n{text}",
                file.file()
            );
        }
        for field in optional {
            assert!(
                text.contains(&format!("{field}?: ")),
                "{} must carry the optional field {field}:\n{text}",
                file.file()
            );
        }
    }
}

#[cfg(feature = "ts")]
#[test]
fn generated_vocabularies_match_the_rust_enums() {
    // The table below is HAND-WRITTEN, so it needs the same exhaustiveness pin
    // its siblings got: a vocabulary enum that forgets its row would otherwise
    // silently stop being checked (measured, MUT:NC4: deleting the EmptyStateFit
    // or the SurfaceIcon row left 64/64 green). VOCABULARY_BINDINGS names the
    // enums that are word vocabularies; the set of files the table walks must
    // equal it exactly, so a dropped row and an added enum both fail here.
    const VOCABULARY_BINDINGS: &[Generated] = &[
        Generated::StatTone,
        Generated::ButtonVariant,
        Generated::TagVariant,
        Generated::FlexGap,
        Generated::Wrap,
        Generated::Align,
        Generated::EmptyStateFit,
        Generated::SurfaceIcon,
        Generated::TableSize,
        Generated::TableRowActions,
        Generated::SortDirection,
        Generated::ColumnAlign,
        Generated::ColumnSticky,
        Generated::FilterBarMode,
        Generated::LoadMoreState,
        Generated::PaginationSize,
    ];
    let mut walked: Vec<&str> = Vec::new();
    for (file, variants) in [
        (
            Generated::StatTone,
            &["success", "warning", "error", "info", "primary", "muted"][..],
        ),
        (
            Generated::ButtonVariant,
            &["primary", "secondary", "ghost", "danger", "outline"][..],
        ),
        (
            Generated::TagVariant,
            &["default", "primary", "success", "warning", "danger", "info"][..],
        ),
        (
            Generated::FlexGap,
            &[
                "none", "gap1", "gap2", "gap3", "gap4", "gap5", "gap6", "gap8",
            ][..],
        ),
        (Generated::Wrap, &["noWrap", "wrap", "wrapReverse"][..]),
        (Generated::EmptyStateFit, &["page", "fill"][..]),
        (Generated::SurfaceIcon, &SURFACE_ICON_WORD_LIST[..]),
        (
            Generated::Align,
            &["start", "center", "end", "stretch", "baseline"][..],
        ),
        (Generated::TableSize, &["small", "medium", "large"][..]),
        (Generated::TableRowActions, &["on", "disabled", "off"][..]),
        (
            Generated::SortDirection,
            &["none", "ascending", "descending"][..],
        ),
        (Generated::ColumnAlign, &["left", "center", "right"][..]),
        (Generated::ColumnSticky, &["start", "end"][..]),
        (Generated::FilterBarMode, &["inline", "popover"][..]),
        (Generated::LoadMoreState, &["idle", "loading", "end"][..]),
        (Generated::PaginationSize, &["small", "medium", "large"][..]),
    ] {
        walked.push(file.file());
        let text = file.text();
        for variant in variants {
            assert!(
                text.contains(&format!("\"{variant}\"")),
                "{} must carry the literal {variant}:\n{text}",
                file.file()
            );
        }
    }
    let mut expected: Vec<&str> = VOCABULARY_BINDINGS.iter().map(|g| g.file()).collect();
    expected.sort_unstable();
    walked.sort_unstable();
    walked.dedup();
    assert_eq!(
        walked, expected,
        "the vocabulary table must name one row per vocabulary binding (MUT:NC4)"
    );
}

/// The number of words in the vocabulary, as a LITERAL.
///
/// A pinned literal rather than `SurfaceIcon::COUNT` on purpose: `COUNT` is
/// `ALL.len()`, so asserting a walk covered `COUNT` entries is a tautology --
/// the loop iterates `ALL`, and slicing that walk (`&ALL[..21]`) leaves the
/// dropped word permanently ungated while every assertion inside the loop
/// still passes. This number must match the enum; changing the vocabulary is
/// supposed to make someone edit it here as well.
#[cfg(feature = "ts")]
const SURFACE_ICON_WORDS: usize = 21;

/// The 21 words, written out once in this file.
///
/// This is the list `generated_vocabularies_match_the_rust_enums` walks, and it
/// cannot be derived from `SurfaceIcon::ALL`: a pin whose expectation comes
/// from the same source it checks would pass no matter what that source said.
/// What IS derived -- the count and the set -- is checked against the enum in
/// `the_generated_word_list_is_the_rust_vocabulary` below, so deleting a row
/// here is caught (measured, MUT:NC3: dropping the `bell` row left the suite green
/// before that test existed).
#[cfg(feature = "ts")]
const SURFACE_ICON_WORD_LIST: [&str; 21] = [
    "package",
    "table",
    "tag",
    "image",
    "star",
    "calendar",
    "bell",
    "circle",
    "arrow-right",
    "check",
    "chevron-down",
    "chevron-left",
    "chevron-right",
    "chevron-up",
    "layers",
    "minus",
    "pause",
    "pencil",
    "play",
    "plus",
    "upload",
];

/// The hand-written word list must be exactly the enum's vocabulary, as a SET.
///
/// `generated_vocabularies_match_the_rust_enums` only asserts that each word it
/// is given appears in the generated binding. So a row DELETED from
/// `SURFACE_ICON_WORD_LIST` stops being checked and the suite stays green --
/// the same defect the `ALL_GENERATED` length pin was added for, in its twin
/// (measured, MUT:NC3: removing the `bell` row left 63/63 green).
///
/// Equality of SETS rather than of lengths, for the reason recorded on
/// `ALL_GENERATED`: an equal-length substitution would keep a count pin happy.
#[cfg(feature = "ts")]
#[test]
fn the_generated_word_list_is_the_rust_vocabulary() {
    let mut written: Vec<String> = SURFACE_ICON_WORD_LIST
        .iter()
        .map(|word| (*word).to_string())
        .collect();
    let written_rows = written.len();
    written.sort_unstable();
    written.dedup();
    assert_eq!(
        written.len(),
        written_rows,
        "SURFACE_ICON_WORD_LIST must not repeat a word: {written_rows} rows cover only {} distinct words",
        written.len()
    );

    let mut derived: Vec<String> = SurfaceIcon::ALL.iter().map(wire_word).collect();
    derived.sort_unstable();

    assert_eq!(
        written, derived,
        "the hand-written word list must be exactly SurfaceIcon's vocabulary"
    );
    assert_eq!(
        written.len(),
        SURFACE_ICON_WORDS,
        "the literal count and the written list must agree"
    );
}

/// The wire name of a value, read from SERDE.
///
/// The contract the two sides share is "the wire word is the lucide name",
/// and the wire word is whatever `serde` emits -- `rename_all = "kebab-case"`
/// plus any per-variant `#[serde(rename)]`. Recomputing it with a
/// PascalCase -> kebab transform over `Debug` would agree today and diverge
/// the moment a variant carries an explicit rename: a `Bell` renamed to
/// `bell-ring` leaves a Debug-derived reading at `bell` while the wire and
/// the generated binding both say `bell-ring`, and Vue resolves `bell-ring`
/// to its unknown-icon fallback -- a confidently wrong picture.
///
/// # Why this function is generic, and why that is not cosmetic
///
/// Its correctness is pinned by
/// [`wire_word_reads_the_serde_name_not_the_debug_name`] against a PROBE
/// whose serde name and Debug-derived name genuinely differ. A probe is the
/// only input that makes the assertion bite: across the real catalog the two
/// readings coincide, so a comparison made over the catalog alone would pass
/// under EITHER implementation and pin nothing at all.
#[cfg(feature = "ts")]
fn wire_word<T: serde::Serialize>(value: &T) -> String {
    serde_json::to_value(value)
        .expect("a vocabulary word serializes")
        .as_str()
        .expect("it serializes as a string")
        .to_string()
}

/// A probe whose serde names diverge from what a `Debug`-derived kebab
/// transform would produce.
///
/// `#[serde(rename_all = "kebab-case")]` alone makes every variant coincide
/// with the transform, so [`Renamed`] carries an explicit rename the
/// transform cannot reproduce. It lives in the test file precisely because
/// the real catalog must never contain such a variant (MUT:NC1) -- a rename there is a
/// wire break, not a probe.
#[cfg(feature = "ts")]
#[derive(Debug, serde::Serialize)]
#[serde(rename_all = "kebab-case")]
enum WireWordProbe {
    /// Serde says `plain`; the transform also says `plain`.
    Plain,
    /// Serde says `bell-ring`; the transform would say `renamed`.
    #[serde(rename = "bell-ring")]
    Renamed,
}

/// `wire_word` must read the SERDE name, not a name recomputed from `Debug`.
///
/// This is the guard on the guard. Every other vocabulary assertion compares
/// `wire_word(..)` against an expectation, so swapping `wire_word` for a
/// `Debug`-derived kebab transform would keep them all green -- both sides
/// would become the same derivation, and a `#[serde(rename)]` on a catalog
/// word would then sail through with the suite fully green (measured, MUT:NC1: a
/// `Bell` -> `bell-2` rename under a Debug-derived `wire_word` left 62/62
/// green while the generated binding carried `bell-2` and Vue resolved it to
/// its `Info` fallback).
///
/// `Renamed` is the one input where the two derivations disagree, so this is
/// the only assertion that can tell them apart.
#[cfg(feature = "ts")]
#[test]
fn wire_word_reads_the_serde_name_not_the_debug_name() {
    assert_eq!(
        wire_word(&WireWordProbe::Plain),
        "plain",
        "a variant with no rename reads as its kebab-cased name"
    );
    // The load-bearing line: an explicit rename must win over the transform.
    // A Debug-derived `wire_word` returns "renamed" here, and fails.
    assert_eq!(
        wire_word(&WireWordProbe::Renamed),
        "bell-ring",
        "wire_word must follow #[serde(rename)], not a Debug-derived transform"
    );
}

/// Every word is kebab-case, is the kebab form of its own variant name, and
/// the vocabulary is the size this file says it is.
#[cfg(feature = "ts")]
#[test]
fn the_icon_vocabulary_is_kebab_case_and_its_size_is_pinned() {
    let mut walked = 0;
    for icon in SurfaceIcon::ALL {
        walked += 1;
        let word = wire_word(icon);
        assert!(
            !word.is_empty()
                && word
                    .chars()
                    .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-'),
            "{icon:?} must have a kebab-case wire word, got {word:?}"
        );
        assert!(
            !word.starts_with('-') && !word.ends_with('-') && !word.contains("--"),
            "{icon:?} must be kebab-case with single separators, got {word:?}"
        );
        // The word must also equal the kebab form of its own variant name,
        // which is what Vue reverses with its PascalCase transform.
        //
        // Exactly what this does and does not pin (MUT:M6): it pins the SHAPE (single
        // separators, lowercase) and AGREEMENT with the serde name read
        // above. It does not catch an acronym or a digit -- those produce a
        // self-consistent kebab name under both this transform and serde's
        // `rename_all`, so `ArrowRight => ArrowURL` passes. What it rules out
        // is a wire word that drifted from its variant.
        let mut expected = String::new();
        for (index, ch) in format!("{icon:?}").chars().enumerate() {
            if ch.is_ascii_uppercase() {
                if index > 0 {
                    expected.push('-');
                }
                expected.extend(ch.to_lowercase());
            } else {
                expected.push(ch);
            }
        }
        assert_eq!(
            word, expected,
            "{icon:?} must serialize as the kebab form of its variant name"
        );
    }
    // A LITERAL, not `SurfaceIcon::COUNT`: see the constant's own note.
    assert_eq!(
        walked, SURFACE_ICON_WORDS,
        "every word in the catalog must be walked"
    );
}

/// An unknown word is a DESERIALIZATION ERROR, never the silent fallback (MUT:M6).
///
/// `hikari-icons` maps an unknown `&str` to `MdiIcon::Alert` and Vue maps it
/// to `Info`; either would be a confidently wrong picture. The closed enum is
/// what turns that into a refusal at the wire boundary.
#[cfg(feature = "ts")]
#[test]
fn an_unknown_icon_word_is_a_deserialization_error() {
    let quote = '"';
    for word in ["arrow-up", "bell-ring", "Alert", ""] {
        let json = format!("{quote}{word}{quote}");
        assert!(
            serde_json::from_str::<SurfaceIcon>(&json).is_err(),
            "{json} must not decode as a SurfaceIcon"
        );
    }
    // A bare number is not a word either.
    assert!(serde_json::from_str::<SurfaceIcon>("7").is_err());
}

/// The count is the crate's `#[ts(export)]` attribute count, and the barrel
/// additionally re-exports one generated *value* — `CatalogRevision`, which has
/// no attribute because a `concat!` constant cannot be a ts-rs type. Pinned
/// separately rather than folded into `files`: dropping it from the expected
/// list would let a removed line pass unnoticed.
#[cfg(feature = "ts")]
const BARREL_VALUE_TARGETS: [&str; 1] = ["CatalogRevision"];

/// Every generated file is reachable from the package barrel — a binding the
/// barrel forgets is a binding no consumer can name. `packages/vue/src/index.ts`
/// cannot re-export five names verbatim (`StatTone`, `ButtonVariant`,
/// `TagVariant`, `TrendPen`, `TrendPoint` already belong to the Vue
/// components), so those are re-exported as `Surface*` aliases.
#[cfg(feature = "ts")]
#[test]
fn barrel_reexports_every_generated_binding() {
    // Three independently written lists must agree:
    //   A. how many `#[ts(export)]` attributes the crate carries (the source
    //      of truth: one attribute == one generated file),
    //   B. how many files the committed list names,
    //   C. how many distinct `./generated/X` targets the barrel re-exports,
    //      minus the value targets of `BARREL_VALUE_TARGETS`.
    // Plus B == C as sets, so neither a missing file nor a stale barrel line
    // can hide behind a matching count.
    let attributed: usize = SOURCES.iter().map(|source| export_attributes(source)).sum();

    let files = [
        "ActionableNode",
        "Align",
        "ButtonNode",
        "ButtonNodeView",
        "ButtonVariant",
        "CardNode",
        "CardNodeView",
        "ColumnNode",
        "ColumnNodeView",
        "ComponentNode",
        "ComponentNodeView",
        "DividerNode",
        "DividerNodeView",
        "EmptyStateFit",
        "EmptyStateNode",
        "EmptyStateNodeView",
        "FlexGap",
        "NodeFields",
        "PatchComponents",
        "PatchData",
        "RowNode",
        "RowNodeView",
        "StatCardNode",
        "StatCardNodeView",
        "StatTone",
        "SurfaceIcon",
        "SurfaceId",
        "SurfaceMessage",
        "TagNode",
        "TagNodeView",
        "TagVariant",
        "TrendChartNode",
        "TrendChartNodeView",
        "TrendPen",
        "TrendPoint",
        "TrendThresholds",
        "TypedAction",
        "Wrap",
        "TableNode",
        "TableNodeView",
        "TableColumn",
        "TableRow",
        "TableSize",
        "TableRowActions",
        "SortDirection",
        "ColumnAlign",
        "ColumnSticky",
        "FilterBarNode",
        "FilterBarNodeView",
        "FilterBarMode",
        "LoadMoreNode",
        "LoadMoreNodeView",
        "LoadMoreState",
        "PagerNode",
        "PagerNodeView",
        "PaginationSize",
    ];
    let targets = barrel_targets(BARREL);
    let value_targets: Vec<&str> = targets
        .iter()
        .copied()
        .filter(|target| BARREL_VALUE_TARGETS.contains(target))
        .collect();

    assert_eq!(
        attributed,
        files.len(),
        "the crate carries {attributed} `#[ts(export)]` attributes but the file list names {}",
        files.len()
    );
    // The third hand-written list: the content pins walk `ALL_GENERATED`, so
    // a row silently dropped THERE would thin every per-binding check without
    // failing anything. Tying its length to the attribute count (read from
    // source) makes a single-place deletion impossible.
    // A LENGTH pin alone is not enough: an equal-length SUBSTITUTION (listing
    // one binding twice, or swapping one row for another) keeps the count
    // right while that binding silently leaves every content pin (measured, MUT:NC2:
    // `EmptyStateNode` replaced by a duplicate `EmptyStateNodeView` left 62/62
    // green). So the comparison is by SET, not by count.
    let mut covered_file_stems: Vec<&str> =
        ALL_GENERATED.iter().map(|row| row.file_stem()).collect();
    let covered_rows = covered_file_stems.len();
    covered_file_stems.sort_unstable();
    covered_file_stems.dedup();
    assert_eq!(
        covered_file_stems.len(),
        covered_rows,
        "ALL_GENERATED must not repeat a binding: {covered_rows} rows cover only {} distinct types",
        covered_file_stems.len()
    );
    assert_eq!(
        ALL_GENERATED.len(),
        attributed,
        "the content pins walk {} bindings but the crate carries {attributed} `#[ts(export)]` attributes",
        ALL_GENERATED.len()
    );
    assert_eq!(
        value_targets.len(),
        BARREL_VALUE_TARGETS.len(),
        "index.ts must re-export every generated value {BARREL_VALUE_TARGETS:?}, found \
         {value_targets:?} among {targets:?}"
    );
    // Every VALUE target must have a hand-written GENERATOR: an
    // `export_bindings_<name>` test in THIS file that rewrites it. The type
    // files regenerate from their `#[ts(export)]` attributes (pinned by
    // `attributed == files.len()` above), but a value constant is written by
    // hand — delete its writer and a future `CATALOG_REVISION` bump would
    // leave the committed file behind with nothing self-healing (round-three
    // M2: deleting the writer left 55/56 green).
    for target in &value_targets {
        let generator = format!("fn export_bindings_{}", snake_case(target));
        assert!(
            TESTS_SOURCE.contains(&generator),
            "{target} is re-exported but nothing regenerates it: expected \
             `{generator}` in this file"
        );
    }
    assert_eq!(
        targets.len() - value_targets.len(),
        files.len(),
        "index.ts re-exports {} type targets ({}) but the file list names {}",
        targets.len() - value_targets.len(),
        targets.len(),
        files.len()
    );

    let listed: std::collections::BTreeSet<&str> = files.iter().copied().collect();
    let reexported: std::collections::BTreeSet<&str> = targets
        .iter()
        .copied()
        .filter(|target| !BARREL_VALUE_TARGETS.contains(target))
        .collect();
    assert_eq!(
        listed, reexported,
        "the barrel and the file list must name the same bindings"
    );

    // Five names already belong to the Vue components, so the barrel aliases
    // them; everything else keeps its generated name.
    let aliased = [
        ("ButtonVariant", "SurfaceButtonVariant"),
        ("StatTone", "SurfaceStatTone"),
        ("TagVariant", "SurfaceTagVariant"),
        ("TrendPen", "SurfaceTrendPen"),
        ("TrendPoint", "SurfaceTrendPoint"),
    ];
    for file in files {
        let alias = aliased
            .iter()
            .find(|(original, _)| *original == file)
            .map(|(_, alias)| *alias);
        let expected = match alias {
            Some(alias) => {
                format!("export type {{ {file} as {alias} }} from \"./generated/{file}\";")
            }
            None => format!("export type {{ {file} }} from \"./generated/{file}\";"),
        };
        assert!(
            BARREL.contains(&expected),
            "packages/vue/src/index.ts must re-export {file}\n  expected: {expected}"
        );
    }
}

/// The content pins: every binding is checked for its type name, and its
/// field-name set is derived from the *real serde behaviour* of the
/// corresponding Rust value rather than copied out of the .ts file.
///
/// A minimal instance of the type is serialized with `serde_json`; the keys
/// that come out must each appear in the binding. That half cannot rot: if a
/// Rust field is renamed, added or dropped, the key set moves and the .ts file
/// no longer matches, with no edit to this table required. The other half is
/// hand-written type-signature text (e.g. `set: Record<string, unknown>`),
/// which keeps `ts(as)` / `ts(type)` overrides honest — those change the
/// rendered type without changing any key. That half *can* age; when it does,
/// the mechanical half still bites, and CI's `git diff` on the regenerated
/// directory is the third layer. Layers in that order, on purpose.
#[cfg(feature = "ts")]
#[test]
fn generated_content_matches_the_serde_shape() {
    fn keys_of<T: serde::Serialize>(value: &T) -> Vec<String> {
        serde_json::to_value(value)
            .expect("the probe instance must serialize")
            .as_object()
            .expect("every probe instance is a JSON object")
            .keys()
            .cloned()
            .collect()
    }

    // Every binding must carry its own declaration under the file's own name.
    for name in ALL_GENERATED {
        let file = name.file();
        let text = name.text();
        let pascal = name.type_name();
        assert!(
            text.contains(&format!("export type {pascal} =")),
            "{file} must declare `export type {pascal} =`:\n{text}"
        );
    }

    // The data-model identity type is a plain string alias.
    assert!(
        Generated::SurfaceId
            .text()
            .contains("export type SurfaceId = string;")
    );

    // --- message payloads ---------------------------------------------------
    let patch_components = keys_of(&PatchComponents {
        surface_id: SurfaceId::new("s"),
        upserts: Vec::new(),
        removals: Vec::new(),
    });
    for key in &patch_components {
        assert!(
            Generated::PatchComponents
                .text()
                .contains(&format!("{key}:")),
            "PatchComponents.ts must carry the serde key {key}:\n{}",
            Generated::PatchComponents.text()
        );
    }

    let patch_data = keys_of(&PatchData {
        surface_id: SurfaceId::new("s"),
        set: std::collections::BTreeMap::new(),
        removals: Vec::new(),
    });
    for key in &patch_data {
        assert!(
            Generated::PatchData.text().contains(&format!("{key}:")),
            "PatchData.ts must carry the serde key {key}:\n{}",
            Generated::PatchData.text()
        );
    }

    // --- the four message variants -----------------------------------------
    let message = keys_of(&SurfaceMessage::CloseSurface {
        surface_id: SurfaceId::new("s"),
    });
    // A map value keeps its keys sorted; both keys are what matters.
    assert_eq!(message.len(), 2);
    assert!(message.contains(&"type".to_string()) && message.contains(&"surfaceId".to_string()));
    let open = keys_of(&SurfaceMessage::OpenSurface {
        surface_id: SurfaceId::new("s"),
        catalog_revision: String::new(),
        components: Vec::new(),
        data: serde_json::json!({}),
    });
    let patch_upserts = keys_of(&SurfaceMessage::PatchComponents {
        surface_id: SurfaceId::new("s"),
        upserts: Vec::new(),
        removals: Vec::new(),
    });
    let patch_values = keys_of(&SurfaceMessage::PatchData {
        surface_id: SurfaceId::new("s"),
        set: std::collections::BTreeMap::new(),
        removals: Vec::new(),
    });
    // The tag is a quoted discriminant, the payload keys are fields; each
    // must be present in the right spelling for its variant.
    for key in open.iter().chain(&patch_upserts).chain(&patch_values) {
        let text = Generated::SurfaceMessage.text();
        let present = if key == "type" {
            text.contains("\"type\": \"openSurface\"")
                && text.contains("\"type\": \"patchComponents\"")
                && text.contains("\"type\": \"patchData\"")
        } else {
            text.contains(&format!("{key}:"))
        };
        assert!(
            present,
            "SurfaceMessage.ts must carry the serde key {key}:\n{text}"
        );
    }

    // --- node tails ---------------------------------------------------------
    let actionable = keys_of(&view::ActionableNode {
        id: String::new(),
        children: Vec::new(),
        action: None,
    });
    for key in &actionable {
        assert!(
            Generated::ActionableNode.text().contains(key.as_str()),
            "ActionableNode.ts must carry {key}:\n{}",
            Generated::ActionableNode.text()
        );
        assert!(
            Generated::NodeFields.text().contains(key.as_str()),
            "NodeFields.ts must carry {key}:\n{}",
            Generated::NodeFields.text()
        );
    }

    // --- one wire node per kind, against its own binding --------------------
    let nodes = one_node_per_kind();
    let expected_files = [
        Generated::CardNode,
        Generated::RowNode,
        Generated::ColumnNode,
        Generated::StatCardNode,
        Generated::TrendChartNode,
        Generated::ButtonNode,
        Generated::TagNode,
        Generated::DividerNode,
        Generated::EmptyStateNode,
        Generated::TableNode,
        Generated::FilterBarNode,
        Generated::LoadMoreNode,
        Generated::PagerNode,
    ];
    // S2-5: `zip` stops at the SHORTER side, so deleting a row here silently
    // dropped that kind from the content pins while every test stayed green.
    // Pin the length against the catalogue and the two lists against each
    // other before walking them.
    assert_eq!(
        expected_files.len(),
        one_node_per_kind().len(),
        "the per-kind binding table must name one file per catalog kind"
    );
    assert_eq!(
        expected_files.len(),
        COMPONENT_KINDS.len(),
        "the per-kind binding table must cover COMPONENT_KINDS"
    );
    for (node, file) in nodes.iter().zip(expected_files) {
        let wire_keys = serde_json::to_value(node).unwrap();
        let wire_keys = wire_keys.as_object().unwrap();
        for key in wire_keys.keys() {
            // `kind` is the enum tag: it lives on the ComponentNode union and
            // is a quoted literal there, not a field of the per-kind struct.
            let present = if key == "kind" {
                Generated::ComponentNode
                    .text()
                    .contains(&format!("\"kind\": \"{}\"", node.kind()))
            } else {
                file.text().contains(&format!("{key}:"))
            };
            assert!(
                present,
                "{} must carry the serde key {key}:\n{}",
                file.file(),
                file.text()
            );
        }
        // The view twin carries the props (the tail is flattened into it).
        let view_twin = match file {
            Generated::CardNode => Generated::CardNodeView,
            Generated::RowNode => Generated::RowNodeView,
            Generated::ColumnNode => Generated::ColumnNodeView,
            Generated::StatCardNode => Generated::StatCardNodeView,
            Generated::TrendChartNode => Generated::TrendChartNodeView,
            Generated::ButtonNode => Generated::ButtonNodeView,
            Generated::TagNode => Generated::TagNodeView,
            Generated::EmptyStateNode => Generated::EmptyStateNodeView,
            Generated::TableNode => Generated::TableNodeView,
            Generated::FilterBarNode => Generated::FilterBarNodeView,
            Generated::LoadMoreNode => Generated::LoadMoreNodeView,
            Generated::PagerNode => Generated::PagerNodeView,
            _ => Generated::DividerNodeView,
        };
        let view = ComponentNodeView::of(node);
        let view_keys = keys_of(&view);
        for key in &view_keys {
            if key == "kind" {
                // The tag lives on the `ComponentNodeView` union, not on the
                // per-kind struct (a `ts(type)` override drops it from serde).
                assert!(
                    Generated::ComponentNodeView
                        .text()
                        .contains(&format!("\"kind\": \"{}\"", node.kind())),
                    "ComponentNodeView.ts must carry the discriminant {}",
                    node.kind()
                );
                continue;
            }
            // The flattened tail appears as bare names, the props as `name:`.
            assert!(
                view_twin.text().contains(key),
                "{} must carry the view key {key}:\n{}",
                view_twin.file(),
                view_twin.text()
            );
        }
    }

    // --- series types ------------------------------------------------------
    let pen = keys_of(&TrendPen {
        label: String::new(),
        data: Vec::new(),
        thresholds: None,
    });
    for key in &pen {
        assert!(
            Generated::TrendPen.text().contains(key.as_str()),
            "TrendPen.ts must carry {key}:\n{}",
            Generated::TrendPen.text()
        );
    }
    let point = keys_of(&TrendPoint {
        time: 0.0,
        value: 0.0,
    });
    for key in &point {
        assert!(
            Generated::TrendPoint.text().contains(&format!("{key}:")),
            "TrendPoint.ts must carry {key}:\n{}",
            Generated::TrendPoint.text()
        );
    }
    let action = keys_of(&TypedAction {
        event: String::new(),
        context: std::collections::BTreeMap::new(),
    });
    for key in &action {
        assert!(
            Generated::TypedAction.text().contains(&format!("{key}:")),
            "TypedAction.ts must carry {key}:\n{}",
            Generated::TypedAction.text()
        );
    }

    // --- hand-written signatures ------------------------------------------
    //
    // These catch the case where a field's *rendered* type changes while its
    // key stays put: a `ts(as = "Vec<u64>")` on `PatchData::removals` keeps
    // the key `removals` and only rewrites the type to `Array<bigint>`, which
    // no key-set check can see (M-H, M-J).
    //
    // Each fragment is asserted against TWO targets:
    //
    //   (a) the live rendering, `rendered(name)` — what the CURRENT Rust
    //       declarations produce right now, via `TS::export_to_string`
    //       (in memory, no file: nothing to race with the export tests);
    //   (b) the committed text, `name.text()` — what the repository ships.
    //
    // Both are needed and neither covers the other: a `ts(as)` edit with no
    // regeneration passes (b) and fails (a); a regeneration that was never
    // committed passes (a) and fails (b); a matching pair passes both. Before
    // R6 this test only looked at (b), so a Rust-side override with the
    // bindings left alone stayed green — it was reading frozen pre-edit text.
    for name in ALL_GENERATED {
        let fragments = fragments_for(name);
        for fragment in fragments {
            // (a) live rendering of the current Rust declaration
            let live = rendered(name);
            assert!(
                live.contains(fragment),
                "{}: the live Rust declaration must render `{fragment}`\n--- current rendering ---\n{live}",
                name.file()
            );
            // (b) the binding as committed
            let committed = name.text();
            assert!(
                committed.contains(fragment),
                "{} must render `{fragment}`\n--- committed ---\n{committed}",
                name.file()
            );
        }
    }
}

/// The hand-written signature fragments each binding must render.
///
/// Exhaustive on purpose: every `Generated` variant must name its fragments
/// here, so adding a binding and forgetting to pin it is a compile error
/// rather than a quietly thinner test. The R6 regression is what this is for:
/// `PatchData` had drifted out of a slice-literal table and nothing failed.
#[cfg(feature = "ts")]
const fn fragments_for(name: Generated) -> &'static [&'static str] {
    match name {
        Generated::PatchData => &[
            r#"surfaceId: SurfaceId,"#,
            r#"set: Record<string, unknown>,"#,
            r#"removals: Array<string>,"#,
        ],
        Generated::SurfaceMessage => &[
            r#""type": "openSurface""#,
            r#""type": "closeSurface""#,
            r#"surfaceId: SurfaceId,"#,
            r#"catalogRevision: string,"#,
            r#"components: Array<ComponentNodeView>,"#,
            r#"data: unknown,"#,
        ],
        Generated::ComponentNode => &[
            r#""kind": "card""#,
            r#""kind": "divider""#,
            r#"& CardNode"#,
            r#"& DividerNode"#,
        ],
        Generated::ComponentNodeView => &[r#"& CardNodeView"#, r#"& DividerNodeView"#],
        Generated::NodeFields => &[r#"id: string,"#, r#"children: Array<string>,"#],
        Generated::ActionableNode => &[
            r#"id: string,"#,
            r#"children: Array<string>,"#,
            r#"action?: TypedAction | null,"#,
        ],
        Generated::SurfaceId => &[r#"export type SurfaceId = string;"#],
        Generated::RowNode => &[r#"gap: FlexGap,"#, r#"wrap: Wrap,"#, r#"align: Align,"#],
        Generated::RowNodeView => &[r#"gap: FlexGap,"#, r#"wrap: Wrap,"#, r#"align: Align,"#],
        Generated::CardNodeView => &[r#"title?: string,"#, r#"padded: boolean,"#],
        Generated::TrendChartNode => &[
            r#"pens: Array<TrendPen>,"#,
            r#"height: string,"#,
            r#"timeWindowMs: number,"#,
            r#"showThresholds: boolean,"#,
        ],
        Generated::TrendPoint => &[r#"time: number,"#, r#"value: number,"#],
        Generated::ButtonNode => &[
            r#"id: string,"#,
            r#"children: Array<string>,"#,
            r#"action?: TypedAction | null,"#,
            r#"label: string,"#,
            r#"variant: ButtonVariant,"#,
            r#"disabled: boolean,"#,
        ],
        Generated::CardNode => &[r#"title?: string | null,"#, r#"padded: boolean,"#],
        Generated::ColumnNode => &[r#"gap: FlexGap,"#, r#"align: Align,"#],
        Generated::DividerNode => &[r#"id: string,"#, r#"children: Array<string>,"#],
        Generated::EmptyStateNode => &[
            r#"title?: string | null,"#,
            r#"description?: string | null,"#,
            r#"icon?: SurfaceIcon | null,"#,
            r#"loading: boolean,"#,
            r#"fit: EmptyStateFit,"#,
            r#"boxed: boolean,"#,
        ],
        Generated::EmptyStateNodeView => &[
            r#"title?: string,"#,
            r#"description?: string,"#,
            r#"icon?: SurfaceIcon,"#,
            r#"loading: boolean,"#,
            r#"fit: EmptyStateFit,"#,
            r#"boxed: boolean,"#,
        ],
        Generated::EmptyStateFit => &[r#"export type EmptyStateFit = "page" | "fill";"#],
        Generated::SurfaceIcon => &[
            r#"export type SurfaceIcon = "arrow-right""#,
            r#""package""#,
            r#""upload";"#,
        ],
        Generated::StatCardNode => &[
            r#"label: string,"#,
            r#"value: string,"#,
            r#"tone: StatTone,"#,
            r#"hint?: string | null,"#,
            r#"unit?: string | null,"#,
            r#"pct?: number | null,"#,
        ],
        Generated::TagNode => &[r#"label: string,"#, r#"variant: TagVariant,"#],
        Generated::PatchComponents => &[
            r#"surfaceId: SurfaceId,"#,
            r#"upserts: Array<ComponentNode>,"#,
            r#"removals: Array<string>,"#,
        ],
        Generated::StatCardNodeView => &[
            r#"label: string,"#,
            r#"value: string,"#,
            r#"tone: StatTone,"#,
            r#"hint?: string,"#,
            r#"unit?: string,"#,
            r#"pct?: number,"#,
        ],
        Generated::TrendChartNodeView => &[
            r#"pens: Array<TrendPen>,"#,
            r#"height: string,"#,
            r#"timeWindowMs: number,"#,
            r#"showThresholds: boolean,"#,
        ],
        Generated::ButtonNodeView => &[
            r#"label: string,"#,
            r#"variant: ButtonVariant,"#,
            r#"disabled: boolean,"#,
        ],
        Generated::TagNodeView => &[r#"label: string,"#, r#"variant: TagVariant,"#],
        Generated::ColumnNodeView => &[r#"gap: FlexGap,"#, r#"align: Align,"#],
        Generated::DividerNodeView => &[r#"id: string,"#, r#"children: Array<string>,"#],
        Generated::TrendPen => &[
            r#"label: string,"#,
            r#"data: Array<TrendPoint>,"#,
            r#"thresholds?: TrendThresholds,"#,
        ],
        Generated::TrendThresholds => &[
            r#"hh?: number,"#,
            r#"h?: number,"#,
            r#"l?: number,"#,
            r#"ll?: number,"#,
        ],
        Generated::TypedAction => &[
            r#"event: string,"#,
            r#"context: { [key in string]: string },"#,
        ],
        Generated::StatTone => &[
            r#"export type StatTone = "success" | "warning" | "error" | "info" | "primary" | "muted";"#,
        ],
        Generated::ButtonVariant => &[
            r#"export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "outline";"#,
        ],
        Generated::TagVariant => &[
            r#"export type TagVariant = "default" | "primary" | "success" | "warning" | "danger" | "info";"#,
        ],
        Generated::Wrap => &[r#"export type Wrap = "noWrap" | "wrap" | "wrapReverse";"#],
        Generated::Align => {
            &[r#"export type Align = "start" | "center" | "end" | "stretch" | "baseline";"#]
        }
        Generated::FlexGap => &[r#""gap1""#, r#""gap8""#, r#""none""#],
        Generated::TableNode => &[
            r#"columns: Array<TableColumn>,"#,
            r#"rows: Array<TableRow>,"#,
            r#"caption?: string | null,"#,
            r#"size: TableSize,"#,
            r#"bordered: boolean,"#,
            r#"striped: boolean,"#,
            r#"hover: boolean,"#,
            r#"sortable: boolean,"#,
            r#"selectable: boolean,"#,
            r#"draggable: boolean,"#,
            r#"copyCells?: boolean | null,"#,
            r#"manageable: boolean,"#,
            r#"emptyText?: string | null,"#,
        ],
        Generated::TableNodeView => &[
            r#"columns: Array<TableColumn>,"#,
            r#"rows: Array<TableRow>,"#,
            r#"caption?: string,"#,
            r#"copyCells?: boolean,"#,
            r#"emptyText?: string,"#,
        ],
        Generated::TableColumn => &[
            r#"key: string,"#,
            r#"title: string,"#,
            r#"width?: string,"#,
            r#"sortable: boolean,"#,
            r#"align?: ColumnAlign,"#,
            r#"copyable?: boolean,"#,
            r#"singleLine: boolean,"#,
            r#"minWidth?: string,"#,
        ],
        Generated::TableRow => &[
            r#"key?: string,"#,
            r#"cells: Array<string>,"#,
            r#"actions: TableRowActions,"#,
        ],
        Generated::TableSize => &[r#"export type TableSize = "small" | "medium" | "large";"#],
        Generated::TableRowActions => {
            &[r#"export type TableRowActions = "on" | "disabled" | "off";"#]
        }
        Generated::SortDirection => {
            &[r#"export type SortDirection = "none" | "ascending" | "descending";"#]
        }
        Generated::ColumnAlign => &[r#"export type ColumnAlign = "left" | "center" | "right";"#],
        Generated::ColumnSticky => &[r#"export type ColumnSticky = "start" | "end";"#],
        Generated::FilterBarNode => &[
            r#"mode: FilterBarMode,"#,
            r#"activeCount: number,"#,
            r#"label?: string | null,"#,
            r#"disabled: boolean,"#,
        ],
        Generated::FilterBarNodeView => &[
            r#"mode: FilterBarMode,"#,
            r#"activeCount: number,"#,
            r#"label?: string,"#,
            r#"disabled: boolean,"#,
        ],
        Generated::FilterBarMode => &[r#"export type FilterBarMode = "inline" | "popover";"#],
        Generated::LoadMoreNode => &[
            r#"state: LoadMoreState,"#,
            r#"shown?: number | null,"#,
            r#"total?: number | null,"#,
        ],
        Generated::LoadMoreNodeView => &[
            r#"state: LoadMoreState,"#,
            r#"shown?: number,"#,
            r#"total?: number,"#,
        ],
        Generated::LoadMoreState => &[r#"export type LoadMoreState = "idle" | "loading" | "end";"#],
        Generated::PaginationSize => {
            &[r#"export type PaginationSize = "small" | "medium" | "large";"#]
        }
        Generated::PagerNode => &[
            r#"page: number,"#,
            r#"pageCount: number,"#,
            r#"siblings: number,"#,
        ],
        Generated::PagerNodeView => &[
            r#"page: number,"#,
            r#"pageCount: number,"#,
            r#"siblings: number,"#,
        ],
    }
}

/// The cross-language golden: one JSON document decodes into the wire types,
/// and the view that the generated patterns describe encodes back to the same
/// document. Any divergence between `SurfaceMessage` / `ComponentNode` and
/// `SurfaceMessageView` / `ComponentNodeView` shows up as a diff here.
#[cfg(feature = "ts")]
#[test]
fn view_patterns_encode_the_wire_document() {
    let wire = demo_screen();
    let message: SurfaceMessage = serde_json::from_value(wire.clone()).unwrap();
    let view = message.view();
    assert_eq!(
        serde_json::to_value(&view).unwrap(),
        wire,
        "the generated view must encode to the wire document"
    );

    let SurfaceMessage::OpenSurface { components, .. } = &message else {
        panic!("the demo screen is an openSurface");
    };
    for node in components {
        let view = ComponentNodeView::of(node);
        assert_eq!(
            serde_json::to_value(&view).unwrap(),
            serde_json::to_value(node).unwrap(),
            "the view of a `{}` node must encode to the wire node",
            node.kind()
        );
    }

    let patch = json!({
        "type": "patchComponents",
        "surfaceId": "surface-demo",
        "upserts": [{"kind": "tag", "id": "t", "label": "x", "variant": "info", "children": []}],
        "removals": ["rule"]
    });
    let message: SurfaceMessage = serde_json::from_value(patch.clone()).unwrap();
    assert_eq!(serde_json::to_value(message.view()).unwrap(), patch);

    let close = json!({"type": "closeSurface", "surfaceId": "surface-demo"});
    let message: SurfaceMessage = serde_json::from_value(close.clone()).unwrap();
    assert_eq!(serde_json::to_value(message.view()).unwrap(), close);
}
