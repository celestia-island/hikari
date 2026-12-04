---
title: Waterfall 瀑布流
icon: gallery-vertical
component:
  layer: layer2
  group: scroll-layout
  order: 90
  vue: HkWaterfall
  rust: Waterfall
---

# Waterfall 瀑布流

`HkWaterfall` 是桶分組卡片瀑布流的基礎視圖：項目流分成有序區段（報表或歷史視圖的每日桶），每個區段排進獨立的欄，全都在元件所擁有的單一捲動區裡。它是聊天瀑布流所共用的父層——它擁有機制（分桶、欄、視窗化、作用中桶追蹤）而不擁有內容，內容經由插槽到達。

- 住在宿主自己的捲動表面裡（對話框內容體、頁面區段）而只需要密集排布的有界卡片集合是 [HkMasonry](./masonry.md)：同樣的欄想法，不擁有捲動，不虛擬化。
- 沒有欄的普通垂直清單是 `HkCardList`；瀑布流是給卡片高度不同、應該排布而不是成列的內容。
- 瀑布流所轉發的停靠插槽（`dockTop` / `dockBottom`）屬於 [HkScrollContainer](./scroll-container.md)；浮在頁面上的停靠是 [HkDockBar](./dock-bar.md)。

## 匯入

```tsx
import { HkWaterfall, type WaterfallBucket, type WaterfallCardSlotProps } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Waterfall, WaterfallBucket, WaterfallItem, WaterfallColumns, waterfall_group_buckets
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形態是普通函式 `Waterfall(WaterfallProps { … })`。兩種形態在一個結構上不同：Vue 取平坦 `items` 流加 `bucketOf(item, index)` 回呼並自己分組，而 Rust 鏡像把區段當資料接收（`buckets: Vec<WaterfallBucket>`）——仍持有單一平坦流的宿主用 `waterfall_group_buckets` 分桶，它讀每個項目自己的 `bucket` 欄位並保持 Vue 的 map 首次出現順序。

## 桶與欄

區段來自 `bucketOf`：它以項目與它在**整個**流裡的索引呼叫（不同於 `itemKeyOf`），而 key 保持首次出現順序。`null`、`undefined` 或 `""` key 落在同一個無名區段，而完全沒有 `bucketOf` 時清單是一個平坦區段。每個區段在 `data-*` 屬性上攜帶它的 key（預設 `data-waterfall-bucket`），好讓跳轉能定址它。

`columns` 是數字或 `"auto"`；`"auto"` 從實測寬度與 `columnMinWidth` 推導數量。區段內項目以**最舊 → 最新**走過，每個落進當下最短的欄，所以新前插（最新）的項目是走訪的最後一步，沒有較舊項目會換欄。卡片少於欄數的區段留下塌成零寬的「空」欄，而不是吃掉一列的一份。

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

兩種形態裡第二區段都有一張卡跨兩欄，所以它第二欄收合而不是在旁邊留一條半寬鬼影。Rust 樣本裡尾端 `data-empty` 欄在標記裡看得見，正是那個原因。

## 自動欄與軌道

`columns="auto"` 時數量是 `floor(width / columnMinWidth)`，永不低於一；Vue 經由自己根上的 `ResizeObserver` 讀那個寬度，而 Rust 鏡像把它當 `width` prop 接收（0 意味「未知」並產生一欄）。`rail` 插槽以兄弟身分畫在捲動器上方——Vue 一側它收到 buckets、作用中 key 與 `jumpToBucket` 函式，而 Rust 鏡像裡它是宿主以同樣資料建的純 `Option<Element>`；鏡像不附自己的 `jumpToBucket`——它把捲動機制留給宿主並改匯出純決定函式（`waterfall_active_bucket`、`waterfall_back_top_visible`）。

Vue 形態也暴露 `jumpToBucket`、`backToTop`、`getScrollTop`、`refresh` 與活的 `activeBucket` / `backTopVisible` refs，並發出 `update:activeBucket` / `update:backTopVisible`，好讓消費者的回到頂部按鈕搭同一趟捲動而不是自己加監聽器。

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

## 空狀態

完全沒有桶時 `empty` 插槽取代區段渲染——Vue 一側是空 `items` 陣列，Rust 一側是空 `buckets` 向量。捲動區、軌道與覆蓋層留在它周圍掛載，所以回到頂部按鈕或編輯器停靠不會隨內容一起閃掉。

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

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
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

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:activeBucket` | — |
| `update:backTopVisible` | — |

### Rust

**屬性** — `Waterfall`

| 屬性 | 類型 | 預設值 | 說明 |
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

## 無障礙

- 區域從 `ariaLabel` 取名稱（瀑布流根上的 `aria-label`）；沒有它時根是無名 `div`，所以瀑布流是可分辨的頁面區域時請傳一個。
- 每張卡都是宿主的插槽內容，所以閱讀順序是欄的渲染順序——最舊到最新的放置意味著 DOM 順序跟隨欄，不是項目流；必須按流順序到達的卡片應該自己帶標題。
- Vue 的視窗化只掛載視窗區附近的螢幕（`overscanScreens`）；Rust 鏡像沒有視窗化並掛載每張卡，所以很長的區段在那一側花完整 DOM。
- 程式化跳轉在 Vue 一側讀 `prefers-reduced-motion` 並回落到瞬時捲動；Rust 鏡像為擁有自己捲動元素的宿主匯出純決定函式。

## 相關元件

- [Masonry](./masonry.md) —— 有界卡片集合在宿主自己捲動表面內的量測式、非虛擬化排布。
- [Card](./card.md) —— `card` 插槽裡通常的卡片。
- `CardList` —— 樸素的單欄卡片清單。
- [ScrollContainer](./scroll-container.md) —— 瀑布流所轉發停靠插槽的捲動宿主。
