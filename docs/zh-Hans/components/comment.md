---
title: Comment 评论
icon: message-square
component:
  layer: layer1
  group: data-display
  order: 180
  rust: Comment
---

# Comment 评论

`Comment` 是仅 Rust 一侧的评论块：头部可带头像、作者与时间戳，主体是文本，另可带一行动作区和一块嵌套内容。它就是串式对话里单条消息所在的卡片。

本页记录的是一处**旧件迁移面（legacy migration surface）**。`Comment` 属于在组件文档体系出现之前就落在 Rust crate 里的那一批组件，设计系统中并没有它的 Vue 对应物——`packages/vue/src` 里没有 `HkComment`，Vue barrel 也就不导出任何同名项，其他页面所描述的共享样式镜像在这里没有对应物。把它写进文档，是为了让 Rust 宿主可以继续使用它，也让将来的替代者有一份明确的契约可以迁移；请把它的形态视为冻结，而不是新评论 UI 的家族范式。

- 这个块是静态的：`content` 是文本，它周围的部件（`actions`、`nested`）由宿主构建，所以折叠控件或「加载更多回复」的触发器属于宿主的标记，不属于组件。它的样式表用的是 `--hi-*` 变量族，而这里没有任何东西把它绑到主题提供者上：在只接好 `--color-*` 变量族的宿主上，卡片会保留布局，但取不到周围主题的墨色。
- 评论的作者账号通常作为 [HkCopyBadge](./copy-badge.md) 放进 `actions`；正文里引用的数字可以是 [HkPrice](./price.md) 或 [HkShareBar](./share-bar.md)。
- 对话旁实时变化的计数（例如滚动的回复总数）用 [HkRollingNumber](./rolling-number.md)；这个块本身不携带任何数字。

## 导入

```rust
use hikari_components::*;          // Comment, CommentProps
use hikari_components::prelude::*; // rsx!, VNode
```

`Comment` 是普通函数 `Comment(CommentProps { … })`；在 `rsx!` 里元素写法是 `Comment { … }`，每个 prop 都可以省略。`content` 是唯一没有 `#[default]` 的字段，而它自身的 `Default` 是空字符串，所以省略主体时渲染出的是一行空内容，而不是什么都没有。

## 作者、头像与时间戳

`avatar` 是图片 URL，会渲染成 `<img>`，alt 固定为「Avatar」；只有存在时才渲染。`author` 与 `datetime` 是 meta 列里上下堆叠的两段文本——组件不解析时间戳，请传入已经格式化、已经本地化的字符串。没有头像时头部只显示 meta 列；作者与时间戳都没有时头部是一行空的，所以两者至少传一个。

```hikari rust
rsx! {
    Comment {
        avatar: Some("https://example.com/avatars/ada.png".to_string()),
        author: Some("Ada".to_string()),
        datetime: Some("2 hours ago".to_string()),
        content: "The export finished — the totals match the ledger.".to_string(),
    }
}
```

## 内容、动作区与嵌套

`content` 在自己的行里按文本渲染，按词换行，行高 1.6。`actions` 是渲染在正文下方的元素槽——一排按钮、一个可复制徽标、一个链接；`nested` 是渲染在其下方、缩进且行首带竖线的元素槽：在其中挂一个子 `Comment` 即可得到一级回复。再深的层级属于宿主的标记，不属于组件。

`class` 追加到容器的 class 列表，`style` 写到容器上，宿主因此可以给单个实例做主题化而不必分叉样式表。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Comment {
            avatar: Some("https://example.com/avatars/ada.png".to_string()),
            author: Some("Ada".to_string()),
            datetime: Some("2 hours ago".to_string()),
            content: "The export finished — the totals match the ledger.".to_string(),
            actions: Some(rsx! {
                button { "Reply" }
            }),
            nested: Some(rsx! {
                Comment {
                    author: Some("Grace".to_string()),
                    datetime: Some("1 hour ago".to_string()),
                    content: "Re-checked the third page, it agrees.".to_string(),
                }
            }),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `Comment`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `author` | `Option<String>` | `None` | — |
| `avatar` | `Option<String>` | `None` | — |
| `content` | `String` | `""` | — |
| `datetime` | `Option<String>` | `None` | — |
| `actions` | `Option<Element>` | `None` | — |
| `nested` | `Option<Element>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- 结构里没有标题：作者是 `<span>` 而不是 heading，所以一串评论不会往页面大纲里加条目。若某条消息需要成为地标，由宿主包裹。
- 头像的 `<img>` alt 固定为「Avatar」——它没有命名任何东西。当头像本身就是唯一的作者标识时，请同时在 `author` 里写上名字。
- `actions` 与 `nested` 是普通容器：焦点顺序、名称和角色都来自宿主放进去的元素。
- 时间戳是静态文本，组件从不播报更新。需要「有新回复」提示时，把 live region 放在宿主里，而不是这里。
- 块内没有任何元素自身可交互，所以它不增加 Tab 停靠点。

## 相关组件

- [HkCopyBadge](./copy-badge.md) —— 可交互标签，通常作为 `actions` 里的作者账号。
- [HkShareBar](./share-bar.md) —— 消息引用占比明细时的占比行。
- [HkPrice](./price.md) —— 正文里引用的金额。
- [HkRollingNumber](./rolling-number.md) —— 对话旁实时变化的数字。
- [HkQrCode](./qr-code.md) —— 在消息里分享的扫描目标。
