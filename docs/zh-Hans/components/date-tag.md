---
title: DateTag 日期标签
icon: calendar
component:
  layer: layer1
  group: data-display
  order: 110
  vue: HkDateTag
  rust: DateTag
---

# DateTag 日期标签

`HkDateTag` 是一个随语言变化的日期胶囊：一条横线，日历数字按**当前**语言书写日期的顺序排列——中文是「年在前」的 `2024/10/06`，英文是「年在后」的 `10/06/2024`，德文与俄文是「日在前」的 `06.10.2024`——并用该语言自己的分隔符连接。它是通用的业务部件，而不是表单字段：宿主在表格和卡片里渲染紧凑的逐行日期，切换语言时这一行会立刻重排。

- 打开 `time` 后，第四个颜色较淡的片段在分隔空档之后承载时钟。
- `value` 为空或无法解析时，只渲染胶囊外壳、没有子节点——空状态由调用方负责。
- 需要由用户**挑选**日期时，这不是那个控件；日期输入掌握那条流程，胶囊只负责展示它存下的值。

## 导入

```tsx
import { HkDateTag } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DateTag
use hikari_components::prelude::*; // rsx!, VNode
```

## 语言顺序与分隔符

片段顺序与两个分隔符，就是 `Intl.DateTimeFormat(locale, { year: "numeric", month: "2-digit", day: "2-digit" })` 给出的那套。Vue 每次渲染都向平台格式化器提问，所以宿主调用 `setLocale` 会让这一行重排；Rust 镜像把同一套九种语言的排版写成表，并在每次渲染时从 i18n 上下文读取当前语言。

月和日补零，年从不补零。年份片段与可选的时钟片段使用较淡的上下文墨色；月与日是正文墨色。

```hikari tsx
import { HkDateTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkDateTag value="2024-10-06" />
    <HkDateTag value={1728172800000} />
    <HkDateTag value={new Date(2024, 9, 6)} />
    <HkDateTag value="not-a-date" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        DateTag { value: Some("2024-10-06".to_string()) }
        DateTag { value: Some("1728172800000".to_string()) }
        DateTag { value: Some("2024-1-6".to_string()) }
        DateTag { value: Some("not-a-date".to_string()) }
    }
}
```

Rust 一侧的 `value` 只接受字符串形式：纯日期 `YYYY-M-D`、可选的 `THH:MM[:SS]`（`T` 也可以换成空格），或十进制的纪元**毫秒**字符串——绝不是秒。纪元值按 UTC 解读，因为这个 crate 在本期不携带时区库；Vue 则把同一瞬间渲染在宿主的本地时区。镜像还容忍不补零的 `2024-1-6`，而 Vue 的 `Date` 解析器会拒绝它、渲染成空胶囊。越界日期（`2026-02-31`）在两种形态下都解析为空——镜像校验日历，而不是让一个会归一的构造函数把它滚进三月。

## 时间片段

`time` 追加颜色较淡的时钟片段：小时与分钟、两位。在 Vue 里 `seconds` 会把同一个片段加宽成 `hour:minute:second`，`time` 关闭时它什么也不做；Rust 镜像只有 `HH:mm` 这一种形态。

```hikari tsx
import { HkDateTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkDateTag value="2024-10-06T09:05:00" time />
    <HkDateTag value="2024-10-06T09:05:59" time seconds />
    <HkDateTag value="2024-10-06" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        DateTag { value: Some("2024-10-06T09:05:00".to_string()), time: true }
        DateTag { value: Some("2024-10-06T09:05:59".to_string()), time: true }
        DateTag { value: Some("2024-10-06".to_string()) }
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `value` | <code>[String, Number, Date] as PropType&lt;string &#124; number &#124; Date&gt;</code> | — | ✓ |
| `time` | `Boolean` | `false` | — |
| `seconds` | `Boolean` | `false` | — |

### Rust

**属性** — `DateTag`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | The date to render — `YYYY-M-D`, `YYYY-M-DTHH:MM[:SS]` or a decimal epoch-MILLISECONDS string (Vue: <code>Date &#124; number &#124; string</code>, required). |
| `time` | `bool` | `false` | Append the muted time segment (Vue default `false`). |
| `class` | `String` | `""` | Appended to the root span, after `hk-date-tag`. |

<!-- api:end -->

## 无障碍

- 胶囊是一段单一的行内文本，屏幕阅读器按出现顺序读出数字与分隔符——和视力正常的读者看到的顺序一致。
- 分隔符是较淡的墨色，而不是被隐藏的字形：它们留在文本里，并按该语言的标点被读出。
- 时钟片段刻意做淡，让扫视一行时先落在日期上；但它仍然是文本，仍然会被播报。
- 空胶囊完全没有文字。如果缺失日期本身有意义，请渲染调用方自己的占位（[HkEmptyState](./empty-state.md) 的一行，或一个「—」），而不是留下一个什么都不播报的空白胶囊。

## 相关组件

- [HkStatusPill](./status-pill.md) —— 另一种紧凑的行内读数：健康状态而不是日期。
- [HkCountdownDigit](./countdown-digit.md) —— 会动的时钟，用于剩余秒数而不是某个瞬间。
- [HkEmptyState](./empty-state.md) —— 日期缺失时由调用方拥有的空状态处理。
