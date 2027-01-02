---
title: 日時フィールド
icon: calendar-clock
component:
  layer: layer2
  group: fields
  order: 150
  vue: HkDateTimeField
---

# DateTimeField

`HkDateTimeField` は `HkDatePicker` と `HkTimePicker` を 1 つのラベル付き行にまとめ、ローカル時刻の文字列を 1 つ保存します。`modelValue` は `YYYY-MM-DDTHH:mm` で、何も選択されていないときや値がクリアされたときは `""` です。

このフィールドは必須の Date API を持つ `HkDateTimePicker` を変更せずに隣に並び、文字列を保存するホストに文字列の契約を提供します。

- 日付だけ、または時刻だけを選んだ段階ではローカルの下書きを保ち、値を発行しません。
- 日付と時刻が揃った最初のペアで文字列を 1 つ発行し、その後どの半分を変えてももう半分は保たれます。
- 純粋なヘルパー `parseLocalDateTime` と `formatLocalDateTime` は DOM に触れずに同じ文字列を分割・再構築します。

## インポート

```tsx
import {
  HkDateTimeField,
  HDateTimeField,
  formatLocalDateTime,
  parseLocalDateTime,
  type LocalDateTimeParts,
} from "@celestia-island/hikari";
```

このコンポーネントは Vue 専用（Rust 側の対応なし）で、同じパッケージの入口から `HDateTimeField` エイリアス、2 つの純粋ヘルパー、`LocalDateTimeParts` 型もエクスポートされます。

## 使い方

```hikari tsx
import { HkDateTimeField } from "@celestia-island/hikari";

const value = "2026-05-06T14:07";

export default () => (
  <HkDateTimeField
    label="Start time"
    modelValue={value}
  />
);
```

`""` を渡すと空のフィールドを表示し、`clearable={false}` でフィールドのクリアボタンを隠し、`disabled` で両方の半分を無効にします。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `clearable` | `Boolean` | `true` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## アクセシビリティ

- ルートはラベル付きのグループです。`label` があると表示キャプションが `aria-labelledby` で名前を付け、`label` がないとグループはローカライズされた `aria-label` を使います。
- 各ピッカーは自分のトリガーをフィールドの日付または時刻の半分として名付け、クリアボタンは `hikari::dateTimeField.clear` のローカライズされた名前を使います。
- 内側の 2 つのピッカーは自身のクリアボタンを隠すので、フィールドは予測できる 1 つのクリア操作を持ち、無効状態は両方のトリガーに届きます。

## 関連コンポーネント

- [File Field](./file-field.md) は枠付きコントロールの上にキャプションを置く同じフィールド構成に従います。
- [Input](./input.md) はローカルの日時ではない値に使う通常のテキストフィールドです。
