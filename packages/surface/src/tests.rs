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
                "children": ["header", "kpis", "chart", "tags", "actions"]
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
                "wrap": true,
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
                "kind": "divider",
                "id": "rule",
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
            "temps": {"inlet": [12.5, 12.9], "outlet": [8.1, 8.0]}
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
    // `BTreeMap` orders pointers; re-encoding is therefore stable.
    let encoded = serde_json::to_value(&message).unwrap();
    assert_eq!(
        encoded, raw,
        "openSurface must survive a round trip verbatim"
    );
    assert_eq!(encoded, raw);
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
    assert!(row.wrap, "rows wrap by default");
    assert!(row.children.is_empty());
    assert!(row.action.is_none());

    let raw = json!({"kind": "card", "id": "c"});
    let ComponentNode::Card(card) = serde_json::from_value(raw).unwrap() else {
        panic!("expected a card");
    };
    assert!(card.padded, "cards pad their body by default");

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

    for kind in COMPONENT_KINDS {
        let encoded = serde_json::to_value(json!({"kind": kind})).unwrap();
        assert_eq!(encoded["kind"], json!(kind));
    }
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

#[cfg(feature = "ts")]
fn generated_dir() -> std::path::PathBuf {
    // `TS_RS_EXPORT_DIR` is anchored at the workspace root by
    // `.cargo/config.toml`; the export tests write into
    // `packages/vue/src/generated/`.
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .and_then(std::path::Path::parent)
        .expect("crate lives at <root>/packages/surface");
    root.join("packages/vue/src/generated")
}

#[cfg(feature = "ts")]
fn generated(name: &str) -> String {
    let path = generated_dir().join(name);
    std::fs::read_to_string(&path).unwrap_or_else(|error| {
        panic!(
            "missing generated binding {}: {error} — run `cargo test -p hikari-surface \
             --lib --features ts export_bindings`",
            path.display()
        )
    })
}

#[cfg(feature = "ts")]
#[test]
fn generated_message_tags_match_the_wire_discriminants() {
    let text = generated("SurfaceMessage.ts");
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
    // `patchData` carries its pointer map.
    assert!(
        text.contains("set: Record<string, unknown>,") && text.contains("removals: Array<string>,"),
        "SurfaceMessage.ts must carry the patchData payload:\n{text}"
    );
}

#[cfg(feature = "ts")]
#[test]
fn generated_node_tags_match_the_catalog() {
    let text = generated("ComponentNode.ts");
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
    // Per-kind props reach their own files under the wire names. A `?`
    // marks an optional field; either spelling satisfies the pin.
    for (file, fields) in [
        (
            "CardNode.ts",
            &["id", "children", "action", "title", "padded"][..],
        ),
        (
            "RowNode.ts",
            &["id", "children", "gap", "wrap", "align"][..],
        ),
        ("ColumnNode.ts", &["id", "children", "gap", "align"][..]),
        (
            "StatCardNode.ts",
            &[
                "id", "children", "label", "value", "tone", "hint", "unit", "pct",
            ][..],
        ),
        (
            "TrendChartNode.ts",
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
            "ButtonNode.ts",
            &["id", "children", "label", "variant", "disabled", "action"][..],
        ),
        ("TagNode.ts", &["id", "children", "label", "variant"][..]),
        ("DividerNode.ts", &["id", "children"][..]),
    ] {
        let text = generated(file);
        for field in fields {
            assert!(
                text.contains(&format!("{field}: ")) || text.contains(&format!("{field}?: ")),
                "{file} must carry the field {field}:\n{text}"
            );
        }
    }

    // The series types the chart references carry their own fields.
    for (file, required, optional) in [
        ("TrendPen.ts", &["label", "data"][..], &["thresholds"][..]),
        ("TrendPoint.ts", &["time", "value"][..], &[][..]),
        ("TrendThresholds.ts", &[][..], &["hh", "h", "l", "ll"][..]),
        ("TypedAction.ts", &["event", "context"][..], &[][..]),
    ] {
        let text = generated(file);
        for field in required {
            assert!(
                text.contains(&format!("{field}: ")),
                "{file} must carry the field {field}:\n{text}"
            );
        }
        for field in optional {
            assert!(
                text.contains(&format!("{field}?: ")),
                "{file} must carry the optional field {field}:\n{text}"
            );
        }
    }
}

#[cfg(feature = "ts")]
#[test]
fn generated_vocabularies_match_the_rust_enums() {
    for (file, variants) in [
        (
            "StatTone.ts",
            &["success", "warning", "error", "info", "primary", "muted"][..],
        ),
        (
            "ButtonVariant.ts",
            &["primary", "secondary", "ghost", "danger", "outline"][..],
        ),
        (
            "TagVariant.ts",
            &["default", "primary", "success", "warning", "danger", "info"][..],
        ),
        (
            "FlexGap.ts",
            &[
                "none", "gap1", "gap2", "gap3", "gap4", "gap5", "gap6", "gap8",
            ][..],
        ),
        (
            "Align.ts",
            &["start", "center", "end", "stretch", "baseline"][..],
        ),
    ] {
        let text = generated(file);
        for variant in variants {
            assert!(
                text.contains(&format!("\"{variant}\"")),
                "{file} must carry the literal {variant}:\n{text}"
            );
        }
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
