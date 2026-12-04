---
title: Radio ラジオ
icon: circle-dot
component:
  layer: layer1
  group: choice-controls
  order: 20
  vue: HkRadio
  rust: RadioGroup
---

# Radio

`HkRadio` は単一選択のグループです。`options` 配列を受け取り、オプションごとに 1 行を描き、選ばれた値を `update:modelValue` で報告します。選択できる行は 1 つだけで、`null` はまだ何も選ばれていないこと——ユーザーが答える前にフォームが必要とする形——を表します。行はグループが所有するので、自分で配置する単体のラジオはありません。

- 兄弟を排他しない選択——いくつでもオンにできる——には [HkCheckbox](./checkbox.md) を使ってください。
- フォーム送信を伴わず即座に効く設定には [HkSwitch](./switch.md) を使ってください。
- 相互排他の値が長く並ぶときは、ラジオ行の壁よりセレクトかオートコンプリートのほうが親切です。[HkInput](./input.md) から始まるテキスト入力のページを参照してください。

## インポート

```tsx
import { HkRadio } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RadioGroup, RadioOption, RadioDirection, RadioSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形式は通常の関数ですが、名前が Vue のものと一致しません。`RadioGroup(RadioGroupProps { … })` です。Vue は選択を `modelValue` と呼び（何も選ばれていなければ `null`）、Rust のミラーは `value: Option<String>` と呼ぶので、`None` が同じ「何も選ばれていない」状態です。

## オプションと選択値

`options` は必須で順序を持ちます。各項目は `value`、`label`、任意の自前の `disabled` を運びます。`modelValue` は選ばれたオプションを値で名指し、すでに選択されている行をクリックしても何も発火しません。ネイティブのラジオはチェックされたときだけ変更を発火するからです。下のスナップショットは 2 つのグループを示し、一方は選択があり、もう一方はまだ未回答です。

Vue の例はライブです。行をクリックすると選択が移ります。

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "360px" };
const transit = ref<string | number | null>(null);

export default () => (
  <div style={column}>
    <HkRadio
      modelValue={transit.value}
      onUpdate:modelValue={(value) => (transit.value = value)}
      options={[
        { value: "rail", label: "Rail" },
        { value: "coach", label: "Coach" },
        { value: "flight", label: "Flight" },
      ]}
      aria-label="How do you get there?"
    />
    <span>Chosen: {transit.value ?? "nothing yet"}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:360px",
        RadioGroup {
            value: Some("coach".to_string()),
            options: vec![
                RadioOption::new("rail", "Rail"),
                RadioOption::new("coach", "Coach"),
                RadioOption::new("flight", "Flight"),
            ],
        }
    }
}
```

## 方向とサイズ

`direction` は `horizontal`（デフォルト）または `vertical` です。グループの flex 方向と折り返しを設定するだけなので、幅の広いオプションのリストははみ出さずに折り返します。`size` は `sm` / `md`（デフォルト）/ `lg` で、間隔、箱、キャプションを同じ段階で拡大縮小します。

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkRadio modelValue="daily" direction="vertical" options={[
      { value: "hourly", label: "Hourly" },
      { value: "daily", label: "Daily" },
    ]} />
    <HkRadio modelValue="daily" size="sm" options={[{ value: "hourly", label: "Hourly" }, { value: "daily", label: "Daily" }]} />
    <HkRadio modelValue="daily" size="lg" options={[{ value: "hourly", label: "Hourly" }, { value: "daily", label: "Daily" }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:320px",
        RadioGroup {
            value: Some("daily".to_string()),
            direction: RadioDirection::Vertical,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
        RadioGroup {
            value: Some("daily".to_string()),
            size: RadioSize::Sm,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
        RadioGroup {
            value: Some("daily".to_string()),
            size: RadioSize::Lg,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
    }
}
```

## 行とグループ全体の無効化

`disabled` はグループ全体を動作不能にします。オプション自身の `disabled` はその行だけを無効にし、両者は OR で結合されるので、グループ単位のフラグは、そうでなければ選択できた行よりも優先されます。無効な行は暗くなり、キーボードでは飛ばされ、何も発火しません。

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkRadio modelValue="team" options={[
      { value: "solo", label: "Solo" },
      { value: "team", label: "Team" },
      { value: "enterprise", label: "Enterprise, on request", disabled: true },
    ]} />
    <HkRadio modelValue="team" disabled options={[{ value: "solo", label: "Solo" }, { value: "team", label: "Team" }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:320px",
        RadioGroup {
            value: Some("team".to_string()),
            options: vec![
                RadioOption::new("solo", "Solo"),
                RadioOption::new("team", "Team"),
                RadioOption {
                    value: "enterprise".to_string(),
                    label: "Enterprise, on request".to_string(),
                    disabled: true,
                },
            ],
        }
        RadioGroup {
            value: Some("team".to_string()),
            disabled: true,
            options: vec![
                RadioOption::new("solo", "Solo"),
                RadioOption::new("team", "Team"),
            ],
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
| `modelValue` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `options` | `Array as PropType<HkRadioOption[]>` | — | ✓ |
| `disabled` | `Boolean` | `false` | — |
| `direction` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | <code>string &#124; number</code> |

### Rust

**プロップ** — `RadioGroup`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | The selected option's value (Vue: `modelValue`, default `null`). |
| `options` | `Vec<RadioOption>` | `[]` | The rows, in render order (Vue: `options`, required). |
| `disabled` | `bool` | `false` | Group-wide disable; a row's own `disabled` is OR-ed with it. |
| `direction` | `RadioDirection` | `RadioDirection::Horizontal` | — |
| `size` | `RadioSize` | `RadioSize::Md` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | Emitted with the chosen option's value (never for the current one). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- 各オプションは、ネイティブの `<input type="radio">` を包む `<label>` なので、キャプションのテキストが行を名指しし、行のどこをクリックしてもそれが選択されます。
- 行は `name` 属性を共有しないので、ブラウザはそれらをネイティブにはグループ化しません。集合を排他にするのはコンポーネント自身の `modelValue` です。フォームのネイティブなグループ化に頼らず、値を自分の状態機械に保ってください。
- ロールとチェック状態はネイティブの input が所有し、コンポーネントは自前の `aria-*` を加えません。
- `options` はグループの名前を持ちません。選択が重要なときは、周囲のグループに自分のマークアップからアクセシブル名を与えてください（`legend` 付きの `fieldset`、またはラベル付きのコンテナ）。
- 無効な行はネイティブの属性を使うので、キーボード順から外れ、利用不可として読み上げられます。

## 関連コンポーネント

- [HkCheckbox](./checkbox.md) — 兄弟と同時に選択できる、独立したオン / オフの選択肢。
- [HkSwitch](./switch.md) — 即時に効くオン / オフの設定。
- [HkSlider](./slider.md) — 数値の範囲に沿った選択。
- [HkFormField](./form-field.md) — ラベルの行を必要とするグループのための、キャプションとメッセージの殻。
