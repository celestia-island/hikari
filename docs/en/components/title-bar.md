---
title: TitleBar
icon: panel-top
component:
  layer: layer3
  group: window-desktop
  order: 440
  vue: HkTitleBar
  rust: TitleBar
---

# TitleBar

`HkTitleBar` is the caption bar of a hybrid-shell window — a Tauri custom titlebar or an Electron frameless frame. It renders an app icon, a title and a subtitle on the left, a spacer, and a cluster of caption buttons on the right (optional custom actions, then minimize, maximize / restore and close), and it **emits** the three intents instead of touching a shell API. Hikari stays dependency-free: the host wires `minimize` / `toggle-maximize` / `close` to its own window.

Dragging is pure CSS — `app-region: drag` on the bar — plus the `data-tauri-drag-region` attribute Tauri's injected handler keys off. The bar marks itself with hikari's deep drag region so the whole surface drags and double-click-maximizes, while the interactive children keep their own pointer semantics.

- A bare cluster of the three buttons, without a title, is [WindowControls](./window-controls.md) — the two are siblings, not a composite: this component draws its own buttons and does not mount that one.
- An in-app header inside a page is `AdminHeader` / `PageHeader`; a title bar is window chrome and only applies where the host owns the frame.
- The Rust form, `TitleBar`, mirrors the same DOM and the same three captions; its documented deltas are the subject of the last section.

## Import

```tsx
import { HkTitleBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TitleBar, TitleBarAction
use hikari_components::prelude::*; // TitleBarProps, rsx!, VNode
```

`HkTitleBar` is the barrel's default export (the legacy alias `HTitleBar` points at the same module); the caption strings resolve through the library i18n context, not props. `TitleBar` is a plain function at the crate root — `TitleBar(TitleBarProps { … })` — and `TitleBarAction` (the custom-action record) is at the crate root too, **not** in the prelude, while `TitleBarProps` is.

## Title, subtitle, icon and slots

`title` and `subtitle` are two text spans in the left block; `subtitle` renders only when it is truthy. `icon` is an **`<img src>` URL**, not a node: it renders `.hk-titlebar-icon` with `alt=""` — the icon is decoration, the name comes from the text beside it. An empty `icon` renders no `<img>` at all.

The `left` slot **replaces** the whole default title block rather than augmenting it — that is the escape hatch for a host that wants breadcrumbs or a status light in the caption. The `actions` slot renders inside `.hk-titlebar-actions` *before* the custom action buttons and the captions, so a host-supplied control sits left of the three window buttons.

```hikari tsx
import { HkTitleBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "520px" };

export default () => (
  <div style={frame}>
    <HkTitleBar title="Shittim Chest" subtitle="admin" />
    <HkTitleBar title="Maximized" maximized />
    <HkTitleBar title="Only close" showMinimize={false} showMaximize={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:520px",
        TitleBar { title: "Shittim Chest".to_string(), subtitle: "admin".to_string() }
        TitleBar { title: "Maximized".to_string(), maximized: true }
        TitleBar { title: "Only close".to_string(), show_minimize: false, show_maximize: false }
    }
}
```

Both cards are the same three bars, and the snapshot shows exactly what the markup contract promises: the second bar carries `data-maximized="true"` and its second button reads `aria-label="Restore"` with the stacked-rectangle glyph; the third carries only minimize and close. Note the **maximize button's label follows `maximized`** in both forms — the state is a controlled prop on each side, so the host flips it when the shell reports a resize.

## Caption buttons and custom actions

`showMinimize` / `showMaximize` / `showClose` are three independent booleans, all defaulting to `true`; the render order is custom actions, minimize, maximize/restore, close, and it never reorders — the sheet's `:last-child` corner radius depends on close being last. Only the close button carries the extra `hk-titlebar-btn-close` class (the squared window corner).

`customActions` is an array of `{ id, label, icon? }`: each renders a `button.hk-titlebar-btn` to the **left of minimize**, with `label` used as both `title` and `aria-label`, and a press emits `action` with that `id`. The icon is rendered as a node, so the host passes whatever glyph it wants. Every button calls `stopPropagation` before emitting, so a caption press never reaches the bar's own gestures.

```hikari tsx
import { HkTitleBar } from "@celestia-island/hikari";
import { Copy } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

export default () => (
  <div style={frame}>
    <HkTitleBar
      title="Console"
      customActions={[
        { id: "copy-link", label: "Copy session link", icon: <Copy size={14} /> },
      ]}
      onAction={(id: string) => { void id; }}
    />
  </div>
);
```

```hikari rust
let custom = vec![TitleBarAction {
    id: "copy-link".to_string(),
    label: "Copy session link".to_string(),
    icon: None,
}];

rsx! {
    div { style: "width:520px",
        TitleBar { title: "Console".to_string(), custom_actions: custom }
    }
}
```

The custom action is where the two forms differ visibly: Vue renders `a.icon` as a node inside the button, the mirror takes an `Option<Element>` and here passes `None`, so the Rust button is empty apart from its `aria-label`. Neither implementation ships a default glyph for a custom action — supply one, or the button is an unlabelled-looking rectangle with a tooltip.

**[D] two deliberate deltas.** First, the caption tooltips: Vue reads its preset bundle's `hikari::titleBar.*` keys; the mirror reads `components.hk.titleBar.{minimize,maximize,restore,close}` through `hikari_i18n::t` with Vue's English words as fallbacks. Until a locale bundle carries those four keys every locale renders the English captions, which are the words Vue shows — so the English DOM is identical and a bundle that adds the keys localizes the mirror. Second, a host `class` is appended after `hk-titlebar` by the mirror, where Vue merges the fallthrough class itself; the rendered class list ends up the same.

One more delta worth stating plainly, because it looks like a bug in a snapshot: **a caption whose callback is absent renders enabled and does nothing** in both forms. That is Vue's `emit` with no listener, and the mirror deliberately copies it — hiding is the `show_*` props' job. (Its sibling [WindowControls](./window-controls.md) takes the opposite decision and disables what it cannot wire.)

**The window mask** (2026-12-24). While a window is open the bar wears the same mask every `.hk-chrome-band` wears: its title wing blurs under a translucent plate and stops taking clicks, the bar keeps dragging (the plate is the bar's own `::before` box, so the press resolves to the bar and the deep drag region matches), and ONLY the three caption buttons are spared through `.hk-chrome-band-free` — a window always stays closable. The `actions` slot and `customActions` are host page actions and stay under the plate. See [WindowControls](./window-controls.md) for the contract; the Rust mirror has no band and no mask (the flag is the Vue popup manager's).

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `icon` | `String` | `""` | — |
| `maximized` | `Boolean` | `false` | — |
| `showMinimize` | `Boolean` | `true` | — |
| `showMaximize` | `Boolean` | `true` | — |
| `showClose` | `Boolean` | `true` | — |
| `customActions` | `Array as () => { id: string; label: string; icon?: unknown }[]` | `() => []` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `minimize` | — |
| `toggle-maximize` | — |
| `close` | — |
| `action` | `string` |

### Rust

**Props** — `TitleBar`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Caption text (Vue default `""`). |
| `subtitle` | `String` | `""` | Secondary caption text (Vue default `""`; empty omits the span). |
| `icon` | `String` | `""` | App icon URL rendered left of the title (Vue: `icon` is the `<img>` `src`, NOT a node). |
| `maximized` | `bool` | `false` | Controlled maximized state (Vue: the `maximized` prop). |
| `show_minimize` | `bool` | `true` | Render the minimize caption (Vue default true). |
| `show_maximize` | `bool` | `true` | Render the maximize/restore caption (Vue default true). |
| `show_close` | `bool` | `true` | Render the close caption (Vue default true). |
| `custom_actions` | `Vec<TitleBarAction>` | `[]` | Extra icon buttons rendered left of minimize; each reports its id through `on_action` (Vue: `customActions`). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `left` | `Option<Element>` | `None` | Replaces the default title block entirely (Vue: the `left` slot). |
| `actions` | `Option<Element>` | `None` | Content rendered BEFORE the custom actions (Vue: the `actions` slot). |
| `on_minimize` | `Option<EventHandler<MouseEvent>>` | `None` | Minimize request (Vue: the `minimize` emit). |
| `on_toggle_maximize` | `Option<EventHandler<MouseEvent>>` | `None` | Maximize/restore request (Vue: the `toggle-maximize` emit). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Close request (Vue: the `close` emit). |
| `on_action` | `Option<EventHandler<String>>` | `None` | A custom action button was clicked; carries its id (Vue: the `action` emit). |

<!-- api:end -->

## Accessibility

- Every caption is a real `<button type="button">` carrying both a `title` and an `aria-label` with the same string, so the tooltip and the accessible name never disagree: "Minimize", "Maximize" or "Restore", "Close". The label follows the controlled `maximized` prop, so a maximized window's middle button announces "Restore".
- The glyphs are decoration: they are injected as trusted static markup on a `style="display:contents"` host with `aria-hidden="true"` on the `<svg>`, so they add nothing to the name and take no box in the layout.
- The app icon is `<img alt="">` — explicitly decorative. A window whose only identity is the icon needs the `title` prop, or a `left` slot with real text.
- A custom action's name is its `label`, used for both `title` and `aria-label`. An empty `label` leaves the button nameless, and the mirror's `icon: None` case leaves it with no visible content either.
- The bar root is a `<div>` with no role: it is not a toolbar and does not manage focus. Tab order runs through the buttons in render order (custom actions, minimize, maximize, close), and the close button is the last stop before the page's next region — which is what a user expects at the top-right corner.
- The bar's own source comment says text selection is disabled across the surface (captions are chrome, not content), so do not rely on selecting the caption text; the mirror copies the same rule through the shared sheet.
- Dragging is a pointer gesture with no keyboard equivalent; the host's own shell shortcuts (and the three buttons) are the keyboard path. The mirror renders the same `data-drag-region` marker but adds no JS drag logic — the platform's CSS drag region is the whole mechanism on both sides.

## Related components

- [WindowControls](./window-controls.md) — the standalone minimize / maximize / close cluster for hosts that already have their own caption row.
