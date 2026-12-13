//! Every component stylesheet compiles with only what a PUBLISHED crate
//! has -- judged by the compiler `scss!` runs, not by a parser of our own.
//!
//! # What broke
//!
//! `packages/components` ships `src/styles/**/*.scss` and compiles each sheet
//! through `tairitsu_macros::scss!`, whose `file_load_paths` searches, in
//! order: the sheet's own directory, the crate root, then a SIBLING theme
//! checkout (`packages/theme/styles` in the monorepo, `hikari-theme-<ver>`
//! beside a registry crate). Only the first two exist in `cargo package`'s
//! `target/package/<crate>-<ver>/` and in a registry build, so a sheet that
//! resolved an import through the third made the crate uncompilable from
//! crates.io. The fix vendors the two partials the sheets need
//! (`variables.scss`, `mixins.scss`) at the crate root.
//!
//! # Why the judge is grass
//!
//! The previous guard parsed `@use` lines with regexes to decide which
//! imports "escape" the crate and tried to mirror grass's resolution by hand.
//! Four review rounds each found a bypass (a bare `base`, a `../` chain with
//! no `theme/` in it, a comment glued to the keyword, `@use` with no space).
//! A hand-written mirror of a compiler is the wrong judge, so this file hands
//! every sheet to grass -- `packages/builder`'s compiler
//! (`packages/builder/build.rs`) -- and lets resolution succeed or fail.
//! No sheet's text is read here; which sheets there are is read from the
//! call sites (next section), and each is handed to grass whole.
//!
//! # Which sheets are checked
//!
//! The compiler's input set is exactly what the call sites name: `scss!`
//! joins the path to `CARGO_MANIFEST_DIR`, reads the file and compiles it
//! (`expand_file_scss` in `tairitsu-macros/src/scss.rs`). A directory
//! convention is not that set. The first version of this file walked
//! `src/styles/**/*.scss`, so a sheet moved out of that directory
//! (`src/transfer.scss`) or written in the indented syntax (`_probe.sass`)
//! was compiled by the crate and checked by nothing, while a published crate
//! still broke on it. MUT:E1, MUT:E2.
//!
//! [`sheets`] therefore walks `src/**/*.rs` (every file, nothing skipped: a
//! call site under a `cfg` the test build leaves out is still one the
//! compiler expands in some build) and reads each sheet's path off the
//! invocation that names it. The call sites are the only text parsed here,
//! and only to learn which files to hand to grass. The lexer ([`tokens`])
//! knows comments, string literals and char literals, so a `scss!` or a brace
//! inside any of them is never an atom. The forms recognised, read off
//! `tairitsu-macros/src/{scss,scss_include}.rs` and
//! `packages/components/src` (every call site there today is the first form,
//! on one line, with a `tairitsu_macros::` path):
//!
//! - `scss! { file: "<path>", ... }` -- `file` first or after other fields,
//!   across any whitespace or line break, in `{}`, `()` or `[]`, with or
//!   without a `tairitsu_macros::` path (a `use` makes the bare name valid).
//!   What follows the path (`scope: "..."`, `no_hash`) is not read.
//! - `scss! { "<path>" }` -- the bare-literal form, a file by the macro's
//!   own rule: a literal that ends in `.scss`, or contains neither `{` nor
//!   `.`. Any other bare literal is inline content and names no file.
//! - `include_scss!("<path>", ...)` -- a bare path literal, then
//!   `prefix:` / `enum_name:` / `filter:`. It compiles the same sheet with
//!   the same load paths, so it is an input too (none in `src/` today; the
//!   enum-rollout tests use it).
//!
//! Not recognised, on purpose: a `file:` key under any other macro (`svg!`
//! has one and names no sheet), a `scss!` inside a comment or a string
//! literal, and the inline forms of `scss!` (`scope: "...", "<css>"` and
//! raw SCSS tokens), which compile no file. An invocation of none of these
//! shapes is reported and fails the scan -- not skipped. Every line of this
//! list is pinned on source text, not on the tree, by `call_site_forms` at the
//! foot of this file: a mutation in `src/` has to compile before the binary
//! can run, so the lexer's own blind spots are proven where they are read.
//!
//! `src/styles/index.scss` is NOT in the set: no call site names it. It is
//! the workspace builder's entry (`packages/builder/build.rs` compiles it
//! from the workspace root) and reaches into the sibling by design, as its
//! header says. Nothing excludes it; a call site that named it would be
//! checked like any other sheet.
//!
//! # How "a published crate" is modelled
//!
//! Two knobs, because load paths alone cannot say it:
//!
//! - **Load paths** `[sheet's own directory, crate root]`: `file_load_paths`'
//!   first two members, in its order, with the theme walk cut off.
//! - **Filesystem** confined to the crate root ([`PublishedCrateFs`]). grass
//!   resolves every url against the importing sheet's own directory BEFORE it
//!   consults any load path (`find_import` in grass_compiler 0.13: "Imports
//!   will always be resolved relative to the current file first"), and no
//!   option turns that off. In the monorepo a `../../../../theme/styles/
//!   variables` url therefore lands on the sibling whatever the load paths say.
//!   MUT:M4, MUT:M5, MUT:M6, MUT:M10 (each such a url -> A red only because
//!   the filesystem is confined; with load paths alone they compiled).
//!   `Options::fs` is the one knob through which every `is_file` / `is_dir`
//!   / `read` grass performs can be answered the way an unpacked crate would:
//!   nothing there.
//!
//! # How a sheet is read
//!
//! By its extension, the way grass reads a path (`InputSyntax::for_path` in
//! grass 0.13, `pub(crate)` there and so restated in [`input_syntax_of`]):
//! `.sass` is the indented syntax, `.css` plain CSS, anything else SCSS.
//! `scss!` leaves `input_syntax` unset on its `no_hash` path, so this is
//! what it compiles with; a hashed file sheet goes through `from_string`,
//! which names it `stdin` and reads SCSS whatever its extension. MUT:E2
//! (`_probe.sass` with a sibling url, read as indented -> A red on the
//! import, not on the syntax).
//!
//! # What each test proves
//!
//! - **A** (`a_every_sheet_compiles_with_only_what_a_published_crate_has`):
//!   the scan is not vacuous and every sheet it names exists (a typo in a
//!   call site is a real failure: MUT:E3, a `scss!` naming a file that is
//!   not there, red on the exists-assertion with the call site's
//!   `file:line`); then every sheet compiles under the published-crate
//!   condition. The load-bearing one: red the moment an import resolves only
//!   through a sibling. MUT, each red here by the compiler's own "Can't find
//!   stylesheet to import": a relative sibling url (`@use
//!   '../../../../theme/styles/variables'` in `transfer.scss`), a bare
//!   unvendored partial (`@use 'base'` in `arrow.scss`), a `../` chain with no
//!   `theme/` in it (`@use '../styles/variables'`), a comment glued to the
//!   keyword (`@use/*c*/'..'`), no space after the keyword (`@use'..`), a
//!   newline inside the at-rule (`@use // c` newline `  '..'`), both vendored
//!   partials moved into a subdirectory, and an import from the Vue package
//!   (`'../../../../vue/src/components/hikari-vars'`). Stays green for `@use
//!   '../../../variables'` (a relative url that lands ON the crate-root
//!   copy), `@use` newline `'variables'` and `@use'variables'`: all three are
//!   the same import to grass.
//! - **B** (`b_the_sibling_theme_on_the_load_path_changes_no_output`): in the
//!   monorepo, putting `packages/theme/styles` on the load paths (the
//!   macro's third member) changes no sheet's output by a byte -- the sheets
//!   read the vendored copies, not a different file of the same name in the
//!   sibling. MUT: rename `packages/theme/styles/` wholesale -> red.
//! - **C** (`c_vendored_partials_sit_at_the_crate_root_and_match_the_theme`):
//!   the two structural facts the compiler cannot check. Both vendored
//!   partials are files at the crate root (MUT: moved into a subdirectory ->
//!   red), and with the theme package present they are byte-identical to
//!   `packages/theme/styles/` (MUT: one byte appended to a copy -> red; that
//!   byte may be invisible to B).
//! - (`the_published_crate_view_ends_at_the_crate_root`): the confinement is
//!   not vacuous -- the crate's parent directory, reached directly or through
//!   `..`, is invisible to it; the crate's own files are not.
//!
//! # When B and C's comparison skip
//!
//! Only for a published crate running its tests: no `theme` package beside
//! this one (`sibling_theme_package`). A theme package WITHOUT its `styles/`
//! directory is a broken monorepo, not a published crate, and reds B and C
//! rather than skipping. A skip prints its reason; it is never taken silently.
//! MUT:M8 (styles/ renamed wholesale -> B and C red).

use std::{collections::BTreeMap, fs, io, path::Path, path::PathBuf};

use grass::Fs;

/// The partials vendored at the crate root (the `[dependencies]` comment in
/// `Cargo.toml` says why), and the only theme files a sheet may resolve.
const VENDORED_PARTIALS: [&str; 2] = ["variables.scss", "mixins.scss"];

/// This crate's root -- the directory `CARGO_MANIFEST_DIR` gives `scss!` at
/// compile time.
fn crate_root() -> &'static Path {
    Path::new(env!("CARGO_MANIFEST_DIR"))
}

/// A path for a failure message: relative to the crate root when it can be.
fn shown(path: &Path) -> String {
    path.strip_prefix(crate_root())
        .unwrap_or(path)
        .display()
        .to_string()
}

// --- The call sites -----------------------------------------------------

/// The macros that compile a sheet from a crate-relative path
/// (`tairitsu-macros/src/scss.rs`, `scss_include.rs`). Any other macro
/// carrying a `file:` key names no sheet.
const SHEET_MACROS: [&str; 2] = ["scss", "include_scss"];

/// One lexical atom of Rust source: enough to tell a macro invocation's
/// delimiter tree apart and to read the tokens a path is spelled with.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Token<'a> {
    /// An identifier, keyword or number: a run of `[A-Za-z0-9_]`.
    Word(&'a str),
    /// A plain string literal's contents, escapes left as written (a
    /// crate-relative path has none).
    Str(&'a str),
    /// One of `(`, `{`, `[`.
    Open(char),
    /// One of `)`, `}`, `]`.
    Close(char),
    /// Any other character.
    Punct(char),
}

/// A token and the byte it starts at, for a `file:line` in a message.
#[derive(Debug)]
struct At<'a> {
    offset: usize,
    token: Token<'a>,
}

/// Tokenise Rust source far enough to find macro invocations: comments (a
/// line, or a block nested as Rust allows), string literals (plain and raw)
/// and char literals are consumed whole, so a `scss!` or a brace inside any
/// of them is not an atom. MUT: lexer-mutations - raw-string arm off, or the
/// line-comment arm off - each red `nothing_else_is_a_call_site`. A lifetime's quote is not a char literal and
/// lets its identifier through as the next word.
fn tokens(src: &str) -> Vec<At<'_>> {
    let mut out = Vec::new();
    let mut chars = src.char_indices().peekable();
    while let Some((i, c)) = chars.next() {
        match c {
            '/' if chars.peek().is_some_and(|(_, c2)| *c2 == '/') => {
                chars.next();
                for (_, c2) in chars.by_ref() {
                    if c2 == '\n' {
                        break;
                    }
                }
            }
            '/' if chars.peek().is_some_and(|(_, c2)| *c2 == '*') => {
                chars.next();
                let mut depth = 1usize;
                while let Some(&(_, c2)) = chars.peek() {
                    chars.next();
                    if c2 == '*' && chars.peek().is_some_and(|(_, c3)| *c3 == '/') {
                        chars.next();
                        depth -= 1;
                        if depth == 0 {
                            break;
                        }
                    } else if c2 == '/' && chars.peek().is_some_and(|(_, c3)| *c3 == '*') {
                        chars.next();
                        depth += 1;
                    }
                }
            }
            '"' => {
                let mut end = src.len();
                while let Some((j, c2)) = chars.next() {
                    if c2 == '\\' {
                        chars.next();
                    } else if c2 == '"' {
                        end = j;
                        break;
                    }
                }
                out.push(At {
                    offset: i,
                    token: Token::Str(&src[i + 1..end]),
                });
            }
            '\'' => {
                let char_literal = match chars.peek() {
                    Some((_, '\\')) => true,
                    Some(&(j, c2)) => src[j + c2.len_utf8()..].starts_with('\''),
                    None => false,
                };
                if char_literal {
                    if chars.peek().is_some_and(|(_, c2)| *c2 == '\\') {
                        chars.next();
                        chars.next();
                    }
                    for (_, c2) in chars.by_ref() {
                        if c2 == '\'' {
                            break;
                        }
                    }
                }
            }
            c if c == '_' || c.is_ascii_alphabetic() => {
                let start = i;
                let mut end = i + c.len_utf8();
                while let Some(&(j, c2)) = chars.peek() {
                    if c2 == '_' || c2.is_ascii_alphanumeric() {
                        end = j + c2.len_utf8();
                        chars.next();
                    } else {
                        break;
                    }
                }
                let word = &src[start..end];
                // A raw string's prefix: the literal is one atom and its
                // contents are not code. MUT: raw-string arm off -> red.
                if matches!(word, "r" | "br" | "cr")
                    && let Some(raw_end) = raw_string_end(src, end)
                {
                    while chars.peek().is_some_and(|&(j, _)| j < raw_end) {
                        chars.next();
                    }
                } else {
                    out.push(At {
                        offset: start,
                        token: Token::Word(word),
                    });
                }
            }
            '(' | '{' | '[' => out.push(At {
                offset: i,
                token: Token::Open(c),
            }),
            ')' | '}' | ']' => out.push(At {
                offset: i,
                token: Token::Close(c),
            }),
            c if c.is_whitespace() => {}
            _ => out.push(At {
                offset: i,
                token: Token::Punct(c),
            }),
        }
    }
    out
}

/// Where the raw string whose prefix (`r`, `br` or `cr`) ends at `i` ends,
/// if one starts there: any number of `#`, a `"`, then a closing `"`
/// followed by as many `#` again.
fn raw_string_end(src: &str, i: usize) -> Option<usize> {
    let hashes = src[i..].bytes().take_while(|b| *b == b'#').count();
    let open = src.get(i + hashes..)?.strip_prefix('"')?;
    let close = format!("\"{}", "#".repeat(hashes));
    Some(i + hashes + 1 + open.find(&close)? + close.len())
}

/// What one invocation names.
#[derive(Debug, PartialEq, Eq)]
enum Named {
    /// A crate-relative path: the thing the macro joins to
    /// `CARGO_MANIFEST_DIR`.
    File(String),
    /// Inline SCSS: no file is compiled.
    Inline,
    /// Neither: a shape the module doc does not list. MUT: an unrecognised
    /// invocation is asserted empty, so adding one reds the scan.
    Unrecognized,
}

#[derive(Debug)]
struct Invocation {
    /// Where the macro's name starts, for a `file:line`.
    offset: usize,
    named: Named,
}

/// Every `scss!` / `include_scss!` invocation in `source`, with what each
/// names.
fn invocations(source: &str) -> Vec<Invocation> {
    let toks = tokens(source);
    let mut out = Vec::new();
    for (k, w) in toks.windows(3).enumerate() {
        if let (Token::Word(name), Token::Punct('!'), Token::Open(_)) =
            (w[0].token, w[1].token, w[2].token)
            && SHEET_MACROS.contains(&name)
        {
            // The body: up to the delimiter closing the one the invocation
            // opened with, nested delimiters included.
            let mut depth = 1usize;
            let end = toks[k + 3..]
                .iter()
                .take_while(|t| {
                    match t.token {
                        Token::Open(_) => depth += 1,
                        Token::Close(_) => depth -= 1,
                        _ => {}
                    }
                    depth != 0
                })
                .count();
            out.push(Invocation {
                offset: w[0].offset,
                named: named_by(name, &toks[k + 3..k + 3 + end]),
            });
        }
    }
    out
}

/// What a `scss!` or `include_scss!` body names, by the macro's own grammar
/// (`ScssInput::parse` in `tairitsu-macros/src/scss.rs`,
/// `IncludeScssInput::parse` in `scss_include.rs`).
fn named_by(macro_name: &str, body: &[At]) -> Named {
    // The invocation's own fields, not anything nested in a delimiter.
    let mut depth = 0usize;
    let mut top = Vec::new();
    for t in body {
        match t.token {
            Token::Open(_) => depth += 1,
            Token::Close(_) => depth = depth.saturating_sub(1),
            _ if depth == 0 => top.push(t.token),
            _ => {}
        }
    }
    match macro_name {
        // A bare path literal, then its options.
        "include_scss" => match top.first() {
            Some(Token::Str(path)) => Named::File((*path).to_string()),
            _ => Named::Unrecognized,
        },
        "scss" => {
            // `file: "<path>"`, wherever it sits among the fields.
            for w in top.windows(3) {
                if let (Token::Word("file"), Token::Punct(':'), Token::Str(path)) =
                    (w[0], w[1], w[2])
                {
                    return Named::File((*path).to_string());
                }
            }
            match top.first() {
                // The bare-literal form is a file by the macro's own rule.
                Some(Token::Str(literal)) => {
                    let is_file = literal.ends_with(".scss")
                        || !(literal.contains('{') || literal.contains('.'));
                    if is_file {
                        Named::File((*literal).to_string())
                    } else {
                        Named::Inline
                    }
                }
                // `scope: "...", "<inline>"`, and raw SCSS tokens.
                Some(Token::Word("scope")) | Some(Token::Punct('.')) => Named::Inline,
                Some(_) if body.iter().any(|t| t.token == Token::Open('{')) => Named::Inline,
                _ => Named::Unrecognized,
            }
        }
        _ => unreachable!("SHEET_MACROS names only scss and include_scss"),
    }
}

/// Where a sheet was named: a `.rs` file under `src/`, crate-relative, and
/// the 1-based line of the `scss!` that names it.
#[derive(Debug)]
struct Site {
    file: String,
    line: usize,
}

/// One sheet the compiler reads, with every call site that names it.
#[derive(Debug)]
struct Sheet {
    /// The path as the call site spells it, crate-relative.
    named: String,
    /// `crate_root().join(named)`: what `expand_file_scss` reads.
    path: PathBuf,
    /// Every call site naming it, in file and line order.
    sites: Vec<Site>,
}

impl Sheet {
    fn missing(&self) -> String {
        let sites: Vec<String> = self
            .sites
            .iter()
            .map(|site| format!("{}:{}", site.file, site.line))
            .collect();
        format!(
            "{} names `{}` through scss!, but {} is not a file (MUT:E3: a typo in a call site)",
            sites.join(", "),
            self.named,
            shown(&self.path)
        )
    }
}

/// The call-site scan reads `src/` as files. Two Rust mechanisms could put a
/// real `scss!` where it does not look: a `#[path = "..."]` attribute or an
/// `include!(...)` pulling source from outside `src/`, and a `build.rs` that
/// compiles a sheet. Neither occurs in this crate; if one appears, the scan
/// must grow before the sheet ships unguarded.
/// MUT: path-escape - a `#[path = "../tests/_probe_path.rs"]` module naming
/// a sheet with a sibling escape -> this assertion, not silence.
#[test]
fn nothing_pulls_a_call_site_from_outside_the_scan() {
    let root = crate_root();
    for source in rust_sources() {
        let text = fs::read_to_string(&source)
            .unwrap_or_else(|e| panic!("cannot read {}: {e}", source.display()));
        for (label, needle) in [("#[path", "#[path"), ("include!(...", "include!(")] {
            assert!(
                !text.contains(needle),
                "{} contains {label}: the call-site scan reads src/ as files, so a sheet reached \
                 that way is not guarded. Either inline the source or teach the scan about it.",
                source.strip_prefix(root).unwrap_or(&source).display()
            );
        }
    }
    let build = root.join("build.rs");
    if build.is_file() {
        let text =
            fs::read_to_string(&build).unwrap_or_else(|e| panic!("cannot read build.rs: {e}"));
        for line in text.lines() {
            let t = line.trim_start();
            if t.starts_with("//") {
                continue;
            }
            assert!(
                !(t.contains("scss!") || t.contains("include_scss!")),
                "build.rs compiles a sheet: {}- the call-site scan reads src/ only. Teach it about \
                 build.rs or move the sheet.",
                t.trim()
            );
        }
    }
}

/// Every `.rs` file under `src/`, recursively and sorted. Nothing is
/// skipped: a call site under a `cfg` the test build leaves out is still one
/// the compiler expands in some build.
fn rust_sources() -> Vec<PathBuf> {
    fn walk(dir: &Path, out: &mut Vec<PathBuf>) {
        let mut entries: Vec<PathBuf> = fs::read_dir(dir)
            .unwrap_or_else(|e| panic!("cannot read {}: {e}", dir.display()))
            .map(|entry| entry.expect("directory entry").path())
            .collect();
        entries.sort();
        for path in entries {
            if path.is_dir() {
                walk(&path, out);
            } else if path.extension().is_some_and(|ext| ext == "rs") {
                out.push(path);
            }
        }
    }
    let mut out = Vec::new();
    walk(&crate_root().join("src"), &mut out);
    out
}

/// Every sheet the `scss!` / `include_scss!` call sites under `src/` name,
/// sorted by path so a failure list reads stably, each with the sites that
/// name it. Panics on an invocation of a shape the module doc does not list:
/// a call site this cannot read is a sheet nobody checks. MUT: unrecognised
/// shape -> red, never skipped. That is never
/// allowed to pass quietly.
fn sheets() -> Vec<Sheet> {
    let mut by_path: BTreeMap<PathBuf, Sheet> = BTreeMap::new();
    let mut unrecognized = Vec::new();
    let sources = rust_sources();
    let mut sites = 0usize;
    for file in &sources {
        let source = fs::read_to_string(file)
            .unwrap_or_else(|e| panic!("cannot read {}: {e}", file.display()));
        for invocation in invocations(&source) {
            let site = Site {
                file: shown(file),
                line: 1 + source[..invocation.offset].matches('\n').count(),
            };
            match invocation.named {
                Named::File(named) => {
                    sites += 1;
                    let path = crate_root().join(&named);
                    by_path
                        .entry(path.clone())
                        .or_insert_with(|| Sheet {
                            named,
                            path,
                            sites: Vec::new(),
                        })
                        .sites
                        .push(site);
                }
                Named::Inline => {}
                Named::Unrecognized => unrecognized.push(format!("{}:{}", site.file, site.line)),
            }
        }
    }
    assert!(
        unrecognized.is_empty(),
        "{} scss!/include_scss! invocation(s) have a shape this guard does not recognise (the module doc lists the ones it does): {} -- teach the guard the form; a call site it cannot read is a sheet nobody checks",
        unrecognized.len(),
        unrecognized.join(", ")
    );
    let sheets: Vec<Sheet> = by_path.into_values().collect();
    eprintln!(
        "sheets(): {} .rs file(s) under {}, {} scss!/include_scss! call site(s) naming a file, {} distinct sheet(s)",
        sources.len(),
        shown(&crate_root().join("src")),
        sites,
        sheets.len()
    );
    sheets
}

// --- The published-crate condition --------------------------------------

/// The load paths of a PUBLISHED crate: the first two members of the macro's
/// `file_load_paths` (`tairitsu-macros/src/scss.rs`), in its order -- the
/// sheet's own directory, then the crate root -- with its theme discovery
/// walk cut off.
fn published_load_paths(sheet: &Path) -> Vec<PathBuf> {
    vec![
        sheet
            .parent()
            .expect("a sheet has a directory")
            .to_path_buf(),
        crate_root().to_path_buf(),
    ]
}

/// The theme package beside this crate (`packages/theme` in the monorepo).
/// Its `Cargo.toml` is what tells a checkout with a sibling apart from a
/// published crate: a registry neighbour is `hikari-theme-<ver>`, never
/// `theme`. Returns the package's `styles/` directory.
/// comment-gate-ok: naming rule for a path lookup, not a behaviour claim; the
/// consequence is pinned by MUT:M8.
fn sibling_theme_package() -> Option<PathBuf> {
    let package = crate_root().parent()?.join("theme");
    package
        .join("Cargo.toml")
        .is_file()
        .then_some(package.join("styles"))
}

/// The monorepo arm of the macro's `discover_theme_styles_paths`: the
/// sibling's `styles/` directory, which `scss!` puts after the crate root.
/// `None` means a published crate. A theme package without `styles/` is not
/// one, and must not read as a skip.
fn monorepo_theme_styles() -> Option<PathBuf> {
    let styles = sibling_theme_package()?;
    assert!(
        styles.is_dir(),
        "{} exists but {} does not: a monorepo missing the sibling's styles, not a published crate (MUT: packages/theme/styles/ renamed wholesale)",
        crate_root()
            .parent()
            .expect("a crate root has a parent")
            .join("theme")
            .join("Cargo.toml")
            .display(),
        styles.display()
    );
    Some(styles)
}

/// The filesystem a PUBLISHED crate is compiled against: this crate's own
/// files and nothing beside them.
///
/// Load paths alone cannot express that (see the module docs): grass resolves
/// relative urls against the sheet itself before any load path, so the only
/// faithful knob is what the compiler can see. Every probe is canonicalised,
/// so `..` chains and symlinks are judged by where they land, not by how they
/// are spelled.
#[derive(Debug)]
struct PublishedCrateFs {
    /// Canonical, to compare like with like.
    root: PathBuf,
}

impl PublishedCrateFs {
    fn new() -> Self {
        Self {
            root: fs::canonicalize(crate_root()).expect("the crate root exists"),
        }
    }

    /// Where `path` really points, if that exists and is inside the crate.
    fn inside(&self, path: &Path) -> Option<PathBuf> {
        let real = fs::canonicalize(path).ok()?;
        real.starts_with(&self.root).then_some(real)
    }

    fn not_in_a_published_crate(path: &Path) -> io::Error {
        io::Error::new(
            io::ErrorKind::NotFound,
            format!("{}: not part of the published crate", path.display()),
        )
    }
}

impl Fs for PublishedCrateFs {
    fn is_dir(&self, path: &Path) -> bool {
        self.inside(path).is_some_and(|real| real.is_dir())
    }

    fn is_file(&self, path: &Path) -> bool {
        self.inside(path).is_some_and(|real| real.is_file())
    }

    fn read(&self, path: &Path) -> io::Result<Vec<u8>> {
        match self.inside(path) {
            Some(real) => fs::read(real),
            None => Err(Self::not_in_a_published_crate(path)),
        }
    }

    fn canonicalize(&self, path: &Path) -> io::Result<PathBuf> {
        self.inside(path)
            .ok_or_else(|| Self::not_in_a_published_crate(path))
    }
}

/// grass's own choice of syntax when it loads a path
/// (`InputSyntax::for_path` in grass 0.13, `pub(crate)` there): `.sass` is
/// the indented syntax, `.css` plain CSS, anything else SCSS, by the
/// extension's case-folded name. What `scss!` compiles a `no_hash` file
/// sheet with, since it leaves `input_syntax` unset.
fn input_syntax_of(sheet: &Path) -> grass::InputSyntax {
    match sheet
        .extension()
        .and_then(|ext| ext.to_str())
        .map(str::to_ascii_lowercase)
        .as_deref()
    {
        Some("sass") => grass::InputSyntax::Sass,
        Some("css") => grass::InputSyntax::Css,
        _ => grass::InputSyntax::Scss,
    }
}

/// One compile, the way the repo does it: `packages/builder/build.rs`'s
/// options (compressed), syntax by extension as `scss!` chooses it, fed
/// through `from_path` as `scss!` feeds a `no_hash` file sheet, so relative
/// urls resolve against the sheet's own directory. `scss!` differs only in
/// output style and in feeding hashed sheets through `from_string`, whose
/// relative probe starts at the process cwd instead of the sheet; with the
/// sheet's directory as the first load path, everything that resolves here
/// resolves there too. A and B differ only in `fs` and `load_paths`.
fn compile(sheet: &Path, fs: &dyn Fs, load_paths: &[PathBuf]) -> grass::Result<String> {
    let options = grass::Options::default()
        .fs(fs)
        .style(grass::OutputStyle::Compressed)
        .input_syntax(input_syntax_of(sheet))
        .load_paths(load_paths);
    grass::from_path(sheet, &options)
}

// --- The tests ----------------------------------------------------------

#[test]
fn a_every_sheet_compiles_with_only_what_a_published_crate_has() {
    let sheets = sheets();
    assert!(
        !sheets.is_empty(),
        "no scss! or include_scss! call site under {} names a sheet: the scan is broken and this test is vacuous",
        shown(&crate_root().join("src"))
    );
    let missing: Vec<String> = sheets
        .iter()
        .filter(|sheet| !sheet.path.is_file())
        .map(Sheet::missing)
        .collect();
    assert!(
        missing.is_empty(),
        "{} of {} sheets named by a call site do not exist:\n{}",
        missing.len(),
        sheets.len(),
        missing.join("\n")
    );
    let published = PublishedCrateFs::new();
    let failed: Vec<String> = sheets
        .iter()
        .filter_map(|sheet| {
            compile(&sheet.path, &published, &published_load_paths(&sheet.path))
                .err()
                .map(|e| format!("{}: {e}", shown(&sheet.path)))
        })
        .collect();
    assert!(
        failed.is_empty(),
        "{} of {} sheets need something a published crate does not have (load paths: [sheet dir, crate root]; filesystem: this crate only):\
         \n{}",
        failed.len(),
        sheets.len(),
        failed.join("\n\n")
    );
}

#[test]
fn b_the_sibling_theme_on_the_load_path_changes_no_output() {
    let Some(sibling) = monorepo_theme_styles() else {
        eprintln!(
            "b: SKIPPED -- no theme package beside {}, which is the published-crate condition; there is no sibling to put on the load paths",
            crate_root().display()
        );
        return;
    };
    let published = PublishedCrateFs::new();
    let sheets = sheets();
    let mut diverged = Vec::new();
    for sheet in &sheets {
        let published_css = compile(&sheet.path, &published, &published_load_paths(&sheet.path))
            .unwrap_or_else(|e| panic!("A is red for {}: {e}", shown(&sheet.path)));
        let mut monorepo = published_load_paths(&sheet.path);
        monorepo.push(sibling.clone());
        match compile(&sheet.path, &grass::StdFs, &monorepo) {
            Ok(monorepo_css) if monorepo_css == published_css => {}
            Ok(monorepo_css) => diverged.push(format!(
                "{}: {} bytes with the sibling on the load path, {} without; first difference at byte {}",
                shown(&sheet.path),
                monorepo_css.len(),
                published_css.len(),
                monorepo_css
                    .bytes()
                    .zip(published_css.bytes())
                    .position(|(a, b)| a != b)
                    .unwrap_or_else(|| monorepo_css.len().min(published_css.len()))
            )),
            Err(e) => diverged.push(format!(
                "{}: does not compile with the sibling on the load paths: {e}",
                shown(&sheet.path)
            )),
        }
    }
    assert!(
        diverged.is_empty(),
        "{} of {} sheets read something else once the sibling is on the load paths -- the vendored copies are not what they resolve, or differ from {}:\n{}",
        diverged.len(),
        sheets.len(),
        sibling.display(),
        diverged.join("\n")
    );
}

#[test]
fn c_vendored_partials_sit_at_the_crate_root_and_match_the_theme() {
    for name in VENDORED_PARTIALS {
        let copy = crate_root().join(name);
        assert!(
            copy.is_file(),
            "{} is not a file at the crate root: scss! resolves a bare @use '{}' through [sheet dir, crate root], so the copy has to be here (MUT: vendored partials moved into a subdirectory)",
            copy.display(),
            name.trim_end_matches(".scss")
        );
    }
    let Some(styles) = monorepo_theme_styles() else {
        eprintln!(
            "c: comparison with packages/theme/styles SKIPPED -- no theme package beside {}, which is the published-crate condition",
            crate_root().display()
        );
        return;
    };
    for name in VENDORED_PARTIALS {
        let copy = fs::read(crate_root().join(name)).expect("checked to be a file above");
        let upstream_path = styles.join(name);
        let upstream = fs::read(&upstream_path).unwrap_or_else(|e| {
            panic!(
                "{} cannot be read ({e}): the vendored {name} has to stay byte-identical to it",
                upstream_path.display()
            )
        });
        assert!(
            copy == upstream,
            "{} ({} bytes) is not byte-identical to {} ({} bytes) (MUT: a byte appended to the vendored copy)",
            crate_root().join(name).display(),
            copy.len(),
            upstream_path.display(),
            upstream.len()
        );
    }
}

#[test]
fn the_published_crate_view_ends_at_the_crate_root() {
    let published = PublishedCrateFs::new();
    let parent = crate_root().parent().expect("a crate root has a parent");
    assert!(
        parent.is_dir(),
        "precondition: {} is a directory on the real filesystem",
        parent.display()
    );
    assert!(
        !published.is_dir(parent),
        "{} is visible to the published-crate view",
        parent.display()
    );
    assert!(
        !published.is_dir(&crate_root().join("..")),
        "`..` out of the crate root is visible to the published-crate view"
    );
    assert!(
        published.is_file(&crate_root().join(VENDORED_PARTIALS[0])),
        "the crate's own {} is invisible to the published-crate view",
        VENDORED_PARTIALS[0]
    );
}

/// The forms the module doc lists, pinned on source text rather than on the
/// tree: a mutation in `src/` has to compile before this binary can run, so
/// the lexer's blind spots are proven where they are read. MUT: disabling
/// `tokens`'s raw-string arm reds `nothing_else_is_a_call_site` (the `r#"…"#`
/// constant's text becomes code), and so does disabling its line-comment arm.
/// An `include_scss!` is one invocation, never an `scss!` inside one: the
/// first test pins the exact list, twice-read paths and all.
#[cfg(test)]
mod call_site_forms {
    use super::{Named, invocations};

    /// Every file the invocations in `source` name, in order.
    fn files(source: &str) -> Vec<String> {
        invocations(source)
            .into_iter()
            .filter_map(|invocation| match invocation.named {
                Named::File(path) => Some(path),
                _ => None,
            })
            .collect()
    }

    fn shapes(source: &str) -> Vec<Named> {
        invocations(source).into_iter().map(|i| i.named).collect()
    }

    #[test]
    fn every_listed_form_names_its_file() {
        let source = r###"
            tairitsu_macros::scss! { file: "a.scss", no_hash }
            tairitsu_macros::scss! { file: "b.scss", no_hash }.0
            tairitsu_macros::scss! {
                file: "c.scss",
                scope: "x",
                no_hash,
            }
            tairitsu_macros::scss ! { no_hash, file: "d.scss" }
            scss!(file:"e.scss")
            scss! { file:
                "f.scss" }
            scss! { "g.scss" }
            scss! { "h" }
            include_scss!("i.scss", enum_name: ISheet, filter: "hk-")
            include_scss! { "j.scss" }
        "###;
        assert_eq!(
            files(source),
            [
                "a.scss", "b.scss", "c.scss", "d.scss", "e.scss", "f.scss", "g.scss", "h",
                "i.scss", "j.scss",
            ]
        );
    }

    #[test]
    fn nothing_else_is_a_call_site() {
        let source = r###"
            // scss! { file: "comment-line.scss" }
            /* scss! { file: "comment-block.scss" } */
            /* outer /* scss! { file: "comment-nested.scss" } */ still outer */
            const DOC: &str = "scss! { file: \"in-string.scss\" }";
            const RAW: &str = r#"scss! { file: "in-raw-string.scss" }"#;
            const RAW2: &str = r##"a " inside scss! { file: "in-raw2.scss" }"##;
            const Q: char = '"';
            const B: char = '{';
            const E: char = '\'';
            const U: char = '😀';
            fn lifetime<'a>(x: &'a str) -> &'a str { x }
            tairitsu_macros::svg! { file: "icons/sun.svg" }
            tairitsu_macros::scss! { scope: "s", ".a { color: red }" }
            tairitsu_macros::scss! { ".a { color: red }" }
            tairitsu_macros::scss! { .a { color: red } }
            include_scss_here! { file: "not-a-macro.scss" }
            let field = x.scss!;
        "###;
        assert!(files(source).is_empty(), "{:?}", shapes(source));
        let inline = [
            Named::Inline, // scope: "...", "<inline>"
            Named::Inline, // "<inline>"
            Named::Inline, // raw tokens
        ];
        assert_eq!(shapes(source), inline);
    }

    #[test]
    fn an_unknown_shape_is_reported_not_skipped() {
        let source = r#"
            tairitsu_macros::scss! { no_hash }
            tairitsu_macros::scss! {}
            include_scss!(SHEET)
        "#;
        assert_eq!(
            shapes(source),
            [
                Named::Unrecognized,
                Named::Unrecognized,
                Named::Unrecognized,
            ]
        );
    }

    #[test]
    fn a_site_is_the_line_the_macro_is_written_on() {
        let source = "\n\n  tairitsu_macros::scss! { file: \"k.scss\", no_hash }.0\n";
        let offset = invocations(source)[0].offset;
        assert_eq!(1 + source[..offset].matches('\n').count(), 3);
    }
}
