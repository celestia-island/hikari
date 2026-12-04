---
title: TemplateText 模板文字
icon: file-braces
component:
  layer: layer1
  group: text-inputs
  order: 110
  vue: HkTemplateText
  rust: TemplateText
---

# TemplateText 模板文字

`HkTemplateText` 是填充模板表面的唯讀那一半：`{{ token }}` 模板渲染成它的字面文字段加上每個 token 一個行內晶片，所以已存模板在列、卡片或詳情視圖裡讀起來，與在產生它的編輯器裡讀起來完全一樣。渲染純粹是顯示——文法的解析與序列化是逐位元互逆，所以這裡顯示的任何東西永不改寫儲存所持有的內容。

- 可編輯的對應件是 [HkTemplateField](./template-field.md)；兩者共用一套文法與一種晶片樣式。
- 沒有佔位的純字串完全不需要元件。

## 匯入

```tsx
import { HkTemplateText, type HkTemplateTokenDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TemplateText, TemplateTokenDef
use hikari_components::prelude::*; // rsx!, VNode
```

## 字面文字與晶片

只有內含裸識別字 `[A-Za-z0-9_]` 的 `{{ word }}` 才是 token；其他一切維持字面文字，所以更豐富的引擎文法永不會僅因為經由這個元件渲染就被默默改寫。晶片永遠拼規範的 `{{ name }}` 形式，不論儲存的值用了什麼間距。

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

詞彙的 `description` 成為晶片的 `title`，所以渲染出的列仍能懸停自我解釋。`label` 與 `group` 是選單側欄位；唯讀路徑永不必渲染它們。

## 未知 token 與多行

詞彙之外的 token 仍會變成晶片，標以 `data-unknown`——渲染器不得默默藏起它不理解的值。`multiline` 把行內段換成換行區塊，那是窄欄裡長 URL 所需要的。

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

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `content` | `String` | — | ✓ |
| `tokens` | `Array as PropType<readonly HkTemplateTokenDef[]>` | `() => []` | — |
| `multiline` | `Boolean` | `false` | — |

### Rust

**屬性** — `TemplateText`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `content` | `String` | `""` | The raw template string, verbatim from storage (Vue: `content`, required there; `""` here parses to an empty shell). |
| `tokens` | `Vec<TemplateTokenDef>` | `[]` | Vocabulary for descriptions / unknown marking. |
| `multiline` | `bool` | `false` | Wrap as a block (long URLs in narrow columns) instead of one inline run — the shell's `data-multiline`. |

<!-- api:end -->

## 無障礙

- 元件渲染行內文字加非互動晶片，所以它不加焦點停靠點也不加角色：它作為周圍句子的一部分被讀，那正是預覽所需要的。
- 晶片文字是規範的 `{{ name }}` 拼法，而其 `title` 攜帶詞彙描述——懸停與輔助技術得到同樣的解釋。
- 未知 token 保持可見並被標記而不是藏起，所以帶過期佔位的模板可讀成壞掉，而不是默默讀成完整。

## 相關元件

- [HkTemplateField](./template-field.md) —— 可編輯的那一半：同樣的晶片，帶詞彙面板與晶片編輯器。
- [HkTagInput](./tag-input.md) —— 排序 key 陣列上的標籤欄位。
- [HkMoneyInput](./money-input.md) —— 規範十進位文字上的貨幣金額。
