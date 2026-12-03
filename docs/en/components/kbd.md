---
title: Kbd
icon: keyboard
component:
  layer: layer1
  group: typography
  order: 40
  vue: HkKbd
  rust: Kbd
---

# Kbd

`HkKbd` renders a keyboard shortcut: the string `Ctrl+K` becomes a `<kbd>` holding one `<span>` per key with a `+` separator between them, so a host can style each keycap and the separator independently. It is the one component in the library that ships **no stylesheet** — `.hk-kbd`, `.hk-kbd-{size}`, `.hk-kbd-sep` and `.hk-kbd-key` are semantic hooks, and the chrome (border, radius, background, the keycap shadow) is the host's.

- A shortcut hint at the end of a command row is this component; the row itself is navigation chrome, not a typography component.
- A single glyph that stands in for a key is [HkIcon](./icon.md) with `aria-hidden`, the same visibility model this component uses.
- A tag-like chip that names a token rather than a key is [Tag](./tag.md).

## Import

```tsx
import { HkKbd } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Kbd, KbdSize
use hikari_components::prelude::*; // rsx!, VNode
```

The Rust form is a plain function, `Kbd(KbdProps { … })`, and it renders the same tree: `kbd.hk-kbd.hk-kbd-{size}` with `aria-hidden="true"`, one span per key, a `span.hk-kbd-sep` before every key but the first, and a `span.hk-kbd-key` per key. Like the Vue form it ships an empty stylesheet, so both need the host's CSS for the keycap look.

Both forms sit in the crate root and the prelude, so the examples compile with the library's own glob imports and no extra import line.

## Sizes

Two steps: `sm` and `md` (the default). They are a class and nothing else — `HkKbd` has no stylesheet to attach a size to, so `hk-kbd-sm` and `hk-kbd-md` are the two hooks a host keys its own size rules off.

```hikari tsx
import { HkKbd } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkKbd keys="Ctrl+K" size="sm" />
    <HkKbd keys="Ctrl+K" />
    <HkKbd keys="Ctrl+Shift+K" size="sm" />
    <HkKbd keys="Ctrl+Shift+K" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        Kbd { keys: "Ctrl+K".to_string(),
            size: KbdSize::Sm
        }
        Kbd { keys: "Ctrl+K".to_string() }
        Kbd { keys: "Ctrl+Shift+K".to_string(),
            size: KbdSize::Sm
        }
        Kbd { keys: "Ctrl+Shift+K".to_string() }
    }
}
```

## Splitting and the separator

`keys` is split on `+` and every chunk is trimmed, so `"Ctrl+K"` and `"Ctrl + K"` render identically (two keys), while `"Ctrl+Shift+K"` renders three. An empty chunk is kept: `"A++B"` renders an empty keycap between `A` and `B` — a stray double `+` in a shortcut string is visible rather than silently swallowed. The separator is drawn by the component (`+`, in `span.hk-kbd-sep`), never typed into `keys`.

```hikari tsx
import { HkKbd } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkKbd keys="Ctrl+K" />
    <HkKbd keys="Ctrl + K" />
    <HkKbd keys="Ctrl+Shift+K" />
    <HkKbd keys="Esc" />
    <HkKbd keys="Cmd+Space" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        Kbd { keys: "Ctrl+K".to_string() }
        Kbd { keys: "Ctrl + K".to_string() }
        Kbd { keys: "Ctrl+Shift+K".to_string() }
        Kbd { keys: "Esc".to_string() }
        Kbd { keys: "Cmd+Space".to_string() }
    }
}
```

The first two blocks are byte-different and render the same tree — trimming is what makes a shortcut string from a config file or a translation catalogue safe to pass through unchanged.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `keys` | `String` | — | ✓ |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

### Rust

**Props** — `Kbd`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `keys` | `String` | `""` | The shortcut, `+`-separated (Vue: `keys`, required). |
| `size` | `KbdSize` | `KbdSize::Md` | — |

<!-- api:end -->

## Accessibility

- The whole `<kbd>` is `aria-hidden="true"`. The shortcut is treated as a **visual** affordance that repeats something the surrounding UI already says: a menu row whose accessible name is the command, a tooltip whose text names the gesture. Do not rely on an `HkKbd` to announce anything.
- Because it is hidden from assistive technology, the component is the wrong place to put the *only* copy of a required keystroke. If a keyboard-only path is the only way to do something, say so in text (or in the accessible description of the control), not only in keycaps.
- There is nothing focusable inside: the keys are spans, and the component takes no handlers. A "press this key" affordance that must be operable is a button, and its label can mention the shortcut.
- Trimming is a rendering convenience, not a normaliser: keep `keys` in one canonical order (`Ctrl+Shift+K`, modifiers first) so two spellings of the same gesture do not look different on two screens.

## Related components

- [HkIcon](./icon.md) — a single glyph, also `aria-hidden`-friendly and also unstyled by default.
- [Label](./label.md) — the shared text shell for the row a shortcut sits at the end of.
- [Tag](./tag.md) — a chip for a token, a filter or a theme keyword rather than a keystroke.
