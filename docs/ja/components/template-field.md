---
title: TemplateField テンプレートフィールド
icon: braces
component:
  layer: layer1
  group: text-inputs
  order: 100
  vue: HkTemplateField
  rust: TemplateField
---

# TemplateField

`HkTemplateField` は埋め込みテンプレート面の編集側です。リテラルのテキストと `{{ token }}` プレースホルダーが混ざる値のための、1 行のリッチ入力です。`{{` と入力すると語彙パネルが開き、行を選ぶとプレースホルダーがインラインのチップとして挿入され、チップをクリックするとチップエディターが開きます。モデルは素の `{{ token }}` 文字列のままであり続けます。チップは値の描画であって第 2 のデータ形式ではなく、シリアライズはバイト単位で正確なので、このフィールドを往復しても保存済みの値が書き換わることは決してありません。

- 保存済みのテンプレートを表示するには、同じ文法の読み取り専用の半分である [HkTemplateText](./template-text.md) を使ってください。
- 素のテキスト値は `HkInput`、タグキーの順序付き集合は [HkTagInput](./tag-input.md) です。

## インポート

```tsx
import { HkTemplateField, type HkTemplateTokenDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TemplateField, TemplateTokenDef, TemplateText
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

## リテラルテキストとチップ

`modelValue` はストレージからそのまま渡された生のテンプレートで、`update:modelValue` は次の値全体を運びます。裸の識別子を持つ `{{ word }}` はすべてチップになり、解析元のソースを正確に保ったまま、正準の `{{ name }}` の形を綴ります。

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkTemplateField, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "email", label: "Email", description: "The address the message goes to" },
  { name: "md5_email", label: "Email hash", description: "Lower-case MD5 of the address" },
  { name: "base", label: "Base URL", description: "The site's public origin", group: "url" },
  { name: "lang", label: "Locale", description: "Two-letter language tag", group: "url" },
];
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "26rem" };
const template = ref("Hi {{email}}, your key is {{ md5_email }}.");

export default () => (
  <div style={column}>
    <HkTemplateField
      modelValue={template.value}
      onUpdate:modelValue={(v: string) => {
        template.value = v;
      }}
      tokens={tokens}
      label="Greeting template"
      hint="Type {{ to pick a placeholder."
    />
  </div>
);
```

```hikari rust
let tokens = vec![
    TemplateTokenDef { name: "email".to_string(), label: Some("Email".to_string()), description: Some("The address the message goes to".to_string()), group: None },
    TemplateTokenDef { name: "md5_email".to_string(), label: Some("Email hash".to_string()), description: Some("Lower-case MD5 of the address".to_string()), group: None },
    TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: Some("url".to_string()) },
    TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: Some("url".to_string()) },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:26rem",
        TemplateField {
            model_value: "Hi {{email}}, your key is {{ md5_email }}.".to_string(),
            tokens: tokens,
            label: Some("Greeting template".to_string()),
            hint: Some("Type {{ to pick a placeholder.".to_string()),
            id: Some("greeting".to_string()),
        }
    }
}
```

チップエディターはデスクトップではポップオーバー、電話ではボトムシートです。プレースホルダーを別の語彙エントリーに差し替えたり、何を埋めているかを表示したり、取り除いたりでき、フォーカスはそのフォームへ移ります。Rust のミラーはエディターのフォーム本体をその場で描画し、開閉状態はホストが所有します。

## グループ化された語彙

`groupLabel` はトークンの `group` キーを、語彙パネルとチップエディターの両方でその行の並びの上に示す見出しに対応付けます。指定しなければキーはそのまま渡されます。グループは利用者が定義する技術的なキーなので、ライブラリはその文言について意見を持ちません。グループを持たないトークンは独立したセクションにはならず、前の見出しの帯の下に描画されます。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTemplateField, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "email", label: "Email", description: "The address the message goes to", group: "contact" },
  { name: "phone", label: "Phone", description: "E.164 number", group: "contact" },
  { name: "base", label: "Base URL", description: "The site's public origin", group: "url" },
  { name: "lang", label: "Locale", description: "Two-letter language tag", group: "url" },
];
const headings: Record<string, string> = { contact: "Contact details", url: "Web address" };
const column: CSSProperties = { maxWidth: "26rem" };

export default () => (
  <div style={column}>
    <HkTemplateField
      modelValue="{{ base }}/{{ lang }}"
      tokens={tokens}
      groupLabel={(group: string) => headings[group] ?? group}
      label="Public link"
    />
  </div>
);
```

```hikari rust
let headings = |group: &str| match group {
    "contact" => "Contact details".to_string(),
    "url" => "Web address".to_string(),
    other => other.to_string(),
};
rsx! {
    div { style: "max-width:26rem",
        TemplateField {
            model_value: "{{ base }}/{{ lang }}".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "email".to_string(), label: Some("Email".to_string()), description: Some("The address the message goes to".to_string()), group: Some("contact".to_string()) },
                TemplateTokenDef { name: "phone".to_string(), label: Some("Phone".to_string()), description: Some("E.164 number".to_string()), group: Some("contact".to_string()) },
                TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: Some("url".to_string()) },
                TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: Some("url".to_string()) },
            ],
            group_label: Some(std::rc::Rc::new(headings)),
            label: Some("Public link".to_string()),
            id: Some("public-link".to_string()),
        }
    }
}
```

## ラベル、ヒント、エラー、状態

`label` はフィールドに名前を付け、編集可能領域を指すので、キャプションをクリックするとそこにフォーカスします。`hint` は控えめな補助行で、エラーの表示中は隠されます。`error` はボックスにエラーの見た目を与え、独自の行を追加します（空文字列はエラーではありません）。`disabled` は `contenteditable` を外し、`submitOnEnter` は候補行がアクティブでないときの Enter の意図です。input ファミリーと同じ契約です。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTemplateField, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "slug", label: "Slug", description: "URL-safe name" },
  { name: "id", label: "Id", description: "Numeric identifier" },
];
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "26rem" };

export default () => (
  <div style={column}>
    <HkTemplateField modelValue="/posts/{{ slug }}" tokens={tokens} label="Path" hint="Literal text stays as typed." />
    <HkTemplateField modelValue="/posts/{{ slug " tokens={tokens} label="Path" error="A placeholder is not closed" />
    <HkTemplateField modelValue="/posts/{{ id }}" tokens={tokens} label="Path" disabled placeholder="/posts/{{ slug }}" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:26rem",
        TemplateField {
            model_value: "/posts/{{ slug }}".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "slug".to_string(), label: Some("Slug".to_string()), description: Some("URL-safe name".to_string()), group: None },
                TemplateTokenDef { name: "id".to_string(), label: Some("Id".to_string()), description: Some("Numeric identifier".to_string()), group: None },
            ],
            label: Some("Path".to_string()),
            hint: Some("Literal text stays as typed.".to_string()),
            id: Some("path".to_string()),
        }
        TemplateField {
            model_value: "/posts/{{ slug ".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "slug".to_string(), label: Some("Slug".to_string()), description: Some("URL-safe name".to_string()), group: None },
                TemplateTokenDef { name: "id".to_string(), label: Some("Id".to_string()), description: Some("Numeric identifier".to_string()), group: None },
            ],
            label: Some("Path".to_string()),
            error: Some("A placeholder is not closed".to_string()),
            id: Some("path-error".to_string()),
        }
        TemplateField {
            model_value: "/posts/{{ id }}".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "slug".to_string(), label: Some("Slug".to_string()), description: Some("URL-safe name".to_string()), group: None },
                TemplateTokenDef { name: "id".to_string(), label: Some("Id".to_string()), description: Some("Numeric identifier".to_string()), group: None },
            ],
            label: Some("Path".to_string()),
            disabled: true,
            placeholder: "/posts/{{ slug }}".to_string(),
            id: Some("path-disabled".to_string()),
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
| `modelValue` | `String` | `""` | — |
| `tokens` | `Array as PropType<readonly HkTemplateTokenDef[]>` | `() => []` | — |
| `label` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `submitOnEnter` | `Function` | `undefined` | — |
| `groupLabel` | `Function as PropType<(group: string) => string>` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**プロップ** — `TemplateField`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `String::new()` | The raw `{{ token }}` value, verbatim from storage (Vue `modelValue`, default ""). |
| `tokens` | `Vec<TemplateTokenDef>` | `Vec::new()` | Vocabulary offered by the panel + chip editor (Vue `tokens`, the shared `HkTemplateTokenDef` of `templateGrammar.ts` — the same `TemplateTokenDef` the read-only `TemplateText` renders from). |
| `label` | `Option<String>` | `None` | Field caption; points the label at the editable (label clicks focus, screen readers announce the field by name). |
| `hint` | `Option<String>` | `None` | Muted helper line under the field (hidden while an error shows). |
| `error` | `Option<String>` | `None` | Error line + the box's error face (an EMPTY string is no error, exactly Vue's truthiness). |
| `placeholder` | `String` | `String::new()` | The `:empty` placeholder of the editable (Vue `placeholder`, default ""). |
| `disabled` | `bool` | `false` | — |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent on Enter (when no suggestion row is active) — the same contract as `Input`. |
| `group_label` | `Option<Rc<dyn Fn(&str) -> String>>` | `None` | Maps a token's `group` key to the heading label shown over its run (Vue: the `groupLabel` FUNCTION prop). |
| `id` | `Option<String>` | `None` | Element id of the editable (Vue generates one with `useId`); also seeds the panel-rows / row ids. |
| `panel_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor the vocabulary panel against (`feedback::popover::anchor_rect_from_element_id` measures one by id); `None` pins the popout to the nearest positioned ancestor. |
| `panel_offset` | `f64` | `6.0` | Gap between the field and the vocabulary panel (Vue: HkMenu's `offset` default 6). |
| `suggest_open` | `bool` | `false` | Vocabulary panel visibility (Vue: `suggestOpen`). |
| `suggest_query` | `String` | `String::new()` | The typed identifier inside the live `{{ query` trigger (Vue: `suggestQuery`) — the panel's filter input. |
| `suggest_active` | `i32` | `0` | The panel's keyboard cursor: an index into the FILTERED rows (Vue: `suggestActive`). |
| `trigger` | `Option<TemplateFieldTrigger>` | `None` | The live trigger's serialized span (Vue: `triggerRange`) — what a pick replaces. |
| `editor_open` | `bool` | `false` | Chip editor visibility (Vue: `editorOpen`). |
| `editor_chip` | `Option<usize>` | `None` | The chip the editor edits, by token-segment index (Vue holds the DOM element). |
| `editor_token` | `String` | `String::new()` | The token name the editor shows (Vue: `editorToken`). |
| `editor_query` | `String` | `String::new()` | The editor's search query (Vue: `editorQuery`). |
| `onupdate_model_value` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue` — the full next value. |
| `oncaret` | `Option<EventHandler<usize>>` | `None` | The caret writer: every pick / apply / remove emits the serialized offset editing resumes at (Vue parks the caret itself; see the header's engine delta). |
| `on_input` | `Option<EventHandler<InputEvent>>` | `None` | The editable's RAW input event, forwarded untouched — the host normalizes through the pure algebra and writes `model_value` back (see the header's engine delta). |
| `on_suggest_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired panel state (Vue: HkMenu's `update:open`). |
| `on_suggest_active` | `Option<EventHandler<i32>>` | `None` | The keyboard cursor's writer (Vue: the local `suggestActive` writes). |
| `on_editor_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired editor state (Vue: HPopover's `update:modelValue`). |
| `on_editor_chip` | `Option<EventHandler<Option<usize>>>` | `None` | The edited chip's writer (Vue: the local `editorChip` ref writes; `None` on close). |
| `on_editor_token` | `Option<EventHandler<String>>` | `None` | The edited token name's writer (Vue: the local `editorToken` writes). |
| `on_editor_query` | `Option<EventHandler<String>>` | `None` | The editor search's writer (Vue: the local `editorQuery` writes). |

<!-- api:end -->

## アクセシビリティ

- 編集可能領域は `aria-multiline="false"` を持つ `role="textbox"` です。キャプションの `for` / `id` がそこを指すので、フィールドは名前で読み上げられ、キャプションのクリックでフォーカスします。
- 語彙パネルが開いている間、編集可能領域は `aria-haspopup="menu"`、`aria-expanded`、`aria-owns` を公開します（フロー外のポップアップ行は仮想の子孫になります）。強調された行は `aria-activedescendant` として公開されるので、DOM フォーカスをフィールドから外に出さずに矢印キーの移動が読み上げられます。
- チップは `contenteditable="false"` で、保存される値は各チップの `data-raw` からシリアライズされます。そのため音声入力や IME の変換はチップを分割するのではなく、チップの周りを編集します。
- `error` はボックスの下の独自の行として描画され、ボックスはエラーの見た目になります。`hint` はエラーの表示中は横に退きます。

## 関連コンポーネント

- [HkTemplateText](./template-text.md) — 同じテンプレート文法の読み取り専用の描画です。
- [HkTagInput](./tag-input.md) — 検索できるカタログ付きの、順序付きのタグフィールドです。
- [HkMoneyInput](./money-input.md) — 正準の 10 進テキストの上の通貨金額です。
- [HkTokenInput](./token-input.md) — 単位ピッカー付きのトークン予算です。
