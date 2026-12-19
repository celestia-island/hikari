//! Vendored-mirror drift guard for the canonical Vue component sheets.
//!
//! The Rust crate compiles the SAME stylesheets as the Vue library: the
//! canonical sheets live in `packages/vue/src`, and byte-identical vendored
//! copies live under `src/styles/vue-mirror/` (with one provenance header).
//! `scripts/sync-vue-mirror.py` refreshes the copies; THIS test fails on any
//! drift, on a missing provenance header, on a mirror file the sync
//! manifest does not know about, or on a manifest row whose files are gone.
//!
//! The upstream paths only exist in a repo checkout (a crates.io sdist
//! carries the mirrors but not `packages/vue`), so the byte comparison is
//! skipped there — the mirror-integrity assertions still run everywhere.

// `#[path]` because this file is compiled two ways: as its own integration
// test (crate root, `tests/` is the search dir) and as a child module of
// `tests/mod.rs` (where a bare `mod scss_lex;` would look under
// `tests/<this file>/`). Anchoring the path makes both resolve the same file.
#[path = "scss_lex.rs"]
mod scss_lex;
use std::path::{Path, PathBuf};

fn crate_root() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR"))
}

fn vue_src() -> PathBuf {
    crate_root().join("..").join("vue").join("src")
}

fn mirror_root() -> PathBuf {
    crate_root().join("src").join("styles").join("vue-mirror")
}

struct MirrorRow {
    mirror_rel: String,
    upstream_rel: String,
}

fn read_manifest() -> Vec<MirrorRow> {
    let manifest = mirror_root().join("manifest.tsv");
    let text = std::fs::read_to_string(&manifest)
        .unwrap_or_else(|e| panic!("read {}: {e}", manifest.display()));
    let mut rows = Vec::new();
    for line in text.lines() {
        if line.trim().is_empty() || line.trim_start().starts_with('#') {
            continue;
        }
        let (mirror_rel, upstream_rel) = line
            .split_once('\t')
            .unwrap_or_else(|| panic!("manifest row is not <mirror>\\t<upstream>: {line:?}"));
        rows.push(MirrorRow {
            mirror_rel: mirror_rel.trim().to_string(),
            upstream_rel: upstream_rel.trim().to_string(),
        });
    }
    assert!(
        !rows.is_empty(),
        "vue-mirror manifest.tsv must list at least one pair"
    );
    rows
}

/// Strip the provenance header: everything through the
/// "do not hand-edit here." marker line plus following blank lines.
/// The remainder must equal the upstream byte-for-byte.
/// The EXACT provenance header every mirror must carry (kept in sync with
/// `scripts/sync-vue-mirror.py`). Requiring a byte-exact header — instead of
/// just finding the marker line anywhere — stops junk above the marker from
/// slipping into the comparison unnoticed.
const EXPECTED_HEADER: &str =
    "// VENDORED MIRROR — byte-identical re-copy of the canonical Vue sheet
// under packages/vue/src (the Vue library is the design-system source of
// truth; the Rust crate compiles this copy so both forms ship the same
// CSS, and so the crates.io sdist — which cannot reach ../vue — stays
// self-contained).
//
// Edit the upstream sheet, then: python3 scripts/sync-vue-mirror.py
// Drift guard: packages/components/tests/vue_mirror_drift_tests.rs
// VENDORED MIRROR — do not hand-edit here.
";

fn strip_provenance_header(source: &str) -> &str {
    assert!(
        source.starts_with(EXPECTED_HEADER),
        "mirror provenance header changed — regenerate it with scripts/sync-vue-mirror.py"
    );
    let marker = source
        .lines()
        .position(|line| line.contains("do not hand-edit here."))
        .expect("mirror file must carry the provenance header marker line");
    // Rebuild from the byte offset so the comparison is byte-exact (the
    // header always ends with a newline-terminated marker line).
    let offset = source
        .match_indices('\n')
        .nth(marker)
        .map(|(i, _)| i + 1)
        .expect("marker line is newline-terminated");
    let body = &source[offset..];
    let mut cut = 0;
    for line in body.split_inclusive('\n') {
        if line.trim().is_empty() {
            cut += line.len();
        } else {
            break;
        }
    }
    &body[cut..]
}

#[test]
fn mirrors_are_absent_from_manifest_never() {
    // Every committed file under vue-mirror/ (except the manifest itself)
    // must be a manifest row, so a stray hand-made copy cannot silently
    // join the bundle.
    let manifest_name = "manifest.tsv";
    let mut observed: Vec<PathBuf> = Vec::new();
    collect_files(&mirror_root(), &mut observed);
    let known: Vec<String> = read_manifest()
        .iter()
        .map(|row| row.mirror_rel.replace('\\', "/"))
        .collect();
    for file in &observed {
        let rel = file
            .strip_prefix(mirror_root())
            .expect("walk stays under mirror root")
            .to_string_lossy()
            .replace('\\', "/");
        if rel == manifest_name {
            // The manifest itself is sync machinery, not a mirror row.
            continue;
        }
        assert!(
            known.iter().any(|k| k == &rel),
            "file under vue-mirror/ is not in manifest.tsv (run scripts/sync-vue-mirror.py): {rel}"
        );
    }
}

#[test]
fn manifest_rows_exist_and_carry_provenance_headers() {
    // This runs in EVERY layout (including a crates.io sdist, where the
    // upstream tree is absent): the header must be byte-exact, so tampering
    // above the marker cannot hide behind a skipped byte comparison.
    for row in read_manifest() {
        let mirror_path = mirror_root().join(&row.mirror_rel);
        let text = std::fs::read_to_string(&mirror_path)
            .unwrap_or_else(|e| panic!("read {}: {e}", mirror_path.display()));
        assert!(
            text.starts_with(EXPECTED_HEADER),
            "mirror {} does not carry the exact provenance header",
            row.mirror_rel
        );
    }
}

#[test]
fn mirror_bodies_match_their_upstream_sheets() {
    let upstream_root = vue_src();
    if !upstream_root.is_dir() {
        // crates.io sdist (or a vendored crate copy): the mirrors are
        // self-contained there; the byte check needs the repo checkout.
        return;
    }
    for row in read_manifest() {
        let mirror_path = mirror_root().join(&row.mirror_rel);
        let upstream_path = upstream_root.join(&row.upstream_rel);
        let upstream = std::fs::read_to_string(&upstream_path)
            .unwrap_or_else(|e| panic!("read upstream {}: {e}", upstream_path.display()));
        let mirror = std::fs::read_to_string(&mirror_path)
            .unwrap_or_else(|e| panic!("read {}: {e}", mirror_path.display()));
        let mirror_body = strip_provenance_header(&mirror);
        assert!(
            mirror_body == upstream,
            "vue-mirror/{} drifted from packages/vue/src/{} — edit the upstream sheet and run scripts/sync-vue-mirror.py",
            row.mirror_rel,
            row.upstream_rel
        );
    }
}

/// Every `var(--x)` WITHOUT a fallback in a mirrored component sheet must be
/// defined by one of the bundled token base sheets (`tokens.scss` /
/// `scale.scss`). A fallback-less reference to an undefined property is
/// invalid at computed-value time — the same class of silent breakage the
/// Vue host avoids because it always ships those two layers.
///
/// Escape hatch: `INTENTIONALLY_UNRESOLVED` names references a HOST is
/// expected to provide, deliberately left undefined by the library —
/// defining them (here OR as a fallback) would defeat the documented
/// behavior. Each entry carries the pointer to the intent; a name lands
/// here only with that rationale in the sheet. First real occupant:
/// #1106's HkStepFlow sticky-header knob (IACVT — a default would poison
/// the pin's `background` on engines without color-mix, because the knob
/// itself is defined and therefore WINS over the base surface's own
/// fallback; see the comment block at the reference site).
const INTENTIONALLY_UNRESOLVED: &[(&str, &str)] = &[(
    "--hk-stepflow-sticky-bg",
    "packages/vue/src/components/HkStepFlow.scss",
)];

#[test]
fn mirror_var_references_resolve_against_the_bundled_token_sheets() {
    // Known-positive guard: both directions must find something, otherwise a
    // broken pattern would silently pass this test (zero-output reads as
    // "no problem").
    let definitions = bundled_token_definitions();
    let mut referenced_without_fallback = 0usize;
    let dir = mirror_root().join("components");
    let mut sheets: Vec<std::path::PathBuf> = std::fs::read_dir(&dir)
        .expect("read vue-mirror/components")
        .flatten()
        .map(|entry| entry.path())
        .filter(|path| path.extension().is_some_and(|ext| ext == "scss"))
        .collect();
    sheets.sort();

    for path in sheets {
        let text = std::fs::read_to_string(&path)
            .unwrap_or_else(|e| panic!("read {}: {e}", path.display()));
        let clean = strip_scss_comments(&text);
        let mut rest = clean.as_str();
        while let Some(start) = rest.find("var(--") {
            rest = &rest[start + 4..];
            let name_end = rest.find([')', ',']).unwrap_or(rest.len());
            let name = &rest[..name_end];
            let has_fallback = rest[name_end..].starts_with(',');
            if !has_fallback {
                referenced_without_fallback += 1;
                assert!(
                    definitions.contains(name)
                        || INTENTIONALLY_UNRESOLVED.iter().any(|(v, _)| *v == name),
                    "{} references {name} without a fallback, but no bundled token layer defines it and it is not on the intentionally-unresolved list",
                    path.file_name().unwrap().to_string_lossy()
                );
            }
        }
    }
    assert!(
        referenced_without_fallback > 0,
        "expected fallback-less token references in the mirrored sheets (pattern check)"
    );
}

/// The custom-property names the bundled token layers define: the mirrored
/// base sheets (`tokens.scss` / `scale.scss`), the crate's own stylesheet
/// tree under `src/styles` (the compiled `index.scss` entry ships the legacy
/// `--hi-*` families; the mirrored component partials may declare the
/// per-site token their consumer reads), and the theme crate's `styles/`
/// (when the repo checkout is present — a sdist ships the crate but not the
/// theme; the crate-local definitions keep the guard meaningful there). The
/// raw-text walk is the same deliberate over-approximation the guards below
/// have always used: "does the shipped tree define it anywhere", not
/// "@use reachability". MUT:mut-defwalk-rawstyles — removing the raw
/// `src/styles` leg fails on partial-local definitions (HkBadge's border).
fn bundled_token_definitions() -> std::collections::HashSet<String> {
    let mut definitions = std::collections::HashSet::new();
    let mut base_definitions = 0usize;
    for base in ["tokens.scss", "scale.scss"] {
        let text = std::fs::read_to_string(mirror_root().join(base))
            .unwrap_or_else(|e| panic!("read {base}: {e}"));
        for line in text.lines() {
            let trimmed = line.trim_start();
            if let Some(rest) = trimmed.strip_prefix("--")
                && let Some(name) = rest.split(':').next()
            {
                definitions.insert(format!("--{}", name.trim()));
                base_definitions += 1;
            }
        }
    }
    assert!(
        base_definitions > 50,
        "token base sheets must define the runtime vocabulary (found {base_definitions})"
    );
    // The crate's own stylesheet tree (the `index.scss` entry point the
    // builder compiles the bundle from, plus every partial under it).
    let styles_root = crate_root().join("src").join("styles");
    let mut stack = vec![styles_root];
    while let Some(dir) = stack.pop() {
        for entry in std::fs::read_dir(&dir)
            .unwrap_or_else(|e| panic!("read {}: {e}", dir.display()))
            .flatten()
        {
            let path = entry.path();
            if path.is_dir() {
                stack.push(path);
            } else if path.extension().is_some_and(|ext| ext == "scss")
                && let Ok(text) = std::fs::read_to_string(&path)
            {
                for line in text.lines() {
                    let trimmed = line.trim_start();
                    if let Some(rest) = trimmed.strip_prefix("--")
                        && let Some(name) = rest.split(':').next()
                    {
                        definitions.insert(format!("--{}", name.trim()));
                    }
                }
            }
        }
    }
    // The `--hi-*` family is owned by the THEME layer (hikari-theme's
    // `styles/*.scss`, emitted by the theme provider in both forms).
    let theme_styles = crate_root().join("..").join("theme").join("styles");
    if theme_styles.is_dir()
        && let Ok(entries) = std::fs::read_dir(&theme_styles)
    {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().is_some_and(|ext| ext == "scss")
                && let Ok(text) = std::fs::read_to_string(&path)
            {
                for line in text.lines() {
                    let trimmed = line.trim_start();
                    if let Some(rest) = trimmed.strip_prefix("--")
                        && let Some(name) = rest.split(':').next()
                    {
                        definitions.insert(format!("--{}", name.trim()));
                    }
                }
            }
        }
    }
    definitions
}

/// Line indexes (0-based, matching `text.lines().enumerate()`) inside
/// `#[cfg(test)]`-gated items. Test fixtures never execute in production and
/// deliberately reference undefined names (pass-through probes like
/// `var(--x)`), so scanning them would demand definitions no runtime ever
/// needs. A region ends at the closing brace of the attributed item,
/// recognized by its indentation — rustfmt keeps a block's brace aligned
/// with its item, so the close of the gated item is a bare `}` at the same
/// indent as the attribute. MUT:mut-testskip-fixtures — gating is
/// load-bearing: with the skip off, the scan fails on the fixture probes
/// (`--x`, `--rail-w`, `--_hk-dock-gap-{edge}`).
fn test_only_lines(text: &str) -> std::collections::HashSet<usize> {
    let mut gated = std::collections::HashSet::new();
    let mut in_region = false;
    let mut region_indent = 0usize;
    for (idx, line) in text.lines().enumerate() {
        let trimmed = line.trim_start();
        if !in_region && trimmed.starts_with("#[cfg(test)]") {
            in_region = true;
            region_indent = line.len() - line.trim_start().len();
            gated.insert(idx);
            continue;
        }
        if in_region {
            if trimmed == "}" && line.len() - trimmed.len() == region_indent {
                in_region = false;
                gated.insert(idx);
            } else {
                gated.insert(idx);
            }
        }
    }
    gated
}

/// The crate's own `.rs` component bodies consume `var(--hi-...)` directly,
/// with or without a fallback. Those bodies are NOT `.scss`, so the
/// mirrored-sheet walks above never see them: fallback-less legacy
/// references in production `.rs` were invisible to every gate until this
/// scan existed. Every referenced name must resolve against the bundled
/// layers, against the file's own emitted CSS (a body that declares the
/// very names it reads is a self-contained pair), or onto the
/// intentionally-unresolved escape hatch — otherwise the reference is
/// invalid at computed-value time on every theme. MUT:mut-rs-scan-detect —
/// a bogus production name fails naming its file (M1), dropping the
/// same-file definition collection fails on terminal's `--hk-terminal-fg`
/// and code_highlight's `--code-syntax-*` (M3).
#[test]
fn crate_rs_token_references_resolve_against_the_bundled_token_sheets() {
    let definitions = bundled_token_definitions();
    let mut files: Vec<std::path::PathBuf> = Vec::new();
    let mut stack = vec![crate_root().join("src")];
    while let Some(dir) = stack.pop() {
        for entry in std::fs::read_dir(&dir)
            .unwrap_or_else(|e| panic!("read {}: {e}", dir.display()))
            .flatten()
        {
            let path = entry.path();
            if path.is_dir() {
                stack.push(path);
            } else if path.extension().is_some_and(|ext| ext == "rs") {
                files.push(path);
            }
        }
    }
    assert!(
        files.len() > 100,
        "the crate source walk must find the real tree (found {} files)",
        files.len()
    );

    let mut references = 0usize;
    let mut offenders: Vec<String> = Vec::new();
    for path in &files {
        let text = std::fs::read_to_string(path)
            .unwrap_or_else(|e| panic!("read {}: {e}", path.display()));
        let test_lines = test_only_lines(&text);
        // Component-local definitions: emitted CSS inside the same `.rs`
        // body (inline `style` chains, a themed sheet constant) may declare
        // the names that body reads.
        let mut local_definitions: std::collections::HashSet<String> =
            std::collections::HashSet::new();
        for (idx, line) in text.lines().enumerate() {
            if test_lines.contains(&idx) {
                continue;
            }
            // Comment-blind collection would let a documented or
            // commented-out `--name:` example mask a real broken
            // reference elsewhere in the file.
            if line.trim_start().starts_with("//") {
                continue;
            }
            let mut rest = line;
            while let Some(pos) = rest.find("--") {
                rest = &rest[pos + 2..];
                let name_len = rest
                    .find(|c: char| !(c.is_ascii_alphanumeric() || c == '-' || c == '_'))
                    .unwrap_or(rest.len());
                let (name, tail) = rest.split_at(name_len);
                if name_len > 0 && tail.starts_with(':') {
                    local_definitions.insert(format!("--{name}"));
                }
            }
        }
        for (idx, line) in text.lines().enumerate() {
            if test_lines.contains(&idx) {
                continue;
            }
            let trimmed = line.trim_start();
            if trimmed.starts_with("//") {
                continue;
            }
            let mut rest = trimmed;
            while let Some(pos) = rest.find("var(--") {
                rest = &rest[pos + 4..];
                let name_end = rest.find([')', ',']).unwrap_or(rest.len());
                let name = &rest[..name_end];
                let has_fallback = rest[name_end..].starts_with(',');
                if !has_fallback
                    && !definitions.contains(name)
                    && !local_definitions.contains(name)
                    && !INTENTIONALLY_UNRESOLVED.iter().any(|(v, _)| *v == name)
                {
                    offenders.push(format!(
                        "{} references {name} without a fallback and without a definition",
                        path.display()
                    ));
                }
                references += 1;
            }
        }
    }
    assert!(
        references > 20,
        "the scan must find the crate's real token references (found {references})"
    );
    assert!(
        definitions.contains("--hi-color-bg-container"),
        "the #1496 surface alias must stay defined by the bundled token sheets"
    );
    assert!(
        offenders.is_empty(),
        "crate .rs bodies reference token names that no bundled layer defines: {offenders:?}"
    );
}

/// The registry-only CSS path must ship the same shared layers the builder
/// bundle does: both canonical token sheets and the mirrored chrome the
/// family surfaces render from. Without these a registry host silently
/// renders unstyled buttons/closes and collapsed spacing.
#[test]
fn registry_bundle_ships_the_shared_tokens_and_chrome() {
    use hikari_components::StyleRegistry;

    let mut registry = StyleRegistry::default();
    registry.register_all();
    let bundle = registry.css_bundle();

    // Canonical token layers (tokens.scss + scale.scss).
    for needle in [
        "--color-primary:",
        "--space-4",
        "--radius-sm",
        "--text-base",
    ] {
        assert!(
            bundle.contains(needle),
            "registry bundle is missing the canonical token {needle}"
        );
    }
    // One stable class per mirrored family + the chrome they depend on. The
    // list must grow with the sync table: a sheet that is vendored but never
    // registered reds here (R3 found 17 unguarded sheets without it).
    for needle in [
        ".hk-alert",
        ".hk-modal",
        ".hk-filter-bar",
        ".hk-filter-chip",
        ".hk-filter-panel",
        ".hk-filter-trigger",
        ".hk-window-close",
        ".hk-btn",
        ".hk-avatar",
        ".hk-badge",
        ".hk-card",
        ".hk-checkbox",
        ".hk-input",
        ".hk-icon-button",
        ".hk-icon-group",
        ".hk-icon-chip",
        // The glyph primitive's own sheet (`HkIcon.scss`): the wrapper box and
        // its size rungs. Since the legacy `components/icon.scss` retired,
        // `HkIcon.scss` is the ONLY source of these rules — a registry that
        // forgets to register `IconPrimitiveComponent` ships a zero-width
        // glyph, and nothing else in the bundle would red.
        ".hk-icon-16",
        ".hk-icon-64",
        ".hk-icon-primary",
        ".hk-label",
        ".hk-radio",
        ".hk-select",
        ".hk-slider",
        ".hk-slider.is-vertical",
        ".hk-switch",
        ".hk-textarea",
        ".hk-corner-badge-anchor",
        ".hk-spinner",
        ".hk-progress-ring",
        ".hk-toast",
        ".hk-tooltip",
        // The touch half of the tooltip story: the top-docked hint bar
        // (`runtime/touchHint.scss`, registered by `feedback::touch_hint`).
        ".hk-touch-hint-bar",
        ".hk-drawer",
        ".hk-popover",
        ".hk-loading-veil",
        ".hk-message-box",
        ".hk-confirm-dialog",
        ".hk-persistent-toast",
        // W2b advanced-input family
        ".hk-number-input-steppers",
        ".hk-otp-wrapper",
        ".hk-phone-input",
        ".hk-tag-input-wrapper",
        ".hk-template-field",
        ".hk-token-input",
        ".hk-color-picker",
        ".hk-dp",
        ".hk-dtp",
        ".hk-date-tag",
        ".hk-slider-field",
        ".hk-search-input",
        ".hk-file-field",
        ".hk-file-picker-field",
        ".hk-file-browser",
        ".hk-rolling-number",
        ".hk-fab",
        ".hk-timezone-globe",
        // W3 data-viz + data-table family
        ".hk-bar-chart",
        ".hk-donut",
        ".hk-treemap",
        ".hk-treemap-stage",
        ".hk-calendar-heatmap",
        ".hk-stat-card",
        ".hk-gauge-ring",
        ".hk-waterfall",
        ".hk-table-host",
        ".hk-tree",
        // The legacy tree family (TreeNode / VirtualTree / DragDropTree):
        // the registry must ship their mirrored chrome — DragDropTree and
        // VirtualTree previously rode the retired legacy static sheets, and
        // TreeNode had no paint at all before this wave. `.hk-tree-node`
        // itself is NOT load-bearing here: `HkTree.scss` (the modern tree,
        // a different registration) paints the same class, so a needle on it
        // survives deleting `TreeNodeComponent::register`. `.hk-tree-node-arrow`
        // exists only in `HkTreeNode.scss`.
        ".hk-tree-node-arrow",
        ".hk-virtual-tree",
        ".hk-drag-drop-tree",
        ".hk-filter-bar",
        ".hk-filter-chip-anchor",
        ".hk-filter-panel",
        ".hk-filter-trigger",
        ".hk-selection-grid",
        ".hk-selection-waterfall",
        ".hk-card-list",
        ".hk-pill-group-pill",
        // W7 scene3d family
        ".hk-board",
        ".hk-board3d",
        ".hk-node-canvas",
        ".hk-kanban",
        ".hk-draggable-grid",
        ".hk-draggable-list",
        ".hk-minimap",
        ".hk-minimap3d-canvas",
        ".hk-mm3d-gizmo",
        ".hk-mm3d-gizmo-ball",
        ".hk-mm3d-gizmo-ring",
        ".hk-mm3d-gizmo-axis",
        ".hk-mm3d-gizmo-handle",
        ".hk-mm3d-fov",
        ".hk-mm3d-fov-arc",
        ".hk-mm3d-fov-track",
        ".hk-mm3d-fov-hit",
        ".hk-mm3d-fov-value",
        // The roll arc + its value column (the controller's second slider,
        // mirrored against the FOV arc; the retired `.hk-mm-slot-placeholder`
        // left with the roll triple, user ruling 2026-12-20).
        ".hk-mm3d-roll",
        ".hk-mm3d-roll-arc",
        ".hk-mm3d-roll-track",
        ".hk-mm3d-roll-hit",
        ".hk-mm3d-roll-value",
        ".hk-zoom-toolbar",
        ".hk-windowed-item",
        ".hk-star-system-chip",
        ".hk-blank-canvas",
        // W6 overlay + auth family. The retired tile family's needles
        // (`.hk-alt-signin`, `.s-auth-methods-divider`) are GONE with the
        // 2026-11-26 divider removal — the bundle must NOT ship them.
        ".hk-adaptive-dialog-drawer-header",
        ".hk-popup-select-wrapper",
        ".hk-floating-layer",
        // The ambient HUD family (the screen-identify host + card).
        ".hk-ambient-layer",
        ".hk-screen-identify",
        ".s-auth-form",
        ".s-auth-submit",
        ".hk-pwd-box",
        ".s-captcha-modal",
        ".s-captcha-widget",
        ".s-cookie-consent",
        ".hk-template-field",
        // The shared `s-*` shell sheet (the five sheet-less mirrors' geometry)
        ".s-admin-shell",
        ".s-status-bar",
        ".hk-menu-flag",
        // W9 final gap family
        ".hk-expansion-panel",
        // SSR segmented wave (SegmentedTabs ships the vendored HkTabs sheet).
        ".hk-tabs-list",
        ".hk-kw-search",
        ".hk-localized-input",
        ".hk-menu-identity-item",
        ".hk-menu-list",
        ".hk-modal-breadcrumb",
        ".hk-search-trigger",
        ".hk-section-card",
        ".hk-solar-setting",
        ".hk-step-guide",
        ".hk-tag-dot__dot",
        ".hk-user-picker-field",
        // W8 theme + misc family
        ".s-about-modal",
        ".s-theme-toggle",
        // HkAddTile — vendored since the theme panel's customize entry
        // became the standard tile (#1222); the panel's styles() compiles
        // this sheet, so the registry bundle must carry the table.
        ".hk-add-tile",
        ".hk-add-tile--compact",
        ".hk-wallpaper",
        ".hk-splash",
        ".hk-logo",
        ".hk-copy",
        ".hk-corner-badge-anchor",
        ".hk-error-landing",
        ".hk-settings",
        ".s-secret-modal",
        ".hk-divider",
        ".hk-template-field",
        // W5 layout + nav family
        ".hk-page-header",
        ".hk-titlebar",
        ".hk-window-controls",
        ".hk-status-row",
        ".hk-status-pill",
        ".hk-dock-bar",
        ".hk-share-bar",
        ".hk-step-flow",
        ".hk-pane-holder",
        ".hk-sidebar-rail-host",
        // The rail flip's flight layer + clones (single-glyph contract):
        // the sheet half of `useRailIconFlight` (see `sidebar_rail_swap.rs`,
        // which declares why the choreography itself is not portable).
        ".hk-sidebar-rail-flight",
        ".hk-sidebar-rail-flight-clone",
        ".hk-affix-chip",
        ".hk-header-picker",
        ".hk-locale-picker-trigger",
        ".hk-nav-item",
        // W4 display + media family
        ".hk-empty-state",
        ".hk-qr-card",
        ".hk-skeleton",
        ".hk-timeline",
        ".hk-infinite-tail-sentinel",
        ".hk-load-more",
        ".hk-crossfade",
        ".hk-list-pop-move",
        ".hk-tc",
        ".hk-hover-reveal",
        ".hk-media-player",
        ".hk-media-slider",
        ".hk-media-controls",
        ".hk-media-visualizer",
        ".hk-modal-content.hk-image-lightbox",
        ".hk-image-preview",
        ".hk-image-viewer",
        ".hk-terminal",
        ".hk-modal-body-scroll",
        ".hk-markdown",
        ".hk-diff-viewer",
        // The #1830 trio: DragLayer, Collapse and FileUpload compile their
        // vendored mirrors through the components' own `styles()` (the legacy
        // static collapse.scss third copy is retired with the wiring), so the
        // registry bundle must carry these three families or the wiring fell out.
        ".hk-drag-layer",
        ".hk-collapse",
        ".hk-file-upload",
        // The legacy audio card compiles its vendored mirror the same way
        // (#1830 form); before its first registration the crate shipped the
        // component with no paint at all. The video card rides the same
        // wave with the same shape. The guided-tour card (display) rides
        // the same wave: first registration, vendored mirror, keyframes
        // included.
        ".hk-audio-player",
        ".hk-video-player",
        ".hk-user-guide",
        // The legacy-wave batch C trio: Canvas, Carousel and ZoomControls
        // compile their vendored mirrors through their own `styles()` (the
        // legacy static carousel.scss third copy is retired with the wiring),
        // so the registry bundle must carry these three families or the
        // wiring fell out.
        ".hk-canvas",
        ".hk-carousel",
        ".hk-zoom-controls",
        // The code card compiles the vendored HkCodeHighlight.scss mirror — the
        // canonical sheet is packages/vue/src/components/HkCodeHighlight.scss,
        // shared with the Vue half of the pair — and `styled.rs` is the only
        // place the crate registers it. Without this needle, deleting that one
        // `CodeHighlightComponent::register(self);` line left the suite green
        // (measured — MUT:code-highlight-registration) while every
        // `register_all()` host silently lost the card's paint.
        //
        // BOUNDARY, not substring: a bare `.hk-code-highlight-copy` needle is
        // satisfied by `.hk-code-highlight-copy svg`, `:hover` and
        // `-copy-icon`, so renaming the rule itself to
        // `.hk-code-highlight-clipboard` used to stay green (measured). The
        // needles below carry the sheet's own trailing boundary — the ` {` that
        // opens each rule — so they only match the rule they name.
        // MUT:code-highlight-registration — removing the registration reds
        // this loop on its own name; renaming any of the three rules reds it
        // the same way.
        ".hk-code-highlight-copy {",
        ".hk-code-highlight-content {",
        ".hk-code-highlight-code {",
    ] {
        assert!(
            bundle.contains(needle),
            "registry bundle is missing {needle}"
        );
    }
    assert!(
        !bundle.contains("CSS generation failed"),
        "a mirrored sheet failed to compile into the registry bundle"
    );

    // The retired methods/divider family must NOT ship (2026-11-26
    // divider removal).
    //
    // What each selector can actually tell us, and why they are NOT the
    // same kind of pin:
    //
    // - `.hk-alt-signin` and `.s-auth-methods-divider` existed ONLY in the
    //   deleted sheets (HkAltSignIn / HkThirdPartySignInCard /
    //   HkAuthMethodList), so their absence from the bundle is a real
    //   regression signal: re-registering a retired sheet in
    //   `OVERLAY_SHEETS` puts its selectors back in this string and the
    //   assertion below goes red.
    // - `.s-auth-methods` does NOT behave that way. comment-gate-ok: it explains why this loop is narrowed; the pins are named below. It also lives in the
    //   vendored `admin-tokens.scss` (the shared `s-*` chrome layer this
    //   bundle always carries). comment-gate-ok: rationale for the narrowed loop, pins named in the next lines. so it is absent from the bundle only while
    //   that sheet omits it — the loop is not what guards the deleted
    //   sheets for it. Its real pins are the rule-level assertions in the
    //   Vue suite (`HkAuthCard.test.tsx` / `HkLoginFlow.test.tsx` assert no
    //   `.s-auth-methods {` rule survives) and the Rust DOM contract
    //   (`!html.contains("s-auth-methods")` in `auth_card.rs` /
    //   `sign_in_card.rs`).
    //
    // The sheet-provenance half (no retired sheet may come back into the
    // registry) is asserted separately below, where it can be checked
    // against the mirror directory rather than inferred from a selector
    // string.
    // MUT:retired-auth-sheets-return (re-registering any retired sheet
    // resurrects its selectors in the bundle and this goes red).
    for retired in [".hk-alt-signin", ".s-auth-methods-divider"] {
        assert!(
            !bundle.contains(retired),
            "registry bundle still ships the retired selector {retired}"
        );
    }

    // The provenance half: the three sheets PR #1569 deleted must stay
    // deleted from BOTH sides — the mirror directory the crate compiles
    // and the upstream Vue source the sync script copies from. This is the
    // assertion that actually fails if someone resurrects a retired sheet
    // (adding it back to `OVERLAY_SHEETS` in scripts/sync-vue-mirror.py
    // puts the mirror file here and reddens this arm). comment-gate-ok: the arm below is the pin and was mutation-verified. the selector loop
    // above only catches the subset those sheets uniquely owned. comment-gate-ok: scope note for the narrower selector loop above.
    let upstream = vue_src().join("components");
    for retired_sheet in [
        "HkAltSignIn.scss",
        "HkThirdPartySignInCard.scss",
        "HkAuthMethodList.scss",
    ] {
        let mirrored = mirror_root().join("components").join(retired_sheet);
        assert!(
            !mirrored.exists(),
            "retired sheet {retired_sheet} came back into the vendored mirror"
        );
        // The upstream source only exists in a repo checkout (a crates.io
        // sdist carries the mirrors alone), so skip that half there.
        if upstream.is_dir() {
            assert!(
                !upstream.join(retired_sheet).exists(),
                "retired sheet {retired_sheet} came back into packages/vue"
            );
        }
    }

    // Deterministic concatenation: the same registry renders the same bytes.
    // Compare digests so a failure prints hashes, not two 300 KB bundles.
    let mut second = StyleRegistry::default();
    second.register_all();
    let digest = |text: &str| -> u64 {
        use std::hash::{Hash, Hasher};
        let mut hasher = std::collections::hash_map::DefaultHasher::new();
        text.hash(&mut hasher);
        hasher.finish()
    };
    assert_eq!(
        (bundle.len(), digest(&bundle)),
        (second.css_bundle().len(), digest(&second.css_bundle())),
        "registry bundle concatenation must be deterministic"
    );
}

/// Strip SCSS comments so `var(--x)` mentions inside prose do not count as
/// references (a doc comment is not a declaration site).
fn strip_scss_comments(source: &str) -> String {
    let mut out = String::with_capacity(source.len());
    let mut chars = source.chars().peekable();
    while let Some(c) = chars.next() {
        if c == '/' && chars.peek() == Some(&'*') {
            chars.next();
            let mut prev = '\0';
            for n in chars.by_ref() {
                if prev == '*' && n == '/' {
                    break;
                }
                if n == '\n' {
                    out.push('\n');
                }
                prev = n;
            }
            continue;
        }
        if c == '/' && chars.peek() == Some(&'/') {
            for n in chars.by_ref() {
                if n == '\n' {
                    out.push('\n');
                    break;
                }
            }
            continue;
        }
        out.push(c);
    }
    out
}

fn collect_files(dir: &Path, out: &mut Vec<PathBuf>) {
    let entries =
        std::fs::read_dir(dir).unwrap_or_else(|e| panic!("read_dir {}: {e}", dir.display()));
    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_dir() {
            collect_files(&path, out);
        } else {
            out.push(path);
        }
    }
}

/// A vendored sheet must be pulled into the bundle ONCE. The failure mode is a
/// sheet that another sheet already `@use`s being imported again: Sass then
/// emits its rules a second time (R3 measured HkPickerPane at 3×, +5.8 KB).
#[test]
fn no_vendored_sheet_is_pulled_in_twice() {
    let mirror = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("src/styles/vue-mirror");
    let index_path = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("src/styles/index.scss");
    let index = std::fs::read_to_string(&index_path).expect("read index.scss");
    let mut files = Vec::new();
    collect_files(&mirror, &mut files);

    // Sheets that some other vendored sheet `@use`s.
    let mut used_by: Vec<String> = Vec::new();
    for file in &files {
        if file.extension().and_then(|e| e.to_str()) != Some("scss") {
            continue;
        }
        let source = std::fs::read_to_string(file).expect("read sheet");
        for line in source.lines() {
            let trimmed = line.trim();
            if let Some(rest) = trimmed.strip_prefix("@use") {
                let name = rest
                    .trim()
                    .trim_start_matches("\"")
                    .trim_start_matches("'")
                    .split(['"', '\''])
                    .next()
                    .unwrap_or("")
                    .to_string();
                if name.ends_with(".scss") {
                    used_by.push(name);
                } else {
                    // Sass partials are written `@use "x"` for `_x.scss`.
                    used_by.push(format!("{name}.scss"));
                }
            }
        }
    }

    // No duplicate direct imports.
    let direct: Vec<&str> = index
        .lines()
        .filter_map(|line| line.trim().strip_prefix("@import"))
        .collect();
    let mut seen = std::collections::BTreeSet::new();
    for line in &direct {
        assert!(
            seen.insert(line.to_string()),
            "duplicate @import in index.scss: {line}"
        );
    }

    // A sheet loaded through @use must not ALSO be imported directly.
    for name in used_by {
        let basename = name.trim_start_matches("./");
        let already_used = index.contains(&format!("vue-mirror/components/{basename}"));
        assert!(
            !already_used,
            "{basename} is @use'd by another vendored sheet but also directly imported \
             in index.scss — Sass would emit its rules twice"
        );
    }
}

/// A legacy sheet and a mirrored sheet must not paint the SAME class: with the
/// mirrored imports landing last, a leftover legacy rule silently overrides the
/// Vue geometry (R3 mutation M6 restored `components/table.scss` and every gate
/// stayed green while the bundle grew).
#[test]
fn legacy_sheets_do_not_share_classes_with_the_mirrors() {
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR"));
    let legacy_dir = root.join("src/styles/components");
    let mirror_dir = root.join("src/styles/vue-mirror");
    let mut legacy_files = Vec::new();
    collect_files(&legacy_dir, &mut legacy_files);
    let mut mirror_files = Vec::new();
    collect_files(&mirror_dir, &mut mirror_files);

    // MUT: brace-walk-classes-in -- reverting this to the line-first
    // `starts_with('.')` scan reds the sentinel assertions below
    // (`hk-bar-chart__axis`, `hk-icon`). The shared walker is what makes a
    // descendant selector, a selector list and a nested `&-suffix` all
    // visible; only the `hk-` vocabulary and the comment stripping are this
    // guard's policy.
    //
    // 26 legacy names were invisible to a line-first reader and three real
    // dual-paints rode on it (`hk-icon-16`/`hk-icon-24` under
    // `.hk-sidebar-item-content`, `hk-sidebar`): a 24px icon the legacy rule
    // beats by specificity, masked only while no consumer puts a sized icon
    // in that slot.
    let classes_in = |files: &[std::path::PathBuf]| -> std::collections::BTreeSet<String> {
        let mut set = std::collections::BTreeSet::new();
        for file in files {
            if file.extension().and_then(|e| e.to_str()) != Some("scss") {
                continue;
            }
            let Ok(source) = std::fs::read_to_string(file) else {
                continue;
            };
            scss_lex::walk_classes(
                &source,
                scss_lex::LexPolicy::new(scss_lex::ClassVocab::HkOnly),
                |name, _| {
                    set.insert(name);
                },
            );
        }
        set
    };
    // Known dual-source debt from earlier waves (each entry is retired with the
    // family that owns it). NEW overlaps must fail here.
    const KNOWN_DUAL_SOURCES: [&str; 13] = [
        // "hk-icon" is a benign overlap: sidebar.scss still scopes the
        // wrapper's FLEX GEOMETRY under a sidebar ancestor, but its
        // width/height (and the -16/-24 overrides) are removed so HkIcon's
        // rung classes own sizing (rv1886a/b: the leftover (0,2,0) sizing
        // beat the mirror by specificity, 24px -> 14px).
        // Stays listed so a re-introduced size surfaces by name.
        // comment-gate-ok: prose rationale for a whitelist row; the sizing
        // walker below is the MUT-anchored pin for the size removal, and
        // rv1886b M7 showed deleting this row turns the clash assert red.
        "hk-icon",
        "hk-breadcrumb-dropdown-item",
        "hk-card",
        "hk-card-hoverable",
        "hk-icon-button",
        "hk-icon-button-icon",
        "hk-input-wrapper",
        "hk-menu-divider",
        // Retired later with the legacy tabs/menu sheets (W8 theme wave).
        "hk-menu-item-icon",
        "hk-tabs",
        // image.scss shrunk to the kept Logo face in the 2026-12 no-caller
        // sweep; `.hk-logo` stays dual-sourced (legacy + HkLogo mirror).
        "hk-logo",
        // Legacy menu.scss also paints hk-menu-list; retires with that sheet.
        "hk-menu-list",
        // Mirror HkSidebarRail.scss:291 paints `.hk-sidebar-rail-host[data-pinning]
        // .hk-sidebar` as a descendant; legacy sidebar.scss:12 and
        // scrollbar_container.scss:22 paint the base. The mirror rule only
        // narrows under a pinning host, so the legacy base is intentional.
        // Retires when BOTH legacy sidebar.scss and scrollbar_container.scss do.
        "hk-sidebar",
        // `hk-code-highlight` LEFT this list with its only owner: the docs demo
        // shell's sheet stripped the code card's frame through
        // `.hk-component-demo-source > .hk-code-highlight`, and that sheet
        // retired in the sheets-out wave (no emitter anywhere). The card's own
        // sheet, the HkCodeHighlight mirror, now paints the class alone — so a
        // legacy rule reintroducing it must FAIL this assert rather than ride a
        // stale excuse. That is the retirement rule this list states: an entry
        // goes when the family that owns it does.
    ];
    // MUT: sizing-pin-walker -- re-adding width/height/inline-size to any
    // `.hk-icon` or content-container-svg rule under a sidebar ancestor (flat,
    // nested, before or after a nested block, under @media, behind a block
    // comment) reds the assert below by file + property + full selector.
    //
    // Sizing pin (rv1886b M10/M12/M13/M16/M17): no legacy rule scoped under
    // a sidebar ancestor may re-size HkIcon's class or its svg -- the rung
    // classes own sizing. A brace walker expands every rule's FULL selector
    // chain (so SCSS nesting `.hk-sidebar-item-content { .hk-icon { ... } }`
    // and a `.hk-sidebar` base-class ancestor are seen, not only flat rules),
    // strips comments, and reads property NAMES lowercased -- so the logical
    // inline-size/block-size forms this repo uses elsewhere are caught while
    // a prose comment mentioning width is not. Icon rules are `.hk-icon`
    // itself and an svg under a sidebar CONTENT container (the two shapes
    // the removed legacy rules had); a sidebar's own arrow svg is not
    // HkIcon's and is left alone.
    let size_props = [
        "width",
        "height",
        "inline-size",
        "block-size",
        "min-width",
        "min-height",
        "min-inline-size",
        "min-block-size",
        "max-width",
        "max-height",
        "max-inline-size",
        "max-block-size",
        "aspect-ratio",
    ];
    let mut sized_rules: Vec<String> = Vec::new();
    for file in legacy_files
        .iter()
        .filter(|f| f.extension().is_some_and(|e| e == "scss"))
    {
        let Ok(source) = std::fs::read_to_string(file) else {
            continue;
        };
        // (full selector, body) pairs, `&` resolved against the enclosing
        // selector; at-rules push an empty frame so nested rules still resolve.
        let mut rules: Vec<(String, String)> = Vec::new();
        // Per-frame state: each frame carries its own body start, or None for
        // an at-rule.
        // comment-gate-ok: the single-slot shape this replaced was red on
        // rv1886b M21 / rv1886c A-B (a nested child overwrote the parent's
        // body start); those shapes are killed by the sizing-pin assert below.
        let mut stack: Vec<String> = Vec::new();
        let mut frames: Vec<Option<usize>> = Vec::new();
        let mut pending: Option<String> = None;
        let b = source.as_bytes();
        let n = b.len();
        let mut i = 0;
        while i < n {
            match b[i] {
                b'/' if i + 1 < n && b[i + 1] == b'/' => {
                    while i < n && b[i] != b'\n' {
                        i += 1;
                    }
                }
                b'/' if i + 1 < n && b[i + 1] == b'*' => {
                    i += 2;
                    while i + 1 < n && !(b[i] == b'*' && b[i + 1] == b'/') {
                        i += 1;
                    }
                    i = (i + 2).min(n);
                }
                b'{' => {
                    let raw = pending.take().unwrap_or_default();
                    let sel = match stack.last() {
                        Some(parent) if !parent.is_empty() => {
                            let p = parent.clone();
                            match raw.strip_prefix('&') {
                                Some(rest) => p + rest,
                                None if raw.is_empty() => p,
                                None => p + " " + &raw,
                            }
                        }
                        _ => raw,
                    };
                    let is_at = sel.trim_start().starts_with('@');
                    stack.push(if is_at { String::new() } else { sel });
                    frames.push(if is_at { None } else { Some(i + 1) });
                    i += 1;
                }
                b'}' => {
                    // Pop THIS frame only; the parent's body (which started
                    // earlier) keeps its own start and is inspected whole
                    // when the parent closes.
                    if let (Some(frame), Some(Some(bs))) = (stack.pop(), frames.pop()) {
                        rules.push((frame, source[bs..i].to_string()));
                    }
                    pending = None;
                    i += 1;
                }
                _ => {
                    // Accumulate selector text (top-level OR nested inside a
                    // rule body: `.parent { svg { } }` must see `svg`) up to
                    // the next `{`, `}` or `;`. Inside a body a `;` ends a
                    // declaration, not a selector, so the text is discarded.
                    let start = i;
                    while i < n && b[i] != b'{' && b[i] != b'}' && b[i] != b';' {
                        i += 1;
                    }
                    let s = source[start..i]
                        .lines()
                        .map(|l| l.split("//").next().unwrap_or(l))
                        .collect::<Vec<_>>()
                        .join(" ")
                        .trim()
                        .to_string();
                    let in_body = frames.last().is_some_and(|f| f.is_some());
                    if in_body {
                        // in a body: `prop: value` is a declaration, discard;
                        // a bare selector (no `:` before `{`) is a nested rule.
                        pending = if s.contains(':') && i < n && b[i] == b';' {
                            None
                        } else if !s.is_empty() && i < n && b[i] == b'{' {
                            Some(s)
                        } else {
                            None
                        };
                    } else if !s.is_empty() {
                        pending = Some(s);
                    }
                    if i < n && b[i] == b';' {
                        i += 1;
                    }
                }
            }
        }
        for (selector, body) in &rules {
            let sel_lc = selector.to_ascii_lowercase();
            let under_sidebar = sel_lc.contains(".hk-sidebar");
            // An icon rule is `.hk-icon` itself, or an svg under a sidebar
            // CONTENT container -- the exact two shapes the removed legacy
            // rules had. A sidebar's own arrow svg (`.hk-sidebar-item-arrow
            // svg`) is not HkIcon's and is left alone (rv1886b S3-b: the bare
            // ` svg` form false-positived on exactly those).
            let icon_rule = sel_lc.contains(".hk-icon")
                || sel_lc.contains(".hk-sidebar-item-content svg")
                || sel_lc.contains(".hk-sidebar-leaf-content svg");
            if !(under_sidebar && icon_rule) {
                continue;
            }
            // Keep only the rule's OWN declarations: strip `//` and `/* */`
            // comments fully (rv1886a P7: a block comment before `width` left
            // `/* keep */ width` as the property name), then drop every nested
            // `{ ... }` block TOGETHER with the selector text that precedes it
            // (rv1886c case B: `svg { } width: 1rem` otherwise split as
            // `"svg width"`).
            let bytes_body = body.as_bytes();
            let mut own: Vec<u8> = Vec::with_capacity(bytes_body.len());
            let mut depth = 0usize;
            let mut nested_sel_start: Option<usize> = None;
            let mut k = 0usize;
            while k < bytes_body.len() {
                let c = bytes_body[k];
                if c == b'/' && k + 1 < bytes_body.len() && bytes_body[k + 1] == b'/' {
                    while k < bytes_body.len() && bytes_body[k] != b'\n' {
                        k += 1;
                    }
                    continue;
                }
                if c == b'/' && k + 1 < bytes_body.len() && bytes_body[k + 1] == b'*' {
                    k += 2;
                    while k + 1 < bytes_body.len()
                        && !(bytes_body[k] == b'*' && bytes_body[k + 1] == b'/')
                    {
                        k += 1;
                    }
                    k = (k + 2).min(bytes_body.len());
                    continue;
                }
                match c {
                    b'{' => {
                        depth += 1;
                        k += 1;
                    }
                    b'}' => {
                        depth = depth.saturating_sub(1);
                        if depth == 0 {
                            // Back at the rule's own level: discard the nested
                            // selector text that led into the block.
                            if let Some(start) = nested_sel_start.take() {
                                own.truncate(start);
                            }
                        }
                        k += 1;
                    }
                    _ if depth > 0 => k += 1,
                    b';' => {
                        // End of a declaration (or of a nested selector that
                        // turned out to be a declaration): flush what is
                        // buffered as this rule's own text.
                        nested_sel_start = None;
                        own.push(c);
                        k += 1;
                    }
                    _ => {
                        // At depth 0: could be an own declaration or a nested
                        // selector. Mark the start; if a `{` follows before
                        // `;`, discard from the mark (nested block).
                        if nested_sel_start.is_none() && own.last().is_none_or(|b| *b == b';') {
                            nested_sel_start = Some(own.len());
                        }
                        own.push(c);
                        k += 1;
                    }
                }
            }
            let own = String::from_utf8_lossy(&own).into_owned();
            for decl in own.split(';') {
                let Some((prop, _)) = decl.split_once(':') else {
                    continue;
                };
                let prop = prop.trim().to_ascii_lowercase();
                if size_props.contains(&prop.as_str()) {
                    sized_rules.push(format!("{}: {} in `{}`", file.display(), prop, selector));
                }
            }
        }
    }
    assert!(
        sized_rules.is_empty(),
        "legacy rules re-size icons under a sidebar ancestor (HkIcon's rungs own sizing): {sized_rules:?}"
    );

    // MUT: drift-hk-only -- `classes_in` admitting any name (not just `hk-`)
    // reds this: the clash guard's vocabulary is the RUNTIME class prefix, and a
    // mirror `.s-` name must not become a clash candidate (rvlexa/rvlexb: on
    // today's tree the widening is monotone and adds no overlap, so this fixture
    // is the only tooth).
    {
        let dir = std::env::temp_dir().join(format!("hk-drift-vocab-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let probe = dir.join("probe.scss");
        std::fs::write(&probe, ".s-auth {} .hk-a {}").unwrap();
        let got = classes_in(std::slice::from_ref(&probe));
        std::fs::remove_dir_all(&dir).ok();
        assert_eq!(
            got,
            std::collections::BTreeSet::from(["hk-a".to_string()]),
            "a non-hk- class must not enter the clash vocabulary",
        );
    }
    let legacy = classes_in(&legacy_files);
    let mirrored = classes_in(&mirror_files);
    // Coarse anti-collapse floors only (a scan near zero means the walker is
    // broken outright). Deliberately LOW: the real anti-vacuity is the
    // capability sentinels below, because a count cannot tell a crippled
    // walker from a legitimately shrinking legacy inventory -- retiring
    // menu.scss/tabs.scss/sidebar.scss per the whitelist notes drops the
    // legacy count from 216 to 131 (rv1886b/c both landed on that number),
    // so a tight floor would block the very debt paydown this guard enables.
    // comment-gate-ok: a count, not a behaviour; the capability sentinels
    // below carry the anti-vacuity claim and are MUT-anchored.
    assert!(
        legacy.len() >= 100,
        "legacy scan collapsed to {} names -- the brace walker is crippled",
        legacy.len()
    );
    assert!(
        mirrored.len() >= 700,
        "mirror scan collapsed to {} names -- the brace walker is crippled",
        mirrored.len()
    );
    // MUT: sentinel-capabilities -- dropping the `&` arm or the descendant
    // selector arm reds the two assertions below.
    //
    // Capability sentinels (rv1886a: floors alone let the line-first walker
    // through at 190/1493). Each name is invisible to a line-first scan:
    // `hk-bar-chart__axis` is an `&__axis` edge; `hk-icon` is a descendant
    // selector's first class (sidebar.scss:405, never at line start).
    assert!(
        mirrored.contains("hk-bar-chart__axis"),
        "brace walk must expand a &-suffix edge (the line-first scan cannot)"
    );
    assert!(
        legacy.contains("hk-icon"),
        "brace walk must surface a descendant selector's first class"
    );
    let clash: Vec<&String> = legacy
        .intersection(&mirrored)
        .filter(|name| !KNOWN_DUAL_SOURCES.contains(&name.as_str()))
        .collect();
    assert!(
        clash.is_empty(),
        "legacy sheets and mirrored sheets paint the same classes: {clash:?} — \
         retire the legacy rule (or rename) so the Vue geometry wins"
    );
}

/// Every localized key the mirrored components ask `hikari_i18n` for must
/// exist in the English bundle. A typo silently falls back to the literal, so
/// only a sentinel can catch it (R3 mutation M7 changed a key back to the
/// pre-wave namespace and the whole suite stayed green).
#[test]
fn mirrored_i18n_keys_exist_in_the_english_bundle() {
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR"));
    let components_dir = root.join("src");
    let bundle_path = root.join("../i18n/src/locales/en/components.toml");
    let Ok(bundle) = std::fs::read_to_string(&bundle_path) else {
        // The i18n crate is a sibling checkout; skip when it is absent.
        return;
    };
    let mut files = Vec::new();
    collect_files(&components_dir, &mut files);
    let mut missing: Vec<String> = Vec::new();
    for file in &files {
        if file.extension().and_then(|e| e.to_str()) != Some("rs") {
            continue;
        }
        let Ok(source) = std::fs::read_to_string(file) else {
            continue;
        };
        for line in source.lines() {
            let Some(at) = line.find("components.hk.") else {
                continue;
            };
            let rest = &line[at + "components.hk.".len()..];
            let key: String = rest
                .chars()
                .take_while(|c| c.is_ascii_alphanumeric() || *c == '.' || *c == '-' || *c == '_')
                .collect();
            // A key built by concatenation ends with a dot here; the real
            // suffix is resolved at runtime.
            if key.is_empty() || key.ends_with('.') {
                continue;
            }
            // The bundle lists keys as `hk.<key> = "…"` under `[components]`.
            let needle = format!("hk.{key} =");
            if !bundle.contains(&needle) {
                missing.push(format!("{}: components.hk.{key}", file.display()));
            }
        }
    }
    assert!(
        missing.is_empty(),
        "these keys are not in the English bundle (typos fall back silently): {missing:#?}"
    );

    // Present keys must ALSO agree with the English literal the code falls back
    // to — a same-key-different-text drift otherwise hides behind the fallback
    // (R2 caught `hk.imageLightbox.title` that way).
    let mut mismatched: Vec<String> = Vec::new();
    for file in files {
        if file.extension().and_then(|e| e.to_str()) != Some("rs") {
            continue;
        }
        let Ok(source) = std::fs::read_to_string(&file) else {
            continue;
        };
        // Whole-source scan (rustfmt splits long `t(` calls across lines).
        let mut cursor = 0usize;
        while let Some(offset) = source[cursor..].find("components.hk.") {
            let at = cursor + offset;
            let rest = &source[at + "components.hk.".len()..];
            let key: String = rest
                .chars()
                .take_while(|c| c.is_ascii_alphanumeric() || *c == '.' || *c == '-' || *c == '_')
                .collect();
            cursor = at + "components.hk.".len() + key.len();
            if key.is_empty() || key.ends_with('.') {
                continue;
            }
            // The literal right after the key, when the call passes one.
            let after = &rest[key.len()..];
            let Some(comma) = after.find(',') else {
                continue;
            };
            let tail = after[comma + 1..].trim_start();
            if !tail.starts_with('"') {
                continue;
            }
            let literal: String = tail[1..].chars().take_while(|c| *c != '"').collect();
            let translated = literal
                .chars()
                .any(|c| ('\u{3000}'..='\u{9fff}').contains(&c));
            if literal.is_empty() || translated {
                continue;
            }
            // Placeholder keys ({x}) compare with the placeholders stripped:
            // the surrounding copy must still agree (R3 M7 found them skipped).
            let strip = |text: &str| text.replace(['{', '}'], "");
            let needle = format!("hk.{key} = \"{}\"", strip(&literal));
            let bundle_stripped = bundle.replace(['{', '}'], "");
            if !bundle_stripped.contains(&needle) {
                mismatched.push(format!("{key}: code=\"{literal}\""));
            }
        }
    }
    assert!(
        mismatched.is_empty(),
        "bundle text disagrees with the code's English fallback: {mismatched:#?}"
    );
}

/// Every locale's `components.toml` must carry the SAME `hk.*` key set —
/// a locale missing a key (or carrying an extra one) silently diverges at
/// runtime: the English drift guard above only reads the en bundle, and
/// the en-literal comparison only checks keys the Rust sources reference.
/// Values are host-trust (untranslated keys stay permitted); the KEY SET
/// is not. Proven load-bearing by the close-out round's N4 mutation (a
/// zh-Hant value change — and, by the same blindness, any key drift —
/// left the whole suite green before this test existed).
#[test]
fn localized_component_bundles_carry_the_same_hk_keyset() {
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR"));
    let locales_dir = root.join("../i18n/src/locales");
    let Ok(entries) = std::fs::read_dir(&locales_dir) else {
        // The i18n crate is a sibling checkout; skip when it is absent.
        return;
    };
    let mut reference: Option<(String, Vec<String>)> = None;
    let mut diverged: Vec<String> = Vec::new();
    let mut checked = 0usize;
    let mut locale_dirs: Vec<_> = entries
        .filter_map(|entry| entry.ok().map(|e| e.path()))
        .filter(|path| path.is_dir())
        .collect();
    locale_dirs.sort();
    for dir in locale_dirs {
        let bundle_path = dir.join("components.toml");
        let Ok(bundle) = std::fs::read_to_string(&bundle_path) else {
            continue;
        };
        let mut keys: Vec<String> = bundle
            .lines()
            .filter_map(|line| line.strip_prefix("hk."))
            .filter_map(|line| line.split(" =").next())
            .map(|key| key.trim().to_string())
            .filter(|key| !key.is_empty())
            .collect();
        keys.sort();
        checked += 1;
        match &reference {
            None => {
                reference = Some((
                    dir.file_name().unwrap().to_string_lossy().into_owned(),
                    keys,
                ))
            }
            Some((reference_locale, reference_keys)) => {
                let locale = dir.file_name().unwrap().to_string_lossy().into_owned();
                if keys != *reference_keys {
                    let missing: Vec<&String> = reference_keys
                        .iter()
                        .filter(|k| !keys.contains(k))
                        .collect();
                    let extra: Vec<&String> = keys
                        .iter()
                        .filter(|k| !reference_keys.contains(k))
                        .collect();
                    diverged.push(format!(
                        "{locale} vs {reference_locale}: missing {missing:?}, extra {extra:?}"
                    ));
                }
            }
        }
    }
    assert!(
        checked > 0,
        "no components.toml bundles found under {}",
        locales_dir.display()
    );
    assert!(
        diverged.is_empty(),
        "localized bundles diverge in their hk.* key set: {diverged:#?}"
    );
}

/// The screen-identify family's localized strings must BYTE-EQUAL the
/// canonical Vue dictionary (`hk.screenIdentify.<key>` ↔
/// `hikari::screenIdentify.<key>`). The solar test below established the
/// pattern for one shared surface; this family is the second one — a Vue-side
/// value edit must land on both sides together or this goes red.
#[test]
fn localized_screen_identify_values_match_the_vue_canonical_bundle() {
    let manifest = std::path::Path::new(env!("CARGO_MANIFEST_DIR"));
    let crate_locales = manifest.join("../i18n/src/locales");
    let vue_locales = manifest.join("../vue/src/i18n/locales");
    if !crate_locales.is_dir() || !vue_locales.is_dir() {
        // Vendored sdist: neither upstream tree ships; mirrors self-contained.
        return;
    }
    let mut mismatches: Vec<String> = Vec::new();
    let mut checked = 0usize;
    let mut locale_dirs: Vec<_> = std::fs::read_dir(&crate_locales)
        .expect("crate locales dir readable")
        .filter_map(|entry| entry.ok().map(|e| e.path()))
        .filter(|path| path.is_dir())
        .collect();
    locale_dirs.sort();
    for dir in locale_dirs {
        let locale = dir.file_name().unwrap().to_string_lossy().into_owned();
        let crate_path = dir.join("components.toml");
        let vue_path = vue_locales.join(&locale).join("components.json");
        let (Ok(crate_text), Ok(vue_text)) = (
            std::fs::read_to_string(&crate_path),
            std::fs::read_to_string(&vue_path),
        ) else {
            mismatches.push(format!("{locale}: bundle files unreadable"));
            continue;
        };
        for line in crate_text.lines() {
            let Some(rest) = line.strip_prefix("hk.screenIdentify.") else {
                continue;
            };
            let Some((key, raw_value)) = rest.split_once(" = ") else {
                continue;
            };
            let Some(value) = raw_value
                .strip_prefix('"')
                .and_then(|v| v.strip_suffix('"'))
            else {
                mismatches.push(format!("{locale}/{key}: unparseable crate line {line:?}"));
                continue;
            };
            let needle = format!("\"hikari::screenIdentify.{key}\": \"");
            let Some(vline) = vue_text.lines().find(|l| l.contains(&needle)) else {
                mismatches.push(format!("{locale}/{key}: missing from the vue bundle"));
                continue;
            };
            let Some(vue_value) = vline
                .split(&needle)
                .nth(1)
                .and_then(|tail| tail.strip_suffix("\",").or_else(|| tail.strip_suffix('"')))
            else {
                mismatches.push(format!("{locale}/{key}: unparseable vue line {vline:?}"));
                continue;
            };
            checked += 1;
            if vue_value != value {
                mismatches.push(format!("{locale}/{key}: crate={value:?} vue={vue_value:?}"));
            }
        }
    }
    assert!(
        checked > 0,
        "no screenIdentify keys compared — the extraction shapes drifted"
    );
    assert!(
        mismatches.is_empty(),
        "crate screenIdentify values drifted from the vue canonical: {mismatches:#?}"
    );
}

/// Every locale's crate solar strings must BYTE-EQUAL the canonical Vue
/// dictionary (`hk.solarLocationSetting.<key>` ↔
/// `hikari::theme.solar.<key>`): the two forms are one product surface,
/// so a value may only change on both sides together. The keyset gate
/// above proves presence and the en literal guard only pins the code
/// fallbacks — this closes the non-en VALUE gap the solar wave's
/// close-out rounds recorded (round 5 caught the fr hemisphere gender
/// regressing exactly through it).
#[test]
fn localized_solar_values_match_the_vue_canonical_bundle() {
    let manifest = std::path::Path::new(env!("CARGO_MANIFEST_DIR"));
    let crate_locales = manifest.join("../i18n/src/locales");
    let vue_locales = manifest.join("../vue/src/i18n/locales");
    if !crate_locales.is_dir() || !vue_locales.is_dir() {
        // The i18n / vue checkouts are siblings; a vendored sdist copy
        // carries neither upstream tree — the mirrors are self-contained.
        return;
    }
    let mut mismatches: Vec<String> = Vec::new();
    let mut checked = 0usize;
    let mut locale_dirs: Vec<_> = std::fs::read_dir(&crate_locales)
        .expect("crate locales dir readable")
        .filter_map(|entry| entry.ok().map(|e| e.path()))
        .filter(|path| path.is_dir())
        .collect();
    locale_dirs.sort();
    for dir in locale_dirs {
        let locale = dir.file_name().unwrap().to_string_lossy().into_owned();
        let crate_path = dir.join("components.toml");
        let vue_path = vue_locales.join(&locale).join("platform.json");
        let (Ok(crate_text), Ok(vue_text)) = (
            std::fs::read_to_string(&crate_path),
            std::fs::read_to_string(&vue_path),
        ) else {
            mismatches.push(format!("{locale}: bundle files unreadable"));
            continue;
        };
        for line in crate_text.lines() {
            let Some(rest) = line.strip_prefix("hk.solarLocationSetting.") else {
                continue;
            };
            let Some((key, raw_value)) = rest.split_once(" = ") else {
                continue;
            };
            let Some(value) = raw_value
                .strip_prefix('"')
                .and_then(|v| v.strip_suffix('"'))
            else {
                mismatches.push(format!("{locale}/{key}: unparseable crate line {line:?}"));
                continue;
            };
            let needle = format!("\"hikari::theme.solar.{key}\": \"");
            let Some(vline) = vue_text.lines().find(|l| l.contains(&needle)) else {
                mismatches.push(format!("{locale}/{key}: missing from the vue bundle"));
                continue;
            };
            let Some(vue_value) = vline
                .split(&needle)
                .nth(1)
                .and_then(|tail| tail.strip_suffix("\",").or_else(|| tail.strip_suffix('"')))
            else {
                mismatches.push(format!("{locale}/{key}: unparseable vue line {vline:?}"));
                continue;
            };
            checked += 1;
            if vue_value != value {
                mismatches.push(format!("{locale}/{key}: crate={value:?} vue={vue_value:?}"));
            }
        }
    }
    assert!(
        checked > 0,
        "no solar keys compared — the extraction shapes drifted"
    );
    assert!(
        mismatches.is_empty(),
        "crate solar values drifted from the vue canonical: {mismatches:#?}"
    );
}

/// Every locale's crate load-more strings must BYTE-EQUAL the canonical Vue
/// dictionary (`hk.loadMore.<key>` ↔ `hikari::loadMore.<key>`). This is the
/// third surface on the solar / screen-identify pattern, and it is the one
/// whose absence had a price: the load-more copy alignment that replaced
/// `end` across the ten non-English bundles left a locale on the older
/// phrasing, and only a HUMAN round-close reading caught it — no test read
/// these values at all.
///
/// ONE divergence, pinned rather than papered over: `zh-Hans` / `loading`
/// (crate `加载中…`, Vue `正在加载…`). The two bundles carry this value
/// independently authored — neither side's literal is the other's edit, and
/// the two entries predate the copy-alignments that touched their siblings,
/// so this is an ORIGINAL divergence, not a regression anyone introduced
/// (confirm with `git log -S` per side rather than trusting a date here).
/// Aligning it is a translation decision, not a mechanical sync, so it stays
/// an explicit exception: the pin names the exact pair, asserts the two sides
/// are still genuinely different, and any FUTURE drift on the key — including
/// both sides drifting to the same new literal — still fails.
/// A locale never drifts silently, and neither side is ever trusted alone — comment-gate-ok: the PR #1810 mutation table backs every claim here (M-3 `ja/end` drift, M-4 both sides onto one literal, M-5 a locale losing its whole block, plus the old-guard-must-miss run proving the coverage loop load-bearing); two reviewers re-derived all four.
#[test]
fn localized_load_more_values_match_the_vue_canonical_bundle() {
    /// `(locale, key, crate value)` divergences accepted at base, each with
    /// its reason above.
    const PINNED_DIVERGENCES: &[(&str, &str, &str)] = &[("zh-Hans", "loading", "加载中…")];
    /// The surface's full key set. Both sides must carry ALL of them in EVERY
    /// locale: a locale whose `loadMore` block is renamed, moved or deleted
    /// contributes zero compared keys, so a bare `checked > 0` total would
    /// let it pass silently. Coverage is asserted per locale × per key below.
    const KEYS: &[&str] = &["more", "loading", "end", "endTotal"];

    let manifest = std::path::Path::new(env!("CARGO_MANIFEST_DIR"));
    let crate_locales = manifest.join("../i18n/src/locales");
    let vue_locales = manifest.join("../vue/src/i18n/locales");
    if !crate_locales.is_dir() || !vue_locales.is_dir() {
        // A vendored sdist copy carries neither sibling tree — the mirrors
        // are self-contained there.
        return;
    }
    let mut mismatches: Vec<String> = Vec::new();
    let mut checked = 0usize;
    let mut locale_dirs: Vec<_> = std::fs::read_dir(&crate_locales)
        .expect("crate locales dir readable")
        .filter_map(|entry| entry.ok().map(|e| e.path()))
        .filter(|path| path.is_dir())
        .collect();
    locale_dirs.sort();
    for dir in &locale_dirs {
        let locale = dir.file_name().unwrap().to_string_lossy().into_owned();
        let crate_path = dir.join("components.toml");
        let vue_path = vue_locales.join(&locale).join("components.json");
        let (Ok(crate_text), Ok(vue_text)) = (
            std::fs::read_to_string(&crate_path),
            std::fs::read_to_string(&vue_path),
        ) else {
            mismatches.push(format!("{locale}: bundle files unreadable"));
            continue;
        };
        let mut seen: Vec<&str> = Vec::new();
        for line in crate_text.lines() {
            let Some(rest) = line.strip_prefix("hk.loadMore.") else {
                continue;
            };
            let Some((key, raw_value)) = rest.split_once(" = ") else {
                continue;
            };
            let Some(value) = raw_value
                .strip_prefix('"')
                .and_then(|v| v.strip_suffix('"'))
            else {
                mismatches.push(format!("{locale}/{key}: unparseable crate line {line:?}"));
                continue;
            };
            let needle = format!("\"hikari::loadMore.{key}\": \"");
            let Some(vline) = vue_text.lines().find(|l| l.contains(&needle)) else {
                mismatches.push(format!("{locale}/{key}: missing from the vue bundle"));
                continue;
            };
            let Some(vue_value) = vline
                .split(&needle)
                .nth(1)
                .and_then(|tail| tail.strip_suffix("\",").or_else(|| tail.strip_suffix('"')))
            else {
                mismatches.push(format!("{locale}/{key}: unparseable vue line {vline:?}"));
                continue;
            };
            checked += 1;
            seen.push(key);
            if vue_value == value {
                continue;
            }
            // The pinned pair may keep ITS divergence and not grow another:
            // the crate side is pinned to the accepted literal and the Vue
            // side must still show the counterpart it was accepted against.
            let pinned = PINNED_DIVERGENCES.iter().any(|(p_locale, p_key, p_crate)| {
                *p_locale == locale && *p_key == key && *p_crate == value
            });
            if !pinned {
                mismatches.push(format!("{locale}/{key}: crate={value:?} vue={vue_value:?}"));
            }
        }
        // Per-locale coverage: every key the surface owns must be COMPARED in
        // this locale. `checked > 0` alone could not see a locale whose whole
        // `loadMore` block was renamed, moved or deleted — it would simply
        // contribute nothing and stay green.
        for key in KEYS {
            let hits = seen.iter().filter(|seen_key| *seen_key == key).count();
            if hits != 1 {
                mismatches.push(format!(
                    "{locale}/{key}: expected exactly one crate key, found {hits}"
                ));
            }
        }
        let strays: Vec<&str> = seen
            .iter()
            .copied()
            .filter(|seen_key| !KEYS.contains(seen_key))
            .collect();
        if !strays.is_empty() {
            mismatches.push(format!("{locale}: undeclared crate key(s) {strays:?}"));
        }
    }
    assert!(
        checked > 0,
        "no loadMore keys compared — the extraction shapes drifted"
    );
    assert!(
        mismatches.is_empty(),
        "crate loadMore values drifted from the vue canonical: {mismatches:#?}"
    );
    // The pinned exception must still BE an exception — a value alignment on
    // either side (the desirable fix) has to retire the pin, not linger as a
    // stale allowance that would hide a later regression.
    for (locale, key, crate_value) in PINNED_DIVERGENCES {
        assert!(
            locale_dirs.iter().any(|dir| dir
                .file_name()
                .is_some_and(|n| n == std::ffi::OsStr::new(locale))),
            "{locale}: pinned divergence names a locale this tree no longer carries"
        );
        let crate_text =
            std::fs::read_to_string(crate_locales.join(locale).join("components.toml"))
                .expect("pinned locale's crate bundle readable");
        assert!(
            crate_text
                .lines()
                .any(|line| line == format!("hk.loadMore.{key} = \"{crate_value}\"")),
            "{locale}/{key}: the pinned crate value moved — retire the pin"
        );
        // The pin is an allowance for a DIVERGENCE, so the divergence must be
        // real, and it must be real on BOTH sides at once: compare the two
        // literals against each other, not the crate literal against "is it
        // absent from vue". Otherwise a pair that drifted to the SAME wrong
        // literal would read as still-divergent and slip through.
        let vue_text = std::fs::read_to_string(vue_locales.join(locale).join("components.json"))
            .expect("pinned locale's vue bundle readable");
        let vue_needle = format!("\"hikari::loadMore.{key}\": \"");
        let vue_value = vue_text
            .lines()
            .find(|l| l.contains(&vue_needle))
            .and_then(|l| l.split(&vue_needle).nth(1))
            .and_then(|tail| tail.strip_suffix("\",").or_else(|| tail.strip_suffix('"')))
            .unwrap_or_else(|| panic!("{locale}/{key}: pinned pair missing from the vue bundle"));
        assert_ne!(
            crate_value, &vue_value,
            "{locale}/{key}: the two sides now agree (both {vue_value:?}) — retire the pin"
        );
    }
}

/// The corner-badge sheet keys ALL of its geometry on `data-placement`
/// (2026-11-05: the four corner overlays plus the two side placements).
/// A hand-rolled Rust host that still emits the retired `data-corner`
/// attribute silently loses every inset rule — the mark falls back to its
/// static position and only the base translate applies. The filter/search
/// trigger dots shipped that way until the mirror review caught it, and
/// their unit tests were actively ratifying the dead attribute; this guard
/// couples the emitters to the sheet's vocabulary from now on.
#[test]
fn corner_badge_hosts_speak_the_sheets_data_placement_vocabulary() {
    let src = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("src");
    let mut files = Vec::new();
    collect_files(&src, &mut files);
    let mut offenders = Vec::new();
    for file in &files {
        if file.extension().and_then(|e| e.to_str()) != Some("rs") {
            continue;
        }
        let source = std::fs::read_to_string(file).expect("read rust source");
        if source.contains("hk-corner-badge") && source.contains("data-corner") {
            offenders.push(file.display().to_string());
        }
    }
    assert!(
        offenders.is_empty(),
        "corner-badge geometry is keyed on data-placement; these sources still \
         carry data-corner (update the emitters and their doc contracts): {offenders:?}"
    );
}
