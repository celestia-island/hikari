---
title: RollingNumber 滚动数字
icon: binary
component:
  layer: layer1
  group: data-display
  order: 130
  vue: HkRollingNumber
  rust: RollingNumber
---

# RollingNumber 滚动数字

`HkRollingNumber` 把一个值渲染成每个字符一格的单元格；某个数字变化时，旧数字向上滑出、新数字滑入——纯 CSS keyframe，没有计数器、没有额外依赖。它用于在用户眼前不断变动的读数：实时 token 数、计时器、额度余额。没变化的字符（以及非 ASCII 数字）留在原地，所以 `1,234.56` 的分隔符保持不动，只有真正变了的数字会滚动。

- 值是按**字符**切分的，不是按数字：长度变化时整列重建、不做动画；变了的 `,`、`.`、`-` 原地替换。只有 `/^[0-9]$/` 会滚动。
- 从不变化的数字就是普通文本；需要在列里逐位对齐的数字用 [HkPrice](./price.md) 的 `tabular-nums`。
- 动画只是装饰：`prefers-reduced-motion` 下关闭滚动，新数字直接以静止态出现，终态完全一致。

## 导入

```tsx
import { HkRollingNumber } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RollingNumber
use hikari_components::prelude::*; // rsx!, VNode
```

Vue 一侧是受控组件：传入 `value`（`number | string`，必填），数值变化时重新渲染。Rust 一侧是同一套逐字符状态机，但渲染是静态的——它渲染传进来的值，所以下面的示例展示的是静止读数。

## 字符与单元格

每个字符都是独立的一格，组件不去猜数字在哪。金额的千分位逗号、小数点都是普通单元格；时钟的冒号、百分号也是。只有数字格会滚动。

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", fontSize: "28px", fontWeight: "600" };

export default () => (
  <div style={column}>
    <HkRollingNumber value="1,234.56" />
    <HkRollingNumber value="99.9%" />
    <HkRollingNumber value="04:59" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;font-size:28px;font-weight:600",
        RollingNumber { value: "1,234.56".to_string() }
        RollingNumber { value: "99.9%".to_string() }
        RollingNumber { value: "04:59".to_string() }
    }
}
```

## 哪些会滚动

两条规则决定动画，两条都来自按字符切分。字符数变了——`9` 变成 `10`、`99` 变成 `100`——单元格列表会被重建、不做任何动画，因为无法说哪个位置「还是同一个」数字。字符数不变时，每个字符发生变化的位置变成带新旧两个数字的滚动槽，没变的位置保持静止。

滚动随后提交：keyframe 声明为 `forwards`，静止态的 DOM 已经在「已提交单元格」该在的位置显示了新数字，下一次渲染就输出普通字符格。另有一个 350ms 兜底：若 `animationend` 始终不触发（全局动画开关会把 keyframe 停在 0%，没有兜底旧数字会永远留在屏幕上），兜底会强制提交这次滚动。

动画进不了静态快照，所以下面的 Rust 示例渲染的是已提交的读数；在浏览器里，同一组数字中变化的位置会滚动。

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "baseline", fontSize: "24px" };

export default () => (
  <div style={row}>
    <HkRollingNumber value="128" />
    <HkRollingNumber value="129" />
    <HkRollingNumber value="1,000" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:32px;align-items:baseline;font-size:24px",
        RollingNumber { value: "128".to_string() }
        RollingNumber { value: "129".to_string() }
        RollingNumber { value: "1,000".to_string() }
    }
}
```

## 实例键

Rust 镜像在渲染之外按 `instance_key` 记录每格的上一个字符；不传 key 时所有未加键的实例共用同一个槽位，两个渲染不同值的滚动数字在滚动过程中可能短暂显示对方的旧数字。可能出现这种情况时，请给每个读数传一个不同的 key。这个 key 只是镜像专有：Vue 的状态是组件实例级的，不需要这个 prop。

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", fontSize: "20px" };

export default () => (
  <div style={column}>
    <HkRollingNumber value="8,231" />
    <HkRollingNumber value="16,462" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;font-size:20px",
        RollingNumber {
            value: "8,231".to_string(),
            instance_key: Some("tokens-in".to_string()),
        }
        RollingNumber {
            value: "16,462".to_string(),
            instance_key: Some("tokens-out".to_string()),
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
| `value` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | — | ✓ |

### Rust

**属性** — `RollingNumber`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | The rendered text (Vue: `value`, <code>number &#124; string</code>, required there; `""` here because Rust props need a `Default`). |
| `instance_key` | `Option<String>` | `None` | Registry slot for the previous-character tracking (mirror-only; see the header's state note). |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |

<!-- api:end -->

## 无障碍

- 根节点是普通 `<span>`，数字都是文本，辅助技术读到的是一个完整字符串（`1,234.56`），而不是逐字符播报。DOM 里没有任何可聚焦元素，组件也不触发事件。
- 滚动只是装饰：动画不会向 DOM 暴露额外状态，已提交的单元格携带的就是滚动结束时的那一个字符。
- `prefers-reduced-motion: reduce` 会关闭 keyframe，走的是同一条提交路径，新数字照样出现在屏幕上。
- 在周围文本里给这个数字一个标签（图注、表头）——组件本身不命名任何东西。

## 相关组件

- [HkPrice](./price.md) —— 金额展示原子组件，等宽数字并可选参考汇率换算。
- [HkShareBar](./share-bar.md) —— 「X / Y」占比的横向比例条。
- [Comment](./comment.md) —— 承载数字周围正文的评论块。
- [HkProgressBar](./progress-bar.md) —— 用条形而不是数字表达的有界比例。
- [HkSpinner](./spinner.md) —— 数字还无可显示时的「仍在处理」指示。
