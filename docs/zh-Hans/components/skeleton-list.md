---
title: SkeletonList 骨架列表
icon: list-start
component:
  layer: layer1
  group: feedback
  order: 70
  vue: HkSkeletonList
---

# SkeletonList 骨架列表

`HkSkeletonList` 是堆叠的加载占位：一块列表形状的区块，行高一致、行间一个间距，在真实行还在路上时先画出来。它是 Vue 侧由 [HkSkeleton](./skeleton.md) 组合出的便捷件，所以列表页只需一个组件，而不是一排原子的循环。

- 单根条、一个头像，或任意尺寸的占位，用 [HkSkeleton](./skeleton.md)：这个组件只会画满宽的行。
- 形状不是列表的等待——图表、卡片、整页——交给 [HkSpinner](./spinner.md)，或手工摆放一组骨架块。
- 请求结束却一行都没有时，占位让位给 [HkEmptyState](./empty-state.md)。

## 导入

```tsx
import { HkSkeletonList } from "@celestia-island/hikari";
```

这个组件没有 Rust 对应物：镜像 crate 只提供 [HkSkeleton](./skeleton.md) 原子，它在 Rust 一侧用 `rows` 属性覆盖同一场景。

## 行数、行高与间距

`count` 是画几行（默认 `3`），`itemHeight` 是每行高度（默认 `"40px"`，一个典型列表行的高度），`gap` 是行间距（默认 `"8px"`）。`count` 按首屏装得下的行数来定，而不是按页大小：比视口还长的占位列表滚到底也不结束，那绝不是想要的印象。

```hikari tsx
import { HkSkeletonList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px" };

export default () => (
  <div style={column}>
    <HkSkeletonList />
    <HkSkeletonList count={5} itemHeight="56px" gap="12px" />
  </div>
);
```

## 色调

`tone` 直接透传给原子：`primary`（默认）或 `muted`——列表落在带底色面板上时更安静的灰。同一个列表里的行共用一个色调，因为深浅不齐的行读起来像数据，而不像占位。

```hikari tsx
import { HkSkeletonList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = {
  padding: "16px",
  border: "1px solid #e4e4e7",
  borderRadius: "8px",
  background: "#fafafa",
};

export default () => (
  <div style={panel}>
    <HkSkeletonList count={4} itemHeight="48px" tone="muted" />
  </div>
);
```

## 无障碍

- 列表本身是 `aria-hidden`，里面的每一行也是：这里没有内容，读屏不该走一遍空行。
- 加载状态挂在拥有这个列表的区域上——取行期间给它 `aria-busy="true"`，取到后清除。
- 占位的几何要贴近真实行（高度与间距）：占位的意义就是预留布局，尺寸对不上恰好制造了骨架本要避免的那次跳动。
- 因为行没有名字，区域还需要自己的忙碌文案或标题；只靠占位，对辅助技术什么都说明不了。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `count` | `Number` | `3` | — |
| `itemHeight` | `String` | `"40px"` | — |
| `gap` | `String` | `"8px"` | — |
| `tone` | `String as PropType<SkeletonTone>` | `"primary"` | — |

<!-- api:end -->

## 相关组件

- [HkSkeleton](./skeleton.md)——构成这个列表的单个占位原子。
- [HkEmptyState](./empty-state.md)——加载回来什么都没有时要显示的面板。
- [HkSpinner](./spinner.md)——布局不是列表的等待用的忙碌指示。
- [HkLoadingVeil](./loading-veil.md)——整个界面等待时的阻塞遮罩。
