---
title: Sort ソート
icon: arrow-down-wide-narrow
component:
  layer: layer2
  group: tables-lists
  order: 190
  rust: Sort
---

# Sort

`Sort` は旧式の移行用サーフェスです。Rust クレートのソートバーで、`columns` のリストの中でソート可能な列ごとに 1 つの `<button>` を持ち、それぞれが列のタイトルと方向のグリフを表示し、さらに方向が設定されている間だけ現れる「Clear」ボタンを備えます。コントロールを描画して次のソートの状態を報告するだけで、自分では決して何もソートせず、テーブルも描画しません。

新しいコードは `HkTable` を通してソートすべきです。列のヘッダーそのものがソートのコントロールになり、テーブルか単一の列の `sortable` がそれを有効にし、ヘッダーは昇順 → 降順 → オフと巡回し、行はコンポーネントの中で並べ替えられます。

- `Sort` は、テーブルの手で描かれた Rust ページを移行する間に、その隣にバーが必要なときに使ってください。新しいテーブルでは `HkTable` の `sortable` を使ってください。
- `Sort` は列のバーで、`HkTable` のソートはヘッダーの中に生きます。2 つが 1 つのテーブルで共存することは決してありません。
- 列のバーではなくレコードに対するソートの*フィルター*は [FilterBar](./filter-bar.md)、単一のセレクターは `HkSelect` です。

## インポート

```rust
use hikari_components::*;          // Sort, SortDirection, SortConfig, ColumnDef
use hikari_components::prelude::*; // SortProps, ColumnProps, rsx!, VNode
```

`Sort` は通常の関数 `Sort(SortProps { … })` です。`rsx!` の中では `column` は `""`、`direction` は `SortDirection::None`、`columns` は空のリスト、`class` は `""`、`on_sort_change` は `None` がデフォルトです。したがって列のないバーは合法で、空の `div.hk-sort` を描画します。`SortProps` はプレリュードにあり、`SortDirection`、`SortConfig`、`ColumnDef` はありません。それらを名指しするホストは `hikari_components` から取り（`rsx!` の中に書く enum の値はインポート不要です）。

## バー

コンテナは `div.hk-sort`（8px の隙間を持つ折り返すフレックスの行）で、`class` はその後に追加されます。ボタンが付くのは `sortable` フラグがオンの列だけです。`hk-sort-button` に、その列が有効で方向が `None` でないときは `hk-sort-active` が加わります。各ボタンは `span.hk-sort-title`（列の `title`）と `span.hk-sort-indicator`（グリフ）を保持します。

```hikari rust
rsx! {
    Sort {
        columns: vec![
            ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
            ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
        ],
    }
}
```

## 方向と Clear ボタン

方向はアイコンではなく文字で示されます。何もソートされていなければ `⇅`、昇順は `↑`、降順は `↓` で、有効な列のインジケーターが矢印を得て、他の列は `⇅` を保ちます。`direction` が `None` でないときは末尾に `button.hk-sort-clear` が追加され、「Clear」のテキストと小さな十字の SVG を保持します。空の列と `SortDirection::None` を報告します。

`SortDirection::toggle` は `None → Ascending → Descending → None` と歩み、3 つのグリフを生むのは `SortDirection::icon` です。非推奨の `SortDirection::class` はソースの互換性のために存在しますが、`hk-sort-asc` / `hk-sort-desc` を返し、それを emit するコンポーネントもスタイル付けするシートもありません。

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Sort {
            columns: vec![
                ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
                ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
            ],
            column: "name".to_string(),
            direction: SortDirection::Ascending,
        }
        Sort {
            columns: vec![
                ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
                ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
            ],
            column: "qty".to_string(),
            direction: SortDirection::Descending,
            class: "host-sort".to_string(),
        }
    }
}
```

## 押下が報告するもの

`on_sort_change` は `EventHandler<SortConfig>` で、`SortConfig` は `column` と `direction` を運びます。有効な列を押すと `SortDirection::toggle` を呼び、別の列を押すと常に `SortDirection::Ascending` から始まります。Clear ボタンは空の列と `SortDirection::None` で呼びます。順序を適用し、新しい `column` / `direction` をフィードバックするのはホストです。コンポーネントは独自の状態を持たず、スナップショットはハンドラーを決して実行しません。

```hikari rust
let on_sort_change_sink = use_signal(String::new);
rsx! {
    Sort {
        columns: vec![
            ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
            ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
            ColumnDef { column_key: "note".to_string(), title: "Note".to_string(), ..Default::default() },
        ],
        column: "name".to_string(),
        direction: SortDirection::Ascending,
        on_sort_change: Some(event_handler(move |config: SortConfig| {
            on_sort_change_sink.set(config.direction.icon().to_string());
        })),
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `Sort`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `column` | `String` | `""` | — |
| `direction` | `SortDirection` | `SortDirection::None` | — |
| `columns` | `Vec<ColumnDef>` | `[]` | — |
| `class` | `String` | `""` | — |
| `on_sort_change` | `Option<EventHandler<SortConfig>>` | `None` | — |

<!-- api:end -->

## アクセシビリティ

- すべてのコントロールは本物の `<button>` なので、タブの順序に入り、Enter と Space がそれを操作し、スクリーンリーダーはそのテキストで名付けられたボタン（「Name」「Qty」「Clear」）を読み上げます。
- 方向はグリフ（`⇅` / `↑` / `↓`）が担い、スクリーンリーダーはそれを記号として読むか、飛ばすかもしれません。`aria-sort` はどこにも書かれず、有効なボタンは `aria-pressed` を得ません。グリフが見えないユーザーには、どの列がどの方向にソートされているかの読み上げがまったくありません。
- 有効な状態はインジケーターの色に使われるクラス（`hk-sort-active`）です。それ以外では非有効な列のグリフとタイトルは同一なので、2 つの状態は色と矢印だけでしか違いません。
- Clear ボタンの名前は見えているテキスト「Clear」だけで、それ以上の文脈はありません。列のバーの中では、どのソートをクリアするのかを述べていません。意味が自明でないときは、ホスト自身のテキストとともにバーの隣に置いてください。
- `sortable` と印されていない列はボタンをまったく生みません。その不在は何によっても読み上げられません。

## 関連コンポーネント

- `HkTable` — 列のヘッダーがソートのコントロールである Vue のテーブル。並べ替えはあなたの代わりに適用されます。
- [Cell](./cell.md) — バーがソートするデータのセル。
- [Selection](./selection.md) — 通常はソートされた列の隣に置かれる選択列。
- [FilterBar](./filter-bar.md) — リストを並べ替えるのではなく絞り込むもの。
- [Table](./table.md) — このバーが書かれた Rust のテーブルのコンポーネントページ。
