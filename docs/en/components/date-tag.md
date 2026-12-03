---
title: DateTag
icon: calendar
component:
  layer: layer1
  group: data-display
  order: 110
  vue: HkDateTag
  rust: DateTag
---

# DateTag

`HkDateTag` is a locale-aware date pill: one horizontal line whose calendar figures read in the order the *active* locale writes dates — `2024/10/06` year first for Chinese, `10/06/2024` year last for English, `06.10.2024` day first for German and Russian — joined by that locale's own literal separators. The pill is a generic business part rather than a form field: hosts render compact per-row dates in tables and cards, and a change of locale re-orders the line live.

- With `time` a fourth, muted segment carries the clock after a blank separator.
- An empty or unparseable `value` renders the pill shell with no children — the caller owns the empty state.
- When the user has to *pick* a date, this is not the control; a date input owns that flow, and the pill only displays what it stored.

## Import

```tsx
import { HkDateTag } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DateTag
use hikari_components::prelude::*; // rsx!, VNode
```

## Locale order and separators

The segment order and the two separators are the ones `Intl.DateTimeFormat(locale, { year: "numeric", month: "2-digit", day: "2-digit" })` produces. Vue asks the platform formatter on every render, so a host `setLocale` re-orders the line; the Rust mirror carries the same nine-language layout as a table and reads the active language from the i18n context on each render.

Month and day are zero-padded, the year never is. The year segment and the optional time segment read as muted context ink; the month and day figures carry the body ink.

```hikari tsx
import { HkDateTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkDateTag value="2024-10-06" />
    <HkDateTag value={1728172800000} />
    <HkDateTag value={new Date(2024, 9, 6)} />
    <HkDateTag value="not-a-date" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        DateTag { value: Some("2024-10-06".to_string()) }
        DateTag { value: Some("1728172800000".to_string()) }
        DateTag { value: Some("2024-1-6".to_string()) }
        DateTag { value: Some("not-a-date".to_string()) }
    }
}
```

The Rust `value` is the string form only: a plain `YYYY-M-D`, an optional `THH:MM[:SS]` (or a space instead of the `T`), or a decimal epoch **milli**seconds string — never seconds. An epoch value is read as UTC, because this crate carries no zone database; Vue renders the same instant in the host's local zone. The mirror also tolerates an unpadded `2024-1-6`, which Vue's `Date` parser rejects into the empty pill. Out-of-range dates (`2026-02-31`) parse to nothing in both forms — the mirror validates the calendar instead of letting a normalizing constructor roll into March.

## The time segment

`time` appends the muted clock segment: hour and minute, two-digit. In Vue, `seconds` widens that same segment to `hour:minute:second` and does nothing when `time` is off; the Rust mirror has the `HH:mm` shape only.

```hikari tsx
import { HkDateTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkDateTag value="2024-10-06T09:05:00" time />
    <HkDateTag value="2024-10-06T09:05:59" time seconds />
    <HkDateTag value="2024-10-06" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        DateTag { value: Some("2024-10-06T09:05:00".to_string()), time: true }
        DateTag { value: Some("2024-10-06T09:05:59".to_string()), time: true }
        DateTag { value: Some("2024-10-06".to_string()) }
    }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `value` | <code>[String, Number, Date] as PropType&lt;string &#124; number &#124; Date&gt;</code> | — | ✓ |
| `time` | `Boolean` | `false` | — |
| `seconds` | `Boolean` | `false` | — |

### Rust

**Props** — `DateTag`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | The date to render — `YYYY-M-D`, `YYYY-M-DTHH:MM[:SS]` or a decimal epoch-MILLISECONDS string (Vue: <code>Date &#124; number &#124; string</code>, required). |
| `time` | `bool` | `false` | Append the muted time segment (Vue default `false`). |
| `class` | `String` | `""` | Appended to the root span, after `hk-date-tag`. |

<!-- api:end -->

## Accessibility

- The pill is a single inline element of text, so a screen reader reads the figures and the separators in the order they appear — the same order a sighted reader sees.
- The separators are muted ink, not hidden glyphs: they stay in the text and keep reading as the locale's punctuation.
- The time segment is muted deliberately, so a row scan falls on the date first; it is still text, so it is still announced.
- An empty pill renders no text at all. If a missing date matters, render the caller's own placeholder (an [HkEmptyState](./empty-state.md) line or a "—") instead of leaving a blank pill with no announcement.

## Related components

- [HkStatusPill](./status-pill.md) — the other compact inline readout: a health state instead of a date.
- [HkCountdownDigit](./countdown-digit.md) — a clock that moves, for the seconds remaining rather than an instant.
- [HkEmptyState](./empty-state.md) — the caller-owned empty treatment for a date that is missing.
