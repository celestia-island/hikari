---
title: Skeleton
icon: bone
component:
  layer: layer1
  group: feedback
  order: 60
  vue: HkSkeleton
  rust: Skeleton
---

# Skeleton

`HkSkeleton` is the shimmering placeholder block: a rounded bar of the right size standing where content will be, so a layout keeps its shape instead of jumping when the data lands.

- A whole stack of rows with one spacing step between them is an [HkSkeletonList](./skeleton-list.md), which is Vue-only and composes this atom.
- An unnamed wait — a save, a sign-in, a navigation — is an [HkSpinner](./spinner.md); a skeleton only makes sense when the shape of the answer is already known.
- Once the load finishes with nothing in it, the placeholder is replaced by an [HkEmptyState](./empty-state.md), not by a blank region.

## Import

```tsx
import { HkSkeleton, type SkeletonTone } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Skeleton, SkeletonTone
use hikari_components::prelude::*; // rsx!, VNode
```

## Width, height and radius

`width` and `height` are CSS lengths, so a line of text on a card is `100%` wide and `16px` tall while a typical avatar is a square with a circular radius. `radius` sets the corner treatment — pass `"50%"` for a circle, or any token the sheet knows. `animated` (on by default) runs the shimmer sweep; turning it off gives a still block, which is the calmer choice for a region that reloads often.

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkSkeleton height="20px" />
    <HkSkeleton width="60%" height="16px" />
    <HkSkeleton width="40px" height="40px" radius="50%" />
    <HkSkeleton height="16px" animated={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Skeleton { height: "20px".to_string() }
        Skeleton { width: "60%".to_string(), height: "16px".to_string() }
        Skeleton { width: "40px".to_string(), height: "40px".to_string(), radius: "50%".to_string() }
        Skeleton { height: "16px".to_string(), animated: false }
    }
}
```

## Tone

`tone` picks the block's ink: `primary` (the default) or `muted`, the quieter grey used when the placeholder sits on a surface that is already tinted. Both tones shimmer; only the resting colour changes.

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = {
  display: "grid",
  gap: "12px",
  padding: "16px",
  border: "1px solid #e4e4e7",
  borderRadius: "8px",
  background: "#fafafa",
};

export default () => (
  <div style={card}>
    <HkSkeleton height="16px" tone="muted" />
    <HkSkeleton height="16px" tone="muted" width="80%" />
    <HkSkeleton height="16px" width="50%" />
  </div>
);
```

```hikari rust
rsx! {
    div {
        style: "display:grid;gap:12px;padding:16px;border:1px solid #e4e4e7;border-radius:8px;background:#fafafa",
        Skeleton { height: "16px".to_string(), tone: SkeletonTone::Muted }
        Skeleton { height: "16px".to_string(), tone: SkeletonTone::Muted, width: "80%".to_string() }
        Skeleton { height: "16px".to_string(), width: "50%".to_string() }
    }
}
```

## Rows in the Rust mirror

The Rust mirror keeps one extra convenience that Vue does not have: `rows` renders N stacked lines inside the sheet's own list container, every row full width except the last, which takes 60% so the block reads as text rather than as a solid bar. `rows` of one (or none) is exactly the Vue atom — see the API note below, and prefer [HkSkeletonList](./skeleton-list.md) on the Vue side.

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkSkeleton height="16px" />
    <HkSkeleton height="16px" />
    <HkSkeleton width="60%" height="16px" />
  </div>
);
```

```hikari rust
rsx! {
    Skeleton { rows: Some(3), height: "16px".to_string() }
}
```

## Accessibility

- Every block is `aria-hidden`: the placeholder is decoration, and a screen reader must not announce a stack of empty divs.
- Announce the wait on the container instead — `aria-busy="true"` on the region that is loading, cleared when the data arrives.
- The shimmer is a stylesheet animation; there is no prop to stop it per instance beyond `animated={false}`. Offer that still variant where motion would be distracting.
- Size the blocks from the real content's metrics; a placeholder that changes the layout on load is worse than no placeholder.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `width` | `String` | `"100%"` | — |
| `height` | `String` | `"16px"` | — |
| `radius` | `String` | `"var(--hk-radius-sm, 4px)"` | — |
| `animated` | `Boolean` | `true` | — |
| `tone` | `String as PropType<SkeletonTone>` | `"primary"` | — |

### Rust

**Props** — `Skeleton`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `width` | `String` | `"100%".to_string()` | Vue default `"100%"`. |
| `height` | `String` | `"16px".to_string()` | Vue default `"16px"`. |
| `radius` | `String` | `"var(--hk-radius-sm, 4px)".to_string()` | Vue default `"var(--hk-radius-sm, 4px)"`. |
| `animated` | `bool` | `true` | Shimmer sweep (`data-animated`; Vue default true, `false` omits the attribute entirely). |
| `tone` | `SkeletonTone` | `SkeletonTone::Primary` | Vue default `"primary"`. |
| `rows` | `Option<u32>` | `None` | Mirror-only rows convenience — `None` is the Vue atom (see the header delta). |

<!-- api:end -->

## Related components

- [HkSkeletonList](./skeleton-list.md) — a stack of these blocks with one gap and one tone.
- [HkSpinner](./spinner.md) — a busy indicator for a wait with no known shape.
- [HkEmptyState](./empty-state.md) — the panel for a finished load with nothing in it.
- [HkProgressBar](./progress-bar.md) — a measurable wait shown as a track.
