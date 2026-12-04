---
title: FormField フォームフィールド
icon: form
component:
  layer: layer1
  group: text-inputs
  order: 160
  rust: FormField
---

# FormField

`FormField` は旧式の移行用サーフェスです。キャプション、子として渡した任意のコントロール、締めくくりのテキスト 1 行（ヘルプテキストかエラーメッセージ）を縦に積む列です。キャプションはステータスのインクで塗られます。これらは既存ページのために残された旧式の移行用サーフェスです。新しいコードでは [Input](./input.md) を優先してください。その `label`、`hint`、`error`、`required` のプロップが、フィールド自身の内側で同じキャプション / メッセージ / 必須マーカーの 3 点セットを担います。

- 複数の異なるコントロールを 1 つのキャプション + メッセージのシェルで包んでいるページを移行する間は、これを使ってください。子はテキストフィールドに限らず任意のノードにできます。
- 普通のテキストや数値のフィールドには、[Input](./input.md) と [NumberInput](./number-input.md) がすでに独自のキャプションとメッセージ行を描画します。
- ステータスは何も検証しません。`status` はキャプションとボックスのインクを選ぶだけで、値はあなた自身の検証から設定します。

## インポート

```rust
use hikari_components::*;          // FormField, FormFieldStatus
use hikari_components::prelude::*; // rsx!, VNode
```

Rust の形は通常の関数 `FormField(FormFieldProps { … })` です。`rsx!` の中ではどのプロップも省略でき、省略したプロップはデフォルト値を取ります。子はフィールドのデフォルトスロットです。以下の例では、このページで示したインポートを省略しています。

## ラベル、必須マーカー、ヘルプテキスト

`label` はキャプションを描画し、空文字列は「キャプションなし」を意味します。`required` はそこに赤いアスタリスクを付け足します。`help_text` はコントロールの下に 1 行描画します。子はその間に置いたものです。

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        FormField {
            label: "Email".to_string(),
            required: true,
            help_text: Some("We only use it for sign-in.".to_string()),
            children: rsx! {
                input { placeholder: "name@example.com", style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "Nickname".to_string(),
            children: rsx! {
                input { placeholder: "Optional", style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
    }
}
```

## ステータスとエラー行

`status` はキャプションとラッパーを 4 つのインクのいずれかで塗ります。`FormFieldStatus::Default`（デフォルト）、`Error`、`Warning`、`Success` です。メッセージ行は `help_text` が設定されていれば常にそれを示し、`help_text` が未設定のときだけ `error_message` を示します（エラーのインクだけではヘルプテキストが抑制されることは決してありません）。`show_status` をデフォルト（`true`）のままにすると、`error_message` が設定されている間はその行が現れます。オフにするとインクは残したまま行が隠れます。例は `help_text: None` を渡しているので、それぞれの判定がそれを語る唯一のものになります。

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        FormField {
            label: "Password".to_string(),
            status: FormFieldStatus::Error,
            help_text: None,
            error_message: Some("Must be at least 8 characters.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "Storage path".to_string(),
            status: FormFieldStatus::Warning,
            help_text: None,
            error_message: Some("This path is on a slow volume.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "API key".to_string(),
            status: FormFieldStatus::Success,
            help_text: None,
            error_message: Some("Key verified.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
    }
}
```

## ヘルプテキストとメッセージ、そして子としての任意のコントロール

`help_text` は `error_message` より優先されます。両方が設定されていると描画されるのはヘルプ行だけです。これにより、ヘルプテキストは常設の説明を置く場所、メッセージ行は現在の判定を置く場所となり、判定に語らせたいときはヘルプテキストを空にする必要があります。子はスロットなので、フィールドにはスイッチ、チェックボックス、リストなど何でも入れられます。

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        FormField {
            label: "Display name".to_string(),
            help_text: Some("Shown to other people.".to_string()),
            error_message: Some("This line never renders while the help text is set.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "Notifications".to_string(),
            children: rsx! {
                div { style: "display:flex;gap:12px;align-items:center",
                    Checkbox { checked: true, "Email me about releases" }
                }
            },
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `FormField`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `label` | `String` | `""` | — |
| `required` | `bool` | `false` | — |
| `help_text` | `Option<String>` | `None` | — |
| `error_message` | `Option<String>` | `None` | — |
| `status` | `FormFieldStatus` | `FormFieldStatus::Default` | — |
| `show_status` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 補足

- 締めくくりの行が持つのは 1 つのメッセージで、2 つではありません。ヘルプテキストとエラーメッセージはスロットを共有し、ヘルプテキストが常に勝ちます。両方を同時に示さなければならないフィールドには、独自の 2 行目が必要です。
- `status` は見た目だけのものです。このコンポーネントのどこも子を検査したり、値が有効かを決めたりしません。
- `show_status` はメッセージ行を制御するだけです。ステータスのインクはどちらにしてもキャプションに残り、`help_text` が設定されている間はそちらが依然として勝ちます。
- メッセージ行はステータスにかかわらず常に `hk-form-field-error-msg` クラスを持ちます。警告と成功を区別するのはキャプションのインクで、行自体ではありません。
- 子は渡されたとおりに描画されます。キャプションが子にプログラム上で関連付けられることも、id が生成されることもありません。
- `class` と `style` はラッパーに載ります。

## アクセシビリティ

- キャプションは `for` のない `<label>` 要素なので、子のコントロールには結び付けられていません。子に独自の `id` と明示的な関連付けを与えるか、`aria-labelledby` を使うか、自分で名前を持つコントロールを使ってください。
- 必須マーカーは `*` のグリフで、視覚的なものです。支援技術がわかるよう、コントロール自体に `required` を設定してください。
- メッセージ行は説明としてコントロールに配線されていません。必要なときは子の `aria-describedby` で結び付けてください。
- ステータスのインクは色だけに依存しています。何が問題なのかはメッセージのテキストでも述べなければなりません。

## 関連コンポーネント

- [Input](./input.md) — 独自のキャプション、ヒント、エラー行、必須マーカーを持つ現在のテキストフィールドです。
- [NumberInput](./number-input.md) — 末尾のステップ列を持つ数値フィールドです。
