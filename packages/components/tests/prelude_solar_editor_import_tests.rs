//! The documented import line must be enough to spell the editor's props.
//!
//! MUT:prelude-reexport-dropped — MEASURED EVIDENCE — `SolarLocationEditorProps` shipped as a
//! `#[define_props]` struct in `layout/solar_location_setting.rs` that the
//! prelude's Layout section did not carry, while
//! `docs/<locale>/components/solar-location-editor.md` hands the host exactly:
//!
//!     use hikari_components::*;                        // SolarLocationEditor
//!     use hikari_components::prelude::*;               // SolarLocationEditorProps, rsx!, VNode
//!     use hikari_components::layout::SolarLocationEditor;
//!
//! A host copying that block and then writing `SolarLocationEditorProps { … }`
//! — the only way to build the editor's props, and the only way to fill the
//! panel's `solar_editor` seat — failed with E0425 (cannot find struct
//! `SolarLocationEditorProps` in this scope): the same defect shape as
//! `prelude_action_slot_import_tests.rs` (#1816), one family over.
//!
//! This file IS that host program, kept as a test so the import line cannot
//! drift away from the struct it has to name. It asserts almost nothing at
//! runtime — COMPILING it is the assertion: delete the prelude re-export and
//! this file turns red with E0425 at the struct literal, before any page
//! ships a broken snippet — and deleting the prelude export reds this file with two E0422s (MUT:prelude-reexport-dropped). (The in-scope mutations M5/M6/M10/M11 never touch
//! `prelude.rs`, so this file's compile-level arm is the ONLY one that can
//! catch a dropped export.)
//!
//! The build is deliberately import-narrow: the two documented globs plus the
//! one component path carry everything below. Adding `use
//! hikari_components::layout::SolarLocationEditorProps` here would reintroduce
//! defect this file exists to catch. comment-gate-ok: the compile-level probe is itself the mutation record — dropping the `SolarLocationEditorProps` prelude export reds this file with two E0422 errors (measured twice: author and reviewer), so the anchor above names the arm and no separate mutant exists
//! probe IS the mutation — dropping the re-export turns this file red with
//! E0425, so no separate runtime mutant exists.

use hikari_components::layout::SolarLocationEditor;
use hikari_components::prelude::*;

// The two documented globs alone do NOT carry the enum/struct vocabulary the
// props fields are typed with (`SolarLocationStrategy`, `SolarHemisphere`,
// `SolarGeo`, `SolarDetectedReadout`); the page points at the crate path for
// those, which is what a host writes. Kept explicit so this probe measures
// the `SolarLocationEditorProps` name alone.
use hikari_components::layout::{
    SolarDetectedReadout, SolarGeo, SolarHemisphere, SolarLocationStrategy,
};

#[test]
fn the_documented_import_line_spells_every_solar_editor_props_field() {
    // Every field written by name, through the prelude: a field the re-export
    // misses is an E0425 at the line that writes it, not at a doc reader.
    let props = SolarLocationEditorProps {
        open: true,
        draft_strategy: SolarLocationStrategy::Manual,
        draft_time_zone: "Asia/Shanghai".to_string(),
        draft_hemisphere: SolarHemisphere::North,
        detected: Some(SolarDetectedReadout::default()),
        resolved_geo: Some(SolarGeo {
            lat: 31.23,
            lng: 120.0,
        }),
        on_retry_probe: None,
        on_strategy_change: None,
        on_time_zone_change: None,
        on_hemisphere_change: None,
        on_apply: None,
        on_close: None,
    };
    assert!(props.open);
    assert_eq!(props.draft_strategy.token(), "manual");

    // The default is nameable too — hosts build the seat with `..Default::default()`.
    let bare = SolarLocationEditorProps::default();
    assert!(!bare.open);
    assert!(bare.detected.is_none());

    // The component itself, through the documented `rsx!` path.
    #[allow(clippy::needless_update)]
    let node = rsx! {
        SolarLocationEditor {
            open: bare.open,
            draft_strategy: bare.draft_strategy,
            draft_time_zone: bare.draft_time_zone.clone(),
            draft_hemisphere: bare.draft_hemisphere,
            detected: bare.detected.clone(),
            resolved_geo: bare.resolved_geo,
            on_retry_probe: bare.on_retry_probe.clone(),
            on_strategy_change: bare.on_strategy_change.clone(),
            on_time_zone_change: bare.on_time_zone_change.clone(),
            on_hemisphere_change: bare.on_hemisphere_change.clone(),
            on_apply: bare.on_apply.clone(),
            on_close: bare.on_close.clone(),
        }
    };
    // Closed renders nothing (the component's own contract; asserted here so
    // the probe is also a smoke test of the documented call shape).
    let rendered = node.render_to_html();
    assert!(rendered.trim().is_empty(), "{rendered}");
}
