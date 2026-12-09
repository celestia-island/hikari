//! SSR contracts for the wave-2 exact-size migration.
//!
//! The glyph primitive gained an EXACT channel (`GlyphSize::Exact(px)`) so a
//! mirror can render what Vue actually renders for a raw lucide icon: the
//! pixel number as the `<svg>`'s `width`/`height` ATTRIBUTES, with no
//! `hk-icon-{rung}` class on the wrapper. The primitive's own unit tests pin
//! the mechanism; this file pins the SITES — the components a host mounts.
//!
//! Every assertion here is a rendered-document assertion (`render_to_html`,
//! the hydration path the crate documents), not a source grep: a site whose
//! glyph silently reverted to the legacy `div.hk-icon` (inline px, rung-less
//! wrapper) or to an 18px rung reds here. comment-gate-ok: header summary of the anchored tests below, not a new claim.
//!
//! MUT: `markdown_editor`'s toolbar back to `size: 18` (the legacy int-px
//! glyph) → the 16px assertion fails; a status_bar row back to the legacy
//! `Icon { size: 12 }` → the svg-attribute assertion fails (`div.hk-icon`
//! carries inline `style="width:12px;height:12px;"` and its svg says 24).

use hikari_components::layout::status_bar::StatusBar;
use hikari_components::prelude::*;
use hikari_components::production::{MarkdownEditor, MarkdownEditorProps};

fn render(node: Element) -> String {
    node.render_to_html()
}

/// The seven rung classes, so a negative assertion covers ALL of them rather
/// than the one rung a size happens to be nearest.
const RUNGS: [&str; 7] = [
    "hk-icon-16",
    "hk-icon-20",
    "hk-icon-24",
    "hk-icon-32",
    "hk-icon-40",
    "hk-icon-48",
    "hk-icon-64",
];

/// The MarkdownEditor toolbar draws its action glyphs at Vue's 16px.
///
/// Vue: `HkMarkdownEditor.tsx:375` renders `h(action.icon, { size: 16 })` for
/// every toolbar action — a RAW lucide component, i.e. `width="16"
/// height="16"` on its svg, no rung. The mirror used to paint 18 (`size: 18`
/// on six legacy sites), a real 2px drift the user ruled to fix.
#[test]
fn markdown_editor_toolbar_glyphs_draw_at_sixteen_pixels() {
    let html = render(MarkdownEditor(MarkdownEditorProps {
        toolbar: true,
        ..Default::default()
    }));

    // Every toolbar glyph: the exact 16px svg attribute pair.
    let sixteen = html.matches(r#"width="16" height="16""#).count();
    assert!(
        sixteen >= 5,
        "expected the five glyph-bearing toolbar actions at 16px, found {sixteen}: {html}"
    );
    // …and nothing left at the old 18px drift.
    assert!(
        !html.contains(r#"width="18" height="18""#),
        "an 18px toolbar glyph survived the migration: {html}"
    );
    // No rung class on a toolbar glyph's wrapper: Vue claims none.
    for rung in RUNGS {
        assert!(
            !html.contains(rung),
            "a toolbar glyph claims {rung}: {html}"
        );
    }
    // The legacy glyph component's shape (a sized `div.hk-icon`) is gone.
    assert!(
        !html.contains(r#"<div class="hk-icon"#),
        "a legacy div.hk-icon survived: {html}"
    );
    assert!(
        !html.contains("style=\"width:18px"),
        "an inline-px legacy glyph survived: {html}"
    );
}

/// The retired Image toolbar action: Vue's toolbar has NINE actions and no
/// image entry (`HkMarkdownEditor.tsx:141-149`), so the mirror's invented
/// Image button — the only toolbar button with no twin — is gone.
///
/// MUT: restoring the `title: "Image"` button (an action no Vue render emits).
#[test]
fn markdown_editor_toolbar_has_no_invented_image_action() {
    let html = render(MarkdownEditor(MarkdownEditorProps {
        toolbar: true,
        ..Default::default()
    }));
    assert!(
        !html.contains(r#"title="Image""#),
        "the invented Image action came back: {html}"
    );
    // The actions Vue does render are all still there.
    for title in [
        "Bold",
        "Italic",
        "Heading",
        "Code Block",
        "Link",
        "List",
        "Numbered List",
        "Quote",
    ] {
        assert!(
            html.contains(&format!("title=\"{title}\"")),
            "missing toolbar action {title}: {html}"
        );
    }
}

/// A migrated status_bar row draws its glyph at the exact size Vue's twin
/// passes (`<Cog size={12}/>`, `<Activity size={12}/>` in `HkStatusBar.tsx`),
/// as svg attributes under a bare `span.hk-icon`.
///
/// This is the SSR spot-check for the highest-count mixed file: the engine row
/// renders whenever `engine_version` is set, independent of the popover. comment-gate-ok: restates the assertions the test body below makes.
#[test]
fn status_bar_engine_row_glyph_draws_at_twelve_pixels() {
    let html = render(StatusBar(StatusBarProps {
        version: "0.1.0".to_string(),
        engine_version: Some("1.2.3".to_string()),
        popup_open: true,
        ..Default::default()
    }));

    assert!(
        html.contains(r#"width="12" height="12""#),
        "the engine row glyph must carry Vue's 12px svg attributes: {html}"
    );
    for rung in RUNGS {
        assert!(
            !html.contains(rung),
            "a status_bar glyph claims {rung}: {html}"
        );
    }
    // The legacy glyph component (`div.hk-icon` + inline px + a 24px svg)
    // is retired from this component.
    assert!(
        !html.contains(r#"<div class="hk-icon"#),
        "a legacy div.hk-icon survived in status_bar: {html}"
    );
    assert!(
        !html.contains("style=\"width:12px;height:12px;\""),
        "the inline-px legacy size survived: {html}"
    );
}
