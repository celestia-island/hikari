//! The documented import block must reach the glyph primitive.
//!
//! `docs/<locale>/components/icon.md` opens every host with
//!
//!     use hikari_components::*;
//!     use hikari_components::prelude::*;
//!
//! and then names the mirror of Vue `HkIcon`. #1815/#1819 shipped two types
//! that passed their own tests and were still unreachable from that block; the
//! cure each time was a compile-level probe named after the type, because a
//! missing prelude row is an E0422/E0433 in the HOST, not in this crate.
//!
//! MUT: delete the `pub use crate::utils::{GlyphBox, GlyphMechanism, GlyphSize,
//! HkIcon, HkIconProps, IconSize, IconTone};` row from `src/prelude.rs` → every field construction
//! below fails with "cannot find … in this scope". The props is built FIELD BY
//! FIELD on purpose: a `..Default::default()` would keep compiling if a field's
//! type stopped being re-exported, which is the failure this file exists to
//! catch. That includes the Shape C rows (`GlyphMechanism`, `GlyphBox`).

use hikari_components::prelude::*;

#[test]
fn the_glyph_primitive_is_reachable_from_the_documents_import_block() {
    // The component, its props, and the three value types the props carry.
    let node = HkIcon(HkIconProps {
        icon: MdiIcon::Cog,
        size: GlyphSize::Rung(IconSize::S24),
        tone: Some(IconTone::Primary),
        svg_class: String::new(),
        // The Shape C channel's three fields, also named on purpose: a host
        // that cannot reach `GlyphMechanism` / `GlyphBox` cannot express a
        // parent-CSS-sized glyph.
        mechanism: GlyphMechanism::Intrinsic,
        glyph_box: GlyphBox::Span,
        svg_attr_host: true,
        stroke_width: None,
    });

    let html = node.render_to_html();
    assert!(
        html.starts_with(r#"<span class="hk-icon hk-icon-24 hk-icon-primary""#),
        "{html}"
    );
    assert!(html.contains("lucide lucide-cog-icon lucide-cog"), "{html}");

    // The TONELESS form (`color` unset in Vue): the class list stops after the
    // rung — no trailing space, no tone class — and the glyph still draws.
    let plain = HkIcon(HkIconProps {
        icon: MdiIcon::Cog,
        size: GlyphSize::Rung(IconSize::S16),
        tone: None,
        svg_class: String::new(),
        // The Shape C channel's three fields, also named on purpose: a host
        // that cannot reach `GlyphMechanism` / `GlyphBox` cannot express a
        // parent-CSS-sized glyph.
        mechanism: GlyphMechanism::Intrinsic,
        glyph_box: GlyphBox::Span,
        svg_attr_host: true,
        stroke_width: None,
    })
    .render_to_html();
    assert!(
        plain.starts_with(r#"<span class="hk-icon hk-icon-16""#),
        "the toneless wrapper is `hk-icon` + the rung and nothing else: {plain}"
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
        assert!(!plain.contains(tone), "unexpected {tone}: {plain}");
    }
    assert!(
        plain.contains("lucide lucide-cog-icon lucide-cog"),
        "{plain}"
    );

    // The EXACT channel: a raw lucide size, on the svg's attributes, with no
    // rung class on the wrapper. A host that cannot name `GlyphSize::Exact`
    // cannot express the mechanism Vue's own icons use.
    let exact = HkIcon(HkIconProps {
        icon: MdiIcon::Calendar,
        size: GlyphSize::Exact(13),
        tone: None,
        svg_class: String::new(),
        // The Shape C channel's three fields, also named on purpose: a host
        // that cannot reach `GlyphMechanism` / `GlyphBox` cannot express a
        // parent-CSS-sized glyph.
        mechanism: GlyphMechanism::Intrinsic,
        glyph_box: GlyphBox::Span,
        svg_attr_host: true,
        stroke_width: None,
    })
    .render_to_html();
    assert!(
        exact.starts_with(r#"<span class="hk-icon""#),
        "the exact wrapper claims no rung: {exact}"
    );
    assert!(
        exact.contains(r#"width="13" height="13""#),
        "the exact size rides the svg's attributes: {exact}"
    );
    for (_, _, rung) in [
        (IconSize::S16, 16, "hk-icon-16"),
        (IconSize::S20, 20, "hk-icon-20"),
        (IconSize::S24, 24, "hk-icon-24"),
        (IconSize::S32, 32, "hk-icon-32"),
        (IconSize::S40, 40, "hk-icon-40"),
        (IconSize::S48, 48, "hk-icon-48"),
        (IconSize::S64, 64, "hk-icon-64"),
    ] {
        assert!(!exact.contains(rung), "exact claims {rung}: {exact}");
    }
}

#[test]
fn every_size_rung_and_tone_is_preluded() {
    // Naming each rung/tone compiles only while the enums keep their arms —
    // a rung dropped from `IconSize` is an E0599 here, not a silent render.
    let rungs = [
        IconSize::S16,
        IconSize::S20,
        IconSize::S24,
        IconSize::S32,
        IconSize::S40,
        IconSize::S48,
        IconSize::S64,
    ];
    let px: Vec<u32> = rungs.iter().map(|size| size.px()).collect();
    assert_eq!(px, vec![16, 20, 24, 32, 40, 48, 64]);
    assert_eq!(IconSize::default(), IconSize::S20);

    // The rungs, as the `GlyphSize` the props actually carries: the same seven
    // numbers and no drift between the two spellings.
    let glyph_px: Vec<u32> = rungs
        .iter()
        .map(|size| GlyphSize::Rung(*size).px())
        .collect();
    assert_eq!(glyph_px, px);
    assert_eq!(GlyphSize::default(), GlyphSize::Rung(IconSize::S20));

    let tones = [
        IconTone::Primary,
        IconTone::Secondary,
        IconTone::Accent,
        IconTone::Success,
        IconTone::Warning,
        IconTone::Danger,
        IconTone::Muted,
    ];
    let names: Vec<&str> = tones.iter().map(|tone| tone.class_name()).collect();
    assert_eq!(
        names,
        vec![
            "hk-icon-primary",
            "hk-icon-secondary",
            "hk-icon-accent",
            "hk-icon-success",
            "hk-icon-warning",
            "hk-icon-danger",
            "hk-icon-muted",
        ]
    );
}
