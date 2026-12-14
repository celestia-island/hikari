// focusWantsHint — the one modality answer both Vue tooltip surfaces share
// (the HkTooltip component and the document-level title bridge).
//
// The focus half of a tooltip exists for the keyboard reader who tabbed
// onto a trigger. It used to fire for EVERY focusin, including the
// programmatic kind: HkModal's focusFirst seats the caret on its first
// focusable descendant — a header chip — so merely OPENING a report with
// the mouse popped that chip's tooltip over a window the user had just
// opened (2026-12-14 user report). The platform already answers "did
// this focus come from a keyboard": :focus-visible is false for a
// script-seated caret that follows a POINTER gesture and true for a Tab —
// and, by the selectors spec's own heuristic, still true for a caret a
// script moves after a KEYBOARD interaction. That last case is wanted: a
// window opened by keyboard keeps the hint for the control it focuses.
// Engines without the pseudo-class keep the legacy behaviour (the throw
// is the feature probe), and a non-Element target (a synthetic
// FocusEvent from a host shim) has no visibility state to consult and
// keeps it too.

export function focusWantsHint(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return true;
  try {
    return target.matches(":focus-visible");
  } catch {
    return true;
  }
}
