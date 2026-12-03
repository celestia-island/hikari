---
title: MenuSection 菜单分组
icon: list-collapse
component:
  layer: layer2
  group: menus-tabs
  order: 80
  vue: HkMenuSection
  rust: MenuSection
---

# MenuSection 菜单分组

`HkMenuSection` 是一组带标题的菜单行：行上方的一小段标题，包在一个由 `label` 命名的 `role="group"` 盒子里。标题是本库统一菜单项语法里的一条带（节奏偏下，所以标题读起来像下面那些行的头，而不是它们中的一员），而本组件就是它的唯一标记——同样的小标题过去要在每个调用点各手搓一遍，各自带自己的一套缩进。

- 里面的行由宿主爱写什么写什么：[MenuActionItem](./menu-action-item.md) 行、导航行、手搭的按钮。分区只负责把它们归组并加标题。
- 标题是分组的可访问名，所以它遵循标准的分组规则：分组播报名，可见的那条带对辅助技术隐藏，于是每个分组只有一次播报，而不是两次。
- 用户菜单上方的身份行是 [MenuIdentityItem](./menu-identity-item.md)；交互式导航行是 [NavItem](./nav-item.md)。

## 导入

```tsx
import { HkMenuSection } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuSection, menu_section_caption_visible
use hikari_components::prelude::*; // MenuSectionProps, rsx!, VNode
```

Rust 形态是普通函数 `MenuSection(MenuSectionProps { … })`，`MenuSectionProps` 在 prelude 里。Vue 的 `label` 在那里也叫 `label`，`#label` 插槽是 `caption: Option<Element>`（`Some(rsx! { … })`），默认插槽是 `children`。

`label` 在 Vue 里必填；Rust 的结构体可以用 `Default` 构造，所以这条要求写在字段说明里，而不是被强制实施——省略 `label` 会渲染一个空标题和一个空的 `aria-label`，正是这个组件存在的意义所要防的那种无名分组。

包装层自身不带任何外壳——那条带归标题。这个组件也不自带样式表：`HkMenuSection.tsx` 不导入任何 scss，而两个类名（`.hk-menu-section`、`.hk-menu-section-label`）由本库的全局 admin 令牌规则绑定到菜单项语法上，所以一个手写同样类的宿主与本组件共用同一份声明。Rust 镜像遵循同样的规则，也不注册自己的样式表（第二份拷贝会把规则发两遍）。

## 标题，以及覆盖它的那个插槽

`label` 同时干两件事：它是分组的可访问名（`aria-label` 写在 `role="group"` 包装层上），也是默认可见的标题文字。`#label` 插槽（Rust 里是 `caption`）只替换*可见*文字——一个计数、一颗徽标、更丰富的标记——而 `aria-label` 仍保留 prop 里的纯字符串。

只有当插槽携带可见内容时它才生效。空白文字、只有空白字符的字符串、空片段或只由注释组成的片段，都会回退到 prop 文字，所以一个条件渲染的标题永远不会留下一条有内边距的空 `aria-hidden` 带。Vue 在渲染函数里用 `hasVisibleContent` 做这个判断（不是缓存的 computed，后者的 vnode 会在父级重渲染时变旧）；Rust 把同一段遍历移植为 `menu_section_caption_visible`，只少了注释节点那一种情形——Rust 的 vdom 没有注释节点，所以那里的这个分支不可能出现。

```hikari tsx
import { HkMenuActionItem, HkMenuSection, iconByName } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuSection label="Temp spaces">
          <HkMenuActionItem label="Scratch" icon={iconByName("FolderOpen")} />
          <HkMenuActionItem label="Sandbox" icon={iconByName("Box")} />
        </HkMenuSection>
        <HkMenuSection label="Long-term">
          <HkMenuActionItem label="Production" icon={iconByName("Layers")} />
        </HkMenuSection>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;width:240px",
        MenuSection {
            label: "Temp spaces".to_string(),
            div { class: "hk-menu-action-item", "Scratch" }
            div { class: "hk-menu-action-item", "Sandbox" }
        }
        MenuSection {
            label: "Long-term".to_string(),
            div { class: "hk-menu-action-item", "Production" }
        }
    }
}
```

Rust crate 没有 [MenuActionItem](./menu-action-item.md) 的镜像，所以 Rust 例子手写带语法类的行——这正是这套语法被设计出来的情形：一个自己渲染这些类的宿主与本组件共用同一份声明。出于同样的原因，本组件自己的样式表是刻意留空的；同一批规则的第二份拷贝会把它们翻倍。

## 比纯文本更丰富的标题

这个插槽的全部用途就是 prop 表达不了的标题——"Spaces" 加一个计数，或一个名字加一颗徽标。随之而来的有两条规则：内容必须不可交互（它渲染在 `aria-hidden` 的带里，所以其中可聚焦的节点构成一次 `aria-hidden` 焦点违规），并且它的可见文字不得与 prop 相矛盾，因为辅助技术播报的仍是 prop。

```hikari tsx
import { HkMenuActionItem, HkMenuSection } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const count: CSSProperties = { marginLeft: "6px", color: "#8a929e" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuSection
          label="Spaces"
          v-slots={{ label: () => <span>Spaces<span style={count}>3</span></span> }}
        >
          <HkMenuActionItem label="Personal" active />
          <HkMenuActionItem label="Team" />
          <HkMenuActionItem label="Archive" />
        </HkMenuSection>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;width:240px",
        MenuSection {
            label: "Spaces".to_string(),
            caption: Some(rsx! {
                span {
                    "Spaces"
                    span { style: "margin-left:6px;color:#8a929e", "3" }
                }
            }),
            div { class: "hk-menu-action-item", "Personal" }
            div { class: "hk-menu-action-item", "Team" }
            div { class: "hk-menu-action-item", "Archive" }
        }
    }
}
```

## 节奏从哪来

包装层是一个 flex 列，它的间隙镜像父菜单自己的行节奏——默认 2px，而菜单本身使用的面板类公布的是 4px。两个叠放的分区取 6px 的堆叠外边距，好让两段带标题的行读作两个分组，而不是一份长列表。这里没有任何横向内边距：表面自身的缩进是行所得到的唯一缩进，而标题的内联缩进刻意比行的略小一点，于是它恰好挂在行图标列的左边。

如果你的列表用外边距而不是间隙来分隔行，请把分区的间隙令牌设为 `0` 并保留你的外边距；它们在包装层内部仍然生效。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |

### Rust

**属性** — `MenuSection`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `label` | `String` | `""` | Accessible group name AND the default visible caption text (Vue: `label`, REQUIRED — a Rust props struct is `Default`-constructible, so the required-ness is documented rather than enforced). |
| `caption` | `Option<Element>` | `None` | Richer visible caption content — a badge, a count (Vue: the `#label` slot). |
| `children` | `Element` | `(empty)` | The captioned rows (Vue: the default slot). |

<!-- api:end -->

## 无障碍

- 包装层是一个带 `role="group"` 和 `aria-label`（等于 `label`）的 `div`，所以辅助技术会在它的行之前播报分组名，而即便这个盒子除了标题什么也不画，分组关系依然成立。
- 可见的标题带是 `aria-hidden="true"`。这是有意为之——分组已经播报过名，把带留在无障碍树里会让标题被读两遍——也正是 `#label` 插槽不能放任何可聚焦内容的原因：`aria-hidden` 子树里的可聚焦节点构成一次 `aria-hidden` 焦点违规。
- 标题不带 `text-transform`。大小写由译者掌握，而一个在 prop 写 "Spaces" 时渲染出 "spaces" 的插槽，是所见与被播报之间的不一致。
- 这个分区不是列表：它的行不会仅仅因为在里面就成为 `role="option"` 或 `role="menuitem"`，也不会写任何 `aria-activedescendant`。行的语义来自行自身，菜单级的键盘处理来自菜单容器。
- 在 Rust 里发出同样的结构，只是少一种情形：vdom 没有注释节点，所以在 Vue 里编译成注释 vnode 的标题（一个空的 `v-if` 根节点）无法被产出——其余可见性规则（空白文字、空片段或嵌套片段、任何元素）都原样移植。

## 相关组件

- [MenuActionItem](./menu-action-item.md)——这个分区给它加标题的那些行。
- [MenuIdentityItem](./menu-identity-item.md)——通常坐在第一个分区上方的身份区块。
- [NavItem](./nav-item.md)——导航行，用于这一组行属于侧栏而不是弹出菜单的时候。
- [NavSidebar](./nav-sidebar.md)——一整条导航带，用于要分组的是应用自己的导航而不是菜单分区的时候。
