//! The batch MEMBER SET, pinned against the sheet directory.
//!
//! Both rollout drivers pin their batch by COUNT (94 / 81). A count cannot see
//! a row SWAPPED for a copy of another family -- measured: replacing the
//! `HkAmbientLayer` entry with a second `HkAdaptiveDialog` entry keeps 94 and
//! left every assertion green (D-M4). This pins the members instead, against
//! something the tables cannot drift from: the directory.
//!
//! Shared by `#[path]` so each driver calls it: a pin with one call site is
//! one deleted line from being off (the lesson `assert_pilot_families_present`
//! already paid for, which is why that one is called twice).
//!
//! MUT: batch-member-dropped -- a dropped, swapped or duplicated row reds the
//! calling driver with the sheet named.

/// The sheets on disk that no batch pins, each with its reason. The reason is
/// not prose: every entry is asserted to have NO class selector at all, so a
/// sheet that grows one can no longer hide here.
const UNBATCHED_SHEETS: &[(&str, &str)] = &[
    ("HkProtocolModal", "rule-free husk: comments only, 14 lines"),
    ("_hikari-vars", "variables partial: no selectors"),
    (
        "_scrim-fade",
        "transition mixin: its selectors are `.#{$name}` interpolations",
    ),
];

pub type Entry = (
    &'static str,
    std::collections::BTreeSet<&'static str>,
    usize,
);

fn batch_member_names(entries: &[Entry]) -> std::collections::BTreeSet<String> {
    entries
        .iter()
        .map(|(sheet, _, _)| sheet.to_string())
        .collect()
}

/// The entry heads of a batch driver's source, read only inside
/// `fn <driver>()` up to its closing `]`: a string literal followed by a
/// comma, a newline and `{`. A same-shaped literal elsewhere in the file is
/// not an entry (one placed outside the function masked a swapped row until
/// the window was bounded).
/// MUT: batch-ghost-outside-fn -- a decoy literal before or after the driver
/// does not enter the set; with a real swap it still reds by name.
fn batch_sheet_names_in(src: &str, driver: &str) -> std::collections::BTreeSet<String> {
    let start = src
        .find(&format!("fn {driver}()"))
        .unwrap_or_else(|| panic!("{driver}() not found"));
    let body = &src[start..];
    let end = body
        .find("\n    ]")
        .unwrap_or_else(|| panic!("{driver}() has no closing bracket"));
    let mut out = std::collections::BTreeSet::new();
    let mut rest = &body[..end];
    while let Some(i) = rest.find("\",\n") {
        if !rest[i + 2..].trim_start().starts_with('{') {
            rest = &rest[i + 2..];
            continue;
        }
        let Some(open) = rest[..i].rfind('"') else {
            rest = &rest[i + 2..];
            continue;
        };
        let name = &rest[open + 1..i];
        if !name.contains([' ', ':']) {
            out.insert(name.to_string());
        }
        rest = &rest[i + 2..];
    }
    out
}

/// True when the sheet declares no LITERAL class selector anywhere: a `.`
/// followed by a name character that ends where a selector can resume. So `0.25s`
/// is a number (the character after the dot is a digit) and `a.hk-x` is a
/// selector (its name run ends at whitespace). Comments are stripped first -- all three
/// excluded sheets name `.scss`/`.py`/`.ts` files in their headers.
///
/// A `.#{...}` interpolation is not a literal selector: `_scrim-fade` is a
/// parameterised transition mixin whose selectors only exist once a caller
/// supplies the name, so `include_scss!` has nothing to enumerate -- which is
/// what makes a sheet unbatchable (`HkProtocolModal` is comments only,
/// `_hikari-vars` is variables only).
/// MUT: exclusion-selector -- an excluded sheet that grows a literal class
/// selector reds with "it has a class selector now -- it belongs in a batch".
fn has_no_class_selector(source: &str) -> bool {
    let stripped = strip_comments(source);
    let b = stripped.as_bytes();
    !(0..b.len()).any(|i| {
        b[i] == b'.'
            && b.get(i + 1)
                .is_some_and(|c| c.is_ascii_alphabetic() || *c == b'_')
            && selector_context_after(b, i + 1)
    })
}

/// True when the name run starting at `from` ends where a selector can resume:
/// whitespace, `{`, `,`, `:`, `[`, `>`, `+`, `~`, `.`, `#`, or the end of the
/// input. Anything else means the dot belonged to a token -- `url(icon.webp)`
/// ends at `)`, `map.get(` at `(`, `@use "x.scss"` at `"`.
fn selector_context_after(b: &[u8], from: usize) -> bool {
    let mut k = from;
    while k < b.len() && (b[k].is_ascii_alphanumeric() || b[k] == b'_' || b[k] == b'-') {
        k += 1;
    }
    match b.get(k) {
        None => true,
        Some(c) => {
            c.is_ascii_whitespace()
                || matches!(
                    c,
                    b'{' | b',' | b':' | b'[' | b'>' | b'+' | b'~' | b'.' | b'#'
                )
        }
    }
}

/// Drop `//` line comments and `/* */` blocks, keeping newlines.
fn strip_comments(source: &str) -> String {
    let mut out = String::with_capacity(source.len());
    let b = source.as_bytes();
    let mut i = 0;
    while i < b.len() {
        // A quoted string is copied through: `content: "a//b"` puts two
        // comment-looking bytes inside a literal, and eating them would
        // swallow whatever follows on the line.
        if b[i] == b'"' || b[i] == b'\'' {
            let quote = b[i];
            out.push(b[i] as char);
            i += 1;
            while i < b.len() {
                out.push(b[i] as char);
                if b[i] == b'\\' && i + 1 < b.len() {
                    out.push(b[i + 1] as char);
                    i += 2;
                    continue;
                }
                if b[i] == quote {
                    i += 1;
                    break;
                }
                i += 1;
            }
        } else if b[i] == b'/' && b.get(i + 1) == Some(&b'/') {
            while i < b.len() && b[i] != b'\n' {
                i += 1;
            }
        } else if b[i] == b'/' && b.get(i + 1) == Some(&b'*') {
            i += 2;
            while i + 1 < b.len() && !(b[i] == b'*' && b[i + 1] == b'/') {
                if b[i] == b'\n' {
                    out.push('\n');
                }
                i += 1;
            }
            i = (i + 2).min(b.len());
        } else {
            out.push(b[i] as char);
            i += 1;
        }
    }
    out
}

/// Called by BOTH drivers. `own` is the calling driver's entries; `other_src`
/// is the other driver's source text and `other_driver` its entry function.
pub fn assert_batch_membership(
    own: &[Entry],
    other_src: &str,
    other_driver: &str,
    other_expected: usize,
) {
    let manifest = std::path::Path::new(env!("CARGO_MANIFEST_DIR"));
    let dir = manifest.join("src/styles/vue-mirror/components");
    let read = |name: &str| {
        std::fs::read_to_string(dir.join(format!("{name}.scss")))
            .unwrap_or_else(|e| panic!("read {name}.scss: {e}"))
    };
    let mut on_disk: std::collections::BTreeSet<String> = std::fs::read_dir(&dir)
        .unwrap_or_else(|e| panic!("read {}: {e}", dir.display()))
        .map(|e| e.expect("dir entry"))
        .map(|e| e.file_name().to_string_lossy().into_owned())
        .filter(|n| n.ends_with(".scss"))
        .map(|n| n.trim_end_matches(".scss").to_string())
        .collect();
    for (name, _) in UNBATCHED_SHEETS {
        assert!(
            on_disk.remove(*name),
            "UNBATCHED_SHEETS names {name}, which is not on disk -- delete the row"
        );
    }
    // And the reason is checked, not trusted: a sheet with a literal class
    // selector can be enumerated, so it belongs in a batch.
    for (name, why) in UNBATCHED_SHEETS {
        let source = read(name);
        assert!(
            has_no_class_selector(&source),
            "UNBATCHED_SHEETS excludes {name} ({why}) but it has a class selector now -- it belongs in a batch"
        );
    }
    let mine = batch_member_names(own);
    let theirs = batch_sheet_names_in(other_src, other_driver);
    assert_eq!(
        theirs.len(),
        other_expected,
        "{other_driver}() entry heads read from source: the parser missed or over-collected"
    );
    let both: Vec<&String> = mine.intersection(&theirs).collect();
    assert!(both.is_empty(), "a sheet sits in both batches: {both:?}");
    let covered: std::collections::BTreeSet<String> = mine.union(&theirs).cloned().collect();
    let unbatched: Vec<&String> = on_disk.difference(&covered).collect();
    assert!(
        unbatched.is_empty(),
        "sheets on disk that no batch pins (a row was dropped or swapped): {unbatched:?}"
    );
    let ghost: Vec<&String> = covered.difference(&on_disk).collect();
    assert!(
        ghost.is_empty(),
        "batch entries with no sheet on disk: {ghost:?}"
    );
}

#[cfg(test)]
mod pin_selftest {
    use super::*;

    // The parser reads entry heads only inside the driver's own function body,
    // so a same-shaped literal elsewhere cannot stand in for a swapped row
    // (one placed in a const masked a swap until the window closed).
    // MUT: batch-ghost-outside-fn -- see this test's name.
    #[test]
    fn entry_heads_are_read_only_inside_the_driver() {
        let src = "const X: (&str, u8) = (\"HkDecoy\",\n{ 0 });\nfn batch2_entries() -> Vec<(&str, u8)> {\n    vec![\n        (\n            \"HkReal\",\n            { 0 },\n        ),\n    ]\n}\n";
        let names = batch_sheet_names_in(src, "batch2_entries");
        assert_eq!(
            names.into_iter().collect::<Vec<_>>(),
            vec!["HkReal".to_string()]
        );
    }

    // MUT: batch-member-dropped -- the parser's yield is pinned by the caller
    // against the other batch's expected count, so a format drift that drops
    // or adds an entry head is red before the membership compare runs.
    #[test]
    fn entry_heads_count_every_head() {
        let one = "        (\n            \"HkA\",\n            { 0 },\n        ),\n";
        let mut src = String::from("fn batch_entries() -> Vec<(&str, u8)> {\n    vec![\n");
        for n in ["HkA", "HkB", "HkC"] {
            src.push_str(&one.replace("HkA", n));
        }
        src.push_str("    ]\n}\n");
        assert_eq!(batch_sheet_names_in(&src, "batch_entries").len(), 3);
    }

    // The exclusion reason is checked, not trusted: a sheet with any class
    // selector at line start is not unbatchable.
    #[test]
    fn a_literal_class_selector_is_not_unbatchable() {
        assert!(has_no_class_selector("// only a comment\n$var: 1;\n"));
        assert!(!has_no_class_selector(".hk-a { }\n"));
        assert!(!has_no_class_selector("  .s-b { }\n"));
        // an interpolated selector has no literal name to enumerate
        assert!(has_no_class_selector("  .#{$name}-enter-active { }\n"));
        assert!(has_no_class_selector(
            "  .#{$name}-enter-from,\n  .#{$name}-leave-to { }\n"
        ));
    }
    // The exclusion reason is checked, not trusted: a sheet with a literal
    // class selector can be enumerated, so it belongs in a batch.
    #[test]
    fn compound_selectors_count_and_numbers_do_not() {
        assert!(!has_no_class_selector(
            "a.hk-protocol-modal { color: red; }
"
        ));
        assert!(!has_no_class_selector(
            ".a .b { }
"
        ));
        assert!(has_no_class_selector(
            "animation: fade 0.25s ease;
"
        ));
        assert!(has_no_class_selector(
            "// mirror of HkX.scss
$v: 1;
"
        ));
        assert!(has_no_class_selector(
            "/* see HkX.rs */
$x: 2;
"
        ));
    }
    // Tokens that are not selectors must not be read as one: the first cut
    // called every `.name` a selector and false-red on these.
    #[test]
    fn non_selector_tokens_are_not_class_selectors() {
        assert!(
            has_no_class_selector("$bg: url(icon.webp);"),
            "$bg: url(icon.webp); is not a selector"
        );
        assert!(
            has_no_class_selector("$m: map.get($x, k);"),
            "$m: map.get($x, k); is not a selector"
        );
        assert!(
            has_no_class_selector("$r: math.div(1, 2);"),
            "$r: math.div(1, 2); is not a selector"
        );
        assert!(
            has_no_class_selector("@use \"components/x.scss\";"),
            "the @use string is not a selector"
        );
        assert!(
            has_no_class_selector("$t: 0.25s;"),
            "$t: 0.25s; is not a selector"
        );
        assert!(
            has_no_class_selector("$u: 1.25rem;"),
            "$u: 1.25rem; is not a selector"
        );
        // ...while a real compound selector still counts
        assert!(!has_no_class_selector("a.hk-x { }"));
        assert!(!has_no_class_selector("a.hk-x:hover { }"));
        assert!(!has_no_class_selector(".a.b { }"));
        // a string literal keeps its `//`, so the selector after it survives
        assert!(!has_no_class_selector("content: \"a//b\"; .hk-x { }"));
    }
}
