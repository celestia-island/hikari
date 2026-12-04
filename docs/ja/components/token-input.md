---
title: TokenInput トークン入力
icon: circuit-board
component:
  layer: layer1
  group: text-inputs
  order: 80
  vue: HkTokenInput
  rust: TokenInput
---

# TokenInput

`HkTokenInput` は単体で使うトークン予算のエディターです。現在の件数を示す値セグメント（「128K」「1.5M」、未設定なら「—」）と、単位サフィックスのドロップダウン（`auto` / `K` / `M` / `B`）を備えます。独自の外側クロームを持たないので、ホストは任意のスロットに入れられます。多くはスライダーフィールドの末尾スロットで、そこでは組み合わせはホスト側にあります。

- 正準の 10 進テキストでの金額は [HkMoneyInput](./money-input.md) です。トークンの予算は単位付きの絶対値で、整形された通貨ではありません。
- タグキーの順序付き集合は [HkTagInput](./tag-input.md) です。
- `{{ token }}` の埋め込みテンプレートは [HkTemplateField](./template-field.md) です。

## インポート

```tsx
import { HkTokenInput, compactTokenCount, type TokenUnit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TokenInput, TokenUnitChoice, ParsedTokenCommit, …
use hikari_components::prelude::*; // rsx!, VNode, SelectOption, EventHandler
```

`modelValue` は絶対値の件数（`null` = 未設定）で、`update:modelValue` / `update:unit` がホストの適用しなければならない 2 つの書き込みです。

## 表示単位

`unit="auto"` は値を自然な大きさにまとめます。明示的な単位を指定すると割ってその文字を付け足すので、`1500000` はサフィックスに応じて `1500K`、`1.5M`、`2.5B` と読まれます。`format` を指定すると、組み込みのまとめ処理をホスト自身の `(value, unit) => string` 関数で上書きできます。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTokenInput } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "20rem" };

export default () => (
  <div style={column}>
    <HkTokenInput modelValue={1500000} unit="auto" ariaLabel="Token budget" />
    <HkTokenInput modelValue={1500000} unit="K" ariaLabel="Token budget in thousands" />
    <HkTokenInput modelValue={null} ariaLabel="Token budget, unset" />
    <HkTokenInput modelValue={256000} disabled ariaLabel="Token budget, disabled" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:20rem",
        TokenInput { model_value: Some(1_500_000.0), unit: TokenUnitChoice::Auto, aria_label: Some("Token budget".to_string()) }
        TokenInput { model_value: Some(1_500_000.0), unit: TokenUnitChoice::Kilo, aria_label: Some("Token budget in thousands".to_string()) }
        TokenInput { aria_label: Some("Token budget, unset".to_string()) }
        TokenInput { model_value: Some(256_000.0), disabled: true, aria_label: Some("Token budget, disabled".to_string()) }
    }
}
```

未設定の値はエムダッシュで描画されます。単位ピッカーは共通の `Select` の組み合わせなので、独自のトリガーとポップアウトを持ちます。

## ホストのフォーマッター

`format` は組み込みのあらゆる分岐より優先されます。`compactTokenCount` をラッパーで包んでサフィックスを付け足すことも、その面が必要とする任意の文字列を返すこともできます。Rust のミラーでは `format` は `Callback` です。Vue の関数プロップは戻り値を運ぶからです。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTokenInput, compactTokenCount } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "20rem" };
const tokens = (value: number | null) => (value == null ? "not set" : `${compactTokenCount(value)} tokens`);

export default () => (
  <div style={column}>
    <HkTokenInput modelValue={128000} format={tokens} ariaLabel="Compact budget" />
    <HkTokenInput modelValue={null} format={tokens} ariaLabel="Budget, unset" />
  </div>
);
```

```hikari rust
let tokens = Callback::new(|(value, _unit): (Option<f64>, TokenUnitChoice)| match value {
    None => "not set".to_string(),
    Some(value) => format!("{} tokens", compact_token_count(Some(value))),
});
rsx! {
    div { style: "display:grid;gap:16px;max-width:20rem",
        TokenInput { model_value: Some(128_000.0), format: Some(tokens.clone()), aria_label: Some("Compact budget".to_string()) }
        TokenInput { format: Some(tokens), aria_label: Some("Budget, unset".to_string()) }
    }
}
```

## 編集の振る舞い

値セグメントを押すと精度エディターを要求します（Rust のミラーでは `editor_open`）。エディターの計算は固定のセマンティクスに従います。値の自然な大きさで開き、単位を切り替えると同じ絶対予算を言い換えるだけで（`1.5M` ⇄ `1500K`）、尺度を変えはしません。意図的に空にしたフィールドは未設定になり、一時的に解析できない中間状態（「1e」「-」）は何もコミットしません。Rust のミラーはその代数を自由関数として公開しています（`seed_editor_unit`、`rescale_editor_text`、`parse_editor_commit`、`switch_unit_expression`）。ホスト側のエディターが再利用でき、Vue の形は同じ振る舞いを自分の内部に保っています。

Vue の形はエディターを適応型ダイアログ（デスクトップではドラッグ可能なウィンドウ、モバイルではシート）にマウントし、カスタムの本体用に `#editor` スロットを受け付けます。Rust のミラーにはこの波ではダイアログのホストがありません。値ボタンは `onupdate_editor_open(true)` を発行するだけで、本体はホストが描画します。上述の純粋関数がそのエディターの計算のすべてです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | <code>Number as () =&gt; number &#124; null</code> | `null` | — |
| `unit` | <code>String as () =&gt; "auto" &#124; TokenUnit</code> | `"auto"` | — |
| `disabled` | `Boolean` | `false` | — |
| `editorTitle` | `String` | `undefined` | — |
| `format` | <code>Function as PropType&lt;(value: number &#124; null, unit: "auto" &#124; TokenUnit) =&gt; string&gt;</code> | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | <code>number &#124; null</code> |
| `update:unit` | <code>"auto" &#124; TokenUnit</code> |

### Rust

**プロップ** — `TokenInput`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `model_value` | `Option<f64>` | `None` | Vue: `modelValue` — the absolute token count; `None` = unset (`null`). |
| `unit` | `TokenUnitChoice` | `TokenUnitChoice::Auto` | Vue: `unit`, default `auto`. |
| `disabled` | `bool` | `false` | — |
| `editor_title` | `Option<String>` | `None` | The precision editor's title (Vue: `editorTitle`); falls back to `t("hikari::tokenField.editValue", "Edit value")`. |
| `aria_label` | `Option<String>` | `None` | Accessible name of the whole group (Vue: `ariaLabel`). |
| `format` | `Option<Callback<(Option<f64>, TokenUnitChoice), String>>` | `None` | Vue's `format` — a host display formatter `(value, unit) => string` that wins over the built-in compaction. |
| `editor_open` | `bool` | `false` | The precision editor's open flag (Vue: the local `editorOpen` ref); the dialog body itself is host-side (see the deltas). |
| `unit_open` | `bool` | `false` | The nested unit picker's open flag (the mirrored `Select`'s controlled contract; Vue's HkSelect owns this internally). |
| `unit_highlighted_index` | `i32` | `-1` | The nested unit picker's highlight index (`-1` = none), same contract. |
| `onupdate_model_value` | `Option<EventHandler<Option<f64>>>` | `None` | Vue: `update:modelValue` (fired by the host's editor, using the pure commit rules this module exposes). |
| `onupdate_unit` | `Option<EventHandler<TokenUnitChoice>>` | `None` | Vue: `update:unit` — the suffix picker asked for another unit. |
| `onupdate_editor_open` | `Option<EventHandler<bool>>` | `None` | The value button asked to open the precision editor (Vue: `openEditor`). |
| `on_unit_open_change` | `Option<EventHandler<bool>>` | `None` | Nested unit picker: `update:open`. |
| `on_unit_highlight_change` | `Option<EventHandler<i32>>` | `None` | Nested unit picker: the highlight moved. |

<!-- api:end -->

## アクセシビリティ

- ルートは `ariaLabel` で名付けられた `role="group"` です。必ず名前を付けてください。値セグメントだけではグリフと数値のトリガーにすぎないからです。
- 値のトリガーは `aria-haspopup="dialog"` を持つ本物の `<button>` で、アクセシブル名は `"{editor title}: {display}"` です。そのため未設定のフィールドは空のコントロールではなく「Edit value: —」として読み上げられます。
- サフィックスのドロップダウンは共通のセレクトで、独自のトリガーのセマンティクスとキーボードナビゲーションを備えます。

## 関連コンポーネント

- [HkMoneyInput](./money-input.md) — 正準の 10 進テキストの上の通貨金額です。
- [HkTagInput](./tag-input.md) — 検索できるカタログ付きの、順序付きのタグフィールドです。
- [HkTemplateField](./template-field.md) — `{{ token }}` の埋め込みテンプレート用エディターです。
- [HkPlaceholderMarquee](./placeholder-marquee.md) — 収まらないプレースホルダーのためのオーバーフロー戦略です。
