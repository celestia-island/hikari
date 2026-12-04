---
title: TemplateText テンプレートテキスト
icon: file-braces
component:
  layer: layer1
  group: text-inputs
  order: 110
  vue: HkTemplateText
  rust: TemplateText
---

# TemplateText

`HkTemplateText` は埋め込みテンプレート面の読み取り専用の半分です。`{{ token }}` テンプレートは、リテラルのテキストの並びとトークンごとのインランチップとして描画されるので、保存済みのテンプレートは行でもカードでも詳細ビューでも、それを作ったエディターで読むのとまったく同じように読めます。描画は純粋な表示です。文法の解析とシリアライズはバイト単位で正確な逆写像なので、ここに示されたものがストレージの内容を書き換えることは決してありません。

- 編集可能な対応物は [HkTemplateField](./template-field.md) です。両者は 1 つの文法と 1 つのチップスタイルを共有します。
- プレースホルダーのない素の文字列には、コンポーネントはまったく要りません。

## インポート

```tsx
import { HkTemplateText, type HkTemplateTokenDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TemplateText, TemplateTokenDef
use hikari_components::prelude::*; // rsx!, VNode
```

## リテラルテキストとチップ

トークンになるのは中身が裸の識別子（`[A-Za-z0-9_]`）の `{{ word }}` だけです。それ以外はリテラルのテキストのままなので、より豊かなエンジンの文法が、このコンポーネントを通して描画するだけで黙って書き換えられることは決してありません。チップは常に正準の `{{ name }}` の形を綴り、保存された値がどんな間隔を使っていても関係ありません。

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

語彙の `description` はチップの `title` になるので、描画された行はホバーで自分自身を説明し続けます。`label` と `group` はメニュー側のフィールドで、読み取り専用の経路では決して描画されません。

## 未知のトークンと複数行

語彙にないトークンもチップになり、`data-unknown` で印が付きます。描画側は理解できない値を黙って隠してはいけません。`multiline` はインラインの並びを折り返すブロックに差し替えます。狭い列の長い URL がこれを必要とします。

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

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `content` | `String` | — | ✓ |
| `tokens` | `Array as PropType<readonly HkTemplateTokenDef[]>` | `() => []` | — |
| `multiline` | `Boolean` | `false` | — |

### Rust

**プロップ** — `TemplateText`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `content` | `String` | `""` | The raw template string, verbatim from storage (Vue: `content`, required there; `""` here parses to an empty shell). |
| `tokens` | `Vec<TemplateTokenDef>` | `[]` | Vocabulary for descriptions / unknown marking. |
| `multiline` | `bool` | `false` | Wrap as a block (long URLs in narrow columns) instead of one inline run — the shell's `data-multiline`. |

<!-- api:end -->

## アクセシビリティ

- コンポーネントはインラインのテキストと非インタラクティブなチップを描画するので、フォーカスの停留点もロールも追加しません。周囲の文の一部として読まれ、プレビューにはそれが求められます。
- チップのテキストは正準の `{{ name }}` の綴りで、その `title` が語彙の説明を運びます。ホバーと支援技術は同じ説明を受け取ります。
- 未知のトークンは隠されず、可視のまま印が付くので、古いプレースホルダーを含むテンプレートは、黙って完全なものとして読まれるのではなく、壊れているものとして読めます。

## 関連コンポーネント

- [HkTemplateField](./template-field.md) — 編集可能な半分で、同じチップに語彙パネルとチップエディターを備えます。
- [HkTagInput](./tag-input.md) — 順序付きのキー配列の上のタグフィールドです。
- [HkMoneyInput](./money-input.md) — 正準の 10 進テキストの上の通貨金額です。
