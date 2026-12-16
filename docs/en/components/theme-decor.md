---
title: ThemeDecor
icon: shapes
component:
  layer: layer3
  group: window-desktop
  order: 360
  vue: HkThemeDecor
  rust: ThemeDecor
---

# ThemeDecor

`HkThemeDecor` resolves a decor **slot** against the ambient theme and renders whatever that theme — or the `"*"` fallback, or hikari's built-in floor — registered for it, and nothing more. Its whole contract is *content, never placement*: it renders **no wrapper element** (the resolved component's root is the node your layout sees) and never sets `position` of its own.

- Reach for it when a page has a hole whose contents are a theme decision — a status tray in a footer, a section placeholder, a backdrop — so the theme can fill it without the host importing each theme's widgets.
- `size` is forwarded **only** to a decor that declares a `size` prop; the ladder is the contract's (`xs` / `sm` / `md` / `lg`), and the default theme's tray implements `sm` / `md` / `lg` only.
- An unregistered slot renders nothing at all — no placeholder, no throw. hikari's built-in floor registers `placeholder.screen`, `placeholder.section`, `empty`, `divider` and `emergency.icon` (the emergency band's glyph — see [EmergencyAlert](./emergency-alert.md)) when `initTheme()` runs; the band also paints that glyph as a fallback, so it is there even without `initTheme()`. Any other slot is the host's or a theme's to register. "This theme has no tray" is a legitimate state, and a silent one.
- A page-covering wallpaper is [WallpaperBackdrop](./wallpaper-backdrop.md), which is itself the component hosts register on the `backdrop` slot.

## Import

```tsx
import { HkThemeDecor, type HkThemeDecorSize } from "@celestia-island/hikari";
import { registerThemeDecor, registerStandardThemeDecor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // ThemeDecorProps, rsx!, VNode, Callback
use hikari_components::theme::{ThemeDecor, ThemeDecorRecord};
```

The Rust `ThemeDecor` lives in **`theme::`**, not at the crate root, so the bare name is not in scope from the prelude — `rsx! { ThemeDecor { … } }` alone fails with ``cannot find function `ThemeDecor` in this scope`` (E0425). Four spellings were compiled against this tree:

| Spelling | Result |
| --- | --- |
| `rsx! { ThemeDecor { … } }` with only the crate/prelude globs | **fails** — `E0425: cannot find function, tuple struct or tuple variant \`ThemeDecor\` in this scope` |
| `rsx! { theme::ThemeDecor { … } }` | **fails** — `error: unexpected token` (an `rsx!` tag is an identifier, never a path) |
| `use hikari_components::theme::ThemeDecor;` then `rsx! { ThemeDecor { … } }` | **compiles** |
| `use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};` then the bare tag | **compiles** |

Both working forms are named imports placed **before** the `rsx!` expression, inside the same block. The subtree form (`theme::theme_decor::…`) is what the examples below use because it is the module the two items actually live in and it also brings `ThemeDecorRecord` along.

## The record, resolution order and what `render` receives

On the Rust side a registration is a `ThemeDecorRecord` — the host owns the registry and passes it as a prop, so the component itself is pure:

```text
ThemeDecorRecord { theme_id, slot, builtin, declares_size, render }
```

Resolution is a three-level ladder and the levels stay distinct: the **exact** theme id first, then the `"*"` wildcard, then the `builtin` floor. Nothing in the slot at all resolves to nothing. `render` is a `Callback<Option<String>, Element>`: it receives the **effective forwarded size**, and prop assembly (registered defaults merged with the host's overrides) happens inside it — which keeps Vue's precedence rule, "an explicit `size` lands only when the target declares one".

```hikari tsx
import { HkThemeDecor } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "flex", gap: "16px", alignItems: "center", minHeight: "48px" }}>
    <HkThemeDecor slot="status.tray" size="sm" />
    <HkThemeDecor slot="status.tray" size="md" />
    <HkThemeDecor slot="placeholder.section" />
  </div>
);
```

```hikari rust
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// One registry, host-owned: an exact-theme tray and a wildcard placeholder.
let registry = vec![
    ThemeDecorRecord {
        theme_id: "night".to_string(),
        slot: "status.tray".to_string(),
        builtin: false,
        declares_size: true,
        render: Callback::new(|size: Option<String>| {
            let size = size.unwrap_or_else(|| "md".to_string());
            rsx! { div { class: "host-tray", {format!("status tray ({size})")} } }
        }),
    },
    ThemeDecorRecord {
        theme_id: "*".to_string(),
        slot: "placeholder.section".to_string(),
        builtin: false,
        declares_size: false,
        render: Callback::new(|_size: Option<String>| {
            rsx! { div { class: "host-placeholder", "Nothing here yet" } }
        }),
    },
];
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;min-height:48px",
        ThemeDecor {
            slot: "status.tray".to_string(),
            theme_id: "night".to_string(),
            registry: registry.clone(),
            size: Some("sm".to_string()),
        }
        ThemeDecor {
            slot: "placeholder.section".to_string(),
            theme_id: "day".to_string(),
            registry,
            size: None,
        }
    }
}
```

The second decor is the wildcard level doing its job: `theme_id: "day"` matches no exact record, so the `"*"` placeholder is resolved instead. Its `declares_size` is `false`, which is why the host's dropped `size` never leaks onto the DOM node.

## Size, overrides and the two reactive axes

Vue's `decorProps` are host overrides that beat the registered defaults. Their interaction with `size` depends on the target: when the decor **declares** a `size` prop the explicit `size` wins and `decorProps.size` is ignored; when it does **not**, the explicit `size` is dropped and `decorProps` is forwarded verbatim — so a `size` key inside `decorProps` lands on the target's DOM node through Vue attribute fallthrough, unlike the prop. The Rust mirror keeps the same precedence, with `declares_size` on the record standing in for Vue's introspection (`declaresSize`).

Resolution is reactive on both axes in Vue: switching `useTheme().currentTheme` re-resolves in place, and a registration landing after first render re-resolves too (`themeDecorVersion`). The element is remounted only when the new theme resolves to a different component, which is Vue's own vnode-type rule, not something this component adds.

**[D]** The Rust mirror has no reactivity at all: a theme switch or a late registration re-resolves because the **host re-renders with new props**. That is the documented delta, and it is why the registry is an explicit prop there.

```hikari tsx
import { HkThemeDecor } from "@celestia-island/hikari";
import { ref } from "vue";

const slots = ["status.tray", "status.tray", "placeholder.section"] as const;
const sizes = ["sm", "lg", undefined] as const;
const showTray = ref(true);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "360px" }}>
    {slots.map((slot, index) => (
      <div key={`${slot}-${index}`} style={{ minHeight: "40px", borderTop: "1px solid rgb(var(--color-text) / 10%)" }}>
        <HkThemeDecor slot={slot} size={sizes[index]} decorProps={{ "data-host": "demo" }} />
      </div>
    ))}
    <button type="button" onClick={() => { showTray.value = !showTray.value; }}>
      {showTray.value ? "Unmount the tray" : "Mount the tray"}
    </button>
    {showTray.value ? <HkThemeDecor slot="status.tray" size="md" /> : null}
  </div>
);
```

```hikari rust
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// A decor that does NOT declare `size`: the forwarded size is dropped, so
// no stray `size` attribute reaches its DOM node.
let plain = ThemeDecorRecord {
    theme_id: "*".to_string(),
    slot: "placeholder.section".to_string(),
    builtin: false,
    declares_size: false,
    render: Callback::new(|size: Option<String>| {
        let marker = size.unwrap_or_else(|| "none".to_string());
        rsx! { div { class: "host-placeholder", {format!("forwarded size: {marker}")} } }
    }),
};
let registry = vec![plain];
rsx! {
    div { style: "display:grid;gap:12px;width:360px",
        // Asks for lg, but `declares_size` is false — nothing is forwarded.
        ThemeDecor {
            slot: "placeholder.section".to_string(),
            theme_id: "day".to_string(),
            registry: registry.clone(),
            size: Some("lg".to_string()),
        }
        // An unregistered slot renders nothing at all: no wrapper, no gap.
        ThemeDecor {
            slot: "status.tray".to_string(),
            theme_id: "day".to_string(),
            registry,
            size: None,
        }
    }
}
```

The second card is the empty-slot contract in one line: the slot resolves to nothing and the component returns an empty vnode, so the grid row collapses instead of leaving a hole.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `slot` | `String as PropType<ThemeDecorSlot>` | — | ✓ |
| `size` | <code>String as PropType&lt;HkThemeDecorSize &#124; undefined&gt;</code> | `undefined` | — |
| `decorProps` | <code>Object as PropType&lt;Record&lt;string, unknown&gt; &#124; undefined&gt;</code> | `undefined` | — |
| `fallback` | <code>Object as PropType&lt;Component &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**Props** — `ThemeDecor`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `slot` | `String` | `""` | The decor slot to resolve (Vue: required, e.g. `status.tray`). |
| `theme_id` | `String` | `""` | The ambient theme id (Vue: `useTheme().currentTheme`). |
| `registry` | `Vec<ThemeDecorRecord>` | `Vec::new()` | The registry snapshot (Vue: the module-level reactive table; the host re-renders on registration or theme change). |
| `size` | `Option<String>` | `None` | Forwarded to the decor when its record declares a `size` prop (Vue: string-only ladder <code>xs&#124;sm&#124;md&#124;lg</code>, default undefined). |

<!-- api:end -->

## Accessibility

- The component renders no element of its own, so it contributes no role, no name and no landmark — whatever the resolved decor is, is what assistive technology sees. A decor that needs an accessible name must carry it itself.
- An unregistered slot renders nothing: there is no "empty tray" placeholder to announce, and no error to catch. A host that must show something else passes a `fallback` component to HkThemeDecor, rendered in the slot when nothing is registered (the emergency band does this with its floor glyph).
- `size` is forwarded only to a decor that declares the prop, so a mistakenly sized decor does not get a stray `size="md"` attribute on a DOM node — the one accessibility-adjacent thing the forwarding rule buys.
- The `backdrop` slot is where [WallpaperBackdrop](./wallpaper-backdrop.md) registers, and that component marks its root `aria-hidden="true"`; a decor registered on any other slot is the host's own responsibility to hide or name.
- Decor registered on the `backdrop` slot must not be mounted inside a transformed or filtered ancestor, because it is a viewport-fixed layer.

## Related components

- [WallpaperBackdrop](./wallpaper-backdrop.md) — the shipped installer on the `backdrop` slot, and the one decor hikari expects a host to register explicitly.
