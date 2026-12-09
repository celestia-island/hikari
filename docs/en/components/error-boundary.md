---
title: ErrorBoundary
icon: shield-alert
component:
  layer: layer3
  group: status-feedback
  order: 80
  vue: HkErrorBoundary
  rust: ErrorBoundary
---

# ErrorBoundary

`HkErrorBoundary` is the inline crash guard: it wraps a subtree, captures whatever a descendant throws during render or a lifecycle hook, stops the error from propagating further, and swaps the subtree for the shared error landing — the same card the full-page takeovers use, in its `inline` variant — with a tone icon, the error name as a chip, the message, the raw name / message / stack in a fixed-height details pane and a retry button.

`ErrorBoundary` is the Rust mirror. It is **not** a catcher: the Rust form is a controlled error slot, because the framework has no error-capture hook.

- Reach for it around any subtree that can fail independently — a settings pane, a data panel, a third-party widget — so one crash costs one region instead of the page.
- For the whole page, the page-level sibling is [ErrorLanding](./error-landing.md) in its `page` variant; for errors nothing caught at all, mount `createErrorReporting` and let [ErrorReportingOverlay](./error-reporting-overlay.md) take over.
- The boundary renders the landing, it does not render a bespoke fallback: the family look is one design, and a host that wants a different card passes `fallback`.

## Import

```tsx
import { HkErrorBoundary } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{BoundaryError, error_boundary_capture};
```

The Rust import is deliberately long. `ErrorBoundary` is declared in `theme/error_boundary.rs` and the crate root's own `pub use theme::{ … }` re-export lists the theme **API** (`ThemeProvider`, the palettes, the registry) and not this component, so neither `use hikari_components::*` nor a bare `ErrorBoundary { … }` brings it in. Two spellings were tried against the gate and fail:

- a bare `ErrorBoundary { … }` over the example wrapper's globs — `error[E0425]: cannot find function, tuple struct or tuple variant `ErrorBoundary` in this scope`;
- `rsx! { hikari_components::theme::ErrorBoundary { … } }` — `error: unexpected token` under the component name (an `rsx!` component block accepts an identifier, not a path).

A block-level `use hikari_components::theme::ErrorBoundary;` before the `rsx!` is what works, and it is what every fence on this page does. The function takes its props struct, so a fence names `ErrorBoundaryProps` too — it is in the prelude, and the examples import it beside the function so the fence reads the same regardless of what the wrapper globs.

Unlike a component tag, the mirror takes a props struct as its argument, so every Rust fence on this page renders it as a child expression — `{ErrorBoundary(ErrorBoundaryProps { … })}` — rather than as a `ErrorBoundary { … }` block. The braced expression form compiles and paints the card (verified against the gate; the same shape `status_bar.rs` and `admin_table_page.rs` use in-tree).

## The capture model: Vue captures, Rust receives

In Vue the boundary owns the capture. `onErrorCaptured` intercepts a descendant's render error, logs it under `[ErrorBoundary:<name>]`, keeps it in a local ref and returns `false` to stop propagation. While the ref is non-null the component renders the fallback (or the built-in landing) instead of the slot; `retry()` clears the ref and the slot renders again.

`[D]` The Rust form turns the boundary into a **controlled error slot**: the host captures, stringifies and injects the error through `error`, and `error: None` renders the children verbatim — the exact equivalent of Vue's "no error captured" arm. `on_retry` is the retry verb: Vue's `retry()` cleared the local ref, here the host clears `error` back to `None` when the callback fires. The `console.error` breadcrumb is host-side too; the mirror renders, it does not log.

`BoundaryError { name, message, stack }` is the captured shape, and `error_boundary_capture(name, message, stack)` is Vue's normalisation: an empty `name` becomes `"Error"`, which is what a non-`Error` throw arrives with.

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";

const Boom = () => {
  throw new Error("The settings pane could not load its schema.");
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkErrorBoundary name="settings" errorTitle="Settings unavailable">
      <Boom />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{error_boundary_capture, ErrorBoundaryProps};
let err = error_boundary_capture("Error", "The settings pane could not load its schema.", "");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "settings".to_string(),
            error: Some(err),
            error_title: "Settings unavailable".to_string(),
            ..Default::default()
        })}
    }
}
```

The TSX card throws during render, gets caught by the boundary and shows the inline landing; the Rust card shows the same card from an error the host supplied. That is the whole difference between the two sides in one picture.

## What the fallback contains

With no `fallback` prop the built-in landing is [ErrorLanding](./error-landing.md) in `inline` mode, fed as follows:

- `title` — `errorTitle`, or the translated default "Something went wrong";
- `description` — the error's `message`;
- `code` — the error's `name`, rendered as the tone-matched chip;
- `copyText` — the formatted error, `Name: message` plus a blank line and the stack when there is one, handed to the landing's built-in copy action (whose label `copyErrorLabel` can override);
- the details slot — a [JsonTree](./json-tree.md) of `{ name, message, stack?, boundary? }`, where `boundary` appears only when the boundary has a name other than `"unknown"`;
- the actions row — a single `Retry` button whose label `retryLabel` can override.

`[D]` The retry button's glyph is `MdiIcon::Loading`, the packed lucide `loader-circle` mark — the pinned release carries no `RefreshCw`. And the landing's copy action has no clipboard in this runtime: it fires `on_copy`, and a Rust host performs the write and owns the feedback.

`fallback` replaces the whole card. In Vue it is a function of `(formattedError, retry)` — the retry closure is handed in, so the host's card can retry without touching the boundary. `[D]` In Rust it takes the formatted error only: `Option<Rc<dyn Fn(&str) -> Element>>`, with the retry verb host-owned like the capture itself.

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";

const Boom = () => {
  throw new TypeError("rows.filter is not a function");
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkErrorBoundary
      name="member-list"
      retryLabel="Reload the list"
      copyErrorLabel="Copy the report"
      fallback={(formatted: string, retry: () => void) => (
        <div style={{ display: "grid", gap: "8px", padding: "12px", border: "1px solid #ccc", borderRadius: "8px" }}>
          <strong>The member list crashed.</strong>
          <code style={{ whiteSpace: "pre-wrap" }}>{formatted}</code>
          <button type="button" onClick={retry}>Try the list again</button>
        </div>
      )}
    >
      <Boom />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use std::rc::Rc;
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{
    error_boundary_capture, ErrorBoundaryProps, ErrorLanding, ErrorLandingProps, ErrorLandingVariant,
};
let err = error_boundary_capture("TypeError", "rows.filter is not a function", "");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "member-list".to_string(),
            error: Some(err),
            fallback: Some(Rc::new(|_formatted: &str| {
                ErrorLanding(ErrorLandingProps {
                    variant: ErrorLandingVariant::Inline,
                    title: "The member list crashed.".to_string(),
                    ..Default::default()
                })
            })),
            ..Default::default()
        })}
    }
}
```

The two fallbacks are deliberately different shapes: Vue's receives the formatted text and the retry closure, Rust's receives the text and builds the card itself. Neither is a mirror defect — the closure type is different on purpose.

## Health, recovery and the details record

While the boundary is healthy it renders the default slot verbatim — no wrapper, no placeholder, no extra `div`. That matters for CSS: a boundary dropped between a flex parent and its children changes nothing in the layout until it fails.

Recovery is caller-owned in both languages, but the mechanism differs. In Vue `retry()` is internal, and the built-in button calls it directly; a host `fallback` receives it as the second argument. In Rust nothing inside the component knows the error, so the built-in Retry button only calls `on_retry`, and the host has to reset its own signal. Reactivity is the host's: a boundary that keeps rendering `error: Some(…)` keeps rendering the card.

The details record is pure and testable — `name` and `message` always, `stack` only when present, `boundary` only when the name is not `"unknown"`. That last rule is why the default name leaves the key out entirely instead of writing `"boundary": "unknown"`.

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";
import { ref } from "vue";

const failing = ref(true);

const Flaky = () => {
  if (failing.value) throw new Error("Transient failure");
  return <p>The pane rendered after a retry.</p>;
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { failing.value = !failing.value; }}>
      {failing.value ? "Break it again" : "Retry state"}
    </button>
    <HkErrorBoundary name="flaky-pane">
      <Flaky />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{error_boundary_capture, ErrorBoundaryProps};
let healthy = use_signal(|| false);
let retry = healthy.clone();
let err = error_boundary_capture("Error", "Transient failure", "at Flaky (pane.tsx:12:9)");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "flaky-pane".to_string(),
            error: if healthy.read() { None } else { Some(err) },
            on_retry: Some(event_handler(move |()| retry.set(true))),
            children: rsx! { p { "The pane rendered after a retry." } },
            ..Default::default()
        })}
    }
}
```

The Rust card renders the healthy branch (the snapshot is generated with `healthy` false), which is the same "slot verbatim" arm Vue takes once `retry()` has cleared its ref.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `name` | `String` | `"unknown"` | — |
| `fallback` | `Function as PropType<(err: string, retry: () => void) => VNode>` | `undefined` | — |
| `errorTitle` | `String` | `""` | — |
| `copyErrorLabel` | `String` | `""` | — |
| `retryLabel` | `String` | `""` | — |

### Rust

**Props** — `ErrorBoundary`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `String` | `"unknown".to_string()` | Boundary identity, reported as `boundary` in the details record (Vue default `"unknown"`, which omits the key). |
| `error` | `Option<BoundaryError>` | `None` | The host-captured error (see the header). |
| `error_title` | `String` | `String::new()` | Headline override for the built-in landing (Vue: `errorTitle`; empty falls back to the landing's own default title). |
| `copy_error_label` | `String` | `String::new()` | Wording override for the landing's built-in copy action (Vue: `copyErrorLabel`). |
| `retry_label` | `String` | `String::new()` | Retry button label override (Vue: `retryLabel`). |
| `fallback` | `Option<Rc<dyn Fn(&str) -> Element>>` | `None` | Host fallback renderer, fed the formatted error (Vue: `fallback(err, retry)` — the retry closure is host-owned here, see the header). |
| `children` | `Element` | `VNode::default()` | The guarded subtree (Vue: the default slot). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | The retry verb — the host clears `error` when it fires. |

<!-- api:end -->

## Accessibility

- The fallback is content, not a dialog: the landing's `inline` variant has no overlay, no focus trap and no `role="alert"`. Nothing announces the crash — a screen-reader user discovers it by reading the region again. A host that must announce it should wrap the boundary in a polite live region.
- The tone icon is decorative (`aria-hidden`), and the error name chip renders as text, so the technical name is read once.
- The details pane's label ("Raw error details") is itself `aria-hidden`; the tree inside it supplies the structure. The pane is fixed-height and scrolls, so a long stack is reachable but takes scrolling inside the card rather than in the page.
- The Retry button is an ordinary button with a real label, reachable in reading order after the message. Nothing is focused on failure — the crash does not move focus anywhere, so a keyboard user stays wherever they were, which may be a control that no longer exists.
- In Rust the whole subtree is simply absent while `error` is `Some`: the children are not rendered and not hidden, so nothing from the crashed tree stays in the accessibility tree.
- The `boundary` key in the details record is the only way a report says where the crash happened; a boundary left at its default name produces a record with no location at all.

## Related components

- [ErrorLanding](./error-landing.md) — the card the boundary renders, in its inline variant.
- [ErrorReportingOverlay](./error-reporting-overlay.md) — the same landing as a whole-viewport takeover for errors nothing caught.
- [JsonTree](./json-tree.md) — the viewer inside the raw-details pane.
