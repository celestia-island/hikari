---
title: ThemeToggle
icon: palette
component:
  layer: layer3
  group: window-desktop
  order: 650
  vue: HkThemeToggle
  rust: ThemeToggle
---

# ThemeToggle

`HkThemeToggle` is the header's theme control: one palette button that opens the theme menu. The menu body is the shared [ThemePanelContent](./theme-panel-content.md) — the same component a host renders inline in its own settings surface — and this page owns only the trigger and the popover chrome around it.

The toggle is a **composite**. Its five children each have their own page:

- [ThemePanelContent](./theme-panel-content.md) — the menu body: the color-mode strip, the theme rows and the customize entry.
- [ColorSchemeDialog](./color-scheme-dialog.md) — the "new custom scheme" modal the panel opens.
- [ColorSchemeEditor](./color-scheme-editor.md) — the token form inside that modal.
- [SolarLocationSetting](./solar-location-setting.md) — the daylight-location card for auto mode.
- [SolarLocationEditor](./solar-location-editor.md) — the strategy modal the card and the panel's auto option open.

### When to use it

- Reach for it when the page needs one button that reaches every theme decision: the light/dark/auto mode, the preset and custom themes, and creating a new scheme.
- A host that already owns a settings page takes [ThemePanelContent](./theme-panel-content.md) directly and skips this chrome; the panel is the same component in both places, so a popover and an inline mount never drift apart.
- A single light/dark flip with no theme list is not this component — it carries a whole theme engine behind it.

## Import

```tsx
import { HkThemeToggle } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                       // ThemeToggle
use hikari_components::prelude::*;              // ThemeToggleProps, rsx!, VNode
use hikari_components::theme::ThemeToggle;      // needed inside `rsx!` — see below
```

The Rust component is a plain function, `ThemeToggle(ThemeToggleProps { … })`, and its props type `ThemeToggleProps` **is** in the prelude. What is not reachable is the component itself: `ThemeToggle` is declared in `hikari_components::theme`, and the crate root re-exports only the theme *provider* names (`ThemeProvider`, `use_theme`, …) — not the theme components. Neither the crate glob nor the prelude brings it into scope. Two spellings do not work there and both are errors, not warnings:

```text
error[E0425]: cannot find function, tuple struct or tuple variant `ThemeToggle` in this scope
```

for plain `ThemeToggle { … }` under the engine's own imports, and

```text
error: unexpected token
```

for `hikari_components::theme::ThemeToggle { … }` and for `theme::ThemeToggle { … }` — the `rsx!` macro accepts a bare identifier as a component tag, never a path. The one spelling that compiles is a **block-level `use` inside the fence**, which is what every Rust example below carries.

## One trigger, and what it opens

The trigger is a standard ghost icon button (`HkIconButton`, size from the chrome ladder) with a palette glyph; its only job is opening the menu — mode switching lives inside the menu. It carries `aria-haspopup="menu"`, `aria-expanded` reflecting the menu state, the accessible name from the i18n key `hikari::theme.themes` ("Themes"), and the same string as a native `title`. The class `s-theme-toggle-btn` is a stable consumer/test hook and carries no CSS of its own.

The menu is an `HPopover` anchored to the trigger: `popoverPlacement` defaults to `bottom-end`, and `sheetOnMobile` turns it into a bottom sheet below the mobile breakpoint with the same title. Inside sits `HkThemePanelContent`, with `externalCustomize` and `itemActions` forwarded and the panel's `mode-extra`, `item-leading`, `item-name-suffix`, `item-trailing` and `menu-extra` slots passed straight through — the toggle renders no theme row of its own.

`[D]` The two sides differ in where the open state lives. Vue keeps a private `menuOpen` ref and exposes `closeMenu()`; the Rust mirror is **controlled**: `open` is a prop and every intent — the trigger press, the popover's own backdrop/Escape close, and the panel's `request-close` (a theme was applied, or Customize was pressed) — funnels into `on_open_change(bool)`. The Rust nine also drops `aria-haspopup` / `aria-expanded` / `title` from the trigger, because the mirrored `IconButton` has no attrs passthrough; only its `aria-label` survives. That is a defect against the Vue accessibility contract, not a design choice, and it is listed again under Accessibility.

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle />
    <span>A single palette trigger; the menu holds the mode strip and the theme list.</span>
  </div>
);
```

```hikari rust
use hikari_components::theme::ThemeToggle;
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle { open: false, is_desktop: true }
        span { "A single palette trigger; the menu holds the mode strip and the theme list." }
    }
}
```

## The controlled menu, and the host's channels

Because the Rust open state is a prop, the snapshot is honest in both directions: with `open: false` the trigger renders alone and the menu body is out of the tree; with `open: true` the popover, the panel and the built-in scheme dialog all render. `is_desktop` picks the trigger's rung of the chrome ladder (`ghost/32` on wide screens, `ghost/28` below) — the crate has no live breakpoint, so the host decides which value to pass.

`anchor` is the trigger's measured rect as a `PopoverAnchorRect`. Vue hands `HPopover` the live element ref; the mirror cannot, because the mirrored `IconButton` carries no element-id channel, so the host measures and passes it through `feedback::popover::anchor_rect_from_element_id`. Without an anchor the popover has nowhere to point.

Every panel intent is re-emitted under a flatter name: `on_mode_change`, `on_select_theme`, `on_delete_theme`, `on_scheme_update` (Vue's `update:scheme`, fired after the dialog's own Save already asked to close), `on_open_customize` and the four dialog-editor channels (`on_scheme_dialog_open_change`, `on_scheme_token_change`, `on_scheme_mode_change`, `on_scheme_name_change`, `on_scheme_picker_open_change`). Applying a theme — `addCustomTheme` + `setTheme` in Vue — is the host's step on both sides.

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle popoverPlacement="bottom-start" />
  </div>
);
```

```hikari rust
use hikari_components::theme::ThemeToggle;
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle { open: false, is_desktop: true, popover_placement: PopoverPlacement::BottomStart }
    }
}
```

## Hosting your own customization surface

`externalCustomize` is the escape hatch: with it set, the "Customize" entry emits `open-customize` and closes the menu (in that order) instead of opening the built-in [ColorSchemeDialog](./color-scheme-dialog.md), and the internal dialog is not rendered at all. The Vue component additionally exposes `closeMenu()` so host content living *inside* the menu — a row affordance that opens a second-level window — can dismiss whatever form the menu is in, desktop popover or mobile sheet.

The three per-row slots stay host-customizable: `item-leading` renders in the fixed icon cell of every row so names stay aligned, `item-name-suffix` renders inline right after the resolved name, and `item-trailing` renders quiet trailing content (badges, marks). The row affordances themselves live on the standard action lane; `itemActions` is a callback **prop**, not a slot, because Vue would normalize slot returns into vnodes and destroy the plain action objects.

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import { Sun, Palette } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle
      externalCustomize
      onOpen-customize={() => {}}
      v-slots={{
        "item-leading": () => <Palette size={14} />,
        "item-trailing": () => <Sun size={14} />,
      }}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemeItemScope, ThemeToggle};

rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle {
            external_customize: true,
            item_leading: Some(Callback::new(|_scope: ThemeItemScope| rsx! { span { "◆" } })),
            item_trailing: Some(Callback::new(|_scope: ThemeItemScope| rsx! { span { "☼" } })),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `popoverPlacement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |
| `externalCustomize` | `Boolean` | `false` | — |
| `itemActions` | <code>Function as PropType&lt;(scope: ThemeItemScope) =&gt; HkListRowAction[] &#124; undefined&gt;</code> | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:scheme` | `HCustomTheme` |
| `open-customize` | — |

### Rust

**Props** — `ThemeToggle`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled menu state (Vue: the internal `menuOpen` ref — see the header delta). |
| `popover_placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Popover placement (Vue: `popoverPlacement`, default bottom-end). |
| `is_desktop` | `bool` | `false` | Wide-screen rung of the chrome size ladder (Vue: `useChromeActionSize`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger's measured rect, host-supplied (see the header delta). |
| `current_mode` | `ThemeMode` | `ThemeMode::System` | — |
| `effective_mode` | `crate::theme::color_scheme_editor::SchemeMode` | `SchemeMode::Dark` | — |
| `altitude_deg` | `f64` | `0.0` | — |
| `themes` | `Vec<ThemeListItem>` | `Vec::new()` | — |
| `current_theme` | `String` | `""` | — |
| `external_customize` | `bool` | `false` | The host owns the customization surface (Vue: `externalCustomize`) — the toggle forwards it and re-emits `open-customize`. |
| `scheme_dialog_open` | `bool` | `false` | — |
| `scheme_draft` | `crate::theme::color_scheme_editor::CustomTheme` | `crate::theme::color_scheme_editor::CustomTheme::default()` | — |
| `scheme_mode` | `crate::theme::color_scheme_editor::SchemeMode` | `SchemeMode::Dark` | — |
| `scheme_dark` | `crate::theme::color_scheme_editor::SchemeTokens` | `crate::theme::color_scheme_editor::SchemeTokens::default()` | — |
| `scheme_light` | `crate::theme::color_scheme_editor::SchemeTokens` | `crate::theme::color_scheme_editor::SchemeTokens::default()` | — |
| `scheme_name` | `String` | `""` | — |
| `scheme_open_picker` | `Option<crate::theme::color_scheme_editor::SchemeEditKey>` | `None` | — |
| `mode_extra` | `Option<Element>` | `None` | — |
| `item_leading` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `item_name_suffix` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `item_trailing` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `menu_extra` | `Option<Element>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `solar_editor` | `Option<crate::layout::solar_location_setting::SolarLocationEditorProps>` | `None` | The solar editor, forwarded verbatim to the panel. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | The menu asks to open/close (the trigger press, the popover's own backdrop/Esc close, and the panel's request-close all funnel here). |
| `on_scheme_update` | `Option<EventHandler<crate::theme::color_scheme_editor::CustomTheme>>` | `None` | A theme was applied (Vue: `update:scheme` — re-emitted from the panel's dialog confirm). |
| `on_open_customize` | `Option<EventHandler<()>>` | `None` | Customize pressed while `external_customize` (Vue: `open-customize`). |
| `on_mode_change` | `Option<EventHandler<ThemeMode>>` | `None` | Mode option pressed, forwarded to the panel. |
| `on_select_theme` | `Option<EventHandler<String>>` | `None` | Theme row pressed, forwarded. |
| `on_delete_theme` | `Option<EventHandler<String>>` | `None` | Custom theme delete pressed, forwarded. |
| `on_scheme_dialog_open_change` | `Option<EventHandler<bool>>` | `None` | The built-in dialog's desired open state, forwarded. |
| `on_scheme_token_change` | `Option<EventHandler<crate::theme::color_scheme_editor::SchemeTokenEdit>>` | `None` | The dialog editor's channels, forwarded. |
| `on_scheme_mode_change` | `Option<EventHandler<crate::theme::color_scheme_editor::SchemeMode>>` | `None` | — |
| `on_scheme_name_change` | `Option<EventHandler<String>>` | `None` | — |
| `on_scheme_picker_open_change` | `Option<EventHandler<Option<crate::theme::color_scheme_editor::SchemeEditKey>>>` | `None` | — |
| `on_open_solar` | `Option<EventHandler<()>>` | `None` | The auto option's solar entry was pressed (host flips `open`). |
| `on_solar_strategy_change` | `Option<EventHandler<crate::layout::solar_location_setting::SolarLocationStrategy>>` | `None` | — |
| `on_solar_time_zone_change` | `Option<EventHandler<String>>` | `None` | — |
| `on_solar_hemisphere_change` | `Option<EventHandler<crate::layout::solar_location_setting::SolarHemisphere>>` | `None` | — |
| `on_solar_retry_probe` | `Option<EventHandler<()>>` | `None` | — |
| `on_solar_applied` | `Option<EventHandler<crate::layout::solar_location_setting::SolarLocationStrategy>>` | `None` | — |
| `on_solar_open_change` | `Option<EventHandler<bool>>` | `None` | — |

<!-- api:end -->

## Accessibility

- The trigger takes its accessible name from `hikari::theme.themes` ("Themes") and is a real `<button>`, so it is one Tab stop and activates with Enter and Space.
- Vue marks the trigger `aria-haspopup="menu"` and keeps `aria-expanded` in step with the open state, and mirrors the name into a native `title`. `[D]` The Rust mirror drops all three of those attributes — the mirrored `IconButton` exposes no attrs passthrough, so only `aria-label` reaches the DOM. On the Rust side the menu is announced as an ordinary button whose state never changes; the header of `theme_toggle.rs` records this as a delta to revisit when `IconButton` grows an attrs channel.
- The menu body is the panel's own contract, not the toggle's: its mode strip is a named radiogroup, its theme rows are `role="listitem"` elements with `aria-current` on the active one, and its action lane is a named toolbar. See [ThemePanelContent](./theme-panel-content.md).
- On phones the popover becomes a bottom sheet with the same title, so the surface keeps one name across form factors; there is no separate mobile-only trigger to name.
- Vue's `closeMenu()` is a programmatic affordance, not an announced control: a host that dismisses the menu from inside it moves focus itself, because the toggle wires no focus return.

## Related components

- [ThemePanelContent](./theme-panel-content.md) — the menu body this chrome wraps, and the component to mount inline when the host owns its own settings surface.
