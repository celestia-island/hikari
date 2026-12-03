---
title: Masonry 瀑布式排列
icon: brick-wall
component:
  layer: layer2
  group: scroll-layout
  order: 100
  vue: HkMasonry
---

# Masonry 瀑布式排列

`HkMasonry` 是一种轻量、实测的瀑布式排列：条目流堆进互相独立的 flex 列里，每张卡片按**实测**高度落进当前**最短**的那一列，于是每一列读起来都是一摞连续的卡片——卡片接卡片，从来不是一条要等最高的邻居一起对齐的行带。它不掌管滚动，也不做虚拟化；它只是一块按其内容自定尺寸的普通区块。

- 带虚拟化、掌管滚动、按桶分组的同类组件是 [HkWaterfall](./waterfall.md)。卡片集合有边界、又活在宿主已经负责滚动的表面里（对话框正文、设置抽屉、页面分区）时，用这个组件。
- 单列卡片列表是 `HkCardList`；如果每张卡片高度一致，普通栅格比堆叠更简单。
- 这个组件只发布一种 Vue 形态、没有 Rust 镜像，所以同一表面上 Rust 宿主仍自己管布局。

## 导入

```tsx
import { HkMasonry, type MasonryCardSlotProps } from "@celestia-island/hikari";
```

没有 Rust 对应物：`packages/components/src` 里既没有 `Masonry`，也没有任何瀑布式排列原语，所以这套堆叠只存在于 Vue 一侧。

## 实测堆叠

每张卡片都待在一个包装元素里，组件用 `ResizeObserver` 观察它：某张卡片的内容高度一变——就地换行之类——新高度就上报，它下方的一切重新堆叠。这个包装对布局透明（`min-width: 0`），它存在的意义是让观察器对每个键只有一个稳定的盒子，无论卡片渲染的是什么。高度为零的回报（`display: none` 的子树）会被忽略，所以隐藏的卡片保留它最后已知的高度，而不会污染整张高度表。

这正是不用 CSS 多列布局、而用 flex 列的原因：多列布局的平衡器会把内容切碎，而且可能变陈旧，留着改动前的列高、把卡片裁在旧的底边；flex 列没有可切碎的东西——卡片要么整张落位，要么布局就是错的。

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

## 列

`columns` 是一个数字或 `"auto"`（默认）；`"auto"` 从根元素的实测宽度与 `columnMinWidth`（默认 220px）推导列数，且不小于一。因为每一列都共享 `flex: 1 1 0`，在一列里测到的高度在其他各列同样成立——这个不动点正是「测量 / 堆叠」循环在一轮重分配后就收敛、而不是来回震荡的原因。

条目按**第一 → 最后**遍历、落进当前最短的那一列，所以堆叠在高度允许的范围内保持阅读顺序。观察器还没上报的高度按**一个单位**而不是零计算：若按纯零计算，所有总计会一直相等，扫描就会把整条流全堆进第一列，所以未测量的流会按数目贪心堆叠，并在第一轮观察后自行修正。

列与列之间靠兄弟外边距隔开，从不用容器的 `gap`，所以塌掉的空列在两侧都不花间距——没有卡片的列（条目数少于列数）塌成零宽，而不是留下幸存者半宽、旁边空占一块位置。宿主用 `--hk-masonry-gap` 自定义属性调密度，它同时驱动卡片的纵向间距与兄弟的横向外边距。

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

## 空状态与键

`itemKeyOf` 提供高度表和跨列移动所依据的稳定身份；不给的话，流由位置下标作键——照样能渲染，但每当有条目从中间被移除，每个包装都要重新测量。`items` 为空数组时，`empty` 插槽在同一个根内取代各列渲染。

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

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<readonly unknown[]>` | — | ✓ |
| `itemKeyOf` | `Function as PropType<(item: unknown, index: number) => string>` | `undefined` | — |
| `columns` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `"auto"` | — |
| `columnMinWidth` | `Number` | `220` | — |
| `ariaLabel` | `String` | `undefined` | — |

<!-- api:end -->

## 无障碍

- 根的名字来自 `ariaLabel`；不给的话，这片瀑布式排列就是一个没有名字的 `div`，屏幕阅读器用户遇到它的卡片时没有一个可以跳过的区域。
- 阅读顺序是各列的 DOM 顺序，而堆叠按「第一 → 最后」逐条落进最短列，所以一张卡片的 DOM 位置不是它在 `items` 里的位置。条目流顺序重要时，请给每张卡片自己的标题，让标题成为可导航的单位。
- 实测包装对布局透明、不承载自己的语义，所以卡片自己的无障碍名仍是卡片的。
- 组件不添加任何键盘处理：任何焦点停靠点都属于内容，按普通文档顺序。

## 相关组件

- [Waterfall](./waterfall.md)——带虚拟化、掌管滚动、按桶分组的同类组件，用于聊天流。
- `CardList`——带分页与空状态的单列卡片列表。
- [Card](./card.md)——`card` 插槽通常渲染的卡片。
- [EmptyState](./empty-state.md)——`empty` 插槽通常渲染的面板。
