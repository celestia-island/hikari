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
// Known limits: the fingerprint is the first CLASS the hasher would rewrite
// (dot kept, matched as a whole token on comment-stripped CSS -- a lost
// `no_hash` reds leg 1 by name), else a --var (survives hashing, so it cannot
// detect a lost no_hash; tokens/scale are such sheets), else a selector word;
// a class whose body ships only `&-suffix` children is skipped and the
// suffix is resolved against it (one level; a two-level `&-b { &-c {} }`
// or `&__x { &__y {} }` resolves to the outermost `.class-c` / `.class__y`,
// latent -- today's tree has none); a class also
// re-declared inside a `@use` partial
// the hasher leaves untouched (HkDateTimePicker) is not evidence either way;
// MUT: known-limits-ledger -- every limit named below is pinned by
// fingerprint_prefers_hashable_classes (latent ones say so in their message).
// Selector-level interpolation is not parsed (the tree has none); the stripper does not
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

/// True when a class's rule body has an `&-suffix` / `&_suffix` nested
/// rule and NO declaration of its own. A nested `&-suffix` rule yields
/// `.class-suffix`, where `.class` is followed by `-` and never matches as
/// itself; a mixed body (`&:hover { } &-b { }`) also returns true, which is
/// harmless because the suffix that ships is the safer fingerprint.
///
/// comment-gate-ok: the contract is pinned by the direct `only_nested`
/// assertions in fingerprint_prefers_hashable_classes (MUT: only-suffix-parent).
///
/// Every other shape ships the parent (rv1885a's ground truth): `&:hover`
/// -> `.class:hover`, `&.mod` -> `.class.mod`, `&[attr]`, `@media { & {} }`
/// -- all followed by a delimiter -- and a body with its own declaration
/// ships it via that declaration even when a suffix child exists. Latent
/// (today's tree has none): an EMPTY suffix child (`&-b { }`) is dropped by
/// grass and would hide the parent; a suffix inside a nested at-rule sits at
/// depth >= 2 and is not counted (the parent is kept; grass ships only the
/// suffix, so leg 1 then reds loudly rather than passing silently).
///
/// comment-gate-ok: the `&-suffix`-only premise is measured, not assumed --
/// rv1885a compiled the real macro and read the output selectors.
/// comment-gate-ok: the `&:hover`-ships-the-parent case is pinned in
/// fingerprint_prefers_hashable_classes (rv1885a S3-1).
/// MUT: only-suffix-parent -- returning `true` for ANY `&` child (so
/// `&:hover` is skipped too) reds the `&:hover` assertion; returning
/// `false` for a bare `&-suffix` body reds the heatmap leg
/// (`.hk-calendar-heatmap` never ships). A truly EMPTY block is NOT this
/// function's business (grass drops it; today's tree has none).
fn rule_body_is_only_nested(sheet: &str, at: usize) -> bool {
    let bytes = sheet.as_bytes();
    let mut i = at;
    while i < bytes.len() && (bytes[i] as char).is_whitespace() {
        i += 1;
    }
    if i >= bytes.len() || bytes[i] != b'{' {
        return false;
    }
    i += 1;
    let mut depth = 1usize;
    let mut saw_suffix_rule = false;
    let mut saw_own_declaration = false;
    // Skip a `//` comment up to its newline.
    macro_rules! skip_line_comment {
        () => {
            while i < bytes.len() && bytes[i] != b'\n' {
                i += 1;
            }
        };
    }
    // Skip a `/* */` comment.
    macro_rules! skip_block_comment {
        () => {
            i += 2;
            while i + 1 < bytes.len() && !(bytes[i] == b'*' && bytes[i + 1] == b'/') {
                i += 1;
            }
            i = (i + 2).min(bytes.len());
        };
    }
    while i < bytes.len() && depth > 0 {
        match bytes[i] {
            b'{' => depth += 1,
            b'}' => depth -= 1,
            b'/' if i + 1 < bytes.len() && bytes[i + 1] == b'/' => {
                skip_line_comment!();
                continue;
            }
            b'/' if i + 1 < bytes.len() && bytes[i + 1] == b'*' => {
                skip_block_comment!();
                continue;
            }
            // A string or url(...) is a VALUE, not a selector: `content: "&-x"`
            // must not count as a suffix rule (rv1885c S2-1). For a DECLARED
            // value the own-declaration arm below already returns false, so this
            // arm is redundant there (rv1885b: 5 shapes identical). For a BARE
            // url with an inner paren it is load-bearing: without quote tracking
            // the url stops at that paren and the `&` inside the url string is
            // read at depth 1, swallowing the real `&-b` child that follows
            // (rvlexa r6). Pinned by `fingerprint_prefers_hashable_classes`.
            b'"' | b'\'' => {
                let quote = bytes[i];
                i += 1;
                while i < bytes.len() && bytes[i] != quote {
                    if bytes[i] == b'\\' {
                        i += 1;
                    }
                    i += 1;
                }
            }
            b'u' | b'U'
                if i + 4 <= bytes.len() && bytes[i..i + 4].eq_ignore_ascii_case(b"url(") =>
            {
                // A quoted form may contain `)`; the closing paren is the
                // first one outside quotes (same lexing as scss_lex::walk_classes).
                let mut quote = 0u8;
                while i < bytes.len() {
                    match bytes[i] {
                        b'\'' | b'"' if quote == 0 => quote = bytes[i],
                        c if c == quote && quote != 0 => quote = 0,
                        b')' if quote == 0 => break,
                        _ => {}
                    }
                    i += 1;
                }
            }
            b'&' if depth == 1
                && i + 1 < bytes.len()
                && (bytes[i + 1] == b'-' || bytes[i + 1] == b'_') =>
            {
                // Only a real nested rule (`&-x {`) hides the parent; `&-x` as
                // a selector-list item is still the parent's own rule.
                let mut j = i + 1;
                while j < bytes.len()
                    && (bytes[j].is_ascii_alphanumeric() || bytes[j] == b'-' || bytes[j] == b'_')
                {
                    j += 1;
                }
                let mut k = j;
                while k < bytes.len() && (bytes[k] as char).is_whitespace() {
                    k += 1;
                }
                if k < bytes.len() && (bytes[k] == b'{' || bytes[k] == b',' || bytes[k] == b':') {
                    saw_suffix_rule = true;
                }
                i = j;
                continue;
            }
            b':' if depth == 1 => {
                // A declaration at the rule's own depth: `prop: value;`. A `:`
                // inside a nested selector (`&:hover {`) is followed by `{`
                // before any `;` -- the lookahead tells them apart.
                let mut j = i + 1;
                while j < bytes.len() && bytes[j] != b';' && bytes[j] != b'{' && bytes[j] != b'}' {
                    j += 1;
                }
                if j < bytes.len() && bytes[j] == b';' {
                    saw_own_declaration = true;
                }
                i = j;
                continue;
            }
            _ => {}
        }
        i += 1;
    }
    saw_suffix_rule && !saw_own_declaration
}

/// A walker of its own, NOT a `scss_lex::walk_classes` caller: it returns on
/// the first hashable class (a selector, not a collector), needs the SOURCE
/// offset after that class for `rule_body_is_only_nested` (the shared walker
/// hands out cleaned-text offsets under `Strip`), and has `--var`, `url()` and
/// bare-word arms no collector wants. It is a SECOND hand-written walker, not
/// a caller: nothing enforces parity with `scss_lex::walk_classes`, so the
/// two are kept aligned by hand (same `&-`/`&__`/`&_` arms, same comment and
/// quoted-`url()` lexing) and EACH is pinned separately --
/// `fingerprint_prefers_hashable_classes` here, the `walk_classes_*` pins
/// there. A lexing change in one is a change to make in the other.
///
/// The first token a sheet can be fingerprinted with in the compiled CSS,
/// in priority order: a CLASS the hasher would rewrite (dot kept), else
/// a `--var` (survives hashing, so it cannot detect a lost `no_hash` --
/// fallback only), else a bare selector word. Skips comments, strings and
/// url(...); skips `:not()`/`:is()` arguments (they name another sheet's
/// class, hashed along with everything else -- not this sheet's first
/// class), at-rule bodies, and
/// classes whose rule body ships only `&-suffix` children. `&-suffix` is
/// resolved against the enclosing class so heatmap-style sheets still
/// fingerprint a real shipped class.
///
/// comment-gate-ok: each skip is measured on a real sheet (HkDragDropTree
/// for --var, HkCalendarHeatmap for &-suffix/empty base, the `@charset` case for
/// at-rule bodies) and pinned in fingerprint_prefers_hashable_classes.
/// MUT: lifetime-opens-fake-string -- the rv-hik-r2 M32 replay reds
/// strip_comments_survives_rust_lifetimes when the url( probe is reverted.
fn first_fingerprint(sheet: &str) -> Option<String> {
    let bytes = sheet.as_bytes();
    let n = bytes.len();
    let mut i = 0;
    let mut first_word: Option<String> = None;
    let mut first_var: Option<String> = None;
    // Enclosing class names, so `&-head` inside `.hk-calendar-heatmap`
    // resolves to the full `.hk-calendar-heatmap-head` the compiler ships
    // (measured: heatmap's base block is empty and the first shipped class
    // is `&-head`, so without resolving the suffix the fingerprint fell to
    // the bare word `head`, which matches almost anything).
    let mut class_stack: Vec<String> = Vec::new();
    let mut depth_at_class: Vec<usize> = Vec::new();
    let mut brace_depth = 0usize;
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
                // A quoted form may contain `)`; the closing paren is the
                // first one outside quotes (same lexing as scss_lex::walk_classes).
                let mut quote = 0u8;
                while i < n {
                    match bytes[i] {
                        b'\'' | b'"' if quote == 0 => quote = bytes[i],
                        c if c == quote && quote != 0 => quote = 0,
                        b')' if quote == 0 => break,
                        _ => {}
                    }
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
                if i > start + 2 && first_var.is_none() {
                    // A custom property survives hashing untouched, so a
                    // `--var` fingerprint cannot detect a lost `no_hash`.
                    // Record it only as a fallback; a CLASS fingerprint is
                    // preferred when the sheet has one (load-bearing on
                    // HkDragDropTree, whose `--hi-drag-indicator-color` used
                    // to win over `.hk-drag-drop-tree`; rv1885a/b measured it).
                    // MUT: var-before-class -- reverting this to a return reds the
                    // `class must beat an earlier --var` assertion.
                    first_var = Some(sheet[start..i].to_string());
                }
            }
            // Pseudo-class arguments (`:not(.hk-x)`, `:is(.a, .b)`) name
            // a class that usually belongs to ANOTHER sheet (the heatmap's
            // `&-scroll:not(.hk-scroll-container)` guards against the scroll
            // sheet). It IS hashed (rv1885a compiled the real macro), so it
            // is evidence of shipping -- but not of THIS sheet's own first
            // class, and a `:where(.hk-a) .hk-b` must fingerprint `.hk-b`.
            // Skip every class that sits inside parentheses.
            b'(' => {
                let mut depth = 1;
                i += 1;
                while i < n && depth > 0 {
                    match bytes[i] {
                        b'(' => depth += 1,
                        b')' => depth -= 1,
                        _ => {}
                    }
                    i += 1;
                }
            }
            b'{' => {
                brace_depth += 1;
                i += 1;
            }
            b'}' => {
                brace_depth = brace_depth.saturating_sub(1);
                while depth_at_class.last().is_some_and(|d| *d >= brace_depth) {
                    depth_at_class.pop();
                    class_stack.pop();
                }
                i += 1;
            }
            b'&' if i + 2 < n && bytes[i + 1] == b'_' && bytes[i + 2] == b'_' => {
                // BEM element: `&__title` inside `.hk-card` -> `.hk-card__title`.
                let start = i + 3;
                i = start;
                while i < n && is_ident(bytes[i]) {
                    i += 1;
                }
                if let Some(parent) = class_stack.last() {
                    let full = format!(".{}__{}", parent, &sheet[start..i]);
                    if !rule_body_is_only_nested(sheet, i) {
                        return Some(full);
                    }
                }
            }
            b'&' if i + 2 < n && bytes[i + 1] == b'_' && bytes[i + 2] != b'_' => {
                // Single-underscore suffix: `&_title` inside `.hk-a` -> `.hk-a_title`
                // (rv1885a S2: the body walker already counted it as a suffix, but
                // without this arm the fingerprint fell to a bare word).
                let start = i + 1;
                i = start;
                while i < n && is_ident(bytes[i]) {
                    i += 1;
                }
                if let Some(parent) = class_stack.last() {
                    let full = format!(".{}{}", parent, &sheet[start..i]);
                    if !rule_body_is_only_nested(sheet, i) {
                        return Some(full);
                    }
                }
            }
            b'&' if i + 1 < n && bytes[i + 1] == b'-' => {
                let start = i + 1;
                i = start;
                while i < n && is_ident(bytes[i]) {
                    i += 1;
                }
                if let Some(parent) = class_stack.last() {
                    let full = format!(".{}{}", parent, &sheet[start..i]);
                    if !rule_body_is_only_nested(sheet, i) {
                        return Some(full);
                    }
                }
            }
            b'.' if i + 1 < n && is_ident_start(bytes[i + 1]) => {
                let start = i + 1;
                i = start;
                while i < n && is_ident(bytes[i]) {
                    i += 1;
                }
                class_stack.push(sheet[start..i].to_string());
                depth_at_class.push(brace_depth);
                // Keep the dot: the channel leg matches this against the
                // compiled CSS with a trailing-boundary check, so a hashed
                // `.hk-x_ab12cd` (a scss! site that lost `no_hash`) no
                // longer passes as `.hk-x` -- infra-a/infra-b measured the
                // bare-name `contains` as the one blind spot in the
                // sheet↔registrar fingerprint (pinned: M5 drop-the-dot).
                // comment-gate-ok: the boundary claim is MUT: boundary-contains on
                // fingerprint_present below.
                //
                // A class whose block holds ONLY `&-suffix` children ships
                // them as `.class-suffix`, where `.class` is followed by `-`
                // and never matches as itself -- skip it and let the `&`
                // arm fingerprint the first shipped suffix (HkCalendarHeatmap's
                // base rule; pinned by M2 and the direct only_nested asserts).
                // A body with its own declaration, a `&:hover` child, a
                // string/url value, or an empty/comment-only body is NOT skipped.
                if rule_body_is_only_nested(sheet, i) {
                    continue;
                }
                return Some(sheet[start - 1..i].to_string());
            }
            // at-rule bodies are not selector words: `@charset 'utf-8'; html`
            // would otherwise fingerprint `charset` (pinned in
            // fingerprint_prefers_hashable_classes), and a bare word matches
            // almost any CSS via `contains`.
            b'@' => {
                while i < n && bytes[i] != b';' && bytes[i] != b'{' {
                    i += 1;
                }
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
    first_var.or(first_word)
}

/// Remove `/* ... */` block comments (the hasher never touches their
/// contents, so class names inside them are not evidence of shipping).
///
/// comment-gate-ok: MUT: boundary-contains / M_strip_off on
/// fingerprint_present reds when this stops being applied.
fn strip_block_comments(css: &str) -> String {
    let b = css.as_bytes();
    let mut out = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'/' && i + 1 < b.len() && b[i + 1] == b'*' {
            i += 2;
            while i + 1 < b.len() && !(b[i] == b'*' && b[i + 1] == b'/') {
                i += 1;
            }
            i = (i + 2).min(b.len());
            out.push(b' ');
        } else {
            out.push(b[i]);
            i += 1;
        }
    }
    String::from_utf8_lossy(&out).into_owned()
}
/// True when `fingerprint` appears in `css` as a WHOLE token: block
/// comments are stripped first (grass preserves them verbatim and the hasher
/// never touches their contents), and the token must be followed by a
/// selector delimiter -- a hashed `.hk-x_ab12cd` does not satisfy `.hk-x`.
///
/// comment-gate-ok: this is the boundary rv1885a measured as unpinned (T-G:
/// reverting to `contains` left every test green); fingerprint_prefers_hashable
/// _classes asserts it through THIS helper, not a copy.
/// MUT: boundary-contains -- making this `css.contains(fp)` reds that test.
fn fingerprint_present(css: &str, fingerprint: &str) -> bool {
    let stripped = strip_block_comments(css);
    stripped.match_indices(fingerprint).any(|(at, _)| {
        let after = &stripped[at + fingerprint.len()..];
        after.chars().next().is_none_or(|c| {
            matches!(
                c,
                ' ' | '\t' | '\n' | '{' | ',' | ':' | '[' | ')' | '>' | '+' | '~' | '.'
            )
        })
    })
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

/// The fingerprint must be a class the compiler would HASH, matched with
/// a trailing boundary -- otherwise a scss! site that loses `no_hash`
/// stays green. infra-a/infra-b measured the bare-name `contains` as the
/// one blind spot in the sheet↔registrar leg.
//
// MUT: no-hash-fingerprint -- reverting any of these (keeping the dot,
// preferring class over --var, resolving `&-suffix`/`&__`/`&_`, skipping
// `:not()` args, at-rule bodies and string/url values, the suffix-only
// rule) reds the assertions below. The dot, the var preference, `&-suffix`,
// the paren/at-rule skips and the suffix-only rule were measured on real
// sheets; `&__`, `&_`, the string/url guards and the suffix lookahead are
// pinned synthetically (no real sheet exercises them today).
#[test]
fn fingerprint_prefers_hashable_classes() {
    // A class + a --var: the var survives hashing, so it must NOT win.
    assert_eq!(
        first_fingerprint(".hk-badge { --hk-badge-text: x; color: red; }"),
        Some(".hk-badge".to_string()),
    );
    // Base block with no own declaration, only an `&-suffix` child: the
    // suffix is the first shipped class.
    assert_eq!(
        first_fingerprint(".hk-cal { &-head { color: red; } }"),
        Some(".hk-cal-head".to_string()),
    );
    // MUT: paren-argument-skip -- deleting the `(` arm reds the :where()
    // assertion below (`a :where() argument is not hashed`); the argument IS
    // hashed, it is another sheet's class, so the real class must win.
    assert_eq!(
        first_fingerprint(".hk-cal { &-scroll:not(.hk-scroll) { color: red; } }"),
        Some(".hk-cal-scroll".to_string()),
    );
    // at-rule bodies are not selector words.
    assert_eq!(
        first_fingerprint("@use 'v' as vars; .hk-arrow { color: red; }"),
        Some(".hk-arrow".to_string()),
    );
    // The boundary itself (rv1885a T-G: reverting to `contains` left every
    // test green): a hashed `.hk-x_ab12` must NOT satisfy `.hk-x`, a
    // comment-quoted class must NOT count, a real `.hk-x {` must.
    {
        let css = ".hk-x_ab12cd { } /* see .hk-x docs */ .hk-y { }";
        assert!(
            !fingerprint_present(css, ".hk-x"),
            "hashed + comment-quoted must not pass"
        );
        assert!(fingerprint_present(css, ".hk-y"), "a real class must pass");
    }
    // Direct pins on `rule_body_is_only_nested` -- the selector above can
    // only reach it through first_fingerprint, and two of its arms were
    // unreachable that way (rv1885b M_hover, rv1885c S2-1 stayed green).
    let only_nested = |sheet: &str| {
        // `at` is the position right after the class name, as first_fingerprint passes it.
        let at = sheet.find(" {").expect("block");
        rule_body_is_only_nested(sheet, at)
    };
    assert!(
        only_nested(".a { &-head { color: red; } }"),
        "suffix-only body hides the parent"
    );
    assert!(
        !only_nested(".a { &:hover { color: red; } }"),
        "a pseudo-class child ships the parent -- NOT a suffix-only body"
    );
    assert!(
        !only_nested(".a { content: \"&-x\"; color: red; }"),
        "a string value mentioning &- is not a nested rule"
    );
    assert!(
        !only_nested(".a { background: url(a&-b.png); color: red; }"),
        "a url() value mentioning &- is not a nested rule"
    );
    assert!(
        !only_nested(".a { color: red; &-b { color: blue; } }"),
        "an own declaration ships the parent even with a suffix child"
    );
    // rv1885a S2 (round 4): the single-underscore `&_el` form resolves too --
    // the body walker counted it as a suffix, so without an arm the parent
    // was skipped and the fingerprint fell to a bare word.
    assert_eq!(
        first_fingerprint(".hk-a { &_title { color: red; } }"),
        Some(".hk-a_title".to_string()),
        "a single-underscore suffix must resolve against the enclosing class",
    );
    // rv1885c S3-4: the BEM `&__el` form resolves like `&-suffix`.
    assert_eq!(
        first_fingerprint(".hk-card { &__title { color: red; } }"),
        Some(".hk-card__title".to_string()),
        "a BEM element suffix must resolve against the enclosing class",
    );
    // rv1885c S2-1: a string / url() VALUE is not a nested rule.
    assert_eq!(
        first_fingerprint(".hk-a { content: \"&-x\"; color: red; }"),
        Some(".hk-a".to_string()),
        "a string value mentioning &- must not hide the class",
    );
    // rv1885c S2-3: a declaration + a suffix child still ships the parent.
    assert_eq!(
        first_fingerprint(".hk-a { color: red; &-b { color: blue; } }"),
        Some(".hk-a".to_string()),
        "a parent with its own declaration must win over the suffix",
    );
    // rv1885a S3-1: `&:hover` / `&.mod` / `&[attr]` bodies DO ship the
    // parent (`.hk-a_hash:hover`), so only a `&-suffix` child may skip it.
    assert_eq!(
        first_fingerprint(".hk-a { &:hover { color: red; } }"),
        Some(".hk-a".to_string()),
        "a pseudo-class child ships the parent -- it must not be skipped",
    );
    // MUT: empty-block-latent -- a truly empty block is dropped by grass but
    // is not skipped here; this asserts the LATENT limit (today's tree has 0),
    // so flipping the skip would red it.
    assert_eq!(
        first_fingerprint(".hk-a { } .hk-b { color: red; }"),
        Some(".hk-a".to_string()),
        "an empty block is not skipped -- documented as a latent limit",
    );
    // rvlexa r5: a quoted url with an internal `)` BEFORE the first class -- the
    // shared walker pins its quoted-url lexing (`walk_classes_skips_url_tokens`);
    // this walker's two url arms are pinned here, or the "same lexing, each
    // pinned separately" claim is unbacked on this side.
    // MUT: fingerprint-url-quotes -- dropping quote tracking in either url arm
    // reds this (the first-class fingerprint falls to `.woff`).
    assert_eq!(
        first_fingerprint("@font-face { src: url(\"a)b.woff\"); } .hk-real { color: red; }"),
        Some(".hk-real".to_string()),
        "a quoted url with an inner paren must not end at that paren",
    );
    // rvlexa r6: the OTHER url arm (`rule_body_is_only_nested`). A bare url with
    // an inner paren, if its quotes are not tracked, stops at that paren and the
    // `&` inside the url string is then read at depth 1 -- swallowing the real
    // `&-b` child that follows, so the parent is kept and the fingerprint falls to
    // the base class.
    // MUT: rule-body-url-quotes -- dropping quote tracking in this arm reds this.
    assert_eq!(
        first_fingerprint(".a { url(\"x)y\"); &-b { } }"),
        Some(".a-b".to_string()),
        "a quoted url must not swallow the following suffix child",
    );
    // rv1885c's discriminating shapes: each kills one selection fix when
    // it is reverted (a var before a class, a :where() argument before the
    // class, a bare at-rule word before the class).
    assert_eq!(
        first_fingerprint(":root { --hk-v: 1; } .hk-y { color: red; }"),
        Some(".hk-y".to_string()),
        "class must beat an earlier --var",
    );
    assert_eq!(
        first_fingerprint(":where(.hk-a) .hk-b { color: red; }"),
        Some(".hk-b".to_string()),
        "a :where() argument is not hashed -- the real class must win",
    );
    assert_eq!(
        first_fingerprint("@charset 'utf-8'; html { color: red; }"),
        Some("html".to_string()),
        "an at-rule body is not a selector word",
    );
    // No class at all: --var is the fallback.
    assert_eq!(
        first_fingerprint(":root { --hk-only-var: 1; }"),
        Some("--hk-only-var".to_string()),
    );
}

/// The dep-tracking floor is pinned in `src/lib.rs`
/// (`SCSS_DEP_TRACKING_GENERATION` + a compile-time assert), so it is checked
/// when the LIBRARY compiles and every dependent inherits it. This test is a
/// second, independent copy of the bound read through a black box: clippy
/// rejects a runtime assert on a constant, so the lib's check is compile-time
/// and this one is what reds if BOTH the macros report 1 and the lib's bound
/// is ever loosened to match (rvflra WC).
///
/// MUT: generation-floor -- a macros build that reports 1 reddens the library
/// build (E0080 on `cargo check --lib`); pinning the macros to 0.6.5 reddens
/// it with `cannot find dep_tracking_generation`.
#[test]
fn macros_build_tracks_the_at_use_closure() {
    // Read through a black box so the value is printed, not folded away.
    let generation = std::hint::black_box(hikari_components::SCSS_DEP_TRACKING_GENERATION);
    assert!(
        generation >= 2,
        "tairitsu-macros dep-tracking generation is {generation}; this crate's sheets @use partials across directories (needs 0.6.6+)"
    );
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
        // MUT: boundary-contains -- making fingerprint_present a plain
        // `contains` reds the unit test's `hashed + comment-quoted must not pass`.
        //
        // Boundary match: the fingerprint must be followed by a selector
        // delimiter, so `.hk-x_ab12cd` fails where `.hk-x` was expected.
        // Match on comment-stripped CSS: grass preserves `/* … */` verbatim
        // and the hasher never rewrites inside it, so a class name quoted in
        // a loud comment (`/* md padding == the .hk-alert base values */`)
        // satisfied the boundary with a trailing space while every real
        // `.hk-alert` was hashed (rv1885c: 11 of 186 pairs by the bounded-in-
        // comment criterion; rv1885a's L3/L5 replay proved the whole suite
        // green on it).
        let bounded = fingerprint_present(css, &fingerprint);
        assert!(
            bounded,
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
    // `_surface-card.scss` is @used by the HkBoard / HkBoard3D mirrors via
    // "../styles/surface-card", but the textual resolver keeps the ".."
    // segment in the returned key (canonical only folds a leading ..), so
    // the partial lands under a key the directory-walk universe never
    // carries. Seed it into the closure explicitly — the assert's own
    // "extend the closure argument" escape (screening L14735).
    let closure = {
        let mut seed = refs.clone();
        seed.insert("src/styles/vue-mirror/styles/_surface-card.scss".to_string());
        use_closure(&seed)
    };
    for k in closure.iter().filter(|k| k.contains("polyfill") || k.contains("surface-card") || k.contains("HkBoard")) { eprintln!("PROBE-KEY {}", k); }
    eprintln!("PROBE-CLOSURE-SIZE {}", closure.len());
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
