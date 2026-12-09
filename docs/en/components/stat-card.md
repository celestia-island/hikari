---
title: StatCard
icon: chart-column
component:
  layer: layer3
  group: page-scaffold
  order: 420
  vue: HkStatCard
  rust: StatCard
---

# StatCard

`HkStatCard` is one KPI cell for an admin stat grid: a label, one headline number and an optional detail line, wrapped in the card surface the whole family shares. It is the smallest unit of a dashboard row, so it stays quiet — a `plain` card states its health with a coloured dot next to the label and never recolours the text.

Four shapes share that surface and differ only in how the number is presented: `plain` (the default, text-forward), `chip` (a tone-tinted icon chip beside value and label), `ring` (a single utilisation ring with the value inside) and `bar` (a tone-coloured progress bar under a label + value row). Reach for `plain` for a count, `ring` or `bar` when the number is a share of a known maximum, and `chip` when a row of icons has to read at a glance.

- A time series is a chart, not a stat cell: `BarChart` / `TrendChart` draw the shape of the data where a stat card only states one figure.
- A status light with no number is `StatusPill`; a card with a title, a body and a footer is `SectionCard`.
- The Rust form, `StatCard`, is the same component: same classes, same sheet, same tone palette. Its documented deltas are listed under "Deltas between the two forms".

## Import

```tsx
import { HkStatCard, type StatTone, type StatVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatCard, StatTone, StatVariant
use hikari_components::prelude::*; // StatCardProps, MdiIcon, rsx!, VNode
```

`HkStatCard` is a `defineComponent` whose module also exports the `statToneColor` helper and the `StatTone` / `StatVariant` aliases; the barrel re-exports the component under both `HkStatCard` and the legacy alias `HStatCard`, and the two type aliases as `StatTone` / `StatVariant`. The Rust form is a plain function, `StatCard(StatCardProps { … })`; `StatTone` and `StatVariant` live at the crate root and are **not** in the prelude, so a host that names them imports them from `hikari_components::*` (the block above does).

## The four shapes

`variant` picks the shape; nothing else about the card changes. `plain` renders a `.hk-stat-card-head` row (label + dot), then the value, then the hint. `chip` renders a `.hk-stat-card-chip-body` holding an optional icon chip, a value + label stack and an optional `aside` slot. `ring` renders an `HkGaugeRing` fixed at 104px with a 7px stroke and the value (plus `unit`) centred inside, followed by a label row that may carry the icon at 13px. `bar` renders a label + value head row over an `HkProgressBar` at size `xs`, one segment wide.

`tone` is shared by all four and defaults to `muted`. The palette is exported as `statToneColor(tone)` so sibling chrome can match a card exactly instead of re-declaring the mapping; the Rust equivalent is `StatTone::color()`, and the six values are identical.

```hikari tsx
import { HkStatCard } from "@celestia-island/hikari";
import { Cpu, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "460px" };

export default () => (
  <div style={frame}>
    <HkStatCard label="Hub health" value="2/2" tone="success" hint="entelecheia / arona" />
    <HkStatCard variant="chip" icon={Server} tone="info" label="Running" value={3} />
    <HkStatCard variant="ring" tone="success" pct={37.5} value="38%" unit="cores" icon={Cpu} label="Cores" hint="12 / 32 · monthly" />
    <HkStatCard variant="bar" tone="warning" pct={72} label="Storage" value="72%" hint="47 / 65 GB" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:460px",
        StatCard { label: "Hub health".to_string(), value: "2/2".to_string(), tone: StatTone::Success, hint: Some("entelecheia / arona".to_string()) }
        StatCard { variant: StatVariant::Chip, icon: Some(MdiIcon::Check), tone: StatTone::Info, label: "Running".to_string(), value: "3".to_string() }
        StatCard { variant: StatVariant::Ring, tone: StatTone::Success, pct: Some(37.5), value: "38%".to_string(), unit: Some("cores".to_string()), icon: Some(MdiIcon::Check), label: "Cores".to_string(), hint: Some("12 / 32 · monthly".to_string()) }
        StatCard { variant: StatVariant::Bar, tone: StatTone::Warning, pct: Some(72.0), label: "Storage".to_string(), value: "72%".to_string(), hint: Some("47 / 65 GB".to_string()) }
    }
}
```

Both cards are the same four shapes, but the **icon is where the two runtimes part company**: Vue takes a component reference (`icon={Server}`, rendered at 16px on `chip` and 13px on `ring`), the mirror takes a typed `Option<MdiIcon>`. The two icon sets do not overlap much — the packed lucide set has no `server` or `hard-drive` glyph, so the Rust cards above wear a check mark where the TSX cards wear a server and a CPU. Pick the Rust icon from the `MdiIcon` name list (each name is a Display string that draws one lucide glyph), not by mirroring the lucide name you used on the Vue side.

## Values, percentages and the hint line

`value` is `String | Number` on the Vue side and a plain `String` in the mirror; the card never formats it, so a host that wants thousands separators or a unit writes them into the string. `pct` feeds only `ring` and `bar` and is **clamped into 0–100** by `clampPct` (`stat_clamp_pct` in the mirror) — `null` / `undefined` clamps to 0, so a bar with no `pct` renders an empty track rather than disappearing.

`hint` is the detail line under the value. It renders as `.hk-stat-card-hint` and becomes the element's `title`, with one carve-out both sides honour: on `chip` the hint carries **no** `title` attribute (so the browser tooltip does not repeat the visible line), while `ring` and `bar` append their own detail modifier class (`hk-stat-card-ring-detail`, `hk-stat-card-bar-detail`). An absent `hint` renders no hint node at all.

```hikari tsx
import { HkStatCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "340px" };

export default () => (
  <div style={frame}>
    <HkStatCard variant="bar" label="Memory" value="84%" pct={84} tone="error" hint="13.4 / 16 GB" />
    <HkStatCard variant="bar" label="Queue" value="0" pct={0} tone="muted" hint="idle" />
    <HkStatCard variant="bar" label="Disk" value="over" pct={140} tone="warning" hint="clamped to 100%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:340px",
        StatCard { variant: StatVariant::Bar, label: "Memory".to_string(), value: "84%".to_string(), pct: Some(84.0), tone: StatTone::Error, hint: Some("13.4 / 16 GB".to_string()) }
        StatCard { variant: StatVariant::Bar, label: "Queue".to_string(), value: "0".to_string(), pct: Some(0.0), tone: StatTone::Muted, hint: Some("idle".to_string()) }
        StatCard { variant: StatVariant::Bar, label: "Disk".to_string(), value: "over".to_string(), pct: Some(140.0), tone: StatTone::Warning, hint: Some("clamped to 100%".to_string()) }
    }
}
```

The third bar is the clamp made visible: `pct: 140` paints a full track, exactly as `-5` would paint an empty one. Note that `hint` here is *free text* — it does not derive from `pct`, so a card whose hint says "72%" and whose `pct` is 40 draws a 40% bar. Keep the two in step on the host side; the card will not.

## Slots, drill-through and the clickable card

Three Vue slots decorate a card and the mirror takes the same three as `Option<Element>` props: `aside` (chip only — a trailing element beside the value stack, used for a tier badge or a delta), `footer` (a free row under the hint, for every variant) and `action` (a corner affordance pinned to the trailing edge of the hint line — the card's bottom-right corner, typically an icon button). The `action` slot is wrapped in `.hk-stat-card-action` whose click handler calls `stopPropagation`, so an action button never double-fires a `clickable` card's click.

`clickable` turns the whole card into a button: the root gains `role="button"` and `tabindex="0"`, a click emits `click`, and Enter / Space on the card itself emits the same event after `preventDefault`. Key events that bubble from a focusable element **inside** the card are ignored (`e.target !== e.currentTarget`), so an `aside` button can be activated without also drilling through.

```hikari tsx
import { HkStatCard, HkIconButton } from "@celestia-island/hikari";
import { MoreHorizontal } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "300px" };

export default () => (
  <div style={frame}>
    <HkStatCard
      label="Deploys today"
      value={17}
      tone="info"
      hint="last 12:04"
      clickable
      onClick={() => { void 0; }}
    >
      {{
        action: () => (
          <HkIconButton size={24} variant="ghost" aria-label="Customize card">
            {{ icon: () => <MoreHorizontal size={14} /> }}
          </HkIconButton>
        ),
        footer: () => <span>+3 vs. yesterday</span>,
      }}
    </HkStatCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:300px",
        StatCard {
            label: "Deploys today".to_string(),
            value: "17".to_string(),
            tone: StatTone::Info,
            hint: Some("last 12:04".to_string()),
            clickable: true,
            action: Some(rsx! {
                button { "⋯" }
            }),
            footer: Some(rsx! {
                span { "+3 vs. yesterday" }
            }),
        }
    }
}
```

The Rust card is **rendered with `role="button"`, `tabindex="0"` and no `aria-label`**, which is a defect rather than a design choice: the accessible name of that button is whatever text ends up inside the card, so a screen reader announces the label, value and hint run together and offers no statement about *what* the card does. Vue has the same gap — it also sets neither `aria-label` nor `aria-labelledby` — so treat "clickable card" as a control that needs the host to supply a name, and see the Accessibility section.

Two smaller deltas on this page:

- `padding` writes one `--hk-pad` custom property onto the card so the shared inset can be overridden per card (Vue: `none` / `xs` / `sm` / `md` / `lg`; unset keeps the historical inset). The mirror has the same prop, but its type is `HkPad` — the enum in `hikari_components::utils`, which is **not** re-exported by the crate root or the prelude, so the mirror's `padding` is only reachable from a host that writes `let`-level imports or relies on its own copy of the type.
- **[D]** the Vue `action` slot exists only when the host passes it; with no `action` the hint renders bare. The mirror wraps the hint in `.hk-stat-card-foot[data-has-action]` only when `action` is `Some`, and — unlike Vue — still emits that foot wrapper when `action` is present but `hint` is absent. The two DOMs therefore agree whenever both slots are populated or both are empty, and differ in that one edge case.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `variant` | `String as PropType<StatVariant>` | `"plain"` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `value` | `[String, Number]` | — | ✓ |
| `tone` | `String as PropType<StatTone>` | `"muted"` | — |
| `hint` | `String` | `undefined` | — |
| `clickable` | `Boolean` | `false` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `pct` | `Number` | `undefined` | — |
| `unit` | `String` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `click` | <code>MouseEvent &#124; KeyboardEvent</code> |

### Rust

**Props** — `StatCard`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `StatVariant` | `StatVariant::Plain` | — |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`). |
| `label` | `String` | `""` | — |
| `value` | `String` | `""` | The headline value (Vue: <code>string &#124; number</code>). |
| `tone` | `StatTone` | `StatTone::Muted` | — |
| `hint` | `Option<String>` | `None` | — |
| `clickable` | `bool` | `false` | Whole-card click (drill-through). |
| `icon` | `Option<MdiIcon>` | `None` | chip/ring: the leading glyph (Vue passes a component). |
| `pct` | `Option<f64>` | `None` | ring/bar: gauge percentage (clamped to 0–100). |
| `unit` | `Option<String>` | `None` | ring: the unit rendered inside the ring under the value. |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a clickable card (click or Enter/Space). |
| `action` | `Option<Element>` | `None` | The `action` slot: a corner affordance in the hint row. |
| `footer` | `Option<Element>` | `None` | The `footer` slot: free-form row under the hint. |
| `aside` | `Option<Element>` | `None` | The `aside` slot (chip variant only). |

<!-- api:end -->

## Accessibility

- Every card is a **group of text**, not a landmark: the label is a `<span>`, the value is a `<div>`, and there is no heading level anywhere. A grid of ten cards therefore adds no outline entries; if the grid needs to be navigable as a region, the host wraps it in a named `section`.
- The health signal is a colour dot with `aria-hidden="true"` — the tone (`success` / `warning` / `error` …) is **announced nowhere**. A card whose tone carries meaning needs that meaning in the label or the hint ("Hub health — degraded"), otherwise a screen-reader user reads a neutral "2/2".
- The chip and ring icons are decorative on both sides (`aria-hidden="true"` on the wrapping span), so the icon is never the accessible name of anything.
- `clickable` makes the root a `role="button"` with `tabindex="0"`. Enter and Space activate it, and keys pressed inside a nested focusable are left to that element. **Neither implementation names the button**: there is no `aria-label`, no `aria-labelledby` and no `aria-describedby` on the root, so the computed name is all of the card's text concatenated. If the card's label and value do not read as an action ("Deploys today 17 last 12:04"), pass a `footer` or `hint` that completes the sentence — the library cannot fix this from inside.
- The `action` slot's wrapper stops click propagation but is not a focus target itself; the button the host puts inside it brings its own name, and that button is the only part of a clickable card that is not also the card's activation.
- The `hint` doubles as a `title`, so it is reachable by pointer hover but not by keyboard focus — on `plain` / `ring` / `bar` the same text is also visible, which keeps it available to everyone. On `chip` the hint carries no `title`; that is deliberate and costs nothing, because the text is on screen.

## Related components

- [Tabs](./tabs.md) — the strip a stat grid is usually filtered by; the pill chrome that pairs with these cells in a dashboard header.
