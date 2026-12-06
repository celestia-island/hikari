---
title: ColorSchemeDialog
icon: swatch-book
component:
  layer: layer3
  group: window-desktop
  order: 652
  parent: theme-toggle
  vue: HColorSchemeDialog
  rust: ColorSchemeDialog
---

# ColorSchemeDialog

`HColorSchemeDialog` is the "Edit scheme" modal: a thin wrapper that owns only the window chrome — the title, the Decline / Save footer and the open → re-seed → save lifecycle — around [ColorSchemeEditor](./color-scheme-editor.md), which is the token form itself. It belongs to the theme-toggle composite because the panel opens it from its customize entry.

Confirming emits `confirm` with an `HCustomTheme` (a `CustomThemePreset` structurally); the caller persists it with `useTheme().addCustomTheme()` and applies it with `setTheme()`. The dialog never applies a theme itself.

### When to use it

- The customize entry in [ThemePanelContent](./theme-panel-content.md) is the normal way in; mount this directly only when the host has its own "new scheme" affordance.
- A host that wants the form inside its own drawer or tab skips this wrapper and mounts [ColorSchemeEditor](./color-scheme-editor.md).
- The frame behind the window is the library's shared modal — [Modal](./modal.md) — so the focus trap, Escape handling and the window stack are its contract, not this page's.

## Import

```tsx
import { HColorSchemeDialog, type HCustomTheme } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // (nothing from the crate root)
use hikari_components::prelude::*;               // ColorSchemeDialogProps, rsx!, VNode
use hikari_components::theme::ColorSchemeDialog; // the component lives under `theme`
```

The Rust component is `ColorSchemeDialog(ColorSchemeDialogProps { … })`, declared in `hikari_components::theme`. The crate root re-exports only the theme provider names and the prelude only the props types, so the block-level `use` is again the one spelling that compiles inside `rsx!`: the bare tag is `error[E0425]: cannot find function, tuple struct or tuple variant`, and both `theme::ColorSchemeDialog { … }` and `hikari_components::theme::ColorSchemeDialog { … }` are `error: unexpected token` because a component tag must be a bare identifier. `ColorSchemeDialogProps` is in the prelude, and the payload type `CustomTheme` is re-exported by the dialog exactly as Vue re-exports `HCustomTheme` from it.

## The lifecycle: open, re-seed, save

Opening is controlled by `modelValue` (required on the Vue side). Every time it goes from closed to open, Vue calls the editor's `reset()`, so the form reflects the current effective mode and the current prefills — `initialDark`, `initialLight` and `initialGroups`, each defaulting to the stock default preset's scheme and the registry's group defaults. Closing does **not** reset; the next open does.

Save asks the editor for its draft (`getDraft()`), emits it as `confirm` and then closes itself (`update:modelValue(false)`), in that order. If the editor's ref is not there, `handleConfirm` returns without emitting and without closing — a real edge case only if the editor failed to mount.

`[D]` The Rust mirror is controlled end to end: there is no internal draft to read, so the Save payload is the `draft` **prop** — the snapshot the host assembled from the editor's change stream — and every editor intent (`on_token_change`, `on_mode_change`, `on_name_change`, `on_picker_open_change`) is forwarded verbatim. The re-seed-on-open watch is the host's; the pure half is `color_scheme_editor::scheme_editor_reset`, and the id spelling helper is `color_scheme_editor::custom_theme_id`.

```hikari tsx
import { HColorSchemeDialog } from "@celestia-island/hikari";

export default () => (
  <HColorSchemeDialog modelValue onUpdate:modelValue={() => {}} onConfirm={() => {}} />
);
```

```hikari rust
use hikari_components::theme::ColorSchemeDialog;
rsx! {
    div { style: "width:420px",
        ColorSchemeDialog { open: true, theme_name: "Dusk".to_string() }
    }
}
```

## The frame, the title and the footer

The window uses the shared modal frame with the title "Edit scheme" and a width of `36rem`; on a phone that frame docks as a bottom sheet like every other modal. The footer is exactly two actions — **Decline** (secondary) and **Save** (primary), in that order. In Vue both are built inline from the i18n keys `hikari::protocol.decline` and `hikari::theme.save`; in the Rust mirror the pair comes from the pure function `color_scheme_dialog_footer_spec`, so the tests can pin the order and variants without reaching into the rendered tree.

`[D]` Two name changes follow the same pattern: Vue's Prop is `modelValue` where Rust takes `open`; and closing is one channel on the Rust side — `on_open_change(bool)` — that Decline, Save, the ✕, an overlay press and Escape all funnel into, whereas Vue emits `update:modelValue` from all of them plus a separate `confirm`.

The Rust frame renders in place rather than teleporting, so a host that mounts it inside a clipped container will clip the window; Vue teleports to the body. That is the same delta [Modal](./modal.md) documents.

```hikari tsx
import { HColorSchemeDialog } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };

export default () => (
  <div style={frame}>
    <HColorSchemeDialog
      modelValue
      onUpdate:modelValue={() => {}}
      onConfirm={() => {}}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeDialog;
rsx! {
    div { style: "width:420px",
        ColorSchemeDialog {
            open: true,
            show_name: false,
            theme_name: "Dusk".to_string(),
        }
    }
}
```

## Prefills and what the draft carries

The prefills are plain token tables (`ThemeSchemeTokens` in Vue, `SchemeTokens` in Rust) plus the extension-group maps. Two kinds of slot are deliberately optional and are treated as such on both sides: the on-solid content colours (`onSolidText`, `onSolidIcon`) and the per-tone inks (`onDanger`, `onSuccess`, `onWarning`, `onInfo`). A prefill that omits them resets to white (content) or back to the fill's own judgement (inks) rather than leaving a stale in-editor value.

The draft a Save produces carries `id`, `name`, an optional per-locale `nameI18n` map, the dark and light token tables, and — only when extension groups are registered — a `groups` table with each group's slots. Vue's editor mints the id as `custom-theme-${Date.now()}`; a host that needs a stable id should overwrite it after confirmation.

`[D]` Those `initial*` props have no Rust counterpart: the mirror takes the **live** `dark`, `light` and `theme_name` instead, plus `show_name` and the disclosed picker. A host that wants Vue's "blank canvas each open" passes fresh props when it flips `open`.

```hikari tsx
import { HColorSchemeDialog } from "@celestia-island/hikari";

export default () => (
  <HColorSchemeDialog
    modelValue
    onUpdate:modelValue={() => {}}
    onConfirm={(theme) => { void theme.id; }}
  />
);
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `initialDark` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialLight` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialGroups` | `Object as PropType<ThemeTokenGroupModes>` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `boolean` |
| `confirm` | `HCustomTheme` |

### Rust

**Props** — `ColorSchemeDialog`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required there). |
| `mode` | `SchemeMode` | `SchemeMode::Dark` | Which palette the nested editor edits. |
| `dark` | `SchemeTokens` | `SchemeTokens::default()` | The live dark draft. |
| `light` | `SchemeTokens` | `SchemeTokens::default()` | The live light draft. |
| `theme_name` | `String` | `""` | The scheme name field value. |
| `show_name` | `bool` | `true` | Render the editor's built-in name input (Vue: `showName`). |
| `open_picker` | `Option<SchemeEditKey>` | `None` | The editor's currently disclosed picker. |
| `draft` | `CustomTheme` | `CustomTheme::default()` | The Save payload — the host-assembled draft snapshot (Vue: `getDraft()`; see the header delta). |
| `children` | `Element` | `(empty)` | Host extension-group panels for the nested editor. |
| `on_confirm` | `Option<EventHandler<CustomTheme>>` | `None` | Fired with the draft on Save, then the dialog asks to close (Vue: `confirm` + `update:modelValue(false)`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the desired open state (Vue: `update:modelValue`) — Decline, Save, ✕, overlay click and Esc all funnel here as `false` through the modal's own close channel. |
| `on_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | Every picker edit, forwarded to the editor (host-held draft). |
| `on_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | Mode tab press, forwarded. |
| `on_name_change` | `Option<EventHandler<String>>` | `None` | Name field input, forwarded. |
| `on_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | Picker disclosure press, forwarded. |

<!-- api:end -->

## Accessibility

- The modal is a `role="dialog"` with `aria-modal="true"` and the name **"Edit scheme"**, taken from the title — so a screen-reader user is told which surface they landed in without reading the form.
- Focus trapping, the Escape key and the focus return on close are the shared modal frame's contract (see [Modal](./modal.md)); the Rust frame ships the attributes and `tabindex="-1"` but **no trap and no focus management**, so a Rust-only host places focus and restores it itself.
- Both footer actions are real buttons with visible text ("Decline", "Save"), so neither depends on an icon name; Save is the primary variant, which is also the visual order cue.
- The body is a scrolling region inside the frame; a long extension-group form still scrolls inside the window rather than growing past the viewport. The Rust mirror shares the frame, so the same holds, but the disclosure controls inside the editor are the host's own on that side.
- The colour widgets inside are labelled pickers — each swatch carries `aria-label` combining the token name and its value (for example "Primary #000000"), and the mode strip is a named `radiogroup` ("Editing palette"). See [ColorSchemeEditor](./color-scheme-editor.md) for the per-control facts.

## Related components

- [ColorSchemeEditor](./color-scheme-editor.md) — the token form this dialog frames, and the component to mount when the host owns the window.
