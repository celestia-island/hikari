---
title: Spinner
icon: loader
component:
  layer: layer1
  group: feedback
  order: 40
  vue: HkSpinner
  rust: Spinner
---

# Spinner

`HkSpinner` is the small rotating busy indicator: five named sizes or an explicit pixel diameter, an optional caption beside the circle, and a centering mode that turns it into the standard "this region is loading" block.

- When the wait has a measurable fraction, show it: an [HkProgressBar](./progress-bar.md) or an [HkProgressRing](./progress-ring.md) tells the user how long is left instead of only that something runs.
- When the wait blocks the whole surface rather than one region, the [HkLoadingVeil](./loading-veil.md) paints a dimmed, non-interactive backdrop with its own spinner.
- When the content's shape is already known, a [HkSkeleton](./skeleton.md) placeholders that shape instead of spinning.

## Import

```tsx
import { HkSpinner, type SpinnerSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Spinner, SpinnerSize, SpinnerTone
use hikari_components::prelude::*; // rsx!, VNode
```

## Sizes

The five named steps are `xs`, `sm`, `md` (the default), `lg` and `xl`. A number is read as a pixel diameter and overrides the named class — handy for matching a glyph in a row — and a number wins over the class because only one of the two is emitted.

```hikari tsx
import { HkSpinner } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkSpinner size="xs" />
    <HkSpinner size="sm" />
    <HkSpinner />
    <HkSpinner size="lg" />
    <HkSpinner size="xl" />
    <HkSpinner size={28} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        Spinner { size: SpinnerSize::Xs }
        Spinner { size: SpinnerSize::Sm }
        Spinner {}
        Spinner { size: SpinnerSize::Lg }
        Spinner { size: SpinnerSize::Xl }
        Spinner { size_px: Some(28.0) }
    }
}
```

## Caption and tone

`text` puts a short caption beside the circle — the verb of what is happening, already localized by the caller. `tone="current"` paints the spinner with `currentcolor`, which is what you want inside a filled button, a coloured banner or any surface whose text ink the spinner should match; the default `primary` keeps the theme's primary colour.

```hikari tsx
import { HkSpinner, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkSpinner text="Loading reports" />
    <HkSpinner size="sm" text="Syncing" tone="current" />
    <HkButton variant="primary" loading>
      Saving
    </HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        Spinner { text: Some("Loading reports".to_string()) }
        Spinner { size: SpinnerSize::Sm, text: Some("Syncing".to_string()), tone: SpinnerTone::Current }
    }
}
```

## Centering in a region

`center` switches the wrapper to the shared loading-state placement: a column layout with a minimum height floor, so a list or a panel that swaps its body for a spinner does not collapse. `minHeight` overrides that floor for tight containers — a string is passed through, a number is read as pixels — and it only matters together with `center`.

```hikari tsx
import { HkSpinner } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkSpinner center text="Loading invoices" />
    <HkSpinner center minHeight="120px" text="Reloading the chart" />
    <HkSpinner center minHeight={64} size="sm" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        Spinner { center: true, text: Some("Loading invoices".to_string()) }
        Spinner { center: true, min_height: Some("120px".to_string()), text: Some("Reloading the chart".to_string()) }
        Spinner { center: true, min_height: Some("64px".to_string()), size: SpinnerSize::Sm }
    }
}
```

## Accessibility

- The spinner is decorative: the circle itself carries no text, no role and no label, so it never announces "busy" on its own.
- Name the work next to it — pass `text`, or put the spinner inside a container that is already announced as a busy region, and put `aria-busy` on the region while the request runs.
- Pair a slow spinner with a caption that says what is happening rather than a bare animation, because motion alone conveys no cause.
- Under reduced-motion preferences the animation is the CSS sheet's business, not the caller's: do not build a second spinner of your own to control it.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `size` | <code>[String, Number] as PropType&lt;SpinnerSize &#124; number&gt;</code> | `"md"` | — |
| `text` | `String` | `undefined` | — |
| `center` | `Boolean` | `false` | — |
| `tone` | <code>String as PropType&lt;"primary" &#124; "current"&gt;</code> | `"primary"` | — |
| `minHeight` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | `undefined` | — |

### Rust

**Props** — `Spinner`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `SpinnerSize` | `SpinnerSize::Md` | Named size; emits the `hk-spinner-<size>` modifier class. |
| `size_px` | `Option<f64>` | `None` | Vue's numeric `size`: a px diameter override emitted as an inline `width`/`height` style (takes precedence over the named class). |
| `text` | `Option<String>` | `None` | Optional label rendered next to the circle (`hk-spinner-text`). |
| `center` | `bool` | `false` | Center the spinner on both axes inside its container (the shared loading-state placement contract: column layout, min-height floor). |
| `tone` | `SpinnerTone` | `SpinnerTone::Primary` | Ink: theme primary (default) or `currentcolor`. |
| `min_height` | `Option<String>` | `None` | The `--hk-loading-min-height` override; only meaningful with `center` (Vue: `minHeight`, string or px number). |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Related components

- [HkLoadingVeil](./loading-veil.md) — a fullscreen blocking wait with its own spinner.
- [HkProgressBar](./progress-bar.md) — a wait with a known fraction.
- [HkProgressRing](./progress-ring.md) — the same fraction as a circular arc.
- [HkSkeleton](./skeleton.md) — placeholder shapes for a known layout.
- [HkEmptyState](./empty-state.md) — the panel a region shows once loading finishes with nothing.
- [Button](./button.md) — a text button that carries a spinner while it commits.
