---
title: 面包屑
icon: route
component:
  layer: layer2
  group: navigation
  order: 10
  vue: HkBreadcrumb
---

# Breadcrumb 面包屑

`HkBreadcrumb` 是页面顶部的那条路径：一串标签，除最后一项外都是通往上一层的链接，最后一项指向读者当前所在的页面。它渲染一个包着有序列表的 `<nav>`，所以这条路径是一个地标，层级关系也写在标记里，而不只体现在布局上。

- 这条路径描述的是一套层级中的位置——工作区、然后是分组、然后是记录。要表示已打开浮层的堆叠，列出窗口链的那条横带是 [ModalBreadcrumb](./modal-breadcrumb.md)，而不是这个组件。
- 页面内部已有若干同级面板时，在它们之间切换用的是标签条，不是路径：面包屑指向祖先，标签指向兄弟。
- 本页只有 Vue 一侧。Rust crate 不提供 `HkBreadcrumb` 的镜像；它自带的 `Breadcrumb` 是一个 Rust crate 原生组件（镜像之前的原件），记录在 [Breadcrumb 面包屑（Rust 版）](./breadcrumb-rust.md)，并非这个组件的对译。

## 导入

```tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
```

## 条目

`items` 必填：一个 `{ label, to? }` 数组。没有 `to` 的条目渲染成 `<span>` 而不是 `<a>`，所以一条路径可以点名某个本身没有页面的中间层级，又不必把它伪装成链接——而样式表只把指针光标、悬停底色和按下反馈给真正的链接（`&[href]`），因此一个死 span 永远不会被读成坏链接。

```hikari tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Reports", to: "/w/acme/reports" },
        { label: "Nightly export" },
      ]}
    />
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Archive" },
        { label: "Nightly export" },
      ]}
    />
  </div>
);
```

## 尺寸

`size` 从三档里取一档——`sm`、`md`（默认）和 `lg`——它们共同决定字号、面包屑之间的间距、面包屑的内边距与箭头的尺寸。尺寸改变的只是比例；三种尺寸的结构与条目顺序完全相同，也没有单独的 `md` 规则，因为 `md` *就是* 基础节奏。

```hikari tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const trail = [
  { label: "Workspace", to: "/w/acme" },
  { label: "Settings", to: "/w/acme/settings" },
  { label: "Members" },
];
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkBreadcrumb items={trail} size="sm" />
    <HkBreadcrumb items={trail} />
    <HkBreadcrumb items={trail} size="lg" />
  </div>
);
```

## 当前项与分隔符

最后一项就是当前项：样式表把它提升到主要文字色，给它中等字重和一层柔和的光晕，并让它不可交互（没有指针事件），即使它带着 `to` 也一样。于是路径的最后一项可以写得和其他项一模一样；它读起来是页面，而不是链接。

`separator` 声明为一个字符串 prop，但组件从不读取它：面包屑之间的箭头是固定的 lucide 标记，每一对之间都会画，并在 `[dir="rtl"]` 下镜像。传入字符串不会有任何变化，所以换一种分隔符通过这个组件根本做不到——分隔符必须不同时，请自己包裹这条路径，或自己渲染列表。

```hikari tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Billing", to: "/w/acme/billing" },
        { label: "Invoices" },
      ]}
      separator="›"
    />
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Billing", to: "/w/acme/billing" },
        { label: "Invoices" },
      ]}
    />
  </div>
);
```

上面两条路径渲染出的是同一个箭头：`separator` 的值没有被使用。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<{ label: string; to?: string }[]>` | — | ✓ |
| `separator` | `String` | — | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

<!-- api:end -->

## 无障碍

- 根元素是一个 `<nav>`，它就是地标，名字取自本库的翻译表（`hikari::breadcrumb.label`，英文为 "Breadcrumb"）。这个名字无法按实例设置，所以一份包含多条路径的文档会得到多个同名地标。
- 条目是有序列表，所以层级深度由辅助技术读取，而不是靠箭头暗示。
- 当前项是 `<span>` 而不是链接，也不带 `aria-current`。它被当作普通标签读出：没有任何东西告诉屏幕阅读器用户这一项就是他们所在的页面。这一区分重要时，请在周围的标题里再点明页面。
- 只有面包屑链接可以聚焦，样式表会为 `:focus-visible` 画出本库的双层焦点环。箭头是装饰性字形，不增加焦点停靠点。
- 列表会折行（`flex-wrap`），所以长路径在窄栏里依然可读，而不是溢出；折行后的路径仍按同样的顺序从上到下阅读。

## 相关组件

- [NavItem 导航项](./nav-item.md)——单行目的地；路径通常就坐在这种纵向导航之上。
- [NavSidebar 导航侧栏](./nav-sidebar.md)——由这些行组成的整条导航带。
- [ModalBreadcrumb 模态面包屑](./modal-breadcrumb.md)——居中排列、列出已打开窗口堆叠的那条横带。
- [Sidebar 侧边栏](./sidebar.md)——层级很长时所用的可滚动面板，此时路径要展现深度而不是一条路径。
