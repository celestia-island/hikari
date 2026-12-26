---
title: 倒计时数字
icon: hash
component:
  layer: layer1
  group: data-display
  order: 125
  vue: HkCountdownNumber
---

# CountdownNumber 倒计时数字

`HkCountdownNumber` 把任意「已格式化的数字字符串」——`147`、`1.2k`、`9.8s`、`15`、`12,345`——渲染成一排翻牌格：每个数字一个 `1ch` 的里程表格，其余字符（`k`、`.`、`s`、`,`、`:`、`%`、空格）保持为静态文本。数值属性按原样转成字符串；组件自身不做格式化。

- 值变化时只有字符发生变化的数字格翻牌，沿用 [HkCountdownDigit](./countdown-digit.md) 的 `hk-flip-out` / `hk-flip-in` 关键帧（旧位向上翻出、新位从下方翻入，300 ms）。同一格再次翻牌时会重新生成 key，让关键帧从 0% 重新开始。
- 字符串长度变化时整体重建整排——数字不按位置强行对位，所以 `99` 到 `100` 是一排全新的格，而不是旧数字错位拼接。
- 字重与字号继承上下文：组件不带加粗覆盖，也没有固定 em 字号。数字格使用等宽数字、`1ch` 格宽、`1em` 行高与裁剪溢出。
- `[D]` 仅 Vue：该组件没有 Rust 镜像。

## 导入

```tsx
import { HkCountdownNumber } from "@celestia-island/hikari";
```

## 静止档位

首次渲染就是每个数字一格、每个分隔符一个静态 span，没有任何翻牌。下面的示例每 800 ms 跳动一次——一个已格式化的十进制值——只有发生变化的数字会滚动。

```hikari tsx
import { onUnmounted, ref } from "vue";
import { HkCountdownNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const processed = ref(147);
const timer = setInterval(() => {
  processed.value = processed.value > 0 ? processed.value - 1 : 147;
}, 800);
onUnmounted(() => clearInterval(timer));

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownNumber value={processed.value} label={`${processed.value} rows processed`} />
    <span>rows processed</span>
  </div>
);
```

## 一次滚动的单帧

一次翻牌由变化数字格内的一对数字组成：翻出的旧数字（`hk-flip-out`，向上翻出）与翻入的新数字（`hk-flip-in`，绝对定位在 `1ch` 窗口里、从下方翻入）。未变化的数字格保留自己的 DOM 节点、不播放动画；值不变是空操作。字符串长度变化时，所有格都在静止态重建。

下面的示例依次走过任务日志统计条携带的几种格式化形态。按下 `Next` 会替换整个字符串，因此变化的数字翻牌，而分隔符和单位字母保持不动。

```hikari tsx
import { ref } from "vue";
import { HkCountdownNumber, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const samples = ["147", "1.2k", "9.8s", "12,345"];
const index = ref(0);
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownNumber value={samples[index.value]} />
    <HkButton onClick={() => { index.value = (index.value + 1) % samples.length; }}>Next</HkButton>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `value` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `label` | `String` | `undefined` | — |

<!-- api:end -->

## 无障碍

- 根元素是带 `role="img"` 的 `span`，并带有无障碍名：传入 `label` 时用它，否则取当前值自身的原文（`12,345`）。
- 每个数字格都是 `aria-hidden="true"`：翻牌过程中同一格同时含旧数字和新数字，辅助技术应只读根元素上的一个名字，而不是两个数字。
- 当原始格式化字符串需要语境时请传入 `label`——例如用 `147 rows processed` 代替 `147`——因为屏幕阅读器只播报这个标签。
- 每 200 ms 到 1 s 变化一次的读数不应包进活动区域。请播报里程碑或旁边那句话，让滚动数字保持为静默的视觉反馈。
- 翻牌只是动画。动画被暂停时（`prefers-reduced-motion` 或 `html[data-css-animations="0"]`），逐格的 cronBus 兜底会在值变化 350 ms 后把翻牌落到新数字上，旧数字无法滞留。

## 相关组件

- [HkCountdownDigit](./countdown-digit.md) —— 带尾随单位的单个滚动倒计时格。
- [HkRollingNumber](./rolling-number.md) —— 逐字符读数，带 100 ms 的滑动滚动。
- [HkStatusPill](./status-pill.md) —— 服务状态比数字更重要时，放在数字旁的紧凑读数。
