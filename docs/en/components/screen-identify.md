---
title: ScreenIdentifyHost
icon: scan-line
component:
  layer: layer3
  group: window-desktop
  order: 690
  vue: HkScreenIdentifyHost
  rust: ScreenIdentifyHost
---

# ScreenIdentifyHost

`HkScreenIdentifyHost` is the glue that answers "which screen is this?": mount it once per window and any part of the app can ask for a large numbered card to flash in a corner of the display, over everything, for a few seconds. It owns no numbering and no transport — the app decides how screens find each other and what number each one carries; hikari owns the dwell, the countdown, the layer and the card.

- Mount it once, next to the shell chrome — not per page, not per route. A second host would render a second card.
- The card it draws is `HkScreenIdentifyCard`, which is presentational and can be mounted directly when the caller already owns the payload and the layer. Trigger the flash from anywhere through the screen-identify context, not through this component.
- The layer it parks on is the ambient HUD, the same band `AmbientLayer` owns; the host chooses nothing about the layer beyond the corner.

## Import

```tsx
import {
  HkScreenIdentifyHost,
  HkScreenIdentifyCard,
  useScreenIdentify,
  showScreenIdentify,
  dismissScreenIdentify,
  type ScreenIdentifyPlacement,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // ScreenIdentifyHostProps, ScreenIdentifyCardProps, ScreenIdentifyPlacement
use tairitsu_vdom::VElement;        // wrappers around the component call
```

The Vue side is a real component in the barrel plus the three pieces of the state half — `useScreenIdentify` for reactive access, and `showScreenIdentify` / `dismissScreenIdentify` for the imperative call that any module can make. The Rust side differs in kind: `ScreenIdentifyHost` and `ScreenIdentifyCard` are crate-root components (no `theme::` path needed), and the state half is a set of free functions — `show_screen_identify`, `dismiss_screen_identify`, `use_screen_identify` — backed by a `thread_local!` signal rather than a module singleton, because one page is one window.

The one thing to know before writing a fence: the host reads that signal at render time, so an untouched page renders **nothing**. A static example can still demonstrate the card by mounting `ScreenIdentifyCard` directly with a payload, which is what the second section below does.

## Mounting once, and the two halves it joins

The host's entire job is one line in the render: if the state is not active, return an empty vnode; otherwise render `ScreenIdentifyCard` inside `AmbientLayer`. It decides no policy — no transports, no numbering, no app rules.

`placement` is the corner the card parks in: `bottom-left` (the default seat), `bottom-right`, `top-left`, `top-right`. The value is *logical*, so in a right-to-left locale the left/right pair mirrors while the top/bottom edges stay put — "bottom-left" means the corner where reading starts, not the physical corner. `label` is an accessible-name override forwarded to the card; leave it unset and the card composes its own localized name from the number and the optional screen name.

```hikari rust
fn mounted_host() -> VNode {
    let host = ScreenIdentifyHost(ScreenIdentifyHostProps {
        placement: ScreenIdentifyPlacement::BottomRight,
        label: None,
    });
    tairitsu_vdom::VNode::Fragment(vec![host])
}
rsx! { div { {mounted_host()} } }
```

```hikari tsx
import { HkScreenIdentifyHost } from "@celestia-island/hikari";

export default () => <HkScreenIdentifyHost placement="bottom-right" />;
```

The card renders empty because no flash is in flight in a fresh process — that is the correct resting state, not a broken example. Every arm of the contract (idle → show → tick → dismiss) is a pure function on `ScreenIdentifyState`, so a host can unit-test its own wiring without a browser.

## The payload: number, name and dwell

A request carries the fleet-wide `number` (a string on the Rust side — Vue accepts a number or a string and prints either), an optional stable `name` for the line under the number, and an optional `duration_ms`. `None` takes the default dwell of three seconds; `Some(0)` holds the card open until it is dismissed — the "no countdown, I will close it myself" mode a host wants when the card is a confirmation prompt rather than a flash.

Dwells are printed as **whole seconds** through the shared rolling digit, so a value above nine seconds clips its tens digit: identify is meant to be a glance, and the formatter assumes a single-digit remainder. A second `show` while one is in flight does not extend the old deadline — it restarts the flash with the new payload and bumps a generation counter, so the in-flight timer chain notices the mismatch and stops instead of fighting the new one.

**Mount once, then call from anywhere** — `show_screen_identify`
takes a `ScreenIdentifyRequest`:

```rust
use hikari_components::overlay::{
    ScreenIdentifyHost, ScreenIdentifyRequest, show_screen_identify,
};
use hikari_components::prelude::*;

// Mount once per window: the host paints whatever the singleton holds.
rsx! {
    ScreenIdentifyHost {}
    // …the app
}

// from anywhere (a tray button, a board node, a shortcut):
show_screen_identify(
    ScreenIdentifyRequest::new("7").with_name("Wall B"),
);
```

**`ScreenIdentifyRequest`**

| Prop | Description | Type | Default |
| --- | --- | --- | --- |
| `ScreenIdentifyRequest` / `number` | fleet number or any short label | `String` | — |
| `ScreenIdentifyRequest` / `name` | stable screen name line | `Option<String>` | `None` |
| `ScreenIdentifyRequest` / `duration_ms` | dwell; `Some(0)` holds open | `Option<u64>` | `None` → 3000 |


## The card itself, and the runtime the host carries

`HkScreenIdentifyCard` is the visual grammar every host shares: a large viewport-clamped square with a fixed light surface and a black number, so the mark reads from across a room and looks the same in every theme; the number is the only loud element, and the optional screen name and the rolling countdown are corner badges. `seconds_left` above zero mounts the countdown; zero hides the badge entirely. `placement` and `label` behave exactly as on the host, because the host simply forwards them.

**[D]** The state half is where the mirror departs from Vue, and the departures are what a Rust host has to act on. Vue schedules `setTimeout` + `setInterval`; tairitsu has no component-scoped timer hook, so the mirror schedules one `platform::set_timeout` chain through a generation counter, and the tick that crosses the deadline is the one that ends the flash. Two Vue defects are fixed rather than mirrored: a tick could clear the dwell timeout and leave the flash active forever, and a tick could paint a zero remainder one frame early. Held-open flashes (`duration_ms: 0`) schedule no chain in either implementation. The accessible name is composed from `hikari-i18n` keys rather than Vue's i18n context, and the mirror exposes `screen_identify_host_content` as the host's whole decision as a pure function — idle renders nothing, active renders the card on the ambient layer.

```hikari rust
fn identify_card() -> VNode {
    let card = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "3".to_string(),
        name: Some("Studio left".to_string()),
        seconds_left: 3,
        placement: ScreenIdentifyPlacement::TopRight,
        label: None,
        countdown_key: String::new(),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {identify_card()} } }
```

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <HkScreenIdentifyCard number={3} name="Studio left" secondsLeft={3} placement="top-right" />
);
```

This is the card the host draws while a flash is live: the number, the stable name under it, and three seconds on the badge. `countdown_key` is a mirror-only identity for the shared flip registry — the host composes number plus flash generation so a re-flash of the same number starts from a resting slot; an empty value falls back to the number alone, exactly as here.

The ambient layer underneath the card is what makes the mark survive: it rides the HUD band, which paints above every popup including the modal backdrop, and it keeps its own pointer events off so the card never blocks a click. The card carries `role="status"` and the accessible name; the layer deliberately carries no label, because a second landmark for a decorative host would only add noise.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `placement` | `String as PropType<ScreenIdentifyPlacement>` | `"bottom-left"` | — |
| `label` | `String` | `undefined` | — |

### Rust

**Props** — `ScreenIdentifyHost`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `placement` | `ScreenIdentifyPlacement` | `ScreenIdentifyPlacement::BottomLeft` | Screen corner; defaults to the shared bottom-left seat. |
| `label` | `Option<String>` | `None` | Accessible label override forwarded to the card. |

<!-- api:end -->

## Accessibility

- The card is `role="status"` with an `aria-label` composed from the number and the optional name — "Screen 3" or "Screen 3, Studio left" — or from the explicit `label` prop when one is passed. The number span and the name span are plain text inside that labelled status region.
- The countdown badge is `aria-hidden`: the seconds are a visual pacing cue, not information a screen reader needs, and announcing a changing number on a status region would be noise. The dwell is therefore felt, not read.
- Nothing on the card is focusable and the ambient layer above it is pointer-inert, so the flash never steals focus and never intercepts a press. This is why `dismissScreenIdentify` exists as a programmatic path rather than a button.
- Because the host renders nothing when idle, a status region appears in the accessibility tree only while a flash is live — the polite-announcement behaviour a `role="status"` node is meant to have, rather than a permanent empty region.
- The placement value is logical, so it mirrors under a right-to-left locale; the top/bottom edges do not move. A host that positions other chrome near the same corner should use the same logical seat.

## Related components

- [AmbientLayer](./ambient-layer.md) — the HUD band the host parks the card on, and the component that owns painting above every popup, the modal backdrop included.
