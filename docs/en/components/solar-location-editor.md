---
title: SolarLocationEditor
icon: sunrise
component:
  layer: layer3
  group: window-desktop
  order: 655
  parent: theme-toggle
  vue: HkSolarLocationEditor
---

# SolarLocationEditor

`HkSolarLocationEditor` is the daylight-location strategy modal, extracted from [SolarLocationSetting](./solar-location-setting.md)'s body so any host can open it from its own affordance. It belongs to the theme-toggle composite: the panel's auto option and the settings card both end here.

The modal drafts a strategy — a segmented Clock / Globe / MapPin strip — states that strategy's principle in one line below the strip, and, for the two non-manual rungs, follows it with a detected-value readout. OK applies the draft, refreshes the theme clock, closes and fires `applied`.

This page is **Vue only**: `packages/components/src` declares no `#[component] pub fn SolarLocationEditor`, so there is no Rust snapshot for this surface. The Rust crate folds the same modal into its [SolarLocationSetting](./solar-location-setting.md) mirror as state on that card, and takes the readout as a finished prop rather than deriving it. Every example below is therefore a TSX fence.

### When to use it

- Open it from the panel's auto option (`solarEditor` on [ThemePanelContent](./theme-panel-content.md)) or from the card's Edit button ([SolarLocationSetting](./solar-location-setting.md)); mount it directly when neither entry point fits.
- Unlike the card, the editor carries **no auto-mode gate** — gating the affordance (grey vs hidden) is the host's call, because this component is the editing surface itself.

## Import

```tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";
```

```rust
// No Rust counterpart: `packages/components/src` declares no
// `#[component] pub fn SolarLocationEditor`. See the crate's
// `theme::SolarLocationSetting` for the folded equivalent.
```

The visible export name is `HkSolarLocationEditor`, and the barrel also spells it `HSolarLocationEditor`. `modelValue` drives the open state; `update:modelValue` reports a close from any path, and `applied` carries the strategy that was committed.

## The strategy strip and the principle line

The strip is the segmented `HkTabs` in block mode, with three options: timezone (clock glyph), ip (globe glyph) and manual (map-pin glyph). Selecting one changes the **draft** only — nothing is applied until OK. The principle line under the strip swaps with the draft, so the modal always says what the selected strategy would do rather than what the current strategy already does.

The whole modal is a `sm`-width window titled "Daylight location", with a Cancel / Apply footer. Cancel closes without applying and discards the draft; the next open re-seeds it.

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue onUpdate:modelValue={() => {}} onApplied={() => {}} />
);
```

## The detected-value readout

For the **timezone** rung the readout shows the device zone id plus, when the zone's whole-hour standard offset is one of the 24 wheel sectors, the translated band name and its example cities; zones outside that wheel — half-hour zones such as `Asia/Kolkata`, or whole-hour zones such as `Pacific/Apia` at +13 — fall back to the exact UTC offset (`UTC+05:30`, `UTC`) instead of being labelled as the nearest band. That fallback is a deliberate correctness choice, not a truncation.

For the **ip** rung the modal probes the engine on tab entry and reports only the fields the lookup actually returned: IP, autonomous system, organization, a region chain and the IP's time zone. A failed **first** probe shows the failure line; a failed **refresh** keeps the last known values and says so, rather than contradicting them. While a probe is in flight the row shows a compact spinner and the pending sentence rides a visually hidden node, so the region still announces what is happening without the text flickering in and out.

Every value is a copy badge: click to copy, hover says so. Technical ids (zone ids, IPs, ASNs) use the mono face; long prose values (city lists, region chains) render as a soft-wrapping chip instead of a pill.

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue={false} onUpdate:modelValue={() => {}} />
);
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

<!-- api:end -->

## Accessibility

- The modal is a named dialog ("Daylight location"); the strategy strip inside it carries `ariaLabel` = the same title, so the radiogroup is never an unnamed group inside a named popover.
- The strip is a `radiogroup` of `radio` buttons with `aria-checked` and a roving tabindex, so the three strategies are one Tab stop reachable with the arrow keys — the same contract as every other segmented strip in the library.
- The probe's in-flight row is `role="status"` with `aria-live="polite"`: the spinner is decorative and the sentence that explains it is visually hidden rather than absent, so a screen-reader user is told the probe is running and then told its result.
- The failure line is visible text next to a real "Retry" button, so the recovery path is reachable without reading the status region.
- Copy badges announce a copy intent through their own hover copy and are real buttons; the mono and wrap variants only change the face, not the semantics.
- The hemisphere group is a labelled segmented strip ("Hemisphere"), and the resolved-coordinates line is plain prose — it is a readout, not a control, and carries no role.
- The globe picker is an interactive 3D surface; it is a pointer instrument inside the manual pane, and the zone it writes is the same value an internationalised zone list would write, so a host that needs a keyboard-only path should offer its own list rather than rely on the globe.

## Related components

- [SolarLocationSetting](./solar-location-setting.md) — the settings card whose Edit button opens this modal, and the only way in for hosts that do not render the theme panel.
