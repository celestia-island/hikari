---
title: Pagination ページネーション
icon: chevrons-right
component:
  layer: layer2
  group: tables-lists
  order: 200
  rust: Pagination
  rust_parts: [PaginationButton]
---

# Pagination

`Pagination` は旧式の移行用サーフェスです。Rust クレートのページバーで、前への矢印、ページ番号（7 ページまでなら素直に並び、それを超えると省略記号のボタンを伴うウィンドウ）、次への矢印、そして任意で「x–y of n」の読み取りとページサイズのセレクターを持ちます。行を描画せず、何も取得しません。ホストが項目数を述べ、バーがどのページが求められたかを報告します。

`PaginationButton` はバーを組み立てる 1 ページ分のボタンで、それ自身のページを持ちません。このページはそれを、配置するバーとともに文書化します。矢印、数値、省略記号のいずれかを描画し、結果をバーに押下のハイライトを与えるグローで包みます。そしてこのファミリーの中で、どの綴りでも **`rsx!` から到達できない**唯一のメンバーです（下の「PaginationButton」を参照）。

新しいコードは `HkCardList` を通してページ送りすべきです。リストの面全体——行、総数、空状態、自前のページャー——を所有しており、手で描いたテーブルやリストの隣にバーをマウントする必要はありません。

- `Pagination` は、行とページャーを切り離して保つ Rust ページを移行する間に使ってください。新しいリストでは `HkCardList` を使ってください。
- バー自身のページはこのコンポーネントより先では普通のテキストです。各ページが*何を含むか*はホストの仕事です。
- ページではなくスクロール位置の読み取りは `ScrollProgressDock`、「もっと読み込む」のテールは [LoadMore](./load-more.md) です。

## インポート

```rust
use hikari_components::*;          // Pagination, PaginationButton, PaginationButtonContent
use hikari_components::prelude::*; // PaginationProps, PaginationButtonProps, rsx!, VNode
```

`Pagination` は通常の関数 `Pagination(PaginationProps { … })` です。`rsx!` の中では `current` は `1`、`page_size` は `10`、`show_size_changer` と `show_total` は `false`、`page_size_options` は `[10, 20, 50, 100]`、`class` は `""`、2 つのハンドラーは `None`、`instance_id` は `None` がデフォルトです。`total` は宣言されたデフォルトのない唯一のフィールドです（マクロが埋めます）。`PaginationProps` と `PaginationButtonProps` はどちらもプレリュードにあり、`PaginationButtonContent` はありません。enum を名指しするホストは `hikari_components` から取ります。

## ページとウィンドウ

ページ数は `total` と `page_size` から導出されます（`(total - 1) / page_size + 1` で、`0` 件は 1 ページと数えます）。7 ページまではバーが各番号を `button.hk-pagination-item` として表示し、現在のものは `hk-pagination-active` も持ちます。7 を超えると、`1`、ウィンドウが右へ動いたときのジャンプの省略記号、現在のページとその両隣、右にページが残っているときの 2 つ目の省略記号、そして最後の番号を表示します。

`current` がバーに種をまき、その後はバーが自前のページの信号を保ちます。前への矢印は 1 ページ目で `disabled`、次への矢印は最後のページで `disabled` になり、どちらも同じボタンのシェルの中の `Arrow` グリフです。各ボタン（矢印も含む）は `Glow` で包まれるので、プライマリのスポットライトが押下に追随します。

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Pagination { total: 0 }
        Pagination { total: 95 }
        Pagination { total: 95, current: 5 }
    }
}
```

## 総数、ページサイズ、省略記号

`show_total` は現在のウィンドウをテキストとして保持する `div.hk-pagination-total` を先頭に置きます。`show_size_changer` は `div.hk-pagination-size-selector` を先頭に置き、その中の `select.hk-pagination-size-select` の選択肢は `page_size_options` から来ます。サイズを変えるとページ数が再計算され、はみ出すようになったページは丸め込まれ、`on_size_change` で報告されます。

**ミラーはこれらのうち 2 つをリテラルのテキストとして表示します。** `div.hk-pagination-total` は文字列 `{_start}-{_end} of {total_items}` を描画し、各サイズの選択肢は `{size} / page` を描画します。混在した文字列は補間されずそのまま通されるので、読み手は中括弧を見ます。同じことがジャンプのポップオーバーの `Page 1 to {total_pages}` の行にも当てはまり、こちらはさらに開いた省略記号の分岐の内側にしか存在しないため、スナップショットには決して現れません。

省略記号のボタンは死んだテキストではありません。数値のフィールド、矢印のボタン、「Page 1 to n」の行を持つ小さなポップオーバーを開き、確定でジャンプします。2 つの省略記号のアンカーはインスタンスごとに 1 つのジャンプの状態を共有します。だからこそ `instance_id` があるのです。同じ（デフォルトの）id を持つ 2 つのバーは同じ 2 つの DOM の id を書き、同じレイヤーを開きます。それぞれのバーに自前の id を与えてください。

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Pagination {
            total: 250,
            current: 4,
            page_size: 20,
            show_total: true,
            show_size_changer: true,
            instance_id: Some("orders".to_string()),
        }
        Pagination {
            total: 250,
            current: 3,
            page_size: 20,
            instance_id: Some("archive".to_string()),
        }
    }
}
```

## 押下が報告するもの

`on_change` は `EventHandler<u32>` で、押下が求めたページ（矢印、番号、またはジャンプ）とともに発火します。`on_size_change` は `EventHandler<u32>` で、新しいページサイズとともに発火します。バーはまず自分の信号を進めるので、コールバックを無視するホストでもローカルのページが動くのを見ます。`current` をフィードバックするのはデータが届いたときだけですが。スナップショットは宣言的で、サンプルの印は `current` だけから来ます。

## PaginationButton（ページボタン）

`PaginationButton` はバーのコントロールが共有するボタンのシェルです。固定の 28px のインラインのボックスを持つ `div.hk-pagination-item`（`active` のときは `hk-pagination-active` も）で、`PaginationButtonContent` からの `Arrow`、`Text`、またはリテラルの「...」を保持し、`disabled` でない限り `Glow` で包まれます。その `glow_blur` / `glow_color` / `glow_intensity` がグローを調整します。

ここにマークアップの例がないのは、**`rsx!` のブロックがそれをまったく組み立てられない**からです。マクロが出力するフィールドごとの形はプロップの構造体に `Default` を必要とし、`PaginationButtonProps` は `Clone, PartialEq, Props` しか導出していないので、`PaginationButton { … }` は失敗します。このリポジトリ自身のドキュメントのワークスペースで `cargo build` に対して試した 3 つの綴りと、それぞれの報告です。

```text
PaginationButton { content: …, onclick: … }
  error[E0277]: the trait bound `hikari_components::PaginationButtonProps: std::default::Default` is not satisfied

PaginationButton { content: …, onclick: …, ..some_props }     // a struct value spread in
  error[E0560]: struct `hikari_components::PaginationButtonProps` has no field named `children`
  error[E0277]: the trait bound `…PaginationButtonProps: std::default::Default` is not satisfied

rsx! { PaginationButton(props) }                              // call syntax inside a block
  error: unexpected token
```

直接の呼び出しは `rsx!` の外で機能します。`PaginationButton(PaginationButtonProps { … })` は要素を返します。しかしフェンスは `rsx!` のルートで終わらなければならないので、ドキュメントの例では示せません。その呼び出しについて、手でコードを移行するなら知っておく価値のあることが 2 つあります。`onclick` は（このファミリーの他のハンドラーと違い `Option<…>` ではなく）素の `EventHandler<MouseEvent>` なので、`onclick: event_handler(|_event: MouseEvent| ())` と書きます。そしてバー自身はこのコンポーネントを**使いません**。`Pagination` は自前の `button.hk-pagination-item` 要素を組み立てるので、バーのコントロールが本物のボタンで、こちらのボックスが `div` なのです。

<!-- api:start -->
## API

### Rust

**プロップ** — `Pagination`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `instance_id` | `Option<String>` | `None` | Instance identity for the jump layer (ids + shared state). |
| `current` | `u32` | `1` | — |
| `total` | `u32` | `0` | — |
| `page_size` | `u32` | `10` | — |
| `show_size_changer` | `bool` | `false` | — |
| `show_total` | `bool` | `false` | — |
| `page_size_options` | `Vec<u32>` | `vec![10, 20, 50, 100]` | — |
| `class` | `String` | `""` | — |
| `on_change` | `Option<EventHandler<u32>>` | `None` | — |
| `on_size_change` | `Option<EventHandler<u32>>` | `None` | — |


**プロップ** — `PaginationButton`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `content` | `PaginationButtonContent` | `Default::default()` | — |
| `active` | `bool` | `false` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `onclick` | `EventHandler<MouseEvent>` | `Default::default()` | — |
| `glow_blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `glow_color` | `GlowColor` | `GlowColor::Primary` | — |
| `glow_intensity` | `GlowIntensity` | `GlowIntensity::Dim` | — |

<!-- api:end -->

## アクセシビリティ

- バーのページのコントロールは本物の `<button>` 要素なので、タブの順序に入り、Enter / Space がそれらを操作します。無効な矢印は本当に無効で、タブの順序から外れ、利用できないことをスクリーンリーダーに伝えます（単独の `PaginationButton` は、ホストが実際に使うなら、代わりにクリックのハンドラーを持つ `div` を出力します。ロールもタブの停止点もありません）。
- 現在のページであることを支援技術に示すものは何もありません。`hk-pagination-active` はクラスで、`aria-current="page"`（や `aria-pressed`）は書かれないので、選択されたページは他のあらゆる番号と同じように読み上げられます。
- バーにはランドマークもリストもグループのロールもなく、矢印にはアクセシブル名がありません。ボタンの唯一の中身は `aria-label` も `title` もない SVG のグリフなので、スクリーンリーダーは前へと次へについて名前のないボタンに到達します。
- 省略記号のボタンは点のアイコンを保持する `<button>` 要素で、同様に名前がありません。それらはポップオーバーを開き、その中身（数値のフィールド、送信の矢印、範囲の行）はボタンの名前の外にあります。
- サイズのセレクターはネイティブの `<select>` で、選択肢は「`<n>` / page」と綴られています。関連付けられた `<label>` がないので、コントロールは選択肢のテキスト以外の目的なしで読み上げられます。
- 総数の読み取りはラベルのない普通のテキストなので、「51-100 of 250」は総数の範囲ではなく数字の連なりとして読まれます。

## 関連コンポーネント

- `HkCardList` — 行、総数、空状態、自前のページャーを所有する Vue のリスト。ばらばらの行の隣にマウントしたバーの置き換えです。
- [LoadMore](./load-more.md) と [InfiniteTail](./infinite-tail.md) — ページ送りする代わりにリストをその場で成長させるもの。
- [Cell](./cell.md) と [Table](./table.md) — ページャーが駆動する行と、それらが書かれた Rust のテーブル。
- `ScrollProgressDock` — どのページにいるかではなく、長いリストのどこにいるか。
