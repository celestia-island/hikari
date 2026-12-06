---
title: 角标文本
icon: pilcrow-left
component:
  layer: layer3
  group: window-desktop
  order: 40
  vue: HkCornerText
---

# CornerText

`HkCornerText` 是页头或页脚带某一个角落的一条文字通道：一串行内排布的条目，自动靠向那个角，在条目**之间**折行而不是在条目内部折行，默认读起来是「安静外观」的墨色。它之所以存在，是因为那条带子上的文字通道一度各自漂移成每个应用自己的 flex 包装器，把整行合规文字挤进一个 `nowrap` 行，或者把第二行裁到固定高度的带子之外。

- 只要外观里带着必须在窄窗口下也活下来的文字，就用它：备案号、版本字符串、系统名称、同一条通道上的状态胶囊。
- 一个实例就是**一个角落的一条通道**。把两个实例在列里堆起来，就给一个角落两行（身份在上、备案在下），各自保持该角落的对齐。
- 这条通道只装内容：它自己不画背景、边框或内边距，所以它既不是徽标（见 [Badge](./badge.md)），也不是状态胶囊。

本组件**仅 Vue**——Rust crate 没有 `CornerText` 镜像。

## 导入

所有 prop 都是可选的：`align` 是 `"start"`，`items` 是 `[]`，`as` 是 `"div"`，`muted` 是 `true`，`ariaLabel` 未设置。同一条通道有两种搭法——结构化的 `items` 列表，或用任意行内子节点写的默认插槽——两者可以并用，`items` 在前。

```tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
```

## 对齐与折行

`align` 取 `"start" | "center" | "end"`，覆盖页头 / 页脚的六个角落（两条带子上的左、中、右）。它**同时**驱动 flex 的对齐与折行后的文字对齐，所以一条右角通道即使条目溢到第二行，也仍然贴着右边缘——这正是本组件当初写出来要修的症状。

每个条目都是一个 `white-space: nowrap` 的原子。通道在原子**之间**折行，绝不在原子内部折行，所以一个备案号永远不会在序列中间断开；条目数量与可用宽度决定这条通道占几行。行间距与列间距是分开的（`2px` 与 `var(--space-8, 0.5rem)`），而通道是 `max-width: 100%` 加 `min-width: 0`，所以它会适应自己的角落，而不是把带子撑得更宽。

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const filings: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
  { key: "psb", text: "Example public-security 67890" },
  { key: "system", text: "Celestia console" },
];
const band: CSSProperties = { display: "grid", gap: "8px", width: "280px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={band}>
    <HkCornerText align="start" items={filings} />
    <HkCornerText align="center" items={filings.slice(0, 2)} />
    <HkCornerText align="end" items={filings.slice(2)} />
  </div>
);
```

## 条目、链接与空情形

一个条目是 `{ key, text, href? }`。带 `href` 时它渲染成 `a.hk-corner-text-entry[data-link="true"]`，在新标签页打开并带 `rel="noopener noreferrer"`——与本库别处的合规备案遵循同一份契约。不带 `href` 时就是一个普通 `span`。

`key` 是列表键，不会被渲染。两个条目可以共用一个 `text`，只要键不同。

通道**没有东西可画时什么都不画**。判断依据是渲染出来的节点，而不是插槽是否存在：`items` 列表条目数为零，加上一个返回 `[]`、`null`、`false`、`""` 或纯空白字符串的插槽，根本不产生元素，所以角落里不会留下一个带 flex 外边距的隐形盒子。数字永远算内容（`0` 是真实的），而任何元素或组件都算数，即使它渲染出来什么都看不见。

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const links: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
  { key: "plain", text: "Example filing 67890" },
];
const cell: CSSProperties = { display: "grid", gap: "8px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <div style={cell}>
      <HkCornerText align="start" items={links} />
    </div>
    <div style={cell}>
      <HkCornerText align="start" items={[]} v-slots={{ default: () => "" }} />
    </div>
    <div style={cell}>
      <HkCornerText align="start" items={[]}>
        <span>Slot content keeps the lane alive</span>
      </HkCornerText>
    </div>
  </div>
);
```

## 墨色、地标与 `nav` 标签

默认通道是弱化的——`data-muted="true"` 与 `opacity: 0.6`——所以外观文字比页面文字更安静。`muted={false}` 去掉该属性，为必须承载强调的角落恢复全墨色。

`as="nav"` 把通道渲染成 `<nav>` 而不是 `<div>`，这是合规链接组的形态。无障碍名称取自 `ariaLabel`——但**只在 `as` 为 `"nav"` 时**：在 `div` 上该 prop 被忽略，而在没有它的 `nav` 上这个地标就是未命名的。`as` 除 `"div"` 与 `"nav"` 之外不接受任何值。

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const filings: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
];
const corner: CSSProperties = { display: "grid", gap: "4px", justifyItems: "end", width: "260px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={corner}>
    <HkCornerText align="end" items={[{ key: "build", text: "build 2026.12.04" }]} />
    <HkCornerText align="end" as="nav" ariaLabel="Filings" items={filings} />
    <HkCornerText align="end" muted={false} items={[{ key: "warn", text: "Read-only mode" }]} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `align` | <code>String as PropType&lt;"start" &#124; "center" &#124; "end"&gt;</code> | `"start"` | — |
| `items` | `Array as PropType<HkCornerTextEntry[]>` | `() => []` | — |
| `as` | <code>String as PropType&lt;"div" &#124; "nav"&gt;</code> | `"div"` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `muted` | `Boolean` | `true` | — |

<!-- api:end -->

## 无障碍

- 通道的条目都是行内文字与锚点。`nowrap` 的原子规则意味着一个条目会被当作一整串不间断的字符串播报，这正是备案号想要的效果。
- `ariaLabel` 只在 `as="nav"` 时才到达 DOM。`div` 通道没有名称也没有角色——对于装饰性外观文字这是对的，也正因如此，一条链接通道应当做成带标签的 `nav`，好让它能被跳过或跳转过去。
- 链接条目是普通锚点：按顺序可用键盘到达，焦点可见样式由样式表给出（`underline`），它们会在新标签页打开却不播报这一点。如果这事重要，就把「新标签页」的提示写进条目文字。
- `muted` 是通道上的 `opacity: 0.6`，而不是一种颜色：在浅色背景上它会把有效对比度减半。若弱化默认值要用在访客必须阅读的内容上，请先检查。
- 空通道的判断让通道在没有东西可画时完全从无障碍树里消失，所以角落里永远不会在阅读顺序里留下一个匿名无名的盒子。
- 堆叠的通道在阅读顺序里是彼此独立的元素（身份在前，备案在后）——顺序就是 DOM 顺序，没有任何组角色把它们捆在一起。

## 相关组件

- [Badge](./badge.md)——计数或状态标记，用于角落文字需要盒子的场合。
- [CopyBadge](./copy-badge.md)——用户被期望去复制、而不仅仅是读的值。
- [AuthScreen](./auth-screen.md)——自带合规行的页脚所属的那层页面外壳。
