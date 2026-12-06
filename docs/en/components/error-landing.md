---
title: ErrorLanding
icon: octagon-x
component:
  layer: layer3
  group: status-feedback
  order: 90
  vue: HkErrorLanding
  rust: ErrorLanding
---

# ErrorLanding

`HkErrorLanding` is the family's one error card. It draws a tone icon, the wire error code and/or the HTTP status as chips, a headline, a description, an always-open raw-details pane and an actions row — either as a full-viewport page (`variant="page"`, the default) or as an in-flow card that fills the region that captured it (`variant="inline"`).

- Reach for `page` for a standalone error page or a route-level takeover; reach for `inline` when the card lives inside a pane — [ErrorBoundary](./error-boundary.md) is the built-in customer.
- The card is presentation-only and route-agnostic: it never touches a router, so an SPA overlay, a modal and a server-rendered error page can all mount it.
- Everything a host would translate arrives pre-translated (`title`, `description`), and the built-in actions get their words from the host too; the component translates only its own labels.

`ErrorLanding` is the Rust mirror, in the crate's `theme` module.

## Import

```tsx
import { HkErrorLanding, type HErrorTone, type HErrorLandingVariant } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingTone, ErrorLandingVariant};
```

The Rust import has to be named: the crate root's `pub use theme::{ … }` lists the theme API, not this card, so `use hikari_components::*` alone leaves `ErrorLanding` unresolved, and `rsx! { theme::ErrorLanding { … } }` does not parse (an `rsx!` component block takes an identifier, not a path). Both were checked against the gate. Like its sibling, the mirror takes a props struct, so a fence renders it as `{ErrorLanding(ErrorLandingProps { … })}`.

## Page and inline, and the standing details frame

`variant` is `"page"` (a full-viewport backdrop — for standalone error pages and overlays) or `"inline"` (no backdrop; the card fills its host region's height instead of the viewport, so the same card centres inside whatever pane captured it).

`fill` is only meaningful on `inline`, and the component enforces that: the `is-fill` class is added when `fill` is true **and** the variant is inline, mirroring Vue's compound test. Fill re-seats the card as the shrinking region of a definite-height flex pane: it grows into the remaining space and compresses its details frame to a floor, so a card taller than its pane never pushes the page into a scroll. The host has to hold up its side of that bargain by laying the card out as a flex child with a definite height.

The details pane never breathes with its content: it is a **fixed standing frame** (the larger of 9rem and about 20vh), and folding or unfolding a JSON node only changes what renders inside it. A long stack scrolls inside the frame instead of stretching the card. This is a deliberate reversion — a content-hugging frame made the whole error card jump between fold states on mobile.

```hikari tsx
import { HkErrorLanding } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid #ccc", borderRadius: "8px" }}>
    <HkErrorLanding
      variant="inline"
      title="This page could not be loaded"
      description="The route answered with a malformed payload. Nothing was changed on your side."
      code="invalid_payload"
      status={422}
      copyText={"invalid_payload\n\nThe route answered with a malformed payload."}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingVariant};
rsx! {
    div { style: "height:420px;overflow:hidden;border:1px solid #ccc;border-radius:8px",
        {ErrorLanding(ErrorLandingProps {
            variant: ErrorLandingVariant::Inline,
            title: "This page could not be loaded".to_string(),
            description: "The route answered with a malformed payload. Nothing was changed on your side.".to_string(),
            code: "invalid_payload".to_string(),
            status: Some(422),
            copy_text: "invalid_payload\n\nThe route answered with a malformed payload.".to_string(),
            ..Default::default()
        })}
    }
}
```

The `page` variant is boxed here on purpose: it owns the full viewport, and an unboxed instance in a document stage would paint over the whole page.

## Tones, chips and the copy action

`tone` is `"error"` (the default), `"warning"` or `"info"`. It drives the icon (`TriangleAlert` for error and warning, `Info` for info), the `is-{tone}` root class and — the part that is easy to miss — the **badge variant of the code chip**, so the chip, the icon and the card wash always speak the same severity.

`code` renders as a mono `sm` badge carrying the landing's own `__code` class; `status` renders as a mono muted badge reading `HTTP {status}`. Either can be absent; when both are absent there is no meta row at all. An empty `code` string counts as absent — the chip is omitted, never rendered empty.

The built-in copy action is the design's standard: pass `copyText` (the full error information the host wants on the clipboard) and the card seats a "Copy error details" button as the **first** action, left of whatever the `actions` slot renders. An empty `copyText` disables it. Vue runs the shared clipboard-with-toast path, and the button's text never flips to "Copied" — the toast is the only feedback. `copyLabel` overrides the wording.

`[D]` The Rust mirror has no clipboard: the button fires `on_copy`, the host performs the write and owns all feedback, and the label and glyph stay constant because there is no copied state to mirror.

```hikari tsx
import { HkErrorLanding } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={stack}>
    <div style={{ height: "260px", overflow: "hidden" }}>
      <HkErrorLanding variant="inline" tone="info" title="Signed out" description="Your session ended in another tab." code="session_ended" />
    </div>
    <div style={{ height: "260px", overflow: "hidden" }}>
      <HkErrorLanding variant="inline" tone="warning" title="Quota almost spent" description="This workspace has used 92% of its monthly quota." status={429} copyText="HTTP 429 quota" />
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingTone, ErrorLandingVariant};
rsx! {
    div { style: "display:grid;gap:16px",
        div { style: "height:260px;overflow:hidden",
            {ErrorLanding(ErrorLandingProps {
                variant: ErrorLandingVariant::Inline,
                tone: ErrorLandingTone::Info,
                title: "Signed out".to_string(),
                description: "Your session ended in another tab.".to_string(),
                code: "session_ended".to_string(),
                ..Default::default()
            })}
        }
        div { style: "height:260px;overflow:hidden",
            {ErrorLanding(ErrorLandingProps {
                variant: ErrorLandingVariant::Inline,
                tone: ErrorLandingTone::Warning,
                title: "Quota almost spent".to_string(),
                description: "This workspace has used 92% of its monthly quota.".to_string(),
                status: Some(429),
                copy_text: "HTTP 429 quota".to_string(),
                ..Default::default()
            })}
        }
    }
}
```

## Details, actions and the labelling contract

The default slot **is** the raw-details pane: when a host provides it, the card renders the standing frame with a "Raw error details" label above the slot content. Without the slot there is no details block at all. Hosts typically render a [JsonTree](./json-tree.md) there.

The `actions` slot renders after the built-in copy button, inside a row that is `aria-live="polite"`. The row appears when the slot exists **or** `copyText` is non-empty, so a copy-only card still gets its row. The `brand` slot renders at the very top of the card, above the icon, with no wrapper of its own.

Three labels are the component's own and are translated from the bundle: the default headline ("Something went wrong" when `title` is empty — a truthiness test, so `title: ""` falls back), the details label, and the copy button's label. Everything else — including `description` — is taken as written.

`[D]` Two mirror differences are worth knowing before styling: the packed icon set has no lucide `Braces` or `Copy` glyph, so the details label rides `MdiIcon::Code` and the copy button `MdiIcon::ContentCopy`; and the overlay scrollbar the Vue card attaches to the details pane on both axes has no Rust counterpart — the pane still scrolls (`overflow: auto` from the sheet), only the painted thumb is absent.

```hikari tsx
import { HkErrorLanding, HkButton, HkJsonTree } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden" }}>
    <HkErrorLanding
      variant="inline"
      title="The export failed"
      description="Two of nine pages could not be rendered."
      code="partial_export"
      copyText={"partial_export\n\nTwo of nine pages could not be rendered.\n\npage 3: timeout\npage 7: malformed table"}
      v-slots={{
        default: () => (
          <HkJsonTree
            ariaLabel="export error details"
            value={{ code: "partial_export", pages: [3, 7] }}
          />
        ),
        actions: () => <HkButton size="sm" variant="secondary">Retry export</HkButton>,
      }}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingVariant};
rsx! {
    div { style: "height:420px;overflow:hidden",
        {ErrorLanding(ErrorLandingProps {
            variant: ErrorLandingVariant::Inline,
            title: "The export failed".to_string(),
            description: "Two of nine pages could not be rendered.".to_string(),
            code: "partial_export".to_string(),
            copy_text: "partial_export\n\nTwo of nine pages could not be rendered.".to_string(),
            children: Some(rsx! {
                JsonTree {
                    aria_label: Some("export error details".to_string()),
                }
            }),
            actions: Some(rsx! {
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Retry export" }
            }),
            ..Default::default()
        })}
    }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `description` | `String` | `""` | — |
| `code` | `String` | `""` | — |
| `status` | `Number` | `undefined` | — |
| `copyText` | `String` | `""` | — |
| `copyLabel` | `String` | `""` | — |
| `tone` | `String as PropType<HErrorTone>` | `"error"` | — |
| `variant` | `String as PropType<HErrorLandingVariant>` | `"page"` | — |
| `fill` | `Boolean` | `false` | — |

### Rust

**Props** — `ErrorLanding`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Pre-translated headline; empty falls back to the bundle default. |
| `description` | `String` | `""` | Pre-translated secondary text; newlines render as line breaks (the sheet's `white-space: pre-line`). |
| `code` | `String` | `""` | Wire error code chip (e.g. `unknown_provider`); empty omits the chip. |
| `status` | `Option<i32>` | `None` | HTTP status chip (e.g. 400); `None` omits the chip. |
| `copy_text` | `String` | `""` | Full error info the built-in copy action hands to the host (empty disables the action). |
| `copy_label` | `String` | `""` | Wording override for the built-in copy button; empty uses the bundle. |
| `tone` | `ErrorLandingTone` | `ErrorLandingTone::Error` | Visual severity (Vue default `error`). |
| `variant` | `ErrorLandingVariant` | `ErrorLandingVariant::Page` | Layout variant (Vue default `page`). |
| `fill` | `bool` | `false` | Fill seating — grow into a definite-height flex pane and let the details frame compress (inline variant only, like Vue). |
| `brand` | `Option<Element>` | `None` | Brand slot content, rendered at the card's top edge. |
| `children` | `Option<Element>` | `None` | The raw-details slot (Vue: the default slot — hosts render a JSON tree there). |
| `actions` | `Option<Element>` | `None` | Host action buttons, seated AFTER the built-in copy action. |
| `on_copy` | `Option<EventHandler<()>>` | `None` | The built-in copy verb — the host performs the actual clipboard write AND owns all copy feedback (see the header deltas). |

<!-- api:end -->

## Accessibility

- The headline is an `h1`. The `inline` variant is the one that usually ends up nested inside a page that already has an `h1`, and there it adds a second top-level heading — check the outline when the card sits inside a pane.
- The tone icon is inside a `div` carrying `aria-hidden="true"`, so the severity is carried by the `is-{tone}` class and the chip colour, not by a label — a screen-reader user hears the code text, not "error".
- The code and status chips are badges, i.e. text; the mono `data-mono` attribute is presentation. There is no `aria-live` on them, so a status change on an already-mounted card is not announced.
- The actions row is `aria-live="polite"`, which is what makes a copy confirmation or a newly added action announced. Note that the copy button's own label never changes; the announcement, if any, is the host's toast.
- A `description` written with newlines is rendered by the sheet with `white-space: pre-line`, so a multi-line diagnostic keeps its line breaks on screen; assistive technology still reads it as one text block.
- The details pane is a fixed-height scroll region with no `tabindex`: a keyboard user reaches its content only through the content's own focusable elements, and a mouse-free user cannot scroll a stack that has none. The label above it is `aria-hidden`, so the pane itself has no announced name.
- Vue attaches the family overlay scrollbar to the pane on both axes. The Rust card scrolls with no painted thumb: the pane's keyboard and screen-reader behaviour is the same, only the visible affordance is missing.

## Related components

- [ErrorBoundary](./error-boundary.md) — the inline crash guard that renders this card in its inline variant.
- [ErrorReportingOverlay](./error-reporting-overlay.md) — the whole-viewport takeover built on this card.
- [JsonTree](./json-tree.md) — the usual content of the raw-details pane.
- [Badge](./badge.md) — the chip the code and status are rendered as.
