---
title: PlaceholderMarquee 占位跑马灯
icon: type-outline
component:
  layer: layer1
  group: text-inputs
  order: 120
  vue: HkPlaceholderMarquee
---

# PlaceholderMarquee 占位跑马灯

`HkPlaceholderMarquee` 是「占位文本放不进输入框」时的溢出策略。`marquee` 模式下，文字放得下时覆盖层只是 DOM 里一个不可见的测量探针，由宿主输入框显示它自己的原生占位文本；一旦文字溢出，覆盖层显现，把文字并排渲染三份放进一个裁剪窗口，并把整条带子循环左移。`truncate` 模式则在容器边缘直接截断并加省略号。

该组件没有 Rust 镜像，仅 Vue 实现。

- 带单位选择器的 token 预算用 [HkTokenInput](./token-input.md)；标签字段用 [HkTagInput](./tag-input.md)。
- 金额用 [HkMoneyInput](./money-input.md)。

## 导入

```tsx
import { HkPlaceholderMarquee, type PlaceholderVariant } from "@celestia-island/hikari";
```

组件只渲染覆盖层；输入框归宿主，宿主监听 `overflowChange`，并在这个边沿把原生占位文本换成这个覆盖层。

## 跑马灯与截断

`variant="marquee"`（默认）滚动溢出内容；`variant="truncate"` 用省略号截断。`text` 是占位字符串，`text` 为空时什么都不渲染。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkPlaceholderMarquee } from "@celestia-island/hikari";

const stage: CSSProperties = {
  display: "grid",
  gap: "8px",
  padding: "12px 0",
  maxWidth: "240px",
  border: "1px solid #d4d4d8",
  borderRadius: "8px",
  color: "#71717a",
  overflow: "hidden",
};

export default () => (
  <div style={stage}>
    <HkPlaceholderMarquee text="Search across every indexed document" />
    <HkPlaceholderMarquee text="Search across every indexed document" variant="truncate" />
  </div>
);
```

## 速度与方向

`speed` 是带子的行进速度，单位是像素每秒，默认 24。负的速度向右滚动（循环反向播放），速度为 0 则把带子停成静态文字——非有限的数值同理，它会回退到默认速度。动画是纯 CSS：一条注册过的无限关键帧动画，循环距离与时长写在内联自定义属性上，每次几何变化只测量一次，而不是每帧重算。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkPlaceholderMarquee } from "@celestia-island/hikari";

const stage: CSSProperties = {
  display: "grid",
  gap: "6px",
  padding: "12px 0",
  maxWidth: "200px",
  border: "1px solid #d4d4d8",
  borderRadius: "8px",
  color: "#71717a",
  overflow: "hidden",
};

export default () => (
  <div style={stage}>
    <HkPlaceholderMarquee text="Slow, left to right" speed={8} />
    <HkPlaceholderMarquee text="Fast, right to left" speed={-64} />
    <HkPlaceholderMarquee text="Parked in place" speed={0} />
  </div>
);
```

## 放进输入框

覆盖层对几何变化反应，而不是对输入反应：宿主元素上的 `ResizeObserver` 在每次尺寸变化时重新测量，`text` 变化则在下一帧绘制后重新测量。覆盖层自己的边界落在输入框之外半个像素——这个 epsilon 让刚好放得下的文字保持静止——并且它暴露 `setActive(active)`，让宿主在其输入框聚焦期间停住带子，以及 `measure()` 强制重测一次。覆盖层带 `aria-hidden`，所以永远不会与输入框自己的可访问名竞争。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `variant` | `String as PropType<PlaceholderVariant>` | `"marquee"` | — |
| `speed` | `Number` | `24` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `overflowChange` | `boolean` |

<!-- api:end -->

## 无障碍

- 覆盖层是 `aria-hidden="true"`：这段占位文字只是覆盖层，永远不会成为字段的名字或描述。
- 滚动的带子只是视觉提示；鼠标或键盘用户读到的仍然是字段的 `placeholder` / `aria-label`，与之前一样。
- 动画跑在合成器上，且组件在宿主输入框聚焦时停住它，所以它不会在活跃光标下继续跑；动画总开关（`html[data-css-animations="0"]` 与减弱动效）同样会把它停住。

## 相关组件

- [HkMoneyInput](./money-input.md)——以规范十进制文本为模型的金额字段。
- [HkTokenInput](./token-input.md)——带单位选择器的 token 预算。
- [HkTagInput](./tag-input.md)——带可搜索目录的有序标签字段。
- [HkTemplateField](./template-field.md)——`{{ token }}` 填充模板的编辑器。
