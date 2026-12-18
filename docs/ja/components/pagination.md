---
title: ページネーション
icon: chevrons-right
component:
  layer: layer2
  group: tables-lists
  order: 120
  vue: HkPagination
  rust: Pagination
---

# Pagination ページネーション

`HkPagination` はページ番号バーです。前へ/次への矢印、折りたたまれたページ列（先頭ページ、現在ページの周囲のウィンドウ、末尾ページ、折りたたまれた各区間の省略記号）に、合計読み取りとページサイズ選択器がオプションで付きます。ページ数を既に知っているページング済みリストが「さらに読み込む」テールを借りることをやめさせ、すべてのリストページに同一のページャー形を与えるために存在します。

- これは**制御済み**コンポーネントで、何も保持しません。`page` が入り、すべての要求は `update:page`（と `change` エミット）にそのまま出ます——クランプなし、ローカルコピーなし。値を所有するのはホストです。要求を無視するホストは自分のページを保ちます。
- `pageCount` はホスト自身の除算であり、ここで導出されることはありません。ウィンドウサイズと合計を知るプロデューサーがページ数を算出して送ります。バーは渡された値を描きます。
- リストの長さが本当に未知（フィード、伸び続けるテール）なら [LoadMore](./load-more.md) を使ってください——ページャーには権威あるページ数が必要です。

## インポート

```tsx
import { HkPagination } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Pagination, PaginationSize, pagination_page_marks
use hikari_components::prelude::*; // PaginationProps, rsx!, VNode, EventHandler
```

Rust 形式はプレーンな関数 `Pagination(PaginationProps { … })` です。`rsx!` 内では要素形式 `Pagination { … }` となり、`page` / `page_count` 以外のすべてのプロップは省略できます。Vue の `update:page` + `change` の組はそちらでは単一の `on_page_change` で、`size` 文字列は `PaginationSize` 列挙——`Small`、`Medium`（既定）、`Large` です。

## 折りたたまれたページ列

列は 1 ページ、現在ページの周囲 `siblings` 幅のウィンドウ、`pageCount` ページ、未掲載区間が折りたたまれた各所の一つの `…` 印を示します。アンカーは常に端を担います。ウィンドウ内のページが端そのものならそれがアンカーであり、同じマスは二度描かれません。`siblings` の既定は `1` で、長い列でも五つのマスと二本の矢印——一目で数えられる形を保ちます。退化した `pageCount`（`<= 1`）は先頭ページのマス一つだけを描き、省略記号はありません。

```hikari tsx
import { HkPagination } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "20px", width: "440px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => {
  const page = ref(5);
  return () => (
    <div style={frame}>
      <HkPagination page={page.value} pageCount={20} onChange={(p: number) => (page.value = p)} />
      <HkPagination page={2} pageCount={5} showTotal showSizer total={47} pageSize={10} />
      <p style={note}>A long run folds to anchors + window; a short one lists every page.</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        Pagination { page: 5, page_count: 20 }
        Pagination {
            page: 2,
            page_count: 5,
            total: Some(47),
            page_size: Some(10),
            show_total: true,
            show_sizer: true,
        }
    }
}
```

## 合計読み取りとページサイズ

`showTotal` はローカライズされた「開始–終了 / 合計」行を描き、`total` と `pageSize` の両方が必要です。どちらかが欠ければ推測の分母を印字する代わりに行ごと消えます。`showSizer` はページサイズの `<select>` を描き、選択肢は既存の既定リスト（`10 / 20 / 50 / 100`）にホスト独自のサイズを順に加えたものです。選択は `update:pageSize` + `sizeChange` を発し、`pageCount` を再計算するのは**ホスト**です（バーは除算もクランプもやり直しません）。

## ページへの配線

バーは意図を報告し、ページがデータを所有します。`page` を ref（または surface のデータモデル）に置き、`change` で再照会し、返されたウィンドウを描いてください。`disabled` はバーのすべてのコントロール——矢印、マス、選択器——を拒み、移動できないスナップショットに使います。

## アクセシビリティ

- バーは `aria-label`（「ページネーション」）付きの `<nav>` ランドマークで、スクリーンリーダーが名前を述べ、長い文書の複数のページバー間を移動できます。
- 現在のマスは `aria-current="page"` を担います。状態はラッパーではなくボタン自身が告知します。
- 矢印はローカライズされた `aria-label`（「前のページ」/「次のページ」）付きの本物のボタンで、両端で `disabled` を描きます。無効化された矢印は壊れたものとして告知されるのではなく、タブ順から外れます。
- `…` 印は `aria-hidden` の span です。折りたたまれたページは到達可能なコントロールではなく、省略記号はボタンではありません——告知すれば存在しない操作を示唆することになります。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `page` | `Number` | — | ✓ |
| `pageCount` | `Number` | — | ✓ |
| `total` | `Number` | `undefined` | — |
| `pageSize` | `Number` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `showTotal` | `Boolean` | `false` | — |
| `showSizer` | `Boolean` | `false` | — |
| `siblings` | `Number` | `1` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:page` | `number` |
| `change` | `number` |
| `update:pageSize` | `number` |
| `sizeChange` | `number` |

### Rust

**プロップ** — `Pagination`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `page` | `u32` | `0` | The current page (1-based). |
| `page_count` | `u32` | `0` | How many pages exist (the host's own division; never derived here). |
| `total` | `Option<u32>` | `None` | Full item count (renders the total read-out with `show_total`). |
| `page_size` | `Option<u32>` | `None` | Items per page (sizes the sizer and the total read-out). |
| `disabled` | `bool` | `false` | Refuses every control on the bar. |
| `size` | `PaginationSize` | `PaginationSize::Medium` | Size rung (`hk-pagination-{size}`). |
| `show_total` | `bool` | `false` | Render the "start–end of total" read-out (needs `total` + `page_size`). |
| `show_sizer` | `bool` | `false` | Render the size selector. |
| `siblings` | `u32` | `1` | Unlisted pages kept visible on each side of the current one. |
| `on_page_change` | `Option<EventHandler<u32>>` | `None` | A page was asked for (Vue: the `update:page` + `change` pair). |
| `on_size_change` | `Option<EventHandler<u32>>` | `None` | A sizer option was picked (Vue: the `update:pageSize` + `sizeChange` pair). |

<!-- api:end -->

## 関連コンポーネント
