---
title: Selection 選択
icon: check-check
component:
  layer: layer2
  group: tables-lists
  order: 170
  rust: Selection
---

# Selection

`Selection` は旧式の移行用サーフェスです。Rust クレートの選択列で、キーのリストから組み立てたチェックボックス形（またはラジオ形）の行の積み重ねです。描画される形は本物ですが、ネイティブのコントロールはそうではありません（「アクセシビリティ」を参照）。加えて、ホスト自身が持つすべての選択可能なキーのリストで駆動される「すべて選択」の行が先頭にあります。描画するのは列だけです。テーブルもヘッダーもデータの行もありません。

新しいコードがこれをテーブルの隣にマウントすべきではありません。`HkTable` は自前の選択を備えます。`selectable` が先頭のチェックボックス列とその全選択のヘッダーを自ら足し、選ばれた行は `v-model:selectedRows` で報告されます。行ではなくタイルのグリッドに対する選択は `HkSelectionGrid` / `HkSelectionWaterfall` です。

- `Selection` はこの列をセルの隣に描画する Rust ページを移行する間に使ってください。新しいテーブルでは `HkTable` の `selectable` を使ってください。
- その行ごとの兄弟は [RowSelection](./row-selection.md) です。1 行のための自前で描くチェックボックス 1 つで、`Selection` はすべての行の入力まで自分で描きます。これに頼る前に「アクセシビリティ」の入力の欠陥を読んでください。
- ラベル付きの単独のチェックボックスは `HkCheckbox`、フィルターの値のチップは [FilterChip](./filter-chip.md) です。

## インポート

```rust
use hikari_components::*;          // Selection, SelectionType
use hikari_components::prelude::*; // SelectionProps, rsx!, VNode
```

`Selection` は通常の関数 `Selection(SelectionProps { … })` です。`rsx!` の中ではすべてのフィールドを省略できます。`row_keys` と `available_keys` は空のリスト、`selection_type` は `SelectionType::Checkbox`、`fixed_column` は `false`、`class` は `""`、`on_change` は `None` がデフォルトです。ただし `total_rows` にも手書きのデフォルト `0` があり、コンポーネントはそれを決して読みません。したがって行の件数は `available_keys` だけから来ます。`SelectionProps` はプレリュードにあり、`SelectionType` はありません。enum を名指しするホストは `hikari_components` から取り（`rsx!` の中に書く enum の値はインポート不要です）。

## チェックボックスと全選択の行

外側の `<div>` は `hk-row-selection hk-selection-column` で、`fixed_column` がオンのときは `hk-selection-fixed` も付きます。内側の `<div>` が `hk-selection-column`（と `hk-selection-fixed`）を繰り返し、行を保持します。各キーは 1 つの `div.hk-selection-row` → `label.hk-selection-item` → `input.hk-selection-checkbox` になり、そのテキストがキーです。

チェックボックスの型では、キーの行の**後に**もう 1 行追加されます。`div.hk-selection-header` → `label.hk-selection-all` → テキストも独自のラベルも持たない入力です。その `checked` は「すべて選択」の信号に追随し、コンポーネントはそれを `total_rows` ではなく `available_keys` から導出します。

```hikari rust
rsx! {
    div { style: "text-align:left",
        Selection {
            total_rows: 3,
            available_keys: vec!["atlas".to_string(), "borealis".to_string(), "cascade".to_string()],
        }
    }
}
```

## ラジオ、事前選択のキー、固定の列

`selection_type: SelectionType::Radio` は入力の型を差し替え、すべての入力に共有の `name="hk-selection-radio-group"` を与えるので、ブラウザはそれらを 1 つのグループとして扱います。そして全選択の行は消えます。`row_keys` はホストの現在の選択で、チェック済みの入力を種まきし、ユーザーが押すにしたがってコンポーネントが保つ値です。`fixed_column` はクラスだけ（`hk-selection-fixed`）で、固定のバリアントに印を付けるのはシートで、配置はテーブルのものです。

`class` は外側の `<div>` のパレットのクラスの後に追加され、列の唯一のスタイルのフックです。`style` プロップはありません。

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;text-align:left",
        Selection {
            total_rows: 3,
            selection_type: SelectionType::Radio,
            available_keys: vec!["atlas".to_string(), "borealis".to_string(), "cascade".to_string()],
        }
        Selection {
            total_rows: 3,
            row_keys: vec!["atlas".to_string(), "cascade".to_string()],
            available_keys: vec!["atlas".to_string(), "borealis".to_string(), "cascade".to_string()],
            fixed_column: true,
            class: "host-selection".to_string(),
        }
    }
}
```

## 押下が行うこと

`on_change` は `EventHandler<Vec<String>>` です。押下の後に新しいキーのリストで発火します。押されたキーはすでに選ばれていれば削除され、そうでなければ追加され、ラジオではリストがそのキーだけにクリアされます。全選択の行は、すべてが選ばれていれば空のリストを、そうでなければ `available_keys` のリスト全体を書き、同じハンドラーを呼びます。

スナップショットは宣言的でハンドラーを実行しないので、例は `row_keys` が生んだ状態を示すだけです。ラジオの列の押下が**キーをリストに追加する**ことにも注意してください。見た目の「1 つだけ」は、ラジオが `name` を共有していることから来るのであって、コンポーネントが単一のキーを強制しているからではありません。

<!-- api:start -->
## API

### Rust

**プロップ** — `Selection`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `row_keys` | `Vec<String>` | `[]` | — |
| `selection_type` | `SelectionType` | `SelectionType::Checkbox` | — |
| `fixed_column` | `bool` | `false` | — |
| `total_rows` | `u32` | `0` | — |
| `available_keys` | `Vec<String>` | `[]` | — |
| `class` | `String` | `""` | — |
| `on_change` | `Option<EventHandler<Vec<String>>>` | `None` | — |

<!-- api:end -->

## アクセシビリティ

- **入力はネイティブのコントロールになることは決してありません。** ミラーは属性名を生の識別子（`r#type`）として書き、rsx がそれをそのまま出力するので、描画されるマークアップは `<input name="" r#type="checkbox" class="hk-selection-checkbox">` です。`type` 属性は決して現れず、ブラウザはその要素を普通のテキスト入力として扱います。コンポーネントを描画して検証済みで、3 つの行がそのような要素を 3 つ生みます。ソースが `"type"` というリテラルのキーを書くまでは、これらをチェックボックスやラジオと呼んではならず、本物のフォームにはホストが描くコントロールを与えてください。
- そのため、キーのテキストがクリックできるのはミラーも出力する `<label>` のラッパーを通したときだけです。クリックは依然として行の状態を切り替えますが、支援技術はチェックボックスではなく型のない入力を読み上げます。
- 全選択の入力には**アクセシブル名がまったくありません**。テキストも `aria-label` も `title` もない `label` の中に座っています。スクリーンリーダーのユーザーは何も付いていない名前のないフィールドを聞きます。意味が伝わるよう、列にテキストのある本物のヘッダーのセル（またはテーブルのキャプション）を与えてください。
- 全選択の入力に `aria-checked="mixed"` はありません。コンポーネントは「不確定」の信号を追跡しますが、DOM には決して書きません。部分選択は読み上げられないのです。
- 何にもグループのロールや名前が与えられず、行は素の `div` です。列はリストとして読み上げられず、その行の名前は 1 つずつ読まれるだけです。
- 行は `aria-selected` / `aria-current` を持ちません。列がテーブルの中にあるとき、行のセマンティクスはこのコンポーネントではなくテーブルから来ます。

## 関連コンポーネント

- `HkTable` — 選択列を内蔵する Vue のテーブル（`selectable` + `v-model:selectedRows`）。手で置いた `Selection` の置き換えです。
- [RowSelection](./row-selection.md) — 自前で描く単一行のチェックボックス。
- [Cell](./cell.md) — この列の隣に座るデータのセル。
- `HkSelectionGrid` — テーブルの行ではなくタイルに対する選択。
- [Table](./table.md) — この列が書かれた Rust のテーブルのコンポーネントページ。
