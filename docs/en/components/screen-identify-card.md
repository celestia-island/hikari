---
title: ScreenIdentifyCard
icon: monitor-smartphone
component:
  layer: layer3
  group: window-desktop
  order: 691
  parent: screen-identify
  vue: HkScreenIdentifyCard
  rust: ScreenIdentifyCard
---

# ScreenIdentifyCard

`HkScreenIdentifyCard` is the large numbered card that answers "which screen is this?" — one big square with a black number, an optional screen name under it, and a rolling countdown badge in the corner. It belongs to the screen-identify family whose host ([ScreenIdentifyHost](./screen-identify.md)) mounts it on the ambient HUD layer; the card itself is presentational and paints only what it is given.

- Mount it directly only when the caller already owns both halves the host normally supplies: the payload/countdown state and the layer it parks on. Otherwise mount the host once and trigger flashes through the screen-identify context.
- The card is deliberately theme-proof: a fixed light surface and a black numeral, so a number taped to a wall of displays reads the same in every theme and is recognizable from across a room.
- A small status pill that states a connection, not a screen identity, is `StatusPill` — a different family and a different job.

## Import

```tsx
import { HkScreenIdentifyCard, type ScreenIdentifyPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // ScreenIdentifyCardProps, ScreenIdentifyPlacement, VNode
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkScreenIdentifyCard` is the Vue barrel's default export for the card (alongside the `ScreenIdentifyPlacement` type); the host re-exports the same module. On the Rust side both `ScreenIdentifyCard` and `ScreenIdentifyCardProps` are **crate-root** — no `theme::` path, no extra import, because the card's props are preluded. The `rsx!` block spelling works for it, unlike the `theme::` mirrors elsewhere in this batch:

```rust
rsx! { ScreenIdentifyCard { number: "3".to_string() } }
```

The examples here use the explicit call form (`ScreenIdentifyCard(ScreenIdentifyCardProps { … })`) because they wrap the card in a sized container, and the call form keeps the helper's return type obvious.

## The number, the name and the label

`number` is required and is what the card shouts: a fleet-wide 1-based screen number by convention, though any short label works. The Rust mirror takes it as a `String` because the card only prints it — Vue accepts a number or a string and prints either the same way. `name` is the stable screen name printed underneath (a window label, a room name, a user title); empty or absent and the line does not render.

`label` overrides the composed accessible name. Left unset, the card composes the name from the number and, when present, the name: the localized "Screen {number}" or "Screen {number}, {name}" sentence. A host that wants a different phrasing — a locale with a different word order — should pass `label` rather than restyle the sentence.

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkScreenIdentifyCard number={7} />
    <HkScreenIdentifyCard number={7} name="Studio left" />
    <HkScreenIdentifyCard number="Lobby B" name="Reception" label="Reception display, lobby B" />
  </div>
);
```

```hikari rust
fn cards() -> VNode {
    let bare = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "7".to_string(),
        ..Default::default()
    });
    let named = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "7".to_string(),
        name: Some("Studio left".to_string()),
        ..Default::default()
    });
    let overridden = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "Lobby B".to_string(),
        name: Some("Reception".to_string()),
        label: Some("Reception display, lobby B".to_string()),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bare, named, overridden])
}
rsx! { div { {cards()} } }
```

Three shapes of the same card: number only, number plus name, and an explicit label for the case where the composed sentence would name the screen awkwardly. The middle card's name line is what makes a number legible to someone standing at the machine; the number is what makes it legible from across the room.

## The countdown badge and the corners

`secondsLeft` (Vue) / `seconds_left` (mirror) is the whole countdown contract: greater than zero mounts the rolling digit badge in the corner, zero or absent hides it entirely. There is no prop for the dwell itself — the card does not own a timer, it renders a number the state half computed. That keeps the card usable in a static snapshot and keeps the timing testable without a browser.

`placement` places the card: `bottom-left` (default), `bottom-right`, `top-left`, `top-right`. The value is logical rather than physical, so a right-to-left locale mirrors the left/right pair while the top/bottom edges stay where they are; the sheet keys `inset-inline-*` for the horizontal pair and `top` / `bottom` for the vertical one. On the Rust side `countdown_key` is a mirror-only prop: it is the identity the shared flip registry keys on, so a re-flash of the same number starts the digit from a resting slot rather than animating down from the previous flash. An empty value falls back to the number alone.

```hikari tsx
import { HkScreenIdentifyCard, type ScreenIdentifyPlacement } from "@celestia-island/hikari";

const corners: ScreenIdentifyPlacement[] = ["top-left", "top-right", "bottom-left", "bottom-right"];

export default () => (
  <div>
    {corners.map((placement) => (
      <HkScreenIdentifyCard key={placement} number={4} name="Wall 4" secondsLeft={2} placement={placement} />
    ))}
  </div>
);
```

```hikari rust
fn corners() -> VNode {
    let top_left = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "4".to_string(),
        name: Some("Wall 4".to_string()),
        seconds_left: 2,
        placement: ScreenIdentifyPlacement::TopLeft,
        ..Default::default()
    });
    let bottom_right = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "4".to_string(),
        name: Some("Wall 4".to_string()),
        seconds_left: 2,
        placement: ScreenIdentifyPlacement::BottomRight,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![top_left, bottom_right])
}
rsx! { div { {corners()} } }
```

Two of the four corners, each with two seconds left. The `data-placement` attribute each card carries is what the sheet keys the corner geometry on, so the value and the visible position cannot drift.

## Presentational by contract, and the host's job

The card owns nothing: it paints the number, the name and the seconds it was handed and returns. Everything that makes an identify *feel* like an identify — the dwell, the tick, the auto-dismiss, the restart on a second request, the layer that keeps the card above windows — belongs to the state half and to the host. That split is why the same card can be used in a static documentation preview, in a test, and in the live app with no behavioural branch.

**[D]** The mirror passes the countdown through the crate's own digit component and therefore names its generated DOM the same way; what it cannot reproduce is the remount Vue gets for free — which is exactly the reason `countdown_key` exists. The accessible label is composed from `hikari-i18n` keys (`components.hk.screenIdentify.label` / `labelNamed`) with the same `{number}` / `{name}` substitution Vue performs, and a non-empty `label` wins in both implementations.

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <HkScreenIdentifyCard number={12} name="Board room" secondsLeft={0} placement="bottom-left" />
);
```

```hikari rust
fn held_card() -> VNode {
    let card = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "12".to_string(),
        name: Some("Board room".to_string()),
        seconds_left: 0,
        placement: ScreenIdentifyPlacement::BottomLeft,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {held_card()} } }
```

The zero-second card is the held-open state (`duration_ms: 0` in a request), where the badge is absent because there is no dwell to count down; the card stays until the host dismisses it. Both implementations render exactly this.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `number` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | — | ✓ |
| `name` | `String` | `undefined` | — |
| `secondsLeft` | `Number` | `0` | — |
| `placement` | `String as PropType<ScreenIdentifyPlacement>` | `"bottom-left"` | — |
| `label` | `String` | `undefined` | — |

### Rust

**Props** — `ScreenIdentifyCard`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `number` | `String` | `""` | Fleet-wide screen number (or any short label). |
| `name` | `Option<String>` | `None` | Stable screen name printed under the number (optional). |
| `seconds_left` | `u32` | `0` | Whole seconds left; 0 hides the countdown badge (Vue: `secondsLeft`). |
| `placement` | `ScreenIdentifyPlacement` | `ScreenIdentifyPlacement::BottomLeft` | Screen corner (Vue: `placement`, default `bottom-left`). |
| `label` | `Option<String>` | `None` | Accessible label override. |
| `countdown_key` | `String` | `""` | Mirror-only: identity for the shared `CountdownDigit` flip registry (the same seam `CountdownDigitProps::instance_key` documents). |

<!-- api:end -->

## Accessibility

- The card is `role="status"` named by the composed sentence — "Screen 7" or "Screen 7, Studio left" — or by the explicit `label`. `role="status"` is a polite live region, so the number is announced when the card appears rather than only when something is focused.
- The countdown badge is inside an `aria-hidden` span: it changes every tick, and announcing a ticking number would bury the one announcement that matters. The dwell is meant to be felt, not read.
- The card exposes no focusable element and no click target. A user who needs it gone relies on the dwell ending or on the host's `dismissScreenIdentify`; there is deliberately no close button to tab to.
- The name line is plain text inside the labelled region, not a second name — so a screen reader hears one sentence rather than a number followed by an unlabelled fragment.
- Placement is logical (inline-start aware), so the announcement's position does not change while the visual corner mirrors; hosts positioning sibling chrome in the same corner should use the same logical value.

## Related components

- [ScreenIdentifyHost](./screen-identify.md) — the component that mounts this card on the ambient HUD layer and owns the dwell, the countdown and the trigger channel.
