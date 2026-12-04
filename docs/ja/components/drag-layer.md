---
title: DragLayer (legacy) ドラッグレイヤー（旧）
icon: move
component:
  layer: layer2
  group: tables-lists
  order: 210
  rust: DragLayer
---

# DragLayer (legacy)

`DragLayer` は Rust クレートの古いドラッグの視覚化です。ビューポート全体に固定されたオーバーレイで、`is_dragging` が true の間、`(x, y)` の位置に**浮かぶプレビューのカード**を描画し、任意で中央に「Drop here」のゾーンも描画します。プレビューを満たすのが `DragItem` の形です。このページは**旧式の移行用サーフェス**を扱います。既存の Rust ページがビルドし続けられるようにするもので、新しいサーフェスでは [DraggableList](./draggable-list.md) か [DraggableGrid](./draggable-grid.md) を使ってください。これらのドラッグの状態とマーカーの契約が現在の組です。

- **Vue の対応物もミラーもありません。** `HkDragLayer` は存在せず、これはミラー以前のクレートから残った Rust 専用のコンポーネントで、Vue のバレルの中で名を共有するものは何もありません。
- **ジェスチャーを所有しません**。押下も、ヒットテストも、ドロップもです。ホストが `position` と `is_dragging` を自分で計算して渡し、レイヤーがそれを描きます。
- 現在の組はドラッグのフィードバックをソースの面の*内側*に描きます（暗くなった行、挿入の端、ファントム行）。ページが自由に浮くプレビューのカードにいまだに依存していない限り、そちらを使ってください。

## インポート

```rust
use hikari_components::*;          // DragLayer, DragItem
use hikari_components::prelude::*; // DragLayerProps, rsx!, VNode
```

`DragLayer` は通常の関数 `DragLayer(DragLayerProps { … })` です。`rsx!` の中ではすべてのプロップを省略できます。`drag_item` は `None`、`position` は `(0, 0)`、2 つの真偽値はどちらも `false`、`class` は空文字列です。

## プレビューのカードと位置

`is_dragging` が true でない限り、オーバーレイはまったく何も描画しません。コンポーネント全体が条件付きなので、ページは無条件にマウントでき、ドラッグが走っていない間は何のコストも払いません。フラグがオンのとき、`drag_item`（id、`label`、`item_type`）は 1 つのカードになります。1 行目にラベル、その下に型で、どちらも普通のテキストです。カードは `position` の組から配置され、ノードに `left: {x}px; top: {y}px` として書き込まれます。ポインターの座標を変換するのはホストで、このコンポーネントはポインターを決して読みません。

`class` はページ自身の文字列からルートのクラス一覧に追加され、パレットのドラッグレイヤーのクラスと並びます。このコンポーネントをいまだに使うページが頼っている唯一のホストのフックです。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "task-42".to_string(),
                label: "Refactor the billing adapter".to_string(),
                item_type: "Task".to_string(),
            }),
            position: (24, 24),
            is_dragging: true,
        }
    }
}
```

旧式のプレビューの静止した 1 コマです。カードは (24, 24) にあります。オーバーレイ自体はビューポートに固定され、何もの上にも描かれるので、ページだけのプレビューでも例の面の上に自然に見えます。

## ドロップゾーンのオーバーレイ

`show_drop_zones` は同じオーバーレイの中に 2 つ目のブロックを足します。全面に広がるゾーンのコンテナが破線の「Drop here」のボックスを 1 つ保持し、自前のインラインスタイルで中央に寄せられ、プライマリの色の破線の縁と淡い色をまとっています。それは**存在のヒントであって、ドロップの対象ではありません**。オーバーレイのルートは `pointer-events: none` なので、シート自身の `:hover` の規則が何を言おうとボックスはポインターに無反応であり、本物のドロップの対象が必要なホストは自分で実装して配線します。カードと同じく、`is_dragging` がオンの間だけ描画されます。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "asset-7".to_string(),
                label: "hero-banner.webp".to_string(),
                item_type: "Asset".to_string(),
            }),
            position: (160, 40),
            is_dragging: true,
            show_drop_zones: true,
        }
    }
}
```

## そこからの移行

現在の組はこのコンポーネントの 2 つの半分を逆の順序で置き換えます。**ドラッグのフィードバック**はいまやソースの面自身が描画し（行やセルの `data-dragging`、`data-placeholder` / `data-placeholder-row` の端、グリッドのファントム行、ホストがマウントするゴーストのクラス）、**位置**はもうプロップではなく、ホストが所有する計測です（`draggable_list_placeholder_for`、`draggable_grid_row_for` / `draggable_grid_col_for` はピクセルではなく中点を取ります）。

新しい組が移行するページに与えないものは、リストから切り離された自由に浮くプレビューです。ページが本当にそれを必要とするなら、ミラーされたゴーストのクラス（`hk-draggable-list-ghost` か `hk-draggable-grid-ghost`）を選ぶホストのオーバーレイが、Vue のランタイムと同じシートの規則で描画します。それがサポートされる形で、`DragLayer` は移行が進行している間だけ保ってください。

<!-- api:start -->
## API

### Rust

**プロップ** — `DragLayer`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `drag_item` | `Option<DragItem>` | `None` | — |
| `position` | `(i32, i32)` | `(0, 0)` | — |
| `is_dragging` | `bool` | `false` | — |
| `show_drop_zones` | `bool` | `false` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- オーバーレイは、重要な意味で支援技術から見えません。素の `div` とテキストからなる固定のレイヤーで、ロールもライブリージョンもフォーカスもありません。スクリーンリーダーのユーザーはそこから何も学びません。ドラッグは始まるときも読み上げられず、終わるときも読み上げられません。
- 「Drop here」のボックスは `pointer-events: none` のレイヤーの中の装飾的なテキストです。ボタンでも、フォーカス可能でも、教えられるものでもありません。有効な対象を伝えるためにそれに頼らないでください。
- カードのラベルと型のテキストは、ユーザーがレイヤーの中をナビゲートすれば DOM の順で読まれますが、通常それは起こりません。レイヤーはフォーカス可能ではないからです。
- ジェスチャーをホストが所有するので、アクセシブルな経路もホストが所有します。ドラッグの開始とドロップの結果を自前のライブリージョンで読み上げ、順序が重要ならキーボードの代替（移動のボタン、並べ替えのメニュー）を用意してください。
- 現在の組（[DraggableList](./draggable-list.md)、[DraggableGrid](./draggable-grid.md)）も同じ制限を持ちます。グリップは装飾で、並べ替えはポインター専用です。移行は面を狭めますが、それだけでキーボードの経路を解決するわけではありません。

## 関連コンポーネント

- [DraggableList](./draggable-list.md) — 面の中でのドラッグのフィードバックを備える、現在の並べ替え可能なリスト。
- [DraggableGrid](./draggable-grid.md) — 追加スロットとファントム行を備える、現在の並べ替え可能なグリッド。
- 現在の組には浮かぶプレビューがまったくありません。どちらもフィードバックをその場で描き、ホストがマウントするゴーストがこのレイヤーのカードの最も近い置き換えです。
