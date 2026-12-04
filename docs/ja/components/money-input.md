---
title: MoneyInput 金額入力
icon: wallet
component:
  layer: layer1
  group: text-inputs
  order: 70
  vue: HkMoneyInput
---

# MoneyInput

`HkMoneyInput` は通貨を意識した金額フィールドで、モデルは正準の 10 進テキストです（`""`、`"12"`、`"1.5"`、`"-0.25"` のように、ASCII の数字、最大 1 つのドット、桁区切りなし、記号なし）。この文字列を所有するのはホストで、コンポーネントはそれをボックス内の人間向けのテキストとの間で変換するだけです。桁区切りと固定の精度はフォーカスを外したときに現れ、フォーカスすると正準のテキストに戻り、入力中にカーソルの下で要素が書き換えられることはありません。

このコンポーネントに Rust のミラーはありません。Vue 専用です。

- 通貨ではない普通の値は `HkInput` です。精度の予算も記号も範囲メッセージも持ちません。
- 単位の選択を伴うトークンの予算（「128K」「1.5M」）は [HkTokenInput](./token-input.md) です。10 進テキストではなく絶対値で動きます。
- リテラルのテキストと `{{ token }}` のプレースホルダーが混ざるフィールドは [HkTemplateField](./template-field.md) です。

## インポート

```tsx
import { HkMoneyInput, type HkCurrency } from "@celestia-island/hikari";
```

統合点は `modelValue` + `@update:modelValue` です。ホストが正準の文字列を保存し、それを書き戻します。`min` / `max` は助言的なもので、範囲外の金額はローカライズされた範囲メッセージで報告され、ユーザーの知らないうちにクランプされることは決してありません。

## 通貨と精度

`currency` はフィールドの記号（通貨に記号がなければコード）、デフォルトの精度（`currency.decimals`）、範囲メッセージの書式を提供します。省略すると、フィールドは小数 2 桁の素の数値になります。`maxDecimals` は通貨自身の精度より小数の予算を広げ（100 万あたりの料率のようなケース）、フォーカスを外したときの精度と丸めの予算の両方になります。

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkMoneyInput, type HkCurrency } from "@celestia-island/hikari";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "18rem" };
const amount = ref("1234.5");
const rate = ref("0.0125");

export default () => (
  <div style={column}>
    <HkMoneyInput
      modelValue={amount.value}
      onUpdate:modelValue={(v: string) => {
        amount.value = v;
      }}
      currency={usd}
      label="Amount"
    />
    <HkMoneyInput
      modelValue={rate.value}
      onUpdate:modelValue={(v: string) => {
        rate.value = v;
      }}
      currency={usd}
      maxDecimals={4}
      label="Price per million"
    />
  </div>
);
```

`1234.5` と入力してフィールドから離れると `$1,234.50` になりますが、モデルは `"1234.5"` のままです。もう一度フォーカスすると、ボックスには編集可能な正準のテキストが示されます。

## 範囲とエラー

`min` / `max` を指定すると、範囲外の金額はフィールドの下にローカライズされた範囲メッセージを受け、`required` はキャプションに印を付けます。`error` は内部のメッセージをホスト自身のメッセージに置き換えます。ボックスはエラーの見た目になり、input は `aria-invalid="true"` を公開し、キャプション行は `aria-describedby` で結び付けられます。

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkMoneyInput, type HkCurrency } from "@celestia-island/hikari";

const jpy: HkCurrency = { code: "JPY", symbol: "¥", decimals: 0 };
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "18rem" };
const amount = ref("150");

export default () => (
  <div style={column}>
    <HkMoneyInput
      modelValue={amount.value}
      onUpdate:modelValue={(v: string) => {
        amount.value = v;
      }}
      currency={jpy}
      min={0}
      max={100}
      label="Deposit"
      required
    />
    <HkMoneyInput modelValue="" currency={jpy} error="This account cannot hold a balance" label="Deposit" />
  </div>
);
```

## サイズと無効化

`size` プロップで `sm`、`md`（デフォルト）、`lg` の 3 つの高さがあります。`disabled` はボックスをグレーにして input を Tab 順から外します。空文字列は「未設定」という第一級の値であり、`0` に強制変換されることはありません。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkMoneyInput } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "18rem" };

export default () => (
  <div style={column}>
    <HkMoneyInput modelValue="12.5" size="sm" label="Small" />
    <HkMoneyInput modelValue="12.5" size="md" label="Medium" />
    <HkMoneyInput modelValue="12.5" size="lg" label="Large" />
    <HkMoneyInput modelValue="12.5" disabled label="Disabled" />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `currency` | `Object as PropType<HkCurrency>` | `undefined` | — |
| `maxDecimals` | `Number` | `undefined` | — |
| `min` | `Number` | `undefined` | — |
| `max` | `Number` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `placeholder` | `String` | `""` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `id` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## アクセシビリティ

- 可視の `label` は `for` / `id` で配線されています（ホストが渡さなければ id が生成されます）。キャプションをクリックするとフィールドにフォーカスし、スクリーンリーダーは名前で読み上げます。
- `aria-invalid="true"` はエラー状態に追従し、描画されたエラー行は `aria-describedby` で結び付けられます。その行は `role="alert"` も持つので、フォーカスを外したあとに現れるメッセージも読み上げられます。
- 要素は `inputmode="decimal"` を持つ普通のテキストフィールドです。タッチ端末では 10 進キーパッドが出て、`required` と `disabled` はネイティブの属性のままです。
- 前置きの記号は `aria-hidden` なので、アクセシブルな値は数値であり、通貨のグリフではありません。

## 関連コンポーネント

- [HkTokenInput](./token-input.md) — 単位の選択を伴うトークンの予算で、絶対値の上で動きます。
- [HkTagInput](./tag-input.md) — 値が順序付きのキー配列であるタグフィールドです。
- [HkTemplateField](./template-field.md) — `{{ token }}` の埋め込みテンプレート用エディターです。
- [HkTemplateText](./template-text.md) — 埋め込みテンプレートの読み取り専用の描画です。
