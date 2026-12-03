---
title: Avatar
icon: circle-user-round
component:
  layer: layer1
  group: data-display
  order: 10
  vue: HkAvatar
  rust: Avatar
---

# Avatar

`HkAvatar` is the identity chip: a round, fixed-size surface that either shows a picture or falls back to the first letter of a name. It is the one avatar grammar of the library — the round footprint, the letter chip and the failed-image latch all live here, so every roster, list row and account surface renders a person the same way. Reach for it wherever a person or an organisation is represented without an action attached.

- When the avatar itself is a trigger that opens a menu, use [HkAvatarButton](./avatar-button.md): it composes this same avatar and adds the button semantics.
- A count or a colour dot pinned to a corner of an avatar is [HkCornerBadge](./corner-badge.md), not a variant of this component.
- A short piece of metadata that labels one row — a type, a state — is a [Badge](./badge.md) or a [Tag](./tag.md) chip rather than an avatar.

## Import

```tsx
import { HkAvatar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Avatar, AvatarSize
use hikari_components::prelude::*; // rsx!, VNode
```

The Rust form is a plain function, `Avatar(AvatarProps { … })`. Inside `rsx!` every prop may be omitted, an omitted prop takes its default, and the component's children are not rendered at all — the avatar's content is derived from `src` and `name` alone.

## Sizes

Three steps — `sm`, `md` (the default) and `lg` — carried by `hk-avatar-{size}`: 32px, 40px and 48px square, with a matching font size for the letter chip.

```hikari tsx
import { HkAvatar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkAvatar size="sm" name="Ada Lovelace" />
    <HkAvatar name="Grace Hopper" />
    <HkAvatar size="lg" name="Alan Turing" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        Avatar { size: AvatarSize::Sm, name: Some("Ada Lovelace".to_string()) }
        Avatar { name: Some("Grace Hopper".to_string()) }
        Avatar { size: AvatarSize::Lg, name: Some("Alan Turing".to_string()) }
    }
}
```

## Image and letter fallback

With `src` the component renders an `<img>` whose `alt` is `name`; without it — or once that image has failed to load — it renders the name's first character, upper-cased, in a `span.hk-avatar-fallback` chip. The fell-back letter is the first character of `name` as JavaScript counts characters, and a missing `name` falls to the localised `?` placeholder.

The failed-image latch is per URL: a 404 swaps the broken picture for the very same letter chip the absent-src branch draws, and pointing `src` at a new URL gives the image a fresh attempt. That is what keeps a roster from showing the browser's broken-picture glyph. The Rust mirror renders whatever `src` it is given — it carries no load state, so the snapshot shows the image.

```hikari tsx
import { HkAvatar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkAvatar
      src="data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%237c9cff%22/%3E%3C/svg%3E"
      name="Ada Lovelace"
    />
    <HkAvatar name="格蕾丝·霍珀" />
    <HkAvatar />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        Avatar { src: Some("data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%237c9cff%22/%3E%3C/svg%3E".to_string()), name: Some("Ada Lovelace".to_string()) }
        Avatar { name: Some("格蕾丝·霍珀".to_string()) }
        Avatar {}
    }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `name` | `String` | — | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

### Rust

**Props** — `Avatar`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `src` | `Option<String>` | `None` | Image source; when absent the initial fallback renders. |
| `name` | `Option<String>` | `None` | User name (also the image `alt`). |
| `size` | `AvatarSize` | `AvatarSize::Md` | — |

<!-- api:end -->

## Accessibility

- With an image the avatar is decorative-to-neutral: the `<img alt>` is `name`, so a person's name is announced once and the chip needs no extra label.
- Without an image the fallback chip is plain text — the accessible name becomes the single initial. When the initial is the only thing distinguishing two people in a row, put the full name in the row's own text so the initial is not all that is announced.
- The avatar is not focusable and has no interactive semantics; making it a trigger is [HkAvatarButton](./avatar-button.md)'s job, and that page carries the keyboard story.

## Related components

- [HkAvatarButton](./avatar-button.md) — the same round avatar as a menu trigger.
- [HkCornerBadge](./corner-badge.md) — a dot, a count or a label pinned to an avatar's corner.
- [HkBadge](./badge.md) — a small tone-coded label, for metadata rather than identity.
