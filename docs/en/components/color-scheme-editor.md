---
title: ColorSchemeEditor
icon: paintbrush
component:
  layer: layer3
  group: window-desktop
  order: 653
  parent: theme-toggle
  vue: HkColorSchemeEditor
  rust: ColorSchemeEditor
---

# ColorSchemeEditor

`HkColorSchemeEditor` is the editable body of the custom color-scheme form: a name field with per-locale translations, a Dark / Light strip choosing which palette is being edited, the seven accent swatches, and an "Extended colors" section holding the on-brand content colours and any extension token groups the app registered. It belongs to the theme-toggle composite and is the form inside [ColorSchemeDialog](./color-scheme-dialog.md).

The editor edits the seven accent tokens (`primary`, `secondary`, `accent`, `success`, `error`, `warning`, `info`) per mode; every other surface token is **derived** from them. That split is the point: a scheme is authored as a palette, not as forty independent colours.

### When to use it

- Mount it inside [ColorSchemeDialog](./color-scheme-dialog.md) unless the host owns its own window — a settings tab, a drawer, a side panel — in which case this component is the whole form.
- The window's chrome, the open → re-seed → save lifecycle and the `confirm` payload belong to that dialog, not here.
- The swatch control itself is [ColorPicker](./color-picker.md); the mode strip is the library's segmented `HkTabs`.

## Import

```tsx
import { HkColorSchemeEditor, type HCustomTheme } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // (nothing from the crate root)
use hikari_components::prelude::*;               // ColorSchemeEditorProps, rsx!, VNode
use hikari_components::theme::ColorSchemeEditor; // the component lives under `theme`
```

`ColorSchemeEditor(ColorSchemeEditorProps { … })` is declared in `hikari_components::theme`; the crate root re-exports only the theme provider names, and the prelude only brings the props type. Inside `rsx!` the block-level `use` is the only working spelling — the bare tag reports

```text
error[E0425]: cannot find function, tuple struct or tuple variant `ColorSchemeEditor` in this scope
```

and a path form such as `theme::ColorSchemeEditor { … }` reports `error: unexpected token`. The value types follow the same rule: a host that builds token tables needs `SchemeTokens`, `SchemeRgb` and `SchemeMode` in its own `use` list, because none of them come from the prelude — naming `mode: SchemeMode::Light` without importing it is `error[E0433]: cannot find type` `SchemeMode` `in this scope`.

## Name, locale translations and the mode strip

`showName` (default true) renders the built-in name input labelled "Theme name" with the placeholder "Custom theme". Hosts that own the name field elsewhere — a "basic" tab above the editor — pass `showName: false` and push the value through the exposed `setThemeName()`; the draft still carries it.

The per-locale name map is a separate field: it is a `Record<locale, string>` committed as the user types and mirrored back by the localized-input component. The base name stays the language-agnostic fallback; the map only adds translations, and empty entries are pruned before the draft leaves. The language list defaults to hikari's own catalog (`HK_LOCALE_CATALOG`); a host with an app-level language switcher passes the same list it uses there.

The mode strip is a segmented `radiogroup` of Dark / Light and it does **not** switch the app's theme: it picks which palette this form edits. That is stated in the hint under the strip, because the confusion is easy to invite.

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeEditor;
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor { show_name: true }
    }
}
```

## Accent tokens and the derived surface

The seven accent swatches sit in one grid. Editing any of them re-derives the surface tokens for the current mode: `background`, `surface`, `text`, `muted`, `border`, `focusedBorder`, `selectedBackground`, `selectedText` and `statusBarBackground`. The derivation is deterministic and lives outside the component, so the same palette always produces the same scheme.

The two on-brand content colours — `onSolidText` (text on brand fills) and `onSolidIcon` (icons and shapes such as a switch thumb) — are user-choosable and are never derived. They render as the **first group** of the "Extended colors" section rather than in the accent row, which is a deliberate placement: they are niche, rarely tuned colours that belong with the other extension palettes.

The per-tone inks (`onDanger`, `onSuccess`, `onWarning`, `onInfo`) follow a house rule: white by default, black only when the fill is light enough to need it, decided once by `solidInk` and never by "whichever side wins the WCAG ratio". A stored ink survives as long as it still reads on its fill; once the contrast drops below 4.5 it is replaced by the house-rule ink, because an unreadable label is not a design choice.

`[D]` The colour maths differs by side. Vue multiplies channels without rounding (`p.r * 0.27` stays fractional all the way into the cssvar text); the Rust mirror keeps `f64` channels for the same reason and rounds only at the picker boundary, in `SchemeRgb::as_rgb8`.

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor showName={false} initialName="Dusk" />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeEditor;
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor { show_name: false, theme_name: "Dusk".to_string() }
    }
}
```

## Extension groups

When an app registers extension token groups (`registerTokenGroup` / `registerTokenGroupConfig`), the section renders one expansion panel per group — one per section for sub-sectioned groups — with the slots laid out on a 2–3 column grid. The control follows the slot's kind: hue-clamped colour pickers showing full localized colour names, unit-formatted sliders for number slots, and segmented tab strips for enum slots. The registry is reactive, so a group registered after the editor first rendered appears without a remount.

`[D]` The Rust mirror does not render group panels: number sliders, enum strips and the expansion shell have no mirrors there yet, so the host renders its extension panels itself through the `children` slot, after the on-brand grid. Colour math helpers that Vue computes in-component are extracted as pure functions on the Rust side — `scheme_editor_reset` for the re-seed and `custom_theme_id` for the draft id — so a host reuses the exact derivation instead of writing a second copy.

`[D]` Picker disclosure is single-channel on the Rust side: `open_picker` is an `Option<SchemeEditKey>` and presses leave through `on_picker_open_change`, so one panel is open at a time. Vue's picker owns one open flag per instance, so several can sit open at once.

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor
      initialName="Dusk"
      localeOptions={[{ code: "en", label: "English" }, { code: "zh-Hans", label: "简体中文" }]}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ColorSchemeEditor, SchemeMode};
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor {
            mode: SchemeMode::Light,
            theme_name: "Dusk".to_string(),
            show_name: true,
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
| `initialDark` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialLight` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialGroups` | `Object as PropType<ThemeTokenGroupModes>` | `undefined` | — |
| `initialName` | `String` | `""` | — |
| `initialNameI18n` | `Object as PropType<Record<string, string>>` | `undefined` | — |
| `localeOptions` | `Array as PropType<HkLocaleOption[]>` | `() => HK_LOCALE_CATALOG.map((e) => ({ code: e.code, label: e.label }))` | — |
| `showName` | `Boolean` | `true` | — |

### Rust

**Props** — `ColorSchemeEditor`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `mode` | `SchemeMode` | `SchemeMode::Dark` | Which palette the editor edits (Vue: `modeTab`, default dark) — controlled; see the header delta. |
| `dark` | `SchemeTokens` | `SchemeTokens::default()` | The live dark draft (host-held). |
| `light` | `SchemeTokens` | `SchemeTokens::default()` | The live light draft (host-held). |
| `theme_name` | `String` | `""` | The scheme name field value (Vue: `initialName` seeded `themeName`). |
| `show_name` | `bool` | `true` | Render the built-in name input (Vue: `showName`, default true). |
| `open_picker` | `Option<SchemeEditKey>` | `None` | The currently disclosed picker (single-channel disclosure; see the header delta). |
| `on_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | Every picker edit (accent and on-solid alike). |
| `on_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | Mode tab press (Vue: `update:modelValue` on the segmented strip). |
| `on_name_change` | `Option<EventHandler<String>>` | `None` | Name field input (Vue: `update:modelValue` on `HInput`). |
| `on_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | Picker disclosure press (the trigger toggling a panel). |
| `children` | `Element` | `(empty)` | Host extension-group panels, rendered after the on-solid grid (Vue: one expansion panel per registered token group). |

<!-- api:end -->

## Accessibility

- Every swatch is a labelled button: the accessible name combines the token's localized name and its value (for example "Primary #000000"), and the button is `aria-haspopup="dialog"` with `aria-expanded` tracking the picker panel. A host that renders its own picker grid (the Rust `children` slot) must carry the same names.
- The Dark / Light strip is a `radiogroup` with `role="radio"` triggers carrying `aria-checked` and a roving tabindex — the active rung is the group's Tab stop, the rest are reachable with the arrow keys. The Rust mirror names the group **"Editing palette"**; the name states that this strip edits, it does not switch the app.
- The name field is a real `<label>` + `<input>` pair, so it needs no extra `aria-label`. The localized-name field is likewise a labelled input with a per-language chip menu.
- The mode hint under the strip is visible prose, not a tooltip, so the "these tabs pick which palette you are editing" clarification is available to every user, not only on hover.
- Number and enum slots in extension groups are labelled on the Rust side by a field wrapper around the control; Vue's `HSlider` takes the slot label as its `ariaLabel`. Neither relies on the visible caption alone.
- Picker panels in Vue close on outside press and Escape through their own handling; the Rust mirror takes `open_picker` as a prop and reports presses, so dismissal is the host's to wire (the same degradation the minimap and persistent-toast mirrors document).

## Related components

- [ColorSchemeDialog](./color-scheme-dialog.md) — the "Edit scheme" window that frames this form and owns its save lifecycle.
