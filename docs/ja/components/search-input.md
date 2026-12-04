---
title: SearchInput 検索入力
icon: search
component:
  layer: layer1
  group: text-inputs
  order: 30
  vue: HkSearchInput
  rust: SearchInput
---

# SearchInput

`HkSearchInput` はクロームなしの検索フィールドです。左に拡大鏡のグリフ、ネイティブの `type="search"` 要素、フィールドにテキストがある間だけ現れるクリアボタンを備えます。キャプションもヒントもエラー行もないボックスとフィールドで、フォームの 1 行ではなくリストのヘッダーやコマンドバーが求める形です。

- フォーム内のラベル付きフィールドには、`#prefixIcon` に拡大鏡を置いた [HkInput](./input.md) を使ってください。
- ページのクロームからパレットを開くための検索入口では、常時開いたフィールドではなくパレットのトリガーを優先してください。
- データテーブルの絞り込みには、このフィールドを使い、短い `debounce` で束ねてください。

## インポート

```tsx
import { HkSearchInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SearchInput, SearchInputSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust の形は通常の関数 `SearchInput(SearchInputProps { … })` です。Vue と違い、その `debounce` プロップは受け取られますが効きません。ミラーは Enter でだけ `search` を発火し、デバウンスの窓はホストに任せます。

## サイズ

`sm`、`md`（デフォルト）、`lg` の 3 段階で、`hk-search-input-{size}` が担います。`sm` は密なツールバーに、`lg` は全幅のヒーロー検索に向きます。

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSearchInput modelValue="" placeholder="Small" size="sm" />
    <HkSearchInput modelValue="" placeholder="Medium" />
    <HkSearchInput modelValue="" placeholder="Large" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        SearchInput {
            placeholder: Some("Small".to_string()),
            size: SearchInputSize::Sm,
        }
        SearchInput { placeholder: Some("Medium".to_string()) }
        SearchInput {
            placeholder: Some("Large".to_string()),
            size: SearchInputSize::Lg,
        }
    }
}
```

## クリアボタン

末尾のボタンは、フィールドにテキストがあり有効な間だけ描画されます。押すと空文字列で `update:modelValue` を発行し、続けて `clear` を発行します。Vue ではフィールドが再フォーカスされるので、ユーザーはすぐ次のクエリを入力できます。ボタンの名前は `clearAriaLabel` で自分で指定できます。デフォルトはローカライズされた「Clear search」です。

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const query = ref("invoice");

export default () => (
  <div style={column}>
    <HkSearchInput
      modelValue={query.value}
      onUpdate:modelValue={(value) => (query.value = value)}
      onClear={() => (query.value = "")}
      placeholder="Search invoices"
      clearAriaLabel="Clear the invoice query"
    />
    <HkSearchInput modelValue="" placeholder="Nothing typed, nothing to clear" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        SearchInput {
            model_value: "invoice".to_string(),
            placeholder: Some("Search invoices".to_string()),
            clear_aria_label: "Clear the invoice query".to_string(),
        }
        SearchInput { placeholder: Some("Nothing typed, nothing to clear".to_string()) }
    }
}
```

## デバウンスと無効化

Vue は `modelValue` を監視し、変更のたびに `search` を発行します。`debounce` プロップが 0 より大きい場合は `debounce` ミリ秒の `setTimeout` を経由し、Enter では保留中のタイマーをフラッシュします。Rust のミラーはキーイベントからフィールドの値を読まないので、その Enter は制御された `model_value` を渡すだけで、タイマーを一切スケジュールしません。無効なフィールドは、サイズマーカーのインタラクティビティ、クリアボタン、すべての入力を一度に落とします。ミラーのフェンスはフィールド自体に留まります。`debounce` は受け取られますが効かず、Last-search のカウンターは静的スナップショットでは実行できない Vue 側のインタラクションです。

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" };
const hits = ref("—");

export default () => (
  <div style={row}>
    <div style={{ width: "220px" }}>
      <HkSearchInput
        modelValue=""
        placeholder="Debounced search"
        debounce={250}
        onSearch={(value) => (hits.value = value || "—")}
      />
    </div>
    <div style={{ width: "220px" }}>
      <HkSearchInput modelValue="locked" disabled />
    </div>
    <span>Last search: {hits.value}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;flex-wrap:wrap;align-items:center",
        div { style: "width:220px",
            SearchInput {
                placeholder: Some("Debounced search".to_string()),
            }
        }
        div { style: "width:220px",
            SearchInput { model_value: "locked".to_string(), disabled: true }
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
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `debounce` | `Number` | `0` | — |
| `clearAriaLabel` | `String` | `""` | — |
| `role` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `string` |
| `search` | `string` |
| `clear` | — |

### Rust

**プロップ** — `SearchInput`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""` (controlled). |
| `placeholder` | `Option<String>` | `None` | Native placeholder; `None` falls back to the i18n default exactly like Vue's `placeholder ?? t("hikari::searchInput.placeholder", "Search…")`. |
| `disabled` | `bool` | `false` | — |
| `size` | `SearchInputSize` | `SearchInputSize::Md` | Size step (`hk-search-input-{size}`). |
| `debounce` | `f64` | `0.0` | Vue's `debounce` (ms). |
| `clear_aria_label` | `String` | `""` | Vue's `clearAriaLabel`; the empty default falls back to the i18n string, exactly Vue's <code>clearAriaLabel &#124;&#124; t(...)</code>. |
| `oninput` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue` — the field's new text. |
| `onsearch` | `Option<EventHandler<String>>` | `None` | Vue: the `search` emit (the mirror fires it on Enter only). |
| `onclear` | `Option<EventHandler<()>>` | `None` | Vue: the `clear` emit (after the clearing `update:modelValue`). |

<!-- api:end -->

## アクセシビリティ

- フィールドはネイティブの `<input type="search">` なので、支援技術は検索ボックスとして読み上げ、モバイルのキーボードは検索キーを提供します。キャプションがないので名前を与えてください。要素の `aria-label` か、`for` / `id` で結び付けた可視のラベルです。
- Vue では宣言していない属性はすべてボックスではなくフィールドに届きます。`aria-label`、`aria-controls`、`aria-activedescendant`、`role="combobox"`（`role` はプロップとして宣言します）が input に到達します。`class` と `style` はボックスに残ります。Rust のミラーは属性バッグを持たず、フィールドは自分が描画する属性だけを持ちます。
- クリアボタンの名前は `clearAriaLabel`（またはローカライズされたデフォルト）で与えられ、意図的に Tab 順から外されています（`tabindex="-1"`）。Escape やキーボード自身のクリア操作はフィールドのフォーカスを保ち、フィールドを越えて Tab を押してもここには止まりません。
- `search` は変更のたびに発火し、ライブリージョンではありません。中間の値をいちいち読み上げるのではなく、発生源でデバウンスしてください。
- ボックスではなく、このフィールドにラベルを付けてください。ボックスはクロームで、フィールドがコントロールです。

## 関連コンポーネント

- [HkInput](./input.md) — ラベル付きのフィールドで、`#prefixIcon` に拡大鏡を置けます。
- [HkNumberInput](./number-input.md) — ステッパーの列を持つ数値フィールドです。
- [HkPhoneInput](./phone-input.md) — 左のアフィックスが国選択になっているフィールドです。
- [HkOtpInput](./otp-input.md) — ワンタイムコード用に 1 文字につき 1 つのセルを持つものです。
