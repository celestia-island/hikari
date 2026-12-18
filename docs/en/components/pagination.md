---
title: Pagination
icon: chevrons-right
component:
  layer: layer2
  group: tables-lists
  order: 120
  vue: HkPagination
  rust: Pagination
---

# Pagination

`HkPagination` is the numbered page bar: previous/next arrows, the collapsed page run (first page, a window around the current one, the last page, an ellipsis wherever pages were folded), and the optional total read-out and size selector. It exists so paginated lists stop borrowing the "load more" tail when the producer knows the page count, and so every list page shows one pager shape.

- This is a **controlled** component and it stores nothing: `page` comes in, every request goes out through `update:page` (and the `change` emit) verbatim — no clamping, no local copy. The host owns the value; a host that ignores a request keeps its page.
- `pageCount` is the host's own division, never derived here: a producer that knows the window size and the total counts its pages and ships the number. The bar renders what it is told.
- For a list whose length is genuinely unknown (a feed, a growing tail), use [LoadMore](./load-more.md) instead — the pager needs an authoritative page count.

## Import

```tsx
import { HkPagination } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Pagination, PaginationSize, pagination_page_marks
use hikari_components::prelude::*; // PaginationProps, rsx!, VNode, EventHandler
```

The Rust form is a plain function, `Pagination(PaginationProps { … })`; inside `rsx!` the element form is `Pagination { … }` and every prop may be omitted except `page` / `page_count`. Vue's `update:page` + `change` pair is the single `on_page_change` there, and the `size` string is the `PaginationSize` enum — `Small`, `Medium` (the default), `Large`.

## The collapsed page run

The run shows page 1, a `siblings`-wide window around the current page, page `pageCount`, and one `…` mark wherever a run of unlisted pages was folded. The anchors always carry the edges: a window page that IS an edge is the anchor itself, and the square is never rendered twice. `siblings` defaults to `1`, which keeps the bar at five squares plus two arrows on a long run — the shape users can count at a glance. A degenerate `pageCount` (`<= 1`) renders the single first-page square with no ellipsis.

```hikari tsx
import { HkPagination } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "20px", width: "440px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => {
  const page = ref(5);
  return () => (
    <div style={frame}>
      <HkPagination page={page.value} pageCount={20} onChange={(p: number) => (page.value = p)} />
      <HkPagination page={2} pageCount={5} showTotal showSizer total={47} pageSize={10} />
      <p style={note}>A long run folds to anchors + window; a short one lists every page.</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        Pagination { page: 5, page_count: 20 }
        Pagination {
            page: 2,
            page_count: 5,
            total: Some(47),
            page_size: Some(10),
            show_total: true,
            show_sizer: true,
        }
    }
}
```

## Total read-out and size selector

`showTotal` renders the localized "start–end of total" line and needs BOTH `total` and `pageSize` — either missing keeps the line off rather than printing a guessed denominator. `showSizer` renders the size `<select>` with the legacy default list (`10 / 20 / 50 / 100`) plus the host's own size when it runs something the list does not carry; a pick emits `update:pageSize` + `sizeChange` and the HOST re-derives `pageCount` (the bar never re-divides or re-clamps).

## Wiring it to a page

The bar reports intent, the page owns the data: keep `page` in a ref (or the surface's data model), re-query on `change`, and render the window the query returned. `disabled` refuses every control on the bar — the arrows, the squares, the sizer — for a snapshot that must not navigate.

## Accessibility

- The bar is a `<nav>` landmark with `aria-label` ("Pagination"), so a screen reader names it and users can jump between the page bars of a long document.
- The current square carries `aria-current="page"` — the state is announced by the button itself, not by a wrapper.
- The arrows are real buttons with localized `aria-label`s ("Previous page" / "Next page") and render `disabled` at their ends; a disabled arrow is skipped in the tab order rather than announced as broken.
- The `…` marks are `aria-hidden` spans: the folded pages are not reachable controls, and an ellipsis is not a button — announcing it would suggest an affordance that does not exist.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `page` | `Number` | — | ✓ |
| `pageCount` | `Number` | — | ✓ |
| `total` | `Number` | `undefined` | — |
| `pageSize` | `Number` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `showTotal` | `Boolean` | `false` | — |
| `showSizer` | `Boolean` | `false` | — |
| `siblings` | `Number` | `1` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:page` | `number` |
| `change` | `number` |
| `update:pageSize` | `number` |
| `sizeChange` | `number` |

### Rust

**Props** — `Pagination`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `page` | `u32` | `0` | The current page (1-based). |
| `page_count` | `u32` | `0` | How many pages exist (the host's own division; never derived here). |
| `total` | `Option<u32>` | `None` | Full item count (renders the total read-out with `show_total`). |
| `page_size` | `Option<u32>` | `None` | Items per page (sizes the sizer and the total read-out). |
| `disabled` | `bool` | `false` | Refuses every control on the bar. |
| `size` | `PaginationSize` | `PaginationSize::Medium` | Size rung (`hk-pagination-{size}`). |
| `show_total` | `bool` | `false` | Render the "start–end of total" read-out (needs `total` + `page_size`). |
| `show_sizer` | `bool` | `false` | Render the size selector. |
| `siblings` | `u32` | `1` | Unlisted pages kept visible on each side of the current one. |
| `on_page_change` | `Option<EventHandler<u32>>` | `None` | A page was asked for (Vue: the `update:page` + `change` pair). |
| `on_size_change` | `Option<EventHandler<u32>>` | `None` | A sizer option was picked (Vue: the `update:pageSize` + `sizeChange` pair). |

<!-- api:end -->

## Related components

- [LoadMore](./load-more.md) — the bottom indicator for lists whose length is unknown; the two are alternatives per list, not layers.
- [Table](./table.md) — the common host: a windowed table puts this bar under its last row.
- [InfiniteTail](./infinite-tail.md) — the scroll-driven tail when the page should not grow a bar at all.
