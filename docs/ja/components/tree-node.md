---
title: ツリーノード（旧）
icon: folder-tree
component:
  layer: layer2
  group: trees
  order: 30
  rust: TreeNode
  rust_parts: [TreeNodeArrow, TreeNodeContent, TreeNodeLabel]
---

# TreeNode（旧）

`TreeNode` は旧来の移行用サーフェスで、Rust クレートの **手組みのツリー行** です。1 回の呼び出しで `<li class="hk-tree-node">`（矢印セル、インデントされた内容行、ラベル）と、開いているあいだは自前のデータ型から組み立てた子 `TreeNode` の入れ子 `<ul class="hk-tree-node-children">` を描画します。内側の 3 ピースも独立したコンポーネントです。`TreeNodeArrow` は開閉のシェブロン、`TreeNodeContent` はインデントされたクリック可能な帯、`TreeNodeLabel` はアイコンとテキストの組です。

`packages/vue/src` には対応物はありません。最も近い Vue 側の綴りは [HkTree](./tree.md) で、同じ入れ子行の着想を、入れ子のコンポーネント呼び出しではなくデータ配列で担います。新しい Rust コードは [Tree](./tree.md) を使うべきです。このページは既存のページをビルドし続けられるようにし、4 つのピースが実際に何をするのかを文書化するために残されています。

- **`Tree` のミラーではありません。** `TreeNode` は自前のデータ型（`TreeNodeData`: `key` / `label` / `children` / `disabled`）を持ち、開閉状態を自ら所有し、選択状態・ステータスの塗り・アイコン種別・キーボード対応を持ちません。`Tree` は制御可能で Vue をミラーした置き換えです。差分は [Tree](./tree.md) を参照してください。
- 内側の 3 ピースには専用ページはありません。それらを配置するコンポーネントとともにここで文書化します。
- JSON ペイロードをツリーとして描画するのは [JsonTree](./json-tree.md)、非常に大きい平坦化した入れ子リストは [VirtualTree](./virtual-tree.md)、ポインターによる行の並べ替えは [DragDropTree](./drag-drop-tree.md) です。

## インポート

```rust
use hikari_components::*;          // TreeNode, TreeNodeData, TreeNodeArrow, TreeNodeContent, TreeNodeLabel
use hikari_components::prelude::*; // TreeNodeProps, TreeNodeArrowProps, TreeNodeContentProps, TreeNodeLabelProps, rsx!, VNode
```

どれもプロップ構造体を受け取る通常の関数です。`TreeNode(TreeNodeProps { … })`、`TreeNodeArrow(TreeNodeArrowProps { … })`、`TreeNodeContent(TreeNodeContentProps { … })`、`TreeNodeLabel(TreeNodeLabelProps { … })`。4 つのプロップ構造体はいずれもプレリュードにありますが、データ型 `TreeNodeData` は **入っていない** ので、それを組み立てるホストはクレートルートからインポートします。`TreeNodeProps` のどのフィールドにも既定値があり、例外は `node_key` と `label` だけなので、`rsx!` の中ではこの 2 つだけが必須プロップです。

## 行と、それが自ら保持する状態

`TreeNode` は `li` を描画し、`role="treeitem"`、`data-node-key`、`data-level`（常に `"0"`。下の不具合の注記を参照）を付け、さらに 3 つの ARIA 文字列を属性として書き出しますが、レンダラーはそれらをダッシュではなく **アンダースコア** で出力します。すなわち `aria_expanded`（開いているフラグ。葉の場合は `"false"`）、`aria_selected`、`aria_disabled` です。したがって支援技術はこれらを ARIA として認識しません（下の不具合の注記を参照）。さらに `node_children` を渡されたときは `hk-tree-node-parent` を、フラグに応じて `hk-tree-node-selected` / `hk-tree-node-disabled` も付けます。

**ソースの不具合が 2 つあり、スナップショットに再現されています。** 3 つの属性が **アンダースコア** で書かれています。`rsx!` の属性位置は snake_case のキーをダッシュ区切りに変換しないため、マークアップには `aria_expanded` / `aria_selected` / `aria_disabled` が載り、支援技術はそれを読めません。つまりコンポーネントはいかなる状態も読み上げません。`TreeNodeArrow` も `aria_hidden` で同じ問題を抱えていましたが、これは [#1833](https://github.com/celestia-island/hikari/pull/1833) で**修正済み**です。別件として、`data-level` は `usize` から `"data-level": level` を通して書かれるため、属性ライターがどの値でも **文字列インデックス** `"0"` として出力します。実際の深さはなおインデントに届いていますが、それは `level` が整数として `TreeNodeContent` にも渡されているからです。どちらもこのページが約束できる挙動ではありません。いずれも契約ではなく、コンポーネント側で直すべきバグとして扱ってください。

開閉フラグは **内部状態** です。`expanded` はシグナルを初期化し（`use_signal(() => props.expanded)`）、矢印と内容行がそれぞれ同じシグナルを反転させます。つまりホストは初期状態を設定できますが読み戻すことはできず、反転を通知するイベントもありません。`level` は `data-level` に書かれるだけで、インデントは内側の `TreeNodeContent` の仕事であり、`level` に 24px を掛けます。

子は `Vec<TreeNodeData>` である `node_children` から `level + 1` で組み立てられます。子の `key`、`label`、`children`、`disabled` を渡す再帰呼び出しです。ここで再帰が **引き継がない** ものに注意してください。親の `icon`、`expanded`、`selected`、`onclick` は捨てられるので、入れ子行は誰かがクリックするまで常に閉じており、親の押下ハンドラーを継承することもありません。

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

スナップショットは静止画です。`expanded: true` は開いた状態を描画し、押下ハンドラーは一度も実行されません。

## 内側の 3 ピース

`TreeNodeArrow` はシェブロンのセルです。有効なときは 14px の `Arrow`（クレート自身の矢印グリフで、開いているときは **下**、閉じているときは **右** を向く）を入れた `span.hk-tree-node-arrow`（開いているあいだは `hk-tree-node-arrow-expanded` も付く）を描画し、その span に `"aria-hidden": "true"` を設定し（[#1833](https://github.com/celestia-island/hikari/pull/1833) で修正済み）、`onclick` を呼ぶ前にイベントの伝播を止めます。したがって行のハンドラーがシェブロンの押下を受け取ることはありません。無効なときは代わりに空の `span.hk-tree-node-arrow-placeholder` を描画し、ハンドラーを一切配線しないので、無効な行にはクリックするシェブロンがありません。

`TreeNodeContent` は行の帯です。`div.hk-tree-node-content`、`padding-left: {level * 24}px`、無効なときは `hi-tree-node-disabled`（`hi-` 接頭辞はソース自身の綴りで、ここの打ち間違いではありません）、そして同じフラグで制御される `onclick` を持ちます。`TreeNodeLabel` は 2 つの span の **フラグメント** です。`span.hk-tree-node-icon`（`icon` 要素が渡されたときだけ）とテキストを持つ `span.hk-tree-node-label` からなり、自前のラッパーは寄与しません。

3 つをまとめて読むと、`TreeNode` 上のプロップの配線が説明できます。外側のノードは `TreeNodeContent` に、開閉シグナルを（親のときだけ）反転させてからホストの `onclick` を呼ぶ `onclick` を渡し、`TreeNodeArrow` には、反転させて伝播を止める自前のハンドラーを渡します。したがって無効なノードは両方を吸収してしまいます。内容行は何かを呼ぶ前に `!disabled` を確認し、矢印はプレースホルダーとして描画されます。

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

## ピースを単体で使う

内側の 3 コンポーネントは公開されており単体で組み立てられます。クレートはそれを禁止しておらず、異なる行の文法（より重いインデント、シェブロンのないラベル）を求めるホストは `TreeNodeContent` + `TreeNodeLabel` を自分で組み立てられます。その前に知っておくべきことが 2 つあります。

- `TreeNodeContent.onclick` と `TreeNodeArrow.onclick` は **省略できません**。`Option` のない `EventHandler<MouseEvent>` なので、`rsx!` の呼び出しではハンドラーを **そのまま** 渡す必要があります（`onclick: noop.clone()` であって `Some(…)` ではありません）。`TreeNode` 自身はその形で渡しています。どちらの型にも空のハンドラーを入れる手書きの `Default` があるので `..Default::default()` で埋められますし、ハンドラーの値はクローン可能なので 1 つのクロージャを複数の呼び出しに使えます（下の例はまさにそうしています）。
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

- `li` は `role="treeitem"` ですが、そのコンテナはホストのマークアップです。コンポーネント自身は `role="tree"` を出さず、子の `ul` も開いているあいだだけ `role="group"` です。`role="tree"` の祖先なしでノードを入れ子にすると、孤立した項目ロールが生まれます。最上位を包んでください（`TreeNode` にはツリーに名前を付けるものが何もないので、そのラッパーに `aria-label` を付けてください）。
- **状態属性は支援技術によって読まれません。** `aria-expanded` / `aria-selected` / `aria-disabled` は `aria_expanded` / `aria_selected` / `aria_disabled` として DOM に届き（描画済みスナップショットで確認済み）。シェブロンの `aria-hidden` は [#1833](https://github.com/celestia-island/hikari/pull/1833) で**修正済み**です。そのためスクリーンリーダーは、展開・選択・無効の状態を持たない `treeitem` を見ることになり、シェブロンのグリフはラベルのないインライン要素として公開されます。属性キーの修正はコンポーネントの変更であり、ホストの設定ではありません。
- `aria-level` はまったく書かれず、その代役の `data-level` もどの行でも `"0"` として描画されるので（上の不具合の注記を参照）、読み上げられる構造にもデータ属性にも深さは入りません。行がどこにあるかを示すのは、入れ子と 1 レベルあたり 24px のパディングだけです。
- コンポーネントは `id` を書かないため、ホストが行に対して持つ安定した手がかりは `data-node-key` だけです。同じ理由で `aria-activedescendant` 形式の配線はできません。
- **キーボードの経路は存在しません。** `li` はフォーカス可能ではなく、内容行はクリックハンドラーを持つただの `div` です。`tabindex` もキー割り当てなく、ロービングカーソルもありません。`TreeNode` のツリーはポインターでしか開けません。`Tree` はまさにこれを補います（`role="tree"`、`tabindex="0"`、`aria-activedescendant`、矢印キー）。キーボードアクセスを得るには移行するのが正道です。
- 無効状態はどこにも読み上げられず（`aria-disabled` 属性はアンダースコア化を生き延びません）、行は DOM 上はクリック可能なままです。ハンドラーはブラウザーではなくフラグを確認するのであり、`disabled` 属性もタブ順からの除外もありません（そもそもタブ順に何も入っていません）。

## 関連コンポーネント

- [Tree](./tree.md) — サポート対象の両言語ツリー。このコンポーネントの移行先です。
- [JsonTree](./json-tree.md) — JSON ペイロードを展開可能なツリーとして表示するもの。
- [VirtualTree](./virtual-tree.md) — 大規模データセット向けの旧来のフラット化ツリー。
- [DragDropTree](./drag-drop-tree.md) — ツリー行のための旧来のポインター並べ替えサーフェス。
