---
title: Cell セル
icon: grid-2x2
component:
  layer: layer2
  group: tables-lists
  order: 160
  rust: Cell
---

# Cell

`Cell` は旧式の移行用サーフェスです。Rust クレートの単一のテーブルセルで、ホストが渡す `ColumnDef` からクラス一覧を読み取った（`hk-cell` に列の揃えを加えた）`<td>` を出力し、行と列のインデックスを `data-*` 属性として押し、`value` を表示するか、ホストが供給するレンダラーに渡します。列ヘッダー、行、テーブル、`thead` は描画しません。それらはホストが組み立てます。

新しいコードが `Cell` でボディを組み立てるべきではありません。Vue のサーフェスはテーブル全体を所有する `HkTable` を出荷しています。`columns` 配列 1 つと `rows` 配列 1 つを受け取り、`<thead>` / `<tbody>` / `<caption>` を自分で描画し、ばらばらのセルで組んだページが発明し直さなければならないサイズ、縞、ホバー、ソート、選択、行アクション、コピーのアフォーダンスを加えます。

- すでにこの形を描画している Rust ページを移行する間だけ使ってください。新しいサーフェスでは `HkTable` を使います。そこでのセルはコンポーネントではなく、行オブジェクトの中の値です。
- `HkTable` は各ヘッダーセルに `scope="col"` も与え、列をソート可能として印を付けられます。`Cell` はその列に `sortable` のフラグを備えていますが、セル自身はソートのアフォーダンスを決して描画しません（それを描くのは別のバーである `Sort` です。[Sort](./sort.md) を参照）。
- データのセルではなく先頭の単一のチェックボックス列は [Selection](./selection.md) か [RowSelection](./row-selection.md) で、セルの上の行は [ListRow](./list-row.md) です。

## インポート

```rust
use hikari_components::*;          // Cell, create_cell_renderer, ColumnDef, ColumnAlign, CellRenderer
use hikari_components::prelude::*; // CellProps, ColumnProps, rsx!, VNode
```

`Cell` は通常の関数 `Cell(CellProps { … })` です。`rsx!` の中では `column` を除いてどのプロップも省略できます。`column` が唯一の必須のフィールドです（`ColumnDef` は `Default` を実装しているので `column: ColumnDef::default()` はコンパイルできます。ただ `data-key` が空で左揃えのセルを描画するだけです）。`CellProps` と `ColumnProps` はプレリュードにあり、`ColumnDef`、`ColumnAlign`、`CellRenderer`、`create_cell_renderer` はありません。それらを名指しするホストは、上のインポート行がそうしているように `hikari_components` から取ります。`render` のクロージャは自由関数 `create_cell_renderer` が包み、それがこの型の唯一の公開のコンストラクターです。

## 1 つのセル

クラス一覧はセルからではなく列から組み立てられます。`hk-cell`、`ColumnDef::align` による `hk-align-left` / `hk-align-center` / `hk-align-right`、続いてすべてのインスタンスの `hk-cell-hover`、続いて `editable` がオンのときの `hk-cell-editable`、最後にホストが加える `class` です。`<td>` は常に `data-row-index`、`data-col-index`（与えられなければどちらも `"0"`）、`data-key`（列の `column_key`）を運び、デフォルトの経路ではだけ `data-editable` も運びます。

```hikari rust
rsx! {
    table { style: "border-collapse:collapse",
        thead {
            tr {
                th { "Name" }
                th { "Quantity" }
                th { "State" }
            }
        }
        tbody {
            tr {
                Cell {
                    value: "Atlas".to_string(),
                    column: ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), ..Default::default() },
                    row_index: 0,
                    col_index: 0,
                }
                Cell {
                    value: "42".to_string(),
                    column: ColumnDef { column_key: "qty".to_string(), align: ColumnAlign::Right, ..Default::default() },
                    row_index: 0,
                    col_index: 1,
                }
                Cell {
                    value: "live".to_string(),
                    column: ColumnDef { column_key: "state".to_string(), align: ColumnAlign::Center, ..Default::default() },
                    row_index: 0,
                    col_index: 2,
                    editable: true,
                    class: "host-cell".to_string(),
                }
            }
        }
    }
}
```

## カスタムのレンダラー

`render` は `CellRenderer`、すなわち `Rc<dyn Fn(&str, usize, usize) -> Element>` を受け取ります。`create_cell_renderer` は、`value` と 2 つのインデックスを受け取るクロージャからそれを作ります。レンダラーがあると、コンポーネントはデフォルトの経路を実行する**前に** `td` を返すので、`data-editable` は押されず、`editable` はクラス一覧にだけ届きます。セルは依然として独自のラッパーを出力しません。クロージャが返すものは `<td>` の中に直接着地します。

レンダラーは `CellProps` の `PartialEq` の一部ではありません（比較されるのは `value`、`column`、2 つのインデックス、`class`、`editable` だけです）。そのため同じ値を持つ別のクロージャに差し替えても再レンダリングは起こりません。

```hikari rust
let status = create_cell_renderer(|value: &str, _row: usize, _col: usize| {
    let label = value.to_string();
    rsx! { span { class: "host-status", {label} } }
});
rsx! {
    table { style: "border-collapse:collapse",
        thead {
            tr {
                th { "State" }
            }
        }
        tbody {
            tr {
                Cell {
                    value: "Ready".to_string(),
                    column: ColumnDef { column_key: "state".to_string(), ..Default::default() },
                    render: Some(status.clone()),
                }
            }
        }
    }
}
```

## 形についての注記

- `ColumnDef` の `title` は `Cell` が描画**しません**。それは別のコンポーネント（`HkTable` の `<th>`、または `Column`）が置くヘッダーのテキストです。タイトルのある列で組んだセルも、依然として `value` しか表示しません。
- `width`、`min_width`、`max_width`、`fixed`、`sortable`、`filterable`、`resizable` と列自身の `class` は、`Cell` の中では誰も読みません。クラス一覧は `align` とホストの `class` だけから来ます。
- `class` は独立した区切りの空白なしにパレットのクラスの後に追加されるので、`..Default::default()` を基にした列と空の `class` では、パレットのビルダーが残す末尾の空白がそのまま残ります。マークアップ上は化粧程度で、CSS 上は無害です。

<!-- api:start -->
## API

### Rust

**プロップ** — `Cell`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `column` | `ColumnDef` | `Default::default()` | — |
| `row_index` | `usize` | `0` | — |
| `col_index` | `usize` | `0` | — |
| `class` | `String` | `""` | — |
| `render` | `Option<CellRenderer>` | `None` | — |
| `editable` | `bool` | `false` | — |

<!-- api:end -->

## アクセシビリティ

- コンポーネントは本物の `<td>` を出力するので、ホストがそれを包むあらゆるテーブルのセマンティクスを継承します。しかし `scope` もヘッダーの関連付けも `role` も書きません。`HkTable` はヘッダーごとに `<th scope="col">` を出力しますが、手で組むテーブルはヘッダーの行とその `scope` を自分で用意しなければなりません。
- `data-*` のインデックスはホストの CSS とテストのためのフックで、支援技術のためのものではありません。行と列の位置がそこから読み上げられることは決してありません。
- `editable` はクラスと（デフォルトの経路では）`data-editable` 属性だけです。`<input>` も `contenteditable` も `aria-readonly` もないので、編集可能と印されたセルも依然として普通のテキストです。編集のアフォーダンスを組むのはホストです。
- テキストがセルの本体で、カスタムのレンダラーの出力は `<td>` の中にそのまま挿入されます。したがってその名前とロールはホストの責任です。

## 関連コンポーネント

- `HkTable` — 手で組み立てたセルのボディを置き換える Vue のテーブル。列の定義、ソート、選択、行アクションを 1 つのコンポーネントに備えます。
- [Sort](./sort.md) — 1 つのセルのアフォーダンスではなく、列の集合に属するソートのバー。
- [Selection](./selection.md) と [RowSelection](./row-selection.md) — 先頭の選択列と行ごとのチェックボックス。
- [ListRow](./list-row.md) — データがグリッドではないときの、リストの行の形。
- [Table](./table.md) — このセルが書かれた Rust のテーブルのコンポーネントページ。
