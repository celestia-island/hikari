---
title: Skeleton 骨架屏
icon: bone
component:
  layer: layer1
  group: feedback
  order: 60
  vue: HkSkeleton
  rust: Skeleton
---

# Skeleton 骨架屏

`HkSkeleton` 是闪动的占位块：一块尺寸合适的圆角条，站在内容将来会出现的位置，让布局在数据落地时保持形状而不跳动。

- 一整列带统一间距的行是 [HkSkeletonList](./skeleton-list.md)，它仅提供 Vue 侧，内部正是组合这个原子。
- 说不清是什么的等待——保存、登录、导航——用 [HkSpinner](./spinner.md)；只有答案的形状已知时，骨架才有意义。
- 加载结束却什么都没有时，占位块由 [HkEmptyState](./empty-state.md) 取代，而不是留一片空白。

## 导入

```tsx
import { HkSkeleton, type SkeletonTone } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Skeleton, SkeletonTone
use hikari_components::prelude::*; // rsx!, VNode
```

## 宽、高与圆角

`width` 与 `height` 是 CSS 长度，所以卡片上的一行字是 `100%` 宽、`16px` 高，而常见的头像是带圆形圆角的正方形。`radius` 决定转角的处理——画圆就传 `"50%"`，也可以传样式表认识的任意令牌。`animated`（默认开）跑闪动扫光；关掉后是静止块，对于频繁重载的区域这是更安静的选择。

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

## 色调

`tone` 选块的墨色：`primary`（默认）或 `muted`——占位块落在本就有底色的表面上时用的更淡的灰。两种色调都会闪，变化的只是静止时的颜色。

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

## Rust 镜像的行模式

Rust 镜像保留了一个 Vue 没有的便捷项：`rows` 在样式表自带的列表容器里画出 N 行堆叠，除最后一行外都是满宽，最后一行取 60%，让整块读起来像文字而不像一根实心条。`rows` 为 1（或不传）时正是 Vue 的单个原子——见下方 API 说明；Vue 一侧请优先用 [HkSkeletonList](./skeleton-list.md)。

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

## 无障碍

- 每个块都是 `aria-hidden`：占位是装饰，读屏不该播报一堆空 div。
- 把等待状态挂在容器上——正在加载的区域加 `aria-busy="true"`，数据到达时清除。
- 闪动是样式表动画；除了 `animated={false}` 没有逐实例停掉它的属性。动效会分散注意力的地方就提供这个静止变体。
- 块的尺寸要按真实内容的度量来设；加载时改变布局的占位，比没有占位更糟。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `width` | `String` | `"100%"` | — |
| `height` | `String` | `"16px"` | — |
| `radius` | `String` | `"var(--hk-radius-sm, 4px)"` | — |
| `animated` | `Boolean` | `true` | — |
| `tone` | `String as PropType<SkeletonTone>` | `"primary"` | — |

### Rust

**属性** — `Skeleton`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `width` | `String` | `"100%".to_string()` | Vue default `"100%"`. |
| `height` | `String` | `"16px".to_string()` | Vue default `"16px"`. |
| `radius` | `String` | `"var(--hk-radius-sm, 4px)".to_string()` | Vue default `"var(--hk-radius-sm, 4px)"`. |
| `animated` | `bool` | `true` | Shimmer sweep (`data-animated`; Vue default true, `false` omits the attribute entirely). |
| `tone` | `SkeletonTone` | `SkeletonTone::Primary` | Vue default `"primary"`. |
| `rows` | `Option<u32>` | `None` | Mirror-only rows convenience — `None` is the Vue atom (see the header delta). |

<!-- api:end -->

## 相关组件

- [HkSkeletonList](./skeleton-list.md)——一组这样的块，共用同一个间距与色调。
- [HkSpinner](./spinner.md)——形状未知的等待用的忙碌指示。
- [HkEmptyState](./empty-state.md)——加载完成却为空时的面板。
- [HkProgressBar](./progress-bar.md)——以轨道形式呈现的可测量等待。
