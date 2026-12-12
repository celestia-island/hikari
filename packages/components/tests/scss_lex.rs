//! One SCSS tokenizer for the guard tests.
//!
//! Five hand-written walkers read the same sheets (the correspondence
//! guard, both enum-rollout batches, the legacy/mirror clash guard and the
//! sheet-channel fingerprint). They differed by ACCIDENT as much as by
//! design: batch 2 stripped `@` statements and batch 1 did not (a mixin
//! name like `mi.item` minted a phantom `item` atom the moment a batch-1
//! sheet gained an `@include`), and the fingerprint walker had `&__` and `&_`
//! arms the others lacked (history; the pins below enforce the merged
//! behaviour). Two S1 findings in one goal came from
//! exactly that drift (#1885: a class visible to one scanner was invisible
//! to another; #1886: a line-first walker hid 26 legacy names).
//!
//! What is shared is the LEXING: comments, strings, `url()`, identifier
//! boundaries, brace depth, at-statement skipping and `&`-suffix resolution
//! against the enclosing selector. `first_fingerprint` (the sheet-channel
//! guard) is NOT a caller: it selects rather than collects, and stays its
//! own walker in `sheet_channel_coverage_tests.rs`: it needs the SOURCE offset
//! after a class (this walker hands out cleaned-text offsets under `Strip`),
//! it returns on the first hit, and it has var / url / bare-word arms no
//! collector wants. What stays per-caller is the POLICY, declared as a
//! [`LexPolicy`] -- because the policies really do differ on purpose: the
//! correspondence guard scans comments (sheet comments must not carry
//! `.hk-…` literals) and the clash guard only wants `hk-` names.
//!
//! The four callers (`rollout_sheet_atoms`, `batch2_sheet_atoms`, `classes_in`,
//! `sheet_atoms`) are each a one-line call with an explicit policy plus the
//! caller-specific filter, so the next COLLECTOR cannot drift from this one
//! without writing a new tokenizer -- which is the point.

/// Which class-name vocabulary a caller collects.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ClassVocab {
    /// Every `.name` selector, any prefix (the compiled enum extractor's
    /// vocabulary).
    Any,
    /// Only `.hk-<name>` (the runtime class prefix).
    HkOnly,
}

/// How a caller treats `@` statements (`@include x.y;`, `@use '…';`).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum AtPolicy {
    /// Skip a STATEMENT at-rule whole, up to its `;`: a dotted mixin name
    /// (`mi.item`) is not a selector. Batch 2 wants this (its sheets carry
    /// `@include`/`@use`); batch 1 keeps the default because its 94 sheets have
    /// zero statement at-rules, so Keep vs Strip is unobservable there today
    /// (rvlexb M7: an equivalent mutant).
    Strip,
    /// Leave the statement in the byte stream (an at-rule with a body is a
    /// brace context either way).
    Keep,
}

/// How a caller treats comments.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum CommentPolicy {
    /// Remove `//` and `/* */` before scanning.
    Strip,
    /// Scan them too: a `.hk-x` literal inside a comment is a real
    /// finding for the correspondence guard.
    Scan,
}

/// The per-caller policy. Construct one with [`LexPolicy::new`] and the
/// builder methods, so a caller reads as its contract.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct LexPolicy {
    pub vocab: ClassVocab,
    pub at: AtPolicy,
    pub comments: CommentPolicy,
}

impl LexPolicy {
    pub const fn new(vocab: ClassVocab) -> Self {
        Self {
            vocab,
            at: AtPolicy::Keep,
            comments: CommentPolicy::Strip,
        }
    }

    pub const fn strip_at_statements(mut self) -> Self {
        self.at = AtPolicy::Strip;
        self
    }

    pub const fn scan_comments(mut self) -> Self {
        self.comments = CommentPolicy::Scan;
        self
    }
}

pub fn is_ident_byte(c: u8) -> bool {
    c.is_ascii_alphanumeric() || c == b'-' || c == b'_' || c >= 128
}

pub fn is_ident_start(c: u8) -> bool {
    c.is_ascii_alphabetic() || c == b'_' || c == b'-' || c >= 128
}

/// Walk `sheet` once, calling `sink` for every class the policy admits.
///
/// This is the only brace walker behind the four COLLECTORS
/// (`rollout_sheet_atoms`, `batch2_sheet_atoms`, `classes_in`, `sheet_atoms`).
pub fn walk_classes(source: &str, policy: LexPolicy, mut sink: impl FnMut(String, usize)) {
    // Phase 1: comment stripping, or none. Under `Scan` the text IS the
    // source, so the `at` a sink receives is a source offset; under `Strip`
    // it is an offset into the cleaned text. No caller reads a rule body after
    // a class (that is `first_fingerprint`'s business, and it is not a caller),
    // so no offset map is kept.
    let cleaned: Option<String> = match policy.comments {
        CommentPolicy::Strip => Some(strip_comments(source)),
        CommentPolicy::Scan => None,
    };
    let text: &str = cleaned.as_deref().unwrap_or(source);
    let bytes = text.as_bytes();
    let n = bytes.len();
    let mut stack: Vec<String> = Vec::new();
    let mut pending: Option<String> = None;
    let mut i = 0;
    while i < n {
        match bytes[i] {
            // A string is a value, not a selector -- but only once comments
            // are gone: a comment-prose apostrophe (`// it's`) would otherwise
            // open a "string" and swallow the next rule. Under `Scan` the
            // walker reads comments verbatim, so it reads strings verbatim too
            // (the correspondence guard's historic byte-level contract).
            b'\'' | b'"' if policy.comments == CommentPolicy::Strip => {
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
            b'@' if policy.at == AtPolicy::Strip => {
                // A STATEMENT at-rule (`@include mi.item;`, `@use 'x';`) is
                // skipped whole, up to its `;` -- a dotted mixin name is not a
                // selector. An at-rule with a BODY (`@supports selector(.hk-a)
                // { … }`, `@media (…) { … }`) is NOT skipped: its prelude can
                // carry real selectors (the `.hk-a` inside `selector(…)`) and
                // the body is scanned like any other, so only the `@` byte is
                // consumed. Skipping to the prelude end here dropped `.hk-a`
                // (rvlexa's old-vs-new replay).
                // MUT: at-body-prelude -- see walk_classes_keeps_at_rule_prelude_selectors.
                let mut j = i;
                let mut depth = 0usize;
                while j < n {
                    match bytes[j] {
                        b'(' => depth += 1,
                        b')' => depth = depth.saturating_sub(1),
                        b';' if depth == 0 => break,
                        b'{' if depth == 0 => break,
                        _ => {}
                    }
                    j += 1;
                }
                if j < n && bytes[j] == b';' {
                    i = j + 1;
                } else if j < n
                    && bytes[j] == b'{'
                    && bytes[i + 1..].starts_with(b"include")
                    && !bytes.get(i + 8).is_some_and(|b| is_ident_byte(*b))
                    && policy.comments == CommentPolicy::Strip
                {
                    // A BRACED include: `@include mix.mobile { .hk-a {} }`. The
                    // head (`mix.mobile`) is a member name, not a selector --
                    // falling through minted a phantom `mobile` (transfer.scss
                    // has carried this shape since 2026-05). Consume the head.
                    // The body is scanned with an EMPTY scope, so a `&` suffix at
                    // its top level resolves against nothing (a normal nested block
                    // resolves against the enclosing selector). Caveat measured by
                    // rvbia: with an unconsumed selector in front (`.hk-a,
                    // @include mix.mobile { &-x {} }`) the pending selector leaks
                    // across the `@` and `hk-a-x` appears -- the same pre-existing
                    // leak `@media` has, not introduced here. No sheet has either
                    // shape; the plain `.hk-outer { @include … { &-tail } }` shape
                    // IS pinned below.
                    // MUT: braced-include-head -- leaving this arm reds
                    // walk_classes_skips_braced_include_heads.
                    i = j;
                } else {
                    i += 1;
                }
            }
            b'u' | b'U' if i + 4 <= n && bytes[i..i + 4].eq_ignore_ascii_case(b"url(") => {
                // A `url(...)` token is a value, not a selector: `url(icon.svg)`
                // must not mint `svg`. The compiled-side extractor skips it too.
                // A quoted form may contain `)` (`url("a)b.png")`), so the
                // closing paren is the first one OUTSIDE quotes.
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
            b'{' => {
                stack.push(pending.take().unwrap_or_default());
                i += 1;
            }
            b'}' => {
                stack.pop();
                pending = None;
                i += 1;
            }
            b'&' if i + 1 < n && is_ident_start(bytes[i + 1]) => {
                // `&-suffix` / `&__el` / `&_el`: resolve against the
                // enclosing class when there is one. `&:hover` / `&.mod` do
                // not take this arm (`:`/`.` are not ident starts).
                let start = i + 1;
                let mut k = start;
                while k < n && is_ident_byte(bytes[k]) {
                    k += 1;
                }
                if let Some(parent) = stack.last().filter(|p| !p.is_empty()) {
                    let name = format!("{parent}{}", &text[start..k]);
                    if admitted(&name, policy.vocab) {
                        sink(name, i);
                    }
                }
                i = k;
            }
            b'.' if i + 1 < n && is_ident_start(bytes[i + 1]) => {
                let start = i + 1;
                let mut k = start;
                while k < n && is_ident_byte(bytes[k]) {
                    k += 1;
                }
                let name = &text[start..k];
                if admitted(name, policy.vocab) {
                    pending = Some(name.to_string());
                    sink(name.to_string(), i);
                }
                i = k;
            }
            _ => i += 1,
        }
    }
}

fn admitted(name: &str, vocab: ClassVocab) -> bool {
    match vocab {
        ClassVocab::Any => !name.is_empty(),
        ClassVocab::HkOnly => name.starts_with("hk-"),
    }
}

/// Strip `//` and `/* */` comments, leaving strings alone.
pub fn strip_comments(source: &str) -> String {
    let bytes = source.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        match bytes[i] {
            b'\'' | b'"' => {
                let quote = bytes[i];
                out.push(bytes[i]);
                i += 1;
                while i < bytes.len() && bytes[i] != quote {
                    if bytes[i] == b'\\' && i + 1 < bytes.len() {
                        out.push(bytes[i]);
                        i += 1;
                    }
                    out.push(bytes[i]);
                    i += 1;
                }
                if i < bytes.len() {
                    out.push(bytes[i]);
                    i += 1;
                }
            }
            b'/' if i + 1 < bytes.len() && bytes[i + 1] == b'/' => {
                while i < bytes.len() && bytes[i] != b'\n' {
                    i += 1;
                }
            }
            b'/' if i + 1 < bytes.len() && bytes[i + 1] == b'*' => {
                i += 2;
                while i + 1 < bytes.len() && !(bytes[i] == b'*' && bytes[i + 1] == b'/') {
                    i += 1;
                }
                i = (i + 2).min(bytes.len());
            }
            c => {
                out.push(c);
                i += 1;
            }
        }
    }
    String::from_utf8_lossy(&out).into_owned()
}

// The walker's own pins. Every caller's MUT anchor cites one of these,
// so a change here reds here FIRST and names the policy, not the caller.

/// MUT: at-statement-strip -- making `Strip` a no-op reds this (a dotted
/// mixin name mints a phantom atom).
#[test]
fn walk_classes_skips_at_statements() {
    let sheet = "@include mi.item; .hk-a { @include mi.other; color: red; }";
    let strip: std::collections::BTreeSet<String> = {
        let mut s = std::collections::BTreeSet::new();
        walk_classes(
            sheet,
            LexPolicy::new(ClassVocab::Any).strip_at_statements(),
            |n, _| {
                s.insert(n);
            },
        );
        s
    };
    assert_eq!(strip, ["hk-a".to_string()].into_iter().collect());
    let keep: std::collections::BTreeSet<String> = {
        let mut s = std::collections::BTreeSet::new();
        walk_classes(sheet, LexPolicy::new(ClassVocab::Any), |n, _| {
            s.insert(n);
        });
        s
    };
    assert!(
        keep.contains("item"),
        "`Keep` leaves the mixin tail in the stream"
    );
}

/// MUT: suffix-resolution -- dropping the `&` arm reds every `parent-…`
/// name; dropping `__`/`_` from `is_ident_start` reds the BEM cases.
#[test]
fn walk_classes_resolves_amp_suffixes() {
    let mut got = std::collections::BTreeSet::new();
    walk_classes(
        ".hk-a { &-head {} &__el {} &_part {} &:hover {} &.mod {} } .hk-b {}",
        LexPolicy::new(ClassVocab::Any),
        |n, _| {
            got.insert(n);
        },
    );
    for want in ["hk-a", "hk-a-head", "hk-a__el", "hk-a_part", "hk-b"] {
        assert!(got.contains(want), "missing {want}: {got:?}");
    }
    assert!(
        !got.iter().any(|n| n.contains(":")),
        "a pseudo-class child is not a suffix: {got:?}"
    );
}

/// MUT: scan-comments -- `Scan` reads comments verbatim AND does not open
/// strings (a prose apostrophe must not swallow the next rule).
#[test]
fn walk_classes_scan_mode_reads_comments_verbatim() {
    let mut scan = std::collections::BTreeSet::new();
    walk_classes(
        "// it's .hk-ghost\n.hk-a {}",
        LexPolicy::new(ClassVocab::HkOnly).scan_comments(),
        |n, _| {
            scan.insert(n);
        },
    );
    assert_eq!(
        scan,
        ["hk-ghost".to_string(), "hk-a".to_string()]
            .into_iter()
            .collect()
    );
    let mut strip = std::collections::BTreeSet::new();
    walk_classes(
        "// it's .hk-ghost\n.hk-a {}",
        LexPolicy::new(ClassVocab::HkOnly),
        |n, _| {
            strip.insert(n);
        },
    );
    assert_eq!(strip, ["hk-a".to_string()].into_iter().collect());
}

/// MUT: at-body-prelude -- skipping a BODY at-rule to its `{` drops the real
/// selectors in its prelude (`@supports selector(.hk-a)`); only a statement
/// at-rule (`@include x.y;`) is skipped whole.
#[test]
fn walk_classes_keeps_at_rule_prelude_selectors() {
    let mut got = std::collections::BTreeSet::new();
    walk_classes(
        "@supports selector(.hk-a) { .hk-b {} } @include mi.item; .hk-c {}",
        LexPolicy::new(ClassVocab::Any).strip_at_statements(),
        |n, _| {
            got.insert(n);
        },
    );
    assert_eq!(
        got,
        ["hk-a".to_string(), "hk-b".to_string(), "hk-c".to_string()]
            .into_iter()
            .collect()
    );
}

/// MUT: url-skip -- `url(icon.svg)` is a value, not a selector; without the
/// url arm it mints a phantom `svg`.
///
/// This pin is the arm's ONLY tooth: no sheet in the four collectors' corpora
/// carries a `url(` (the three in the tree are `data:` URIs under
/// `packages/theme/styles`, which the builder compiles but the guards do not
/// scan). Deleting the arm AND this pin leaves the suite green (rvlexb B2b),
/// so a real-sheet site is the only second tooth -- and that is a product
/// change, not a test one.
#[test]
fn walk_classes_skips_url_tokens() {
    let mut got = std::collections::BTreeSet::new();
    walk_classes(
        ".hk-a { background: url(icon.svg); } .hk-b { mask: URL(\"a)b.png\"); } .hk-c { mask: URL(d.svg); } .hk-d {}",
        LexPolicy::new(ClassVocab::Any),
        |n, _| {
            got.insert(n);
        },
    );
    assert_eq!(
        got,
        [
            "hk-a".to_string(),
            "hk-b".to_string(),
            "hk-c".to_string(),
            "hk-d".to_string(),
        ]
        .into_iter()
        .collect(),
        "url() must not mint a phantom from a dotted file name, in any case, with or without quotes"
    );
}

/// MUT: non-ascii-lead -- a class name may START with a non-ASCII byte
/// (`.` followed by >= 0x80); dropping that branch from `is_ident_start`
/// reds this (no real sheet uses one today, so this pin is the only tooth).
#[test]
fn walk_classes_accepts_non_ascii_leading_class_names() {
    let mut got = std::collections::BTreeSet::new();
    walk_classes(
        ".\u{65e5}\u{672c}-panel { &-title {} } .hk-caf\u{e9} {}",
        LexPolicy::new(ClassVocab::Any),
        |n, _| {
            got.insert(n);
        },
    );
    assert!(got.contains("\u{65e5}\u{672c}-panel"), "{got:?}");
    assert!(got.contains("\u{65e5}\u{672c}-panel-title"), "{got:?}");
    assert!(got.contains("hk-caf\u{e9}"), "{got:?}");
}

/// MUT: vocab-hk-only -- `HkOnly` admitting any name reds this.
#[test]
fn walk_classes_hk_vocab_filters_other_prefixes() {
    let mut got = std::collections::BTreeSet::new();
    walk_classes(
        ".s-auth {} .hk-a {} &-tail {}",
        LexPolicy::new(ClassVocab::HkOnly).scan_comments(),
        |n, _| {
            got.insert(n);
        },
    );
    assert_eq!(got, ["hk-a".to_string()].into_iter().collect());
}

/// A braced include's head is a member name, not a class: `@include mix.mobile {`
/// must not mint `mobile`. The body is still scanned (the real `.hk-transfer`
/// atoms come from there).
///
/// MUT: braced-include-head -- consuming only the `@` for this shape reds the
/// first assertion.
#[test]
fn walk_classes_skips_braced_include_heads() {
    let mut got = std::collections::BTreeSet::new();
    walk_classes(
        "@include mix.mobile { .hk-transfer { flex-direction: column; } .hk-transfer-panel { max-width: 100%; } } .hk-after {}",
        LexPolicy::new(ClassVocab::Any).strip_at_statements(),
        |name, _| {
            got.insert(name);
        },
    );
    assert_eq!(
        got,
        std::collections::BTreeSet::from([
            "hk-after".to_string(),
            "hk-transfer".to_string(),
            "hk-transfer-panel".to_string()
        ]),
    );
    // The keyword needs a TRAILING boundary: `@includex` starts with `include`
    // but is a different at-rule, and its head must keep being scanned. Without
    // the `is_ident_byte` check the arm would swallow it and lose `mobile` --
    // the wrong direction, silently. (`@incline` is not a discriminator: it does
    // not start with `include` at all.)
    // MUT: include-keyword-boundary -- dropping the check reds this.
    let mut incline = std::collections::BTreeSet::new();
    walk_classes(
        "@includex mix.mobile { .hk-a {} }",
        LexPolicy::new(ClassVocab::Any).strip_at_statements(),
        |name, _| {
            incline.insert(name);
        },
    );
    assert!(
        incline.contains("mobile"),
        "@includex is not an include; its head must still be scanned: {incline:?}"
    );

    // The include body's scope is EMPTY, so a `&` suffix at its top level
    // contributes nothing. This is the shape a brace-eating mutant gets wrong
    // (`i = j + 1` manufactures `hk-outer-tail` by pairing the `&` with the
    // enclosing `.hk-outer`).
    // MUT: braced-include-brace-eaten -- skipping the `{` reds this.
    let mut amp = std::collections::BTreeSet::new();
    walk_classes(
        ".hk-outer { @include mix.mobile { &-tail {} } }",
        LexPolicy::new(ClassVocab::Any).strip_at_statements(),
        |name, _| {
            amp.insert(name);
        },
    );
    assert_eq!(
        amp,
        std::collections::BTreeSet::from(["hk-outer".to_string()])
    );

    // Scan mode keeps comment text verbatim, so a comment carrying
    // `@include` would be taken for a real one and its head-skip would eat the
    // selectors that follow. The arm is therefore Strip-only; the enumeration
    // of policy combinations below must not gain one silently.
    // MUT: braced-include-in-scan-mode -- dropping the comments guard reds this
    // with both real selectors gone.
    let scan_strip = LexPolicy {
        vocab: ClassVocab::Any,
        at: AtPolicy::Strip,
        comments: CommentPolicy::Scan,
    };
    let mut commented = std::collections::BTreeSet::new();
    walk_classes(
        "/* MUST @include mi.item at TOP */ .hk-panel, .hk-drawer { }",
        scan_strip,
        |name, _| {
            commented.insert(name);
        },
    );
    assert!(
        commented.contains("hk-panel") && commented.contains("hk-drawer"),
        "a comment's @include must not eat the selectors after it: {commented:?}"
    );

    // Why ONLY `include`: extending the arm to another body-carrying at-rule
    // would eat its prelude, and a prelude can hold real selectors
    // (`@supports selector(.hk-a)`, `@media(.hk-a)`). The existing
    // `walk_classes_keeps_at_rule_prelude_selectors` pin uses the `selector(`
    // spelling and does not catch a mutant that adds `media` to the arm.
    // The `@media` case below does.
    // MUT: braced-arm-extended-media -- adding `starts_with(b"media")` to the
    // arm reds it with the prelude class gone.
    //
    // The `@supports` case is a RECORD, not a tripwire: the trailing-boundary
    // check reads the byte at a fixed offset (`i + 8`), which for the 8-letter
    // `supports` is always its own last `s` -- an ident byte -- so no mutant
    // that merely adds `supports` to the arm can make it fire. It would only
    // gain teeth if the boundary were computed from the matched keyword's
    // length instead of a constant.
    let mut media = std::collections::BTreeSet::new();
    walk_classes(
        "@media( .hk-a ) { .hk-b {} }",
        LexPolicy::new(ClassVocab::Any).strip_at_statements(),
        |name, _| {
            media.insert(name);
        },
    );
    assert!(
        media.contains("hk-a"),
        "a @media prelude's selector must survive: {media:?}"
    );
    let mut supports = std::collections::BTreeSet::new();
    walk_classes(
        "@supports( .hk-a ) { .hk-b {} }",
        LexPolicy::new(ClassVocab::Any).strip_at_statements(),
        |name, _| {
            supports.insert(name);
        },
    );
    assert!(
        supports.contains("hk-a"),
        "a @supports prelude's selector must survive: {supports:?}"
    );

    // Keep (no strip) still mints the phantom -- recorded, not changed: that
    // policy is for self-contained batch-1 sheets, none of which use a braced
    // include, and Keep's contract is "hand me everything that looks dotted".
    let mut keep = std::collections::BTreeSet::new();
    walk_classes(
        "@include mix.mobile { .hk-a {} }",
        LexPolicy::new(ClassVocab::Any),
        |name, _| {
            keep.insert(name);
        },
    );
    assert!(
        keep.contains("mobile"),
        "Keep's contract is unchanged: {keep:?}"
    );
}
