---
title: TemplateText 模板文本
icon: file-braces
component:
  layer: layer1
  group: text-inputs
  order: 110
  vue: HkTemplateText
  rust: TemplateText
---

# TemplateText 模板文本

`HkTemplateText` 是填充模板的只读半边：`{{ token }}` 模板渲染成它的字面文本段，加上每个 token 一个行内 chip，所以已存的模板在行里、卡片里、详情页里读起来，和产出它的编辑器里完全一致。渲染纯粹是展示——语法里的解析与序列化互为逐字节逆运算，这里显示的任何东西都不会改写存储里的值。

- 可编辑的对应物是 [HkTemplateField](./template-field.md)；两者共享同一套语法与同一种 chip 外观。
- 没有任何占位符的普通字符串不需要组件。

## 导入

```tsx
import { HkTemplateText, type HkTemplateTokenDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TemplateText, TemplateTokenDef
use hikari_components::prelude::*; // rsx!, VNode
```

## 字面文本与 chip

只有「花括号里是裸标识符」的 `{{ word }}`（标识符字符集为 `[A-Za-z0-9_]`）才是 token；其余一切都保持为字面文本，所以仅仅经过这个组件渲染，永远不会悄悄改写一套更丰富的引擎语法。chip 总显示规范的 `{{ name }}` 写法，不管存储里用的是哪种空格。

```hikari tsx
import { HkTemplateText, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "email", label: "Email", description: "The address the message goes to" },
  { name: "md5_email", label: "Email hash", description: "Lower-case MD5 of the address" },
];

export default () => (
  <HkTemplateText content="Hi {{email}}, your key is {{ md5_email }}." tokens={tokens} />
);
```

```hikari rust
let tokens = vec![
    TemplateTokenDef {
        name: "email".to_string(),
        label: Some("Email".to_string()),
        description: Some("The address the message goes to".to_string()),
        group: None,
    },
    TemplateTokenDef {
        name: "md5_email".to_string(),
        label: Some("Email hash".to_string()),
        description: Some("Lower-case MD5 of the address".to_string()),
        group: None,
    },
];
rsx! {
    TemplateText { content: "Hi {{email}}, your key is {{ md5_email }}.".to_string(), tokens: tokens }
}
```

词表的 `description` 会成为 chip 的 `title`，所以渲染出来的行悬停时依然能自我说明。`label` 与 `group` 是菜单侧字段；只读路径从不渲染它们。

## 未知 token 与多行

词表之外的 token 依然会 chip 化，只是标记为 `data-unknown`——渲染器不该悄悄隐藏它看不懂的值。`multiline` 把行内流换成可换行的块，这正是窄栏里的长 URL 需要的。

```hikari tsx
import { HkTemplateText, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "base", label: "Base URL", description: "The site's public origin" },
  { name: "lang", label: "Locale", description: "Two-letter language tag" },
];

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "22rem" }}>
    <HkTemplateText content="{{ base }}/{{ lang }}/{{ path }}" tokens={tokens} />
    <HkTemplateText content="{{ base }}/very/long/path/{{ lang }}/index" tokens={tokens} multiline />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:22rem",
        TemplateText {
            content: "{{ base }}/{{ lang }}/{{ path }}".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: None },
                TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: None },
            ],
            multiline: false,
        }
        TemplateText {
            content: "{{ base }}/very/long/path/{{ lang }}/index".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: None },
                TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: None },
            ],
            multiline: true,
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
| `content` | `String` | — | ✓ |
| `tokens` | `Array as PropType<readonly HkTemplateTokenDef[]>` | `() => []` | — |
| `multiline` | `Boolean` | `false` | — |

### Rust

**属性** — `TemplateText`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `content` | `String` | `""` | The raw template string, verbatim from storage (Vue: `content`, required there; `""` here parses to an empty shell). |
| `tokens` | `Vec<TemplateTokenDef>` | `[]` | Vocabulary for descriptions / unknown marking. |
| `multiline` | `bool` | `false` | Wrap as a block (long URLs in narrow columns) instead of one inline run — the shell's `data-multiline`. |

<!-- api:end -->

## 无障碍

- 组件渲染的是行内文本加上非交互的 chip，所以它不增加焦点停靠点、也不带角色：它作为周围句子的一部分被读出，这正是预览需要的。
- chip 的文本是规范的 `{{ name }}` 写法，`title` 携带词表里的描述——悬停与辅助技术得到同一份解释。
- 未知 token 保持可见并带有标记而不是被隐藏，所以带过期占位符的模板读起来就是「坏了」，而不是悄悄读成完整。

## 相关组件

- [HkTemplateField](./template-field.md)——可编辑的半边：同样的 chip，加上词表面板与 chip 编辑器。
- [HkTagInput](./tag-input.md)——以有序 key 数组为模型的标签字段。
- [HkMoneyInput](./money-input.md)——以规范十进制文本为模型的金额字段。
