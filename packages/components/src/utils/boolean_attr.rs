//! HTML boolean attributes: the one convention both renderers agree on.
//!
//! Vue is the reference side of the dual-render contract. Its SSR renderer
//! (`@vue/server-renderer`'s `ssrRenderDynamicAttr`, keyed by `isBooleanAttr`
//! in `@vue/shared`) writes a native boolean attribute BARE when it is true
//! (`<button disabled>`) and OMITS it when false; the DOM attribute value of
//! a bare boolean attribute is the empty string.
//!
//! `tairitsu-vdom`'s serializer always writes `name="value"` (it has no
//! bare-attribute form), so the Rust mirror writes the SAME DOM value as an
//! empty string — `disabled=""` — and omits the attribute when false.
//! `scripts/surface_parity.py` parses both spellings to the same attribute
//! value, so the comparator stays strict and the two renderers agree.
//!
//! Do NOT pass a raw `bool` for these attributes: `IntoDynamicAttr for bool`
//! writes `disabled="disabled"`, and `IntoAttrValue for bool` writes
//! `"true"` / `"false"` (a present `disabled="false"` still disables the
//! control in HTML). Both spellings differ from Vue's DOM value.
//!
//! The list is the native boolean set hikari emits: `disabled`, `readonly`,
//! `checked`, `selected`, `multiple`, `required`, `autofocus`, `hidden`.
//! `aria-*` are NOT boolean attributes (their values are the enumerated
//! strings `"true"` / `"false"`, so the `marker_attr` helpers keep them),
//! and `contenteditable` is a three-state enumerated attribute — leave both
//! alone.

/// A native HTML boolean attribute: present with the empty value (`disabled=""`)
/// when `flag` is true, absent when it is false.
///
/// Rust-side mirror of Vue's bare-when-true / absent-when-false SSR output
/// (e.g. `HkButton.tsx`'s `disabled={props.disabled || props.loading}`).
pub fn boolean_attr(flag: bool) -> Option<&'static str> {
    if flag { Some("") } else { None }
}
