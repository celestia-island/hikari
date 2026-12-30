---
title: 分区卡片
icon: square
component:
  layer: layer2
  group: scroll-layout
  order: 60
  vue: HkSectionCard
  rust: SectionCard
---

# SectionCard 分区卡片

`HkSectionCard` 是标准的带标题分区：一行标题（可带一行提示），下面是承载正文的一张卡片，卡片下方还可以有一行脚注。它的存在，是为了让由若干列表拼成的页面——设置分类、标签页面板、仪表盘——从一份定义里拿到自己的「标题到正文」节奏与提示排版，而不是每个调用方各自手搓外边距。

- 没有标题的裸表面用 [HkCard](./card.md)；如果卡片就是整块面板、说明只是一句 `title`，单用卡片就够了。
- 两块内容之间需要分隔线、又不需要标题的，用 [HkDivider](./divider.md)。
- 页面级脚手架在刷新期间会把已有行保留在屏幕上，而这里只要 `loading` 为真就替换正文——见下面的状态说明。

## 导入

```tsx
import { HkSectionCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SectionCard, SectionCardProps, SectionHeadingLevel
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

Rust 一侧是普通函数 `SectionCard(SectionCardProps { … })`。在 `rsx!` 里每个 prop 都可以省略；`title` 是唯一没有 `#[default]` 的字段，而它自身的 `Default` 是空字符串，所以省略标题渲染出的是一个空的标题元素，而不是什么都没有。

## 标题、提示与计数

`title` 必填。`hint` 是标题下方那行解释文字——正是过去每个分区都要自己写一遍的「这个列表是做什么的」那段话。`level` 只决定标题元素（`h2`、默认的 `h3`，或说明不该进入文档大纲时用 `div`）；视觉字号由页头样式固定。`count` 渲染成标题旁的尾部徽标。`dense` 收紧页头间距，适合密集面板。

这个分区只管分区内部（标题块、然后是卡片）的节奏。分区*之间*的间距归页面：多个兄弟分区需要父级自己的 `gap`，因为这个组件按设计不添加任何外部外边距——所以示例里用了 flex 列。

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };

export default () => (
  <div style={page}>
    <HkSectionCard title="Deployments" hint="One row per release, newest first." count="3">
      <p>The last release went out twelve minutes ago.</p>
    </HkSectionCard>
    <HkSectionCard title="Constraints" level="h2" dense>
      <p>Dense headers suit panels that already sit inside a card.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Deployments".to_string(),
            hint: Some("One row per release, newest first.".to_string()),
            count: Some("3".to_string()),
            p { "The last release went out twelve minutes ago." }
        }
        SectionCard {
            title: "Constraints".to_string(),
            level: SectionHeadingLevel::H2,
            dense: true,
            p { "Dense headers suit panels that already sit inside a card." }
        }
    }
}
```

## 插槽：图标、动作、描述与页脚

`icon` 是前置字形，`actions` 是标题右侧一组右对齐的动作——在 Vue 里两者都经过页头的插槽，所以 `v-slots` 才是能通过类型检查的写法。`description` 插槽是页头为非文本提示准备的兜底内容，只在 `hint` prop 未设时渲染，与页头内部「prop 优先」的规则完全一致。`footer` 插槽在卡片下方追加同样节奏的尾注，这些注释因此不再需要调用方各自补外边距。

在 Rust 镜像里同样的四样都是 `Element` 插槽；页头的图标尺寸由宿主自己决定，所以要按页头所用的尺寸（15 单位）来构建字形，而不是指望它被注入。

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import { HkButton } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { Component, CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };
const exportIcon: Component = () => <HkIcon name="Layers" size={16} />;

export default () => (
  <div style={page}>
    <HkSectionCard
      title="Exports"
      hint="Runs nightly at 02:00 UTC."
      icon={exportIcon}
      v-slots={{
        actions: () => <HkButton size="sm" variant="secondary">Run now</HkButton>,
        footer: () => <p>Every file lands in the shared bucket under the tenant prefix.</p>,
      }}
    >
      <p>Two exports are queued.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Exports".to_string(),
            hint: Some("Runs nightly at 02:00 UTC.".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::Layers, size: 16 } }),
            actions: Some(rsx! { button { "Run now" } }),
            footer: Some(rsx! { p { "Every file lands in the shared bucket under the tenant prefix." } }),
            p { "Two exports are queued." }
        }
    }
}
```

## 状态与正文内边距

正文有三种状态：`error` 用一条警告条替换它，`loading` 用居中的加载指示替换它，其余情况渲染默认插槽。两者同时给出时 `error` 优先，而空字符串算作没有错误——状态跟随 JavaScript 的真值判断。两种常驻状态都骑在*有内边距*的卡片上（状态是内容，不是表格），而正常正文尊重 `padded`；`padded` 默认是 `false`，因为表格自带单元格内边距，应当紧贴卡片。

`loading` 为真时就会替换正文。这与页面级脚手架刻意不同：后者只在正文为空时替换，刷新期间会把已有行保留在屏幕上。所以 `loading` 用于分区的首次加载，而不是每次重新拉取，否则刷新会把用户正在读的列表清空。

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };

export default () => (
  <div style={page}>
    <HkSectionCard title="Failed to load" error="The export service did not answer.">
      <p>This paragraph is replaced by the alert above.</p>
    </HkSectionCard>
    <HkSectionCard title="Loading" loading>
      <p>This paragraph is replaced while the section is in flight.</p>
    </HkSectionCard>
    <HkSectionCard title="Padded body" padded>
      <p>Prose needs its own inset; a table would sit flush instead.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Failed to load".to_string(),
            error: Some("The export service did not answer.".to_string()),
            p { "This paragraph is replaced by the alert above." }
        }
        SectionCard {
            title: "Loading".to_string(),
            loading: true,
            p { "This paragraph is replaced while the section is in flight." }
        }
        SectionCard {
            title: "Padded body".to_string(),
            padded: true,
            p { "Prose needs its own inset; a table would sit flush instead." }
        }
    }
}
```

## 添加动词

`add` 透传标题的标准局部添加动词：一个 24px ghost 加号按钮排在标题动作簇最前。它的可访问名称默认取分区 `title`，`addLabel` 可覆盖，`addDisabled` 将其禁用，点击发出携带鼠标事件的 `add`——分区不必再在 `actions` 插槽里手搭这个按钮。Rust 镜像中的同一动词是 `add`、`add_disabled`、`add_label` 与 `on_add`。

自定义 `actions` 渲染在添加按钮之后，没有 `add` 或 `actions` 时标题不渲染动作区。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `hint` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `level` | <code>String as PropType&lt;"h2" &#124; "h3" &#124; "div"&gt;</code> | `"h3"` | — |
| `count` | `String` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |
| `error` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `padded` | `Boolean` | `false` | — |
| `add` | `Boolean` | `false` | — |
| `addDisabled` | `Boolean` | `false` | — |
| `addLabel` | `String` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `add` | `MouseEvent` |

### Rust

**属性** — `SectionCard`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Section heading (Vue: required; the Rust default is the empty title, which still renders the heading element). |
| `hint` | `Option<String>` | `None` | Explanatory line under the heading — the standard place for the "what this list is for" copy. |
| `icon` | `Option<Element>` | `None` | Leading glyph slot (Vue: a component HkSectionHeader mounts at size 15; see the header delta). |
| `level` | `SectionHeadingLevel` | `SectionHeadingLevel::H3` | Heading element: h2 / h3 (default) / div. |
| `count` | `Option<String>` | `None` | Trailing count beside the title (e.g. "3"). |
| `dense` | `bool` | `false` | Tighter header spacing for dense panels. |
| `error` | `Option<String>` | `None` | Hard failure: replaces the body with an alert (empty string = no error, Vue truthiness). |
| `loading` | `bool` | `false` | In-flight: replaces the body with a centred spinner — pass it for the FIRST load, not every refetch, or it blanks a table the user is reading (the documented difference from the scaffold). |
| `padded` | `bool` | `false` | Body padding for non-table content (tables stay flush). |
| `add` | `bool` | `false` | Standard local-add verb (Vue: `add`): render the 24px ghost plus button in the header's action cluster. |
| `add_disabled` | `bool` | `false` | Disable the add verb's button (Vue: `addDisabled`). |
| `add_label` | `Option<String>` | `None` | Accessible name override for the add verb (Vue: `addLabel`); defaults to the section title. |
| `on_add` | `Option<EventHandler<MouseEvent>>` | `None` | Add-verb click handler (Vue: the `add` emit). |
| `actions` | `Option<Element>` | `None` | Right-aligned cluster beside the title (Vue: the header's `actions` slot). |
| `description` | `Option<Element>` | `None` | Description fallback when `hint` is unset (Vue: the header's `description` slot). |
| `footer` | `Option<Element>` | `None` | Trailing notes under the card (placeholder grammars, "what this list feeds" details) with the same rhythm. |
| `children` | `Element` | `(empty)` | The section body (Vue: the default slot). |

<!-- api:end -->

## 无障碍

- 标题是真正的 `h2` 或 `h3` 元素包着标题文字，所以它会进入文档大纲；当分区嵌套在一个已有自己标题的页面里时，`level` 正是让大纲保持合理的东西。`level="div"` 渲染一个视觉标题而不产生大纲条目——只有在周围结构已经命名了该分组时才用它。
- 分区元素是 `<section>`，除非它有可访问名，否则只是一个泛化区域；要给它命名，就得把标题设成正确的层级好让它落进大纲，而不是指望包装元素。
- 描述行是标题下的一个 `<p>`，不属于标题名：屏幕阅读器用户先听到标题，然后才是提示，顺序如此。
- `count` 是标题旁的普通 span，所以会被当作标题文字的一部分读出（「Deployments 3」）；请保持简短。`error` 与 `loading` 都是替换正文而不是盖在正文之上，所以状态持续期间无障碍树里不会留下过时的内容。

## 相关组件

- [HkCard](./card.md)——这个分区所包裹的带边框表面，有自己的内边距与滚动选项。
- [HkDivider](./divider.md)——裸分隔线，用于不需要标题的分隔。
- `HkTable`——通常填满贴边、无内边距正文的那个列表。
- [HkAlert](./alert.md)——`error` 状态渲染出来的警告条。
