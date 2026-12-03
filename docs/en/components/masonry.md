---
title: Masonry
icon: brick-wall
component:
  layer: layer2
  group: scroll-layout
  order: 100
  vue: HkMasonry
---

# Masonry

`HkMasonry` is a lightweight, measured masonry: the item stream packs into independent flex columns, each card dropped into the currently **shortest** column by its **measured** height, so every column reads as one contiguous stack — a card after a card, never a row band that waits for its tallest neighbour. It owns no scroll and no virtualization; it is a plain block that sizes itself from its content.

- The virtualized, scroll-owning, bucket-grouped sibling is [HkWaterfall](./waterfall.md). Reach for this component when the card set is bounded and lives inside a surface the host already scrolls — a modal body, a settings drawer, a page section.
- A single-column list of cards is a `HkCardList`; if every card is the same height, an ordinary grid is simpler than packing.
- The component ships one Vue form and no Rust mirror, so a Rust host on the same surface keeps its own layout.

## Import

```tsx
import { HkMasonry, type MasonryCardSlotProps } from "@celestia-island/hikari";
```

There is no Rust counterpart: `packages/components/src` carries no `Masonry` and no masonry primitive, so the packing exists only on the Vue side.

## Measured packing

Every card sits in a wrapper the component observes with a `ResizeObserver`: when a card's content changes height — rows swapping in place — the new height is reported and everything below it re-packs. The wrapper is layout-transparent (`min-width: 0`) and exists so the observer has one stable box per key whatever the card renders. A zero-height report (a `display: none` subtree) is ignored, so a hidden card keeps its last known height rather than poisoning the table.

This is the reason the layout is flex columns rather than CSS multicol: a multicol balancer fragments content and can go stale, keeping the pre-change column height and clipping cards at the old bottom edge; flex columns have nothing to fragment — a card is placed whole or the layout is wrong.

```hikari tsx
import { HkMasonry, HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

interface Note { id: string; title: string; lines: string[] }

const notes: Note[] = [
  { id: "a", title: "Short", lines: ["One line."] },
  { id: "b", title: "Tall", lines: ["First.", "Second.", "Third."] },
  { id: "c", title: "Medium", lines: ["First.", "Second."] },
  { id: "d", title: "Short", lines: ["One line."] },
];

const frame: CSSProperties = { maxWidth: "520px" };

export default () => (
  <div style={frame}>
    <HkMasonry
      items={notes}
      columns={2}
      itemKeyOf={(item) => (item as Note).id}
      ariaLabel="Notes"
      v-slots={{
        card: ({ item }: { item: unknown }) => (
          <HkCard title={(item as Note).title}>
            {(item as Note).lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </HkCard>
        ),
      }}
    />
  </div>
);
```

## Columns

`columns` is a count or `"auto"` (the default); `"auto"` derives the count from the measured width of the root and `columnMinWidth` (220px by default), never below one. Because every column shares `flex: 1 1 0`, a height measured in one column stays valid in all the others — that fixed point is why the measure/pack loop converges after one redistribution instead of oscillating.

Items walk **first → last** into the currently shortest column, so the packing keeps reading order as far as the heights allow. A height the observers have not reported yet counts as **one unit** rather than zero: with plain zeros every total would stay equal and the scan would strand the whole stream in the first column, so an unmeasured stream packs count-greedy and corrects itself on the first observation pass.

Columns are spaced by sibling margins, never a container `gap`, so a collapsed empty column costs no gap on either edge — a column with no cards (fewer items than columns) collapses to zero width rather than leaving the survivor at half width beside a ghost. Hosts tune the density with the `--hk-masonry-gap` custom property, which drives both the vertical card gap and the horizontal sibling margin.

```hikari tsx
import { HkMasonry, HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const labels = ["A", "B", "C", "D", "E", "F"];

const frame: CSSProperties = { maxWidth: "560px", ["--hk-masonry-gap" as string]: "16px" };

export default () => (
  <div style={frame}>
    <HkMasonry
      items={labels}
      columns="auto"
      columnMinWidth={160}
      itemKeyOf={(item) => String(item)}
      ariaLabel="Cards"
      v-slots={{ card: ({ item }: { item: unknown }) => <HkCard title={String(item)}><p>Body</p></HkCard> }}
    />
  </div>
);
```

## Empty and keys

`itemKeyOf` supplies the stable identity the height table and the cross-column moves are keyed by; without it the positional index keys the stream, which still renders but re-measures every wrapper whenever an item is removed from the middle. An empty `items` array renders the `empty` slot in place of the columns, inside the same root.

```hikari tsx
import { HkMasonry, HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "480px" };

export default () => (
  <div style={frame}>
    <HkMasonry
      items={[]}
      ariaLabel="Notes"
      v-slots={{ empty: () => <HkEmptyState title="Nothing pinned yet" description="Pin a note to see it here." /> }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `items` | `Array as PropType<readonly unknown[]>` | — | ✓ |
| `itemKeyOf` | `Function as PropType<(item: unknown, index: number) => string>` | `undefined` | — |
| `columns` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `"auto"` | — |
| `columnMinWidth` | `Number` | `220` | — |
| `ariaLabel` | `String` | `undefined` | — |

<!-- api:end -->

## Accessibility

- The root takes its name from `ariaLabel`; without it the masonry is an unnamed `div` and a screen-reader user meets its cards with no region to skip by.
- Reading order is the DOM order of the columns, and the packing walks the stream first → last by shortest column, so a card's DOM position is not its position in `items`. When stream order matters, give each card its own heading and let the heading be the navigable unit.
- The measured wrapper is layout-transparent and carries no semantics of its own, so the card's own accessible name stays the card's.
- The component adds no keyboard handling: any focus stop is the content's, in normal document order.

## Related components

- [Waterfall](./waterfall.md) — the virtualized, scroll-owning, bucket-grouped sibling for chat streams.
- `CardList` — the single-column card list with pagination and empty state.
- [Card](./card.md) — the card the `card` slot usually renders.
- [EmptyState](./empty-state.md) — the panel the `empty` slot usually renders.
