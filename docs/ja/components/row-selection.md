---
title: RowSelection 行選択
icon: list-checks
component:
  layer: layer2
  group: tables-lists
  order: 180
  rust: RowSelection
---

# RowSelection

`RowSelection` は旧式の移行用サーフェスです。Rust クレートの 1 行分の選択コントロールで、手描きのコントロールの下にシートが隠しておくはずの入力（そのクラスには今日シートの規則がありません。「アクセシビリティ」を参照）で、ホストの `selected_keys` からチェックされ、押すと行のキーを報告します。これは選択列の行ごとの半分です。すべての行と全選択の行を描く列は [Selection](./selection.md) です。

新しいコードでは `HkTable` の `selectable` 列を使ってください。行ごとに 1 つのチェックボックスとその全選択のヘッダーを描画し、選ばれた行を `v-model:selectedRows` で報告します。行についてではなく単独のチェックボックスは `HkCheckbox` です。

- `RowSelection` は、自前の行のマークアップを描き、その先頭にコントロールが必要な Rust ページを移行する間に使ってください。新しいテーブルでは `HkTable` の `selectable` を使ってください。
- 描ける形は 2 つで、チェックのグリフを持つチェックボックスと、塗りつぶした点を持つラジオです。`selection_type` で選びます。
- すべての行を所有する列は [Selection](./selection.md) で、その隣のデータのセルは [Cell](./cell.md) です。

## インポート

```rust
use hikari_components::*;          // RowSelection, SelectionType
use hikari_components::prelude::*; // RowSelectionProps, rsx!, VNode
```

`RowSelection` は通常の関数 `RowSelection(RowSelectionProps { … })` です。`rsx!` の中では `row_key` を省略できます（空文字列）。デフォルトのない唯一のフィールドですがマクロが埋めるので、すべてのプロップに値があります。`selected_keys` は空、`selection_type` は `SelectionType::Checkbox`、`class` は `""`、`on_select` は `None` がデフォルトです。`RowSelectionProps` はプレリュードにあり、`SelectionType` はありません（名指しするときは `hikari_components` から取ってください）。

## 1 つのチェックボックス

コントロールは `div.hk-row-selection` → `label.hk-row-selection-label` → `input.hk-row-selection-input`（スタイルシートがそのクラスを覆っていればシートが隠しておくはずの入力。「アクセシビリティ」を参照）→ `span.hk-row-selection-custom` で、`row_key` が `selected_keys` にあるときスパンは `hk-row-selection-checked` を得ます。チェックされたチェックボックスはそのスパンの中にチェックの SVG を加え、チェックされていないものは空のままにします。

```hikari rust
rsx! {
    div { style: "text-align:left",
        RowSelection {
            row_key: "atlas".to_string(),
            selected_keys: vec!["atlas".to_string()],
        }
    }
}
```

## ラジオの形

`selection_type: SelectionType::Radio` は描くコントロールを点に差し替えます。チェックされたラジオはチェックの代わりに `span.hk-row-selection-radio-dot` を描画し、すべてのインスタンスが `name="hk-selection-radio-group"` を共有するので、ブラウザはそれらを排他的に保ちます。

入力の属性名は生の識別子（`r#type`）として書かれるので、モードにかかわらず `type` 属性が DOM に届くことは決してありません。見える形と共有の `name` は `selection_type` から来ますが、「type」はそれに追随しません。「アクセシビリティ」を参照してください。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:8px;text-align:left",
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "card".to_string(), selection_type: SelectionType::Radio, selected_keys: vec!["card".to_string()] }
            span { "Card" }
        }
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "list".to_string(), selection_type: SelectionType::Radio, selected_keys: vec!["card".to_string()] }
            span { "List" }
        }
    }
}
```

## 行の中、ホストのクラス

コンポーネントは行の中身を取りません。それはコントロールで、ホストが行自身のマークアップの隣に置きます（上のサンプルはフレックスの行の中でその隣に `span` を置いています）。`class` は `hk-row-selection` の後の外側の `div` に着地するので、ホストが 1 行のコントロールの見た目を変える手段になります。`style` プロップはありません。

`on_select` は `EventHandler<String>` で、入力が変わったとき `row_key` とともに発火します。コンポーネントは独自の状態を持ちません。`selected_keys` が真実のすべてなので、新しいリストを返さないホストはチェックが元の場所に留まるのを見ます。スナップショットはハンドラーを決して実行しません。

```hikari rust
let on_select_sink = use_signal(String::new);
rsx! {
    div { style: "display:flex;flex-direction:column;gap:8px;text-align:left",
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection {
                row_key: "atlas".to_string(),
                class: "host-row-selection".to_string(),
                on_select: Some(event_handler(move |key: String| {
                    on_select_sink.set(key);
                })),
            }
            span { "Atlas" }
        }
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "borealis".to_string() }
            span { "Borealis" }
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `RowSelection`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `row_key` | `String` | `""` | — |
| `selected_keys` | `Vec<String>` | `[]` | — |
| `selection_type` | `SelectionType` | `SelectionType::Checkbox` | — |
| `class` | `String` | `""` | — |
| `on_select` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->

## アクセシビリティ

- **入力はネイティブのチェックボックスではありません。** ミラーは属性を生の識別子（`r#type`）として書き、rsx がそれをそのまま出力します。マークアップは `<input checked="checked" name="" r#type="checkbox" class="hk-row-selection-input">` です。`type` 属性が DOM に届かないので、チェックボックスとして読み上げられることはありません。そしてボックスを隠すはずのクラス（`hk-row-selection-input`）にはどのシートにも規則がないので、型のない入力は見える位置にないフィールドとして描画されてしまいます。コンポーネントを描画して検証済みです。
- 描かれたボックスを押しても行は切り替わります。`<label>` が入力とスパンの両方を包んでいるからです。状態自体は正しく、露出しているロールだけが正しくありません。
- 入力には**アクセシブル名がありません**。`<label for>` もラベル内のテキストも `aria-label` もないからです。名前が空なので、行のテキストが意味を供給しなければなりません。サンプルのようにコントロールの外でです。
- 描かれたスパンは装飾（チェックのグリフか点）ですが、`aria-hidden` のない素の `<span>` で、そのように印付けるものは何もありません。
- `type` 属性がそもそも生きていないので、ラジオ形の行もラジオとして読み上げられません。「これらの中から 1 つ選ぶ」の意味が重要な場所では `HkRadioGroup` をホストしてください。`Selection` のラジオモードも同じ属性の欠落を抱えており、代わりにはなれません。
- 行に `aria-selected` も `aria-current` も書かれません。選択の状態は入力の中だけに生きます。

## 関連コンポーネント

- [Selection](./selection.md) — 全選択の行を含む、選択列の全体。
- `HkTable` — `selectable` 列がこのコントロールの内蔵の置き換えになる Vue のテーブル。
- `HkCheckbox` — 選択肢がテーブルの行ではないときの、ラベル付きの単独のチェックボックス。
- [Cell](./cell.md) — 行が対になるデータのセル。
- [Table](./table.md) — このコントロールが書かれた Rust のテーブルのコンポーネントページ。
