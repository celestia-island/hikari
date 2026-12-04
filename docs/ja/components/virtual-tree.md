---
title: VirtualTree (legacy) 仮想ツリー（旧）
icon: align-vertical-space-around
component:
  layer: layer2
  group: trees
  order: 50
  rust: VirtualTree
---

# 仮想ツリー（旧）

`VirtualTree` は旧来の移行用サーフェスで、Rust 専用のスクロールビューポートです。大きく、開いたままになっているツリーを対象にします。`data` ツリー全体を `(node, depth)` の対の 1 つのリストに平坦化し、スペーサーを `rows × item_height` の高さにし、スクロールウィンドウ内の行と、その上下に `overscan` 行ずつだけを描画します。各要素は `top: index × item_height` に固定され、`padding-left: depth × 24px` を持ちます。`packages/vue/src` には相当するものはありません。Vue の最も近いリスト仮想化は別のコンポーネントファミリーです。

- **折りたたみません。** すべてのノードは常に展開されます。`flatten` は無条件にすべての子へ再帰し、コンポーネントは開いている集合も、シェブロンも、`on_toggle` も持ちません。ツリーのコントロールではなく、ウィンドウイングの仕掛けです。
- 折りたたみ・選択・キーボードカーソルを備えた本物のツリーには [Tree](./tree.md) を、JSON ペイロードには [JsonTree](./json-tree.md) を、旧来のノード単位のマークアップには [TreeNode](./tree-node.md) を使ってください。

## インポート

```rust
use hikari_components::*;          // VirtualTree, VirtualTreeNodeData, VirtualScrollComponent
use hikari_components::prelude::*; // VirtualTreeProps, rsx!, VNode
```

`VirtualTree` は通常の関数 `VirtualTree(VirtualTreeProps { … })` です。データ型 `VirtualTreeNodeData` は **プレリュードにありません**。クレートルートから取ってください。`rsx!` の中では `data` を除くすべてのプロップを省略できます。`height` の既定は `"400px"`、`item_height` は `32`、`overscan` は `5`、`on_scroll` は `None` です。

## ウィンドウと、その動き方

`height` は数値ではなく CSS 文字列です。コンポーネントはそれをビューポート用にそのまま保持しつつ、`parse::<f64>()` でも解析して何行入るかを計算します（`container_height / item_height` を切り上げ）。解析できるのは **単位なし** の文字列だけなので、既定の `"400px"` は `400.0` にフォールバックし、`"60vh"` や `"24rem"` と書いたホストも黙って同じ 400px のウィンドウ高さを得ます。`"240px"` のウィンドウも依然として高さ 400px だと信じたままです。スペーサーは平坦化後の行数から決まるので、DOM に存在するのが行のウィンドウだけであっても、スクロールバーはツリー全体を反映します。

面白いのはスクロールです。位置は `use_signal(0.0)` で、それを書き込む `onscroll` ハンドラーは **`wasm32` 向けにだけ** コンパイルされます（`#[cfg(target_arch = "wasm32")]`）。プラットフォームヘルパー `get_scroll_top_by_selector(".hk-virtual-tree-viewport")` を通してスクロールオフセットを読むからです。それ以外のターゲットではハンドラーの本体が空になります。シグナルは決して動かず、ウィンドウも決して進まず、スナップショットは常に最初の `overscan` 付きウィンドウを表示します。`on_scroll` は `f64` を運び、wasm の経路でだけ発火します。

```hikari rust
let data = vec![
    VirtualTreeNodeData { id: "app".to_string(), title: "App".to_string(), disabled: false, children: vec![
        VirtualTreeNodeData { id: "app-api".to_string(), title: "API".to_string(), disabled: false, children: Vec::new() },
        VirtualTreeNodeData { id: "app-worker".to_string(), title: "Worker".to_string(), disabled: false, children: Vec::new() },
    ] },
    VirtualTreeNodeData { id: "docs".to_string(), title: "Docs".to_string(), disabled: false, children: Vec::new() },
];
rsx! {
    VirtualTree { data, height: "120px".to_string(), item_height: 32, class: String::new() }
}
```

スナップショットは静止画です。wasm のスクロールイベントがないのでウィンドウはオフセット 0 にあり、表示スロットより下の 2 行は単に組み立てられていません。

## 行、深さ、そして一致しないスタイルシート

行は `div` で、ルートと **同じ** クラス `hk-virtual-tree`（`VirtualScrollClass::VirtualTree` トークン）を持ち、加えてインラインの絶対位置とノード id を入れた `data-key` 属性を持ち、その中の `span.hk-tree-node-content` がタイトルを入れます。したがってルートと行は 1 つのクラス名を共有し、区別できるのはルートのインライン `overflow: hidden; height: …` と、ルートに `data-key` がないことだけです。深さはインラインの `padding-left` にだけ届くので、入れ子は見た目だけのものです。`disabled` は `hk-tree-node-disabled` を付加しますが、これはスタイルシートが知らないクラス名で（下記参照）、行の描画を **止めません**。行にはクリックハンドラーがまったくないので、無効なノードはその効かないクラスのほかは有効なノードと区別できません。

大きなツリーの前に置く前に知っておく価値があるのは行の検索です。表示中の各行について、コンポーネントはノードの id を平坦化リスト全体から探して（`position(|(n, _)| n.id == item.id)`）そのインデックスを復元します。可視行ごとに描画のたび O(n) の走査なので、コストはツリーとともに増えます。それはまさにこのコンポーネントが避けるべきもののはずです。

```hikari rust
let data = vec![
    VirtualTreeNodeData { id: "top".to_string(), title: "Root".to_string(), disabled: false, children: vec![
        VirtualTreeNodeData { id: "child".to_string(), title: "Child".to_string(), disabled: false, children: Vec::new() },
        VirtualTreeNodeData { id: "off".to_string(), title: "Disabled child".to_string(), disabled: true, children: Vec::new() },
    ] },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        VirtualTree { data: data.clone(), height: "160px".to_string(), item_height: 36, overscan: 5, class: String::new() }
        VirtualTree { data, height: "160px".to_string(), item_height: 36, overscan: 0, class: "host-virtual".to_string() }
    }
}
```

**シートの不一致（ソースの不具合で、スナップショットにも見えます）:** このコンポーネントが同梱するスタイルシート（`styles/components/virtual-scroll.scss`、`styles/index.scss` からインポート）は `.hk-virtual-scroll`、`.hk-virtual-scroll-item`、`.hk-virtual-scroll-content` をスタイルします。これは *別の* コンポーネントが使っていた名前であり、このコンポーネントは `hk-virtual-tree` / `hk-virtual-tree-viewport` を描画します。シートの規則は 1 つも一致せず、さらにルートの `hk-virtual-tree` クラス名がすべての行にも付きます。スペーサー、絶対配置、行の幾何はすべてインラインスタイルから来ているだけです。描画を上のシートではなく最終状態のマークアップとして扱ってください。

## 呼び出し側が想定しておくべき挙動

- **すべてのノードが見えます。** 枝を絞り込む・折りたたむ・隠す方法はありません。部分的なツリーを見せたいときは、枝刈りした `data` を渡してください。
- **ウィンドウはデータが分かる前にサイズが決まります。** `container_height` は memos の外で `height` から一度だけ計算されるので、実行時に `height` を変えても可視件数は再計算されません。
- **スクロールシグナルはターゲットで制限されています。** wasm でないホスト（サーバー描画のドキュメントスナップショットを含む）は永遠にウィンドウ 0 を描画します。このページに操作の例がないのはそのためです。ブラウザーの外では操作できるものが何もありません。
- **オフセットはウィンドウ単位ではなくノード単位です。** 可視行は平坦化リストでの絶対インデックスから描画されるので、スライスはスクロールオフセット付近から始まる **すべての** 行のウィンドウです。開始位置より上にある `overscan` 行は描画のたびに含まれ、それが狙いでもありますが、同時にウィンドウより短いツリーは全部描画されるという意味でもあります（このページのすべてのスナップショットが示しているのはそれです）。
- **ローディング状態も空状態もありません。** 空の `data` は高さ 0 のスペーサー付きのシェルを描画します。シートの `.hk-virtual-scroll-empty` / `-loading` 規則は別のクラス名向けで、決して現れません。

```hikari rust
let data = (0..12)
    .map(|index| VirtualTreeNodeData {
        id: format!("node-{index}"),
        title: format!("Row {index}"),
        disabled: false,
        children: Vec::new(),
    })
    .collect::<Vec<_>>();
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        VirtualTree { data: data.clone(), height: "96px".to_string(), item_height: 24, class: String::new() }
        VirtualTree { data, height: "96px".to_string(), item_height: 24, class: String::new() }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `VirtualTree`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `data` | `Vec<VirtualTreeNodeData>` | `[]` | — |
| `height` | `String` | `"400px".to_string()` | — |
| `item_height` | `u32` | `32` | — |
| `overscan` | `u32` | `5` | — |
| `class` | `String` | `""` | — |
| `on_scroll` | `Option<EventHandler<f64>>` | `None` | — |

<!-- api:end -->

## アクセシビリティ

- **ルートは名前付きの領域ではありません。** ルートは素の `div.hk-virtual-tree` で、`role="tree"` も `aria-label` も `aria-multiselectable` もありません。行も同様に `role="treeitem"` も `aria-level` も持ちません。スクリーンリーダーが得るのはテキストを含む一連の `div` で、入れ子はパディングでしか表されません。行がルートのクラス名を共有するので、ホスト側のセレクターでも `data-key` なしには両者を区別できません。
- **ビューポートはフォーカスして入れるスクロール領域ではありません。** スクローラーは `overflow-y: auto` の `div.hk-virtual-tree-viewport` で、`tabindex` がありません。フォーカスの停止点ではないので、ブラウザーがそう決めない限りキーボード利用者は矢印キーでスクロールできず、ウィンドウが描画していない行はアクセシビリティツリーにまったく存在しません。読み上げられる内容はポインター利用者のスクロールとともに変わります。
- **フォーカス可能な行はなく、何も選択も展開もされません。** `aria-selected` も `aria-expanded` も `aria-disabled` もどこにもなく、`disabled` は効かないクラス名で伝えられるので、無効なノードは有効なノードとまったく同じように読み上げられます。
- スペーサー（`position:absolute; height: rows × item_height; pointer-events: none`）は空の `div` です。読み手には無害ですが、ページにリストの長さを伝える唯一の要素であり、公開もされていません。
- DOM に存在するのは可視ウィンドウだけなので、**ページ内検索やスクリーンリーダーの「すべて読み上げ」が見るのはリストの一部** にすぎません。アクセシブルな大規模リストには、純粋な仮想化ではなくホスト独自のコントロール（フィルター、ページャー）が必要です。

## 関連コンポーネント

- [Tree](./tree.md) — 折りたたみ・選択・キーボードカーソルを備えたサポート対象のツリー。
- [TreeNode](./tree-node.md) — このコンポーネントが平坦化する、旧来のノードマークアップ。
- [JsonTree](./json-tree.md) — JSON ビューアー。本物の `role="tree"` ルートを持ちます。
- [DragDropTree](./drag-drop-tree.md) — 同じツリーデータの着想に基づく、旧来の並べ替えサーフェス。
