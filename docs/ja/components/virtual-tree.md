---
title: 仮想ツリー
icon: align-vertical-space-around
component:
  layer: layer2
  group: trees
  order: 50
  vue: HkVirtualTree
  rust: VirtualTree
---

# VirtualTree

`HkVirtualTree`（Vue）と `VirtualTree`（Rust）は、クレート境界の両側にある同じ旧式のウィンドウイングの仕掛けです。大きく、すでに展開されているツリー向けのスクロールビューポートです。どちらの半分も `data` ツリー全体を `(node, depth)` の対の 1 つのリストに平坦化し、スペーサーを `rows × item_height` に合わせ、スクロールウィンドウ内の行と、その上下に `overscan` 行ずつだけを描画します — 各行は `top: index × item_height` に固定され、`padding-left: depth × 24px` を持ちます。プロップの面は同じ 6 つのフィールド（`data`、`height`、`itemHeight` / `item_height`、`overscan`、`class`、そしてスクロールの報告：Vue の `onScroll` プロップと Rust の `on_scroll`）です。これは旧式とのパリティを保つミラーです。Rust のページと Vue のページが同じウィンドウを描けるようにするために存在し、新しいサーフェスがこれを選ぶためではありません。

- **折りたたみません。** すべてのノードは常に展開されています。flatten の走査は無条件にすべての子へ再帰し、コンポーネントは開いている集合も、シェブロンも、トグルも持ちません。ツリーのコントロールではなく、ウィンドウイングの仕掛けです。
- 折りたたみ・選択・キーボードカーソルを備えた本物のツリーには [Tree](./tree.md) を、JSON ペイロードには [JsonTree](./json-tree.md) を、旧式のノード単位のマークアップには [TreeNode](./tree-node.md) を使ってください。

## インポート

```tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // VirtualTree, VirtualTreeNodeData, VirtualScrollComponent
use hikari_components::prelude::*; // VirtualTreeProps, rsx!, VNode
```

Rust の形は通常の関数 `VirtualTree(VirtualTreeProps { … })` です。データ型 `VirtualTreeNodeData` は **プレリュードにありません**。クレートルートから取ってください。`rsx!` の中では `data` を除くすべてのプロップを省略できます。`height` の既定は `"400px"`、`item_height` は `32`、`overscan` は `5`、`on_scroll` は `None` です。Vue の形は同じフィールドを Vue のつづりで受け取り、`data` は必須です。

## ウィンドウと、その動き方

`height` は数値ではなく CSS 文字列です。どちらの半分もそれをビューポートのインラインスタイル用にそのまま保持しつつ、何行入るかを計算するために解析もします（`container_height / item_height`、切り上げ）。解析は Rust 形の `height.parse::<f64>().unwrap_or(400.0)` で、Vue の半分は**完全な `f64` 文法**をミラーします。**単位なし**の十進数（指数も可）は解析でき、`inf` / `infinity` / `nan`（大文字小文字を区別せず、符号も付けられます）も解析できます — `"NaN"` は NaN に、`"inf"` は ±Infinity に解析されます。それ以外のすべて — 既定の `"400px"`、単位を運ぶすべて（`"60vh"`、`"24rem"`）、空文字列 — は解析に失敗し、`400.0` にフォールバックします。その後の計算は Rust の `as usize` の飽和をミラーします。NaN/±Inf から出た行数は飽和するので、`"NaN"` の高さでは `overscan` のパッド行だけが見え、`"inf"` の高さではウィンドウがツリー全体に広がります。Vue の半分は同じ文法と同じ飽和を実行するので、こうした風変わりな値でも 2 つのウィンドウは同じように動きます。スペーサーは平坦化後の行数から決まるので、DOM に存在するのが行のウィンドウだけであっても、スクロールバーはツリー全体を反映します。

スクロールは、半分たちが異なる配線で同じ数に到達するところです。位置はシグナル/ref で、それを書き込むハンドラーはビューポートのスクロールイベントです。Rust のハンドラーは **`wasm32` 向けにだけ** コンパイルされます（プラットフォームヘルパー `get_scroll_top_by_selector(".hk-virtual-tree-viewport")` を通してオフセットを読むからです）。そのため他のターゲットではウィンドウは決して進みません。Vue の半分はネイティブの `scroll` イベントを結び、`scrollTop` を直接読みます。だから同じコールバック（`onScroll` / `on_scroll`、オフセットを運ぶ）はどんなブラウザーでも働き、サーバー上では単に一度も発火しません。どちらのウィンドウ計算も同じ 3 行です。`start = floor(scrollTop / item_height)`、可視件数 `ceil(window / item_height)`、そして両端に足される `overscan` 行です。

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = [
  {
    id: "app",
    title: "App",
    disabled: false,
    children: [
      { id: "app-api", title: "API", disabled: false, children: [] },
      { id: "app-worker", title: "Worker", disabled: false, children: [] },
    ],
  },
  { id: "docs", title: "Docs", disabled: false, children: [] },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="120px" itemHeight={32} />
  </div>
);
```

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

スナップショットは静止画です。スクロールがなければウィンドウはオフセット 0 にあり、表示スロットより下の行は単に組み立てられていません。

## 行、深さ、そしてついに一致するスタイルシート

行は `div` で、ルートと **同じ** クラス `hk-virtual-tree` を持ち、加えてインラインの絶対位置とノード id を入れた `data-key` 属性を持ち、その中の `span.hk-tree-node-content` がタイトルを入れます。したがってルートと行は 1 つのクラス名を共有し、区別できるのはルートのインライン `overflow: hidden; height: …` と、ルートに `data-key` がないことだけです。深さはインラインの `padding-left` にだけ届くので、入れ子は見た目だけのものです。`disabled` は `hk-tree-node-disabled` を付加しますが、行の描画を **止めません**。行にはクリックハンドラーがまったくないので、無効なノードは有効なノードと描画でしか区別できません。

大きなツリーの前に置く前に知っておく価値があるのは行の検索です。表示中の各行について、コンポーネントはノードの id を平坦化リスト全体から探してそのインデックスを復元します。可視行ごとに描画のたび O(n) の走査なので、コストはツリーとともに増えます。それはまさにこのコンポーネントが避けるべきもののはずです。重複した id は、どちらの半分でも、最初の出現のスロットに落ち合います。

**シートの歴史：** クレート自身のスタイルシート（`styles/components/virtual-scroll.scss`）は、このコンポーネントが決して出力しない `hk-virtual-scroll-*` の名前をスタイルしていました。Rust の行を無描画のままにしていた不一致です。その旧スタイルシートはミラーウェーブで引退し、Rust の半分は今やレジストリーからベンダー化されたミラーのスタイルシート（`vue-mirror/components/HkVirtualTree.scss`）を直接コンパイルします。実行時のマークアップに一致するスタイルシートがこの家族の唯一の描画源で、両半分がそこから描画します。

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = [
  {
    id: "top",
    title: "Root",
    disabled: false,
    children: [
      { id: "child", title: "Child", disabled: false, children: [] },
      { id: "off", title: "Disabled child", disabled: true, children: [] },
    ],
  },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="160px" itemHeight={36} overscan={5} />
    <HkVirtualTree data={data} height="160px" itemHeight={36} overscan={0} class="host-virtual" />
  </div>
);
```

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

## 呼び出し側が計画しておくべき挙動

- **すべてのノードが見えます。** 枝を絞り込む・折りたたむ・隠す方法はありません。部分的なツリーを見せたいときは、枝刈りした `data` を渡してください。
- **ウィンドウはデータが分かる前にサイズが決まり、高さを変えると半分が分かれます。** Rust 半分は `container_height` を一度だけ固定し（メモは `height` を二度と読みません）、実行時に `height` を変えても可視件数は再導出されません。Vue の半分は `height` をリアクティブに再解析し（`computed`）、同じ変更はウィンドウを動かします。
- **スクロールの報告は環境でゲートされます。** Rust の半分は wasm の下でのみ報告し、Vue の半分は本当のスクロールイベントのたびに報告します。静止したスナップショットはどちらもウィンドウ 0 を描画します — このページにインタラクションの例がないのはそのためです。
- **オフセットはウィンドウ単位ではなくノード単位です。** 可視行は平坦化リストでの絶対インデックスから描画されるので、スライスはスクロールオフセット付近から始まる **すべての** 行のウィンドウです。開始位置より上にある `overscan` 行は描画のたびに含まれ、ウィンドウより短いツリーは全部描画されます。
- **ローディング状態も空状態もありません。** 空の `data` は高さ 0 のスペーサー付きのシェルをどちらの半分でも描画します。

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = Array.from({ length: 12 }, (_, index) => ({
  id: `node-${index}`,
  title: `Row ${index}`,
  disabled: false,
  children: [],
}));
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="96px" itemHeight={24} />
    <HkVirtualTree data={data} height="96px" itemHeight={24} />
  </div>
);
```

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

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `data` | `Array as PropType<VirtualTreeNodeData[]>` | — | ✓ |
| `height` | `String` | `"400px"` | — |
| `itemHeight` | `Number` | `32` | — |
| `overscan` | `Number` | `5` | — |
| `class` | `String` | `""` | — |
| `onScroll` | `Function as PropType<(scrollTop: number) => void>` | `undefined` | — |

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

- **ルートは名前付きの領域ではありません。** ルートは素の `div.hk-virtual-tree` で、`role="tree"` も `aria-label` もありません。行も同様に `role="treeitem"` も `aria-level` も持ちません。スクリーンリーダーが得るのはテキストを含む一連の `div` で、入れ子はパディングでしか表されません。行がルートのクラス名を共有するので、ホスト側のセレクターでも `data-key` なしには両者を区別できません。
- **ビューポートはキーボード利用者が入れるスクロール領域ではありません。** スクローラーは `overflow-y: auto` の `div.hk-virtual-tree-viewport` で、`tabindex` がありません。フォーカスの停止点ではないので、ウィンドウが描画していない行はアクセシビリティツリーにまったく存在しません。読み上げられる内容はポインター利用者のスクロールとともに変わります。
- **フォーカス可能な行はなく、何も選択も展開もされません。** `aria-selected` も `aria-expanded` も `aria-disabled` もどこにもなく、`disabled` は効かないクラス名で伝えられるので、無効なノードは有効なノードとまったく同じように読み上げられます。
- スペーサー（`position:absolute; height: rows × item_height; pointer-events: none`）は空の `div` です。読み手には無害ですが、ページにリストの長さを伝える唯一の要素であり、公開もされていません。
- DOM に存在するのは可視ウィンドウだけなので、**ページ内検索やスクリーンリーダーの「すべて読み上げ」が見るのはリストの一部** にすぎません。アクセシブルな大規模リストには、純粋な仮想化ではなくホスト独自のコントロール（フィルター、ページャー）が必要です。

## 関連コンポーネント

- [Tree](./tree.md) — 折りたたみ・選択・キーボードカーソルを備えたサポート対象のツリー。
- [TreeNode](./tree-node.md) — このコンポーネントが平坦化する、旧式のノードマークアップ。
- [JsonTree](./json-tree.md) — JSON ビューアー。本物の `role="tree"` ルートを持ちます。
- [DragDropTree](./drag-drop-tree.md) — 同じツリーデータの着想に基づく、旧式の並べ替えサーフェス。
