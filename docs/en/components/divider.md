---
title: Divider
icon: separator-horizontal
component:
  layer: layer2
  group: scroll-layout
  order: 50
  vue: HkDivider
  rust: Divider
---

# Divider

`HkDivider` is the presentational rule line: one bare `div` carrying a 1px border, with four orthogonal modifier axes — `orientation`, `tone`, `variant`, `spacing` — plus a vertical-only `length`. It has no children, no text and no state, and it hides from the accessibility tree, so it never becomes a separator a screen reader announces.

- A rule between two blocks of prose is a divider; a whole panel that needs a heading and a body is [HkSectionCard](./section-card.md).
- To separate rows inside a list, the list's own row span is the right place — a divider between every row is chrome the list already owns.
- A gap with no line in it is spacing, not a divider: `spacing` here only sizes the breathing room that comes with the rule itself.

## Import

```tsx
import { HkDivider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Divider, DividerOrientation, DividerTone, DividerVariant, DividerSpacing, DividerLength
use hikari_components::prelude::*; // rsx!, VNode
```

The Rust form is a plain function, `Divider(DividerProps { … })`. Every prop may be omitted inside `rsx!`; omitting all five yields the same bare `hk-divider` rule the Vue component renders by default.

## Orientation and tone

`orientation` picks the axis: `horizontal` (the default) is the unmodified base class and takes the full inline width; `vertical` adds `hk-divider-vertical` and becomes a rule that stretches along the block axis of a flex row. `tone` is the ink weight — `subtle` is the default, `faint` is the lighter hairline used between zones, and `input` is the heavier line used to separate input rows. Only the non-default values emit a modifier class, so the class list stays as short as the configuration.

A vertical rule stretches through whatever height its flex row has — give it a row with `alignItems: "stretch"` (or the cross-axis default) and it spans the tallest neighbour, or pin a `length` and it centres itself at that size. An `alignItems: "center"` row is still fine for a stretched rule too, because `align-self: stretch` wins over the container's alignment.

```hikari tsx
import { HkDivider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "stretch", minHeight: "40px" };

export default () => (
  <div style={column}>
    <p>Above the subtle rule.</p>
    <HkDivider />
    <p>Below it.</p>
    <HkDivider tone="faint" />
    <HkDivider tone="input" />
    <div style={row}>
      <span>Left</span>
      <HkDivider orientation="vertical" />
      <span>Right</span>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        p { "Above the subtle rule." }
        Divider {}
        p { "Below it." }
        Divider { tone: DividerTone::Faint }
        Divider { tone: DividerTone::Input }
        div { style: "display:flex;gap:12px;align-items:stretch;min-height:40px",
            span { "Left" }
            Divider { orientation: DividerOrientation::Vertical }
            span { "Right" }
        }
    }
}
```

## Variant, spacing and vertical length

`variant` swaps the stroke: `solid` is the default and emits nothing, `dashed` adds `hk-divider-dashed`. `spacing` is the breathing room around the rule — `none` (the default, no margin at all), then `xs` / `sm` / `md` / `lg` / `xl`, applied as `margin-block` on a horizontal rule and `margin-inline` on a vertical one, so the same step reads as vertical air or horizontal air depending on the axis.

`length` is the vertical rule's size along its own axis: `stretch` (the default) keeps `align-self: stretch` with `height: auto`; any other step centres the rule (`align-self: center`) and pins its height. Horizontal rules ignore `length` entirely — every length rule in the sheet is scoped under `.hk-divider-vertical`.

```hikari tsx
import { HkDivider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", minHeight: "40px" };

export default () => (
  <div style={column}>
    <p>Dashed, with md spacing on both sides.</p>
    <HkDivider variant="dashed" spacing="md" />
    <p>Solid without spacing.</p>
    <HkDivider variant="solid" />
    <div style={row}>
      <span>Short</span>
      <HkDivider orientation="vertical" length="sm" tone="input" />
      <span>rule</span>
      <HkDivider orientation="vertical" length="lg" spacing="sm" />
      <span>Tall</span>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        p { "Dashed, with md spacing on both sides." }
        Divider { variant: DividerVariant::Dashed, spacing: DividerSpacing::Md }
        p { "Solid without spacing." }
        Divider { variant: DividerVariant::Solid }
        div { style: "display:flex;gap:12px;align-items:center;min-height:40px",
            span { "Short" }
            Divider { orientation: DividerOrientation::Vertical, length: DividerLength::Sm, tone: DividerTone::Input }
            span { "rule" }
            Divider { orientation: DividerOrientation::Vertical, length: DividerLength::Lg, spacing: DividerSpacing::Sm }
            span { "Tall" }
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `orientation` | `String as PropType<DividerOrientation>` | `"horizontal"` | — |
| `tone` | `String as PropType<DividerTone>` | `"subtle"` | — |
| `variant` | `String as PropType<DividerVariant>` | `"solid"` | — |
| `spacing` | `String as PropType<DividerSpacing>` | `"none"` | — |
| `length` | `String as PropType<DividerLength>` | `"stretch"` | — |

### Rust

**Props** — `Divider`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `orientation` | `DividerOrientation` | `DividerOrientation::Horizontal` | The rule's axis (Vue default `"horizontal"`). |
| `tone` | `DividerTone` | `DividerTone::Subtle` | Color weight (Vue default `"subtle"`). |
| `variant` | `DividerVariant` | `DividerVariant::Solid` | Stroke (Vue default `"solid"`). |
| `spacing` | `DividerSpacing` | `DividerSpacing::None` | Breathing room (Vue default `"none"`). |
| `length` | `DividerLength` | `DividerLength::Stretch` | Vertical height (Vue default `"stretch"`). |

<!-- api:end -->

## Accessibility

- The rule is `aria-hidden="true"` in both forms, so it is invisible to assistive technology: it cannot announce a boundary, and it cannot be focused or reached by the keyboard.
- A visual separation that carries meaning — "these two groups are different things" — needs that meaning in the markup: a heading, a labelled group, or a `role="separator"` element you author yourself around the content. The divider is styling only.
- Because the divider is decoration, a page that loses its stylesheet loses only the line. Nothing in a form or a list depends on the divider to be understood.

## Related components

- [HkSectionCard](./section-card.md) — the titled section: a heading, a hint and a card, the structure a divider only hints at.
- [HkScrollContainer](./scroll-container.md) — the scroll region whose edges this family's other pages cover.
- [HkCard](./card.md) — the bordered surface a divided section usually sits in.
