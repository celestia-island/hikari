---
title: Switch スイッチ
icon: toggle-right
component:
  layer: layer1
  group: choice-controls
  order: 30
  vue: HkSwitch
  rust: Switch
---

# Switch

`HkSwitch` は即時に効くオン / オフの設定です。値がオンのとき右へ滑るつまみを持つトラックです。`<label>` の内側に隠したネイティブの `<input type="checkbox">` の上に作られているので、キャプション、トラック、つまみのどこをクリックしても同じ値を切り替え、変更はチェックボックスと同じように通知されます。値を反転すると即座に効くもの——設定、ライブフィルター——に使ってください。送信のために溜めるものではありません。

- フォームに集めて後で確定する値には [HkCheckbox](./checkbox.md) を使ってください。
- 兄弟を排他する選択には [HkRadio](./radio.md) を使ってください。
- 範囲に沿って選ぶ数値の水準には [HkSlider](./slider.md) を使ってください。

## インポート

```tsx
import { HkSwitch } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Switch, SwitchSize, SwitchColor
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形式は通常の関数 `Switch(SwitchProps { … })` です。`modelValue` は `checked` になり、`update:modelValue` は `on_change` になります。これはホストがすでに持っている値ではなく、反転後の値を運びます。

## サイズと色

3 つのトラックのサイズ——`sm`、`md`（デフォルト）、`lg`——と 4 つのチェック時のインク——`primary`（デフォルト）、`secondary`、`danger`、`warning`——があります。`color` がトラックを塗るのはスイッチがオンのときだけです。オフのトラックは共有の中立の塗りなので、`danger` のスイッチもオフにすると他のスイッチと見分けが付きません。

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSwitch modelValue={true} size="sm" label="Small" />
    <HkSwitch modelValue={true} label="Primary, the default" />
    <HkSwitch modelValue={true} size="lg" label="Large" />
    <HkSwitch modelValue={true} color="secondary" label="Secondary" />
    <HkSwitch modelValue={true} color="danger" label="Danger" />
    <HkSwitch modelValue={true} color="warning" label="Warning" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            size: SwitchSize::Sm,
            label: Some("Small".to_string()),
        }
        Switch {
            checked: true,
            label: Some("Primary, the default".to_string()),
        }
        Switch {
            checked: true,
            size: SwitchSize::Lg,
            label: Some("Large".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Secondary,
            label: Some("Secondary".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Danger,
            label: Some("Danger".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Warning,
            label: Some("Warning".to_string()),
        }
    }
}
```

## トラック内のテキスト

`checkedContent` と `uncheckedContent` は、短い単語をトラックの中、つまみの隣に置きます。描画されるのはどちらか一方だけで、しかもその状態の側でだけです。スロットではなくただの文字列なので、追加のマークアップなしでトラックに `ON` / `OFF` と言わせられます。

Vue の例はライブです。スイッチを押すとトラックの単語が入れ替わるのが見えます。

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const wifi = ref(true);

export default () => (
  <div style={column}>
    <HkSwitch
      modelValue={wifi.value}
      onUpdate:modelValue={(value) => (wifi.value = value)}
      checkedContent="ON"
      uncheckedContent="OFF"
      label="Wi-Fi"
    />
    <span>The radio is {wifi.value ? "on" : "off"}.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            checked_content: Some("ON".to_string()),
            unchecked_content: Some("OFF".to_string()),
            label: Some("Wi-Fi".to_string()),
        }
        Switch {
            checked: false,
            checked_content: Some("ON".to_string()),
            unchecked_content: Some("OFF".to_string()),
            label: Some("Wi-Fi".to_string()),
        }
    }
}
```

## 無効化、キャプション、アクセシブル名

`disabled` はスイッチを暗くし、両方の切り替え経路を沈黙させます。キャプションは `label` で、リッチなコンテンツのためにはデフォルトスロットがそれを上回ります。`ariaLabel` はコントロールを明示的に名指しします。これは `label` を上回り、空文字列が名前を作り出すことは決してありません。外部のキャプションで動くスイッチは、コンポーネントが空のラベルを捏造することなく、そのまま動き続けます。

下の Rust の例はハンドラーを付けます。フェンスはブラウザなしで走るので、その出力は描画されたスナップショットです。

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSwitch modelValue={true} label="Send usage data" onUpdate:modelValue={() => undefined} />
    <HkSwitch modelValue={false} disabled label="Locked by the administrator" />
    <HkSwitch modelValue={true} ariaLabel="Beta features" />
    <HkSwitch modelValue={false}>
      <span>Compact <strong>rows</strong></span>
    </HkSwitch>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            label: Some("Send usage data".to_string()),
            on_change: Some(EventHandler::new(|_checked: bool| {})),
        }
        Switch {
            checked: false,
            disabled: true,
            label: Some("Locked by the administrator".to_string()),
        }
        Switch {
            checked: true,
            aria_label: Some("Beta features".to_string()),
        }
        Switch {
            checked: false,
            children: rsx! {
                span { "Compact " strong { "rows" } }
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
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `color` | <code>String as PropType&lt;"primary" &#124; "secondary" &#124; "danger" &#124; "warning"&gt;</code> | `"primary"` | — |
| `label` | `String` | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `checkedContent` | `String` | `undefined` | — |
| `uncheckedContent` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**プロップ** — `Switch`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `checked` | `bool` | `false` | Controlled checked state (Vue: `modelValue`, default `false`). |
| `disabled` | `bool` | `false` | — |
| `size` | `SwitchSize` | `SwitchSize::Md` | — |
| `color` | `SwitchColor` | `SwitchColor::Primary` | Checked ink (Vue: `color`). |
| `label` | `Option<String>` | `None` | Label text; the default slot (`children`) wins over it when present. |
| `aria_label` | `Option<String>` | `None` | Explicit accessible name for caption-less callers (Vue `ariaLabel`); wins over `label`, empty strings never fabricate a name. |
| `checked_content` | `Option<String>` | `None` | Text shown inside the track while checked (Vue: `checkedContent`). |
| `unchecked_content` | `Option<String>` | `None` | Text shown inside the track while unchecked (Vue: `uncheckedContent`). |
| `on_change` | `Option<EventHandler<bool>>` | `None` | Emitted with the toggled value; a no-op while disabled. |
| `children` | `Element` | `(empty)` | Rich label content (Vue: the default slot). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<label>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- ルートはネイティブの `<input type="checkbox">` を囲む `<label>` なので、キャプションがスイッチの名前になり、行のどこをクリックしても切り替わります。
- ロールとチェック状態はネイティブの input が所有します。コンポーネントは `aria-checked` を加えません。状態が 2 回読み上げられてしまうからです。
- `ariaLabel` はキャプションのないスイッチに決定的な名前を与えます。明示的なラベルが優先し、`label` はフォールバックで、どちらも空なら何も作り出しません。これがなければ、トラックに `ON` / `OFF` を表示するスイッチは、その単語を名前の一部として取ってしまいます。
- input は視覚的に消されているので、フォーカスリングは input の `:focus-visible` からトラックに描かれます。スイッチは Tab 順で届き、見えるままです。
- `disabled` はネイティブの属性を使うので、コントロールはキーボード順から外れ、利用不可として読み上げられます。

## 関連コンポーネント

- [HkCheckbox](./checkbox.md) — フォームに集める値で、第 3 の不確定状態を持ちます。
- [HkRadio](./radio.md) — 単一選択のグループ。
- [HkSlider](./slider.md) — 範囲に沿って選ぶ数値。
- [HkFormField](./form-field.md) — ラベルの行を必要とするコントロールのための、キャプションとメッセージの殻。
