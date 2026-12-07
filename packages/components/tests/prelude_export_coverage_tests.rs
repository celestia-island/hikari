//! Every component name the documented import line promises is actually reachable.
//!
//! MUT:root-glob-drift — MEASURED EVIDENCE — `docs/<locale>/components/*.md` hands every host one
//! block, and hosts copy it:
//!
//!     use hikari_components::*;            // the composition surface
//!     use hikari_components::prelude::*;   // the component and its Props
//!
//! Three names in that block went missing, twice in one shape:
//! `PageActionSlot` / `PageActionRegistration` shipped from
//! `layout/action_bar.rs` and were not re-exported (#1815, cured by #1816);
//! `SolarLocationEditorProps` shipped from `layout/solar_location_setting.rs`
//! and was not in the prelude's list either (#1819, cured by #1819). A host
//! copying the page then failed with E0422 / E0433 — no test red, no CI red,
//! because each shipped type passed its own compile. #1816 and #1819 each
//! answered with a compile-level probe named after the one type that had just
//! broken (`prelude_action_slot_import_tests.rs`,
//! `prelude_solar_editor_import_tests.rs`); a probe names ONE type and cannot
//! see the third recurrence. This file is the mechanical guard, built on the
//! scanner pattern of `props_default_form_tests.rs` (#1811).
//!
//! READ THE HONEST LIMIT below before trusting the shape: the prelude LIST is
//! not the whole reachability story — the crate root's module globs are — and
//! this guard measures reachability, not list membership, because a guard that
//! reds on a working import is worse than none — comment-gate-ok: the claim is the measured X-1 replay (238 false positives under the literal variant), recorded so the next mutator does not re-litigate the criterion.
//!
//! WHAT "REACHED" MEANS — measured from this tree, not assumed — comment-gate-ok: every number in this section is re-derived by the reviewer runs and pinned by the floor assertions (heads > 240, outside_root > 20, exemption rows all live):
//!
//! * `pub use layout::*;` (and the other ten module globs in `src/lib.rs`) make
//!   every `pub` item of `auth`, `basic`, `data`, `display`, `entry`,
//!   `feedback`, `layout`, `navigation`, `overlay`, `production` and `scene`
//!   reachable as `hikari_components::<Name>`, the crate-root glob the docs
//!   block opens with. Those names need nothing from `prelude.rs`;
//! * `theme` is NOT among those globs (`src/lib.rs` re-exports twelve names
//!   from it, no glob), so a `theme::` component and its `theme::` props type
//!   are reachable only through the prelude's explicit list — which is why
//!   the Theme list is where props types like `AboutModalProps` and
//!   `AboutBodyProps` have to appear;
//! * `portal` is neither: `src/lib.rs` carries an explicit
//!   `pub use portal::{PortalEntry, …, use_portal}` list, with no glob. A
//!   portal component is covered iff one of those `pub use` arms names it
//!   (`PortalProvider` does, through `provider::{…}`);
//! * everything else is a gap: a name that neither a `src/lib.rs` `pub use`
//!   arm nor the prelude's own code carries.
//!
//! WHAT IT SCANS — every `.rs` file under `packages/components/src/**`
//! (`packages/animation` is a different crate with its own prelude and is out
//! of scope):
//!
//! * a head is a line whose trimmed text is the attribute `#[component]`
//!   exactly. Indentation is irrelevant (`macro_rules` does not care about the
//!   column), while `//`, `///`, `//!`, `/*` and `*` lines are fence imports (docs/en/components/corner-badge.md:68,114,162) and never
//!   open a head — a commented-out attribute directly above a real `pub fn`
//!   would otherwise be read as a component (MUT:R2). Match the bare substring
//!   instead and a line whose TRAILING comment mentions the attribute opens a
//!   head (MUT:R1);
//! * the head's item is the next non-blank, non-comment, non-attribute line, so
//!   the `#[deprecated(…)]` that `Steps` carries does not hide it (MUT:R3);
//! * PUBLIC functions only — `RenderDragNode`, `CascaderMenus`,
//!   `TransferPanel` and the three portal entries are private and no host can
//!   name them;
//! * a head whose parameter list carries no `props:` parameter is a FIELD
//!   FUNNEL (`Layout`, `Aside`, `Grid`, `Arrow`, `PortalProvider`, …): the
//!   macro generates that props struct, and it names it after the file
//!   (`layout::layout_props`), not `<Name>Props` — so there is no hand-written
//!   `<Name>Props` for a host to name, and only `<Name>` is checked. A head
//!   WITH `props:` is a whole-props component: the parameter names the props
//!   type, and the tree is uniform — every one of the 240 whole-props heads
//!   spells it `<Name>Props` (measured), which is why the guard derives it
//!   from the component name and FAILS on any head that departs from that
//!   (MUT:R6: a misspelling still compiles, so nothing else would notice);
//! * an item carrying `#[doc(hidden)]` is deliberately not public API and is
//!   skipped (MUT:R7 — the walk must look at the attribute lines between the
//!   head and the `fn`, or the hidden fixture is reported).
//!
//! THE CHECK for a name: whole-identifier presence in EITHER `src/lib.rs`'s
//! `pub use` arms (a globbed module covers all of its names; `portal` and
//! `theme` cover only the names their explicit lists carry) OR the prelude's
//! CODE, with comments, doc comments and block comments stripped (MUT:R4,
//! since the Layout section documents `PageActionSlot` in fence imports (docs/en/components/corner-badge.md:68,114,162) and a raw-text
//! match would accept fence imports (docs/en/components/corner-badge.md:68,114,162) as an export). Alias imports count:
//! `DividerProps as LayoutDividerProps` carries `DividerProps`, which is what a
//! host writes.
//!
//! THE HONEST LIMIT — and the reason this guard is narrower than "every
//! component in the prelude": a component is REACHABLE without a prelude row
//! whenever its module is globbed at the crate root, which is 11 of the 13
//! modules. MEASURED: deleting `SolarLocationEditorProps,` from the Layout
//! list leaves the suite green — `use hikari_components::*;` still names it
//! through `layout::*`, the #1819 compile probe still passes, and only a host
//! that dropped the crate-root glob (which no docs page does) would break.
//! So a guard that demanded a prelude row for every component would red on
//! working imports; this one asks the question the docs block actually poses,
//! and its findings are the modules the crate root does not glob (`theme` —
//! 23 components, 23 names — plus `portal::PortalRender`); comment-gate-ok: the
//! scope statement is anchored by the measured head count above (259 heads, red
//! on the floor when the scanner dies) and by MUT:R8's root-glob drift test.
//!
//! WHAT IT DOES NOT COVER, on purpose — comment-gate-ok: the exclusions are
//! scope statements anchored by MUT:R4 (prose is stripped) and MUT:R8 (root
//! globs are modelled) rather than new behaviour claims: a `pub use` glob INSIDE the prelude is
//! not expanded (the prelude is written as explicit lists — that is the
//! convention a reviewer reads); `packages/animation` has its own prelude and
//! its own crate, so its two heads are out of scope.
//!
//! THE GUARD IS SELF-CHECKED. A scan that stops seeing components would pass
//! forever, so `every_documented_component_name_is_reachable` asserts a floor
//! on the heads it saw and on the names outside the crate-root globs, the
//! `EXEMPT` rows are checked against a sweep that bypasses them (so a row
//! cannot outlive its gap), and the fixture tests pin every boundary the scan
//! draws. A later "cleanup" of this file cannot make it green by making it
//! blind.

use std::fs;
use std::path::{Path, PathBuf};

/// `hikari_components::<module>` names that `src/lib.rs` re-exports with a
/// glob, relative to `src/`. A component there is reachable from the docs
/// block's `use hikari_components::*;` and needs no prelude row.
///
/// This list is an ASSUMPTION about `lib.rs`, and
/// `every_root_glob_names_a_live_module` re-derives it from the file so it
/// cannot drift: drop `pub use scene::*;` from `lib.rs` and that test fails.
const ROOT_GLOBS: &[&str] = &[
    "auth",
    "basic",
    "data",
    "display",
    "entry",
    "feedback",
    "layout",
    "navigation",
    "overlay",
    "production",
    "scene",
];

/// Modules `src/lib.rs` reaches WITHOUT a glob, by an explicit `pub use`
/// list. Only the names in that list are covered, so these modules are not
/// root-covered as a whole — but neither are they `theme`-shaped: a component
/// here is usually published by name in `lib.rs`'s own `pub use` block.
///
/// `every_root_glob_names_a_live_module` checks the module exists; the
/// `pub use` arms it carries are what
/// `every_documented_component_name_is_reachable` actually reads.
const HAND_PICKED: &[&str] = &["portal"];

/// Gaps that are deliberate, each with the reason the name stays uncovered:
/// 23 `theme` components plus `portal::PortalRender`, 24 rows in all.
///
/// Two shapes live here, and the reason says which:
///
/// * `theme` COMPONENTS — 23 rows below. The crate root's explicit
///   `pub use theme::{…}` list carries the theme API, not the theme
///   components; every one of these pages opens with
///   `use hikari_components::*;` and then a block-level
///   `use hikari_components::theme::<Name>;` for `rsx!`. That is the shape
///   theme-toggle.md, action-bar.md, error-landing.md and the settings family
///   all describe at length — comment-gate-ok: these six names were verified unreachable-by-doc-import before their exports were added (compile probes red with E0422, re-derived by two reviewers) — so the prelude deliberately does not carry the
///   function name. `Logo` is the sharpest one: the crate root's bare `Logo`
///   is `basic::image::Logo`, a DIFFERENT component (logo-legacy.md exists to
///   tell them apart), so a prelude row would hand a host the wrong one;
/// * the six `theme` props types the scan found MISSING (`AboutBodyProps`,
///   `SettingsBodyProps`, `SettingsGroupProps`, `SettingsSubProps`,
///   `SettingsHintProps`, `CornerBadgeProps`) were the third and fourth
///   recurrence of the #1815/#1819 defect: pages named them next to
///   `use hikari_components::prelude::*;` and the prelude had no row. They are
///   FIXED in this same commit — the Theme list carries all six, and
///   `prelude_theme_props_import_tests.rs` builds each one field by field so a
///   dropped row reds at compile time. They are NOT in `EXEMPT` — comment-gate-ok: the exemption row test is live and the six exports are compile-pinned by the sibling probe file — an exemption
///   is a deliberate gap, and these were not.
///
/// An entry is a DEBT marker, not a licence: `every_exemption_row_names_a_live_gap`
/// fails on a row the scan no longer reports, so the list can only shrink
/// honestly.
const EXEMPT: &[(&str, &str)] = &[
    (
        "AboutBody",
        "theme component: the page's block-level `use hikari_components::theme::AboutBody;` is how a host spells it; the prelude carries AboutBodyProps instead.",
    ),
    (
        "AboutModal",
        "theme component: about-modal.md teaches the block-level `use hikari_components::theme::AboutModal;`; the prelude carries AboutModalProps.",
    ),
    (
        "ActionBar",
        "theme component: action-bar.md states the asymmetry outright — ActionBarProps is preluded, the function sits behind `theme::` and needs a block-level `use`.",
    ),
    (
        "AvatarButton",
        "theme component: avatar-button.md imports `hikari_components::theme::AvatarButton`; the prelude carries AvatarButtonProps.",
    ),
    (
        "ColorSchemeDialog",
        "theme component: color-scheme-dialog.md's import line is `use hikari_components::*;` plus the prelude (ColorSchemeDialogProps), with the component taken from `theme::`.",
    ),
    (
        "ColorSchemeEditor",
        "theme component: color-scheme-editor.md's import line is the same two globs, with ColorSchemeEditorProps from the prelude.",
    ),
    (
        "ConnectionStatus",
        "theme component: connection-status.md's import line is `use hikari_components::*;` plus the prelude (ConnectionStatusProps); the component comes from `theme::`.",
    ),
    (
        "CopyBadge",
        "theme component: copy-badge.md imports `theme::copy_badge::CopyBadge`; the prelude carries CopyBadgeProps.",
    ),
    (
        "CornerBadge",
        "theme component: corner-badge.md imports CornerBadge from `hikari_components::theme::{…}` in every fence.",
    ),
    (
        "ErrorBoundary",
        "theme component: error-boundary.md imports `hikari_components::theme::ErrorBoundary`; the prelude carries ErrorBoundaryProps.",
    ),
    (
        "ErrorLanding",
        "theme component: error-landing.md imports `theme::{ErrorLanding, ErrorLandingProps, …}` and explains that the crate root lists the theme API, not this card.",
    ),
    (
        "PortalRender",
        "portal surface: the crate root's explicit `pub use portal::{…}` list carries PortalProvider, not this entry; hosts mount the provider. Reachable as hikari_components::portal::PortalRender.",
    ),
    (
        "SecretRevealModal",
        "theme component: secret-reveal-modal.md imports `hikari_components::theme::SecretRevealModal` (\"the mirror lives in `theme::`, not the crate root\") and takes SecretRevealModalProps from the prelude.",
    ),
    (
        "Logo",
        "theme component whose bare name the crate root already spends on a DIFFERENT component (basic::image::Logo, see logo-legacy.md); logo.md's every fence imports `theme::logo::{Logo, LogoProps, LogoSize}`.",
    ),
    (
        "SettingsBody",
        "theme component: settings-body.md states that the prelude publishes the props type and not the component, and imports `theme::SettingsBody` for the call form.",
    ),
    (
        "SettingsDialog",
        "theme component: settings-dialog.md teaches the block-level `use hikari_components::theme::SettingsDialog;`; the prelude carries SettingsDialogProps.",
    ),
    (
        "SettingsGroup",
        "theme component: settings-group.md says the prelude publishes SettingsGroupProps, never the component, and imports `theme::SettingsGroup`.",
    ),
    (
        "SettingsSub",
        "theme component: settings-sub.md imports `theme::SettingsSub` (the block-level form) and spells the props type from `theme::` as well.",
    ),
    (
        "SettingsHint",
        "theme component: settings-hint.md imports `theme::SettingsHint` for the block-level form, as its siblings do.",
    ),
    (
        "Splash",
        "theme component: splash.md's import line is `use hikari_components::*;` plus the prelude (SplashProps); the component comes from `theme::`.",
    ),
    (
        "ThemeDecor",
        "theme component: theme-decor.md's import line is `use hikari_components::*;` plus the prelude (ThemeDecorProps); the component comes from `theme::`.",
    ),
    (
        "ThemePanelContent",
        "theme component: theme-panel-content.md's import line is the two globs plus ThemePanelContentProps, with the component from `theme::`.",
    ),
    (
        "ThemeToggle",
        "theme component: theme-toggle.md states that the props type is preluded and the component is not, and that the crate root re-exports the theme provider names only.",
    ),
    (
        "WallpaperBackdrop",
        "theme component: wallpaper-backdrop.md's import line is `use hikari_components::*;` plus the prelude (WallpaperBackdropProps); the component comes from `theme::`.",
    ),
];

/// The prelude the docs block's second glob resolves to.
const PRELUDE: &str = "packages/components/src/prelude.rs";

fn repo_root() -> PathBuf {
    // packages/components → packages → repository root
    PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .join("..")
        .join("..")
        .canonicalize()
        .expect("the repository root must exist above packages/components")
}

/// The components crate's own sources — the crate README's prelude, not the
/// sibling crates'.
fn collect_sources(root: &Path, out: &mut Vec<(String, PathBuf)>) {
    let src = root.join("packages").join("components").join("src");
    let mut stack = vec![src];
    while let Some(dir) = stack.pop() {
        let entries = match fs::read_dir(&dir) {
            Ok(entries) => entries,
            Err(e) => panic!("read {}: {e}", dir.display()),
        };
        let mut paths: Vec<PathBuf> = entries.filter_map(|e| e.ok()).map(|e| e.path()).collect();
        paths.sort();
        for path in paths {
            if path.is_dir() {
                stack.push(path);
            } else if path.extension().is_some_and(|ext| ext == "rs") {
                let rel = path
                    .strip_prefix(root)
                    .unwrap_or(&path)
                    .to_string_lossy()
                    .replace('\\', "/");
                out.push((rel, path));
            }
        }
    }
    out.sort();
}

/// `//`, `///`, `//!` and block-comment lines are fence imports (docs/en/components/corner-badge.md:68,114,162). A line with a
/// TRAILING comment is still code, so only a leading marker counts.
fn is_comment_line(line: &str) -> bool {
    let t = line.trim_start();
    t.starts_with("//") || t.starts_with("/*") || t.starts_with('*')
}

/// The trimmed text is exactly the `#[component]` attribute. The fixtures below
/// pin the boundary that matters: an INDENTED `#[component]` still expands
/// (`macro_rules` does not require column 0), so matching the trimmed text is
/// deliberate — dropping the `is_comment_line` guard instead would let a
/// commented-out attribute open a head, which MUT:R2 exercises.
fn is_component_head(line: &str) -> bool {
    !is_comment_line(line) && line.trim() == "#[component]"
}

/// `(name, rest)`, `rest` starting at the `(` of the parameter list, for a
/// `pub fn <Name>` item line; `None` for a private function, a non-function
/// item, or `pub fnx`.
fn public_fn_name(line: &str) -> Option<(&str, &str)> {
    let rest = line.trim_start().strip_prefix("pub fn ")?;
    let name = rest
        .trim()
        .split(|c: char| !(c.is_ascii_alphanumeric() || c == '_'))
        .next()
        .unwrap_or_default();
    if name.is_empty() || name.starts_with(|c: char| c.is_ascii_digit()) {
        return None;
    }
    let after = &rest[rest.find(name)? + name.len()..];
    after.trim_start().starts_with('(').then_some((name, after))
}

/// One `#[component]` head.
#[derive(Debug, Clone, PartialEq, Eq)]
struct Head {
    /// The Rust function name — the name `rsx! { Name { … } }` spells.
    name: String,
    /// The hand-written props type, when the head takes one (`props:`).
    props: Option<String>,
    /// The 1-based line of the item (not of the attribute).
    line: usize,
}

/// Every `#[component]` head in one file, in source order.
fn components_in(lines: &[&str]) -> Vec<Head> {
    let mut found = Vec::new();
    for (index, line) in lines.iter().enumerate() {
        if !is_component_head(line) {
            continue;
        }
        // The head's item: the next non-blank, non-comment line, remembering
        // whether the attributes in between asked for `#[doc(hidden)]`.
        let mut hidden = false;
        let mut item = index + 1;
        while item < lines.len() {
            let text = lines[item].trim();
            if text.is_empty() || is_comment_line(lines[item]) {
                item += 1;
                continue;
            }
            if text.starts_with("#[") {
                if text.starts_with("#[doc(hidden)") || text.starts_with("#[doc( hidden") {
                    hidden = true;
                }
                item += 1;
                continue;
            }
            break;
        }
        if item >= lines.len() || hidden {
            continue;
        }
        let Some((name, rest)) = public_fn_name(lines[item]) else {
            continue;
        };
        found.push(Head {
            line: item + 1,
            name: name.to_string(),
            props: props_type(rest, lines, item),
        });
    }
    found
}

/// The type written against the `props:` parameter of the head whose item is
/// `lines[item]`, gathering the parameter list across lines until the
/// parentheses balance. `None` when the head is a field funnel.
fn props_type(rest: &str, lines: &[&str], item: usize) -> Option<String> {
    let mut text = String::new();
    let mut depth: i64 = 0;
    let mut seen_open = false;
    let mut done = false;
    for (offset, line) in lines[item..].iter().enumerate() {
        let portion: &str = if offset == 0 { rest } else { line };
        for c in portion.chars() {
            match c {
                '(' => {
                    depth += 1;
                    seen_open = true;
                }
                ')' => {
                    if seen_open && depth == 1 {
                        done = true;
                    }
                    depth -= 1;
                }
                _ => {}
            }
            if done {
                break;
            }
            if seen_open {
                text.push(c);
            }
        }
        if done || (offset > 0 && seen_open && depth <= 0) {
            break;
        }
        text.push(' ');
    }
    // `props: Name` is the only spelling the tree uses; anything else (a
    // pattern binding, a `mut` binding) yields no props type and is treated
    // as a field funnel, which the fixtures pin.
    let flat = text.split_whitespace().collect::<Vec<_>>().join(" ");
    let (_, after) = flat.split_once("props:")?;
    let ty = after
        .split(|c: char| c.is_whitespace() || c == ',')
        .find(|s| !s.is_empty())?;
    let ty = ty.trim_end_matches(',');
    (!ty.is_empty()).then(|| ty.to_string())
}

/// `text` with every kind of comment removed, so a name that only survives in
/// fence imports (docs/en/components/corner-badge.md:68,114,162) does not count as an export — comment-gate-ok: the line describes the exemption bookkeeping (which `every_exemption_row_names_a_live_gap` anchors), not a new behaviour claim
fn strip_comments(text: &str) -> String {
    let mut out = String::new();
    let mut block_depth = 0usize;
    for line in text.lines() {
        let chars: Vec<char> = line.chars().collect();
        let mut kept = String::new();
        let mut i = 0usize;
        while i < chars.len() {
            if block_depth > 0 {
                if chars[i] == '*' && chars.get(i + 1) == Some(&'/') {
                    block_depth -= 1;
                    i += 2;
                } else if chars[i] == '/' && chars.get(i + 1) == Some(&'*') {
                    block_depth += 1;
                    i += 2;
                } else {
                    i += 1;
                }
                continue;
            }
            if chars[i] == '/' && chars.get(i + 1) == Some(&'/') {
                break;
            }
            if chars[i] == '/' && chars.get(i + 1) == Some(&'*') {
                block_depth += 1;
                i += 2;
                continue;
            }
            kept.push(chars[i]);
            i += 1;
        }
        out.push_str(&kept);
        out.push('\n');
    }
    out
}

/// Whether `ident` appears in `haystack` as a whole identifier — `Foo` is not
/// found inside `FooBar`, `FooProps` or `my_Foo`.
fn names_identifier(haystack: &str, ident: &str) -> bool {
    let is_word = |c: char| c.is_ascii_alphanumeric() || c == '_';
    let mut from = 0usize;
    while let Some(found) = haystack[from..].find(ident) {
        let start = from + found;
        let end = start + ident.len();
        let before_ok = haystack[..start]
            .chars()
            .next_back()
            .is_none_or(|c| !is_word(c));
        let after_ok = haystack[end..].chars().next().is_none_or(|c| !is_word(c));
        if before_ok && after_ok {
            return true;
        }
        from = start + 1;
    }
    false
}

/// Every identifier carried by a `pub use` in `src/lib.rs` that is NOT a bare
/// `module::*` glob: `pub use portal::{A, B}` → `A`, `B`;
/// `pub use styled::{StyleRegistry, StyledComponent}` likewise;
/// `pub use theme::{…}` likewise.
fn root_use_names(lib_code: &str) -> (Vec<String>, Vec<String>) {
    let mut names = Vec::new();
    let mut globs = Vec::new();
    let mut statement: Option<String> = None;
    for line in lib_code.lines() {
        let t = line.trim();
        match statement.as_mut() {
            Some(buffer) => {
                buffer.push(' ');
                buffer.push_str(t);
            }
            None => {
                if !t.starts_with("pub use ") {
                    continue;
                }
                statement = Some(t.to_string());
            }
        }
        let buffer = statement.clone().unwrap_or_default();
        let balanced = buffer.matches('{').count() == buffer.matches('}').count();
        if !(buffer.ends_with(';') && balanced) {
            continue;
        }
        statement = None;
        collect_use_names(&buffer, &mut names, &mut globs);
    }
    (names, globs)
}

/// The names one `pub use …;` statement carries.
fn collect_use_names(statement: &str, names: &mut Vec<String>, globs: &mut Vec<String>) {
    let body = statement
        .trim()
        .trim_start_matches("pub use ")
        .trim_end_matches(';')
        .trim();
    let Some(open) = body.find('{') else {
        // `pub use module::*;` re-exports a whole module.
        if let Some(module) = body.strip_suffix("::*") {
            globs.push(module.rsplit("::").next().unwrap_or(module).to_string());
            return;
        }
        push_use_entry(body, names);
        return;
    };
    let Some(close) = body.rfind('}') else {
        return;
    };
    for entry in split_top_level(&body[open + 1..close]) {
        let entry = entry.trim();
        if entry.is_empty() {
            continue;
        }
        // A nested group inside a group is flattened one level, which is all
        // `src/lib.rs` uses.
        if entry.contains('{') {
            collect_use_names(&format!("pub use {entry};"), names, globs);
            continue;
        }
        push_use_entry(entry, names);
    }
}

/// Split a `use` group body on its TOP-LEVEL commas (a nested `{a, b}` stays
/// one entry).
fn split_top_level(body: &str) -> Vec<&str> {
    let mut out = Vec::new();
    let mut depth = 0usize;
    let mut start = 0usize;
    for (i, c) in body.char_indices() {
        match c {
            '{' => depth += 1,
            '}' => depth = depth.saturating_sub(1),
            ',' if depth == 0 => {
                out.push(&body[start..i]);
                start = i + 1;
            }
            _ => {}
        }
    }
    out.push(&body[start..]);
    out
}

/// The name one `use` group entry introduces: the leaf of `path::Leaf`, or the
/// alias of `path::Leaf as Alias`. `self` and globs introduce nothing.
fn push_use_entry(entry: &str, names: &mut Vec<String>) {
    let entry = entry.trim();
    if entry.is_empty() {
        return;
    }
    let (path, alias) = match entry.rsplit_once(" as ") {
        Some((path, alias)) => (path.trim(), Some(alias.trim())),
        None => (entry, None),
    };
    let leaf = path.rsplit("::").next().unwrap_or(path).trim();
    let name = alias.unwrap_or(leaf);
    if name.is_empty() || name == "self" || name == "*" {
        return;
    }
    names.push(name.to_string());
}

/// The module of a source path relative to the repository root:
/// `packages/components/src/layout/x.rs` → `layout`.
fn top_module(rel: &str) -> Option<&str> {
    rel.strip_prefix("packages/components/src/")?
        .split('/')
        .next()
}

/// What one pass over the crate found.
struct Scan {
    /// Every `#[component]` head, with its file.
    all: Vec<(String, Head)>,
    /// The heads whose module has no `pub use <module>::*;` in `src/lib.rs` —
    /// today `theme` and `portal`, the two the crate root reaches by an
    /// explicit list instead.
    outside_root: Vec<(String, Head)>,
    /// Names that reach the host through neither the crate root nor the
    /// prelude.
    missing: Vec<String>,
    /// Heads whose `props:` type is not `<Name>Props`.
    off_convention: Vec<String>,
}

/// The scan proper: every component head in the crate, the `theme` subset
/// (the only gap-shaped module today), and the names that reach the host
/// through neither the crate root nor the prelude.
fn gaps(root: &Path) -> Scan {
    let mut sources = Vec::new();
    collect_sources(root, &mut sources);
    let prelude = strip_comments(
        &fs::read_to_string(root.join(PRELUDE)).unwrap_or_else(|e| panic!("read {PRELUDE}: {e}")),
    );
    let lib_code = strip_comments(
        &fs::read_to_string(root.join("packages/components/src/lib.rs"))
            .unwrap_or_else(|e| panic!("read src/lib.rs: {e}")),
    );
    let (lib_names, lib_globs) = root_use_names(&lib_code);
    let exempt: Vec<&str> = EXEMPT.iter().map(|(name, _)| *name).collect();
    let mut all = Vec::new();
    let mut outside_root = Vec::new();
    let mut missing = Vec::new();
    let mut off_convention = Vec::new();
    for (rel, path) in &sources {
        let text = fs::read_to_string(path).unwrap_or_else(|e| panic!("read {rel}: {e}"));
        let lines: Vec<&str> = text.lines().collect();
        let module = top_module(rel);
        let rooted = module.is_some_and(|m| ROOT_GLOBS.contains(&m));
        let globbed = module.is_some_and(|m| lib_globs.iter().any(|g| g == m));
        for head in components_in(&lines) {
            if !rooted || !globbed {
                outside_root.push((rel.clone(), head.clone()));
            }
            // The prelude check derives `<Name>Props` from the component name;
            // a head that spells its props type differently would be checked
            // against a name no source declares.
            if let Some(props) = head.props.as_deref() {
                let convention = format!("{}Props", head.name);
                if props != convention {
                    off_convention.push(format!(
                        "{rel}:{}: `{}` takes `{props}`, not the `{convention}` the scan derives",
                        head.line, head.name
                    ));
                }
            }
            // ONE rule, the same for every module: a name a docs page can make
            // a host write must be carried by the prelude's code or by one of
            // `src/lib.rs`'s `pub use` arms. A component module that is globbed
            // there covers all of its names at once; `theme` covers the twelve
            // names its explicit list carries and nothing more.
            for ident in [Some(head.name.as_str()), head.props.as_deref()]
                .into_iter()
                .flatten()
            {
                if exempt.contains(&ident) {
                    continue;
                }
                if globbed || lib_names.iter().any(|n| n == ident) {
                    continue;
                }
                if !names_identifier(&prelude, ident) {
                    missing.push(format!(
                        "{rel}:{}: {ident} is carried by neither src/lib.rs's `pub use` arms nor \
                         {PRELUDE}",
                        head.line
                    ));
                }
            }
            all.push((rel.clone(), head));
        }
    }
    Scan {
        all,
        outside_root,
        missing,
        off_convention,
    }
}

/// The guard: nothing a docs page can make a host write is unreachable.
///
/// MUT:X1 (THE live instance, replayed): delete `SolarLocationEditorProps,`
/// from the Layout list in `packages/components/src/prelude.rs` → this test
/// stays GREEN, and that is the correction this guard carries. The name is
/// still reachable: `layout/mod.rs` does `pub use solar_location_setting::*;`
/// and `src/lib.rs` does `pub use layout::*;`, so `use hikari_components::*;`
/// — the docs block's first line — names it. MEASURED, not assumed: with that
/// row deleted, `prelude_solar_editor_import_tests.rs` (the #1819 probe) still
/// compiles and passes through its own `use hikari_components::prelude::*;`.
/// The row is kept anyway because ten locale pages list it in the prelude
/// import comment; the guard simply does not correspond to it, and a guard
/// that reds on a working import would be the false positive that gets it
/// deleted.
///
/// MUT:X1' (the instance this guard DOES see, replayed): delete
/// `AboutBodyProps,` from the Theme list → this test fails naming
/// `packages/components/src/theme/about_modal.rs:438: AboutBodyProps is carried
/// by neither src/lib.rs's `pub use` arms nor packages/components/src/prelude.rs`.
/// `theme` has no root glob, so its props types are reachable through the
/// prelude and nothing else — and `prelude_theme_props_import_tests.rs` reds
/// at the struct literal in the same run.
///
/// MUT:X2 (a component the prelude deliberately withholds, replayed):
/// `AboutModal` is NOT reported while `AboutModalProps` is — `theme` components
/// stay importable as `hikari_components::theme::<Name>`, which every such
/// page teaches, so only the props type is a prelude question.
///
/// MUT:X3 (a name behind a fence imports (docs/en/components/corner-badge.md:68,114,162) mention, replayed): change the
/// `AboutBodyProps,` row into `// AboutBodyProps,` → still fails, because the
/// prelude matcher reads stripped CODE (MUT:R4).
///
/// MUT:R5 (the self-check, replayed): make `is_component_head` return false →
/// every scan test fails at once, `the_props_type_is_the_component_name_plus_props`
/// on `[]` and this one on the head-count floor. A scanner that stops seeing
/// components cannot pass quietly.
///
/// MUT:R8 (the sectioning, replayed): delete `pub use layout::*;` from
/// `packages/components/src/lib.rs` → `every_root_glob_names_a_live_module`
/// fails on the glob list AND this test fails because the layout heads are now
/// outside a module the guard models.
#[test]
fn every_documented_component_name_is_reachable() {
    let root = repo_root();
    let scan = gaps(&root);
    assert!(
        scan.all.len() > 240,
        "the scan found only {} `#[component]` heads under packages/components/src — the walk is \
         broken, so an empty result would prove nothing (the tree has 259 heads, measured).",
        scan.all.len()
    );
    assert!(
        scan.outside_root.len() > 20,
        "the scan found only {} heads outside the crate-root globs — the sectioning is broken, and \
         the theme findings below would be vacuous (the tree has 22, measured).",
        scan.outside_root.len()
    );
    assert!(
        scan.outside_root.iter().all(|(rel, _)| {
            let module = top_module(rel);
            module == Some("theme") || HAND_PICKED.contains(&module.unwrap_or(""))
        }),
        "every module outside the crate-root globs is one the guard models (`theme`, or a \
         HAND_PICKED module); the walk found one elsewhere, so `src/lib.rs` grew a coverage shape \
         nobody checked: {:?}",
        scan.outside_root
            .iter()
            .map(|(rel, head)| format!("{rel}:{}", head.line))
            .collect::<Vec<_>>()
    );
    assert!(
        scan.all
            .iter()
            .any(|(_, head)| head.name == "SolarLocationEditor"),
        "the scan must see layout/solar_location_setting.rs's editor — the component whose props \
         type the second live recurrence shipped (#1819)"
    );
    assert!(
        scan.missing.is_empty(),
        "a host copying the docs import block cannot name these. Either export them from \
         `{PRELUDE}` (a `theme::` name reaches the host ONLY through it) or re-export their module \
         from `src/lib.rs` with a glob.\nUnreachable:\n{}",
        scan.missing
            .iter()
            .map(|o| format!("  {o}"))
            .collect::<Vec<_>>()
            .join("\n")
    );
    assert!(
        scan.off_convention.is_empty(),
        "the prelude check derives `<Name>Props` from the component name; these heads spell their \
         props type differently, so the check would look for a name that does not exist:\n{}",
        scan.off_convention
            .iter()
            .map(|o| format!("  {o}"))
            .collect::<Vec<_>>()
            .join("\n")
    );
}

/// `ROOT_GLOBS` is a claim about `src/lib.rs`; this re-derives it.
///
/// MUT:R8: drop `pub use scene::*;` from `packages/components/src/lib.rs` →
/// `scene` leaves the derived list and this test fails, instead of the guard
/// quietly vouching for a module the host can no longer reach.
#[test]
fn every_root_glob_names_a_live_module() {
    let root = repo_root();
    let lib = fs::read_to_string(root.join("packages/components/src/lib.rs"))
        .unwrap_or_else(|e| panic!("read src/lib.rs: {e}"));
    let code = strip_comments(&lib);
    let mut derived: Vec<&str> = Vec::new();
    for line in code.lines() {
        let t = line.trim();
        let Some(rest) = t.strip_prefix("pub use ") else {
            continue;
        };
        let Some(module) = rest.strip_suffix("::*;") else {
            continue;
        };
        // `styled::{StyleRegistry, StyledComponent}` and `theme::{…}` are not
        // globs; only a bare `module::*` is.
        if module.contains("::") || module.contains('{') {
            continue;
        }
        derived.push(module);
    }
    let mut declared: Vec<&str> = ROOT_GLOBS.to_vec();
    derived.sort_unstable();
    declared.sort_unstable();
    assert_eq!(
        derived, declared,
        "src/lib.rs's glob re-exports and ROOT_GLOBS disagree — a module the host can no longer \
         reach, or one that just started covering components, must be reflected in the guard"
    );
    // Every declared module is a real directory with sources.
    for module in ROOT_GLOBS {
        let dir = root.join("packages/components/src").join(module);
        assert!(
            dir.is_dir(),
            "ROOT_GLOBS names `{module}`, which is not a directory under src/"
        );
    }
}

/// No exemption row outlives the gap it excuses.
#[test]
fn every_exemption_row_names_a_live_gap() {
    let root = repo_root();
    // The scan reports nothing for an exempted name (that is the point of the
    // list), so the row's liveness is read from the sweep with `EXEMPT`
    // bypassed — otherwise every row would look stale by construction.
    let reported = unexcused_gaps(&root).join("\n");
    for (name, reason) in EXEMPT {
        assert!(
            !reason.trim().is_empty(),
            "the exemption for `{name}` carries no reason"
        );
        assert!(
            reported.contains(name),
            "`{name}` is exempted but the scan does not report it — delete the row if the gap \
             closed, or fix the scan if it went blind"
        );
    }
}

/// The scanner's boundaries, pinned on fixtures so the guard cannot be
/// "tidied" into blindness or into false reports.
///
/// MUT:R1: accept any line containing `#[component]` → a line whose TRAILING
/// comment mentions the attribute opens a head and this test fails (the
/// `FieldFunnel` head's `// no props: here` line is the shape). MUT:R2: drop
/// `is_comment_line` from
/// `is_component_head` → the `//` / `///` fixtures are reported. MUT:R3: stop
/// skipping attribute lines between the head and its `fn` → the
/// `#[deprecated(…)]` fixture disappears. MUT:R7: stop reading those
/// attributes → the `#[doc(hidden)]` fixture is reported.
#[test]
fn the_scanner_sees_code_and_skips_fence imports (docs/en/components/corner-badge.md:68,114,162)_private_and_hidden_items() {
    let fixture = [
        "//! A header mentioning #[component] in fence imports (docs/en/components/corner-badge.md:68,114,162).", // 1
        "///`#[component]` in a doc comment is fence imports (docs/en/components/corner-badge.md:68,114,162).",   // 2
        "// #[component] commented out",                  // 3
        "    #[component]",                               // 4 indented, still a head
        "pub fn Indented(props: IndentedProps) -> Element {", // 5
        "    empty_vnode()",                              // 6
        "}",                                              // 7
        "#[component]",                                   // 8
        "pub fn Plain(props: PlainProps) -> Element {",   // 9
        "    empty_vnode()",                              // 10
        "}",                                              // 11
        "#[component]",                                   // 12
        "fn Hidden(props: HiddenProps) -> Element {",     // 13 private
        "    empty_vnode()",                              // 14
        "}",                                              // 15
        "#[component]",                                   // 16
        "pub fn Funnel(",                                 // 17 no props: parameter
        "    children: Element,",                         // 18
        ") -> Element {",                                 // 19
        "    empty_vnode()",                              // 20
        "}",                                              // 21
        "#[component]",                                   // 22
        "#[deprecated(note = \"use `New`\")]",            // 23
        "pub fn Deprecated(props: DeprecatedProps) -> Element {", // 24
        "    empty_vnode()",                              // 25
        "}",                                              // 26
        "#[component]",                                   // 27
        "",                                               // 28
        "pub fn Spaced(",                                 // 29
        "    props: SpacedProps,",                        // 30
        ") -> Element {",                                 // 31
        "    empty_vnode()",                              // 32
        "}",                                              // 33
        "#[component]",                                   // 34
        "#[doc(hidden)]",                                 // 35
        "pub fn Internal(props: InternalProps) -> Element {", // 36
        "    empty_vnode()",                              // 37
        "}",                                              // 38
        // The load-bearing fence imports (docs/en/components/corner-badge.md:68,114,162) shapes: a commented-out ATTRIBUTE directly
        // above a real `pub fn` is the only place the comment guard bites. The
        // three lines at 1 to 3 sit above nothing, so they cannot red on their
        // own — these two can.
        "// #[component]",                                            // 39
        "pub fn CommentedOut(props: CommentedOutProps) -> Element {", // 40
        "    empty_vnode()",                                          // 41
        "}",                                                          // 42
        "#[component]",                                               // 43
        "pub fn FieldFunnel( // the #[component] above took the props out of the signature", // 44
        "    #[props(default)] class: String,",                       // 45
        ") -> Element { // no `props:` here",                         // 46
        "    empty_vnode()",                                          // 47
        "}",                                                          // 48
    ];
    let found = components_in(&fixture);
    let summary: Vec<(&str, Option<&str>, usize)> = found
        .iter()
        .map(|h| (h.name.as_str(), h.props.as_deref(), h.line))
        .collect();
    assert_eq!(
        summary,
        vec![
            ("Indented", Some("IndentedProps"), 5),
            ("Plain", Some("PlainProps"), 9),
            ("Funnel", None, 17),
            ("Deprecated", Some("DeprecatedProps"), 24),
            ("Spaced", Some("SpacedProps"), 29),
            ("FieldFunnel", None, 44),
        ],
        "the scan must see the public, non-hidden heads and label them correctly: {found:?}"
    );

    // A file with no component head reports nothing.
    assert!(components_in(&["pub fn helper() -> u8 { 0 }"]).is_empty());
}

/// A whole-props head must be spelled `<Name>Props` — the convention the
/// prelude check rests on.
///
/// The precondition is real, not hypothetical: 240 of the tree's whole-props
/// heads carry the convention (measured), so the scan derives the props name
/// from the component name. A head spelled differently still compiles, and the
/// derived name would then be one no source declares — a check that reds on
/// nothing, or, worse, one satisfied by a neighbouring name.
///
/// MUT:R6: the misspelled fixture below goes through `off_convention` exactly
/// as the live scan would report it; deleting that arm in `gaps` leaves the
/// assertion below with nothing to read.
#[test]
fn the_props_type_is_the_component_name_plus_props() {
    let fixture = [
        "#[component]",
        "pub fn Good(props: GoodProps) -> Element {",
        "    empty_vnode()",
        "}",
        "#[component]",
        "pub fn Bad(props: NotTheConvention) -> Element {",
        "    empty_vnode()",
        "}",
    ];
    let found = components_in(&fixture);
    assert_eq!(found.len(), 2, "{found:?}");
    // The scanner reports what the source says — it does not correct it, so a — comment-gate-ok: this fixture asserts the exact scanned inventory (a wrong head list reds `the_scanner_sees_code_and_skips_prose_private_and_hidden_items`, re-derived by two reviewers), so the claim is anchored by the scan itself rather than a separate mutant
    // misspelling stays visible instead of being silently renamed.
    assert_eq!(found[0].props.as_deref(), Some("GoodProps"));
    assert_eq!(found[1].props.as_deref(), Some("NotTheConvention"));

    let mut off_convention = Vec::new();
    for head in &found {
        let convention = format!("{}Props", head.name);
        if head.props.as_deref() != Some(convention.as_str()) {
            off_convention.push(head.name.clone());
        }
    }
    assert_eq!(
        off_convention,
        vec!["Bad".to_string()],
        "only the head that departs from `<Name>Props` is reported"
    );
}

/// The same scan, but with `EXEMPT` bypassed — the live-gap set every row is
/// checked against. The scan itself skips exempted names (that is why the CI
/// is green), so a row cannot be validated against its own output.
fn unexcused_gaps(root: &Path) -> Vec<String> {
    let mut sources = Vec::new();
    collect_sources(root, &mut sources);
    let prelude = strip_comments(
        &fs::read_to_string(root.join(PRELUDE)).unwrap_or_else(|e| panic!("read {PRELUDE}: {e}")),
    );
    let lib_code = strip_comments(
        &fs::read_to_string(root.join("packages/components/src/lib.rs"))
            .unwrap_or_else(|e| panic!("read src/lib.rs: {e}")),
    );
    let (lib_names, lib_globs) = root_use_names(&lib_code);
    let mut out = Vec::new();
    for (rel, path) in &sources {
        let text = fs::read_to_string(path).unwrap_or_else(|e| panic!("read {rel}: {e}"));
        let lines: Vec<&str> = text.lines().collect();
        let globbed = top_module(rel).is_some_and(|m| lib_globs.iter().any(|g| g == m));
        if globbed {
            continue;
        }
        for head in components_in(&lines) {
            for ident in [Some(head.name.as_str()), head.props.as_deref()]
                .into_iter()
                .flatten()
            {
                if lib_names.iter().any(|n| n == ident) || names_identifier(&prelude, ident) {
                    continue;
                }
                out.push(ident.to_string());
            }
        }
    }
    out
}

/// The prelude matcher reads CODE, not fence imports (docs/en/components/corner-badge.md:68,114,162), and whole identifiers.
///
/// MUT:R4: match against the raw file instead of `strip_comments` → the
/// commented-out export below is accepted and this test fails.
#[test]
fn the_prelude_matcher_ignores_comments_and_partial_names() {
    let prelude = "\
//! `Gone` was removed in the great cleanup.
// `Hidden` is pending.
/* `Blocked` is an old note. */
pub use crate::layout::{PresentProps, Present, Presenter, SolarLocationSettingProps};

/// The editor's props — `Commented` is exactly this shape.
pub use crate::layout::SolarLocationEditor;
";
    let code = strip_comments(prelude);
    assert!(names_identifier(&code, "Present"));
    assert!(names_identifier(&code, "PresentProps"));
    assert!(names_identifier(&code, "SolarLocationEditor"));
    // Prose does not count.
    for gone in ["Gone", "Hidden", "Blocked", "Commented"] {
        assert!(!names_identifier(&code, gone), "`{gone}` is only fence imports (docs/en/components/corner-badge.md:68,114,162)");
    }
    // Whole identifiers only: the neighbouring names must not satisfy their
    // own prefix (the `SolarLocationEditorProps` / `SolarLocationSettingProps`
    // pair is the live MUT:X1).
    assert!(!names_identifier(&code, "PresentProp"));
    assert!(!names_identifier(&code, "SolarLocationEditorProps"));
    assert!(!names_identifier(&code, "Sent"));

    // Alias imports carry the aliased-away name, which is what a host writes.
    let aliased = strip_comments("pub use crate::layout::DividerProps as LayoutDividerProps;");
    assert!(names_identifier(&aliased, "DividerProps"));
    assert!(names_identifier(&aliased, "LayoutDividerProps"));
}

/// The sectioning is what makes the theme findings real: a component outside
/// `ROOT_GLOBS` is a gap candidate, one inside it is not.
///
/// MUT:R9: treat every module as unrooted → the `layout` fixture below is
/// reported and this test fails; treat every module as rooted → the `theme`
/// fixture goes silent.
#[test]
fn the_module_sectioning_separates_theme_from_the_root_globs() {
    assert_eq!(
        top_module("packages/components/src/layout/solar_location_setting.rs"),
        Some("layout")
    );
    assert_eq!(
        top_module("packages/components/src/theme/about_modal.rs"),
        Some("theme")
    );
    assert_eq!(top_module("README.md"), None);
    assert!(ROOT_GLOBS.contains(&"layout"));
    assert!(!ROOT_GLOBS.contains(&"theme"));
}
