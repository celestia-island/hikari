---
title: インプット
icon: text-cursor-input
component:
  layer: layer1
  group: text-inputs
  order: 10
  vue: HkInput
  rust: Input
---

# Input

`HkInput` はデザインシステム共通のテキストフィールドのシェルです。キャプション、枠付きのボックス、どちらか片側の任意のアフィックス、ネイティブのフィールド、メッセージ行からなり、すべてフォーム向けに配線されています（`label` / `for`、`required`、`error`、`hint`、`submitOnEnter`）。`<input>` を描画するほか、`type="textarea"` を指定すると同じクロームの内側に `<textarea>` を描画します。ラベルや検証メッセージが必要な自由入力なら、これを使ってください。

- 文字数カウンター付きで、キャプションのクロームを持たない普通の複数行エディターには [HkTextarea](./textarea.md) を使ってください。
- リストの絞り込みだけが役割のフィールドには [HkSearchInput](./search-input.md) を使ってください。
- ± ステッパーの列を持つ数値フィールドには [HkNumberInput](./number-input.md) を使ってください。

## インポート

```tsx
import { HkInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Input, InputSize, InputVariant, InputAlign
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

Rust の形は通常の関数 `Input(InputProps { … })` です。`rsx!` の中ではどのプロップも省略でき、省略したプロップはデフォルト値を取ります。Vue の形は制御式（`modelValue` + `update:modelValue`）で、Rust の形は静止なので、例ではフィールドが保持している値をそのまま渡しています。

## サイズ

`sm` / `md`（デフォルト）/ `lg` の 3 段階があり、`hk-input-box-{size}` が担います。ボックスの高さ、パディング、フォントサイズをまとめて決めます。

```hikari tsx
import { HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkInput label="Small" size="sm" placeholder="Compact rows" />
    <HkInput label="Medium" placeholder="The default step" />
    <HkInput label="Large" size="lg" placeholder="Touch targets" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Input {
            label: Some("Small".to_string()),
            size: InputSize::Small,
            placeholder: Some("Compact rows".to_string()),
        }
        Input {
            label: Some("Medium".to_string()),
            placeholder: Some("The default step".to_string()),
        }
        Input {
            label: Some("Large".to_string()),
            size: InputSize::Large,
            placeholder: Some("Touch targets".to_string()),
        }
    }
}
```

## キャプション、ヒント、エラー

`label` はボックスの上にキャプションを描画します。`hint` はその下の控えめな行で、`error` はその行を置き換え、ボックスを赤くします。`required` はキャプションに `*` マーカーを付け足します。`hideLabel` はキャプションを視界から外しつつ、セマンティクスは保ちます。その場合フィールドはそれを `aria-label` として持ちます。

```hikari tsx
import { HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkInput label="Email" required hint="We only use it for receipts." placeholder="you@example.com" />
    <HkInput label="Email" required error="Enter a valid address." modelValue="you@" />
    <HkInput label="Account" placeholder="A second caption would repeat the row header" hideLabel />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Input {
            label: Some("Email".to_string()),
            required: true,
            hint: Some("We only use it for receipts.".to_string()),
            placeholder: Some("you@example.com".to_string()),
        }
        Input {
            label: Some("Email".to_string()),
            required: true,
            error: Some("Enter a valid address.".to_string()),
            model_value: "you@".to_string(),
        }
        Input {
            label: Some("Account".to_string()),
            placeholder: Some("A second caption would repeat the row header".to_string()),
            hide_label: true,
        }
    }
}
```

## アフィックスと配置

`#prefix` / `#suffix` はボックスの内側に任意のコンテンツを置き、`#prefixIcon` / `#suffixIcon` はグリフだけの略記です。スロットは常にアイコンより優先されます。`align` はテキスト行の位置を選びます。`center`（デフォルト）は両側のアフィックスのために左右対称に場所を確保するので、カーソルはボックスの軸上に留まります。`start` と `end` は、実際に存在する側のアフィックスにだけ余白を取ります。

Rust のミラーも同じ 4 つのスロットを要素プロップとして受け取り、Vue とまったく同じくスロットがアイコンより優先されます。

```hikari tsx
import { HkInput } from "@celestia-island/hikari";
import { Search } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkInput
      label="Search the catalogue"
      placeholder="Type a query"
      v-slots={{ prefixIcon: () => <Search size={16} /> }}
    />
    <HkInput
      label="Address"
      modelValue="example.com/path"
      align="start"
      v-slots={{ prefix: () => <span>https://</span>, suffix: () => <span>.app</span> }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Input {
            label: Some("Search the catalogue".to_string()),
            placeholder: Some("Type a query".to_string()),
            prefix_icon: Some(rsx! { Icon { icon: MdiIcon::Magnify, size: 16 } }),
        }
        Input {
            label: Some("Address".to_string()),
            model_value: "example.com/path".to_string(),
            align: InputAlign::Start,
            prefix: Some(rsx! { span { "https://" } }),
            suffix: Some(rsx! { span { ".app" } }),
        }
    }
}
```

## 日付・時刻のネイティブ型

`HkInput` はブラウザのネイティブな日付・時刻コントロールを描画しません。`date`、`time`、`datetime-local`、`week`、`month` の 5 つの入力タイプは Vue と Rust の両方で `type="text"` にフォールバックし、Vue はブロックしたタイプごとに開発環境で 1 回だけ警告を記録します。日付・時刻のフィールドには `HkDatePicker`、`HkDateTimePicker`、`HkTimePicker` を使い、`week` と `month` にはまだ専用のピッカーがないことに注意してください。`textarea` タイプとその他の入力タイプは変更されません。

## バリアントと状態

`variant="number"` は要素を `type="number"` に割り当て、ネイティブのスピンボタンを隠します。Rust のミラーではこのバリアントはクラスだけで、そのマーカーの振る舞いは保ちますが ± ステッパーの列を同梱しません。ステップ付きの数値フィールドは [HkNumberInput](./number-input.md) の仕事です。`type="textarea"` は同じボックスの内側で要素を `<textarea>` に差し替え、高さは `rows` と `autoGrow` で決まります。`disabled` と `readonly` はネイティブの状態です。無効なフィールドは暗く表示され Tab 順から外れ、読み取り専用のフィールドはフォーカスを受け取れるのでテキストを選択してコピーできます。

```hikari tsx
import { HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkInput label="Quantity" variant="number" modelValue="12" hint="Whole units only." />
    <HkInput type="textarea" label="Notes" modelValue="" rows={4} autoGrow placeholder="Anything else?" />
    <HkInput label="Disabled" modelValue="Locked by the plan" disabled />
    <HkInput label="Read-only" modelValue="acct_9f2c41" readonly hint="Copy it with Ctrl+C." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Input {
            label: Some("Quantity".to_string()),
            variant: InputVariant::Number,
            model_value: "12".to_string(),
            hint: Some("Whole units only.".to_string()),
        }
        Input {
            input_type: Some("textarea".to_string()),
            label: Some("Notes".to_string()),
            rows: 4,
            auto_grow: true,
            placeholder: Some("Anything else?".to_string()),
        }
        Input {
            label: Some("Disabled".to_string()),
            model_value: "Locked by the plan".to_string(),
            disabled: true,
        }
        Input {
            label: Some("Read-only".to_string()),
            model_value: "acct_9f2c41".to_string(),
            readonly: true,
            hint: Some("Copy it with Ctrl+C.".to_string()),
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
| `type` | `String` | `"text"` | — |
| `placeholder` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `readonly` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `name` | `String` | `undefined` | — |
| `id` | `String` | `undefined` | — |
| `spellcheck` | `Boolean` | `undefined` | — |
| `submitOnEnter` | `Function as PropType<() => void>` | `undefined` | — |
| `autocomplete` | `String` | `undefined` | — |
| `rows` | `Number` | `3` | — |
| `autoGrow` | `Boolean` | `false` | — |
| `autoGrowMax` | `Number` | `undefined` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md" &#124; "lg"</code> | `"md"` | — |
| `hideLabel` | `Boolean` | `false` | — |
| `variant` | <code>String as () =&gt; "text" &#124; "password" &#124; "number"</code> | `"text"` | — |
| `passwordTrailing` | <code>String as () =&gt; "eye" &#124; "strength" &#124; "none"</code> | `"eye"` | — |
| `revealStrategy` | <code>String as () =&gt; "filter" &#124; "sweep" &#124; "noise" &#124; "plain"</code> | `"filter"` | — |
| `revealTrigger` | <code>String as () =&gt; "hold" &#124; "toggle"</code> | `"hold"` | — |
| `revealAutoHideMs` | `Number` | `8000` | — |
| `strengthEvaluator` | `Function as PropType<PasswordStrengthEvaluator>` | `undefined` | — |
| `align` | <code>String as () =&gt; "center" &#124; "start" &#124; "end"</code> | `"center"` | — |
| `placeholderVariant` | <code>String as () =&gt; "marquee" &#124; "truncate"</code> | `"marquee"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `string` |
| `focus` | `FocusEvent` |
| `blur` | `FocusEvent` |
| `keydown` | `KeyboardEvent` |

### Rust

**プロップ** — `Input`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `value` | `Option<String>` | `None` | Pre-mirror alias of `InputProps::model_value`; wins when `Some`. |
| `input_type` | `Option<String>` | `None` | Vue's `type` (`"text"`, `"number"`, `"textarea"`, …); `None` renders `"text"`. |
| `placeholder` | `Option<String>` | `None` | Native placeholder. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`, default undefined). |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `InputProps::hint`. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only when there is no error. |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption (Vue: `required`). |
| `name` | `Option<String>` | `None` | Native `name` attribute. |
| `id` | `Option<String>` | `None` | Element id the caption's `for` points at (Vue: `id`, `useId()` when omitted — no Rust analogue, see the header deltas). |
| `spellcheck` | `Option<bool>` | `None` | Native `spellcheck` toggle; `None` keeps the browser default. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent on a modifier-free Enter (Vue: `submitOnEnter`). |
| `autocomplete` | `Option<String>` | `None` | Native `autocomplete`; `None` renders `"off"` (Vue's `?? "off"`). |
| `autofocus` | `bool` | `false` | Focus the field on mount (Vue leaves this to the attrs spread). |
| `rows` | `u32` | `3` | Textarea row count (Vue: `rows`, default 3). |
| `auto_grow` | `bool` | `false` | Textarea auto-grow opt-in (Vue: `autoGrow`); adds the `data-autogrow` box marker and the element's autogrow class. |
| `size` | `InputSize` | `InputSize::Medium` | Size step (`hk-input-box-{size}`). |
| `hide_label` | `bool` | `false` | Keep `label` semantic but off screen: the element gets `aria-label={label}` instead (Vue: `hideLabel`). |
| `variant` | `InputVariant` | `InputVariant::Text` | Input variant; `number` maps the element type, `password` renders the password surface. |
| `align` | `InputAlign` | `InputAlign::Center` | Text-line alignment (`data-align`). |
| `prefix` | `Option<Element>` | `None` | Affix slot (Vue: `#prefix`); wins over `InputProps::prefix_icon`. |
| `prefix_icon` | `Option<Element>` | `None` | Icon affix (Vue: `#prefixIcon`). |
| `suffix` | `Option<Element>` | `None` | Affix slot (Vue: `#suffix`); wins over `InputProps::suffix_icon`. |
| `suffix_icon` | `Option<Element>` | `None` | Icon affix (Vue: `#suffixIcon`). |
| `class` | `String` | `""` | — |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the field's new text (Vue: `update:modelValue`). |
| `onfocus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `focus` emit. |
| `onblur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `blur` emit. |
| `onkeydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Vue: the `keydown` emit (after the submit-on-Enter interception). |
| `onchange` | `Option<EventHandler<ChangeEvent>>` | `None` | Vue: the `change` emit (a listener the attrs spread brings along). |
| `password_trailing` | `PasswordTrailing` | `PasswordTrailing::Eye` | Right-edge affordance of the password surface (Vue: `passwordTrailing`, default `eye`). |
| `reveal_trigger` | `PasswordRevealTrigger` | `PasswordRevealTrigger::Hold` | Reveal interaction of the password eye (Vue: `revealTrigger`, default `hold`). |
| `host_password_strength` | `Option<PasswordLevel>` | `None` | The host classifier's verdict for the strength dot (Vue: `strengthEvaluator`). |
| `reveal_strategy` | `PasswordRevealStrategy` | `PasswordRevealStrategy::Filter` | What the eye reveal paints (Vue: `revealStrategy`, default `filter`). |
| `reveal_auto_hide_ms` | `u32` | `8000` | Vue's `revealAutoHideMs` (default 8000, `0` disables) — the delay the surface publishes through its own `on_auto_hide` intent; this shell runs no clock. |
| `placeholder_variant` | `PasswordPlaceholderVariant` | `PasswordPlaceholderVariant::Marquee` | The placeholder's overflow strategy (Vue: `placeholderVariant`). |
| `password_visible` | `bool` | `false` | The controlled reveal state of the password surface (Vue's local `revealing` ref). |
| `password_reveal` | `Option<Element>` | `None` | What the reveal shows (Vue: the canvas reveal pass, &#91;D1&#93; here): rendered after the text lanes and before the input while `password_visible`. |
| `on_password_auto_hide` | `Option<EventHandler<Option<u32>>>` | `None` | The auto-hide INTENT of the password surface: `Some(ms)` = hide the reveal after this delay, `None` = disarm. |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the field element by name, after the component's own — `maxlength`, `min`, `step`, `title`, `data-*`, `aria-*`, test hooks (Vue: the attrs spread on the element). |
| `bare` | `bool` | `false` | Render the field element alone: no caption, box, affixes or message line, `class` on the element and none of the sheet's own classes — the host draws the chrome and keeps the event wiring. |
| `glow` | `bool` | `false` | Retired glow toggle; the Vue sheet owns the field chrome. |
| `glow_blur` | `GlowBlur` | `GlowBlur::Medium` | Retired glow blur step. |
| `glow_color` | `GlowColor` | `GlowColor::Ghost` | Retired glow ink. |
| `glow_intensity` | `GlowIntensity` | `GlowIntensity::Soft` | Retired glow intensity. |

<!-- api:end -->

## アクセシビリティ

- キャプションは本物の `<label>` で、その `for` はフィールドを指します。Vue では `id` を省略したときに `useId()` でフィールド id が生成されるので、何もしなくても `label` は関連付けられます。Rust のミラーは id を生成しないので、キャプションとフィールドをプログラム上で結び付ける必要があれば `id` を渡してください。
- `hideLabel` は名前を取り除きません。その場合フィールドは可視のキャプションではなく `aria-label={label}` を持ちます。
- `error` はフィールドの下のテキストとして読み上げられます。関連付けを再レンダリング後も保ちたいなら、独自の `aria-describedby` に配線し、スクリーンリーダーが読み上げるようフィールド側の `required` は残してください。
- 修飾キーなしの Enter は `submitOnEnter` を実行します（例外は textarea で、`submitOnEnter` を指定していないかぎり Enter はネイティブの改行です）。その後フィールドはフォーカスを保ちます。ブラウザの暗黙的なフォーム送信は先に抑止されます。
- `autocomplete="off"` がデフォルトで、パスワードマネージャーの自動入力から外れるフィールド（`data-1p-ignore` / `data-lpignore`）は、それぞれ自分の要素にそれらを付けます。

## 関連コンポーネント

- [HkTextarea](./textarea.md) — キャプションとアフィックスのクロームを持たない同じエディターに、文字数カウンターを足したものです。
- [HkSearchInput](./search-input.md) — 先頭に拡大鏡、クリアボタンを持つ素の検索フィールドです。
- [HkNumberInput](./number-input.md) — ステッパーの列とフィールド内アフィックスを備えた数値フィールドです。
- [HkPhoneInput](./phone-input.md) — 先頭のアフィックスが国コード選択の Input です。
- [HkOtpInput](./otp-input.md) — ワンタイムコード用に 1 文字につき 1 つのセルを持つものです。
