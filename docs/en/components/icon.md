---
title: Icon
icon: sparkle
component:
  layer: layer1
  group: typography
  order: 10
  vue: HkIcon
  rust: HkIcon
---

# Icon

`HkIcon` draws one glyph from the library's own lucide registry inside a `span.hk-icon`. It exists so the rest of the design system can ask for a glyph **by name** — a string a host can carry in data, i18n or a theme — without importing a component per icon. It is the glyph primitive: buttons, chips, tags, badges and empty states all reach for it rather than drawing an `<svg>` of their own.

- A glyph inside a button-shaped hit area is [HkIconButton](./icon-button.md), not an icon with a click handler.
- A glyph in a small tinted capsule that reads as a token is [HkIconChip](./icon-chip.md).
- The brand mark is [Logo](./logo.md); `HkIcon` has no brand assets.
- A glyph cannot be talked about in words on its own: it always needs a nearby label, a button, or an explicit `aria-label` on its host.

## Import

```tsx
import { HkIcon } from "@celestia-island/hikari";
```

The Vue name is exported both as `HkIcon` and as the short alias `HIcon`; the examples use `HkIcon`. The component renders a `<span>` that wraps the lucide component, so the accessible name of a decorative glyph is nobody's job — see [Accessibility](#accessibility).

## Sizes

`size` is a closed set of seven rungs — `16`, `20` (the default), `24`, `32`, `40`, `48`, `64` — and each one is a stylesheet rule (`hk-icon-16` … `hk-icon-64`) rather than an inline width. The glyph scales with the box; the drawing itself uses `currentColor`, so the icon inherits its ink from the surrounding text unless `color` says otherwise.

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkIcon name="Sparkles" size={16} />
    <HkIcon name="Sparkles" size={20} />
    <HkIcon name="Sparkles" size={24} />
    <HkIcon name="Sparkles" size={32} />
    <HkIcon name="Sparkles" size={40} />
    <HkIcon name="Sparkles" size={48} />
    <HkIcon name="Sparkles" size={64} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S16) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S20) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S24) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S32) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S40) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S48) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S64) }
    }
}
```

## Color tones

`color` names one of seven theme tones — `primary`, `secondary`, `accent`, `success`, `warning`, `danger`, `muted` — and adds `hk-icon-{tone}`, which reads the palette's colour variable. Leave it unset and the glyph keeps `currentColor`: the default for a glyph that rides inside text or a coloured button.

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };
const column: CSSProperties = { display: "grid", gap: "8px", justifyItems: "center" };

export default () => (
  <div style={row}>
    <div style={column}>
      <HkIcon name="CheckCircle2" size={24} color="success" />
      <HkIcon name="AlertCircle" size={24} color="warning" />
      <HkIcon name="AlertTriangle" size={24} color="danger" />
    </div>
    <div style={column}>
      <HkIcon name="Info" size={24} color="primary" />
      <HkIcon name="Star" size={24} color="accent" />
      <HkIcon name="Clock" size={24} color="muted" />
    </div>
    <div style={column}>
      <HkIcon name="Sparkles" size={24} />
      <HkIcon name="Settings" size={24} color="secondary" />
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        HkIcon { icon: MdiIcon::CheckboxMarkedCircle, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Success) }
        HkIcon { icon: MdiIcon::Alert, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Warning) }
        HkIcon { icon: MdiIcon::AlertTriangle, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Danger) }
        HkIcon { icon: MdiIcon::Information, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Primary) }
        HkIcon { icon: MdiIcon::Star, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Accent) }
        HkIcon { icon: MdiIcon::ClockOutline, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Muted) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S24) }
        HkIcon { icon: MdiIcon::Cog, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Secondary) }
    }
}
```

## Names, aliases and packs

`name` is a string, not a type: a name outside the registry is not a type error anywhere in the library — `iconByName` answers `Info`, so a typo draws a grey "i" instead of failing. Three spellings resolve:

1. A registry key exactly as spelled — the PascalCase lucide export name as the registry keys it (`"Sparkles"`, `"Trash2"`, `"Settings"`, and the aliases `CheckCircle2` / `AlertTriangle` / `AlertCircle`).
2. The same name capitalised from a lowercase / kebab / snake string: `iconByName` upper-cases the start of the string and of every `-` / `_` run and drops the separators, so a server or a theme dict can ship `"chevron-left"` or `"trash-2"`. It is a re-spelling of a registry key, not a second key: `"chevronleft"` yields `Chevronleft`, which is not in the registry and therefore draws `Info`.
3. The two semantic keys `close` and `back`, which go through the functional pipeline first: a registered material pack can replace the glyph with its own sanitized SVG (a theme swapping the window-chrome family), and without a pack they fall back to the built-in aliases — `close` is lucide's `X`, `back` is `ChevronLeft`.

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkIcon name="Sparkles" size={24} />
    <HkIcon name="trash-2" size={24} />
    <HkIcon name="ChevronLeft" size={24} />
    <HkIcon name="close" size={24} />
    <HkIcon name="back" size={24} />
  </div>
);
```

The first two draw the same glyph through two spellings — the registry key, then the kebab string capitalised into it. The last two are the semantic keys. Nothing here is validated at compile time: a name that resolves to nothing renders the `Info` fallback silently, so check a new name against the registry (`packages/vue/src/composables/iconRegistry.ts`) before shipping it.

## The Rust mirror

The crate carries this component's own mirror, `HkIcon` (`packages/components/src/utils/icon.rs`): the same `span.hk-icon` wrapper, the same seven size rungs and seven colour tones — compiled from the one sheet the Vue build ships — and the same lucide svg frame around the glyph. The deltas sit exactly where Vue's contract needs a runtime that a typed Rust icon set does not have:

- The glyph is the typed `MdiIcon` enum, not a string. Vue resolves `name` through the runtime registry — with the kebab-case re-spelling and the silent `Info` fallback described above — while the Rust set has no runtime registry: an unknown name cannot be spelled at all, and the fallback glyph is the explicit `MdiIcon::Information`.
- The functional `close` / `back` keys are not mirrored: their payload is a raw SVG string arriving from host configuration at runtime, which a closed enum cannot carry. `MdiIcon::Close` draws the same glyph the built-in alias resolves to.
- `color` becomes `tone: Option<IconTone>` — the same seven tones, with `None` in place of leaving `color` unset; the glyph keeps `currentColor`.
- `size` becomes `GlyphSize`: `GlyphSize::Rung(IconSize::…)` is the rung channel both halves share, and `GlyphSize::Exact(px)` mirrors the raw-lucide channel — `width`/`height` attributes on the svg, no rung class — for a site whose Vue twin places a bare lucide icon.
- The Rust half names explicitly what a Vue site expresses through host CSS and the element that wraps the icon: `svg_class` (a class attribute on the svg itself), `mechanism` (`Intrinsic` keeps the size attributes, `ParentCss` drops them so the host rule alone owns the box), `glyph_box` and `svg_attr_host` (whether the markup rides in the `span.hk-icon` and its paint-inert `display:contents` host), and `stroke_width` (a per-glyph stroke-width attribute).

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `name` | `String` | — | ✓ |
| `size` | <code>Number as PropType&lt;16 &#124; 20 &#124; 24 &#124; 32 &#124; 40 &#124; 48 &#124; 64&gt;</code> | `20` | — |
| `color` | <code>String as PropType&lt;"primary" &#124; "secondary" &#124; "accent" &#124; "success" &#124; "warning" &#124; "danger" &#124; "muted"&gt;</code> | — | — |

### Rust

**Props** — `HkIcon`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `icon` | `MdiIcon` | `MdiIcon::Help` | The glyph (Vue: the `name` string resolved through the lucide registry; here the typed member — see the file header delta). |
| `size` | `GlyphSize` | `GlyphSize::Rung(IconSize::S20)` | The size: a rung (`GlyphSize::Rung`, Vue's `HkIcon size`) or an exact pixel number (`GlyphSize::Exact`, a raw lucide icon's `size`). |
| `tone` | `Option<IconTone>` | `None` | The ink tone (Vue: `color`; unset keeps `currentColor`). |
| `svg_class` | `String` | `String::new()` | Extra classes for the glyph's `<svg>` — Vue's `class` ATTRIBUTE on the lucide component, which lands on the svg and nowhere else (`<ChevronRight size={14} class="hk-dtp-trigger-chev" />`). |
| `mechanism` | `GlyphMechanism` | `GlyphMechanism::Intrinsic` | WHO sizes the glyph — Vue's four mechanisms (see `GlyphMechanism`). |
| `glyph_box` | `GlyphBox` | `GlyphBox::Span` | Vue's `slot` prop: wrap the svg in `span.hk-icon` (see `GlyphBox`). |
| `svg_attr_host` | `bool` | `true` | Whether the `<svg>` is wrapped in the paint-inert `display:contents` host. |
| `stroke_width` | `Option<String>` | `None` | The svg's own `stroke-width` (Vue: a per-glyph `stroke-width` prop). |

<!-- api:end -->

## Accessibility

- The wrapper is a `<span class="hk-icon">` with no role and no accessible name. A decorative glyph that sits next to its own text is correctly silent; that is the common case and needs nothing from the host.
- A glyph that *is* the control's content gets its name from the control. In [HkIconButton](./icon-button.md) the button's `aria-label` is the name; an `HkIcon` inside a plain `<button>` needs one written on that button.
- When a glyph carries meaning that the surrounding text does not repeat, put `role="img"` and an `aria-label` on the host element the host owns — `HkIcon` declares neither, and Vue's JSX typings only accept props the component declares, so wrap the icon (or use a button) rather than passing them through.
- Names are not validated at compile time. A misspelled `name` type-checks, renders the `Info` fallback, and a screen-reader user hears whatever the host's label says — which now lies. Check the name against the registry while writing it.
- Size is a class, not a style: `16` is the standard inline-with-text rung and `20` the default body rung; keep 32 and above for standalone marks rather than for text rows.

## Related components

- [HkIconButton](./icon-button.md) — one glyph as a real button, with the icon button's focus ring and label plumbing.
- [HkIconButtonGroup](./icon-button-group.md) — several icon buttons in one segmented track.
- [HkIconChip](./icon-chip.md) — a glyph in a tinted capsule, for tokens and statuses.
- [Badge](./badge.md) — a text label that often carries an icon.
- [Logo](./logo.md) — the brand mark, an image or a tone-filled placeholder.
