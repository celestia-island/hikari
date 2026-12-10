// Every SCSS sheet in the components crate must sit on a live consumption
// channel. Three channels exist: (1) a scss! { file: ... } call site
// (crate-compiled into the registry bundle), (2) the builder static bundle
// (src/styles/index.scss -> public/styles/bundle.css, compiled by
// packages/builder on the host path -- never through a scss! call site),
// (3) an @use/@import from a sheet that itself has a channel (partials
// such as HkIconButtonVars.scss).
//
// Leg 1 pins channel 1 end-to-end: every referenced sheet must leave a
// fingerprint in the fully-registered StyleRegistry bundle. The historic
// failure mode (audio player, carousel, user guide, zoom controls -- each
// found by accident in 2026-11) was a sheet that compiled but was
// registered by nobody, so nothing painted it and no test looked.
//
// Leg 2 pins the universe: every non-partial sheet must sit on one of the
// channels, or carry an OFF_CHANNEL reason. The 2026-12 audit that
// produced this guard found six files no channel reached (deleted in the
// same PR: basic/styles/background.scss, styles/animations.scss,
// styles/checkbox.scss, styles/components/{button-vars,card-vars,
// input-vars}.scss).
//
// Known limits (false-pass directions): the fingerprint is the first
// .ident (or --ident / selector word for token- or element-only sheets)
// outside comments, strings and url(...), so a sheet whose only tokens
// are duplicated by another registered sheet stays invisible to leg 1;
// selector-level interpolation is not read (the tree has none -- same
// assumption the class-to-sheet correspondence scanner makes). Sheets
// whose compiled CSS is empty cannot be fingerprinted at all and ride the
// NO_FINGERPRINT list with their byte identity pinned by the drift test.

use std::collections::BTreeSet;
use std::path::{Path, PathBuf};

use hikari_components::StyleRegistry;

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

/// Sheets ON a scss! call site whose compiled CSS yields no fingerprint
/// token, with the reason no witness exists.
const NO_FINGERPRINT: &[(&str, &str)] = &[(
    "src/styles/vue-mirror/components/HkProtocolModal.scss",
    "empty husk: upstream removed every rule in the 2026-09-08 dead-API \
     sweep, so the sheet is comments only and compiles to empty CSS -- \
     there is no token to fingerprint with; its byte identity is pinned \
     by vue_mirror_drift_tests, which is the authoritative net for mirror \
     content",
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

/// scss! { file: "..." } paths across src/**/*.rs. Comment lines are
/// stripped first; the call sites are single-line by convention.
fn referenced_sheets() -> BTreeSet<String> {
    let mut files = Vec::new();
    walk(
        &Path::new(env!("CARGO_MANIFEST_DIR")).join("src"),
        "rs",
        &mut files,
    );
    let mut refs = BTreeSet::new();
    for file in files {
        let source = std::fs::read_to_string(&file).expect("read rs source");
        for line in source.lines() {
            if line.trim_start().starts_with("//") {
                continue;
            }
            let Some(rest) = line.find("scss!").map(|i| &line[i..]) else {
                continue;
            };
            let Some(file_pos) = rest.find("file:") else {
                continue;
            };
            let rest = rest[file_pos + "file:".len()..].trim_start();
            let Some(rest) = rest.strip_prefix('"') else {
                continue;
            };
            let Some(end) = rest.find('"') else {
                continue;
            };
            refs.insert(rest[..end].to_string());
        }
    }
    refs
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
    // collapse ./ and ../ lexically
    let canonical = |p: String| -> String {
        let mut out: Vec<&str> = Vec::new();
        for part in p.split('/') {
            match part {
                "." => {}
                ".." => {
                    out.pop();
                }
                other => out.push(other),
            }
        }
        let joined = out.join("/");
        if joined.is_empty() {
            ".".to_string()
        } else {
            joined
        }
    };
    let dir = joined.rsplit_once('/').map(|(d, _)| d.to_string());
    let base = joined.rsplit('/').next().unwrap_or(&joined).to_string();
    let partial = match &dir {
        Some(dir) => canonical(format!("{dir}/_{base}.scss")),
        None => canonical(format!("_{base}.scss")),
    };
    let candidates = [
        canonical(joined.clone()),
        canonical(format!("{joined}.scss")),
        partial,
    ];
    candidates
        .into_iter()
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
        let Ok(source) = std::fs::read_to_string(&path) else {
            continue;
        };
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
/// Custom properties, class selectors and element selectors all survive
/// grass compilation verbatim, so their presence in the bundle is a sound
/// membership witness. The selector word is the weakest of the three: a
/// shared at-rule name (media, supports) could coincide with another
/// registered sheet, so it is a weaker witness, not a false one.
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
            b'u' | b'U' if i + 4 <= n && sheet[i..i + 4].eq_ignore_ascii_case("url(") => {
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

fn registry_bundle() -> String {
    let mut registry = StyleRegistry::default();
    registry.register_all();
    let bundle = registry.css_bundle();
    assert!(
        !bundle.contains("CSS generation failed"),
        "a registered sheet failed to compile (see the bundle sentinel in \
         vue_mirror_drift_tests for the deterministic digest half of this net)"
    );
    bundle
}

#[test]
fn every_referenced_sheet_reaches_the_registry_bundle() {
    let bundle = registry_bundle();
    let mut files = Vec::new();
    walk(
        &Path::new(env!("CARGO_MANIFEST_DIR")).join("src"),
        "scss",
        &mut files,
    );
    let by_rel: BTreeSet<String> = files.iter().map(|p| rel(p)).collect();

    let refs = referenced_sheets();
    assert!(
        !refs.is_empty(),
        "the scanner must find the scss! call sites (186 at writing time)"
    );
    let no_fingerprint: BTreeSet<&str> = NO_FINGERPRINT.iter().map(|(n, _)| *n).collect();
    for reference in &refs {
        assert!(
            by_rel.contains(reference),
            "scss! points at `{reference}` which does not exist in the crate"
        );
        if no_fingerprint.contains(reference.as_str()) {
            continue;
        }
        let sheet = std::fs::read_to_string(Path::new(env!("CARGO_MANIFEST_DIR")).join(reference))
            .expect("read referenced sheet");
        let fingerprint = first_fingerprint(&sheet).unwrap_or_else(|| {
            panic!("`{reference}` has no .class, --var or selector word to fingerprint with")
        });
        assert!(
            bundle.contains(&fingerprint),
            "`{reference}` is compiled by a scss! call site but its fingerprint \
             `{fingerprint}` is in no registered bundle -- the sheet is compiled \
             yet registered by nobody (the 2026-11 audio-player failure mode)"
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
    let universe: Vec<String> = files
        .iter()
        .map(|p| rel(p))
        .filter(|r| {
            Path::new(r)
                .file_name()
                .and_then(|n| n.to_str())
                .is_some_and(|n| !n.starts_with('_'))
        })
        .collect();

    let refs = referenced_sheets();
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
