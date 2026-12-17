//! Source contract for the two style folds of the animation builder.
//!
//! The builder module compiles only for the browser target
//! (`#[cfg(all(feature = "wasm", target_arch = "wasm32", target_os = "unknown"))]`
//! in `lib.rs`), so this host test binary links none of it and a DOM-level
//! test has no code to run here. Both folds are pinned on their source
//! instead -- the pattern `hikari-components`' `test_code_highlight_copy_contract`
//! uses for the same reason.
//!
//! The type system now shares one of these guards: `StyleBuilder` is not
//! `Clone` any more (`src/style/builder.rs`), so the browser-target build
//! reds the dropping form itself -- `builder.clone()` has no method to
//! resolve to (MUT:clone-impl-restored: that build passes again once the
//! impl is back). This host binary links none of that module, so the clone
//! pin in `assert_fold` stays as the source-text shape of the same rule,
//! the one shape readable from here.
//!
//! `StyleBuilder::add` consumes the builder and returns the one carrying the
//! property. Before the fix, `AnimationBuilder::apply_internal` and the free
//! `apply_actions` (the per-frame fold behind
//! `start_animation_with_global_manager`) each added every style to a CLONE
//! and dropped the result, so the accumulator stayed empty and the trailing
//! `builder.apply()` landed no style -- for `apply()`, for
//! `apply_with_transition()` (it ends in `self.apply()`) and for every frame
//! of a global-manager animation.

/// The builder source, as the compiler sees it.
const BUILDER: &str = include_str!("../src/builder/animation.rs");
/// The action source, as the compiler sees it.
const ACTION: &str = include_str!("../src/builder/action.rs");

/// `src` with every `//`-to-end-of-line comment cut: a prose mention of a
/// form must not satisfy a code pin (the guard is about CODE, not prose).
fn code(src: &str) -> String {
    src.lines()
        .map(|line| match line.find("//") {
            Some(at) => &line[..at],
            None => line,
        })
        .collect::<Vec<_>>()
        .join("\n")
}

/// Whitespace-free `src`: rustfmt reflows expressions, and a pin keyed to
/// one line shape breaks on formatting rather than on behaviour.
fn compact(src: &str) -> String {
    src.chars().filter(|c| !c.is_whitespace()).collect()
}

/// Offset of the `}` that closes the `{` at `src[0]`, with string and char
/// literals and comments skipped (a brace inside any of them is not a brace).
fn matching_brace(src: &str) -> Option<usize> {
    let b = src.as_bytes();
    let mut depth = 0usize;
    let mut i = 0usize;
    while i < b.len() {
        match b[i] {
            b'/' if b.get(i + 1) == Some(&b'/') => {
                i += src[i..].find('\n').unwrap_or(src.len() - i);
            }
            b'/' if b.get(i + 1) == Some(&b'*') => {
                i += src[i + 2..]
                    .find("*/")
                    .map(|o| o + 4)
                    .unwrap_or(src.len() - i);
            }
            b'"' => {
                i += 1;
                while i < b.len() && b[i] != b'"' {
                    i += if b[i] == b'\\' { 2 } else { 1 };
                }
                i += 1;
            }
            // A char literal (`'x'`, `'\n'`), not a lifetime: the byte past
            // the escape, or two bytes on, is the closing quote.
            b'\''
                if b.get(i + 1)
                    .is_some_and(|c| *c == b'\\' || b.get(i + 2) == Some(&b'\'')) =>
            {
                i += 2;
                while i < b.len() && b[i] != b'\'' {
                    i += 1;
                }
                i += 1;
            }
            b'{' => {
                depth += 1;
                i += 1;
            }
            b'}' => {
                depth -= 1;
                if depth == 0 {
                    return Some(i);
                }
                i += 1;
            }
            _ => i += 1,
        }
    }
    None
}

/// The whole body of `fn <name>(`: from its opening brace to the MATCHING
/// closing brace, so a free function with an inner `for` is read past the
/// loop's own `}`.
fn fn_body<'a>(src: &'a str, name: &str) -> &'a str {
    let head = format!("fn {name}(");
    let start = src
        .find(&head)
        .unwrap_or_else(|| panic!("{head} missing from the source"));
    let open = start + src[start..].find('{').expect("the fn opens a body");
    let close = matching_brace(&src[open..])
        .map(|offset| open + offset)
        .unwrap_or_else(|| panic!("{head} never closes"));
    &src[open..close]
}

/// The four pins every fold has to pass, over `apply` = the fold's
/// whitespace-free, comment-free body: the rebind, no clone-fed path, the
/// accumulator is what gets applied, and exactly one builder exists.
fn assert_fold(apply: &str, fold: &str) {
    // The mutable accumulator is what every style lands on: `add` consumes
    // the builder, so each style REBINDS it.
    // MUT:fold-revert -- restoring the dropping form
    // (`builder.clone().add(*prop, &value_str);`) reds the rebind assertion
    // (the panic ends the test there; the same mutation reds the
    // browser-target build instead -- MUT:fold-revert -- see the clone
    // pin below).
    assert!(
        apply.contains("builder=builder.add(*prop,&value_str);"),
        "the accumulating rebind is missing from {fold}"
    );
    // A second style path adding to a clone drops its style the same way,
    // so a clone of the accumulator is itself the bug shape in this body.
    // MUT:fold-clone-path -- adding `builder.clone().add(..);` beside
    // the rebind reds this guard while the rebind assertion stays green.
    // The browser-target build now reds that text outright: `StyleBuilder`
    // is not `Clone`, so `.clone()` on it is E0599 there. Nothing in this
    // host binary can see that, so the removal of the impl has no test
    // pin -- the type system is its only guard.
    // MUT:clone-impl-restored -- with `impl Clone for StyleBuilder` back in
    // `style/builder.rs` this test stays green; only the browser-target
    // `cargo check` of the dropping form tells the two apart (it reds
    // without the impl and passes with it).
    assert!(
        !apply.contains("builder.clone()"),
        "a style is added to a dropped clone in {fold}"
    );
    // And that accumulator is the builder applied at the end: a rebind
    // feeding a builder nothing applies is the same lost style.
    // MUT:fold-apply-target -- applying a fresh `StyleBuilder::new(..)`
    // instead of `builder` reds this one.
    assert!(
        apply.contains("builder.apply();"),
        "the accumulated builder is not what {fold} applies"
    );
    // Exactly one builder is created here: a second one declared before
    // the apply shadows the accumulator, and the rebind feeds nothing.
    // MUT:fold-shadow -- re-declaring `let builder = StyleBuilder::new(..);`
    // just before `builder.apply()` reds this count while the pins above stay green.
    assert_eq!(
        apply.matches("StyleBuilder::new(").count(),
        1,
        "a second builder shadows the accumulator in {fold}"
    );
}

#[test]
fn apply_internal_rebinds_the_accumulating_builder() {
    assert_fold(
        &compact(&code(fn_body(BUILDER, "apply_internal"))),
        "apply_internal",
    );
}

#[test]
fn apply_with_transition_rides_the_same_fold() {
    let transition = compact(&code(fn_body(BUILDER, "apply_with_transition_internal")));
    // The transition path sets `transition` on each element and then applies
    // the styles through `apply()` -- the fixed fold above. Dropping that
    // call leaves `apply_with_transition()` with a transition property and no
    // style to transition.
    // MUT:transition-fold-detach -- deleting the `self.apply();` call reds
    // this assertion.
    assert!(
        transition.contains("self.apply();"),
        "apply_with_transition_internal no longer applies the styles"
    );
}

#[test]
fn apply_actions_rebinds_the_accumulating_builder() {
    // The per-frame fold: `create_animation_callback` (global_manager.rs)
    // calls it on every frame behind `start_animation_with_global_manager`.
    // Its `builder.apply();` sits after the inner `for` closes, so the
    // apply-target pin is what proves the body was read whole.
    // MUT:apply-actions-body-truncated -- cutting `fn_body` at the loop's own
    // `}` (the first four-space close) drops that pin's text and reds it.
    assert_fold(
        &compact(&code(fn_body(ACTION, "apply_actions"))),
        "apply_actions",
    );
}
