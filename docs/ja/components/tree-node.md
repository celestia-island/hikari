---
title: ツリーノード
icon: folder-tree
component:
  layer: layer2
  group: trees
  order: 30
  vue: HkTreeNode
  rust: TreeNode
  rust_parts: [TreeNodeArrow, TreeNodeContent, TreeNodeLabel]
---

# TreeNode

Vue の `HkTreeNode` と Rust の `TreeNode` は、クレート境界の両側に置かれた同じ旧式のツリー行です。手組みの `<li class="hk-tree-node">` — 矢印セル、インデントされたコンテンツ帯、ラベル — に加え、開いているあいだは自前のデータ型から組み立てられた子行の入れ子 `<ul class="hk-tree-node-children">` を持ちます。prop の面はどちらの半分も同じ 10 フィールド（`nodeKey` / `node_key`、`label`、`nodeChildren` / `node_children`、`icon`、`disabled`、`expanded`、`selected`、`level`、`class`、そしてクリックの報告。Vue の `click` emit に対して Rust の `onclick`）で、開閉フラグもどちらの半分でも内部にあります — `expanded` が一度 seed し、それ以降の prop 変更は読み戻されません。これは旧式とのパリティを保つミラーです。Rust のページと Vue のページが同じ行を描けるようにするために存在し、新しいサーフェスがこれを選ぶべきだからではありません。

- 新しいサーフェスが手を伸ばすべきツリーは [Tree](./tree.md) です。`role="tree"`、折りたたみ、選択、キーボードカーソルを持つ、制御可能でデータ駆動のコンポーネントです。`TreeNode` はその機構を一切持ちません。
- ツリーとして描画される JSON ペイロードは [JsonTree](./json-tree.md)、非常に大きい平坦化した入れ子リストは [VirtualTree](./virtual-tree.md)、ポインターによる行の並べ替えは [DragDropTree](./drag-drop-tree.md) です。

## インポート

```tsx
import { HkTreeNode } from "@celestia-island/hikari";
import type { TreeNodeData } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TreeNode, TreeNodeData, TreeNodeArrow, TreeNodeContent, TreeNodeLabel
use hikari_components::prelude::*; // TreeNodeProps, TreeNodeArrowProps, TreeNodeContentProps, TreeNodeLabelProps, rsx!, VNode
```

Rust の形は 4 つの素の関数です — `TreeNode(TreeNodeProps { … })` と 3 つの内側ピースで、それぞれが自分の props 構造体を取ります。4 つの構造体はすべてプレリュードにありますが、データ型 `TreeNodeData` は入っていないので、それを組み立てるホストはクレートルートからインポートします。`TreeNodeProps` のどのフィールドにも既定値があり、`node_key` と `label` だけが例外なので、`rsx!` の中ではこの 2 つだけが必須 prop です。Vue の形は 1 つのコンポーネントで、同じフィールドを Vue のつづりで持ち、`nodeChildren` は `TreeNodeData[] | null` を取ります — `null` は Rust の `None` であり、*空配列*でも親行になります。

## 行と、それが自ら保持する状態

どちらの半分も同じスケルトンを描画します。行は `role="treeitem"`、`data-node-key`、`data-level`、そして `node_children` を渡されたときに付け加えられる `hk-tree-node-parent`、さらにフラグからの `hk-tree-node-selected` / `hk-tree-node-disabled` を持つ `li`（Vue）/ `li`（Rust）です。その中のコンテンツ帯（`div.hk-tree-node-content`）が押下を担います。親では開閉シグナルを反転させてクリックを報告し（`click` / `onclick`）、その中の矢印セルは `stop_propagation` 付きで同じシグナルを反転させるので、シェブロンの押下が行の押下になることはありません。無効な行は両方を吸収し、その矢印は空の `span.hk-tree-node-arrow-placeholder` として描画されます。

状態属性は、半分同士が今も目に見えて違うところです — Rust 半分が抱え、Vue 半分が再現しない不具合です。Rust は **snake_case** のままである `rsx!` キーを通して 3 つの属性を書くので、マークアップには `aria_expanded` / `aria_selected` / `aria_disabled` が載り、支援技術はそれを読みません。シェブロンの `aria_hidden` はかつて同じ問題を抱えましたが、[#1833](https://github.com/celestia-island/hikari/pull/1833) で**修正済み**です。今ではシェブロンは Vue 半分とまったく同じように支援技術から隠れます。`data-level` は最初から不具合の一部ではありません。属性ライターは整数経路で `usize` をそのまま**実際の**深さとして出力し、子行は `data-level="1"` を載せます — Vue 半分が `data-level` に書く実際の深さと同じです（描画スナップショットに対して確認済み）。だから深さの経路とインデントは両半分で共有されます。`data-level` と、コンテンツ帯のインライン `padding-left: level * 24px` です。Rust の 3 つのアンダースコアつづりは、そのコンポーネントで直すべきバグとして扱い、契約として扱わないでください。

開閉フラグは **内部** です。`expanded` がそれを seed し（Rust では `use_signal(|| props.expanded)`、Vue では `ref(props.expanded)`）、矢印とコンテンツ帯がそれぞれ同じセルを反転させます。つまりホストは初期状態を設定できますが読み戻すことはできず、折りたたみを報告するイベントもありません。子は `node_children` から `level + 1` で組み立てられ、再帰が運ぶのはデータフィールドだけです。親の `icon`、`expanded`、`selected`、クリック報告は捨てられるので、入れ子行は誰かがクリックするまで常に閉じています。

```hikari tsx
import { HkTreeNode } from "@celestia-island/hikari";
import type { TreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const children: TreeNodeData[] = [
  { key: "app-api", label: "API", children: null, disabled: false },
  { key: "app-worker", label: "Worker", children: null, disabled: false },
];
const tree: CSSProperties = { display: "grid", gap: "4px", maxWidth: "360px" };

export default () => (
  <ul role="tree" style={tree}>
    <HkTreeNode nodeKey="app" label="App" nodeChildren={children} expanded />
    <HkTreeNode nodeKey="docs" label="Docs" expanded />
  </ul>
);
```

```hikari rust
let children = vec![
    TreeNodeData { key: "app-api".to_string(), label: "API".to_string(), children: None, disabled: false },
    TreeNodeData { key: "app-worker".to_string(), label: "Worker".to_string(), children: None, disabled: false },
];
rsx! {
    ul { role: "tree",
        TreeNode {
            node_key: "app".to_string(),
            label: "App".to_string(),
            node_children: Some(children),
            expanded: true,
        }
        TreeNode {
            node_key: "docs".to_string(),
            label: "Docs".to_string(),
            expanded: true,
        }
    }
}
```

スナップショットは静止画です。`expanded: true` が開いた状態を描画し、押下は一度も実行されません。

## アイコン、ラベル、内側の 3 ピース

`icon` は Rust では描画済みの要素（`Option<Element>`）を、Vue ではコンポーネント（`PropType<Component>`）を取ります。どちらでもラベルの前に `span.hk-tree-node-icon` の中に着地します。`TreeNodeLabel` — ラベル半分 — は 2 つの span の **フラグメント** です。アイコンセル（アイコンが渡されたときだけ）とテキストを持つ `span.hk-tree-node-label` です。自前のラッパーは寄与せず、どちらの半分も発明しません。

`TreeNodeArrow` はシェブロンのセルです。有効なときは `span.hk-tree-node-arrow`（開いているあいだは `hk-tree-node-arrow-expanded` も）を描画し、14px のシェブロン — 開いているときは **下**、閉じているときは **右** を向きます。Vue のシートは同じグリフの回転としてそれを描きます — を入れ、span には `"aria-hidden": "true"` を設定し（このアンダースコアつづりは [#1833](https://github.com/celestia-island/hikari/pull/1833) で**修正済み**です）、反転の前に伝播を止めます。無効なときはどちらの半分もプレースホルダー span を描画し、ハンドラーを一切配線しないので、無効な行にはクリックするシェブロンがありません。`TreeNodeContent` は行の帯です。`div.hk-tree-node-content`、`padding-left: {level * 24}px`、無効なときは `hi-tree-node-disabled`（`hi-` 接頭辞はソース自身のつづりで、ここの打ち間違いではありません — Vue ミラーは帯に同じ文字通りのクラスを載せます）。

```hikari tsx
import { HkTreeNode } from "@celestia-island/hikari";
import { Package } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const tree: CSSProperties = { display: "grid", gap: "4px", maxWidth: "360px" };

export default () => (
  <ul role="tree" style={tree}>
    <HkTreeNode
      nodeKey="app"
      label="App"
      icon={Package}
      nodeChildren={[{ key: "app-api", label: "API", children: null, disabled: false }]}
      expanded
    />
    <HkTreeNode nodeKey="archive" label="Archive" icon={Package} disabled level={1} />
  </ul>
);
```

```hikari rust
let icon = rsx! { Icon { icon: MdiIcon::Package, size: 16 } };
rsx! {
    ul { role: "tree",
        TreeNode {
            node_key: "app".to_string(),
            label: "App".to_string(),
            icon: Some(icon.clone()),
            node_children: Some(vec![
                TreeNodeData { key: "app-api".to_string(), label: "API".to_string(), children: None, disabled: false },
            ]),
            expanded: true,
        }
        TreeNode {
            node_key: "archive".to_string(),
            label: "Archive".to_string(),
            icon: Some(icon),
            disabled: true,
            level: 1,
        }
    }
}
```

## ピースを単体で使う（Rust 半分）

内側の 3 コンポーネントは公開されており、Rust では単体で組み立てられます — 異なる行の文法（より重いインデント、シェブロンのないラベル）を求めるホストは `TreeNodeContent` + `TreeNodeLabel` を自分で組み立てられます。Vue ミラーはそれらをインラインで描画し、別個のピースをエクスポートしないので、これは Rust 専用の経路です。その前に知っておくべきことが 2 つあります。

- `TreeNodeContent.onclick` と `TreeNodeArrow.onclick` は **省略できません**。`Option` のない `EventHandler<MouseEvent>` なので、`rsx!` の呼び出しはハンドラーを **そのまま** 渡さなければなりません — `onclick: noop.clone()` であって `Some(…)` ではありません。どちらの型にも空のハンドラーを入れる手書きの `Default` があるので、`..Default::default()` で埋められます。
- `TreeNodeContent.children` は省略できますが、`TreeNodeLabel.label` は **必須** です。それなしで組み立てたラベル行はコンパイルできません。

結果はもう `TreeNode` ではありません。親のクラス、`data-node-key`、`data-level`、3 つの ARIA 属性はいずれも外側の `<li>` から来るので、手組みの行はそれらすべてを失い、コンポーネントが持っていたわずかな意味づけも一緒に失います。

```hikari rust
let noop = EventHandler::new(|_event: MouseEvent| {});
rsx! {
    div { style: "display:grid;gap:8px",
        TreeNodeArrow { expanded: false, onclick: noop.clone() }
        TreeNodeArrow { expanded: true, onclick: noop.clone() }
        TreeNodeArrow { disabled: true, onclick: noop.clone() }
        TreeNodeContent {
            level: 1,
            onclick: noop.clone(),
            TreeNodeLabel { label: "Node label".to_string() }
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `nodeKey` | `String` | — | ✓ |
| `label` | `String` | — | ✓ |
| `nodeChildren` | <code>Object as PropType&lt;TreeNodeData[] &#124; null&gt;</code> | `null` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `expanded` | `Boolean` | `false` | — |
| `selected` | `Boolean` | `false` | — |
| `level` | `Number` | `0` | — |
| `class` | `String` | `""` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**プロップ** — `TreeNode`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `node_key` | `String` | `""` | — |
| `label` | `String` | `""` | — |
| `node_children` | `Option<Vec<TreeNodeData>>` | `None` | — |
| `icon` | `Option<Element>` | `None` | — |
| `disabled` | `bool` | `false` | — |
| `expanded` | `bool` | `false` | — |
| `selected` | `bool` | `false` | — |
| `level` | `usize` | `0` | — |
| `class` | `String` | `""` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |


**プロップ** — `TreeNodeArrow`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `expanded` | `bool` | `false` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `String::new()` | — |
| `onclick` | `EventHandler<MouseEvent>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |


**プロップ** — `TreeNodeContent`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `level` | `usize` | `0` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `String::new()` | — |
| `onclick` | `EventHandler<MouseEvent>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |
| `children` | `Element` | `VNode::empty()` | — |


**プロップ** — `TreeNodeLabel`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `label` | `String` | `""` | — |
| `icon` | `Option<Element>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- `li` は `role="treeitem"` ですが、そのコンテナはホストのマークアップです。どちらの半分も自分の `role="tree"` は出さず、子の `ul` も開いているあいだだけ `role="group"` です。最上位は自分で包み、そのラッパーに `aria-label` を付けてください。コンポーネントにはツリーに名前を付けるものが何もないからです。
- **スクリーンリーダーが見るものは半分で違います。** Vue 半分は正しい `aria-expanded` / `aria-selected` / `aria-disabled` を書きます。Rust 半分の属性キーは `aria_expanded` / `aria_selected` / `aria_disabled` に退化するので、支援技術はその状態をまったく読みません。シェブロンの `aria_hidden` は [#1833](https://github.com/celestia-island/hikari/pull/1833) で**修正済み**で、このグリフはもう無ラベル要素として漏れません。`data-level` は**どちらの半分も**実際の深さを書きます（Rust は `usize` をそのまま出力し、入れ子の行は `data-level="1"` と読めます）。`aria-level` はどちらの半分も書きません。
- `data-node-key` はホストが行に対して持つ唯一の安定した手がかりです。どちらの半分も `id` を書かないからです。同じ理由で `aria-activedescendant` 形式の配線は不可能です。
- **どちらの半分にもキーボードの経路は存在しません。** `li` はフォーカス可能ではなく、コンテンツ帯はクリックハンドラーを持つただの `div` です。`tabindex` もキー割り当てもなく、ロービングカーソルもありません。`Tree` はまさにこれを補います（`role="tree"`、`tabindex="0"`、`aria-activedescendant`、矢印キー）。キーボードアクセスを得るには移行するのが正道です。
- 無効状態はどこにも読み上げられません。行は DOM の意味ではクリック可能なままです — ハンドラーはブラウザーではなくフラグを確認します — そして Vue のシートが帯に置く `pointer-events: none` は描画であって意味ではありません。

## 関連コンポーネント

- [Tree](./tree.md) — サポート対象の両言語ツリー。このコンポーネントの移行先です。
- [JsonTree](./json-tree.md) — JSON ペイロードを展開可能なツリーとして表示するもの。
- [VirtualTree](./virtual-tree.md) — 大規模データセット向けの旧式のフラット化ツリー。
- [DragDropTree](./drag-drop-tree.md) — ツリー行のための旧式のポインター並べ替えサーフェス。
