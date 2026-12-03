---
title: ShareBar 占比条
icon: chart-gantt
component:
  layer: layer1
  group: data-display
  order: 150
  vue: HkShareBar
  rust: ShareBar
---

# ShareBar 占比条

`HkShareBar` 是横向占比条：一行标签、一个填充宽度为 `value / total` 的轨道，以及说明文字（默认是原始数值，也可以传入预格式化文本）。它是用量表、额度面板或任何明细列表里的一行「X / Y」——回答「这一行占整体多少」的形态。

- 条形只画占比这一件事：`percentOverride` 在宿主手里已经是百分比时直接指定（0–100）；否则按 `value / total` 计算，`total` 不为正时读作 0。
- 带标签与状态的有界量画成进度条用 [HkProgressBar](./progress-bar.md)；占比条永远是比较中的一行。
- 没有分母的单个数字归 [HkRollingNumber](./rolling-number.md) 或 [HkPrice](./price.md)；占比条的存在意义就是和相邻行一起读。

## 导入

```tsx
import { HkShareBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ShareBar, ShareBarProps
use hikari_components::prelude::*; // rsx!, VNode
```

Vue 一侧无内部状态：所有数字每次渲染都由 props 推导，`value` 一变填充就重新渲染。Rust 一侧用同一组 props 推导同一份几何。

## 占整体多少

`value` 是分子、`total` 是分母，填充宽度是夹紧后的百分比且保留小数（`1 / 3` 填 `33.333…%`，不是 `33%`）——样式表对宽度做过渡，取整会让填充与说明文字肉眼可见地不同步。说明文字是原始 `value` 经 `toLocaleString()`，所以有 `8,231` 的千分位。

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="glm-5.2" value={8231} total={20000} />
    <HkShareBar label="glm-5.3" value={5210} total={20000} />
    <HkShareBar label="other" value={6559} total={20000} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar { label: "glm-5.2".to_string(), value: 8231.0, total: 20000.0 }
        ShareBar { label: "glm-5.3".to_string(), value: 5210.0, total: 20000.0 }
        ShareBar { label: "other".to_string(), value: 6559.0, total: 20000.0 }
    }
}
```

## 说明文字与颜色

`caption` 是预格式化文本，优先于原始数字——用量表想显示 `41%` 而不是 `8,231` 时用它。`color` 用任意 CSS 颜色替换样式表的主色填充；不传则沿用主题墨色。两者都只影响呈现——播报始终使用标签与一位小数的占比。

Rust 镜像的说明文字回退值渲染成 en-US 分组形式，因为这个 crate 没有可查的语言表；没有语言的 Vue 宿主打印出的也是同样的数字。

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="used" value={8231} total={20000} caption="41%" />
    <HkShareBar label="cached" value={1200} total={20000} caption="1,200" color="#16a34a" />
    <HkShareBar label="free" value={0} total={20000} caption="0%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar {
            label: "used".to_string(),
            value: 8231.0,
            total: 20000.0,
            caption: Some("41%".to_string()),
        }
        ShareBar {
            label: "cached".to_string(),
            value: 1200.0,
            total: 20000.0,
            caption: Some("1,200".to_string()),
            color: Some("#16a34a".to_string()),
        }
        ShareBar { label: "free".to_string(), value: 0.0, total: 20000.0, caption: Some("0%".to_string()) }
    }
}
```

## 覆盖百分比

`percentOverride` 完全跳去除法，并被夹进 0–100：宿主手里已经是占比（`41.2`）、原始 `value` / `total` 并不是该画出来的数字时使用。负数或超过 100 的覆盖值会被夹紧，而不是画到轨道之外。

Rust 镜像为占比条加了一条可选的复制路径（`on_copy`）：传入处理函数后整行成为可激活区域，点击、Enter 或空格都会携带占比条自身的无障碍文本触发它。Vue 的占比条本身没有任何复制入口，所以这个 prop 在 Vue 侧没有对应项。

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="quota" value={1} total={4} percentOverride={80} caption="80%" />
    <HkShareBar label="clamped" value={1} total={4} percentOverride={250} caption="100%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar {
            label: "quota".to_string(),
            value: 1.0,
            total: 4.0,
            percent_override: Some(80.0),
            caption: Some("80%".to_string()),
        }
        ShareBar {
            label: "clamped".to_string(),
            value: 1.0,
            total: 4.0,
            percent_override: Some(250.0),
            caption: Some("100%".to_string()),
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
| `label` | `String` | — | ✓ |
| `value` | `Number` | — | ✓ |
| `total` | `Number` | — | ✓ |
| `caption` | `String` | `undefined` | — |
| `percentOverride` | `Number` | `undefined` | — |
| `color` | `String` | `undefined` | — |

### Rust

**属性** — `ShareBar`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `label` | `String` | `""` | The row label (Vue: required `label`). |
| `value` | `f64` | `0.0` | The numerator (Vue: required `value`). |
| `total` | `f64` | `0.0` | The denominator (Vue: required `total`). |
| `caption` | `Option<String>` | `None` | Pre-formatted value text; defaults to the raw number. |
| `percent_override` | `Option<f64>` | `None` | 0–100 override for the bar width; defaults to `value / total`. |
| `color` | `Option<String>` | `None` | Bar fill colour (any CSS colour); defaults to the sheet's primary. |
| `on_copy` | `Option<EventHandler<String>>` | `None` | Clipboard path (see the file header): fires with the bar's accessible text. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## 无障碍

- 根节点是 `role="img"`，`aria-label="<label>: <占比>%"`，保留一位小数（`glm-5.2: 41.2%`），所以占比条播报成一个数字，而不是三个散落的 span。
- 行标签是带 `title` 的普通文本，标签被截断时悬停仍可读到全文；说明文字是低调的等宽数字文本。
- 标准节点里没有任何可聚焦元素，也不触发事件，占比条不增加 Tab 停靠点。
- Rust 的 `on_copy` 扩展会把角色换成 `button` 并加 `tabindex="0"`：此时整行响应 Enter 与空格，触发的载荷与它的 `aria-label` 是同一个字符串，复制契约不会与播报漂移。只在确实需要可激活的行上使用。
- 颜色只是装饰：占比写在文本里，从不只靠填充色传达。

## 相关组件

- [HkRollingNumber](./rolling-number.md) —— 数值变化时数字滚动的实时读数。
- [HkPrice](./price.md) —— 按币种精度格式化的单个金额。
- [HkProgressBar](./progress-bar.md) —— 带标签、带自身状态语义的有界量。
- [Comment](./comment.md) —— 承载占比明细旁正文的评论块。
