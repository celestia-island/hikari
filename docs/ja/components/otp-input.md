---
title: OtpInput OTP 入力
icon: asterisk
component:
  layer: layer1
  group: text-inputs
  order: 60
  vue: HkOtpInput
  rust: OtpInput
---

# OtpInput

`HkOtpInput` は 1 文字につき 1 セルのコードフィールドです。TOTP、SMS、メールの確認コード、招待コード、リカバリコードに使います。セルは単一の `modelValue` 文字列の投影なので、フィールドは制御されたままです。連続して入力すればセルを前方へ広がり、貼り付ければクリップボード全体がセルを通り抜け、Backspace は 1 セル戻り、`complete` は短い状態から満杯になったエッジで 1 度だけ発火します。コードが短く連続していて、別の端末から入力される場面ではいつでもこれを使ってください。

- フォーム内の数値の量には [HkNumberInput](./number-input.md) を使ってください。
- ユーザーが組み立てる任意の文字列には [HkInput](./input.md) を使ってください。
- コードを受け取る電話番号には [HkPhoneInput](./phone-input.md) を使ってください。

## インポート

```tsx
import { HkOtpInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // OtpInput, OtpSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust の形は通常の関数 `OtpInput(OtpInputProps { … })` です。ミラーでは `length` は `1..=12` にクランプされ、Vue の `cellCount` とまったく同じです。

## 長さとグループ分け

`length` はセル数を決め、6 が TOTP と SMS のどこでも通る幅、4 は PIN です。`separated` は偶数の行を 2 つのグループに分け（`123 456` の形）、件数が奇数のときは無視されます。`size`（`sm` / `md` / `lg`）はクラスだけで、各段階のセルのボックス、間隔、フォントの上限はスタイルシートが持っています。

```hikari tsx
import { HkOtpInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", justifyItems: "start" };
const code = ref("");

export default () => (
  <div style={column}>
    <HkOtpInput modelValue={code.value} onUpdate:modelValue={(value) => (code.value = value)} length={6} label="Verification code" />
    <HkOtpInput modelValue="123456" length={6} separated label="Grouped" />
    <HkOtpInput modelValue="12" length={4} label="A four-digit PIN" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;justify-items:start",
        OtpInput {
            length: 6,
            label: Some("Verification code".to_string()),
            id: Some("otp-main".to_string()),
        }
        OtpInput {
            model_value: "123456".to_string(),
            length: 6,
            separated: true,
            label: Some("Grouped".to_string()),
        }
        OtpInput {
            model_value: "12".to_string(),
            length: 4,
            label: Some("A four-digit PIN".to_string()),
        }
    }
}
```

## 文字の範囲

デフォルトでは数字のみで、`alphanumeric` を指定すると受け付ける集合が招待コードやリカバリコード向けに `[0-9A-Za-z]` まで広がります。文字の範囲は 2 段階で強制されます。入る時点でのフィルタリングと、`inputmode` によるタッチ端末の数値キーパッドです。そのため数字専用の行に文字だけを貼り付けても、セルに描かれるのではなく捨てられます。

```hikari tsx
import { HkOtpInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkOtpInput modelValue="482913" length={6} label="SMS code" hint="Six digits." />
    <HkOtpInput modelValue="K7QF2M" length={6} alphanumeric label="Invite code" hint="Letters and digits." />
    <HkOtpInput modelValue="" length={8} alphanumeric label="Recovery code" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;justify-items:start",
        OtpInput {
            model_value: "482913".to_string(),
            length: 6,
            label: Some("SMS code".to_string()),
            hint: Some("Six digits.".to_string()),
        }
        OtpInput {
            model_value: "K7QF2M".to_string(),
            length: 6,
            alphanumeric: true,
            label: Some("Invite code".to_string()),
            hint: Some("Letters and digits.".to_string()),
        }
        OtpInput {
            model_value: String::new(),
            length: 8,
            alphanumeric: true,
            label: Some("Recovery code".to_string()),
            size: OtpSize::Lg,
        }
    }
}
```

## 状態とメッセージ

`error` は行とセルをエラーチャネルで塗り、メッセージ行を表示します。`hint` はエラーがないときに示す控えめな行です。`disabled` と `readonly` はすべてのセルに届き、無効なセルは `aria-disabled` も公開します。短い状態から満杯になったエッジが、ホストが送信や検証を行う場所です。`complete` はそこで 1 度だけ発火し、`autoSubmit` はそれを送信シグナルに変えます。

```hikari tsx
import { HkOtpInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", justifyItems: "start" };
const state = ref("Waiting for the code");

export default () => (
  <div style={column}>
    <HkOtpInput modelValue="" length={6} label="Verification code" hint="Six digits, sent by SMS." />
    <HkOtpInput modelValue="000000" length={6} label="Verification code" error="That code has expired." />
    <HkOtpInput modelValue="123456" length={6} label="Read-only" readonly disabled />
    <span>{state.value}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;justify-items:start",
        OtpInput {
            length: 6,
            label: Some("Verification code".to_string()),
            hint: Some("Six digits, sent by SMS.".to_string()),
        }
        OtpInput {
            model_value: "000000".to_string(),
            length: 6,
            label: Some("Verification code".to_string()),
            error: Some("That code has expired.".to_string()),
        }
        OtpInput {
            model_value: "123456".to_string(),
            length: 6,
            label: Some("Read-only".to_string()),
            readonly: true,
            disabled: true,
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
| `length` | `Number` | `6` | — |
| `error` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md" &#124; "lg"</code> | `"md"` | — |
| `disabled` | `Boolean` | `false` | — |
| `readonly` | `Boolean` | `false` | — |
| `alphanumeric` | `Boolean` | `false` | — |
| `separated` | `Boolean` | `false` | — |
| `autofocus` | `Boolean` | `false` | — |
| `id` | `String` | `undefined` | — |
| `submitOnEnter` | `Function as PropType<() => void>` | `undefined` | — |
| `autoSubmit` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `cellAriaLabel` | `Function as PropType<(index: number) => string>` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `string` |
| `complete` | `string` |
| `focus` | `FocusEvent` |
| `blur` | `FocusEvent` |
| `keydown` | `KeyboardEvent` |

### Rust

**プロップ** — `OtpInput`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The composed code, at most `length` characters (Vue: `modelValue`). |
| `length` | `i32` | `6` | Cell count; clamped to `1..=12` like Vue's `cellCount`. |
| `error` | `Option<String>` | `None` | Error ink + message line; also marks every cell `aria-invalid`. |
| `hint` | `Option<String>` | `None` | Quiet message under the row, shown only while `error` is unset. |
| `label` | `Option<String>` | `None` | Visible caption above the row. |
| `size` | `OtpSize` | `OtpSize::Md` | — |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `alphanumeric` | `bool` | `false` | Accept `[0-9A-Za-z]` instead of digits only (invite / recovery codes). |
| `separated` | `bool` | `false` | Split an even row into two groups (the "123 456" SMS shape). |
| `id` | `Option<String>` | `None` | First cell's id (Vue: `id`); cell &#42;n&#42; gets `{id}-{n}`. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent: Enter in any cell, and `auto_submit` on the fill edge. |
| `auto_submit` | `bool` | `false` | Fire `submit_on_enter` the moment the row fills (Vue: `autoSubmit`). |
| `aria_label` | `Option<String>` | `None` | Accessible name for the row (Vue: `ariaLabel`, falls back to `label`). |
| `cell_aria_label` | `Option<Callback<usize, String>>` | `None` | Per-cell accessible name (Vue: `cellAriaLabel`, called with the 1-based position). |
| `on_cursor_change` | `Option<EventHandler<usize>>` | `None` | The caret index Vue would have moved to (see the header delta) — auto-advance after a keystroke/paste, the step-back target after Backspace, the landing cell after ←/→/Home/End. |
| `on_input` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue`, emitted with the sanitized code. |
| `on_complete` | `Option<EventHandler<String>>` | `None` | Vue: `complete`, fired on the short → full edge only. |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `focus` emit (per cell). |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `blur` emit (per cell). |
| `on_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Vue: the `keydown` emit, forwarded after the field's own handling. |
| `class` | `String` | `""` | Host classes, appended to the row (Vue merges `$attrs.class` there). |
| `style` | `String` | `""` | Host style, applied to the row (Vue merges `$attrs.style` there). |

<!-- api:end -->

## アクセシビリティ

- 行は `aria-label` で名付けられ、`label` にフォールバックする `role="group"` で、任意の説明はヒント行の id（`{id}-hint`）を指します。可視のキャプションは `<label>` で、その `for` は最初のセルの id を指し、2 つ目以降のセルは `{id}-{index}` になります。
- すべてのセルは自分の名前を持ち、デフォルトでは `Digit {n}`、または 1 始まりの位置に対して `cellAriaLabel` が返す内容です。スクリーンリーダーは 8 つの名もない input ではなく「Digit 2 of 6」を聞くことになります。キャプションでは与えられない名前を行に付けたいときは `ariaLabel` を渡してください。
- `error` はすべてのセルに `aria-invalid` を設定し、メッセージを `role="alert"` の段落で描画するので、検証の失敗は手動で再フォーカスしなくても読み上げられます。
- キーボード操作：入力した文字はカーソルを進め、Backspace は現在のセルを消すか前のセルへ戻り、Delete は現在のセルだけを消し、矢印キー、Home、End は行をたどります（Home/End は端へ飛びます）。各セルはそれぞれ独立した Tab ストップです。
- ブラウザ上では行がワンタイムコードの自動入力に参加します（最初のセルが `autocomplete="one-time-code"` を持ちます）。また autocapitalize、autocorrect、spellcheck をオフにして、コードが「修正」されることがないようにします。
- Rust のミラーはフォーカスを移動できないので、Vue ならフォーカスするはずのインデックスを `on_cursor_change` で伝え、移動はホストが行います。Enter は Vue の `submitOnEnter` が送信する場面で送信し、`autoSubmit` は短い状態から満杯になったエッジでそれを発火します。

## 関連コンポーネント

- [HkPhoneInput](./phone-input.md) — コードの送り先の番号です。
- [HkInput](./input.md) — 自由入力や秘密の入力全般です。
- [HkNumberInput](./number-input.md) — ステッパー付きの数値の量です。
- [HkSearchInput](./search-input.md) — クロームなしの検索フィールドです。
