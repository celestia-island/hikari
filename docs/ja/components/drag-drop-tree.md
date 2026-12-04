---
title: DragDropTree (legacy) ドラッグ＆ドロップツリー（旧）
icon: arrow-up-down
component:
  layer: layer2
  group: trees
  order: 60
  rust: DragDropTree
---

# DragDropTree（旧）

`DragDropTree` は旧来の移行用サーフェスで、Rust クレートのマウス駆動のツリー並べ替えサーフェスです。行からなる `div.hk-drag-drop-tree`（各行は `div.hk-drag-node` で、`⋮⋮` ハンドル、タイトル、1 段深く入れ子にした子を持つ）を描画し、行をまたいだ押下と解放をドロップイベントに変えます。`packages/vue/src` には対応物はありません。Vue ライブラリの並べ替えサーフェスはフラットなドラッグ可能リストで、ツリーではありません。

再帰的なノード行である `RenderDragNode` が、押下・ゴースト・ドロップラインの住処です。ただしこれは非公開の `#[component] fn` で、公開サーフェスには含まれません。プロップ構造体 `RenderDragNodeProps` は再エクスポートされプレリュードにもありますが、関数自体はクレート内部からしか名指せないので、ホストはそれを呼ぶことも包むこともできません。

- **これはマウスのジェスチャであって、ネイティブの HTML5 ドラッグではありません。** 行はもう `draggable` を持ちません。並べ替えは `mousedown` / `mousemove` / `mouseenter` / `mouseleave` / `mouseup` に結び付いています（「ジェスチャ」参照）。ネイティブドラッグとの相互運用、ブラウザーのドラッグ画像、タッチでの並べ替えは、すべてそれとともに失われました。配線漏れではなく、文書化された帰結です。
- ツリーは **ビューと並べ替え通知** であり、データの変更者ではありません。`data` を書き換えることは決してなく、ホストが移動を適用して再描画します。
- 並べ替えのない素のツリーには [Tree](./tree.md) を、旧来のノードマークアップには [TreeNode](./tree-node.md) を使ってください。

## インポート

```rust
use hikari_components::*;          // DragDropTree, DragTreeNodeData, DragDropTreeProps, RenderDragNodeProps,
                                   // DropTarget, DropEvent, DropPosition, DragLeaveAction,
                                   // drag_press_armed, drag_leave_action, drag_commit_drop, drag_drop_moves
use hikari_components::prelude::*; // DragDropTreeProps, RenderDragNodeProps, rsx!, VNode
```

`DragDropTree` は通常の関数 `DragDropTree(DragDropTreeProps { … })` です。`rsx!` の中では `data` を除くすべてのプロップを省略できます。`draggable` と `drop_allowed` の既定は `true`、3 つのコールバックはいずれも `None` です。`DragTreeNodeData` は `#[define_props]` の構造体で、既定値はすべて空なので、`item_key` と `title` だけが必要なときは `..Default::default()` が使えます。

## ジェスチャ

並べ替えは **2 段階** のジェスチャです。行の `mousedown` は押下（`item_key`、`client_x`、`client_y`）をモジュールレベルの `thread_local` に *記録* するだけです。ドラッグはポインターが `DRAG_ARM_PX`（5px、厳密に 5 より大きい）を超えて動くまで公開されません。規則は `drag_press_armed` で、行の `mousemove` から *または* `mouseenter` から発火します。素早いフリックでは move イベントが届く前に元の行を離れてしまうからです。まさにその瞬間にだけゴーストが現れ、ドラッグ中のキーが書かれ、`allow_drag` が `(key, true)` で発火します。

別の行の `mouseenter` はその行をハイライトし（`hk-drag-node-drag-over`）、その下に `div.hk-drop-line` を描きます。`mouseleave` はハイライトを消します。`mouseup` が確定させます。行は伝播を止め、プライマリ以外のボタンを無視し、`drag_commit_drop` を呼びます。これは対象が **別の** 行であれば（`drag_drop_moves` は `from == to` を拒否するので、元の行での解放はクリックであって並べ替えではありません）、まず `allow_drop` を、次に `DropEvent` 付きの `on_drop` を発火し、いずれの場合もジェスチャを終えます。

ツリーのパディング上やツリーの外での解放は、ルートの `mouseup` / `mouseleave` によって終了します。これは Vue のドキュメントレベルの `pointerup` にコンポーネントが持てる最も近い端です。`drag_leave_action` は離脱経路の背後にある規則です。

```hikari rust
let data = vec![
    DragTreeNodeData {
        item_key: "alpha".to_string(),
        title: "Alpha".to_string(),
        node_children: vec![
            DragTreeNodeData { item_key: "beta".to_string(), title: "Beta".to_string(), ..Default::default() },
        ],
        ..Default::default()
    },
    DragTreeNodeData { item_key: "gamma".to_string(), title: "Gamma".to_string(), ..Default::default() },
];
rsx! {
    DragDropTree { data, class: String::new() }
}
```

スナップショットは静止画です。行とハンドルは描画され、ハンドラーが実行されていないのでジェスチャ状態は存在しません。

## ドロップ位置と、ドロップが実際に報告するもの

`DropPosition` には 3 つの値（`Before`、`After`、`Inside`。最初が既定）があり、`DropTarget` は `{ target_key, position }` を運びます。しかし確定の経路は、発行するどのドロップについても **`DropPosition::Inside` をハードコード** しています。この列挙の残り 2 つの値はこのコンポーネントでは決して生成されないので、ホストは `on_drop` だけから「上に挿入／下に挿入」を組み立てられません。報告される位置は常に「対象の内側」です。`allow_drop` が先に発火し（通知です。ハンドラーは unit を返すので拒否権はありません）、そのあとに `on_drop` が続きます。

`allow_drag` も同じ形です。アーム時の通知であって、許可判定ではありません。ドラッグを始めてはいけない行は、コールバックからリターンすることで拒否するのではなく、ツリーの `draggable: false` かノードの `disabled` に限ります（押下ハンドラーは何かを記録する前に両方を確認します）。

```hikari rust
let calls = EventHandler::new(|_event: DropEvent| {});
let allowed = EventHandler::new(|_target: (DropTarget, bool)| {});
let data = vec![
    DragTreeNodeData { item_key: "alpha".to_string(), title: "Alpha".to_string(), ..Default::default() },
    DragTreeNodeData { item_key: "beta".to_string(), title: "Beta".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        DragDropTree {
            data: data.clone(),
            on_drop: Some(calls.clone()),
            class: String::new(),
        }
        DragDropTree {
            data,
            draggable: false,
            drop_allowed: false,
            allow_drag: Some(EventHandler::new(|_pair: (String, bool)| {})),
            allow_drop: Some(allowed.clone()),
            on_drop: Some(calls.clone()),
            class: String::new(),
        }
    }
}
```

スナップショットは静止画で、ジェスチャを無効にした同じ行を示します。`draggable: false` では `⋮⋮` グリフがすべてのハンドルから消え（`draggable` とノードが無効でないことに依存して制御されます）、一方で行と子は描画され続けます。そのため 2 つ目のツリーは素のリストに見え、これはまさにこのフラグの狙いどおりの形です。

## 行、ハンドル、深さ

各ノードは `div.hk-drag-node`（加えて `hk-drag-node-dragging` / `-drag-over` / `-disabled`）で、`div.hk-drag-handle` → `⋮⋮` グリフ（`draggable` でかつ `disabled` でないときだけ）→ タイトルを入れた `div.hk-node-content` を含み、ドラッグ中は `div.hk-drag-ghost` も含みます。子は `div.hk-node-children` に入り、シートの `--hi-drag-indent`（24px）でインデントされます。

入れ子は `depth` で伝えられますが、それを使う可視のものはありません。シートは入れ子の `.hk-node-children` ラッパーを通してインデントし、`depth` 自体は再帰を下に流れるだけです（マークアップには書かれません）。`disabled` のノードは暗くなり、`cursor: not-allowed` を獲得し、シートの規則により `pointer-events: none` になるので、ノードだけではなくサブツリー全体がポインターの届かないところに出ます。

ツリーは平坦化されず、折りたためません。すべてのノードが無条件に子を描画するので、大きなツリーは全部描画され、折りたたむことができません。

```hikari rust
let data = vec![
    DragTreeNodeData {
        item_key: "root".to_string(),
        title: "Root".to_string(),
        node_children: vec![
            DragTreeNodeData {
                item_key: "child".to_string(),
                title: "Child".to_string(),
                node_children: vec![
                    DragTreeNodeData { item_key: "grandchild".to_string(), title: "Grandchild".to_string(), ..Default::default() },
                ],
                ..Default::default()
            },
            DragTreeNodeData { item_key: "off".to_string(), title: "Disabled".to_string(), disabled: true, ..Default::default() },
        ],
        ..Default::default()
    },
];
rsx! {
    DragDropTree { data, class: "host-drag".to_string() }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `DragDropTree`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `data` | `Vec<DragTreeNodeData>` | `[]` | — |
| `draggable` | `bool` | `true` | — |
| `drop_allowed` | `bool` | `true` | — |
| `allow_drag` | `Option<EventHandler<(String, bool)>>` | `None` | — |
| `allow_drop` | `Option<EventHandler<(DropTarget, bool)>>` | `None` | — |
| `on_drop` | `Option<EventHandler<DropEvent>>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- **サーフェス全体がポインター専用です。** 行は `div` で、`tabindex` もロールもキー割り当てもなく、「上へ移動／下へ移動」に相当するものもありません。キーボードやスクリーンリーダーの利用者は何も並べ替えられず、並べ替えが存在することすら知ることができません。
- **ツリーの意味づけがありません。** ルートの `div.hk-drag-drop-tree` に `role="tree"` はなく、行にも `role="treeitem"` も `aria-level` もありません。`aria-grabbed` / `aria-dropeffect` もありません（どちらも非推奨で、そもそもここにはありません）。入れ子は何も読み上げられません。
- **ジェスチャのライブ通知がありません。** ゴースト、ドロップライン、ハイライトはクラスだけを持つ `div` で、テキストも `aria-live` 領域もありません。そのためドロップ対象の変化は、行がフォーカス可能であったとしてもスクリーンリーダーには見えません。
- `⋮⋮` ハンドルはラベルのない `span` の中の素のテキストで、説明のない 2 つの縦方向の省略記号として読まれます。そして「この行は動く」と告げる唯一の手がかりです。
- `disabled` のノードは暗くされポインターも効かなくなりますが、状態を読み上げるものは何もなく、`hk-drag-node-disabled` クラスだけがそれを伝えます。
- このジェスチャには避けられない **ポインター専用の開始** もあります。アームには 5px を超える `mousemove` が必要で、タッチ画面は `mousemove` をまったく発生させないので、タッチ端末では並べ替えができません。

## 関連コンポーネント

- [Tree](./tree.md) — 折りたたみ・選択・キーボードカーソルを備えたサポート対象のツリー。
- [TreeNode](./tree-node.md) — 並べ替えジェスチャのない旧来のノードマークアップ。
- [VirtualTree](./virtual-tree.md) — 大きなツリー向けの旧来のフラット化ビューポート。
- `HkDraggableList` — フラットなリスト向けの Vue 並べ替えサーフェス。そのアーム距離の規則が `DRAG_ARM_PX` の手本です。
