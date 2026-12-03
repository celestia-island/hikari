---
title: Waterfall
icon: gallery-vertical
component:
  layer: layer2
  group: scroll-layout
  order: 90
  vue: HkWaterfall
  rust: Waterfall
---

# Waterfall

`HkWaterfall` is the base view for bucket-grouped card waterfalls: an item stream grouped into ordered sections (the day buckets of a reports or history view), each section laid out into independent columns, all of it inside one scroll region the component owns. It is the parent the chat waterfalls share — it owns the mechanism (bucketing, columns, windowing, active-bucket tracking) and none of the content, which arrives through slots.

- A bounded card set that lives inside the host's own scrolling surface — a modal body, a page section — and only needs dense packing is [HkMasonry](./masonry.md): same column idea, no scroll ownership, no virtualization.
- A plain vertical list with no columns is a `HkCardList`; the waterfall is for content whose cards differ in height and should pack rather than band.
- The dock slots the waterfall forwards (`dockTop` / `dockBottom`) belong to [HkScrollContainer](./scroll-container.md); a dock that floats over a page is [HkDockBar](./dock-bar.md).

## Import

```tsx
import { HkWaterfall, type WaterfallBucket, type WaterfallCardSlotProps } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Waterfall, WaterfallBucket, WaterfallItem, WaterfallColumns, waterfall_group_buckets
use hikari_components::prelude::*; // rsx!, VNode
```

The Rust form is a plain function, `Waterfall(WaterfallProps { … })`. The two forms differ in one structural way: Vue takes a flat `items` stream plus a `bucketOf(item, index)` callback and groups it itself, while the Rust mirror takes the sections as data (`buckets: Vec<WaterfallBucket>`) — a host that still holds one flat stream buckets it with `waterfall_group_buckets`, which reads each item's own `bucket` field and keeps the first-appearance order Vue's map does.

## Buckets and columns

Sections come from `bucketOf`: it is called with the item and its index in the **whole** stream (unlike `itemKeyOf`), and the keys keep their first-appearance order. A `null`, `undefined` or `""` key lands in the same unnamed section, and with no `bucketOf` at all the list is one flat section. Each section carries its key on a `data-*` attribute (default `data-waterfall-bucket`) so a jump can address it.

`columns` is a count or `"auto"`; `"auto"` derives the count from the measured width and `columnMinWidth`. Inside a section, items are walked **oldest → newest** and each is dropped into the currently shortest column, so a newly prepended (newest) item is the last step of the walk and no older item changes column. A section with fewer cards than columns leaves "empty" columns that collapse to zero width instead of eating a share of the row.

```hikari tsx
import { HkWaterfall, HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

interface Report { id: string; day: string; title: string }

const reports: Report[] = [
  { id: "r3", day: "Today", title: "Nightly export" },
  { id: "r2", day: "Today", title: "Index rebuild" },
  { id: "r1", day: "Yesterday", title: "Backup" },
];

const frame: CSSProperties = { height: "320px", maxWidth: "520px" };

export default () => (
  <div style={frame}>
    <HkWaterfall
      items={reports}
      columns={2}
      bucketOf={(item) => (item as Report).day}
      itemKeyOf={(item) => (item as Report).id}
      ariaLabel="Reports"
      v-slots={{
        bucketHeader: ({ bucketKey }: { bucketKey: string }) => <h3>{bucketKey}</h3>,
        card: ({ item }: { item: unknown }) => (
          <HkCard title={(item as Report).title}>
            <p>Finished with no warnings.</p>
          </HkCard>
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:320px;max-width:520px",
        Waterfall {
            aria_label: Some("Reports".to_string()),
            columns: WaterfallColumns::Count(2),
            buckets: vec![
                WaterfallBucket {
                    key: "Today".to_string(),
                    header: Some(rsx! { h3 { "Today" } }),
                    items: vec![
                        WaterfallItem { key: "r2".to_string(), bucket: "Today".to_string(), content: rsx! { Card { title: Some("Index rebuild".to_string()), p { "Finished with no warnings." } } } },
                        WaterfallItem { key: "r3".to_string(), bucket: "Today".to_string(), content: rsx! { Card { title: Some("Nightly export".to_string()), p { "Finished with no warnings." } } } },
                    ],
                },
                WaterfallBucket {
                    key: "Yesterday".to_string(),
                    header: Some(rsx! { h3 { "Yesterday" } }),
                    items: vec![
                        WaterfallItem { key: "r1".to_string(), bucket: "Yesterday".to_string(), content: rsx! { Card { title: Some("Backup".to_string()), p { "Finished with no warnings." } } } },
                    ],
                },
            ],
        }
    }
}
```

In both forms the second section holds one card across two columns, so its second column collapses instead of leaving a ghost half-width beside it. In the Rust sample the trailing `data-empty` column is visible in the markup for exactly that reason.

## Auto columns and the rail

With `columns="auto"` the count is `floor(width / columnMinWidth)`, never below one; Vue reads that width through a `ResizeObserver` on its own root, while the Rust mirror takes it as the `width` prop (0 means "unknown" and yields one column). The `rail` slot is drawn above the scroller as a sibling — it receives the buckets, the active key and a `jumpToBucket` function on the Vue side, and in the Rust mirror it is a plain `Option<Element>` the host builds with the same data; the mirror ships no `jumpToBucket` of its own — it leaves the scroll mechanism to the host and exports the pure decision functions (`waterfall_active_bucket`, `waterfall_back_top_visible`) instead.

The Vue form also exposes `jumpToBucket`, `backToTop`, `getScrollTop`, `refresh` and the live `activeBucket` / `backTopVisible` refs, and emits `update:activeBucket` / `update:backTopVisible` so a consumer's back-to-top button rides the same scroll pass instead of adding a listener of its own.

```hikari tsx
import { HkWaterfall, HkCard, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", maxWidth: "640px" };

function card(label: string) {
  return (
    <HkCard title={label}>
      <p>Two lines of summary.</p>
      <p>And a second paragraph.</p>
    </HkCard>
  );
}

export default () => (
  <div style={frame}>
    <HkWaterfall
      items={[{ id: "n1" }, { id: "n2" }, { id: "o1" }]}
      columns="auto"
      columnMinWidth={180}
      bucketOf={(item) => ((item as { id: string }).id.startsWith("n") ? "Newest" : "Older")}
      estimatedItemHeight={140}
      ariaLabel="Recent activity"
      v-slots={{
        bucketHeader: ({ bucketKey }: { bucketKey: string }) => <h3>{bucketKey}</h3>,
        rail: () => <div style={{ display: "flex", gap: "6px", paddingBottom: "8px" }}>
          <h3 style={{ margin: 0, fontSize: "12px" }}>Newest</h3>
          <HkButton size="sm" variant="ghost">Jump</HkButton>
        </div>,
        card: ({ item }: { item: unknown }) => card((item as { id: string }).id),
        overlay: () => <HkButton size="sm" variant="secondary">Back to top</HkButton>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:320px;max-width:640px",
        Waterfall {
            aria_label: Some("Recent activity".to_string()),
            columns: WaterfallColumns::Auto,
            width: 640.0,
            column_min_width: 180.0,
            buckets: waterfall_group_buckets(&[
                WaterfallItem { key: "n1".to_string(), bucket: "Newest".to_string(), content: rsx! { Card { title: Some("n1".to_string()), p { "Two lines of summary." } } } },
                WaterfallItem { key: "n2".to_string(), bucket: "Newest".to_string(), content: rsx! { Card { title: Some("n2".to_string()), p { "Two lines of summary." } } } },
                WaterfallItem { key: "o1".to_string(), bucket: "Older".to_string(), content: rsx! { Card { title: Some("o1".to_string()), p { "Two lines of summary." } } } },
            ]),
            overlay: Some(rsx! { Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Back to top" } }),
        }
    }
}
```

## Empty state

The `empty` slot renders instead of the sections when there are no buckets at all — an empty `items` array on the Vue side, an empty `buckets` vector on the Rust side. The scroll region, the rail and the overlay stay mounted around it, so a back-to-top button or a composer dock does not flicker out with the content.

```hikari tsx
import { HkWaterfall, HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px", maxWidth: "480px" };

export default () => (
  <div style={frame}>
    <HkWaterfall
      items={[]}
      ariaLabel="Reports"
      v-slots={{ empty: () => <HkEmptyState title="No reports yet" description="Runs appear here as they finish." /> }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:220px;max-width:480px",
        Waterfall {
            aria_label: Some("Reports".to_string()),
            buckets: Vec::new(),
            empty: Some(rsx! { EmptyState { title: Some("No reports yet".to_string()), description: Some("Runs appear here as they finish.".to_string()) } }),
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
| `items` | `Array as PropType<readonly unknown[]>` | — | ✓ |
| `bucketOf` | <code>Function as PropType&lt;(item: unknown, index: number) =&gt; string &#124; null &#124; undefined&gt;</code> | `undefined` | — |
| `itemKeyOf` | `Function as PropType<(item: unknown, index: number) => string>` | `undefined` | — |
| `columns` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `1` | — |
| `columnMinWidth` | `Number` | `320` | — |
| `estimatedItemHeight` | `Number` | `120` | — |
| `estimatedItemHeightOf` | `Function as PropType<(item: unknown, index: number) => number>` | `undefined` | — |
| `overscanScreens` | `Number` | `1` | — |
| `animate` | `Boolean` | `true` | — |
| `activeBucket` | `String` | `undefined` | — |
| `activeThreshold` | `Number` | `24` | — |
| `backTopShow` | `Number` | `undefined` | — |
| `backTopHide` | `Number` | `undefined` | — |
| `sectionAttr` | `String` | `"data-waterfall-bucket"` | — |
| `ariaLabel` | `String` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:activeBucket` | — |
| `update:backTopVisible` | — |

### Rust

**Props** — `Waterfall`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `buckets` | `Vec<WaterfallBucket>` | `[]` | The sections to render (Vue: `items` + `bucketOf`). |
| `columns` | `WaterfallColumns` | `WaterfallColumns::Count(1)` | Column count, or `Auto` from `width` / `column_min_width`. |
| `column_min_width` | `f64` | `WATERFALL_DEFAULT_COLUMN_MIN_WIDTH (320.0)` | Minimum column width (px) used by `Auto` (Vue: `columnMinWidth`). |
| `width` | `f64` | `0.0` | Container width in px for `Auto` (Vue measures it; 0 = unknown → one column). |
| `section_attr` | `String` | `WATERFALL_DEFAULT_SECTION_ATTR.to_string()` | The `data-*` attribute carrying each section's bucket key (Vue: `sectionAttr`); validated by `waterfall_section_attr`. |
| `aria_label` | `Option<String>` | `None` | Accessible label for the waterfall region (Vue: `ariaLabel`). |
| `rail` | `Option<Element>` | `None` | The `rail` slot, drawn behind the scroller (a timeline mirroring the buckets). |
| `overlay` | `Option<Element>` | `None` | The `overlay` slot (floating affordances such as a back-to-top FAB). |
| `empty` | `Option<Element>` | `None` | The `empty` slot, rendered instead of the sections when there are no buckets. |

<!-- api:end -->

## Accessibility

- The region takes its name from `ariaLabel` (`aria-label` on the waterfall root); without it the root is an unnamed `div`, so pass one whenever the waterfall is a distinguishable region of the page.
- Every card is the host's slot content, so the reading order is the columns' render order — oldest-to-newest placement means the DOM order follows the columns, not the item stream; a card that must be reached in stream order should carry its own heading.
- Vue's windowing keeps only the screens near the viewport mounted (`overscanScreens`); the Rust mirror has no windowing and mounts every card, so a very long section costs full DOM on that side.
- Programmatic jumps read `prefers-reduced-motion` on the Vue side and fall back to an instant scroll; the Rust mirror exports the pure decision functions for a host that owns its own scroll element.

## Related components

- [Masonry](./masonry.md) — measured, un-virtualized packing for bounded card sets inside a host's own scroll surface.
- [Card](./card.md) — the usual card inside the `card` slot.
- `CardList` — the plain, single-column list of cards.
- [ScrollContainer](./scroll-container.md) — the scroll host whose dock slots the waterfall forwards.
