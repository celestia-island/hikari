---
title: 页头
icon: heading-1
component:
  layer: layer3
  group: page-scaffold
  order: 410
  vue: HkPageHeader
  rust: PageHeader
---

# PageHeader 页头

`HkPageHeader` 是后台与后端页面共用的页内壳层头部：左侧是一个大号 `h1` 标题，带可选副标题、前导项与标题附加项，右侧是在 `actions` 插槽里的右对齐工具行。**页面的动作归页面自己**——顶部应用栏只承载身份与导航，这条色带承载这一页自己的工具。页头不带前导图标：图标属于 `SectionCard` 与分节标题，不属于页标题。

- 在每一个后台子页面的顶部都该用它，好让整个控制台的骨架保持一致：一个标题、一个可选副标题、一簇工具。
- `dense` 变体是紧凑形态，用于内容上方已经堆了很多外壳元素的页面。
- 已经自己组合了页头的名册页是 [AdminTablePage](./admin-table-page.md)；对话框的标题栏是对话框自己的。

## 导入

```tsx
import { HkPageHeader } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PageHeader
use hikari_components::prelude::*; // PageHeaderProps, rsx!, VNode
```

Rust 形态是普通函数 `PageHeader(PageHeaderProps { … })`。`title` 在 Vue 里是必填 prop，在 Rust 里是普通 `String`（默认 `""`），因为 props 宏让每个字段都是全的；在 `rsx!` 里其余每个 prop 都可以省略。

## 标题、副标题与 `dense` 变体

标题是一个真正的 `h1.hk-page-header-title`，标题文字放在 `span.hk-page-header-title-text` 里，而 `lead` 插槽排在标题文字**之前**（通常是一个返回可供性），同时仍然留在标题之内，好让标题语义存活下来。一个页面的开头只有标题与可选副标题：图标属于分节标题，永远不属于页标题。

`subtitle` 是标题下面的一个 `p`，只在非空时渲染。`dense` 追加 `hk-page-header-dense`——标题更小、间距更紧——并且是唯一的变体。

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "640px" }}>
    <HkPageHeader title="Members" subtitle="Everyone with access to this workspace" />
    <HkPageHeader title="Members" subtitle="Everyone with access to this workspace" dense />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:640px",
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("Everyone with access to this workspace".to_string()),
            dense: false,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: None,
        }
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("Everyone with access to this workspace".to_string()),
            dense: true,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: None,
        }
    }
}
```

### 唯一的一处 DOM 差异

**[D]** Rust 的标题 span 带 `title="{title}"`，所以一个被样式表裁掉（`text-overflow: ellipsis; white-space: nowrap`）的标题在悬停时仍然可达。Vue 给出同样的省略号，却**没有**提示条。这个提示条是这个组件唯一的 DOM 差异，而且是有意的——镜像的页头把它记作 `[D]`。

## 动作行、前导项与标题附加项

`actions` 是右对齐的工具簇：按钮、一个溢出触发器、页面自己的计数读数。它只在插槽有内容时渲染，所以一簇被 `v-if` 关掉的工具不会留下空色带。在 Vue 里判断的是 `slots.actions`（提供了但为空的插槽也会出现外层）；在 Rust 里空节点——`Element` 的默认值、一个空片段或空白文本——都算**缺席**，因为 vnode 无法区分「提供了插槽但为空」与「没有插槽」。

`titleExtra` 在 `h1` 里排在标题文字之后：行内 chip、状态徽标、等宽 id。`lead` 就是上面说的那个前导控件。两者在 Rust 一侧都是 `Option<Element>`，理由与 `actions` 相同。

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "720px" }}>
    <HkPageHeader
      title="edge-proxy"
      subtitle="Deployment · edge-eu"
      v-slots={{
        lead: () => <button type="button" aria-label="Back to services">{"<"}</button>,
        titleExtra: () => <span style={{ fontSize: "12px" }}>running</span>,
        actions: () => (
          <div style={{ display: "flex", gap: "8px" }}>
            <button type="button">Logs</button>
            <button type="button">Restart</button>
          </div>
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:720px",
        PageHeader {
            title: "edge-proxy".to_string(),
            subtitle: Some("Deployment · edge-eu".to_string()),
            dense: false,
            class: String::new(),
            lead: Some(rsx! { IconButton { icon: Some(MdiIcon::ChevronLeft), aria_label: Some("Back to services".to_string()) } }),
            title_extra: Some(rsx! { span { style: "font-size:12px", "running" } }),
            actions: Some(rsx! {
                div { style: "display:flex;gap:8px",
                    Button { "Logs" }
                    Button { "Restart" }
                }
            }),
        }
    }
}
```

## 透传类

Rust 一侧的 `class` 追加在**最后**，排在基类与 dense 修饰之后——Vue 自己合并透传的类。这是不改样式表就能给某一个页头单独调间距的逃生口。

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "640px" }}>
    <HkPageHeader
      title="Members"
      subtitle="18 active"
      v-slots={{
        actions: () => <button type="button">Invite</button>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:640px",
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("18 active".to_string()),
            dense: false,
            class: "members-header".to_string(),
            lead: None,
            title_extra: None,
            actions: Some(rsx! { Button { variant: ButtonVariant::Primary, "Invite" } }),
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
| `title` | `String` | — | ✓ |
| `subtitle` | `String` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |

### Rust

**属性** — `PageHeader`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | The page title (`h1.hk-page-header-title`; Vue: required). |
| `subtitle` | `Option<String>` | `None` | Secondary line under the title (`p.hk-page-header-subtitle`). |
| `dense` | `bool` | `false` | Compact variant for dense pages (smaller title, tighter spacing). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `lead` | `Option<Element>` | `None` | A back affordance (or any leading control) riding at the start of the `h1` box, keeping the heading semantics intact (Vue: the `lead` slot). |
| `title_extra` | `Option<Element>` | `None` | Inline chips (status badges, mono ids) after the title text (Vue: the `titleExtra` slot). |
| `actions` | `Option<Element>` | `None` | The right-aligned tool row (Vue: the `actions` slot). |

<!-- api:end -->

## 无障碍

- 标题是真正的 `h1`，所以每个挂载这个页头的页面都恰好有一个顶层标题——这是本组件在无障碍上的主要贡献，也是 `title` 在 Vue 里必填的原因。
- `lead` 与 `titleExtra` 在 `h1` **之内**，所以放进 `lead` 的返回按钮会成为标题文本内容的一部分。请给那个控件一个 `aria-label`（示例就是这么做的），并让它可见的文字不混进标题流里。
- `actions` 外层只在插槽有内容时渲染，所以空工具行永远不会造出无名的区域或多余的 Tab 停靠点。
- `subtitle` 是 `p`，不是第二个标题——需要在标题下再要一个 `h2` 的页面，把它写进主体里。

## 相关组件

- [AdminTablePage](./admin-table-page.md)——把这个页头、它的计数读数与主体三种状态组合成一个单元的名册页。
