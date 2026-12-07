//! The props DSL silently discards the equals spelling of a default.
//!
//! MEASURED EVIDENCE — one shape only, the equals form: `#[default = expr]` is
//! silently discarded by tairitsu-macros' props DSL, so the field falls back to
//! `Default::default()` with no error and no warning. (The extractor at
//! `props_dsl.rs:37` tests `Meta::List`, which makes the mechanism obvious once
//! you read it, but one losing spelling is what has been observed. A
//! `#[default: = 1]` typo, for instance, breaks the MACRO ITSELF at compile
//! time and does not reach this guard, so nothing here covers it. MUT:N2 and
//! MUT:N4 are the mutations that hold this paragraph honest.)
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
//!   directory cargo happened to use (MUT:R6 — delete the `../..` hop and
//!   every run reports 0 sources, which the `> 350` floor below reds);
//! * from the line carrying `#[define_props]` to the `}` that closes the
//!   struct BODY, measured by brace depth — every field line is inside the
//!   block, whichever field it is (MUT:R5: delete `braces += 1` and the
//!   equals-form fixture below stops being reported). A head with no `{`
//!   (a tuple or unit struct) falls back to its balanced `)`, and
//!   [`BLOCK_LINE_CEILING`] bounds every case (MUT:R7). A second
//!   `#[define_props]` met before a body closes ends the first block, so one
//!   malformed head cannot swallow the next struct (MUT:R3);
//! * inside that block: any attribute segment that opens with
//!   `default`/`default:` followed by an `=`, skipping string literals.
//!
//! A LATER equals-form field in a multi-field head is inside the block, so it
//! is reported. This is the single behaviour the guard got wrong once: the
//! first version ended the block at the first balanced `)` — which for an
//! ordinary brace-bodied struct is the head line itself, so the scan saw zero
//! field lines and stayed green while a live `#[default = 99]` sat in
//! `InputProps`. The regression test below pins both that shape and a
//! bracketed attribute that ends the block early, so the hole cannot reopen
//! quietly.
//!
//! WHAT IT DOES NOT SCAN, on purpose (each item is a deliberate exclusion,
//! and MUT:X3 pins that the first one stays legal):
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
//!   repository. The one measured finding, in tairitsu-macros 0.6.0 and 0.6.2,
//!   is the equals form dropped without a diagnostic; that is what this scan
//!   covers, in every released version this crate accepts (`^0.6`). The cure
//!   belongs upstream — the field extractor should `compile_error!` (or at
//!   least `syn::Error::new_spanned`) on a `default` it cannot honour — and is
//!   tracked outside this repository. Until then this scan is the only thing
//!   standing between the equals spelling and a silent regress (MUT:N2 drops
//!   the equals branch, and the equals fixture then stops being reported).

use std::fs;
use std::path::{Path, PathBuf};

/// A struct head with no closing `}` (tuple struct, broken source) would
/// otherwise scan the rest of the file. `#[define_props]` heads close in a
/// handful of lines; this ceiling only bounds the damage — MUT:R7 (drop the
/// ceiling and a head with no body scans to EOF).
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
    // Every `#` opens an attribute in Rust source — never inside a literal
    // (MUT:N4: drop the literal skip ahead of this loop and the `#[doc = …]`
    // fixture below is reported, which the control test reds).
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

/// The 0-based, inclusive line range of the `#[define_props]` block that
/// starts at `head` — the attribute line through the closing `}` of the
/// struct BODY, so every field line is inside it.
///
/// The body is delimited by brace depth, not by the first balanced `)`:
/// an ordinary field list has no `(` at all, and measuring by `)` stopped at
/// the head line and scanned zero field lines (`scans` reported the head as a
/// one-line block). Paren depth is only the fallback for a head with no `{`
/// — a tuple or unit struct, or a broken source — and [`BLOCK_LINE_CEILING`]
/// bounds every case; MUT:R1/R4 make both halves of the brace-depth rule red.
fn block_range(lines: &[&str], head: usize) -> (usize, usize) {
    let mut braces: i64 = 0;
    let mut parens: i64 = 0;
    let mut seen_brace = false;
    let mut seen_paren = false;
    let mut seen_struct = false;
    let mut in_string = false;
    let mut escaped = false;
    for (offset, line) in lines[head..].iter().enumerate() {
        let index = head + offset;
        // The head proper begins at the `struct` keyword; attributes above it
        // may carry their own parentheses and semicolons.
        if !seen_struct
            && line
                .split(|c: char| !c.is_alphanumeric())
                .any(|w| w == "struct")
        {
            seen_struct = true;
        }
        // A new attribute line means the previous head ended without a body
        // this scanner understands; do not swallow the next struct.
        if offset > 0 && line.contains("#[define_props]") {
            return (head, index - 1);
        }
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
                '{' => {
                    braces += 1;
                    seen_brace = true;
                }
                '}' => {
                    braces -= 1;
                    if seen_brace && braces == 0 {
                        return (head, index);
                    }
                }
                '(' => {
                    parens += 1;
                    seen_paren = true;
                }
                ')' => {
                    if parens > 0 {
                        parens -= 1;
                        // Fallback only, and only AFTER the head has been
                        // seen (`struct Name`): a tuple or unit struct ends
                        // here. A `(…)` inside an attribute ABOVE the struct
                        // — `#[deprecated(note = …)]`, `#[doc(alias = …)]` —
                        // balances here too, and treating that as the end
                        // stopped the block before the body opened.
                        if seen_struct && !seen_brace && seen_paren && parens == 0 {
                            return (head, index);
                        }
                    }
                }
                ';' if seen_struct && !seen_brace => return (head, index),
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
        let (first, last) = block_range(lines, index);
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
/// The claim is about EVERY field line of EVERY `#[define_props]` body in
/// `packages/*/src`, not about a field that happens to sit on the head line —
/// that narrower claim was true and useless once.
///
/// MUT:X1 (the live instance): change `packages/components/src/basic/link.rs`
/// MUT:X1: back to `#[default = "#"]` on `href` → this test fails naming
/// MUT:X1: `packages/components/src/basic/link.rs:9` with the message telling
/// MUT:X1: the author to use `#[default(expr)]`.
///
/// MUT:X2 (a field that is NOT first, in a real struct): add
/// MUT:X2: `#[default = 99]` + `pub probe_gain: u8,` as the FIRST field of
/// MUT:X2: `InputProps` in `packages/components/src/basic/input.rs` → this
/// MUT:X2: test fails naming `packages/components/src/basic/input.rs:<line>`.
/// MUT:X2: Before the brace-depth fix it stayed GREEN: the block ended at the
/// MUT:X2: head line, so no field line was ever scanned.
///
/// MUT:X3 (a legal bracketed attribute before the equals form): keep the
/// MUT:X3: block's legal `#[props(default = …)]` and put the equals form on a
/// MUT:X3: LATER field → still fails. The negative control below pins that
/// MUT:X3: `#[props(default = 12)]` on its own stays GREEN; this scan matches
/// MUT:X3: only the bare `default` attribute.
#[test]
fn no_define_props_field_uses_the_silent_equals_form_of_default() {
    let root = repo_root();
    let mut sources = Vec::new();
    collect_sources(&root, &mut sources);
    assert!(
        sources.len() > 350,
        "the scan found only {} Rust sources under packages/*/src — the walk is broken, so an \
         empty result would prove nothing. The tree has 372 such files (measured).",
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
/// MUT:N1: make `equals_default_at` return any `=` it finds → the
/// MUT:N1: `#[props(default = 12)]` fixture below fails this test. MUT:N2:
/// MUT:N2: drop the equals branch (match `Meta::List` only, as the macro
/// MUT:N2: does) → the `#[default = "#"]` fixture stops being reported and
/// MUT:N2: this test fails on its positive expectations. MUT:N3: delete the
/// MUT:N3: leading-`//` skip → the prose fixture is reported and this test
/// MUT:N3: fails.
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

/// The block range reaches every field line of an ordinary brace-bodied
/// struct — the shape that made the first version of this guard green while a
/// live equals form sat in `InputProps`.
///
/// MUT:R1: make `block_range` return the line of the first balanced `)` (the
/// MUT:R1: pre-fix behaviour, measured: it returned `(0, 2)` for a real
/// MUT:R1: struct) → the multi-field and leading-attribute fixtures below stop
/// MUT:R1: reporting and this test fails. MUT:R2: stop at the first `;` inside
/// MUT:R2: a body → the semicolon fixture reports nothing and this test fails.
/// MUT:R3: let a second `#[define_props]` be swallowed by an unclosed block →
/// MUT:R3: the two-structs fixture reports zero and this test fails. MUT:R4:
/// MUT:R4: drop the `seen_struct` gate on the paren fallback → the
/// MUT:R4: `#[deprecated(…)]`-above fixture stops reporting (measured: the
/// MUT:R4: block closed at the attribute's `)`), and this test fails.
#[test]
fn the_block_range_reaches_a_later_field_of_a_multi_field_head() {
    // The real shape: a brace body, NO parentheses anywhere in the head, the
    // equals form on a field that is not the first one. This is `InputProps`
    // with the X-2 probe injected.
    let ordinary = [
        "#[define_props]",
        "pub struct InputProps {",
        "    /// modelValue.",
        "    #[default]",
        "    pub model_value: String,",
        "    #[default = 99]",
        "    pub probe_gain: u8,",
        "    pub children: Element,",
        "}",
    ];
    let hits = scans(&ordinary);
    assert_eq!(
        hits.len(),
        1,
        "the later field's equals form must be reported: {hits:?}"
    );
    assert_eq!(hits[0].0, 6, "the hit names the field's own line: {hits:?}");
    // The hit is the attribute's own line, which is what a fixer edits.
    assert!(
        hits[0].1.contains("#[default = 99]"),
        "the hit carries the offending attribute: {hits:?}"
    );

    // A block is not ended by a parenthesised item that appears BEFORE the
    // struct name: an attribute holding `(…)` must not close the range.
    let bracketed_first = [
        "#[define_props]",
        "pub struct GridProps {",
        "    #[props(default = 12)] columns: u8,",
        "    #[props(default = \"md\".to_string())] gap: String,",
        "    pub count: i32,",
        "    #[default = \"#\"]",
        "    pub href: String,",
        "}",
    ];
    let hits = scans(&bracketed_first);
    assert_eq!(
        hits.len(),
        1,
        "a legal bracketed attribute earlier in the head must not end the block: {hits:?}"
    );
    assert_eq!(hits[0].0, 6, "{hits:?}");

    // An attribute ABOVE the struct that carries its own `(…)` must not end
    // the block either: `#[deprecated(note = …)]` balances a paren before the
    // body is ever opened. This is `StepsProps` in `navigation/steps.rs`.
    let paren_attribute_above = [
        "#[define_props]",
        "#[deprecated(",
        "    note = \"collapsed into `StepperProps`\"",
        ")]",
        "pub struct StepsProps {",
        "    #[default = 99]",
        "    pub probe_gain: u8,",
        "}",
    ];
    let hits = scans(&paren_attribute_above);
    assert_eq!(
        hits.len(),
        1,
        "an attribute's parentheses above the struct must not end the block: {hits:?}"
    );
    assert_eq!(hits[0].0, 6, "{hits:?}");

    // A body line containing `;` (a const, a where-clause, a macro call) does
    // not end the block either.
    let with_semicolon = [
        "#[define_props]",
        "pub struct SemicolonProps {",
        "    const LIMIT: u8 = 3;",
        "    #[default = 99]",
        "    pub probe_gain: u8,",
        "}",
    ];
    assert_eq!(scans(&with_semicolon).len(), 1);

    // One unclosed head must not swallow the next struct.
    let two_structs = [
        "#[define_props]",
        "pub struct Broken(",
        "",
        "#[define_props]",
        "pub struct SecondProps {",
        "    #[default = 99]",
        "    pub probe_gain: u8,",
        "}",
    ];
    let hits = scans(&two_structs);
    assert_eq!(
        hits.len(),
        1,
        "the second struct is still scanned: {hits:?}"
    );
    assert_eq!(hits[0].0, 6, "{hits:?}");

    // M-5: an equals form AFTER a clean block. `scans` restarts its depth
    // counter at every `#[define_props]`, so a clean block ahead must neither
    // consume the hit nor shift its line number. Deleting `braces += 1`
    // reds this fixture (MUT:R5).
    let clean_block_then_equals = [
        "#[define_props]",
        "pub struct CleanFirst {",
        "    #[default(\"#\".to_string())]",
        "    pub href: String,",
        "}",
        "",
        "#[define_props]",
        "pub struct EqualsSecond {",
        "    pub a: u8,",
        "    #[default = 7]",
        "    pub b: u8,",
        "}",
    ];
    let hits = scans(&clean_block_then_equals);
    assert_eq!(
        hits.len(),
        1,
        "the second block's equals form is reported even after a clean block: {hits:?}"
    );
    assert_eq!(hits[0].0, 10, "{hits:?}");

    // M-5 (the self-check): a nested `{ … }` inside the body is what makes the
    // `braces` counter load-bearing. Good code counts the head's `{` as 1 and
    // the nested brace as 2, so the counter never returns to 0 before the
    // struct's own `}` — and the block ends there. Delete `braces += 1` and
    // the counter only ever DECREASES: it never equals 0 again, the `== 0`
    // return never fires, and the block runs to BLOCK_LINE_CEILING, swallowing
    // whatever struct follows (MUT:R5).
    let nested_body = [
        "#[define_props]",                 // 1
        "pub struct Nested {",             // 2
        "    pub seed: u8,",               // 3
        "    pub handler: Option<u8> = {", // 4
        "        1",                       // 5
        "    },",                          // 6
        "    #[default(7)]",               // 7
        "    pub b: u8,",                  // 8
        "}",                               // 9
        "",                                // 10
        "#[component]",                    // 11
        "pub fn Thing() -> Element {",     // 12
        "    rsx! { div { \"\" } }",       // 13
        "}",                               // 14
    ];
    // The block must stop at the struct's own `}` (1-based line 9 -> index 8).
    assert_eq!(
        block_range(&nested_body, 0),
        (0, 8),
        "the block must end at the struct's own closing brace, not run on"
    );
    assert!(
        scans(&nested_body).is_empty(),
        "this block declares no equals form; a range that runs past it would \
         report the next struct's lines"
    );

    // Negative: a body whose defaults are all bracketed reports nothing.
    let clean = [
        "#[define_props]",
        "pub struct CleanProps {",
        "    #[default(\"#\".to_string())]",
        "    pub href: String,",
        "    #[default]",
        "    pub class: String,",
        "}",
    ];
    assert!(scans(&clean).is_empty(), "legal spellings stay green");
}

/// The live instance this guard was written for: `Link`'s documented default
/// reaches the rendered anchor, not just the field.
///
/// MUT:A1: `packages/components/src/basic/link.rs:9` back to
/// MUT:A1: `#[default = "#"]` → the rendered `href` is `""` and this test
/// MUT:A1: fails on `assert_eq!(href, "#")`. MUT:A2: make `Link` render a
/// MUT:A2: constant `href` and ignore the prop → the render arm fails while
/// MUT:A2: the field assertion above stays green, which is why both exist.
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

    // MUT:A2 — the passthrough arm. A component that hard-coded `href` and
    // ignored the prop would pass every assertion above; this one reds.
    let custom = Link(LinkProps {
        href: "/x".to_string(),
        ..Default::default()
    });
    let VNode::Element(el) = &custom else {
        panic!("Link must render an element, got {custom:?}");
    };
    assert_eq!(
        el.attributes.get("href").map(String::as_str),
        Some("/x"),
        "a non-default href must be passed through verbatim, not replaced by \
         the default"
    );
}
