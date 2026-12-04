---
title: Checkbox チェックボックス
icon: square-check-big
component:
  layer: layer1
  group: choice-controls
  order: 10
  vue: HkCheckbox
  rust: Checkbox
---

# Checkbox

`HkCheckbox` は独立したオン / オフの選択肢です。チェックグリフ付きの正方形の箱、任意のキャプション、そして第 3 の状態である不確定を持ち、これは「下の項目の一部が選択されている」ことを表すダッシュを描きます。制御専用で、ホストが `modelValue` を渡し `update:modelValue` を待ち受けます。同じコンポーネントは丸いバリアント（`type="radio"`）も描画し、これはラジオセットの 1 行になります。

- 兄弟を排他する選択——集合の中のちょうど 1 つ——には [HkRadio](./radio.md) を使ってください。グループ全体とそのオプションを所有します。
- フォーム送信を伴わず即座に効く設定には [HkSwitch](./switch.md) を使ってください。
- 範囲に沿って選ぶ数値には [HkSlider](./slider.md)、またはステッパーフィールドの [HkNumberInput](./number-input.md) を使ってください。

## インポート

```tsx
import { HkCheckbox } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Checkbox, CheckboxSize, CheckboxType
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形式は通常の関数 `Checkbox(CheckboxProps { … })` です。Vue は状態を `modelValue` と呼び、三態の目印も兼ねる `boolean` です（`null` がダッシュを描きます）。Rust のミラーはそれを 2 つのフラグ `checked` と `indeterminate` に分けます。Rust の `bool` は `null` を運べないからです。

## チェック済み、未チェック、不確定

`modelValue` が状態のすべてです。`true` はチェックグリフ、`false` は空の箱、`null` は不確定のダッシュを描きます。ダッシュ上でのクリックは `true` を報告します（ブラウザがダッシュを消して箱にチェックを入れる）ので、同じコントロールが「下の行すべて」を表しつつ、自ら確定できます。Rust のミラーでは最初の箱が `checked: false` / `indeterminate: true` の組になります。下の Vue の例はライブで、箱をクリックすると状態がクリックに従うのが見えます。

`HkCheckbox` は `modelValue` を `Boolean` プロップとして宣言するので、`null` の枝は宣言された TypeScript の型ではなく実行時の状態です。ダッシュを動かすホストは自前の `boolean | null` 状態を持ち、それを渡します。このページの例は宣言された型の範囲にとどまります。

```hikari tsx
import { HkCheckbox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const all = ref(false);

export default () => (
  <div style={column}>
    <HkCheckbox
      modelValue={all.value}
      onUpdate:modelValue={(value) => (all.value = value)}
      label="Select every row"
    />
    <HkCheckbox modelValue={false} label="Unchecked" />
    <HkCheckbox modelValue={true} label="Checked" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Checkbox {
            indeterminate: true,
            label: Some("Select every row".to_string()),
        }
        Checkbox {
            checked: false,
            label: Some("Unchecked".to_string()),
        }
        Checkbox {
            checked: true,
            label: Some("Checked".to_string()),
        }
    }
}
```

## サイズとラジオバリアント

`size` は `sm` / `md`（デフォルト）/ `lg` で、箱、グリフ、キャプションをまとめて拡大縮小します。`type="radio"` は正方形の箱とそのチェックグリフを、ドット付きの丸い箱に置き換えます。この枝では `indeterminate` は無視されます。ラジオに第 3 の状態はありません。

```hikari tsx
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkCheckbox modelValue={true} size="sm" label="Small" />
    <HkCheckbox modelValue={true} label="Medium, the default" />
    <HkCheckbox modelValue={true} size="lg" label="Large" />
    <HkCheckbox modelValue={true} type="radio" label="A round box" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Checkbox {
            checked: true,
            size: CheckboxSize::Sm,
            label: Some("Small".to_string()),
        }
        Checkbox {
            checked: true,
            label: Some("Medium, the default".to_string()),
        }
        Checkbox {
            checked: true,
            size: CheckboxSize::Lg,
            label: Some("Large".to_string()),
        }
        Checkbox {
            checked: true,
            input_type: CheckboxType::Radio,
            label: Some("A round box".to_string()),
        }
    }
}
```

## 無効化、キャプション、変更

`disabled` はコントロールを暗くし、Tab 順から外し、変更を沈黙させます。クリックしても何も報告されません。キャプションは `label` で、呼び出し側がテキストではなくマークアップを必要とするときはデフォルトスロットがそれを上回ります。Rust のミラーが `label` とその `children` 要素の間に保つ順序と同じです。受け入れられたトグルはすべて、ブラウザがいま報告するチェック状態とともに `update:modelValue` を発火します。ここに自前の状態を配線してください。

この節の Rust の例はイベントハンドラーを付けます。フェンスはブラウザなしで走るので、出力は描画されたスナップショットです。

```hikari tsx
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkCheckbox modelValue={true} label="Email me about releases" onUpdate:modelValue={() => undefined} />
    <HkCheckbox modelValue={true} disabled label="Disabled, and stays that way" />
    <HkCheckbox modelValue={false}>
      <span>I accept the <strong>terms</strong></span>
    </HkCheckbox>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Checkbox {
            checked: true,
            label: Some("Email me about releases".to_string()),
            on_change: Some(EventHandler::new(|_checked: bool| {})),
        }
        Checkbox {
            checked: true,
            disabled: true,
            label: Some("Disabled, and stays that way".to_string()),
        }
        Checkbox {
            children: rsx! {
                span { "I accept the " strong { "terms" } }
            },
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
| `modelValue` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `type` | <code>String as PropType&lt;"checkbox" &#124; "radio"&gt;</code> | `"checkbox"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**プロップ** — `Checkbox`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `checked` | `bool` | `false` | Controlled checked state (Vue: `modelValue`, default `false`). |
| `indeterminate` | `bool` | `false` | Controlled indeterminate marker (Vue: `modelValue === null`). |
| `disabled` | `bool` | `false` | — |
| `input_type` | `CheckboxType` | `CheckboxType::Checkbox` | Native input kind (Vue: `type`). |
| `size` | `CheckboxSize` | `CheckboxSize::Md` | — |
| `label` | `Option<String>` | `None` | Label text; the default slot (`children`) wins over it when present. |
| `on_change` | `Option<EventHandler<bool>>` | `None` | Emitted with the checked state after a toggle; a no-op while disabled. |
| `children` | `Element` | `(empty)` | Rich label content (Vue: the default slot). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<label>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- ルートは `<label>` で、その内側にネイティブの `<input type="checkbox">` があります。キャプションや箱のどこをクリックしてもコントロールが動作し、キャプションは `id` での配線なしでアクセシブル名になります。
- ロールとチェック状態は input が所有します。コンポーネントは自前の `aria-checked` を加えません。状態が 2 回読み上げられてしまうからです。
- 不確定の状態は input 上のブラウザ自身の `indeterminate` フラグです。ダッシュはその脇に描かれるもので、説明すべき第 2 の状態ではありません。
- `disabled` はネイティブの属性を使うので、コントロールは Tab 順から外れ、利用不可として読み上げられます。
- フォーカスリングは、内側の input の `:focus-visible` から箱に描かれます。input は透明ですが、キーボードのフォーカスは見えます。

## 関連コンポーネント

- [HkRadio](./radio.md) — 単一選択の兄弟。オプションごとに 1 行で、その周りにグループがあります。
- [HkSwitch](./switch.md) — 即時に効くオン / オフの設定。
- [HkSlider](./slider.md) — 数値の範囲に沿った選択。
- [HkFormField](./form-field.md) — ラベルの行を必要とするコントロールのための、キャプションとメッセージの殻。
