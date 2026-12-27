---
title: ConnectionStatus
icon: plug
component:
  layer: layer3
  group: status-feedback
  order: 480
  vue: HkConnectionStatus
  rust: ConnectionStatus
---

# ConnectionStatus

`HkConnectionStatus` is the batteries-included connection footer: a status pill that states the link, an optional second traffic light for a backend, and the three bands of an admin status bar (left, centre, right). It composes `useConnectionProbe` + `useEngineHealth` + `useConnectionInfo` + `HkStatusBar` so a host does not hand-assemble the same footer in every face.

The important property is what it does **not** do: it never touches the network. The probe is injected. When a parent provides `HK_CONNECTION_PROBE`, that probe — and its `retryNow` — is used verbatim; without an injection the shell renders an inert unknown state and never issues a request. The engine-health half is the same shape: a host provides a ref of the `/api/health` envelope through `HK_ENGINE_HEALTH`.

- A status light with no versions, no probe and no bands is `StatusPill`; a single row of key/value pairs is `StatusRow`.
- A row of page actions is [ActionBar](./action-bar.md); this component is a footer, not a toolbar.
- The Rust form, `ConnectionStatus`, is the same shell with the injection **flattened into props** — that is its headline delta, and it is documented below.

## Import

```tsx
import {
  HkConnectionStatus,
  HK_CONNECTION_PROBE,
  HK_ENGINE_HEALTH,
  type HkBackendStatus,
  type HkConnectionProbeSource,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ConnectionStatusProps, ConnectionBackendStatus
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput}; // the fn + the probe enum
```

The Vue barrel exports the component (also as `HConnectionStatus`) and the two injection keys, so a host can provide a probe source. The Rust side needs the block-level `use` from `theme::` before the component can be written in `rsx!`: `ConnectionStatus` is not at the crate root, and its probe enum `ConnectionStateInput` is not in the prelude either — **both** come from `hikari_components::theme`. `ConnectionStatusProps` and `ConnectionBackendStatus` do come from the crate root.

## The bands and the backend light

`standalone` (default `true`) wraps the three bands in the shell's own `footer.s-status-bar`; `standalone={false}` returns the bare fragment, which is what you want when composing the footer into a band the host already owns. Inside, the left band holds the status pill from `HkStatusBar` (passed `standalone={false}`), then the optional `backendStatus` tag, then the `left` slot. The centre band is always present and always empty — it is a spacer the sheet's grid uses. The right band holds the `right` slot.

`backendStatus` is `{ label, state }` with `state` one of `ok` / `warn` / `error` / `unknown`. It renders a `.s-status-bar-tag` with a coloured dot whose colour comes from the state, the label, and the state word; the words come from `hikari::statusBar.backend.<state>` (OK / Degraded / Error / Unknown) so a localized host does not have to pass them.

```hikari tsx
import { HkConnectionStatus, type HkBackendStatus } from "@celestia-island/hikari";

const backend: HkBackendStatus = { label: "Backend", state: "warn" };

export default () => <HkConnectionStatus version="0.1.0" backendStatus={backend} />;
```

```hikari rust
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput};
rsx! {
    ConnectionStatus {
        version: "0.1.0".to_string(),
        probe_state: ConnectionStateInput::Connected,
        latency_ms: Some(12.0),
    }
}
```

Read the two cards together and the page's central delta is visible at once. The TSX card gets **no probe** — nothing provides `HK_CONNECTION_PROBE` in a preview — so the pill is inert and shows the neutral/unknown resting state; the backend tag beside it still renders, because that half is a plain prop. The Rust card is told what the probe would have said (`probe_state: ConnectionStateInput::Connected`, `latency_ms: Some(12.0)`) and therefore paints the connected light and the latency line. **Same component, opposite author**: Vue reads its state from an injected probe, Rust takes it as thirteen explicit props.

## State derivation and the idle override

Both sides fold the same six raw probe states (`connected`, `degraded`, `disconnected`, `connecting`, `reconnecting`, `failed`) into the pill's four (`connected`, `degraded`, `reconnecting`, `disconnected`), and both give `idle` the last word. `degraded` is a verdict of its own rather than a flavour of `disconnected`: the link still answers, so the pill is yellow ("Connection degraded") and never red — red is reserved for "no lane works at all". `idle` pins the light and the status line to the neutral gray resting state — "the shell is alive, no session yet" — **whatever the probe reports**, because that is a statement about the shell rather than a verdict on the link. Sessionless auth surfaces set it; logged-in surfaces never do. Everything else — versions, info rows, actions — keeps the one wiring.

The connection *info* (tier, quality, latency, region, retry counters) is derived, not passed, on the Vue side: `useConnectionInfo` folds the state, falls back to a localhost-aware transport tier (`?? (isLocalhostUrl() ? "local" : "ws")`), derives the quality (the probe's own verdict first, then the shared latency ladder, then the tier table) and the degraded verdict (the probe's flag, the state itself, or a poor quality), defaults the counters with `?? 0` / `?? 3` / `?? null`, and always reports a null `asn`. The mirror ports those steps as pure functions — `connection_info`, `connection_tier`, `connection_quality`, `connection_quality_from_latency`, `connection_quality_derived`, `connection_is_degraded`, `connection_info_state`, `connection_status` / `connection_status_with_probe`, `connection_is_localhost`, `connection_detect_region` — so a Rust host can reproduce any of them exactly.

The degraded verdict deserves the extra sentence, because it is the state an operator most often sees and the one a probe should not have to classify itself: the shell paints degraded when the probe's state is `degraded`, when a connected probe flags `degraded: true` (a fallback lane won the race), or when the derived quality is `poor`. A probe that only knows a round-trip leaves both verdicts empty and the shared ladder answers — `<= 120ms` excellent, `<= 350ms` good, `<= 900ms` fair, above that poor — the same ladder the status bar's latency chip rides.

```tsx
const probe: HkConnectionProbeSource = {
  result: ref<ProbeResult>({
    connected: true,
    state: "degraded",      // the poll lane answered; the push lanes did not
    transportTier: "poll",
    tier: "poll",
    latencyMs: 640,         // classified as "fair" by the shared ladder
    quality: "fair",        // OPTIONAL: the probe's own verdict wins outright
    degraded: true,         // OPTIONAL: a fallback lane won the race
    attemptNumber: 1,
    retryCount: 0,
    retryTotal: 3,
    countdown: 0,
  }),
  retryNow: () => {},
};
app.provide(HK_CONNECTION_PROBE, probe);
```

The mirror takes the same three facts as props — `probe_state: ConnectionStateInput::Degraded`, `degraded: bool`, `quality: Option<String>` — and folds them with `connection_status_with_probe`, so a Rust host reproduces the yellow light without owning a probe object.
The engine-health overlay is the one place the server wins over the local guess: a non-empty `region` other than the backend's `"XX"` unknown sentinel replaces the detected region, and a non-nullish `asn` replaces the local one. That is `merge_engine_network` in the mirror and the `mergedInfo` computed in Vue.

```hikari tsx
import { HkConnectionStatus } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkConnectionStatus idle version="0.1.0" />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput};
rsx! {
    ConnectionStatus {
        idle: true,
        version: "0.1.0".to_string(),
        probe_state: ConnectionStateInput::Reconnecting,
        attempt_number: 2,
        retry_total: 3,
        countdown: 4,
    }
}
```

This is the pair that proves the override. The Rust card is given a *reconnecting* probe with a live retry countdown — and paints the same neutral idle light the TSX card shows, because `idle` wins over the probe on both sides. Set `idle: false` in the mirror and those retry counters surface; that single boolean is the difference between "ready to sign in" and "we are trying again".

## Deltas

- **Injection → props.** `HK_CONNECTION_PROBE` / `HK_ENGINE_HEALTH` become explicit props on the mirror (`probe_state`, `transport_tier`, `latency_ms`, `degraded`, `quality`, `attempt_number`, `retry_total`, `countdown`, `engine_version`, `engine_build_hash`, `engine_region`, `engine_asn`, `locale`, `localhost`, `on_retry`), whose defaults are the inert probe verbatim. No context lookup, no fetch, ever.
- **A quirk kept verbatim.** The Vue shell passes `attemptNumber` as the info hook's `retryCount` as well (`ProbeResult.retryCount` is the deprecated alias). The mirror reproduces that wiring — `retry_count: Some(props.attempt_number)` — so a host reading the retry counter sees the same number on both sides.
- **Two host facts become props.** `detectRegion()` reads `navigator.language` and `isLocalhostUrl()` reads `window.location.hostname` in Vue; a wasip2 host has neither, so the mirror takes `locale` (default `"en"`) and `localhost` (default `false`).
- **Network overlay shape.** Vue merges a `network` object when the health envelope carries one; the mirror takes `engine_region` / `engine_asn` as two optional props, and either being present means the network object existed. A network object with neither field merges nothing anyway, so the outcomes agree.
- **[D] `inlineVersions` is Vue-only.** `HkStatusBar` has a compact-mode option to keep the version rows inline under 1024px; `HkConnectionStatus` forwards it, but the mirror's `ConnectionStatusProps` has no such field and its `StatusBar` call does not pass one. A Rust footer in compact mode therefore folds the versions like the default, whatever the host wanted.
- **[D] i18n keys.** The backend words read `components.hk.statusBar.backend.{ok,warn,error,unknown}` in Rust against Vue's `hikari::statusBar.backend.*`, with the same English fallbacks (OK / Degraded / Error / Unknown).
- **Staleness.** The Vue shell reads the page's data-freshness store (`useDataFreshness`) and forwards `dataStatus` plus the stale lanes, so the pill can turn yellow when a polling lane falls behind. The mirror has no store and models none of it — a Rust footer reports the link, not the page's data.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0"` | — |
| `panelBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `backendStatus` | <code>Object as PropType&lt;HkBackendStatus &#124; undefined&gt;</code> | `undefined` | — |
| `standalone` | `Boolean` | `true` | — |
| `compact` | `Boolean` | `false` | — |
| `inlineVersions` | `Boolean` | `false` | — |
| `idle` | `Boolean` | `false` | — |

### Rust

**Props** — `ConnectionStatus`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0".to_string()` | The served panel version line (Vue default `"0.1.0"`). |
| `panel_build_hash` | `Option<String>` | `None` | — |
| `backend_status` | `Option<ConnectionBackendStatus>` | `None` | The secondary backend traffic light (Vue: `backendStatus`). |
| `standalone` | `bool` | `true` | Render the shell's own `footer.s-status-bar` band (Vue default true). |
| `compact` | `bool` | `false` | Forwarded to the StatusBar — collapse the pill to the bare dot. |
| `idle` | `bool` | `false` | Resting override: pins the light to the neutral idle state whatever the probe reports (sessionless surfaces set it). |
| `probe_state` | `ConnectionStateInput` | `ConnectionStateInput::Disconnected` | — |
| `transport_tier` | `Option<String>` | `Some("unknown".to_string())` | Canonical transport tier (INERT sentinel: `"unknown"`). |
| `latency_ms` | `Option<f64>` | `None` | — |
| `quality` | `Option<String>` | `None` | The probe's own quality verdict (Vue: `ProbeResult.quality`), when the transport measured one — it wins over the latency ladder. |
| `degraded` | `bool` | `false` | The probe's degraded verdict (Vue: `ProbeResult.degraded`): the link still answers, but only through a fallback lane or with a poor round-trip. |
| `attempt_number` | `u32` | `0` | 1-based connect-attempt counter (also wired as the hook's `retryCount` — the deprecated-alias quirk, kept verbatim). |
| `retry_total` | `u32` | `0` | — |
| `countdown` | `u32` | `0` | Seconds until the next automatic probe attempt. |
| `engine_version` | `Option<String>` | `None` | — |
| `engine_build_hash` | `Option<String>` | `None` | — |
| `engine_region` | `Option<String>` | `None` | Server-reported region (`XX` is the unknown sentinel, ignored). |
| `engine_asn` | `Option<u32>` | `None` | — |
| `locale` | `String` | `"en".to_string()` | `detectRegion`'s input (Vue: `navigator.language`; wasip2 default `en`). |
| `localhost` | `bool` | `false` | `isLocalhostUrl()`'s verdict (Vue: `window.location.hostname`). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | `retryNow` (Vue's inert default is a no-op). |
| `left` | `Option<Element>` | `None` | Extras after the status tags (Vue: the `left` slot). |
| `right` | `Option<Element>` | `None` | Extras on the far right (Vue: the `right` slot). |
| `actions` | `Option<Element>` | `None` | Forwarded to the StatusBar's status-row cluster (Vue: the `actions` slot). |

<!-- api:end -->

## Accessibility

- The status pill is a real control, not decoration: the tag is a `<span role="button" tabindex="0">` that opens the details popover. It handles Enter and Space itself (with `preventDefault`), so the whole pill is reachable and operable from the keyboard.
- In `compact` mode the pill collapses to the dot and gets an `aria-label` that spells out the state and both versions; in full mode the labels are visible text, so no `aria-label` is added and the name comes from the content. That name is the same word the visible status line uses, so a degraded link is announced as "Connection degraded" — never as connected, and never as disconnected. That split is what keeps the collapsed form from becoming an unnamed button.
- The backend dot carries its state in **colour only** — the dot span has no `aria-hidden`, but it also has no text, and the state word sits beside it in `.s-status-bar-tag-value`, so the announcement reads "Backend, Degraded" rather than relying on a hue. Keep the `label` short and the state word does the work.
- The centre band is an empty `<div>` with no role and no content; it is purely a grid spacer and contributes nothing to the accessibility tree.
- The `left`, `right` and `actions` slots are forwarded as they are — names, roles and focus order all come from what the host puts inside them. The `actions` slot rides the status row's right edge, which is the only recovery affordance in the popover after the labelled retry was retired.
- When the poll is disconnected and the host wired no action, the popover renders a `role="button" tabindex="0"` "Click to retry" line that handles Enter and Space — so the retry path exists even without a host slot.
- The idle override changes the announcement, not just the paint: an idle shell says it is idle even while a probe is reconnecting, which is the point of the prop and reads correctly to a screen-reader user.

## Related components

- [ActionBar](./action-bar.md) — the other `theme::` container on this layer: a row of actions rather than a footer of state.
