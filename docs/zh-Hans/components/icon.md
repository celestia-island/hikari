---
title: Icon 图标
icon: sparkle
component:
  layer: layer1
  group: typography
  order: 10
  vue: HkIcon
---

# Icon 图标

`HkIcon` 把库自带 lucide 注册表里的某一个字形画进一个 `span.hk-icon`。它存在的意义，是让设计系统的其余部分可以**按名字**要一个字形——名字是一段字符串，宿主可以把它放进数据、i18n 文案或主题里——而不必为每个图标单独 import 一个组件。它是字形原语：按钮、芯片、标签、徽标、空状态都来找它要字形，而不是自己画 `<svg>`。

- 落在按钮形命中区里的字形是 [HkIconButton](./icon-button.md)，不是挂着点击处理的图标。
- 包在浅色胶囊里、读起来像一个 token 的字形是 [HkIconChip](./icon-chip.md)。
- 品牌标志是 [Logo](./logo.md)；`HkIcon` 不带品牌资产。
- 字形本身没法用文字讲清它是什么：它总要有旁边的文案、一个按钮，或宿主显式给出的 `aria-label`。

## 导入

```tsx
import { HkIcon } from "@celestia-island/hikari";
```

Vue 名同时以 `HkIcon` 和短别名 `HIcon` 导出；示例统一用 `HkIcon`。组件渲染的是包住 lucide 组件的 `<span>`，所以一个装饰性字形该叫什么、不该叫什么，都不是组件的事——见[无障碍](#无障碍)。

## 尺寸

`size` 是封闭的七档——`16`、`20`（默认）、`24`、`32`、`40`、`48`、`64`——每一档对应一条样式规则（`hk-icon-16` … `hk-icon-64`），而不是行内宽度。字形随盒子缩放；绘制本身用 `currentColor`，所以除非 `color` 另有指定，图标从周围文字继承墨色。

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkIcon name="Sparkles" size={16} />
    <HkIcon name="Sparkles" size={20} />
    <HkIcon name="Sparkles" size={24} />
    <HkIcon name="Sparkles" size={32} />
    <HkIcon name="Sparkles" size={40} />
    <HkIcon name="Sparkles" size={48} />
    <HkIcon name="Sparkles" size={64} />
  </div>
);
```

## 色调

`color` 指定七种主题色调之一——`primary`、`secondary`、`accent`、`success`、`warning`、`danger`、`muted`——并加上 `hk-icon-{tone}`，读的是调色板的颜色变量。不设时字形保持 `currentColor`：对嵌在文字流里或彩色按钮里的字形，这是默认且正确的选择。

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };
const column: CSSProperties = { display: "grid", gap: "8px", justifyItems: "center" };

export default () => (
  <div style={row}>
    <div style={column}>
      <HkIcon name="CheckCircle2" size={24} color="success" />
      <HkIcon name="AlertCircle" size={24} color="warning" />
      <HkIcon name="AlertTriangle" size={24} color="danger" />
    </div>
    <div style={column}>
      <HkIcon name="Info" size={24} color="primary" />
      <HkIcon name="Star" size={24} color="accent" />
      <HkIcon name="Clock" size={24} color="muted" />
    </div>
    <div style={column}>
      <HkIcon name="Sparkles" size={24} />
      <HkIcon name="Settings" size={24} color="secondary" />
    </div>
  </div>
);
```

## 名字、别名与材质包

`name` 是字符串，不是类型：注册表里没有的名字在库的任何地方都不是类型错误——`iconByName` 会返回 `Info`，于是拼错的名字画出一个灰色的「i」而不是报错。能解析的是三种写法：

1. 与注册表键逐字相同的写法——即注册表所用的 PascalCase lucide 导出名（`"Sparkles"`、`"Trash2"`、`"Settings"`，以及别名 `CheckCircle2` / `AlertTriangle` / `AlertCircle`）。
2. 用小写 / kebab / snake 字符串拼出来的同一个名字：`iconByName` 会把字符串开头以及每一段 `-` / `_` 之后的首字母大写并去掉分隔符，所以服务端或主题字典可以直接给 `"chevron-left"`、`"trash-2"`。它只是注册表键的另一种写法，不是第二套键：`"chevronleft"` 得到 `Chevronleft`，注册表里没有，于是画 `Info`。
3. 两个语义键 `close` 与 `back`，它们先走功能图标管线：已注册的材质包可以用自己的、经净化处理的 SVG 替换字形（主题换掉窗口 chrome 那一族字形），没有材质包时回落到内置别名——`close` 是 lucide 的 `X`，`back` 是 `ChevronLeft`。

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkIcon name="Sparkles" size={24} />
    <HkIcon name="trash-2" size={24} />
    <HkIcon name="ChevronLeft" size={24} />
    <HkIcon name="close" size={24} />
    <HkIcon name="back" size={24} />
  </div>
);
```

前两个是用两种写法画同一个字形——先写注册表键，再写被首字母大写成该键的 kebab 字符串。后两个是语义键。这里没有任何东西在编译期被校验：解析不到的名字会静默画出 `Info` 回落字形，所以新名字上线前请对着注册表（`packages/vue/src/composables/iconRegistry.ts`）核一遍。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `name` | `String` | — | ✓ |
| `size` | <code>Number as PropType&lt;16 &#124; 20 &#124; 24 &#124; 32 &#124; 40 &#124; 48 &#124; 64&gt;</code> | `20` | — |
| `color` | <code>String as PropType&lt;"primary" &#124; "secondary" &#124; "accent" &#124; "success" &#124; "warning" &#124; "danger" &#124; "muted"&gt;</code> | — | — |

<!-- api:end -->

## 无障碍

- 外层是 `<span class="hk-icon">`，没有角色也没有可访问名。紧挨着自己文案的装饰性字形本来就该沉默；这是最常见的情形，宿主什么都不用做。
- 当字形**就是**控件的内容时，名字应该来自那个控件。[HkIconButton](./icon-button.md) 里由按钮的 `aria-label` 承担名字；普通 `<button>` 里的 `HkIcon` 需要你在那个按钮上写名字。
- 当字形承载的信息周围文字没有重复时，把 `role="img"` 与 `aria-label` 放到宿主自己拥有的那个元素上——`HkIcon` 两者都没声明，而 Vue 的 JSX 类型只接受组件声明过的 prop，所以请把图标包一层（或改用按钮），而不是硬塞透传。
- 名字在编译期不被校验。拼错的 `name` 能过类型检查、渲染 `Info` 回落，屏幕阅读器用户听到的却是宿主标签说的话——而那句话现在是错的。写的时候对着注册表核名字。
- 尺寸是一条类，不是行内样式：`16` 是与文字同行的标准档，`20` 是正文默认档；32 及以上留给独立标志，不要用在文字行里。

## 相关组件

- [HkIconButton](./icon-button.md)——把一个字形做成真正的按钮，带图标按钮的焦点环与标签管线。
- [HkIconButtonGroup](./icon-button-group.md)——同一段分段轨道里的若干图标按钮。
- [HkIconChip](./icon-chip.md)——浅色胶囊里的字形，用于 token 与状态。
- [Badge](./badge.md)——常常带一个图标的文字标签。
- [Logo](./logo.md)——品牌标志，图片或带色调填充的占位面。
