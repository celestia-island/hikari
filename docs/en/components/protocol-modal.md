---
title: ProtocolModal
icon: scroll-text
component:
  layer: layer2
  group: dialogs
  order: 80
  vue: HkProtocolModal
  rust: ProtocolModal
---

# ProtocolModal

`HkProtocolModal` is the terms / EULA / privacy modal: a markdown body you must read, with a Decline and an Accept verb at the bottom. It is a thin composition over [Modal](./modal.md) — the frame, the backdrop and the dismissal paths belong to the modal — and its own contract is about what "accepting" means for a surface whose body is a document.

- Reach for it when the user has to agree to something before continuing: a first-run licence, a data-processing notice, a re-consent after a policy change.
- Reach for [ConfirmDialog](./confirm-dialog.md) when the question is one sentence and no reading is required; a protocol whose text is a paragraph belongs there, not here.
- The body is always markdown (`content`), never a slot: the two implementations render it with different renderers, and that difference is documented below rather than hidden.

## Import

```tsx
import { HkProtocolModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProtocolModal, ProtocolModalAction, ProtocolModalVerb
use hikari_components::prelude::*; // ProtocolModalProps, rsx!, VNode, EventHandler
```

The Rust form is a plain function, `ProtocolModal(ProtocolModalProps { … })`. Inside `rsx!` every prop may be omitted; with `open: false` (the default) it renders nothing at all.

## Controlled open, and the three footer verbs

`modelValue` (Rust: `open`) is the caller's state. Closing the frame — the ✕, a backdrop press, Escape — only emits `update:modelValue` with `false`; whether that counts as a decline is the caller's decision, which is exactly the point of a protocol: a close is not a refusal.

Accept and decline are separate emits (`accept` / `decline`, Rust `on_accept` / `on_decline`), and **the component does not close itself after either one** — the caller decides what accepting means (record consent, then close; record a decline, then close with a different outcome). The prominent Rust helpers are pure functions over the same rule: `protocol_modal_actions(content, accept_label, decline_label)` returns the three verbs in Vue's order and with Vue's enabled flags, and `protocol_modal_can_accept(content)` is the gate.

The footer order is Copy, Decline, Accept, with voices secondary, secondary, primary. The order and the disabled flags are not cosmetic: Copy and Accept are both gated on a non-empty `content`, so a modal whose document failed to load cannot be accepted — and an empty string is the only value that gates, whitespace is content.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";

const terms = `## Data processing

We process the workspace name and the e-mail address of each member.

- **Storage** — in the region you picked at sign-up.
- **Retention** — deleted projects are purged after 30 days.

You can revoke this consent at any time in the workspace settings.`;

export default () => (
  <HkProtocolModal
    modelValue
    title="Data processing agreement"
    content={terms}
    acceptLabel="Accept"
    declineLabel="Decline"
    onUpdate:modelValue={() => {}}
    onAccept={() => {}}
    onDecline={() => {}}
  />
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Data processing agreement".to_string()),
        content: "## Data processing\n\nWe process the workspace name and the e-mail address of each member.\n\n- **Storage** — in the region you picked at sign-up.\n- **Retention** — deleted projects are purged after 30 days.".to_string(),
        accept_label: Some("Accept".to_string()),
        decline_label: Some("Decline".to_string()),
    }
}
```

Both cards paint the open document: the 48rem frame, the title row with its ✕, the rendered markdown, and the three verbs. The TSX card's verbs emit and do not close; the Rust card's verbs are wired the same way, but a snapshot runs no handler.

## Width, the one-scrollbar rule, and narrow screens

`width` takes a preset (`xs` … `xl`) or any CSS `max-width` value, and defaults to `48rem` — wider than a form dialog because the body is prose at a readable measure. `[D]` The Vue form types the prop as `ModalWidth` (the named presets); any other CSS length works at runtime, but the Rust form takes a plain `String` and the difference is type-checking strictness, not behaviour.

There is exactly one scrollbar per window: the body grows with its content and the [Modal](./modal.md) body scroller is the only scroller. The old `bodyHeight` prop — a height-capped scroll region nested inside the modal's own scroller, i.e. the double-scroll this library exists to remove — was retired as dead API; no consumer in the family ever passed it. The `.s-protocol-modal` wrapper is a shell hook class, not a painted surface: everything visual comes from the modal's own sheet.

On phones the modal docks as a bottom sheet, and the same single scroller follows it; the prose reflows to the sheet width, and the footer band stays pinned under the body.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Read the notice</button>
    <HkProtocolModal
      modelValue={open.value}
      title="Privacy notice"
      width="36rem"
      content={"# Privacy\n\nWe keep the smallest set of records that lets the product work."}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onAccept={() => {}}
      onDecline={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Privacy notice".to_string()),
        width: "36rem".to_string(),
        content: "# Privacy\n\nWe keep the smallest set of records that lets the product work.".to_string(),
    }
}
```

The TSX card opens a real, narrower window with a one-paragraph protocol; the Rust card declares the same 36rem frame in its open state. With a single paragraph there is no scrollbar to speak of — the one-scrollbar rule only becomes visible when the document is long, which is the next section.

## Markdown, the copy verb and the two renderers

**The renderers differ.** Vue renders through `HMarkdownRenderer` (a `marked` pipeline, sanitized with DOMPurify in the browser). The Rust mirror renders through its own `MarkdownRenderer`, a single deterministic renderer that escapes the source and never injects raw host HTML. The wrapper class is byte-identical, so the two cards look the same for ordinary headings, lists, emphasis and quotes — but they are not the same engine, and a protocol that relies on raw HTML will render differently.

**The copy verb is the host's on the Rust side.** Vue's Copy runs the clipboard service with a toast; wasip2 has no clipboard and this release has no toast host, so the Rust mirror reports the press through `on_copy` and the host performs the copy (and any confirmation). The button is still gated on content, so it is never live with nothing to copy.

**[D]** The Rust form renders its verbs through the modal's `footer` slot rather than its `footer_actions` list. The mirror's `ModalAction` does carry an `on_click`, but it is `EventHandler<()>` — a unit payload — while these three verbs need the content gate and the verb identity inside the handler; the slot lets each button be built with both, so the DOM is the same `.hk-modal-footer` band with the same three small buttons in the same order, and every handler is live.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open agreement</button>
    <HkProtocolModal
      modelValue={open.value}
      content={""}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onAccept={() => {}}
      onDecline={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Agreement".to_string()),
        content: String::new(),
    }
}
```

Both cards show the **empty** protocol: `content` is `""` on both sides, so Copy and Accept carry the native `disabled` attribute and only Decline is live. The titles are the two fallbacks: the TSX card omits `title` and gets the localized "Agreement", the Rust card passes it explicitly. This is the state a page lands in when its document fetch fails — and it is why the gate matters: a user can always decline an empty protocol, and never accept one.

## Interaction

The interactive example keeps the open flag in a `ref` and treats Accept as a decision the page owns: accepting records consent and then closes, declining records the refusal and then closes. The component itself never writes `modelValue` after a verb. The Rust side of this card is the declarative shape above; a snapshot has no handler to run.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const decision = ref("No answer yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Review terms</button>
    <span>{decision.value}</span>
    <HkProtocolModal
      modelValue={open.value}
      title="Terms of service"
      content={"## Short version\n\nUse the service kindly, and keep your key to yourself."}
      onUpdate:modelValue={(value: boolean) => { open.value = value; decision.value = value ? decision.value : "Closed without a decision."; }}
      onAccept={() => { open.value = false; decision.value = "Accepted."; }}
      onDecline={() => { open.value = false; decision.value = "Declined."; }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `title` | `String` | `undefined` | — |
| `content` | `String` | `""` | — |
| `acceptLabel` | `String` | `undefined` | — |
| `declineLabel` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `width` | `String as PropType<ModalWidth>` | `"48rem"` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `boolean` |
| `accept` | — |
| `decline` | — |

### Rust

**Props** — `ProtocolModal`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, default false). |
| `title` | `Option<String>` | `None` | Modal title (Vue: `title`, defaulting to the bundle's "Agreement"). |
| `content` | `String` | `""` | The protocol body as markdown (Vue: `content`, default empty). |
| `accept_label` | `Option<String>` | `None` | Accept button label override (Vue: `acceptLabel`). |
| `decline_label` | `Option<String>` | `None` | Decline button label override (Vue: `declineLabel`). |
| `closable` | `bool` | `true` | Allow dismissing without a decision (✕ / overlay / Esc); Vue default true. |
| `width` | `String` | `"48rem".to_string()` | Modal width — a preset or any CSS max-width (Vue default `"48rem"`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (Vue: `update:modelValue`); the shell only ever requests `false`, and the caller decides whether close means decline. |
| `on_accept` | `Option<EventHandler<()>>` | `None` | The Accept verb (gated on content, like Vue's disabled button). |
| `on_decline` | `Option<EventHandler<()>>` | `None` | The Decline verb (always live). |
| `on_copy` | `Option<EventHandler<()>>` | `None` | The Copy verb — the mirror's stand-in for Vue's clipboard + toast service; the host copies `content` (see the header delta). |

<!-- api:end -->

## Accessibility

- The frame is a [Modal](./modal.md) dialog: `role="dialog"`, `aria-modal="true"`, `aria-label` from the title (the localized "Agreement" when none is passed, and an explicit empty title stays empty — Vue's `??` is nullish).
- The body is ordinary markdown output — headings, lists and emphasis keep their native semantics, so a screen-reader user can skim the document by heading. Keep real headings in the protocol (`##`), not bold paragraphs.
- The verbs are real buttons in the footer band, in reading order. Declining comes before accepting both visually and in tab order; the primary verb is last.
- A disabled Accept is a native `disabled` button: it is announced as unavailable and is not focusable. Since a failed document load is the usual cause, the surrounding page should say that the document failed rather than leave the user guessing at a dead verb.
- The ✕ closes without answering. That is deliberate, and it is the reason the component does not treat a close as a decline.
- Rust follows the same attributes; the focus trap, Escape de-duplication and focus restore come from the modal mirror's `role` / `tabindex` only — a Rust host places and restores focus itself.

## Related components

- [Modal](./modal.md) — the frame, the scroller and the dismissal contract this page builds on.
- [ConfirmDialog](./confirm-dialog.md) — the one-sentence decision, when no document has to be read.
- [MessageBox](./message-box.md) — the imperative twin, for a consent raised from a call site.
- [Drawer](./drawer.md) — the side panel, when the document is a companion to the page rather than a gate.
