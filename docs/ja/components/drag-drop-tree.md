---
title: ドラッグ＆ドロップツリー
icon: arrow-up-down
component:
  layer: layer2
  group: trees
  order: 60
  vue: HkDragDropTree
  rust: DragDropTree
---

# DragDropTree

`HkDragDropTree`（Vue）と `DragDropTree`（Rust）は、クレート境界の両側にある同じ旧来のツリー並べ替えサーフェスです。行からなる `div.hk-drag-drop-tree`（各行は `div.hk-drag-node` で、`⋮⋮` ハンドル、タイトル、1 段深く入れ子にした子を持ちます）と、行をまたぐ押下と解放が 1 つの `DropEvent` に変わります。両半分は **同じマウス駆動の状態機械** を走らせます。押下は `mousedown` で記録され、5px のしきい値を越えるとアームされ、ポインターの下で行ごとにハイライトされ、解放でコミットされます。そしてどちらの半分もネイティブの HTML5 ドラッグアンドドロップは使いません。プロップの面は同じ 7 つのフィールド（`data`、`draggable`、`dropAllowed` / `drop_allowed`、`class`、そして 3 つのジェスチャーコールバック `allowDrag` / `allow_drag`、`allowDrop` / `allow_drop`、`onDrop` / `on_drop`）で、両半分はその周辺に同じ語彙（`DropTarget`、`DropEvent`、`DropPosition`、`DRAG_ARM_PX`、純粋な規則 `dragPressArmed` / `drag_press_armed`、`dragLeaveAction` / `drag_leave_action`、`dragDropMoves` / `drag_drop_moves`）をエクスポートします。

- **これはマウスのジェスチャーであって、ネイティブの HTML5 ドラッグではありません。** どちらの半分の行も `draggable` 属性を持ちません。並べ替えは `mousedown` / `mousemove` / `mouseenter` / `mouseleave` / `mouseup` に結び付いています（「ジェスチャー」を参照）。ネイティブドラッグとの相互運用、ブラウザのドラッグイメージ、タッチでの並べ替えは利用できません。Rust 半分の L88 の再結合に文書化された結果であり、ミラーが忠実に保っています。
- このツリーは **ビューと並べ替えの通知** であって、データを変更するものではありません。`data` を書き換えることは決してありません。移動を適用して再レンダリングするのはホストです。
- 並べ替えのない普通のツリーには [Tree](./tree.md) を、旧来のノードのマークアップには [TreeNode](./tree-node.md) を、同じ文法を持つフラットなリストには [HkDraggableList](./draggable-list.md) を使ってください。`DRAG_ARM_PX` が従っているのは、そちらのアーム距離の規則です。

## インポート

```tsx
import {
  HkDragDropTree,
  DRAG_ARM_PX,
  dragPressArmed,
  dragLeaveAction,
  dragDropMoves,
} from "@celestia-island/hikari";
import type {
  DragTreeNodeData,
  DropTarget,
  DropEvent,
  DropPosition,
  DragLeaveAction,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DragDropTree, DragTreeNodeData, DropTarget, DropEvent, DropPosition,
                                   // DragLeaveAction, DRAG_ARM_PX, drag_press_armed, drag_leave_action,
                                   // drag_commit_drop, drag_drop_moves
use hikari_components::prelude::*; // DragDropTreeProps, rsx!, VNode
```

Rust の形は通常の関数 `DragDropTree(DragDropTreeProps { … })` です。`rsx!` の中では `data` を除くすべてのプロップを省略できます。`draggable` と `drop_allowed` のデフォルトは `true`、3 つのコールバックのデフォルトは `None` です。`DragTreeNodeData` は `#[define_props]` の構造体で、デフォルトがすべて空なので、`item_key` と `title` しか必要としないなら `..Default::default()` が機能します。再帰的な行レンダラーは Rust 半分では非公開です（`RenderDragNode`、公開サーフェスの一部ではありません）。Vue 半分は同じように内部のクロージャで行をレンダリングするので、どちらの半分もホストに行を組ませません。

## ジェスチャー

並べ替えは **2 段階**のジェスチャーで、両半分は同じ 2 つのゲートを走らせます：

1. **アーム** — 行の上の `mousedown` は押下を*記録*するだけです（キー、`clientX`、`clientY`）。ポインターが `DRAG_ARM_PX`（5px、厳密に 5 より大きい——`dragPressArmed` / `drag_press_armed` がその規則で、`HkDraggableList` が走らせる `Math.hypot(...) <= ARM_PX` の早期リターンと同じ）を越えて動くまで、ドラッグは公開されません。アームはその行の `mousemove` **または** `mouseenter` から発火します。素早いフリックは move イベントがソースの行に届く前にその行を離れてしまうことがあるからです。ソースのキーは常に保留中の押下から来るのであって、ポインターが入った行から来るのではありません。その瞬間になって初めて、ゴーストが立ち上がり、ドラッグされるキーが書き込まれ、`allowDrag` が `(key, true)` とともに 1 回発火します——拒否権ではなく、通知です。
2. **コミット** — 押下が始まった行の上での解放は CLICK であって、並べ替えではありません（`dragDropMoves` / `drag_drop_moves` は `from == to` を拒否します。ヘッダーピッカーの並べ替え規則が適用するのと同じ拒否です）。そしてこのときジェスチャーは emit **なし**で退けられます。別の行の上での解放は `allowDrop` を発火させ、次いで `DropEvent` とともに `onDrop` を発火させ、どちらにせよジェスチャーを退けます。

行の上の `mouseenter` はその行をハイライトし（`hk-drag-node-drag-over`）、`drop_allowed` がオンのあいだ `div.hk-drop-line` をその下に描きます。`mouseleave` はハイライトを消します。コミットするのは主ボタンだけで、行は伝播を止めるので、入れ子の行が 2 つ目のドロップをコミットすることはありません。

サーフェスを離れるのは `window pointerup` の代役（`dragLeaveAction` / `drag_leave_action`）です。保留中の押下はそのまま退けられ（アームされたものは何もない）、アーム済みのドラッグは、ドラッグオーバーの対象が退出を生き延びていない限り退けられます。これが、OS のクロームの上での解放が残したゴーストを消す仕組みです。ルートの `mouseup` は、ツリーの余白に着地した解放を退けます。

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: DragTreeNodeData[] = [
  {
    itemKey: "alpha",
    title: "Alpha",
    nodeChildren: [{ itemKey: "beta", title: "Beta", nodeChildren: [], disabled: false }],
    disabled: false,
  },
  { itemKey: "gamma", title: "Gamma", nodeChildren: [], disabled: false },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={frame}>
    <HkDragDropTree
      data={data}
      onDrop={(e) => console.log(`move ${e.draggedKey} into ${e.targetKey}`)}
    />
  </div>
);
```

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

スナップショットは静止した 1 コマです。行とハンドルは描画され、ハンドラーは何も走っていないので、ジェスチャーの状態は存在しません。

## ドロップ位置と、ドロップが実際に報告するもの

`DropPosition` には 3 つの値（`Before`、`After`、`Inside`）があり、`DropTarget` は `{ targetKey, position }` / `{ target_key, position }` を運びます。しかしコミットの経路は、両半分で発行するすべてのドロップに対して **`Inside` をハードコードします**。列挙の他の 2 つの変種は決して生成されないので、ホストは `onDrop` だけから「上 / 下への挿入」を組み立てられません。報告される位置は常に「対象の内側」を言います。`allowDrop` が先に発火し（これも通知です。そのハンドラーに拒否権はありません）、次いで `onDrop` が発火します。

`allowDrag` も同じ形です。それは権限の検査ではなく、アームの時点での通知です。ドラッグを始めてはいけない行は、コールバックの戻り値ではなく、ツリーの `draggable: false` かノードの `disabled: true` で拒まれます（押下のハンドラーは何かを記録する前に両方を検査します）。`drop_allowed: false` / `dropAllowed: false` が堰にするのは **ハイライトとドロップラインだけ** です。解放はそれでもコミットします。

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData, DropEvent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: DragTreeNodeData[] = [
  { itemKey: "alpha", title: "Alpha", nodeChildren: [], disabled: false },
  { itemKey: "beta", title: "Beta", nodeChildren: [], disabled: false },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={frame}>
    <HkDragDropTree data={data} onDrop={(e: DropEvent) => console.log(e.targetKey)} />
    <HkDragDropTree data={data} draggable={false} dropAllowed={false} />
  </div>
);
```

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

`draggable: false` にすると、すべてのハンドルから `⋮⋮` の字形が消えます（`draggable` と、ノードが無効でないことに堰どめされているものです）。一方、行と子は描画を続けます。したがって 2 つ目のツリーは普通のリストに読めます。それこそがこのフラグの狙う形です。

## 行、ハンドル、深さ

各ノードは `div.hk-drag-node`（加えて `hk-drag-node-dragging` / `-drag-over` / `-disabled`）で、`div.hk-drag-handle` → `⋮⋮` の字形（`draggable` で、かつ `disabled` でないときだけ）→ タイトルの入った `div.hk-node-content` を含み、ドラッグ中はさらに `div.hk-drag-ghost` を含みます。子は `div.hk-node-children` に入り、シートの `--hi-drag-indent`（24px）で字下げされます。このクロームのために両半分が同梱するのは同じシートです。Rust 半分はベンダー化されたミラーのシートそのもの（`vue-mirror/components/HkDragDropTree.scss`。旧来の `styles/components/drag.scss` はミラーウェーブで引退しました）をコンパイルし、Vue 半分が取り込むのはまさにそれがミラーしているシートです。だからゴーストも、ドロップラインも、無効の壁も同じように描かれます。

入れ子は `depth` が運びますが、それを消費する可視のものは何もありません。シートは入れ子の `.hk-node-children` のラッパーを通じて字下げし、`depth` 自体は再帰の下へ渡されるだけです。`disabled` のノードは薄暗くなり、`cursor: not-allowed` を得て、さらにシートの規則により `pointer-events: none` となります。これはノードだけでなく、その部分木の全体をポインターの届く範囲から外します。

このツリーはフラット化も折りたたみもしません。すべてのノードは子を無条件にレンダリングするので、大きなツリーは全体が描画され、折りたためません。

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData } from "@celestia-island/hikari";

const data: DragTreeNodeData[] = [
  {
    itemKey: "root",
    title: "Root",
    nodeChildren: [
      {
        itemKey: "child",
        title: "Child",
        nodeChildren: [
          { itemKey: "grandchild", title: "Grandchild", nodeChildren: [], disabled: false },
        ],
        disabled: false,
      },
      { itemKey: "off", title: "Disabled", nodeChildren: [], disabled: true },
    ],
    disabled: false,
  },
];

export default () => <HkDragDropTree data={data} class="host-drag" />;
```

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

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `data` | `Array as PropType<DragTreeNodeData[]>` | — | ✓ |
| `draggable` | `Boolean` | `true` | — |
| `dropAllowed` | `Boolean` | `true` | — |
| `allowDrag` | `Function as PropType<(key: string, ok: boolean) => void>` | `undefined` | — |
| `allowDrop` | `Function as PropType<(target: DropTarget, ok: boolean) => void>` | `undefined` | — |
| `onDrop` | `Function as PropType<(event: DropEvent) => void>` | `undefined` | — |
| `class` | `String` | `""` | — |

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

- **サーフェスの全体が、両半分ともポインター専用です。** 行は `div` です。`tabindex` も、ロールも、キーの割り当てもなく、「上へ移動 / 下へ移動」に相当するものもありません。キーボードやスクリーンリーダーのユーザーは何も並べ替えられず、並べ替えが存在することすら知り得ません。
- **ツリーのセマンティクスがありません。** ルートの `div.hk-drag-drop-tree` に `role="tree"` はなく、行に `role="treeitem"` と `aria-level` はなく、`aria-grabbed` / `aria-dropeffect` もありません（どちらも非推奨で、そもそもここには存在しません）。入れ子は何もないものとしてアナウンスされます。
- **ジェスチャーのライブアナウンスがありません。** ゴーストもドロップラインもハイライトも、クラスのついた `div` でしかありません。テキストも `aria-live` リージョンもないので、行がフォーカス可能だったとしても、ドロップ対象の変化はスクリーンリーダーには見えません。
- `⋮⋮` のハンドルはラベルのない `span` の中の素のテキストです。説明のない 2 つの縦リーダーとして読まれ、「この行は動く」と語る唯一の手がかりです。
- `disabled` のノードは薄暗くポインターに不感ですが、その状態をアナウンスするものは何もありません。`hk-drag-node-disabled` のクラスが唯一の運び手です。
- ジェスチャーには避けられない **ポインター専用の入口** もあります。アームには 5px を越える `mousemove` が必要で、タッチスクリーンは `mousemove` をまったく出さないので、並べ替えはタッチデバイスでは使えません。タッチでの並べ替えが必要なホストには、別のサーフェスが必要です。

## 関連コンポーネント

- [Tree](./tree.md) — 折りたたみ、選択、キーボードのカーソルを備えた、サポートされているツリー。
- [TreeNode](./tree-node.md) — 並べ替えのジェスチャーのない、旧来のノードのマークアップ。
- [VirtualTree](./virtual-tree.md) — 大きなツリーのための、旧来のフラット化ビューポート。
- [HkDraggableList](./draggable-list.md) — フラットなリストのための Vue の並べ替えサーフェス。`DRAG_ARM_PX` が従っているのは、そちらのアーム距離の規則です。
