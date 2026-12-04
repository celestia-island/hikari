---
title: PhoneInput 電話番号入力
icon: phone
component:
  layer: layer1
  group: text-inputs
  order: 50
  vue: HkPhoneInput
  rust: PhoneInput
---

# PhoneInput

`HkPhoneInput` は、左端に国のダイヤルコードのチップが載った電話番号フィールドです。チップを押すと検索できる国一覧が開き、番号そのものは国内部分だけです。フィールドは受け付ける内容を浄化します。数字、空白、ハイフンは残り、それ以外（貼り付けられた `+86`、括弧、紛れ込んだ文字）は捨てられます。フィールドからフォーカスが外れると、組み立てた E.164 形式を発行します。

- 住所、ID、その他の自由入力には [HkInput](./input.md) を使ってください。
- 電話に送られる 6 桁の確認コードには [HkOtpInput](./otp-input.md) を使ってください。
- 国が配備で固定されているなら、`+86` をプレフィックスにした `HkInput` で足ります。

## インポート

```tsx
import { HkPhoneInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PhoneInput, DialCodeEntry, DIAL_CODES
use hikari_components::prelude::*; // rsx!, VNode
```

Rust の形は通常の関数 `PhoneInput(PhoneInputProps { … })` です。国のカタログは、`countries` で置き換えないかぎり `DIAL_CODES` で、チップのラベルは `dial_code` です。

## フォーム行

`modelValue` は国内番号だけで、ダイヤルコードは含みません。そのため保存した値は国が変わっても有効なままです。`dialCode` はどんな形（`"+86"`、`"86"`、`"0086"`）でも受け取り、照合のためだけに正規化されるので、`v-model` を往復しても呼び出し側の表記が保たれます。`label`、`hint`、`error` は [HkInput](./input.md) からそのまま来ており、このフィールドはそのシェルを入れ子にしています。

```hikari tsx
import { HkPhoneInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const national = ref("");

export default () => (
  <div style={column}>
    <HkPhoneInput
      modelValue={national.value}
      onUpdate:modelValue={(value) => (national.value = value)}
      dialCode="+86"
      placeholder="138 1234 5678"
      label="Mobile number"
      hint="A code arrives by SMS."
      required
    />
    <HkPhoneInput
      modelValue=""
      dialCode="+852"
      label="Mobile number"
      error="That number is not reachable."
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        PhoneInput {
            model_value: String::new(),
            dial_code: "+86".to_string(),
            placeholder: Some("138 1234 5678".to_string()),
            label: Some("Mobile number".to_string()),
            hint: Some("A code arrives by SMS.".to_string()),
            required: true,
        }
        PhoneInput {
            model_value: String::new(),
            dial_code: "+852".to_string(),
            label: Some("Mobile number".to_string()),
            error: Some("That number is not reachable.".to_string()),
        }
    }
}
```

## サイズ、読み取り専用、無効化

`size` は入れ子のフィールドに効き、`sm` / `md` / `lg` のいずれかです。`disabled` と `readonly` はフィールドとチップの両方に届きます。読み取り専用の受信画面はそのままコピーすべき番号を示すもので、その国も切り替えられてはいけません。

```hikari tsx
import { HkPhoneInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkPhoneInput modelValue="" dialCode="+1" size="sm" placeholder="Small" />
    <HkPhoneInput modelValue="138 1234 5678" dialCode="+86" readonly label="Read-only" hint="Copied from the order." />
    <HkPhoneInput modelValue="138 1234 5678" dialCode="+86" disabled label="Disabled" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        PhoneInput {
            dial_code: "+1".to_string(),
            size: InputSize::Small,
            placeholder: Some("Small".to_string()),
        }
        PhoneInput {
            model_value: "138 1234 5678".to_string(),
            dial_code: "+86".to_string(),
            readonly: true,
            label: Some("Read-only".to_string()),
            hint: Some("Copied from the order.".to_string()),
        }
        PhoneInput {
            model_value: "138 1234 5678".to_string(),
            dial_code: "+86".to_string(),
            disabled: true,
            label: Some("Disabled".to_string()),
        }
    }
}
```

## 国のカタログ

`countries` は一覧の範囲を定めます。中国本土向けだけの配備なら 1 行だけ渡し、同梱のカタログ（`DIAL_CODES`、中国が先頭）がデフォルトです。チップは解決した国の正規の `+…` コードとキャレットを示します。行を選ぶとダイヤルコードを発行し、組み立てた変更を発行し、Vue では番号フィールドを再フォーカスするので、選ぶ→入力に 2 度目のタップはいりません。Rust のミラーはフォーカスを移動できないので、代わりに制御された `open` / `on_open_change` の組でその要求を伝えます。

```hikari tsx
import { HkPhoneInput, type DialCodeEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const mainland: DialCodeEntry[] = [
  { iso: "cn", dial: "86", en: "China", zh: "中华人民共和国" },
  { iso: "hk", dial: "852", en: "Hong Kong (China)", zh: "中国香港" },
];

export default () => (
  <div style={column}>
    <HkPhoneInput modelValue="" dialCode="+86" countries={mainland} label="Scoped catalog" />
    <HkPhoneInput modelValue="" dialCode="+86" label="The full catalog" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        PhoneInput {
            dial_code: "+86".to_string(),
            countries: Some(vec![
                DialCodeEntry::new("cn", "86", "China", "中华人民共和国"),
                DialCodeEntry::new("hk", "852", "Hong Kong (China)", "中国香港"),
            ]),
            label: Some("Scoped catalog".to_string()),
        }
        PhoneInput {
            dial_code: "+86".to_string(),
            label: Some("The full catalog".to_string()),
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
| `dialCode` | `String` | `"+86"` | — |
| `countries` | `Array as PropType<readonly DialCodeEntry[]>` | `() => DIAL_CODES` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `readonly` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `label` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `required` | `Boolean` | `false` | — |
| `name` | `String` | `undefined` | — |
| `submitOnEnter` | `Function as PropType<() => void>` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `string` |
| `update:dialCode` | `string` |
| `dialchange` | `string` |
| `change` | `string` |
| `focus` | `FocusEvent` |
| `blur` | `FocusEvent` |

### Rust

**プロップ** — `PhoneInput`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The national number only — never the dial code (Vue: `modelValue`). |
| `dial_code` | `String` | `"+86".to_string()` | Dial code in any shape; kept as given, canonicalized only for matching (Vue: `dialCode`, default `"+86"`). |
| `countries` | `Option<Vec<DialCodeEntry>>` | `None` | Country catalog; `None` uses the bundled `DIAL_CODES` (Vue: `countries`, defaulting to the same table). |
| `placeholder` | `Option<String>` | `None` | Native placeholder for the number field. |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `size` | `InputSize` | `InputSize::Medium` | Field size step, carried into the nested `HkInput`. |
| `label` | `Option<String>` | `None` | Caption above the box. |
| `error` | `Option<String>` | `None` | Error ink + message line. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only when there is no error. |
| `required` | `bool` | `false` | — |
| `name` | `Option<String>` | `None` | Native `name` for the number field. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent for Enter inside the number field. |
| `open` | `bool` | `false` | The picker's disclosure state (Vue owns this internally; the mirror is controlled — see the header delta). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested disclosure state when the chip is pressed. |
| `on_input` | `Option<EventHandler<String>>` | `None` | Vue's `update:modelValue`: the sanitized national number. |
| `on_dial_change` | `Option<EventHandler<String>>` | `None` | Vue's `update:dialCode` + `dialchange` (same payload, collapsed): the canonical `"+86"` shape. |
| `on_change` | `Option<EventHandler<String>>` | `None` | Vue's `change`: the composed E.164 on blur (`""` when the number is empty) — validate or submit without recomputing `phone_format_e164`. |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue's `focus` emit. |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue's `blur` emit. |
| `class` | `String` | `""` | Host classes, appended to the root wrapper. |
| `style` | `String` | `""` | Host style, applied to the root wrapper. |

<!-- api:end -->

## アクセシビリティ

- チップは本物の `<button type="button">` で、`aria-haspopup="listbox"` と `aria-expanded` を公開し、国名とローカライズされた「Choose country code」で名付けられます。可視のテキストはコードだけです。Rust のミラーではパネルはインラインのリストボックス（`role="listbox"` に、行ごとに 1 つの `role="option"`、それぞれが `aria-selected` を持つ）で、Vue の形では代わりに共通のアフィックスピッカーが開きます。
- 番号フィールドは入れ子の [HkInput](./input.md) なので、そのフィールドのキャプションの結び付け、`error` / `hint` の行、Enter の扱いをそのまま継承します。Vue ではフィールドは `inputmode="tel"`（タッチ端末でダイヤルパッドを出す）と `maxlength="18"` も持ちますが、Rust のミラーはどちらもホストに任せます。
- `readonly` はフィールドだけでなくチップも無効にします。編集できない番号が、別の国から付け替えられてはいけません。
- 組み立てた E.164 はフォーカスを外したときの `change` で届きます。それを再計算するのではなく、そのペイロードから検証や送信を行い、保存用には国内の値を残してください。
- 範囲を狭めすぎるのには代償があります。中国本土だけに限定したフィールドは、ユーザーが貼り付けた `+1` の番号を黙って拒否します。どの発信経路も電話番号に対応できるようにしてください。

## 関連コンポーネント

- [HkInput](./input.md) — このコントロールが入れ子にしているフィールドのシェルです。
- [HkSearchInput](./search-input.md) — クリアボタン付きの、クロームなしの検索フィールドです。
- [HkNumberInput](./number-input.md) — ステッパーの列を持つ数値フィールドです。
- [HkOtpInput](./otp-input.md) — SMS が届けるワンタイムコードです。
