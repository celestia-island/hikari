//! Source contract for `AnimationBuilder`'s style fold.
//!
//! The builder module compiles only for the browser target
//! (`#[cfg(all(feature = "wasm", target_arch = "wasm32", target_os = "unknown"))]`
//! in `lib.rs`), so this host test binary links none of it and a DOM-level
//! test has no code to run here. The fold is pinned on its source instead --
//! the pattern `hikari-components`' `test_code_highlight_copy_contract` uses
//! for the same reason.
//!
//! `StyleBuilder::add` consumes the builder and returns the one carrying the
//! property. Before the fix, the loop in `apply_internal` added each style to
//! a CLONE and dropped the result, so the accumulator stayed empty and the
//! trailing `builder.apply()` landed no style from `add_style`,
//! `add_style_dynamic` or `add_stateful_style` -- for `apply()` and for
//! `apply_with_transition()`, which ends in `self.apply()`.

/// The builder source, as the compiler sees it.
const BUILDER: &str = include_str!("../src/builder/animation.rs");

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

/// The body of the impl-level `fn <name>(`: from its opening brace up to the
/// first line that is exactly the four-space closing brace.
fn fn_body<'a>(src: &'a str, name: &str) -> &'a str {
    let head = format!("fn {name}(");
    let start = src
        .find(&head)
        .unwrap_or_else(|| panic!("{head} missing from the builder source"));
    let open = start + src[start..].find('{').expect("the fn opens a body");
    let end = src[open..]
        .find("\n    }\n")
        .map(|offset| open + offset)
        .unwrap_or_else(|| panic!("{head} never closes at impl level"));
    &src[open..end]
}

#[test]
fn apply_internal_rebinds_the_accumulating_builder() {
    let apply = compact(&code(fn_body(BUILDER, "apply_internal")));
    // The mutable accumulator is what every style lands on: `add` consumes
    // the builder, so each style REBINDS it.
    // MUT:apply-fold-revert -- restoring the dropping form
    // (`builder.clone().add(*prop, &value_str);`) reds the rebind assertion
    // below (the panic ends the test there).
    assert!(
        apply.contains("builder=builder.add(*prop,&value_str);"),
        "the accumulating rebind is missing from apply_internal"
    );
    // A second style path adding to a clone drops its style the same way,
    // so a clone of the accumulator is itself the bug shape in this body.
    // MUT:apply-fold-clone-path -- adding `builder.clone().add(..);` beside
    // the rebind reds this guard while the rebind assertion stays green.
    assert!(
        !apply.contains("builder.clone()"),
        "a style is added to a dropped clone in apply_internal"
    );
    // And that accumulator is the builder applied at the end: a rebind
    // feeding a builder nothing applies is the same lost style.
    // MUT:apply-fold-apply-target -- applying a fresh
    // `StyleBuilder::new(&element)` instead of `builder` reds this one.
    assert!(
        apply.contains("builder.apply();"),
        "the accumulated builder is not what apply_internal applies"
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
