//! The props DSL reads ONE spelling of a default, and the other one is silent.
//!
//! `#[define_props]` (tairitsu-macros `props_dsl.rs`) walks a field's outer
//! attributes looking for `attr.path().is_ident("default")` and then matches
//! **only** `Meta::List` — the bracketed form `#[default(expr)]`. The equals
//! spelling `#[default = expr]` parses as `Meta::NameValue`, falls through the
//! `if let`, and the field quietly becomes `Default::default()`. There is no
//! error, no warning and no unused-attribute diagnostic: the annotation is
//! consumed and discarded.
//!
//! That is not a hypothetical. `LinkProps::href` shipped
//! `#[default = "#"]` (hk-link, `basic/link.rs`) and rendered `href=""` for
//! years while its source, its doc page and every reviewer read `"#"` — the
//! doc page had even grown a paragraph explaining the empty string as the
//! intended behaviour. A reviewer's mutation round once went nowhere because
//! the mutation was written in the equals form the macro ignores.
//!
//! So this guard fails the build on the silent spelling, with a message that
//! names the fix.
//!
//! WHAT IT SCANS — `#[define_props]` blocks only:
//!
//! * every `.rs` file under `packages/*/src/**`, read from
//!   `CARGO_MANIFEST_DIR/../..` so the scan does not depend on the working
//!   directory cargo happened to use;
//! * from the line carrying `#[define_props]` to the line of the first `)`
//!   that is not the head's own `)` (a same-line struct head, an empty
//!   parameter list or an `impl Trait` return all close before the body), or
//!   — for a head that never closes, such as a tuple struct — a hard ceiling
//!   of [`BLOCK_LINE_CEILING`] lines;
//! * inside that block: any attribute segment that opens with
//!   `default`/`default:` followed by an `=`, skipping string literals.
//!
//! WHAT IT DOES NOT SCAN, on purpose:
//!
//! * `#[props(default = …)]` — a DIFFERENT attribute read by the
//!   `#[component]` macro (`layout/grid.rs` uses `#[props(default = 12)]`
//!   and `Option`-typed `#[props(default)]` legally). The segment must open
//!   with `default`, so `props(default = …)` is not a hit; the negative
//!   control in the test body pins that.
//! * `//`, `///` and `//!` lines — comments and doc comments pass the
//!   spelling around as prose (this header, the doc pages, migration notes).
//! * `.rs` files outside `packages/*/src` — the DSL is only applied there
//!   (examples, benches and the Vue half do not take props structs).
//! * `tairitsu-macros` — the macro lives in its own crate, not in this
//!   repository. tairitsu-macros 0.6.0 and 0.6.2 both match `Meta::List` only
//!   (`props_dsl.rs:37`), so the equals form is dropped without a diagnostic
//!   in every released version this crate accepts (`^0.6`). The cure belongs
//!   upstream — the field extractor should `compile_error!` (or at least
//!   `syn::Error::new_spanned`) on a `Meta::NameValue`/`Meta::Path` `default`
//!   it cannot honour — and is tracked outside this repository. Until then
//!   this scan is the only thing standing between the spelling and a silent
//!   regress.

use std::fs;
use std::path::{Path, PathBuf};

/// A struct head that never closes (tuple struct, broken source) would
/// otherwise scan the rest of the file. `#[define_props]` heads close in a
/// handful of lines; this ceiling only bounds the damage.
const BLOCK_LINE_CEILING: usize = 200;

fn repo_root() -> PathBuf {
    // packages/components → packages → repository root
    PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .join("..")
        .join("..")
        .canonicalize()
        .expect("the repository root must exist above packages/components")
}

/// Every `.rs` file under `packages/<crate>/src/`, relative to the root, in a
/// stable order.
fn rust_sources(dir: &Path, base: &Path, out: &mut Vec<(String, PathBuf)>) {
    let entries = match fs::read_dir(dir) {
        Ok(entries) => entries,
        Err(_) => return,
    };
    let mut paths: Vec<PathBuf> = entries.filter_map(|e| e.ok()).map(|e| e.path()).collect();
    paths.sort();
    for path in paths {
        if path.is_dir() {
            rust_sources(&path, base, out);
        } else if path.extension().is_some_and(|ext| ext == "rs") {
            let rel = path
                .strip_prefix(base)
                .unwrap_or(&path)
                .to_string_lossy()
                .replace('\\', "/");
            out.push((rel, path));
        }
    }
}

fn collect_sources(root: &Path, out: &mut Vec<(String, PathBuf)>) {
    let packages = root.join("packages");
    let entries = match fs::read_dir(&packages) {
        Ok(entries) => entries,
        Err(e) => panic!("read {}: {e}", packages.display()),
    };
    let mut crates: Vec<PathBuf> = entries.filter_map(|e| e.ok()).map(|e| e.path()).collect();
    crates.sort();
    for krate in crates {
        let src = krate.join("src");
        if src.is_dir() {
            rust_sources(&src, root, out);
        }
    }
}

fn is_comment_line(line: &str) -> bool {
    let t = line.trim_start();
    t.starts_with("//")
}

/// The equals form of the `default` attribute in one line of source, as the
/// byte offset of the `=` — `None` for the bracketed form, the bare
/// `#[default]`, any other attribute and comment lines.
fn equals_default_at(line: &str) -> Option<usize> {
    let chars: Vec<char> = line.chars().collect();
    // A commented-out attribute is prose: the note about the silent spelling
    // must be writable, and this guard's own doc comments carry it. Only a
    // LEADING `//` counts — the scan still starts at column 0 so the offsets
    // this returns stay real column positions.
    if chars.first() == Some(&'/') && chars.get(1) == Some(&'/') {
        return None;
    }
    let mut i = 0usize;
    let mut in_string = false;
    let mut escaped = false;
    // Every `#` opens an attribute in Rust source — never inside a literal.
    while i < chars.len() {
        let c = chars[i];
        if in_string {
            if escaped {
                escaped = false;
            } else if c == '\\' {
                escaped = true;
            } else if c == '"' {
                in_string = false;
            }
            i += 1;
            continue;
        }
        if c == '"' {
            in_string = true;
            i += 1;
            continue;
        }
        if c != '#' {
            i += 1;
            continue;
        }
        let mut j = i + 1;
        if j < chars.len() && chars[j] == '!' {
            j += 1;
        }
        if j >= chars.len() || chars[j] != '[' {
            i += 1;
            continue;
        }
        j += 1;
        // The attribute path: `default`, `props`, `serde`, `doc`, …
        let start = j;
        while j < chars.len() && (chars[j].is_alphanumeric() || chars[j] == '_' || chars[j] == ':')
        {
            j += 1;
        }
        let path: String = chars[start..j].iter().collect();
        // Only the bare `default` attribute. `props(default = …)` is a hit on
        // the same walk but a different attribute, and it is legal.
        // `#[default = expr]` — the silent spelling.
        if path == "default" || path == "default:" {
            let mut k = j;
            while k < chars.len() && chars[k].is_whitespace() {
                k += 1;
            }
            if k < chars.len() && chars[k] == '=' && chars.get(k + 1) != Some(&'=') {
                return Some(k);
            }
        }
        // Skip the rest of this attribute, honouring brackets and string
        // literals, so a later `#[…]` on the same line is still found and a
        // `#[doc = "…"]` string cannot be mistaken for a path.
        let mut depth = 1usize;
        let mut in_literal = false;
        let mut literal_escaped = false;
        while j < chars.len() {
            let c = chars[j];
            if in_literal {
                if literal_escaped {
                    literal_escaped = false;
                } else if c == '\\' {
                    literal_escaped = true;
                } else if c == '"' {
                    in_literal = false;
                }
            } else if c == '"' {
                in_literal = true;
            } else if c == '[' {
                depth += 1;
            } else if c == ']' {
                depth -= 1;
                if depth == 0 {
                    break;
                }
            }
            j += 1;
        }
        i = j + 1;
    }
    None
}

/// The 0-based, inclusive line range of the struct head that follows a
/// `#[define_props]` line at `head`.
fn head_range(lines: &[&str], head: usize) -> (usize, usize) {
    let mut depth: usize = 0;
    let mut in_string = false;
    let mut escaped = false;
    let mut seen_paren = false;
    for (offset, line) in lines[head..].iter().enumerate() {
        let index = head + offset;
        for c in line.chars() {
            if in_string {
                if escaped {
                    escaped = false;
                } else if c == '\\' {
                    escaped = true;
                } else if c == '"' {
                    in_string = false;
                }
                continue;
            }
            match c {
                '"' => in_string = true,
                '(' => {
                    depth += 1;
                    seen_paren = true;
                }
                ')' => {
                    if depth > 0 {
                        depth -= 1;
                        // The head closes only once a `(` was balanced; an
                        // attribute's own `)` does not count because it is
                        // balanced inside the same segment.
                        if seen_paren && depth == 0 {
                            return (head, index);
                        }
                    }
                }
                ';' => return (head, index),
                _ => {}
            }
        }
        if offset >= BLOCK_LINE_CEILING {
            break;
        }
    }
    let last = (head + BLOCK_LINE_CEILING).min(lines.len() - 1);
    (head, last)
}

/// Every equal-sign `default` spelling inside a `#[define_props]` block,
/// `(line number, 1-based, source line)`.
fn scans(lines: &[&str]) -> Vec<(usize, String)> {
    let mut hits = Vec::new();
    for (index, line) in lines.iter().enumerate() {
        if !line.contains("#[define_props]") || is_comment_line(line) {
            continue;
        }
        let (first, last) = head_range(lines, index);
        for (offset, body_line) in lines[first..=last].iter().enumerate() {
            if is_comment_line(body_line) {
                continue;
            }
            if body_line.contains("#[define_props]") {
                continue;
            }
            if equals_default_at(body_line).is_some() {
                hits.push((first + offset + 1, (*body_line).to_string()));
            }
        }
    }
    hits
}

/// The guard: no equal-sign default survives inside a `#[define_props]` head.
///
/// MUT: change `packages/components/src/basic/link.rs` back to
/// MUT: `#[default = "#"]` on `href` → this test fails naming
/// MUT: `packages/components/src/basic/link.rs:<line>` with the message
/// MUT: telling the author to use `#[default(expr)]`. MUT: write the same
/// MUT: equals form on any field of any `#[define_props]` struct in
/// MUT: `packages/*/src` → same failure. MUT: write `#[props(default = 12)]`
/// MUT: (grid.rs's legal spelling) → this test must stay GREEN; it scans
/// MUT: `#[define_props]` heads only.
#[test]
fn no_define_props_field_uses_the_silent_equals_form_of_default() {
    let root = repo_root();
    let mut sources = Vec::new();
    collect_sources(&root, &mut sources);
    assert!(
        sources.len() > 100,
        "the scan found only {} Rust sources under packages/*/src — the walk is broken, so an \
         empty result would prove nothing",
        sources.len()
    );

    let mut offenders = Vec::new();
    for (rel, path) in &sources {
        let text = fs::read_to_string(path).unwrap_or_else(|e| panic!("read {}: {e}", rel));
        let lines: Vec<&str> = text.lines().collect();
        for (line_no, line) in scans(&lines) {
            offenders.push(format!("{rel}:{line_no}: {}", line.trim()));
        }
    }

    assert!(
        offenders.is_empty(),
        "use `#[default(expr)]`; the equals form is silently ignored by the macro.\n\
         `#[define_props]` reads only the bracketed form, so `#[default = expr]` leaves the field \
         at `Default::default()` with no error and no warning.\n\
         Offenders:\n{}",
        offenders
            .iter()
            .map(|o| format!("  {o}"))
            .collect::<Vec<_>>()
            .join("\n")
    );
}

/// Negative control: the scanner's boundaries, pinned on fixtures so the guard
/// cannot be "fixed" into reporting legal code or into silence.
///
/// MUT: make `equals_default_at` return any `= ` it finds → the
/// MUT: `#[props(default = 12)]` fixture below fails this test. MUT: make it
/// MUT: match `Meta::List` only, i.e. drop the equals branch → the
/// MUT: `#[default = "#"]` fixture stops being reported and this test fails on
/// MUT: its positive expectations.
#[test]
fn the_scanner_separates_the_two_attributes_and_skips_prose() {
    // Positive: the equals form, in the bare struct-field position, across
    // the head's whole span.
    assert_eq!(equals_default_at("    #[default = \"#\"]"), Some(14));
    assert_eq!(equals_default_at("#[default=1]"), Some(9));
    assert_eq!(equals_default_at("    #[default =\n"), Some(14));

    // Negative: the bracketed form, the bare form, another attribute's
    // default, a longer identifier and prose.
    assert_eq!(equals_default_at("    #[default(\"#\".to_string())]"), None);
    assert_eq!(equals_default_at("    #[default]"), None);
    assert_eq!(
        equals_default_at("    #[props(default = 12)] columns: u8,"),
        None
    );
    assert_eq!(
        equals_default_at("    #[props(default)] class: String,"),
        None
    );
    assert_eq!(equals_default_at("    #[default_value = 3]"), None);
    assert_eq!(equals_default_at("    #[doc = \"#[default = 1]\"]"), None);
    assert_eq!(equals_default_at("// #[default = \"#\"]"), None);

    // The head's span stops at its closing `)`, not at the body's.
    let lines = [
        "#[define_props]",
        "pub struct DemoProps {",
        "    #[default(1)]",
        "    pub count: i32,",
        "}",
        "",
        "pub fn demo(n: i32) -> i32 {",
        "    n",
        "}",
        "",
        "#[component]",
        "pub fn Demo(props: DemoProps) -> Element {",
        "    let _ = props;",
        "    rsx! { div { } }",
        "}",
    ];
    assert!(scans(&lines).is_empty(), "the fixture has no equals form");

    let mut with_equals = lines.to_vec();
    with_equals[2] = "    #[default = 1]";
    let hits = scans(&with_equals);
    assert_eq!(
        hits.len(),
        1,
        "the equals form must be reported once: {hits:?}"
    );
    assert_eq!(hits[0].0, 3, "the hit names its own line: {hits:?}");

    // A hit written in a comment or a doc comment is prose, not an attribute.
    let mut prose = lines.to_vec();
    prose[2] = "    /// `#[default = 1]` is the silent spelling.";
    assert!(scans(&prose).is_empty(), "comments are prose");
}

/// The live instance this guard was written for: `Link`'s documented default
/// reaches the rendered anchor, not just the field.
///
/// MUT: `basic/link.rs` back to `#[default = "#"]` → the rendered `href` is
/// MUT: `""` and this test fails with `href=\"\"`.
#[test]
fn the_link_renders_its_documented_default_href() {
    use hikari_components::basic::link::{Link, LinkProps};
    use tairitsu_vdom::vnode::VNode;

    assert_eq!(LinkProps::default().href, "#");

    let node = Link(LinkProps::default());
    let VNode::Element(el) = &node else {
        panic!("Link must render an element, got {node:?}");
    };
    assert_eq!(el.tag, "a");
    let href = el
        .attributes
        .get("href")
        .cloned()
        .expect("the anchor must carry an href");
    assert_eq!(
        href, "#",
        "an omitted href must render the documented \"#\""
    );
}
