---
title: StatusBar
icon: activity
component:
  layer: layer3
  group: page-scaffold
  order: 703
  parent: admin-shell
  vue: HkStatusBar
  rust: StatusBar
---

# StatusBar

`HkStatusBar` is the footer band's status pill: a traffic-light dot, the served panel version and (optionally) the engine version, with a details card on demand that lists the link's state and latency, with a second line under the milliseconds naming the protocol tier, network region and AS number, plus retry progress and any extra rows a host adds. It is the bar that tells a console operator whether the thing they are looking at is still talking to the thing behind it.

- Reach for it as the `footer` slot of [AdminShell](./admin-shell.md) / [FaceShell](./face-shell.md) — a fixed band reserved at the bottom of the frame — or as a bare pill inside a band the host already owns (`standalone={false}`).
- `compact` collapses it to the dot alone for phones and narrow footers; the state then rides the accessible name and the detail rows move into the card.
- A pill that states a *link* without any version rows is `StatusPill`; a single row of key/value pairs is `StatusRow`.

## Import

```tsx
import { HkStatusBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusBar, StatusBarProps, StatusBarConnection, StatusBarExtraDetail
use hikari_components::prelude::*; // rsx!, VNode, VElement, event_handler
```

`HkStatusBar` is in the Vue barrel as itself and as `HStatusBar`; the bar reads the page's data-freshness verdict and the status-message store directly, so most hosts pass nothing beyond the versions and the connection state. On the Rust side `StatusBar` is a **crate-root** component with preluded props; `StatusBarConnection` (the five states) and the extra-detail shape are crate-root too.

## The pill, the versions and the connection state

`version` is the panel's own version line and defaults to `0.1.0`. `engine_version` adds a second labelled cell and is hidden when absent; `panel_build_hash` and `engine_build_hash` merge into their lines through the family's set-based rule — every whitespace token of the version line and then the stamp is keyed, and a duplicate is dropped, so no pair of inputs can print one identity twice while a *different* commit always stays visible (that drift is the stale-embed signal worth seeing).

`connection_status` is one of `connected`, `degraded`, `reconnecting`, `connecting`, `disconnected` (the default) or `idle`, and it is what the dot paints: green for a healthy link, **yellow** for a degraded one, amber for a reconnecting or connecting one, red for a disconnected one, and the neutral gray for `idle`. `idle` is the shell-is-alive-but-no-session resting light a login page wears.

`degraded` is the first-class "the link still works, but badly" state: a fallback lane won the race, or the round-trip is poor. Red stays reserved for "no lane works at all" — a slow-but-working link used to be painted red, which read as a fault the operator could not fix.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkStatusBar version="0.12.3+7c1e2a4" engineVersion="0.4.0+91ab7de" connectionStatus="connected" latencyMs={18} standalone={false} />
    <HkStatusBar version="0.12.3" connectionStatus="reconnecting" attemptNumber={2} countdown={4} standalone={false} />
  </div>
);
```

```hikari rust
fn band() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3+7c1e2a4".to_string(),
        engine_version: Some("0.4.0+91ab7de".to_string()),
        connection_status: StatusBarConnection::Connected,
        latency_ms: Some(18.0),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {band()} } }
```

The first card is the healthy shape — two version cells and a green dot. The second is mid-reconnect, where the card would show the retry row with the attempt budget and the rolling countdown. The mirror spells the same fields in snake case and takes the merged values directly, because `connectionInfo` is flattened there.

## The degraded light

A degraded link is stated, not hidden. The pill turns YELLOW, its status word reads "Connection degraded", and the details card adds no explanatory row under that word (the italic hint row retired 2026-12-29 — the heading word alone carries the verdict). The light deliberately does **not** retry on a press (there is nothing to retry: the lane answered), it grows no retry ladder and no "Click to retry" row, and the recovery flash still belongs to the green light alone — coming back from degraded to healthy is a real recovery and blinks; the first connect of the component's life still stays quiet.

The verdict is the probe's, and both runtimes fold it the same way. Vue paints degraded when the probe's state is `degraded`, when a connected probe flags `degraded: true` (a fallback lane won the race), or when the derived quality is `poor`; `useConnectionInfo` performs the same fold for `HkConnectionInfo.state`. The mirror carries the same three states (`StatusBarConnection::Degraded`, `ConnectionStateInput::Degraded`, `ConnectionInfoState::Degraded`) and the same two probe verdicts as props (`degraded: bool`, `quality: Option<String>`). A host that only knows a round-trip in milliseconds does not have to classify it: the shared latency ladder does — `<= 120ms` excellent, `<= 350ms` good, `<= 900ms` fair, above that poor — and it is the same ladder the latency chip's ink rides.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar version="0.12.3" connectionStatus="degraded" latencyMs={640} standalone={false} />
);
```

```hikari rust
fn degraded_pill() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        connection_status: StatusBarConnection::Degraded,
        latency_ms: Some(640.0),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {degraded_pill()} } }
```

The card above is the yellow shape: one pill, one 640ms round-trip, no retry anywhere.

## The details card: state, latency summary and retries

The card only opens when the host asks: `popup_open` is controlled in the mirror and owned internally in Vue, and a press on the pill is the same "ask to open and, when the mode allows it, retry" semantic in both. Inside, the heading is always a definite state — never a "fetching" placeholder — the version rows show up front, and the probe-dependent pieces (retry, the transport line under the latency, extra details) join only once their facts exist.

`transport_tier` is now the protocol label in the summary line under the latency chip, not a standalone row. The sentinel value `none` (and `unknown`) suppresses the whole transport line, which is what a desktop shell passes when "connected" only means the local face is up and there is no transport to describe. `region`, `asn` and `is_localhost` keep their facts in that second line as `region · AS<n> · Local`; the region is still the caller's ASN-derived analysis — this change only moves where it renders and changes neither the verdict nor its data source. `attempt_number` / `max_retries` / `countdown` fill the retry row. `extra_details` appends host rows (a gateway endpoint, a registry) after the version rows.

The metadata column is capped at `min(200px, 45vw)` and right-aligned; the protocol label keeps its width while the network cell truncates with an ellipsis and the full sentence stays readable through its `title`. While connecting, the label reads `Probing...` and wears the warning tint. With the `none`/`unknown` sentinel the whole transport line is suppressed (as before); a latency chip, when present, still stands alone.

The latency chip's ink rides the same ladder the degraded verdict uses: `<= 120ms` and `<= 350ms` read as healthy, `<= 900ms` wears the warning tint, and only a slower round-trip turns red — a 100ms panel over a slow uplink is not a fault.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar
    version="0.12.3"
    connectionStatus="connecting"
    transportTier="ws"
    latencyMs={42}
    attemptNumber={1}
    countdown={2}
    onRetry={() => {}}
    extraDetails={[{ key: "gateway", label: "Gateway", value: "gw-01.example" }]}
  />
);
```

```hikari rust
fn card_rows() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        connection_status: StatusBarConnection::Connecting,
        transport_tier: Some("ws".to_string()),
        latency_ms: Some(42.0),
        attempt_number: Some(1),
        max_retries: Some(3),
        countdown: Some(2.0),
        extra_details: vec![StatusBarExtraDetail {
            key: "gateway".to_string(),
            label: "Gateway".to_string(),
            value: "gw-01.example".to_string(),
            ..Default::default()
        }],
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {card_rows()} } }
```

The card above is the "facts are arriving" shape: a latency with its protocol summary beneath it, a retry budget with a countdown, and one host-supplied row. The connection row is always the heading; everything else appears as its facts exist.

## Standalone band, compaction and the deltas

`standalone` (default `true`) wraps the pill in the shell's own `footer.s-status-bar` band, fixed to the bottom of the viewport with the toolbar z-index — that is the shape the shell's `footer` slot wants. `standalone={false}` returns just the pill so a host that owns its footer can seat it in its own bar.

`compact` collapses the pill to the dot: no inline status text (a standing direction — the state rides the accessible name instead) and the version rows move into the card. `inline_versions` re-shows the version rows even while compact, for wide footers that share the band with a centered switcher; the sheet folds them away again below 1024px, where the switcher's width wins.

**[D]** The mirror's deltas, as its own header states them: `connectionInfo` is flattened into the props the host merges; there is **no hover open/close timer and no touch engine** — the mirror keeps the tap semantic on `click` and lets the host drive `popup_open` from its own pointer events; the recovery flash is a controlled `recovered` flag computed by `status_bar_recover_flash` rather than a 1200ms internal timer; the retry countdown uses the mirrored digit component, but the version cell has no marquee mirror, so a long branch identity clips instead of scrolling; region names resolve through the i18n key then the raw code; and the Vue lucide glyphs map onto the packed lucide members the `MdiIcon` names draw. Vue also reads the status-message store itself, while the mirror takes `actions` as an element slot.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar
    version="0.12.3"
    engineVersion="0.4.0"
    connectionStatus="connected"
    standalone={false}
    compact
    inlineVersions
    dataStatus="stale"
    dataLanes={[{ key: 1, label: "Providers list", lastOkAt: 1_700_000_000 }]}
    onRefreshData={() => {}}
  />
);
```

```hikari rust
fn compact_pill() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        engine_version: Some("0.4.0".to_string()),
        connection_status: StatusBarConnection::Connected,
        standalone: false,
        compact: true,
        inline_versions: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {compact_pill()} } }
```

The Vue card is the compact-but-inline shape with a stale-data verdict — the yellow light and the re-run action belong to Vue's freshness channel, which the mirror does not carry (it has no lane props). The Rust card is the same pill without the band, showing the two rows kept inline.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0"` | — |
| `engineVersion` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `panelBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `engineBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `connectionStatus` | <code>String as PropType&lt; "connected" &#124; "degraded" &#124; "reconnecting" &#124; "disconnected" &#124; "connecting" &#124; "idle" &gt;</code> | `"disconnected"` | — |
| `connectionInfo` | <code>Object as PropType&lt;HkConnectionInfo &#124; null&gt;</code> | `null` | — |
| `standalone` | `Boolean` | `true` | — |
| `compact` | `Boolean` | `false` | — |
| `inlineVersions` | `Boolean` | `false` | — |
| `onRetry` | `Function as PropType<() => void>` | `undefined` | — |
| `latencyMs` | `Number` | `null` | — |
| `transportTier` | `String as PropType<string>` | `undefined` | — |
| `attemptNumber` | `Number` | `undefined` | — |
| `countdown` | `Number` | `undefined` | — |
| `extraDetails` | `Array as PropType< Array<{ key: string; icon?: unknown; label: string; value: string }> >` | `undefined` | — |
| `dataStatus` | <code>String as PropType&lt;"idle" &#124; "fresh" &#124; "stale"&gt;</code> | `undefined` | — |
| `dataLanes` | `Array as PropType<Array<{ key: number; label: string; lastOkAt: number }>>` | `undefined` | — |
| `onRefreshData` | `Function as PropType<() => void>` | `undefined` | — |
| `statusMessages` | <code>Array as PropType&lt;readonly HkStatusMessageRow[] &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**Props** — `StatusBar`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `has_connection_info` | `Option<bool>` | `None` | Whether Vue's `connectionInfo` object exists (`None` derives it from the flattened fields; see the header's flattening delta). |
| `version` | `String` | `"0.1.0".to_string()` | The served panel version line (Vue default `"0.1.0"`). |
| `engine_version` | `Option<String>` | `None` | The engine's version line; `None` hides the engine row. |
| `panel_build_hash` | `Option<String>` | `None` | The panel's build stamp (merged once with `version`). |
| `engine_build_hash` | `Option<String>` | `None` | The engine's build stamp. |
| `connection_status` | `StatusBarConnection` | `StatusBarConnection::Disconnected` | Connection state. |
| `quality` | `Option<String>` | `None` | Probe quality (<code>excellent &#124; good &#124; fair &#124; unknown &#124; …</code>). |
| `latency_ms` | `Option<f64>` | `None` | Round-trip latency in ms. |
| `transport_tier` | `Option<String>` | `None` | Transport tier (`ws` / `http` / `none` / `unknown` …); `None` reads as `ws`, like Vue's `props.transportTier ?? info.tier ?? "ws"`. |
| `attempt_number` | `Option<u32>` | `None` | Retry attempt number (the retry row renders while connecting). |
| `max_retries` | `Option<u32>` | `None` | The retry budget (defaults to 3, like Vue). |
| `countdown` | `Option<f64>` | `None` | Countdown seconds until the next retry. |
| `region` | `Option<String>` | `None` | The probed network region code. |
| `asn` | `Option<u32>` | `None` | The probed AS number. |
| `is_localhost` | `bool` | `false` | The panel is a local one (no transport/region facts). |
| `standalone` | `bool` | `true` | Render the shell's own `footer.s-status-bar` band (Vue default true); `false` renders the tag alone for a host that owns its footer. |
| `compact` | `bool` | `false` | Collapse the pill to the bare dot (the version rows move into the details card via the sheet's `[data-compact]` rule). |
| `inline_versions` | `bool` | `false` | Keep the version rows inline even when `compact` — the sheet's `[data-compact][data-inline-versions]` rule shows what `[data-compact]` alone hides, and folds them back below 1024px (the mirrored sheet carries the fold). |
| `extra_details` | `Vec<StatusBarExtraDetail>` | `[]` | Extra rows appended after the version rows. |
| `popup_open` | `bool` | `false` | CONTROLLED details-card visibility (Vue: `popupOpen`). |
| `popup_touch_opened` | `bool` | `false` | Whether the open card was opened by a TAP — Vue uses it to close on an outside tap instead of the mouseleave timer (touch has no hover model). |
| `popup_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor the card against (`feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `recovered` | `bool` | `false` | CONTROLLED recovery-flash flag (Vue: the `recovering` ref); see `status_bar_recover_flash`. |
| `actions` | `Option<Element>` | `None` | The host's action cluster for the card's header row (Vue: the `actions` slot). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | Retry requested (Vue: `props.onRetry`). |
| `on_popup_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired card state (Vue: the popover's `update:modelValue`, plus the hover/tap engines the mirror leaves to the host). |

<!-- api:end -->

## Accessibility

- The pill is a `role="button"` element with `tabindex="0"` and an `aria-label` describing the link state; in compact mode that label is also where the state text lives, so the dot is never the only carrier of the meaning. That name speaks the degraded word too ("Connection degraded · 0.12.3"): a yellow dot alone would leave a screen-reader user with a colour and no verdict.
- The version cells carry `title` attributes with the full text, so a clipped branch identity is still readable on hover and by a screen reader that reads the title, even where the marquee would otherwise scroll it.
- The countdown inside the retry row is the shared rolling digit and is decorative in the same way the screen-identify countdown is — the retry budget is stated in words beside it.
- The details card is a popup surface anchored to the pill, not a modal: it does not trap focus and does not block the page. A host that opens it on a tap should also make the outside-tap dismissal work, because the mirror carries no hover-close timer of its own.
- The band is `position: fixed` at the bottom with the toolbar z-index; reserving its height through the shell (a filled `footer` slot or `footer_height`) is what keeps the last content rows out from under it.
- The page's data verdict — when a host supplies one — outranks nothing: a disconnected link is red and a connecting one amber regardless, and a stale verdict only ever shows on an otherwise healthy light, so the light never lies about the link to report stale data. A degraded link keeps its degraded verdict for the same reason: the page's data lane cannot turn a working-but-slow link green again.

## Related components

- [AdminShell](./admin-shell.md) — the frame whose `footer` slot seats this band, and the component that reserves the band's height under the scroll body.
