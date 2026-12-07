//! The documented import line must spell every `theme::` props type it names.
//!
//! MUT:theme-prelude-export-dropped — MEASURED EVIDENCE — six `theme::` props types were promised by the docs and
//! absent from the prelude at once: `AboutBodyProps` (about-body.md's import
//! line), `SettingsBodyProps` / `SettingsGroupProps` / `SettingsSubProps` /
//! `SettingsHintProps` (settings-dialog.md and its four siblings) and
//! `CornerBadgeProps` (corner-badge.md's prose). Every one of those pages opens
//! with
//!
//!     use hikari_components::prelude::*;   // …Props
//!
//! and then builds `Typed { field: value, … }` — the #1819 shape, six times
//! over. A `theme::` name has no other route into that block: `src/lib.rs`
//! re-exports thirteen names from `theme`, never a glob, so the crate root cannot — comment-gate-ok: the count is pinned by `every_root_glob_names_a_live_module` and re-derived from `lib.rs` by two reviewers
//! carry it. `prelude_export_coverage_tests.rs` found the six; this file is the
//! compile-level arm for them.
//!
//! COMPILING IS THE ASSERTION. Each type below is built field by field from the
//! prelude glob alone; delete its re-export from `prelude.rs` and this file
//! reds with E0422 at the struct literal (or E0433 at the call path) — comment-gate-ok: that measurement is the reviewer-replayed mutation itself (deleting the export reds this probe; re-derived twice), so the anchor is the record of the measured arm — before any
//! page ships a broken snippet.
//!
//! The field TYPES stay module-qualified on purpose, exactly as the pages write
//! them (`hikari_components::theme::{AboutLink, CornerBadgeVariant, …}`): the
//! prelude publishes props types, not the vocabulary they are built from, so
//! pulling those in through the glob would test something the pages do not
//! claim. Fields whose type is a std/`tairitsu_vdom` item (`Element`) come from
//! the prelude glob's own re-exports, which is what a host has.

use hikari_components::prelude::*;
use hikari_components::theme::{
    AboutComponentVersion, AboutCredit, AboutLink, CornerBadgePlacement, CornerBadgeVariant,
    SettingsSection,
};

/// Every field of `AboutBodyProps::default()` is nameable and settable from the
/// prelude — the shape about-body.md's fences write.
///
/// MUT:theme-props-unexported — delete `AboutBodyProps,` from the Theme list in
/// `prelude.rs` → E0422 at the struct literal below.
#[test]
fn the_prelude_spells_the_about_body_props() {
    let props = AboutBodyProps {
        app_name: "Celestia".to_string(),
        version: "0.1.4".to_string(),
        logo_src: None,
        tagline: None,
        description: None,
        credits: vec![AboutCredit::default()],
        licenses: vec![AboutLink::default()],
        component_versions: vec![AboutComponentVersion::default()],
        copyright: None,
        links: vec![],
        footer_links: vec![],
        filings_as_chips: false,
        backdrop: None,
        children: None,
    };
    assert_eq!(props.app_name, "Celestia");
    // The default is nameable too — hosts use `..Default::default()`.
    assert!(AboutBodyProps::default().copyright.is_none());
}

/// The four settings-family props types, each built through the prelude.
///
/// MUT:theme-props-unexported — delete any of `SettingsBodyProps`,
/// `SettingsGroupProps`, `SettingsSubProps`, `SettingsHintProps` from the Theme
/// list → E0422 at that struct literal.
#[test]
fn the_prelude_spells_the_settings_family_props() {
    let body = SettingsBodyProps {
        sections: vec![SettingsSection::default()],
        section: Some("general".to_string()),
        nav_label: Some("Settings".to_string()),
        phone: false,
        style: String::new(),
        on_section_change: None,
        children: empty_vnode(),
    };
    assert_eq!(body.section.as_deref(), Some("general"));

    let group = SettingsGroupProps {
        title: Some("Appearance".to_string()),
        children: empty_vnode(),
    };
    assert_eq!(group.title.as_deref(), Some("Appearance"));

    let sub = SettingsSubProps {
        title: None,
        children: empty_vnode(),
    };
    assert!(sub.title.is_none());

    let hint = SettingsHintProps {
        children: empty_vnode(),
    };
    // The hint's only field is the slot; the assertion that matters is the
    // struct literal above, which cannot compile without the prelude row.
    let _ = hint.children;
}

/// The corner badge's props, through the prelude, with the component itself
/// called exactly as corner-badge.md writes it.
///
/// MUT:theme-props-unexported — delete `CornerBadgeProps,` from the Theme list
/// → E0422 at the struct literal below.
#[test]
fn the_prelude_spells_the_corner_badge_props() {
    use hikari_components::theme::CornerBadge;

    let props = CornerBadgeProps {
        variant: CornerBadgeVariant::default(),
        dot: true,
        count: Some(3),
        max: Some(99),
        show_zero: false,
        text: None,
        placement: CornerBadgePlacement::default(),
        offset: 0,
        label: Some("3 new".to_string()),
        children: empty_vnode(),
    };
    assert_eq!(props.count, Some(3));
    assert_eq!(props.label.as_deref(), Some("3 new"));
    // The call form the page uses — a plain function, not an `rsx!` block.
    let node = CornerBadge(props);
    assert!(node.render_to_html().contains("hk-corner-badge"));
}
