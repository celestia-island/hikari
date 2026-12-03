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

`HkWaterfall` 是按桶分组的卡片瀑布流的基础视图：一条条目流被分进有序的分区（报告或历史视图里的按天分桶），每个分区再排成互相独立的列，全部落在一个由组件自己掌管的滚动区域里。它是聊天瀑布流共享的父级——机制（分桶、分列、窗口化、活动桶跟踪）归它，内容一点不归它，内容都从插槽进来。

- 有边界、活在宿主自己的滚动表面里（对话框正文、页面分区）、只需要密集堆叠的卡片集合，是 [HkMasonry](./masonry.md)：同样的分列思路，但不掌管滚动、不做虚拟化。
- 没有列的普通纵向列表是 `HkCardList`；瀑布流是给这样一种内容准备的——卡片高度不一，应当堆叠而不是分行对齐。
- 瀑布流转发的停靠插槽（`dockTop` / `dockBottom`）属于 [HkScrollContainer](./scroll-container.md)；浮在页面之上的停靠是 [HkDockBar](./dock-bar.md)。

## 导入

```tsx
import { HkWaterfall, type WaterfallBucket, type WaterfallCardSlotProps } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Waterfall, WaterfallBucket, WaterfallItem, WaterfallColumns, waterfall_group_buckets
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 一侧是普通函数 `Waterfall(WaterfallProps { … })`。两种形态有一处结构性差别：Vue 接收一条扁平的 `items` 流加一个 `bucketOf(item, index)` 回调，自己完成分组；而 Rust 镜像直接把分区当作数据接收（`buckets: Vec<WaterfallBucket>`）——手里仍是一条扁平流的宿主，用 `waterfall_group_buckets` 给它分桶，这个函数读取每个条目自己的 `bucket` 字段，并保持 Vue 那张映射表所做的首次出现顺序。

## 桶与列

分区来自 `bucketOf`：调用时传给它条目以及条目在**整条**流里的下标（与 `itemKeyOf` 不同），键保持首次出现的顺序。`null`、`undefined` 或 `""` 键都落进同一个无名分区，完全没有 `bucketOf` 时列表就是一个扁平分区。每个分区把它的键写在 `data-*` 属性上（默认 `data-waterfall-bucket`），以便跳转能寻址到它。

`columns` 是一个数字或 `"auto"`；`"auto"` 从实测宽度与 `columnMinWidth` 推导列数。分区内部按**最旧 → 最新**遍历条目，每个条目落进当前最短的那一列，所以刚被前插的（最新）条目是遍历的最后一步，而先前的条目不会换列。卡片数少于列数的分区，那些「空」列会塌成零宽，而不是白占一份行宽。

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

两种形态下，第二个分区都只有一张卡片、却有若干列，所以它的第二列会塌掉，而不是在旁边空占一块半宽的位置。Rust 示例里那个尾部的 `data-empty` 列出现在标记中，正是因为这个原因。

## 自动列数与侧栏

`columns="auto"` 时列数是 `floor(width / columnMinWidth)`，且不小于一；Vue 通过自己根上的 `ResizeObserver` 读取这个宽度，而 Rust 镜像把它作为 `width` prop 传入（0 表示「未知」，得到一列）。`rail` 插槽画在滚动器上方、作为它的兄弟——Vue 一侧它拿到桶、活动键和一个 `jumpToBucket` 函数，在 Rust 镜像里它是一个普通的 `Option<Element>`，由宿主用同样的数据自己构建；镜像不提供自己的 `jumpToBucket`——它把滚动机制留给宿主，改为导出纯决策函数（`waterfall_active_bucket`、`waterfall_back_top_visible`）。

Vue 形态还暴露 `jumpToBucket`、`backToTop`、`getScrollTop`、`refresh`，以及实时的 `activeBucket` / `backTopVisible` ref，并发出 `update:activeBucket` / `update:backTopVisible`，这样调用方的回到顶部按钮可以搭同一趟滚动，而不必自己再加一个监听器。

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

## 空状态

完全没有桶时——Vue 一侧是空 `items` 数组，Rust 一侧是空 `buckets` 向量——`empty` 插槽代替各分区渲染。滚动区域、侧栏与浮层仍挂载在它四周，所以回到顶部按钮或输入停靠不会随内容一起闪掉。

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

**属性**

| 名称 | 类型 | 默认值 | 必填 |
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

| 事件 | 载荷 |
| --- | --- |
| `update:activeBucket` | — |
| `update:backTopVisible` | — |

### Rust

**属性** — `Waterfall`

| 属性 | 类型 | 默认值 | 说明 |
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

## 无障碍

- 区域的名字来自 `ariaLabel`（瀑布流根上的 `aria-label`）；不给的话根就是一个没有名字的 `div`，所以只要瀑布流是页面上可区分的一块区域，就请传一个。
- 每张卡片都是宿主的插槽内容，所以阅读顺序就是各列的渲染顺序——按「最旧到最新」落位意味着 DOM 顺序跟随列，而不跟随条目流；必须按条目流顺序到达的卡片，应当自带标题。
- Vue 的窗口化只挂载视口附近的几屏（`overscanScreens`）；Rust 镜像没有窗口化，会挂载每一张卡片，所以那一侧的超长分区会付出完整的 DOM 代价。
- 程序化跳转在 Vue 一侧会读取 `prefers-reduced-motion` 并回落到瞬时滚动；Rust 镜像则把纯决策函数导出给自有滚动元素的宿主。

## 相关组件

- [Masonry](./masonry.md)——为宿主自己滚动表面内、有边界的卡片集合做实测但不虚拟化的堆叠。
- [Card](./card.md)——`card` 插槽里通常放的卡片。
- `CardList`——朴素的单列卡片列表。
- [ScrollContainer](./scroll-container.md)——瀑布流转发其停靠插槽的滚动宿主。
