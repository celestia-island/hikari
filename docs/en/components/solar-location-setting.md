---
title: SolarLocationSetting
icon: sun
component:
  layer: layer3
  group: window-desktop
  order: 654
  parent: theme-toggle
  vue: HkSolarLocationSetting
  rust: SolarLocationSetting
---

# SolarLocationSetting

`HkSolarLocationSetting` is the daylight-location card: one standard card whose body names the strategy the sun clock currently follows, with a live summary and a single icon-only Edit button that opens [SolarLocationEditor](./solar-location-editor.md). It belongs to the theme-toggle composite because hikari's sun-driven theming resolves a geographic fix through a strategy the user can see and change.

The strategy ladder has three rungs, and the card names which one is in force: **timezone** (the default, fully offline — the longitude is derived from the device's IANA zone, with no request and no permission prompt), **ip** (the classic web cascade: already-granted browser geolocation → IP lookup → a time-zone estimate), and **manual** (an explicitly picked IANA zone plus a hemisphere).

### When to use it

- Drop it at the bottom of a settings page when the host wants the sun clock to be visible and editable; the card plus the editor modal cover the whole interaction.
- When the host wants the entry riding the mode strip instead — the form the theme panel uses — pass `solarEditor` to [ThemePanelContent](./theme-panel-content.md) and skip this card.
- It is a generic business part, not a form control: it reads the theme state itself in Vue, so dropping it under a mode switch needs no wiring.

## Import

```tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SolarLocationSetting, SolarLocationStrategy, SolarManualLocation, SolarHemisphere
use hikari_components::prelude::*; // SolarLocationSettingProps, rsx!, VNode, EventHandler
```

The Rust component is at the crate root with its value types — this is the one page in the theme-toggle composite that needs no `theme::` import, because `SolarLocationSetting` lives in `layout`, not in `theme`. `SolarLocationSettingProps` is in the prelude as well, so both lines above are the ordinary ones.

The four enums a host names directly are `SolarLocationStrategy` (`Timezone` / `Ip` / `Manual`), `SolarHemisphere` (`North` / `South`), `SolarManualLocation` and `SolarGeo`; each strategy also has a `token()` returning the union string Vue stores (`"timezone"`, `"ip"`, `"manual"`), which is also the `data-strategy` attribute the card writes.

## The summary line and the strategy icons

The body is one row: a glyph, the summary text, and the Edit action. The glyph follows the strategy — a clock for timezone, a globe for IP, a map pin for manual — and is `aria-hidden`, because the summary text already says the same thing.

The summary has fixed shapes so it reads consistently: `Auto · By time zone`, `Auto · IP location`, or `Manual · {zone} · {hemisphere}`. Only the manual rung pins a concrete zone in the line; the timezone rung's device zone lives in the editor's detected-value readout instead, so the card does not repeat it.

`title` overrides the card header; an **empty string** hides the header entirely, for hosts that put their own section label above the card.

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting onApplied={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SolarLocationSetting {
            strategy: SolarLocationStrategy::Timezone,
            system_time_zone: "Asia/Shanghai".to_string(),
        }
    }
}
```

## The Edit affordance and the auto-mode gate

Edit is a standard ghost icon button at size 28 carrying a pencil glyph — not a text pill. It is gated on auto mode: the sun clock only drives the theme when the mode is `system`, so in a manual light or dark mode the button is disabled and greyed.

The gate is also explained twice, deliberately. The wrapper owns the native `title`, because a disabled button receives no pointer events and would never show a tooltip; and the same sentence ("Switch to Auto mode to change the daylight location") rides a visually hidden span the button references through `aria-describedby`, because a natively disabled control is unfocusable and a keyboard user would otherwise never learn why.

`[D]` Vue derives the gate itself from `useTheme().currentMode`, so the card needs no wiring. The Rust mirror has no theme engine and takes `editor_disabled` as a prop; a host feeding it `current_mode != System` reproduces the Vue behaviour exactly.

`[D]` The reason span's id is static (`hk-solar-edit-reason`) on the Rust side, while Vue allocates a per-instance counter id so a page with two cards does not collide. A Rust host that mounts several cards has to scope its own ids.

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting title="Daylight location" onApplied={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SolarLocationSetting {
            strategy: SolarLocationStrategy::Manual,
            manual_location: Some(SolarManualLocation {
                time_zone: "Europe/Berlin".to_string(),
                hemisphere: SolarHemisphere::North,
            }),
            editor_disabled: true,
        }
    }
}
```

## The editor it opens, and the engine boundary

Pressing Edit opens [SolarLocationEditor](./solar-location-editor.md) as a small modal. It re-seeds a draft from the engine on every open, so a host that leaves both mounted gets a fresh draft on each visit. On apply the editor calls the engine's setters, refreshes the theme clock, closes and fires `applied` — which this card re-emits. The standalone editor carries no auto-mode gate: gating the *affordance* is the host's call, and this card is the gating host.

`[D]` The engine is not mirrored at all. The Rust card takes the strategy, the stored manual fix and the system zone id as props, and the editor's detected-value readout arrives finished as a `detected` prop; the host owns the IP probe and its retry. One consequence is worth naming: the crate renders the readout block for **any** draft strategy when `detected` is `Some`, including manual — where Vue always hides it. A host mirroring Vue should pass `None` for a manual draft.

`[D]` On apply Vue also calls `refreshThemeClock()`. There is no such call to make on the Rust side; the host applies the drafted strategy through `on_apply` and refreshes its own clock.

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting title="" onApplied={(_strategy) => {}} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `applied` | `SolarLocationStrategy` |

### Rust

**Props** — `SolarLocationSetting`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The live strategy (Vue: `solarLocationStrategy`). |
| `manual_location` | `Option<SolarManualLocation>` | `None` | The stored manual fix (Vue: `solarManualLocation`). |
| `system_time_zone` | `String` | `"UTC".to_string()` | The device's IANA zone id (Vue: `systemTimeZoneId()` — `Intl` is the host's job here; the default matches Vue's fallback). |
| `card_title` | `Option<String>` | `None` | The settings card's header title (Vue: the `title` prop). |
| `detected` | `Option<SolarDetectedReadout>` | `None` | The editor's detected-value readout (Vue renders it for the timezone / ip drafts from its engine). |
| `on_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed (Vue: `probeSolarIpInsight(true)` — the host owns the probe). |
| `open` | `bool` | `false` | Editor visibility (Vue: the `open` ref — the host seeds the draft on every open, like `seedDraft()`). |
| `draft_strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The drafted strategy (Vue: `draftStrategy`). |
| `draft_time_zone` | `String` | `""` | The drafted IANA zone id (Vue: `draftTimeZone`). |
| `draft_hemisphere` | `SolarHemisphere` | `SolarHemisphere::North` | The drafted hemisphere (Vue: `draftHemisphere`) — NEVER re-derived from the zone; picking it is the point of the manual knob. |
| `resolved_geo` | `Option<SolarGeo>` | `None` | The manual pane's resolved readout. |
| `editor_disabled` | `bool` | `false` | Locks the Edit control (native `disabled`) and switches the wrapper's tooltip to the `editAutoOnly` string. |
| `on_open` | `Option<EventHandler<()>>` | `None` | The Edit button was pressed; the host seeds the draft and opens. |
| `on_close` | `Option<EventHandler<()>>` | `None` | The modal asked to close (✕ / overlay / Cancel). |
| `on_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy option was picked in the editor. |
| `on_time_zone_change` | `Option<EventHandler<String>>` | `None` | A globe band was picked (Vue: `onSelectTimeZone` — the zone only, never the hemisphere). |
| `on_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | A hemisphere option was picked. |
| `on_apply` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | OK was pressed; carries the drafted strategy. |

<!-- api:end -->

## Accessibility

- The Edit control is a real `<button>` with the accessible name "Edit"; its disabled state is native (`disabled`), so it is also removed from the tab order — which is exactly why the explanation has to exist somewhere else.
- That explanation is available on two channels: a `title` on the wrapper span for pointer users, and a visually hidden text node referenced by `aria-describedby` for keyboard and assistive-technology users. The second channel is the important one; a host that restyles the card must keep the referenced node in the DOM.
- The summary glyph is `aria-hidden`, so the row announces the strategy words once rather than and also as an unnamed image.
- The card header is a real card title (`h3` inside the card header) when shown; with `title=""` there is no heading at all, and the surrounding section's own label becomes the only heading — which is the intended use of that prop.
- The modal it opens is a named dialog with a Cancel / Apply footer; its own accessibility facts (the segmented strategy strip, the copyable detected badges, the probe status region) belong to [SolarLocationEditor](./solar-location-editor.md). That page documents the Vue-only side; the Rust mirror of this card embeds a mirrored modal whose focus behaviour is the frame's, without a trap.

## Related components

- [SolarLocationEditor](./solar-location-editor.md) — the strategy modal this card opens, and the surface to mount directly when the host owns its own entry point.
