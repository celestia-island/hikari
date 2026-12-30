---
title: 速率标签
icon: activity
component:
  layer: layer1
  group: data-display
  order: 115
  vue: HkRateTag
  rust: RateTag
---

# RateTag

`HkRateTag` 是一个传输速率读数：一条横线承载明亮的 `formatBytes` 数值（IEC 字节刻度——B / KiB / MiB / GiB，等宽数字），后接弱化的「/s」单位片段——例如 `1.2 MiB/s`。它是通用的业务部件，而不是表单字段：宿主在表格、底栏和状态行里渲染紧凑的逐行速率，数值跟随 prop 实时变化。

- 数值就是该量级的纯 `formatBytes` 结果——「每秒」由弱化的 `/s` 单位片段承载。
- 非有限或负数输入渲染确定的 `0 B` 值；完整的 `0 B/s` 三段仍会渲染——空状态由调用方负责。
- 该读数是无壳的：外层芯片负责内边距、背景与圆角——在加载底栏里就是 `HkTag size="sm"`。

## 导入

```tsx
import { HkRateTag } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RateTag
use hikari_components::prelude::*; // rsx!, VNode
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `bytesPerSecond` | `Number as PropType<number>` | — | ✓ |

### Rust

**属性** — `RateTag`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `bytes_per_second` | `f64` | `0.0` | Bytes per second; non-finite / negative renders the deterministic "0 B" value. |

<!-- api:end -->

## 用法——加载底栏的速度芯片

第一个消费者是工作区加载底栏：下载行把读数停在本行右端的 `HkTag size="sm"` 芯片里，标签句子省略号收缩时，每一行的速度都读在同一个视觉地址上。

```hikari tsx
import { HkRateTag, HkTag } from "@celestia-island/hikari";

export default () => (
  <HkTag size="sm" class="s-loading-dock__speed" aria-hidden="true">
    <HkRateTag bytesPerSecond={1258291.2} />
  </HkTag>
);
```