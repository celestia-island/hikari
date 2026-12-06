---
title: PasswordSurface パスワード面
icon: lock-keyhole
component:
  layer: layer1
  group: text-inputs
  order: 130
  rust: PasswordSurface
---

# PasswordSurface

`PasswordSurface` は Rust クレートの枠付きパスワードフィールドです。鍵の置き場所、ドットマトリクス、3 つのオーバーレーン（プレースホルダー / 入力済みヒント / 全選択ヒント）、マスクされた `<input>`、任意の強度ドットまたは表示切替の目、そしてボックスの下にキャプスロックと全角のフィードバック用のヒント対を備えます。パスワードフィールドの背後にある描画エンジンであり、示す状態はすべてホストが所有するプロップです。

- フォームが秘密の値を集め、ホストがフィールドの状態を自分で保持できるなら、これを使ってください。`value`、`visible`、`PasswordFeedback` の束です。
- フィールド自身のラッパー、ラベル、エラー行、ヒント行はこの面の一部ではありません。それらが必要なホストは、その周りに独自のクロームを組み立てます。
- そばに同梱される純粋なヘルパー（`password_level`、`password_validation`、`password_candidates`）は、面を描画せずにチェックリストや候補リストなどで単独に使えます。

このコンポーネントの Vue ソースはパッケージのバレルからエクスポートされずに出荷されているため、このページは Rust の形だけを扱います。

## インポート

```rust
use hikari_components::*;          // PasswordSurface, PasswordSize, PasswordTrailing, PasswordRevealTrigger
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, PasswordSurfaceProps
```

Rust の形は通常の関数 `PasswordSurface(PasswordSurfaceProps { … })` です。`rsx!` の中ではどのプロップも省略でき、省略したプロップはデフォルト値を取ります。以下の例では、このページで示したインポートを省略しています。

## サイズ、状態、ヒント

`size` は 3 つのボックスの高さ（`PasswordSize::Sm`、`Md`（デフォルト）、`Lg`）から 1 つ選び、`error` はエラーのインクを塗り、`disabled` と `readonly` はネイティブ要素に届き、`required` はそれに印を付けます。オーバーレーンは `feedback` の束に従います。フォーカスされたフィールドはフォーカス時のプレースホルダーを示し、フォーカスされていない入力済みのフィールドは入力済みヒントを示し、`caps_lock` / `full_width` はボックスの下の 2 本のヒント行を立てます。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface {
            placeholder: Some("Password".to_string()),
            feedback: PasswordFeedback { focused: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            name: Some("password".to_string()),
            feedback: PasswordFeedback { caps_lock: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            feedback: PasswordFeedback { full_width: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            size: PasswordSize::Lg,
            placeholder: Some("Too short".to_string()),
            error: true,
            required: true,
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            disabled: true,
            placeholder: Some("Disabled".to_string()),
        }
    }
}
```

## 末尾のアフォーダンスと表示切替

`trailing` は右端に何を置くかを決めます。`PasswordTrailing::Eye`（デフォルト）は表示切替の目を描画し、`PasswordTrailing::Strength` はツールチップ付きの信号機のドットを描画し、`PasswordTrailing::None` はどちらも描画しません。ドットはフィールドに値がある間だけ現れ、そのレベルは `host_strength` が与えられればそこから、なければ組み込みの `password_level` から取ります。

面は表示切替を自分で反転させることは決してありません。押下は `on_visibility_change` を通じて要求された状態を公開し、ホストがそれを `visible` に保存します。`visible` の間は目が打ち消し線付きのグリフになり、`data-revealing` を塗ります。`reveal_trigger` はその押下が押しっぱなし（`PasswordRevealTrigger::Hold`、デフォルト）か、トグルかを決めます。表示中のグリフはホストのコンテンツ（`reveal_content`）で、`visible` の間だけ描画されます。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface { value: "hunter2".to_string(), size: PasswordSize::Sm }
        PasswordSurface { value: "hunter2".to_string(), reveal_trigger: PasswordRevealTrigger::Toggle }
        PasswordSurface {
            value: "hunter2".to_string(),
            size: PasswordSize::Lg,
            visible: true,
            reveal_content: Some(rsx! { span { class: "host-reveal", "hunter2" } }),
        }
        PasswordSurface { value: "Password1".to_string(), trailing: PasswordTrailing::Strength }
        PasswordSurface { value: "Password1".to_string(), trailing: PasswordTrailing::Strength, size: PasswordSize::Sm }
        PasswordSurface { value: "Str0ng!Passw0rd".to_string(), trailing: PasswordTrailing::Strength, size: PasswordSize::Lg }
        PasswordSurface { value: "hunter2".to_string(), trailing: PasswordTrailing::None }
    }
}
```

## スロットと値の契約

呼び出し側のスロットは Vue の形の優先順位を保ちます。`prefix` は `prefix_icon` より優先され、どちらかがあれば組み込みの鍵が置き換わります。`suffix` は `suffix_icon` より優先され、どちらかがあれば組み込みの目やドットを退けます。`class` と `style` はボックス自体に載ります。

値は外へ出る途中で浄化されます。`on_value_change` は編集後にフィールドが保持すべき値を受け取ります。`pending_clear` が設定されている間、保存済みのパスワードは単なるプレースホルダーであり、そのまま入力を続けると新しい末尾だけが残ります。全角の文字（ソースと同じく 1 文字ずつ）は捨てられ、`on_feedback_change` がそれを `full_width` として報告します。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface {
            prefix: Some(rsx! { span { class: "host-prefix", "PIN" } }),
            placeholder: Some("PIN".to_string()),
            id: Some("pin".to_string()),
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            suffix: Some(rsx! { span { class: "host-suffix", "suffix" } }),
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            on_value_change: Some(EventHandler::new(|_value: String| {})),
            on_visibility_change: Some(EventHandler::new(|_visible: bool| {})),
            on_feedback_change: Some(EventHandler::new(|_feedback: PasswordFeedback| {})),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `PasswordSurface`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | The controlled value (Vue: `modelValue`). |
| `visible` | `bool` | `false` | The controlled reveal state (Vue: the internal `revealing` ref). |
| `feedback` | `PasswordFeedback` | `Default::default()` | The controlled transient flag bundle (focus, caps-lock, full-width, all-selected, pending-clear). |
| `placeholder` | `Option<String>` | `None` | Idle placeholder text (Vue: `placeholder`). |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `required` | `bool` | `false` | — |
| `error` | `bool` | `false` | Error ink on the box (Vue: `error`; the message itself is HkInput's). |
| `name` | `Option<String>` | `None` | Native `name` attribute. |
| `autocomplete` | `Option<String>` | `None` | Native `autocomplete`; `None` renders Vue's browser default `"off"` (see &#91;D6&#93; — the runtime credential policy is the host's call). |
| `id` | `Option<String>` | `None` | The id the invisible input owns (Vue: `id`; no id is generated). |
| `size` | `PasswordSize` | `PasswordSize::Md` | — |
| `trailing` | `PasswordTrailing` | `PasswordTrailing::Eye` | — |
| `reveal_trigger` | `PasswordRevealTrigger` | `PasswordRevealTrigger::Hold` | Reveal interaction mode (hold / toggle). |
| `reveal_strategy` | `PasswordRevealStrategy` | `PasswordRevealStrategy::Filter` | What the reveal paints (Vue: `revealStrategy`, default `filter`). |
| `placeholder_variant` | `PasswordPlaceholderVariant` | `PasswordPlaceholderVariant::Marquee` | The placeholder's overflow strategy (Vue: `placeholderVariant`, shipped through `HkInput` on the password path). |
| `reveal_auto_hide_ms` | `u32` | `8000` | Toggle mode only (Vue: `revealAutoHideMs`, default 8000, `0` disables): the delay published through `on_auto_hide` when a toggle reveal is pressed. |
| `on_auto_hide` | `Option<EventHandler<Option<u32>>>` | `None` | The auto-hide INTENT: `Some(ms)` = hide the reveal after this delay, `None` = disarm. |
| `host_strength` | `Option<PasswordLevel>` | `None` | The host classifier's verdict (Vue: the `strengthEvaluator` prop, &#91;D5&#93;); `None` uses `password_level`. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent on a modifier-free Enter (Vue: `submitOnEnter`). |
| `prefix` | `Option<Element>` | `None` | Prefix slot (Vue: `#prefix`); wins over `prefix_icon` and replaces the built-in lock. |
| `prefix_icon` | `Option<Element>` | `None` | Prefix icon slot (Vue: `#prefixIcon`). |
| `suffix` | `Option<Element>` | `None` | Suffix slot (Vue: `#suffix`); wins over `suffix_icon` and stands the built-in eye / strength dot down. |
| `suffix_icon` | `Option<Element>` | `None` | Suffix icon slot (Vue: `#suffixIcon`). |
| `reveal_content` | `Option<Element>` | `None` | The revealed glyphs, rendered while `visible` (the canvas replacement, &#91;D1&#93;). |
| `class` | `String` | `""` | Host class, appended to `.hk-pwd-box`. |
| `input_attrs` | `Vec<(String, String)>` | `[]` | Host attributes set on the invisible `<input class="hk-pwd-input">` by name, after the component's own — this is Vue's `{...restAttrs}` landing spot (`HkPasswordSurface.tsx`: the spread sits on the input, after `class="hk-pwd-input"`), and it is the element that must carry them: an `aria-label` on the box `div` names nothing, a textbox is named on the textbox. |
| `attrs` | `Vec<(String, String)>` | `[]` | Host attributes set on the BOX (`.hk-pwd-box`) — the mirror's own affordance for styling hooks that belong to the surface chrome (`data-*`, `title`). |
| `style` | `String` | `""` | Host style attribute on `.hk-pwd-box` (Vue: the fallthrough `style`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue`, emitted with the sanitized value. |
| `on_feedback_change` | `Option<EventHandler<PasswordFeedback>>` | `None` | The flag transitions the surface can derive itself (input / focus / blur): store the bundle and pass it back in. |
| `on_visibility_change` | `Option<EventHandler<bool>>` | `None` | The reveal intent (`true` = show, `false` = hide). |
| `on_clear` | `Option<EventHandler<()>>` | `None` | The blur-hint click: clear the value and focus the field. |
| `on_focus_request` | `Option<EventHandler<()>>` | `None` | A placeholder tap: focus the field (Vue calls `input.focus()`). |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `focus` emit. |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `blur` emit. |
| `on_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Vue: the `keydown` emit, forwarded after the Enter interception. |

<!-- api:end -->

## 補足

- 面は何も保存しません。一時的なフラグはすべて `PasswordFeedback` の束（`focused`、`caps_lock`、`full_width`、`all_selected`、`pending_clear`）にあります。コンポーネントは入力、フォーカス、ブラーの遷移を導出し、`on_feedback_change` を通じて公開し、ホストはその束をそのまま渡し戻します。
- キャプスロックと全選択のフィードバックはホストが観測するものです。クレートのキーボードイベントは修飾キーの状態を運ばず、選択の API もないため、この 2 つのフラグは `feedback` を通じて届きます。
- ドットマトリクスはキャンバスではなく静的な SVG なので、波紋も呼吸するアニメーションもフレームごとの揺らぎもありません。`currentColor` で塗ります。
- 表示中のグリフはホストの `reveal_content` です。要素自身がネイティブの `input` を `type="text"` に切り替えることは決してありません。
- ドキュメントレベルのリスナーはありません。押しっぱなしの表示切替はボックス自身の release と leave のエッジでも終わるので、ボックスの外へドラッグすると早めに終わります。固まったままになることも、求められた以上に長く見えることもありません。
- Enter の送信は `submit_on_enter` で、IME の変換中ではない修飾キーなしの Enter でのみ発火します。
- 面のそばの純粋なヘルパーは直接呼ぶ価値があります。`password_level`（`Weak` / `Fair` / `Strong`）、`password_rule_table` / `password_validation`（パスワードと確認用の組で最初に失敗したルール）、`password_candidates`（決定論的な候補生成器で、同じシードは同じリストを返します）。
- このコンポーネントの Vue ソースはパッケージのバレルからエクスポートされずに出荷されるため、このページには Vue のタブはありません。

## アクセシビリティ

- ボックスは本物の `<input type="password">` で、`autocomplete`（デフォルト `"off"`）、`data-1p-ignore`、`data-lpignore` を備えるので、ホストが流れを所有している間パスワードマネージャーは邪魔をしません。
- 目は `<button type="button">` で、トリガーのモードに従うローカライズされた `aria-label` を持ちます。トグルなら「Show password」/「Hide password」、押しっぱなしなら「Hold to show password」です。Space や Enter でキーボードから操作でき、押しっぱなしによるキーの自動リピートは無視されます。
- 強度のドットは `role="img"` と「Password strength: Fair」の形の `aria-label` を持ちます。ドットマトリクス自体は `aria-hidden` の装飾です。
- `placeholder` はカタログの「Enter your password」にフォールバックします。プレースホルダーはヒントであり名前ではないので、フィールドには可視またはプログラム上のラベルを独自に付けてください。

## 関連コンポーネント

- [Input](./input.md) — 汎用のテキストフィールドで、キャプション、ヒント、エラー行、textarea と number のモードを備えます。
- [SearchInput](./search-input.md) — 独自の先頭グリフとクリアのアフォーダンスを持つ、クロームなしの検索フィールドです。
- [NumberInput](./number-input.md) — ステップの列を持つ枠付きの数値フィールドです。
