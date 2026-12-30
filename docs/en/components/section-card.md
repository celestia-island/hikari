---
title: SectionCard
icon: square
component:
  layer: layer2
  group: scroll-layout
  order: 60
  vue: HkSectionCard
  rust: SectionCard
---

# SectionCard

`HkSectionCard` is the standard titled section: a heading with an optional hint line, above one card that carries the body, plus an optional footnote line under the card. It exists so a page made of several lists — settings categories, tab panels, dashboards — gets its heading-to-body rhythm and hint typography from one definition instead of every caller hand-rolling its own margins.

- For a bare surface with no heading, use [HkCard](./card.md); if the card is the whole panel and the caption is a simple `title`, the card alone is enough.
- For a rule between two blocks that need no heading, use [HkDivider](./divider.md).
- Where the page-level scaffold keeps populated rows on screen through a refresh, this section replaces its body whenever `loading` is true — see the state note below.

## Import

```tsx
import { HkSectionCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SectionCard, SectionCardProps, SectionHeadingLevel
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

The Rust form is a plain function, `SectionCard(SectionCardProps { … })`. Every prop may be omitted inside `rsx!`; `title` is the one field without a `#[default]`, and its own default is the empty string, so an omitted title renders an empty heading element rather than nothing.

## Heading, hint and count

`title` is required. `hint` is the explanatory line under the heading — the "what this list is for" copy every section used to spell itself. `level` picks the heading element only (`h2`, `h3` by default, or `div` when the caption should not join the document outline); the visual size is fixed by the header styles. `count` renders as a trailing badge beside the title. `dense` tightens the header spacing for dense panels.

The section owns the intra-section rhythm only (heading block, then card). The gap *between* sections belongs to the page: several siblings need the parent's own `gap`, because this component adds no outer margin by design — hence the flex column in the samples.

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };

export default () => (
  <div style={page}>
    <HkSectionCard title="Deployments" hint="One row per release, newest first." count="3">
      <p>The last release went out twelve minutes ago.</p>
    </HkSectionCard>
    <HkSectionCard title="Constraints" level="h2" dense>
      <p>Dense headers suit panels that already sit inside a card.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Deployments".to_string(),
            hint: Some("One row per release, newest first.".to_string()),
            count: Some("3".to_string()),
            p { "The last release went out twelve minutes ago." }
        }
        SectionCard {
            title: "Constraints".to_string(),
            level: SectionHeadingLevel::H2,
            dense: true,
            p { "Dense headers suit panels that already sit inside a card." }
        }
    }
}
```

## Slots: icon, actions, description and footer

`icon` is a leading glyph and `actions` is a right-aligned cluster beside the title — in Vue both go through the header's slots, so `v-slots` is the form that types. The `description` slot is the header's fallback for a non-text hint and renders only when the `hint` prop is unset, exactly like the prop-first rule inside the header. The `footer` slot adds trailing notes under the card with the same rhythm, so those notes stop being a per-consumer margin.

In the Rust mirror the same four are `Element` slots; the header's icon size is the host's own, so build the glyph at the size the header uses (15 units) rather than expecting it to be injected.

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import { HkButton } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { Component, CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };
const exportIcon: Component = () => <HkIcon name="Layers" size={16} />;

export default () => (
  <div style={page}>
    <HkSectionCard
      title="Exports"
      hint="Runs nightly at 02:00 UTC."
      icon={exportIcon}
      v-slots={{
        actions: () => <HkButton size="sm" variant="secondary">Run now</HkButton>,
        footer: () => <p>Every file lands in the shared bucket under the tenant prefix.</p>,
      }}
    >
      <p>Two exports are queued.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Exports".to_string(),
            hint: Some("Runs nightly at 02:00 UTC.".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::Layers, size: 16 } }),
            actions: Some(rsx! { button { "Run now" } }),
            footer: Some(rsx! { p { "Every file lands in the shared bucket under the tenant prefix." } }),
            p { "Two exports are queued." }
        }
    }
}
```

## States and body padding

The body has three states: `error` replaces it with an alert, `loading` replaces it with a centred spinner, and otherwise the default slot renders. `error` wins when both are set, and an empty string counts as no error — the state follows JavaScript truthiness. Both standing states ride a *padded* card (a state is content, not a table), while the normal body honours `padded`, which defaults to `false` because tables carry their own cell padding and should sit flush in the card.

`loading` replaces the body whenever it is true. That is a deliberate difference from the page-level scaffold, which only replaces an empty body and keeps populated rows on screen through a refresh: pass `loading` for a section's first load, not for every refetch, or the refresh blanks a list the user is reading.

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };

export default () => (
  <div style={page}>
    <HkSectionCard title="Failed to load" error="The export service did not answer.">
      <p>This paragraph is replaced by the alert above.</p>
    </HkSectionCard>
    <HkSectionCard title="Loading" loading>
      <p>This paragraph is replaced while the section is in flight.</p>
    </HkSectionCard>
    <HkSectionCard title="Padded body" padded>
      <p>Prose needs its own inset; a table would sit flush instead.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Failed to load".to_string(),
            error: Some("The export service did not answer.".to_string()),
            p { "This paragraph is replaced by the alert above." }
        }
        SectionCard {
            title: "Loading".to_string(),
            loading: true,
            p { "This paragraph is replaced while the section is in flight." }
        }
        SectionCard {
            title: "Padded body".to_string(),
            padded: true,
            p { "Prose needs its own inset; a table would sit flush instead." }
        }
    }
}
```

## The add verb

`add` forwards the heading's standard local-add verb: a 24px ghost plus button leading the heading's action cluster. Its accessible name defaults to the section `title`, `addLabel` overrides it, `addDisabled` disables it, and a click emits `add` with the mouse event — so a section no longer hand-builds that button in its `actions` slot. In the Rust mirror the same verb is `add`, `add_disabled`, `add_label` and `on_add`.

Custom `actions` render after the add button, and without `add` or `actions` the heading renders no action cluster.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `hint` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `level` | <code>String as PropType&lt;"h2" &#124; "h3" &#124; "div"&gt;</code> | `"h3"` | — |
| `count` | `String` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |
| `error` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `padded` | `Boolean` | `false` | — |
| `add` | `Boolean` | `false` | — |
| `addDisabled` | `Boolean` | `false` | — |
| `addLabel` | `String` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `add` | `MouseEvent` |

### Rust

**Props** — `SectionCard`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Section heading (Vue: required; the Rust default is the empty title, which still renders the heading element). |
| `hint` | `Option<String>` | `None` | Explanatory line under the heading — the standard place for the "what this list is for" copy. |
| `icon` | `Option<Element>` | `None` | Leading glyph slot (Vue: a component HkSectionHeader mounts at size 15; see the header delta). |
| `level` | `SectionHeadingLevel` | `SectionHeadingLevel::H3` | Heading element: h2 / h3 (default) / div. |
| `count` | `Option<String>` | `None` | Trailing count beside the title (e.g. "3"). |
| `dense` | `bool` | `false` | Tighter header spacing for dense panels. |
| `error` | `Option<String>` | `None` | Hard failure: replaces the body with an alert (empty string = no error, Vue truthiness). |
| `loading` | `bool` | `false` | In-flight: replaces the body with a centred spinner — pass it for the FIRST load, not every refetch, or it blanks a table the user is reading (the documented difference from the scaffold). |
| `padded` | `bool` | `false` | Body padding for non-table content (tables stay flush). |
| `add` | `bool` | `false` | Standard local-add verb (Vue: `add`): render the 24px ghost plus button in the header's action cluster. |
| `add_disabled` | `bool` | `false` | Disable the add verb's button (Vue: `addDisabled`). |
| `add_label` | `Option<String>` | `None` | Accessible name override for the add verb (Vue: `addLabel`); defaults to the section title. |
| `on_add` | `Option<EventHandler<MouseEvent>>` | `None` | Add-verb click handler (Vue: the `add` emit). |
| `actions` | `Option<Element>` | `None` | Right-aligned cluster beside the title (Vue: the header's `actions` slot). |
| `description` | `Option<Element>` | `None` | Description fallback when `hint` is unset (Vue: the header's `description` slot). |
| `footer` | `Option<Element>` | `None` | Trailing notes under the card (placeholder grammars, "what this list feeds" details) with the same rhythm. |
| `children` | `Element` | `(empty)` | The section body (Vue: the default slot). |

<!-- api:end -->

## Accessibility

- The heading is a real `h2` or `h3` element wrapping the title text, so it joins the document outline; `level` is what keeps that outline sensible when sections nest inside a page that already has its own headings. `level="div"` renders a visual heading with no outline entry — use it only when the surrounding structure already names the group.
- The section element is `<section>`, which is a generic region unless it has an accessible name; naming it means giving the heading the right level so it lands in the outline, not relying on the wrapper.
- The description line is a `<p>` under the heading, not part of its name: a screen-reader user hears the heading and then the hint, in that order.
- `count` is a plain span beside the title, so it is read as part of the heading text ("Deployments 3"); keep it short. Both `error` and `loading` replace the body rather than sitting on top of it, so nothing stale stays in the accessibility tree while the state holds.

## Related components

- [HkCard](./card.md) — the bordered surface this section wraps, with its own padding and scroll options.
- [HkDivider](./divider.md) — the bare rule, for separations that need no heading.
- `HkTable` — the list that usually fills the flush, unpadded body.
- [HkAlert](./alert.md) — the alert an `error` state renders.
