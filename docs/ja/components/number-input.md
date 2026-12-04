---
title: NumberInput 数値入力
icon: hash
component:
  layer: layer1
  group: text-inputs
  order: 40
  vue: HkNumberInput
  rust: NumberInput
---

# NumberInput

`HkNumberInput` は枠付きの数値フィールドです。フィールド内にプレフィックスとサフィックスのアフィックスを持つネイティブな `type="number"` 要素で、`min` / `max` で範囲を定め、右側の共通 `HkNumberSteppers` の列で守られます。値は宣言された範囲にクランプされ、ステップの格子に吸い寄せられることはありません。数量、件数、整数単位の価格など、ユーザーが 1 ずつ動かすものにはこれを使ってください。

- 数値に見えるだけの自由入力には [HkInput](./input.md) を使ってください。
- 範囲が見えるスライダー式の選択には、スライダー系のコンポーネントを使ってください。
- 通貨のマスク付きの金額フィールドには、[HkInput](./input.md) にサフィックスと自前のパーサーを組み合わせてください。

## インポート

```tsx
import { HkNumberInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NumberInput, NumberInputSize, NumberStepperDirection
use hikari_components::prelude::*; // rsx!, VNode
```

Rust の形は通常の関数 `NumberInput(NumberInputProps { … })` です。命名に 1 点違いがあり、Vue は値を `modelValue`（必須プロップ）と呼び、Rust のミラーでは `value: f64` と呼んで `0.0` をデフォルトにしています。プロップス構造体が `Default` で構築できるままにするためです。

## 範囲とステップ

`min` と `max` は入力、± の列、ネイティブの矢印キーなどすべての経路をクランプし、それぞれが列の該当する端も制御します。`max` では上ボタンがグレーアウトし、`min` では下ボタンがそうなります。`step` は 1 回押すごとの移動量でもあり、ネイティブの `step` 属性でもあります。

```hikari tsx
import { HkNumberInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "280px" };
const seats = ref(25);

export default () => (
  <div style={column}>
    <HkNumberInput
      modelValue={seats.value}
      onUpdate:modelValue={(value) => (seats.value = value)}
      min={0}
      max={100}
      step={1}
      label="Seats"
    />
    <span>Seats booked: {seats.value}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:280px",
        NumberInput {
            value: 25.0,
            min: Some(0.0),
            max: Some(100.0),
            step: 1.0,
            label: Some("Seats".to_string()),
            id: Some("seats".to_string()),
        }
    }
}
```

## アフィックスとサイズ

`prefix` と `suffix` はフィールドの内側にテキストを描画し、input の左右にフレックスで中央寄せされます。Vue では `#prefix` / `#suffix` スロットがテキストのプロップより優先されます。`size`（`sm` / `md` / `lg`）はステッパーの列と共有されているので、フィールドとそのボタンは 1 つのブロックのままです。

Rust のミラーは同じ 2 つのアフィックスをテキストプロップとして受け取り、さらにスロットプロップ `prefix_slot` / `suffix_slot` も受け取ります。優先順位は同じ順です。

```hikari tsx
import { HkNumberInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "280px" };

export default () => (
  <div style={column}>
    <HkNumberInput modelValue={12} min={0} label="Quantity" suffix="pcs" />
    <HkNumberInput modelValue={128} min={0} max={999} step={10} label="Weight" suffix="kg" size="sm" />
    <HkNumberInput modelValue={480} min={0} step={4} label="Price" prefix="¥" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:280px",
        NumberInput {
            value: 12.0,
            min: Some(0.0),
            label: Some("Quantity".to_string()),
            suffix: Some("pcs".to_string()),
        }
        NumberInput {
            value: 128.0,
            min: Some(0.0),
            max: Some(999.0),
            step: 10.0,
            label: Some("Weight".to_string()),
            suffix: Some("kg".to_string()),
            size: NumberInputSize::Small,
        }
        NumberInput {
            value: 480.0,
            min: Some(0.0),
            step: 4.0,
            label: Some("Price".to_string()),
            prefix: Some("¥".to_string()),
            size: NumberInputSize::Large,
        }
    }
}
```

## 状態と範囲

無効なフィールドは、ボックス、アフィックス、ステッパー列全体を一度に暗くするので、どこも押せそうに見えません。範囲の端で止まっているフィールドは、列の半分だけが生きている状態になります。

```hikari tsx
import { HkNumberInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "280px" };

export default () => (
  <div style={column}>
    <HkNumberInput modelValue={4} disabled label="Disabled" />
    <HkNumberInput modelValue={10} min={0} max={10} label="At the maximum" />
    <HkNumberInput modelValue={0} min={0} max={10} label="At the minimum" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:280px",
        NumberInput { value: 4.0, disabled: true, label: Some("Disabled".to_string()) }
        NumberInput {
            value: 10.0,
            min: Some(0.0),
            max: Some(10.0),
            label: Some("At the maximum".to_string()),
        }
        NumberInput {
            value: 0.0,
            min: Some(0.0),
            max: Some(10.0),
            label: Some("At the minimum".to_string()),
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
| `modelValue` | `Number` | `0` | — |
| `min` | `Number` | `undefined` | — |
| `max` | `Number` | `undefined` | — |
| `step` | `Number` | `1` | — |
| `disabled` | `Boolean` | `false` | — |
| `placeholder` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `id` | `String` | `undefined` | — |
| `prefix` | `String` | `undefined` | — |
| `suffix` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**プロップ** — `NumberInput`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Controlled value (Vue: `modelValue`, default 0). |
| `min` | `Option<f64>` | `None` | Lower bound; also the decrement dead end (Vue default `undefined`). |
| `max` | `Option<f64>` | `None` | Upper bound; also the increment dead end (Vue default `undefined`). |
| `step` | `f64` | `1.0` | Step size used by the ± column and the native `step` attribute. |
| `disabled` | `bool` | `false` | — |
| `placeholder` | `Option<String>` | `None` | Native placeholder; `None` renders no attribute. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`); empty means "no caption". |
| `prefix` | `Option<String>` | `None` | In-field affix text before the input (Vue: `prefix`). |
| `suffix` | `Option<String>` | `None` | In-field affix text after the input (Vue: `suffix`). |
| `prefix_slot` | `Option<Element>` | `None` | Vue: the `#prefix` slot — wins over `NumberInputProps::prefix`. |
| `suffix_slot` | `Option<Element>` | `None` | Vue: the `#suffix` slot — wins over `NumberInputProps::suffix`. |
| `size` | `NumberInputSize` | `NumberInputSize::Medium` | Size step (`hk-number-input-{size}`), shared with the step column. |
| `id` | `Option<String>` | `None` | Element id; when present, the caption's `for` points at the field and the field carries the id (delta &#91;D&#93; — Vue leaves the caption unbound). |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough). |
| `oninput` | `Option<EventHandler<f64>>` | `None` | Vue's `update:modelValue` — live, per keystroke and per step. |
| `onchange` | `Option<EventHandler<f64>>` | `None` | Commit channel (delta &#91;D&#93;): the field's native `change` (blur / Enter) and every step click, with the same clamped value as `oninput`. |

<!-- api:end -->

## アクセシビリティ

- フィールドはネイティブの `<input type="number">` です。支援技術はスピンボタンとして読み上げ、矢印キーはネイティブにステップし、ネイティブのスピンボタンはスタイルシートで隠されます。空のペイロードは `0` として読まれ、JavaScript の `Number("")` と一致します。
- キャプションは結び付けられます。Vue は `id` を省略したときに `useId()` でフィールド id を生成し、Rust のミラーはホストが渡した場合に `for={id}` とフィールド自身の `id` を出力します。名前を確実に結び付けておくため、離れた兄弟のテキストではなく `label` を渡してください。
- 2 つのステップボタンは `HkNumberSteppers` が所有する本物のボタンで、行き止まりでは消えるのではなくグレーで描画されます。範囲は到達する前に見えています。
- Rust ではミラーが Vue の単一の emit を 2 つに分けます。`oninput` は受け入れられた値ごとに、`onchange` はコミット（フォーカスを外す、Enter、ステップボタンの押下）のときだけ発火し、どちらも同じクランプ済みの値を運びます。

## 関連コンポーネント

- [HkInput](./input.md) — 汎用のテキストフィールドで、ステッパー列を落とす数値バリアントを備えます。
- [HkSearchInput](./search-input.md) — クロームなしの検索フィールドです。
- [HkPhoneInput](./phone-input.md) — 国コードのチップを持つ電話番号フィールドです。
- [HkOtpInput](./otp-input.md) — ワンタイムコードのフィールドです。
