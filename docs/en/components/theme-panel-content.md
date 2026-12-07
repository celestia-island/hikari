---
title: ThemePanelContent
icon: palette
component:
  layer: layer3
  group: window-desktop
  order: 651
  parent: theme-toggle
  vue: HkThemePanelContent
  rust: ThemePanelContent
---

# ThemePanelContent

`HkThemePanelContent` is the body of the theme menu, split out of [ThemeToggle](./theme-toggle.md)'s popover: the color-mode strip, the preset and custom theme rows with their host slots, the customize entry, and the extra slot after it. It belongs to the theme-toggle composite because the toggle's popover and every host settings surface render this one implementation.

It talks to the theme engine itself in Vue — `useTheme()` is a singleton — so the owning surface supplies only slots and reacts to two events: `request-close` (a theme was applied or the customize entry was pressed; a popover host closes its layer, an inline host ignores it) and `open-customize` (pressed while `externalCustomize` is set).

### When to use it

- Mount it directly when the host owns its own settings page and wants the theme controls inline rather than behind a button; mount [ThemeToggle](./theme-toggle.md) when one header button is enough.
- The two modals it drives have their own pages: [ColorSchemeDialog](./color-scheme-dialog.md) (with [ColorSchemeEditor](./color-scheme-editor.md) inside) and [SolarLocationEditor](./solar-location-editor.md). The daylight card that used to live in the panel is [SolarLocationSetting](./solar-location-setting.md).
- Because dialogs teleport, hosting this inside any surface — a drawer, a settings tab, a popover — is safe.

## Import

```tsx
import { HkThemePanelContent, type ThemeItemScope } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                                     // (nothing from the crate root)
use hikari_components::prelude::*;                            // ThemePanelContentProps, rsx!, VNode, Element, EventHandler
use hikari_components::theme::{ThemePanelContent, ThemeListItem, ThemeMode};
```

The Rust component lives under `hikari_components::theme`. The crate root re-exports only the theme provider names, so the crate glob and the prelude bring neither the component nor its value types into scope; `ThemePanelContentProps` alone is in the prelude. The block-level `use` above is the **only** spelling that compiles inside `rsx!`:

- plain `ThemePanelContent { … }` under the engine's default imports is `error[E0425]: cannot find function, tuple struct or tuple variant` `ThemePanelContent` `in this scope`;
- `hikari_components::theme::ThemePanelContent { … }` and `theme::ThemePanelContent { … }` are both `error: unexpected token`, because a component tag in `rsx!` must be a bare identifier;
- the named import works, and it must also name the **value types**: `current_mode: ThemeMode` without `ThemeMode` in the `use` list is `error[E0425]: ... not found in this scope`.

## The color-mode strip

The mode group is the library's `HkTabs` in segmented mode — a `radiogroup` of "Auto", "Light" and "Dark" — and pressing one calls `setMode`. In **auto** mode the Light and Dark halves collapse into the group's merged cell: a passive-looking solar-altitude strip showing a sun or moon glyph and the current altitude formatted like `+32.5°`. Pressing that strip drops to manual on whichever side auto currently resolves to (day → light, night → dark), so there is never a separate "resolve" step. The Light and Dark options stay ENABLED in auto mode on purpose: on the degradation path where the merged cell cannot render, a press must still drop out of auto.

The trailing readout is a pure function on the Rust side. `altitude_deg` arrives as a prop and `format_solar_altitude` does the ECMAScript `toFixed(1)` rounding — nearest tenth, ties toward the larger tenth — which is explicitly not Rust's own `{:.1}`. The 60-second re-tick timer and the 700 ms press debounce are host runtime concerns; a stateless mirror owns neither.

```hikari tsx
import { HkThemePanelContent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { width: "320px" };

export default () => (
  <div style={panel}>
    <HkThemePanelContent onRequest-close={() => {}} />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemePanelContent, ThemeMode};
rsx! {
    div { style: "width:320px",
        ThemePanelContent { current_mode: ThemeMode::System, altitude_deg: 32.46 }
    }
}
```

## Theme rows, the customize entry and the extras

Each theme is a standard list row (`role="listitem"`, `tabindex="0"`, `aria-current` on the active one), not a button: selection is the row's wash plus its click/Enter contract. A custom row carries the built-in delete on the standard action lane; the `rows` list is wrapped in a `role="list"` container so the row anatomy reads correctly to assistive technology. The customize entry is the standard compact add tile at the end of the list, and `menu-extra` renders after the panel.

Three scoped slots customize a row's anatomy: `item-leading` renders in the fixed icon cell of every row, `item-name-suffix` renders inline right after the (catalog-resolved) name, and `item-trailing` renders quiet trailing content. Display names resolve through the theme's own `nameI18n` map first and then through `t()`, which falls back to the raw string for anything that is not a message key.

`[D]` The slot payload differs by one field: Vue's `ThemeItemScope` carries `preset` (the resolved preset or custom scheme); the Rust `ThemeItemScope` carries only `id` / `name` / `is_custom`, on the argument that cloning a whole scheme per row per render had no consumer. `itemActions` is a callback prop, not a slot, on both sides — slot returns would be normalized into vnodes and the plain action objects would be destroyed in transit.

```hikari tsx
import { HkThemePanelContent } from "@celestia-island/hikari";
import { Plus } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { width: "320px" };

export default () => (
  <div style={panel}>
    <HkThemePanelContent
      v-slots={{
        "item-name-suffix": () => <Plus size={12} />,
        "menu-extra": () => <p>Display scale lives here.</p>,
      }}
      onRequest-close={() => {}}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemeListItem, ThemePanelContent, ThemeMode};
rsx! {
    div { style: "width:320px",
        ThemePanelContent {
            current_mode: ThemeMode::System,
            themes: vec![
                ThemeListItem { id: "default".to_string(), name: "Default".to_string(), is_custom: false },
                ThemeListItem { id: "custom-1".to_string(), name: "Dusk".to_string(), is_custom: true },
            ],
            current_theme: "default".to_string(),
            altitude_deg: 32.46,
        }
    }
}
```

## The two modals it drives

`externalCustomize` flips the customize entry between the built-in [ColorSchemeDialog](./color-scheme-dialog.md) and the host's own surface: set, the entry emits `request-close` and then `open-customize`, and the internal dialog is not rendered at all. Cleared, pressing the entry opens the dialog; confirming it calls `addCustomTheme` and `setTheme` in Vue and emits `update:scheme` (Rust: `on_scheme_update`) — applying the theme stays with the host.

`solarEditor` is the batteries-included form of the solar-clock entry: the **auto** option gains a hover-revealed "⋯" action plus a right-click menu item, both opening [SolarLocationEditor](./solar-location-editor.md), and the panel emits `solar-applied` after the editor applied a strategy. Outside auto mode the entry is hidden outright rather than greyed — the sun clock only drives the theme in auto, so a permanently dead affordance would be worse than none.

`[D]` Vue keeps both open flags as local refs (`schemeDialogOpen`, `solarEditorOpen`) and re-seeds a draft from the engine on every open; the mirror is controlled, so the dialog's open state, its draft, the edited mode, the dark and light token tables, the name and the disclosed picker all arrive as `scheme_*` props and leave through the matching `on_scheme_*` channels. Re-seeding therefore belongs to the host that owns those props.

```hikari tsx
import { HkThemePanelContent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { width: "320px" };

export default () => (
  <div style={panel}>
    <HkThemePanelContent
      solarEditor
      externalCustomize
      onOpen-customize={() => {}}
      onSolar-applied={() => {}}
      onRequest-close={() => {}}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemePanelContent, ThemeMode};
rsx! {
    div { style: "width:320px",
        ThemePanelContent { current_mode: ThemeMode::Light, altitude_deg: -12.0 }
    }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `externalCustomize` | `Boolean` | `false` | — |
| `itemActions` | <code>Function as PropType&lt;(scope: ThemeItemScope) =&gt; HkListRowAction[] &#124; undefined&gt;</code> | `undefined` | — |
| `solarEditor` | `Boolean` | `false` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:scheme` | `HCustomTheme` |
| `open-customize` | — |
| `request-close` | — |
| `solar-applied` | — |

### Rust

**Props** — `ThemePanelContent`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `current_mode` | `ThemeMode` | `ThemeMode::System` | The stored color mode (Vue: `useTheme().currentMode`). |
| `effective_mode` | `SchemeMode` | `SchemeMode::Dark` | The side auto currently resolves to (Vue: `effectiveMode`). |
| `altitude_deg` | `f64` | `0.0` | The solar altitude in degrees, live from the host clock (the readout itself is pure — see `format_solar_altitude`). |
| `themes` | `Vec<ThemeListItem>` | `Vec::new()` | The full theme list (Vue: `allThemeList`). |
| `current_theme` | `String` | `""` | The applied theme id (Vue: `currentTheme`). |
| `external_customize` | `bool` | `false` | The host owns the customization surface (Vue: `externalCustomize`). |
| `scheme_dialog_open` | `bool` | `false` | The built-in dialog's open state (Vue: the internal `schemeDialogOpen` ref, externalized — see the header delta). |
| `scheme_draft` | `CustomTheme` | `CustomTheme::default()` | The Save payload the dialog confirms with. |
| `scheme_mode` | `SchemeMode` | `SchemeMode::Dark` | The dialog's editor pass-through (see the dialog file). |
| `scheme_dark` | `SchemeTokens` | `SchemeTokens::default()` | — |
| `scheme_light` | `SchemeTokens` | `SchemeTokens::default()` | — |
| `scheme_name` | `String` | `""` | — |
| `scheme_open_picker` | `Option<SchemeEditKey>` | `None` | — |
| `mode_extra` | `Option<Element>` | `None` | Host strip directly under the mode group (Vue: `mode-extra`). |
| `item_leading` | `Option<Callback<ThemeItemScope, Element>>` | `None` | Per-row leading cell (Vue: `item-leading`); renders for EVERY row. |
| `item_name_suffix` | `Option<Callback<ThemeItemScope, Element>>` | `None` | Per-row inline mark right after the name (Vue: `item-name-suffix`). |
| `item_trailing` | `Option<Callback<ThemeItemScope, Element>>` | `None` | Per-row trailing column (Vue: `item-trailing`); quiet CONTENT — suppresses the built-in delete lane, and clicks inside stop at the column. |
| `item_actions` | `Option<Callback<ThemeItemScope, Vec<ThemeRowAction>>>` | `None` | Per-row option-control builder (Vue: the `itemActions` callback prop — 2026-11-13 the rows ride the standard list row and the host owns the affordances on its lane). |
| `menu_extra` | `Option<Element>` | `None` | Extra menu content after the panel (Vue: `menu-extra`). |
| `solar_editor` | `Option<SolarLocationEditorProps>` | `None` | The solar editor's props (Vue: the `solarEditor` Boolean prop plus the built-in `solarEditorOpen` ref — externalized, see the header). |
| `on_open_solar` | `Option<EventHandler<()>>` | `None` | The auto option's solar entry was pressed (Vue: `solarEditorOpen = true` — the host flips `ThemePanelContentProps::solar_editor`'s `open`). |
| `on_solar_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy tab was picked in the editor. |
| `on_solar_time_zone_change` | `Option<EventHandler<String>>` | `None` | The globe picker moved the drafted zone. |
| `on_solar_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | The hemisphere strip picked a side. |
| `on_solar_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed. |
| `on_solar_applied` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | The editor applied a strategy (Vue: the `solar-applied` emit). |
| `on_solar_open_change` | `Option<EventHandler<bool>>` | `None` | The editor's own close channel, forwarded (Vue: the editor's `update:modelValue(false)` — the host rewrites its `solar_editor`). |
| `children` | `Element` | `(empty)` | Extension-group panels forwarded into the dialog's editor. |
| `on_mode_change` | `Option<EventHandler<ThemeMode>>` | `None` | A mode option was pressed (Vue: `setMode`). |
| `on_select_theme` | `Option<EventHandler<String>>` | `None` | A theme row was pressed (Vue: `setTheme` + `request-close` — the mirror fires `ThemePanelContentProps::on_request_close` right after this channel). |
| `on_delete_theme` | `Option<EventHandler<String>>` | `None` | A custom theme's delete was pressed (Vue: `removeCustomTheme`). |
| `on_row_action` | `Option<EventHandler<(String, String)>>` | `None` | A host action from `ThemePanelContentProps::item_actions` was pressed — `(theme_id, action_name)` (names are unique per row). |
| `on_request_close` | `Option<EventHandler<()>>` | `None` | The panel asks its surface to close (theme applied or customize pressed; a popover host closes, an inline host ignores it). |
| `on_open_customize` | `Option<EventHandler<()>>` | `None` | Customize pressed while `external_customize` (Vue: `open-customize`). |
| `on_scheme_update` | `Option<EventHandler<CustomTheme>>` | `None` | The dialog confirmed a scheme (Vue: `update:scheme` — applying it stays with the host). |
| `on_scheme_dialog_open_change` | `Option<EventHandler<bool>>` | `None` | The dialog's desired open state (Vue: the internal ref writer). |
| `on_scheme_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | The dialog editor's picker-edit channel, forwarded. |
| `on_scheme_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | The dialog editor's mode channel, forwarded. |
| `on_scheme_name_change` | `Option<EventHandler<String>>` | `None` | The dialog editor's name channel, forwarded. |
| `on_scheme_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | The dialog editor's disclosure channel, forwarded. |

<!-- api:end -->

## Accessibility

- The mode group is a `radiogroup` with `role="radio"` triggers carrying `aria-checked`; the Rust mirror adds an accessible name (**"Color mode"**) that Vue leaves off, on the argument that an unnamed radiogroup is exactly what the tabs contract is meant to prevent. A host that needs the Vue byte-for-byte DOM loses that name.
- The strip carries a roving tabindex: the active trigger is the group's single Tab stop and the others are `-1`, reachable with the arrow keys. The merged altitude cell is a real `<button>` with an `aria-label` and a `title` ("Auto follows the sun altitude. Press to switch to manual"), so it is reachable and self-describing even though it has no visible label beyond the number.
- Theme rows are `role="listitem"` inside a `role="list"`, with `aria-current="true"` on the applied theme and a tab stop on every row. They are **not** buttons: the Enter/Space parity lives in Vue's list-row keydown handler, and `[D]` the Rust mirror renders the clickable div without that keyboard bridge, so a Rust-only host has to wire Enter itself.
- The action lane is a named toolbar (Vue: `hikari::theme.rowActionsLabel`; Rust: "Row actions") and each button carries its own `aria-label` and `title`. The lane is revealed on hover or focus-within; `[D]` the Rust mirror has no `matchMedia`, so the touch "⋯" menu of the Vue version is not mirrored and a touch shell reveals the lane through its own focus bridge.
- A custom theme's delete is marked `data-danger`; the Rust mirror's host actions render as title/aria-only buttons because the crate has no tooltip mirror yet, and the built-in delete button is rendered empty on that side.
- The customize entry is a real `<button>` (the add tile) whose text is the accessible name, and both modals it opens are named dialogs — see [ColorSchemeDialog](./color-scheme-dialog.md) and [SolarLocationEditor](./solar-location-editor.md).

## Related components

- [ThemeToggle](./theme-toggle.md) — the header trigger and popover chrome that mount this content by default.
