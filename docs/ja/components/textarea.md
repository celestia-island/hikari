---
title: Textarea テキストエリア
icon: text-align-start
component:
  layer: layer1
  group: text-inputs
  order: 20
  vue: HkTextarea
  rust: Textarea
---

# Textarea

`HkTextarea` は単体で使う複数行エディターです。薄いラッパーの中のネイティブな `<textarea>` で、行数、任意の自動伸長、ネイティブの `maxLength` 上限、そしてその下に `count / max` の行を備えます。キャプションもアフィックスもメッセージ行も持ちません。そのクロームは [HkInput](./input.md) の textarea ブランチの担当です。

- キャプション、アフィックス、エラー行が必要なら `type="textarea"` を指定した [HkInput](./input.md) を使ってください。
- 1 行入力なら [HkInput](./input.md) を使ってください。
- 公開された文字数上限に対して文字数を数える長い文章なら、これがそのコンポーネントです。`showCount` と `maxLength` を使います。

## インポート

```tsx
import { HkTextarea } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Textarea
use hikari_components::prelude::*; // rsx!, VNode
```

Rust の形は通常の関数 `Textarea(TextareaProps { … })` です。`rows` のデフォルトは 4 で、`HkInput` の textarea ブランチは 3 なので、単体のエディターは枠付きの版より 1 行高く始まります。

## 行数と自動伸長

`rows` は表示する高さを決め、`autoGrow` はエディターを内容に合わせて伸ばします。Vue では入力のたびと幅の変化のたびに高さを測ります（`ResizeObserver` を通じて `scrollHeight` を使います）。Rust のミラーはシートの自動伸長フェイスをオンにする（`resize: none; overflow: hidden`）ことしかできないので、伸びるフィールドが必要なホストは高さを自分で固定してください。

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const text = ref("");

export default () => (
  <div style={column}>
    <HkTextarea modelValue={text.value} onUpdate:modelValue={(value) => (text.value = value)} rows={3} placeholder="Three rows" />
    <HkTextarea modelValue="" rows={6} placeholder="Six rows" />
    <HkTextarea
      modelValue="This one grows as you type."
      autoGrow
      placeholder="Auto-grow"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea { rows: 3, placeholder: Some("Three rows".to_string()) }
        Textarea { rows: 6, placeholder: Some("Six rows".to_string()) }
        Textarea {
            model_value: "This one grows as you type.".to_string(),
            auto_grow: true,
            placeholder: Some("Auto-grow".to_string()),
        }
    }
}
```

## カウンターと上限

`maxLength` と `showCount` を指定すると、ラッパーはエディターの下に `count / max` を描画し、値が上限を超えるとカウントが赤くなります。カウントはどちらの形でも値の `String.length` です。UTF-16 のコード単位なので、絵文字のような文字は 2 と数えられます。

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkTextarea modelValue="" maxLength={280} showCount placeholder="Within the limit" />
    <HkTextarea modelValue="This sentence is already past the limit of thirty characters." maxLength={30} showCount />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea {
            model_value: String::new(),
            max_length: Some(280),
            show_count: true,
            placeholder: Some("Within the limit".to_string()),
        }
        Textarea {
            model_value: "This sentence is already past the limit of thirty characters.".to_string(),
            max_length: Some(30),
            show_count: true,
        }
    }
}
```

## 無効化

無効なエディターは暗く表示され、フォーカスも編集もできませんが、テキストは読め、選択もできます。ラッパーはスタイルシートが頼りにする `hk-textarea-disabled` マーカーを持ちます。

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkTextarea modelValue="Submitted on 2026-11-18 and locked." rows={3} disabled />
    <HkTextarea modelValue="" rows={3} placeholder="Still editable" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea {
            model_value: "Submitted on 2026-11-18 and locked.".to_string(),
            rows: 3,
            disabled: true,
        }
        Textarea { rows: 3, placeholder: Some("Still editable".to_string()) }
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
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `rows` | `Number` | `4` | — |
| `autoGrow` | `Boolean` | `false` | — |
| `maxLength` | `Number` | `undefined` | — |
| `showCount` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**プロップ** — `Textarea`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `placeholder` | `Option<String>` | `None` | Native placeholder (Vue default undefined). |
| `disabled` | `bool` | `false` | — |
| `rows` | `u32` | `4` | Visible row count (Vue: `rows`, default 4). |
| `auto_grow` | `bool` | `false` | Auto-grow opt-in (Vue: `autoGrow`); see the header delta — the mirror can only carry the sheet's autogrow face, not the measured height. |
| `max_length` | `Option<u32>` | `None` | Native `maxlength` cap (Vue: `maxLength`, default undefined). |
| `show_count` | `bool` | `false` | Render the `count / max` line (Vue: `showCount`). |
| `class` | `String` | `""` | — |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the field's new text (Vue: `update:modelValue`). |
| `onchange` | `Option<EventHandler<ChangeEvent>>` | `None` | Vue: the `change` emit (a listener the attrs spread brings along). |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the field element by name, after the component's own — `title`, `data-*`, `aria-*`, test hooks (Vue: the attrs spread on the element). |
| `bare` | `bool` | `false` | Render the field element alone: no wrapper, no counter line, `class` on the element and none of the sheet's own classes — the host draws the chrome and keeps the event wiring. |

<!-- api:end -->

## アクセシビリティ

- エディターはネイティブの `<textarea>` なので、Tab でフォーカスを受け取り、各プラットフォームのテキストショートカットをすべて受け付けます。その `value` はどちらの形でも要素の `value` 属性で渡されるので、支援技術はホストが渡した内容を読み取ります。
- このコンポーネントはキャプションを描画しないので、名前はホストから与えてください。隣に `<label>` を置く（`for` と対応する `id` を付ける）か、要素に `ariaLabel` を付けます。キャプションをボックスのクロームに含めたいなら、[HkInput](./input.md) に `label` を渡してください。
- カウンターは隣の `div` の中のただのテキストで、ライブリージョンではありません。入力中は何も読み上げられず、長い貼り付けで会話を遮らないようになっています。厳しい上限が重要な場合は、上限を自分で知らせてください。
- ネイティブのスクロールバーは意図的に残しています。動くカーソル、IME の変換、ドラッグ選択にはブラウザ自身のスクローラーが必要だからです。

## 関連コンポーネント

- [HkInput](./input.md) — 枠付きのフィールドで、キャプション付きの複数行エディターには `type="textarea"` を使います。
- [HkSearchInput](./search-input.md) — 1 行の検索フィールドです。
- [HkOtpInput](./otp-input.md) — 入力完了のエッジを公開するもう 1 つのフィールドです。
