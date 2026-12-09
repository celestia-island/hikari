---
title: SolarLocationEditor
icon: sunrise
component:
  layer: layer3
  group: window-desktop
  order: 655
  parent: theme-toggle
  vue: HkSolarLocationEditor
  rust: SolarLocationEditor
---

# SolarLocationEditor

`HkSolarLocationEditor` is the daylight-location strategy modal, extracted from [SolarLocationSetting](./solar-location-setting.md)'s body so any host can open it from its own affordance. It belongs to the theme-toggle composite: the panel's auto option and the settings card both end here.

The modal drafts a strategy — a segmented Clock / Globe / MapPin strip — states that strategy's principle in one line below the strip, and, for the two non-manual rungs, follows it with a detected-value readout. OK applies the draft, refreshes the theme clock, closes and fires `applied`.

Both halves ship: the Rust crate's `SolarLocationEditor` is a standalone entry beside the [SolarLocationSetting](./solar-location-setting.md) mirror, and the two wrap **one** editor body — the card folds it into its own modal, the entry mounts the same `sm` modal itself. The Rust half is CONTROLLED, like every mirror here: the draft (strategy, zone, hemisphere), the detected readout and the resolved coordinates arrive as props, and the two Vue emit moments leave as `on_close` (`update:modelValue(false)`) and `on_apply` (`applied`, carrying the drafted strategy). The readout is host-fed rather than derived — the IP probe and the zone→band mapping are engine concerns this crate does not carry.

### When to use it

- Open it from the panel's auto option (`solarEditor` on [ThemePanelContent](./theme-panel-content.md)) or from the card's Edit button ([SolarLocationSetting](./solar-location-setting.md)); mount it directly when neither entry point fits.
- Unlike the card, the editor carries **no auto-mode gate** — gating the affordance (grey vs hidden) is the host's call, because this component is the editing surface itself.

## Import

```tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // SolarLocationEditor
use hikari_components::prelude::*;               // SolarLocationEditorProps, rsx!, VNode
use hikari_components::layout::SolarLocationEditor;
```

The visible export name is `HkSolarLocationEditor`, and the barrel also spells it `HSolarLocationEditor`. `modelValue` drives the open state; `update:modelValue` reports a close from any path, and `applied` carries the strategy that was committed.

## The strategy strip and the principle line

The strip is the segmented `HkTabs` in block mode, with three options: timezone (clock glyph), ip (globe glyph) and manual (map-pin glyph). Selecting one changes the **draft** only — nothing is applied until OK. The principle line under the strip swaps with the draft, so the modal always says what the selected strategy would do rather than what the current strategy already does.

The whole modal is a `sm`-width window titled "Sun clock location", with a Cancel / Apply footer. The settings card next door titles itself differently ("Daylight location") — the modal names the clock, the card names the setting. Cancel closes without applying and discards the draft; the next open re-seeds it.

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue onUpdate:modelValue={() => {}} onApplied={() => {}} />
);
```

## The detected-value readout

For the **timezone** rung the readout shows the device zone id plus, when the zone's whole-hour standard offset is one of the 24 wheel sectors, the translated band name and its example cities; zones outside that wheel — half-hour zones such as `Asia/Kolkata`, or whole-hour zones such as `Pacific/Apia` at +13 — fall back to the exact UTC offset (`UTC+05:30`, `UTC`) instead of being labelled as the nearest band. That fallback is a deliberate correctness choice, not a truncation.

For the **ip** rung the modal probes the engine on tab entry and reports only the fields the lookup actually returned: IP, source, autonomous system, organization, a region chain and the IP's time zone. The source row names **which registered lookup source answered** — the registry entry id stamped by the scan, not a vendor string from the response body — and it rides every insight the scan produces, because the scan stamps whichever entry answered it — its id is the registry entry id. Only a host that registers **no** lookup source at all sees no row: the probe short-circuits to the unconfigured state instead of building one. A failed **first** probe shows the failure line; a failed **refresh** keeps the last known values and says so, rather than contradicting them. While a probe is in flight the row shows a compact spinner and the pending sentence rides a visually hidden node, so the region still announces what is happening without the text flickering in and out.

Every value is a copy badge: click to copy, hover says so. Technical ids (zone ids, IPs, ASNs) use the mono face; long prose values (city lists, region chains) render as a soft-wrapping chip instead of a pill.

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue={false} onUpdate:modelValue={() => {}} />
);
```

## The Rust entry

The Rust mirror mounts the same surface from props: `open` is Vue's `modelValue`, `draft_strategy` / `draft_time_zone` / `draft_hemisphere` are the seed refs, and `detected` / `resolved_geo` carry the readouts. Cancel and the modal's ✕ fire `on_close`; Apply fires `on_close` first and then `on_apply` with the drafted strategy — Vue's own order (`update:modelValue(false)` then `applied`).

```hikari rust
use hikari_components::layout::{
    SolarDetectedBadge, SolarDetectedReadout, SolarDetectedRow, SolarDetectedStatus,
    SolarHemisphere, SolarLocationStrategy, SolarProbeStatus, SOLAR_DEFAULT_GEO,
};

let on_strategy = EventHandler::new(|_strategy: SolarLocationStrategy| {});
let on_zone = EventHandler::new(|_zone: String| {});
let on_hemisphere = EventHandler::new(|_hemisphere: SolarHemisphere| {});
let on_applied = EventHandler::new(|_strategy: SolarLocationStrategy| {});
let on_close = EventHandler::new(|()| {});

let detected = SolarDetectedReadout {
    rows: vec![
        SolarDetectedRow {
            label: "Detected zone".to_string(),
            badges: vec![SolarDetectedBadge {
                text: "Asia/Shanghai".to_string(),
                mono: true,
                wrap: false,
            }],
        },
        SolarDetectedRow {
            label: "IP geo".to_string(),
            badges: vec![SolarDetectedBadge {
                text: "31.23, 121.47".to_string(),
                mono: true,
                wrap: false,
            }],
        },
    ],
    status: Some(SolarDetectedStatus {
        status: SolarProbeStatus::Probing,
        message: "IP lookup in flight".to_string(),
        retry_label: None,
    }),
};

rsx! {
    SolarLocationEditor {
        open: true,
        draft_strategy: SolarLocationStrategy::Timezone,
        draft_time_zone: "Asia/Shanghai".to_string(),
        draft_hemisphere: SolarHemisphere::North,
        detected: Some(detected),
        resolved_geo: Some(SOLAR_DEFAULT_GEO),
        on_retry_probe: None,
        on_strategy_change: Some(on_strategy),
        on_time_zone_change: Some(on_zone),
        on_hemisphere_change: Some(on_hemisphere),
        on_apply: Some(on_applied),
        on_close: Some(on_close),
    }
}
```

## The manual pane: globe and hemisphere

The manual rung replaces the readout with the IANA globe picker — 24 equal time-sector wedges on a spinning, borderless world-plates sphere, with an always-on top-centre readout — plus an explicit hemisphere segmented group. The globe loads lazily: the Three.js globe and its board only enter the bundle graph once a host actually opens the manual pane.

**The hemisphere is never inferred from the zone.** Picking a zone moves the zone only; the hemisphere stays the user's explicit pick, defaulting to the northern value. Under the pair sits a resolved-coordinates line computed by the same resolver the engine feeds the sun clock, so the latitude and longitude the user reads here are the numbers that drive the theme.

Applying calls the engine in a fixed order: the manual location is stored only for the manual rung, then the strategy is set, then `refreshThemeClock()` re-resolves, then the modal closes and `applied` fires. The setters drop the engine's memo but do not re-resolve on their own, which is why the explicit refresh is part of the component rather than the host's job.

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue onUpdate:modelValue={() => {}} onApplied={() => {}} />
);
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `boolean` |
| `applied` | `SolarLocationStrategy` |

### Rust

**Props** — `SolarLocationEditor`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Editor visibility (Vue: `modelValue`; the setting passes `true` because its own modal already gates it). |
| `draft_strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The drafted strategy (Vue: `draftStrategy`). |
| `draft_time_zone` | `String` | `""` | The drafted IANA zone id (Vue: `draftTimeZone`). |
| `draft_hemisphere` | `SolarHemisphere` | `SolarHemisphere::North` | The drafted hemisphere (Vue: `draftHemisphere`) — NEVER re-derived from the zone; picking it is the point of the manual knob. |
| `detected` | `Option<SolarDetectedReadout>` | `None` | The detected-value readout (Vue derives it; see `SolarLocationSettingProps::detected`). |
| `resolved_geo` | `Option<SolarGeo>` | `None` | The manual pane's resolved readout. |
| `on_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed. |
| `on_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy option was picked in the editor. |
| `on_time_zone_change` | `Option<EventHandler<String>>` | `None` | A globe band was picked (the zone only, never the hemisphere). |
| `on_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | A hemisphere option was picked. |
| `on_apply` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | OK was pressed; carries the drafted strategy (Vue's `applied`). |
| `on_close` | `Option<EventHandler<()>>` | `None` | The modal asked to close (Vue emits `update:modelValue(false)` on ✕ / Cancel / after an apply; the standalone entry calls this). |

<!-- api:end -->

## Accessibility

- The modal is a named dialog ("Sun clock location"); the strategy strip inside it carries `ariaLabel` = the same title, so the radiogroup is never an unnamed group inside a named popover.
- The strip is a `radiogroup` of `radio` buttons with `aria-checked` and a roving tabindex, so the three strategies are one Tab stop reachable with the arrow keys — the same contract as every other segmented strip in the library.
- The probe's in-flight row is `role="status"` with `aria-live="polite"`: the spinner is decorative and the sentence that explains it is visually hidden rather than absent, so a screen-reader user is told the probe is running and then told its result.
- The failure line is visible text next to a real "Retry" button, so the recovery path is reachable without reading the status region.
- Copy badges announce a copy intent through their own hover copy and are real buttons; the mono and wrap variants only change the face, not the semantics.
- The hemisphere group is a labelled segmented strip ("Hemisphere"), and the resolved-coordinates line is plain prose — it is a readout, not a control, and carries no role.
- The globe picker is an interactive 3D surface; it is a pointer instrument inside the manual pane, and the zone it writes is the same value an internationalised zone list would write, so a host that needs a keyboard-only path should offer its own list rather than rely on the globe.

## Related components

- [SolarLocationSetting](./solar-location-setting.md) — the settings card whose Edit button opens this modal, and the only way in for hosts that do not render the theme panel.
