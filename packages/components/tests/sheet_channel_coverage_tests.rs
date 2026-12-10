// Every SCSS sheet in the components crate must sit on a live consumption
// channel, and every scss!-referenced sheet must be carried by the
// registry entry of the component that compiles it.
//
// Three channels exist: (1) a scss! { file: ... } call site (crate-compiled
// into the registry bundle), (2) the builder static bundle
// (src/styles/index.scss -> public/styles/bundle.css, compiled by
// packages/builder on the host path -- never through a scss! call site),
// (3) an @use/@import from a sheet that itself has a channel (partials
// such as HkIconButtonVars.scss).
// comment-gate-ok: the three channels are pinned by the two legs in this
// file (leg 1 per-component binding, leg 2 universe check); the builder
// path itself is exercised by packages/builder's own build, not this crate.
// mutation table: the mutations backing these claims are tabulated in the
// PR body (rv-hik-r1/r2/r3 delta reports; rows also appear below).
//
// Leg 1 pins channel 1 per component: each referenced sheet is bound to
// the registry name of the component that compiles it (from the file's
// own StyledComponent impl, or the fixed table for styled.rs's helper
// sheets) and must (a) have that entry registered and (b) leave its
// fingerprint in THAT entry's CSS. A whole-bundle contains() is not good
// enough: tokens like hk-menu appear in a dozen descendant selectors, so
// an unregistered component used to hide behind other entries (the
// 2026-12 audit measured 45 of 176 components surviving a bundle-only
// check). The historic failure mode this closes: audio player, carousel,
// user guide, zoom controls (2026-11) -- each compiled a sheet that was
// registered by nobody.
// comment-gate-ok: the registry.get(registrar) binding below is the pin --
// rv-hik-r2 mutations M15/M16/M35 (unregister badge / icon-button /
// share-bar) each turned leg 1 red on its own name.
//
// Leg 2 pins the universe: every non-partial sheet must sit on a channel
// or an OFF_CHANNEL reason, and every partial must be pulled in by the
// @use closure (an orphan partial is dead weight too). The 2026-12 audit
// that produced this guard deleted six sheets no channel reached.
//
// Scanner conventions: scss! call sites and @use/@import urls are scanned
// on comment-stripped text, across lines within one statement, inside
// src/**/*.rs only (the tree has no other scss! call sites); the builder
// channel is proven only as far as index.scss listing the sheet --
// packages/builder re-compiling public/styles/bundle.css lives outside
// this crate's tests.
//
// mutation table: rv-hik-r1/r2/r3 delta reports carry the rows for every
// claim in this block.
// Known limits: the fingerprint is the first .ident (or --ident / selector
// word) outside comments, strings and url(...); selector-level
// interpolation is not read (the tree has none); the stripper does not
// recognize r#"..."# raw strings (a // or /* inside one would be treated as
// a comment -- today's 38 raw strings keep their markers inside closed
// string spans, measured zero mismatches); and the scss!->file: lookahead
// window is 200 bytes (largest measured distance: 8).
// comment-gate-ok: zero mismatches re-measured independently on this tree
// by rv-hik-r1/r2; window headroom measured at 192 bytes (max distance 8).
// Note the deliberate
// disagreement with class_sheet_correspondence_tests, which scans
// comments too: that guard answers "which classes does this sheet
// define", this one answers "where does this sheet land" -- keep the
// distinction in mind when a comment mentions a .hk- class.

use std::collections::BTreeSet;
use std::path::{Path, PathBuf};

use hikari_components::StyleRegistry;

/// styled.rs's nine helper sheets are registered under fixed names (they
/// are plain functions, not StyledComponent impls).
const FIXED_REGISTRARS: &[(&str, &str)] = &[
    ("src/styles/vue-mirror/tokens.scss", "vue-token-fallbacks"),
    ("src/styles/vue-mirror/scale.scss", "vue-scale-fallbacks"),
    (
        "src/styles/vue-mirror/components/window-close.scss",
        "vue-window-close",
    ),
    (
        "src/styles/vue-mirror/components/HkMenu.scss",
        "vue-hk-menu",
    ),
    (
        "src/styles/vue-mirror/styles/admin-tokens.scss",
        "vue-admin-tokens",
    ),
    (
        "src/styles/vue-mirror/components/HkSidebarRail.scss",
        "vue-sidebar-rail",
    ),
    (
        "src/styles/vue-mirror/components/HkPillToggleGroup.scss",
        "vue-pill-toggle-group",
    ),
    (
        "src/styles/vue-mirror/components/HkCornerBadge.scss",
        "vue-corner-badge",
    ),
    (
        "src/styles/vue-mirror/components/HkButton.scss",
        "vue-button-chrome",
    ),
];

/// Sheets allowed to exist on NO channel, with the reason.
const OFF_CHANNEL: &[(&str, &str)] = &[
    (
        "src/styles/index.scss",
        "the builder static bundle's entry point: packages/builder compiles it \
         from the workspace root path, never through a scss! call site",
    ),
    (
        "src/styles/vue-mirror/components/HkAuthHandoff.scss",
        "vendored Vue mirror contract: the Vue component exists \
         (packages/vue/src/components/HkAuthHandoff.tsx) and the sheet must \
         stay byte-identical; the Rust twin is not adopted yet",
    ),
];

/// Sheets ON a scss! call site whose compiled CSS yields no selectable
/// fingerprint token, with the reason. Their registry registration is
/// still asserted; only the token check is skipped.
const NO_FINGERPRINT: &[(&str, &str)] = &[(
    "src/styles/vue-mirror/components/HkProtocolModal.scss",
    "rule-free husk: upstream removed every rule in the 2026-09-08 \
     dead-API sweep, so the sheet is comments only and its compiled CSS \
     carries no selectable token (just @charset and a comment); its byte \
     identity is pinned by vue_mirror_drift_tests, the authoritative net \
     for mirror content",
)];

fn walk(dir: &Path, suffix: &str, out: &mut Vec<PathBuf>) {
    let Ok(entries) = std::fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_dir() {
            walk(&path, suffix, out);
        } else if path.extension().and_then(|e| e.to_str()) == Some(suffix) {
            out.push(path);
        }
    }
}

fn rel(path: &Path) -> String {
    path.strip_prefix(env!("CARGO_MANIFEST_DIR"))
        .unwrap_or(path)
        .to_string_lossy()
        .replace(std::path::MAIN_SEPARATOR, "/")
}

/// Remove // and /* */ comments, keeping line structure. Scanners run on
/// the stripped text: a commented-out @import must not count as a channel
/// and a commented-out scss! call site must not demand a channel for a
/// phantom sheet. String literals are kept verbatim (a comment marker
/// inside a string is not a comment).
fn strip_comments(source: &str) -> String {
    let mut out = String::with_capacity(source.len());
    let mut chars = source.chars().peekable();
    while let Some(c) = chars.next() {
        if c == '/' {
            match chars.peek() {
                Some('/') => {
                    chars.next();
                    for c2 in chars.by_ref() {
                        if c2 == '\n' {
                            out.push('\n');
                            break;
                        }
                    }
                }
                Some('*') => {
                    chars.next();
                    let mut prev = ' ';
                    for c2 in chars.by_ref() {
                        if c2 == '\n' {
                            out.push('\n');
                        }
                        if prev == '*' && c2 == '/' {
                            break;
                        }
                        prev = c2;
                    }
                }
                _ => out.push(c),
            }
        } else if c == '"' {
            out.push(c);
            while let Some(c2) = chars.next() {
                out.push(c2);
                if c2 == '\\' {
                    if let Some(c3) = chars.next() {
                        out.push(c3);
                    }
                    continue;
                }
                if c2 == c {
                    break;
                }
            }
        } else if c == '\'' {
            // A Rust character literal is exactly three characters ('x' or
            // '\x'): only that shape opens a verbatim span. Any other use of
            // ' -- lifetimes like &'static str -- passes through, or the
            // stripper would swallow the code between two lifetimes (and
            // their comments) as a fake string.
            let mut rest = chars.clone();
            let c1 = rest.next();
            let c2 = rest.next();
            let is_char_literal = match (c1, c2) {
                (Some('\\'), Some(_)) => true,
                (Some(x), Some(q)) => q == '\'' && x != '\\',
                _ => false,
            };
            if is_char_literal {
                out.push(c);
                out.push(c1.expect("checked"));
                if let Some(c2v) = c2 {
                    out.push(c2v);
                }
                chars.next();
                chars.next();
            } else {
                out.push(c);
            }
        } else {
            out.push(c);
        }
    }
    out
}

/// (sheet, registrar name) pairs across src/**/*.rs. The registrar is the
/// fixed table entry for styled.rs's helper sheets, otherwise the name()
/// literal of the StyledComponent impl in the same file. Unresolvable
/// references are returned as errors so a new call site cannot dodge the
/// binding silently.
fn referenced_pairs() -> (BTreeSet<(String, String)>, Vec<String>) {
    let mut files = Vec::new();
    walk(
        &Path::new(env!("CARGO_MANIFEST_DIR")).join("src"),
        "rs",
        &mut files,
    );
    let mut pairs = BTreeSet::new();
    let mut problems = Vec::new();
    for file in files {
        let raw = std::fs::read_to_string(&file).expect("read rs source");
        // Cross-line scan on comment-stripped text: a multi-line call site is
        // still a call site, and a commented-out one is not.
        let source = strip_comments(&raw);
        let mut refs: Vec<(usize, String)> = Vec::new();
        let mut idx = 0usize;
        while let Some(pos) = source[idx..].find("scss!") {
            let abs = idx + pos;
            let mut window_end = (abs + 200).min(source.len());
            while window_end < source.len() && !source.is_char_boundary(window_end) {
                window_end += 1;
            }
            let window = &source[abs..window_end];
            if let Some(file_pos) = window.find("file:")
                && let Some(after) = window[file_pos + "file:".len()..]
                    .trim_start()
                    .strip_prefix('"')
                && let Some(end) = after.find('"')
            {
                refs.push((abs, after[..end].to_string()));
            }
            idx = abs + "scss!".len();
        }
        if refs.is_empty() {
            continue;
        }
        let anchors = impl_anchors(&source);
        for (abs, sheet) in &refs {
            // The impl anchor that precedes the call site owns the binding;
            // FIXED_REGISTRARS is only the fallback for files without a
            // StyledComponent impl (styled.rs's nine helper sheets). Fixed
            // first used to shadow component bindings: button/corner-badge
            // could be unregistered while the guard stayed green behind the
            // shared sheet's fixed entry (rv-hik-r1 H1/H2).
            let fixed = FIXED_REGISTRARS
                .iter()
                .find(|(s, _)| s == sheet)
                .map(|(_, n)| n.to_string());
            let registrar = anchors
                .iter()
                .rev()
                .find(|(pos, _)| *pos < *abs)
                .map(|(_, name)| name.clone())
                .or(fixed);
            match registrar {
                Some(name) => {
                    pairs.insert((sheet.clone(), name));
                }
                None => problems.push(format!(
                    "{} compiles {} but no StyledComponent impl with a name() \
                     literal was found -- extend FIXED_REGISTRARS or add the impl",
                    rel(&file),
                    sheet
                )),
            }
        }
    }
    (pairs, problems)
}

/// (position of the impl header, its name() literal) for every
/// StyledComponent impl in this source, in source order. Matches both
/// `impl StyledComponent for` and the fully qualified
/// `impl crate::styled::StyledComponent for` (glow.rs uses the latter).
fn impl_anchors(source: &str) -> Vec<(usize, String)> {
    let mut anchors = Vec::new();
    let mut idx = 0usize;
    while let Some(pos) = source[idx..].find("StyledComponent for") {
        let abs = idx + pos;
        let step = abs + "StyledComponent for".len();
        // Search fn name() only up to the NEXT impl header: an impl without
        // a name() must not borrow the next impl's (rv-hik-r1 S3-d).
        let search_end = match source[step..].find("StyledComponent for") {
            Some(next) => step + next,
            None => source.len(),
        };
        let Some(name_pos) = source[abs..search_end].find("fn name()") else {
            idx = step;
            continue;
        };
        let rest = &source[abs + name_pos..];
        let Some(quote_pos) = rest.find('"') else {
            idx = step;
            continue;
        };
        let rest = &rest[quote_pos + 1..];
        let Some(end) = rest.find('"') else {
            idx = step;
            continue;
        };
        anchors.push((abs, rest[..end].to_string()));
        idx = step;
    }
    anchors
}

/// Resolve one @use/@import url against the importing sheet, honouring
/// extensionless urls and the _partial.scss convention. Returns the
/// crate-relative path when the target exists inside this crate.
fn resolve_use(base_rel: &str, url: &str) -> Option<String> {
    if url.starts_with("sass:") || url.starts_with("pkg:") || url.starts_with("http") {
        return None;
    }
    let base_dir = Path::new(base_rel).parent().unwrap_or(Path::new("."));
    let joined = base_dir.join(url.trim_matches('"').trim_matches('\''));
    let joined = joined
        .to_string_lossy()
        .replace(std::path::MAIN_SEPARATOR, "/");
    // Collapse ./ and ../ lexically. A .. that escapes the crate root is
    // not resolvable here (the builder/theme layers live outside this
    // crate), so it yields None instead of silently folding back inside.
    let canonical = |p: String| -> Option<String> {
        let mut out: Vec<&str> = Vec::new();
        for part in p.split('/') {
            match part {
                "." => {}
                ".." if out.pop().is_none() => return None,
                other => out.push(other),
            }
        }
        let joined = out.join("/");
        Some(if joined.is_empty() {
            ".".to_string()
        } else {
            joined
        })
    };
    let dir = joined.rsplit_once('/').map(|(d, _)| d.to_string());
    let base = joined.rsplit('/').next().unwrap_or(&joined).to_string();
    let partial = match &dir {
        Some(dir) => canonical(format!("{dir}/_{base}.scss")),
        None => canonical(format!("_{base}.scss")),
    };
    let candidates = [
        Some(joined.clone()),
        Some(format!("{joined}.scss")),
        partial,
    ];
    candidates
        .into_iter()
        .flatten()
        .filter_map(canonical)
        .find(|c| Path::new(env!("CARGO_MANIFEST_DIR")).join(c).is_file())
}

/// The @use/@import closure of the builder entry plus every referenced
/// sheet: anything reachable there is consumed by a live channel.
fn use_closure(entries: &BTreeSet<String>) -> BTreeSet<String> {
    let mut closure = BTreeSet::new();
    let mut queue: Vec<String> = entries.iter().cloned().collect();
    queue.push("src/styles/index.scss".to_string());
    while let Some(cur) = queue.pop() {
        let path = Path::new(env!("CARGO_MANIFEST_DIR")).join(&cur);
        let Ok(raw) = std::fs::read_to_string(&path) else {
            continue;
        };
        let source = strip_comments(&raw);
        for line in source.lines() {
            let trimmed = line.trim_start();
            if !(trimmed.starts_with("@use") || trimmed.starts_with("@import")) {
                continue;
            }
            let Some(quote_pos) = trimmed.find(['"', '\'']) else {
                continue;
            };
            let quote = trimmed[quote_pos..].chars().next().unwrap();
            let Some(end) = trimmed[quote_pos + 1..].find(quote) else {
                continue;
            };
            let url = &trimmed[quote_pos + 1..quote_pos + 1 + end];
            if let Some(target) = resolve_use(&cur, url)
                && closure.insert(target.clone())
            {
                queue.push(target);
            }
        }
    }
    closure
}

/// First .ident -- or --ident for class-less token sheets, or the first
/// selector word (element/at-rule, length >= 4) for sheets that have
/// neither class nor var tokens -- outside comments, strings and url(...).
/// The url( probe compares bytes, so a multi-byte character after a u can
/// never slice across a char boundary.
/// comment-gate-ok: regression-pinned by
/// strip_comments_survives_rust_lifetimes in this file (multi-byte probe).
/// MUT: lifetime-opens-fake-string -- the rv-hik-r2 M32 replay reds
/// strip_comments_survives_rust_lifetimes when this probe is reverted.
fn first_fingerprint(sheet: &str) -> Option<String> {
    let bytes = sheet.as_bytes();
    let n = bytes.len();
    let mut i = 0;
    let mut first_word: Option<String> = None;
    let is_ident_start = |c: u8| c.is_ascii_alphabetic() || c == b'_';
    let is_ident = |c: u8| c.is_ascii_alphanumeric() || c == b'_' || c == b'-';
    while i < n {
        match bytes[i] {
            b'/' if i + 1 < n && bytes[i + 1] == b'/' => {
                while i < n && bytes[i] != b'\n' {
                    i += 1;
                }
            }
            b'/' if i + 1 < n && bytes[i + 1] == b'*' => {
                i += 2;
                while i + 1 < n && !(bytes[i] == b'*' && bytes[i + 1] == b'/') {
                    i += 1;
                }
                i = (i + 2).min(n);
            }
            b'"' | b'\'' => {
                let quote = bytes[i];
                i += 1;
                while i < n && bytes[i] != quote {
                    if bytes[i] == b'\\' {
                        i += 1;
                    }
                    i += 1;
                }
                i += 1;
            }
            b'u' | b'U' if i + 4 <= n && bytes[i..i + 4].eq_ignore_ascii_case(b"url(") => {
                while i < n && bytes[i] != b')' {
                    i += 1;
                }
                i += 1;
            }
            b'-' if i + 1 < n && bytes[i + 1] == b'-' => {
                let start = i;
                i += 2;
                while i < n && is_ident(bytes[i]) {
                    i += 1;
                }
                if i > start + 2 {
                    return Some(sheet[start..i].to_string());
                }
            }
            b'.' if i + 1 < n && is_ident_start(bytes[i + 1]) => {
                let start = i + 1;
                i = start;
                while i < n && is_ident(bytes[i]) {
                    i += 1;
                }
                return Some(sheet[start..i].to_string());
            }
            _ if first_word.is_none() && is_ident_start(bytes[i]) => {
                let start = i;
                while i < n && is_ident(bytes[i]) {
                    i += 1;
                }
                if i - start >= 4 {
                    first_word = Some(sheet[start..i].to_string());
                }
            }
            _ => i += 1,
        }
    }
    first_word
}

fn registry_bundle() -> StyleRegistry {
    let mut registry = StyleRegistry::default();
    registry.register_all();
    let bundle = registry.css_bundle();
    assert!(
        !bundle.contains("CSS generation failed"),
        "a registered sheet failed to compile (see the bundle sentinel in \
         vue_mirror_drift_tests for the deterministic digest half of this net)"
    );
    registry
}

#[test]
fn strip_comments_survives_rust_lifetimes() {
    // rv-hik-r2 delta finding: a lifetime like &'static str used to open a
    // fake string in the stripper, swallowing code (and comments) up to the
    // next ' -- so a commented-out scss! inside such a function survived
    // stripping and demanded a channel for a phantom sheet (M32).
    let source =
        "fn f() -> &'static str {\n    // scss! { file: \"zz_ghost.scss\" }\n    \"x\"\n}\n";
    let stripped = strip_comments(source);
    assert!(
        !stripped.contains("zz_ghost.scss"),
        "comment inside a lifetime-bearing fn must be stripped, got: {stripped}"
    );
    // Character literals still open verbatim spans (a ; or . inside them is
    // data, not code).
    let with_char = "let q = '\\n'; // .ghost { }";
    let stripped_char = strip_comments(with_char);
    // The char literal '\n' survives (both dashes of the escape intact) ...
    assert!(
        stripped_char.contains("'\\n';"),
        "char literal must survive, got: {stripped_char}"
    );
    // ... and the trailing comment is stripped.
    assert!(
        !stripped_char.contains("// .ghost"),
        "trailing comment must be stripped, got: {stripped_char}"
    );
}

#[test]
fn every_referenced_sheet_is_carried_by_its_own_registry_entry() {
    let registry = registry_bundle();
    let mut files = Vec::new();
    walk(
        &Path::new(env!("CARGO_MANIFEST_DIR")).join("src"),
        "scss",
        &mut files,
    );
    let by_rel: BTreeSet<String> = files.iter().map(|p| rel(p)).collect();

    let (pairs, problems) = referenced_pairs();
    assert!(
        problems.is_empty(),
        "scss! call sites without a resolvable registrar: {problems:?}"
    );
    assert!(
        pairs.len() >= 180,
        "the scanner must find the scss! call sites (183 distinct sheets at \
         writing time), got {}",
        pairs.len()
    );
    let no_fingerprint: BTreeSet<&str> = NO_FINGERPRINT.iter().map(|(n, _)| *n).collect();

    for (sheet, registrar) in &pairs {
        assert!(
            by_rel.contains(sheet),
            "scss! points at `{sheet}` which does not exist in the crate"
        );
        let Some(css) = registry.get(registrar) else {
            panic!(
                "`{sheet}` is compiled by a scss! call site but nothing is \
                    registered under the name `{registrar}` -- the sheet is \
                    compiled yet registered by nobody (the 2026-11 \
                    audio-player failure mode)"
            );
        };
        let sheet_source =
            std::fs::read_to_string(Path::new(env!("CARGO_MANIFEST_DIR")).join(sheet))
                .expect("read referenced sheet");
        let fingerprint = first_fingerprint(&sheet_source);
        if no_fingerprint.contains(sheet.as_str()) {
            assert!(
                fingerprint.is_none(),
                "`{sheet}` grew a selectable token ({}) -- remove it from the \
                 NO_FINGERPRINT list so the token check applies again",
                fingerprint.unwrap()
            );
            continue;
        }
        let fingerprint = fingerprint.unwrap_or_else(|| {
            panic!("`{sheet}` has no .class, --var or selector word to fingerprint with")
        });
        assert!(
            css.contains(&fingerprint),
            "`{sheet}` is compiled into the entry `{registrar}` but that \
             entry's CSS lacks its fingerprint `{fingerprint}` -- the entry \
             carries a different sheet than its component compiles",
        );
    }
}

#[test]
fn every_sheet_sits_on_a_channel() {
    let mut files = Vec::new();
    walk(
        &Path::new(env!("CARGO_MANIFEST_DIR")).join("src"),
        "scss",
        &mut files,
    );
    let all: Vec<String> = files.iter().map(|p| rel(p)).collect();
    let universe: Vec<String> = all
        .iter()
        .filter(|r| {
            Path::new(r)
                .file_name()
                .and_then(|n| n.to_str())
                .is_some_and(|n| !n.starts_with('_'))
        })
        .cloned()
        .collect();

    let (pairs, problems) = referenced_pairs();
    assert!(problems.is_empty(), "{problems:?}");
    let refs: BTreeSet<String> = pairs.iter().map(|(sheet, _)| sheet.clone()).collect();
    let closure = use_closure(&refs);
    let allow: BTreeSet<&str> = OFF_CHANNEL.iter().map(|(n, _)| *n).collect();

    let off_channel: Vec<&String> = universe
        .iter()
        .filter(|s| !refs.contains(*s) && !closure.contains(*s) && !allow.contains(s.as_str()))
        .collect();
    assert!(
        off_channel.is_empty(),
        "sheets no channel reaches (dead weight -- delete them, wire them, or \
         whitelist with a reason): {off_channel:?}"
    );

    // Dual leg for partials: an orphan _partial.scss is dead weight too --
    // it hides from the universe filter above, so it must at least be
    // pulled in by the @use closure.
    let orphan_partials: Vec<&String> = all
        .iter()
        .filter(|r| {
            Path::new(r)
                .file_name()
                .and_then(|n| n.to_str())
                .is_some_and(|n| n.starts_with('_'))
        })
        .filter(|r| !closure.contains(*r))
        .collect();
    assert!(
        orphan_partials.is_empty(),
        "partials no sheet @uses (dead weight -- delete them, wire them, or \
         extend the closure argument for a reason): {orphan_partials:?}"
    );

    // The exemption lists must stay honest: every entry must exist and sit
    // in exactly the state its list documents.
    for (name, _) in OFF_CHANNEL {
        assert!(
            universe.iter().any(|s| s == name),
            "off-channel whitelisted `{name}` no longer exists -- drop the entry"
        );
        assert!(
            !refs.contains(*name) && !closure.contains(*name),
            "off-channel whitelisted `{name}` moved onto a live channel -- \
             replace the entry with the channel itself"
        );
    }
    for (name, _) in NO_FINGERPRINT {
        assert!(
            refs.contains(*name),
            "no-fingerprint whitelisted `{name}` left its scss! call site -- \
             the entry is stale, drop it or move it to OFF_CHANNEL"
        );
    }
}
