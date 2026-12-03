---
title: Label
icon: type-outline
component:
  layer: layer1
  group: typography
  order: 50
  vue: HkLabel
  rust: Label
---

# Label

`HkLabel` is the unified label/text shell: one `span.hk-label.hk-label-{size}` that every control which shows a label position draws its words into — checkbox rows, radio rows, switch rows, and the agreement line under a sign-in form. Plain text goes through `text`; anything richer (a link inside an agreement, an icon, mixed emphasis) goes through the default slot. Both land in the same shell, so a plain "Remember login" and an agreement with a clickable link read with the same font, size and colour.

- A caption *above a field* is the field's own `label` prop — see [HkInput](./input.md); `HkLabel` is the text of a control that already has its box.
- A label that names a whole panel's content is a heading, not this shell.
- A dismissal chip is [Tag](./tag.md); the shell carries no close affordance.

## Import

```tsx
import { HkLabel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Label, LabelSize
use hikari_components::prelude::*; // rsx!, VNode, empty_vnode
```

The Rust form is a plain function, `Label(LabelProps { … })`. Like the Vue form it renders nothing at all when it has neither `text` nor slot content, and the slot wins over `text` when both are present.

Both forms sit in the crate root and the prelude, so the examples compile with the library's own glob imports and no extra import line.

## Sizes

Three steps, carried by `hk-label-sm` / `hk-label-md` / `hk-label-lg`: `sm` is the sheet's extra-small step, `md` (the default) the base step and `lg` the medium step. Size changes the font size only — the line height and the ink stay from the base rule, so a row of mixed sizes on one line keeps a common baseline.

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkLabel text="Small label" size="sm" />
    <HkLabel text="Medium label" />
    <HkLabel text="Large label" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px",
        Label { text: Some("Small label".to_string()),
            size: LabelSize::Sm
        }
        Label { text: Some("Medium label".to_string()) }
        Label { text: Some("Large label".to_string()),
            size: LabelSize::Lg
        }
    }
}
```

## Text or slot

`text` is the plain-text path: it is escaped and written inside the shell, so a translation string or a user name can go in without a markup parse. The default slot is the rich path: links, icons, several runs with different emphasis — the shell keeps its typography either way, which is the whole point of having one label component.

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkLabel text="Remember login" />
    <HkLabel>
      I have read and agree to the <a href="#terms">User Agreement</a>
    </HkLabel>
    <HkLabel size="md">
      Prices include tax. <strong>Final amount</strong> is shown at checkout.
    </HkLabel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Label { text: Some("Remember login".to_string()) }
        Label {
            "I have read and agree to the "
            a { href: "#terms", "User Agreement" }
        }
        Label { size: LabelSize::Sm,
            "Prices include tax. "
            strong { "Final amount" }
            " is shown at checkout."
        }
    }
}
```

The link in the second block is the one sanctioned rich element: the sheet colours anchors with the primary accent and underlines them on hover and focus, so an agreement link is visibly interactive without host CSS. In Rust, a block with only a slot and no `text` passes `empty_vnode()`-style emptiness through the same "neither present" check — the shell renders when there is content.

## Empty state

With neither `text` nor slot content the component renders **nothing**: Vue returns `null` from its render function and the Rust mirror returns an empty vnode. That is deliberate — a label slot conditionally filled by a parent (`v-if`-style) leaves no empty box behind, no stray margin, and no anonymous `<span>` for a layout to count.

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkLabel text="Visible" />
    <HkLabel />
    <HkLabel text="" />
    <HkLabel size="sm" />
    <span>kept on one line</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center",
        Label { text: Some("Visible".to_string()) }
        Label {}
        Label { text: Some(String::new()) }
        Label { size: LabelSize::Sm }
        span { "kept on one line" }
    }
}
```

An empty string counts as absent on both sides (Vue tests `!!props.text`, the mirror tests `!text.is_empty()`), so `text=""` and no `text` at all behave the same.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `text` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

### Rust

**Props** — `Label`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` | `Option<String>` | `None` | Plain-text label; rendered as-is (escaped) inside the shell. |
| `size` | `LabelSize` | `LabelSize::Md` | — |
| `children` | `Element` | `(empty)` | Rich content (links/icons/emphasis) — wins over `text` when present (Vue: `hasSlot ? slots.default!() : props.text`). |

<!-- api:end -->

## Accessibility

- The shell is a `<span>`: it is not a label element and is not focusable. It does not make a checkbox or a switch clickable, and it is **not** associated with the control beside it. A control that must be labelled by its text needs a real `<label>` (or your own `aria-labelledby` pointing at the shell) around or next to the shell — the design-system controls take that wiring in their own component.
- Keep the visible text as the control's name: screen readers read the text inside the shell in document order, so a link inside an agreement is reachable and announced as a link while the rest of the sentence reads as text.
- Do not use the shell for a heading or a landmark caption: it carries no heading role, so a page built only from labels has no outline. Use a real heading and let the typography follow the page.
- Size is visual only; the three steps all read at their own sizes, so a `sm` label is still a full name — but a `sm` row on a touch surface gives a smaller tap target for the control it names. Pair `sm` with generous row height rather than with a small control.

## Related components

- [HkInput](./input.md) — the field whose caption is a real `<label>`, and the contrast to what this shell does not do.
- [HkIcon](./icon.md) — a glyph that rides inside a label's slot.
- [HkKbd](./kbd.md) — the shortcut hint that sits at the end of the same rows.
- [Tag](./tag.md) — a chip, for tokens rather than label text.
