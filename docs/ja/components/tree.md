---
title: ツリー
icon: list-tree
component:
  layer: layer2
  group: trees
  order: 10
  vue: HkTree
  rust: Tree
---

# Tree

`HkTree` はライブラリのネストした行のビューです。ノードの配列（`{ id, label, children }` に 4 つの描画用フィールド）を渡すと、表示中のノードごとに 1 つの `div.hk-tree-row` を描画し、開いているノードの中だけを再帰します。各行はシェブロンのトグル、任意の先頭のアイコン、ラベル——または `tag` / `tagLabel` があれば、そのラベルの隣か代わりに色調付きのチップ——です。**同じスタイルシート**（`HkTree.scss`、Rust クレートにベンダー化されドリフトを防がれている）が両方の側で出荷されるので、2 つの形は同じように描かれます。

- 中身が **JSON** のノード——型ヒント付きでオブジェクトや配列を表示し、クリックでコピーする——は [JsonTree](./json-tree.md) です。このページは一般的な行のツリーです。
- 旧式のツリーの面（[TreeNode](./tree-node.md)、[VirtualTree](./virtual-tree.md)、[DragDropTree](./drag-drop-tree.md)）は独自のデータ型を持つ別のコンポーネントで、今ではそれぞれが旧式とのパリティを保つミラーとして**両半分**に出荷されています（`HkTreeNode` / `TreeNode`、`HkVirtualTree` / `VirtualTree`、`HkDragDropTree` / `DragDropTree`）— Rust のページと Vue のページが同じ行を描けるようにするために存在し、新しいサーフェスの第一候補ではありません。
- 行の文法は [NavItem](./nav-item.md) がサイドバーのリンクに使うのと同じものです。シェブロンのセル、`data-size` の段階でサイズが決まるアイコンのセル（14/16/18px）、省略記号で切り詰めたラベルです。ただ、ナビの行はナビゲートし、ツリーの行は開きます。

## インポート

```tsx
import { HkTree, type TreeNode, type TreeSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Tree, TreeItem, TreeSize, TreeSelectionState
use hikari_components::prelude::*; // TreeProps, rsx!, VNode, Icon, MdiIcon
```

Rust の形は通常の関数 `Tree(TreeProps { … })` で、**制御された**コンポーネントです。Vue は開いた集合をローカルの `ref<Set>` に保ち、ミラーはそれを `expanded_keys` プロップとして受け取り、すべての遷移を `on_toggle` で報告します。`TreeItem`（行のデータ）と `tree_*` のヘルパーはクレートルートからのみ公開され、プレリュードには**含まれない**ので、上のインポートブロックが重要です。`rsx!` の中では `nodes` を含めてどのプロップも省略でき、空のツリーはルートだけを描画します。

## 展開と折りたたみ

Vue では開いた集合は非公開です。`expanded` は setup で作られる `ref<Set<string>>` で、シェブロンの押下がそれを反転させ、ノードのペイロードとともに `toggle` を emit します。それを読んだり種まきしたりできるプロップは `defaultExpandAll` だけで、これは**すべての親**に 1 度だけ種をまきます。その走査はマウント時と `nodes` が変わるたびに走りますが、`ensureExpanded` は集合が空でないとすぐに抜けます（`if (expanded.value.size > 0) return;`）。手で全部を折りたたむと、次の `nodes` の更新でツリー全体が再展開されます。配列をその場で変更すると、`watch` はまったく発火しません。

ミラーもその集合を保てません（`use_signal` はレンダリングのたびに新しいシグナルを確保します）。そのため `expanded_keys` が状態で、`on_toggle` は押された行の **id** を渡します。折りたたみ自体は**ネイティブ**です（W289）。展開可能なノードは `<details class="hk-tree-node" [open]>` として描画され、行全体が `<summary class="hk-tree-row">` に、子は `div.hk-tree-children` に乗るので、静的な `render_to_html()` の埋め込み（ドキュメントページを含む）はランタイムなしでキーボードも含めて折りたためます。`summary` 自身の `onclick` はネイティブのトグルと併走し、それを決して止めません。ランタイムホストはその行の `on_select` + `on_active_change` を受け、`expand_on_click` の下ではトグル（または遅延 `on_load`）のリクエストも受けて、制御されたフレームを再描画します。静的な埋め込みはハンドラーを捨ててブラウザーに折りたたませます。Vue の状態ごとのツリーとの有意な DOM の違いが 1 つあります。閉じたノードの子は**常に DOM に存在**します（閉じた `<details>` がネイティブに隠します）。これこそが静的ページを折りたためるようにするものです。Vue の `defaultExpandAll` にはプロップの対応物がありません（制御されたコンポーネントは自分に種をまけません）。`tree_expandable_keys(&nodes)` を 1 度呼び、その結果を `expanded_keys` として渡してください。Vue が走らせるのと同じ文書順の走査で、まだ何も読み込まれていない遅延の親も含みます。

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import { FileCode, FolderOpen, Package } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "280px" };

const nodes = [
  { id: "app", label: "App", icon: Package, children: [
    { id: "app-api", label: "API", icon: FileCode },
    { id: "app-worker", label: "Worker", icon: FolderOpen, children: [
      { id: "app-worker-jobs", label: "Jobs" },
    ] },
  ] },
  { id: "docs", label: "Docs", icon: FileCode },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} defaultExpandAll />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").icon(MdiIcon::Package).children(vec![
        TreeItem::new("app-api", "API").icon(MdiIcon::FileEdit),
        TreeItem::new("app-worker", "Worker").icon(MdiIcon::Layers).children(vec![
            TreeItem::new("app-worker-jobs", "Jobs"),
        ]),
    ]),
    TreeItem::new("docs", "Docs").icon(MdiIcon::FileEdit),
];
// `defaultExpandAll` equivalent: every parent, in document order.
let open = tree_expandable_keys(&nodes);
rsx! {
    Tree { nodes, expanded_keys: open }
}
```

上のスナップショットは静止したものです。Rust の形は渡された開いた状態を描画し、*ハンドラー* を何も実行しません。折りたたみがネイティブの `<details>` なので、ブラウザーでコンテナの summary を押せば開きます。静的な読者が両方を見られるよう、2 つの状態は引き続き 2 つのコマとして示されます。

## クリックの振る舞いと選択

行を押すとノードのペイロードとともに `select` を emit します。`expandOnClick` があると親も**同時に**トグルするので、同じ押下が選択と展開の両方を行います。シェブロンの押下は別で伝播を止める（行のハンドラーはそれを見ません）ので、シェブロンの押下は選択せずにトグルします。

ミラーは 2 つの名前を保ちますが、ペイロードを行の **id**（`on_select` / `on_toggle`、どちらも `EventHandler<String>`）に変え、Vue にはない選択の状態を足します。Vue は emit するだけで、何も描かず、集合も保ちません。`selected_keys` は制御されたプロップで、選ばれた行は `data-selected` と `aria-selected="true"` を報告し、親はそのサブツリーを `tree_selection_state` で `data-selection="all|partial"` に集約します。どちらのマーカーも描画には効きません。正準のシートには選択行もチェックボックスの規則もないので、行にチェックボックスのマークアップはありません。自分で状態を描くにはサブクラスを使ってください。

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "280px" };

const nodes = [
  { id: "app", label: "App", children: [
    { id: "app-api", label: "API" },
    { id: "app-worker", label: "Worker" },
  ] },
  { id: "docs", label: "Docs" },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} expandOnClick />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").children(vec![
        TreeItem::new("app-api", "API"),
        TreeItem::new("app-worker", "Worker"),
    ]),
    TreeItem::new("docs", "Docs"),
];
rsx! {
    Tree {
        nodes,
        expand_on_click: true,
        expanded_keys: vec!["app".to_string()],
        selected_keys: vec!["app-api".to_string()],
    }
}
```

## ステータス、チップ、サイズ

`status` は自由形式の描画のトークンで、行に `data-status` として着地します。シートは 6 つを知っています。`completed`（暗く、取り消し線のラベル）、`failed`（危険色のテキスト）、`in_progress` / `running`（中太）、`warning`（警告色のテキスト）、`muted`（暗く）で、それ以外の文字列は単に無効です。`tag` はラベル自体をチップに変え、`tagLabel` は素のラベルを保ってチップを前に置きます。両方が設定されていると `tagLabel` が優先します。`size` は `xs` / `sm` / `md` で、どちらの側でもデフォルトは **`sm`** です（行の高さは 22 / 28 / 34px、ラベルは 0.75 / 0.75 / 0.875rem）。

Rust 側では振る舞いではなく型が異なります。`icon` はコンポーネントではなく、Vue の `size: 13` に描く型付きの `MdiIcon`、`TreeItem` は任意の配列ではなく子の `Vec<TreeItem>` で、旧式の `TreeNodeData::disabled` フィールドはなくなりました。Vue は「非アクティブ」を `status` で表現し、それをシートが実際に描きます。

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "300px", display: "grid", gap: "16px" };

const nodes = [
  { id: "run", label: "Build", status: "running", tagLabel: "v2" },
  { id: "done", label: "Lint", status: "completed" },
  { id: "fail", label: "Tests", status: "failed" },
  { id: "note", label: "Draft", status: "muted", tag: true },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} size="sm" />
    <HkTree nodes={nodes} size="md" />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("run", "Build").status("running").tag_label("v2"),
    TreeItem::new("done", "Lint").status("completed"),
    TreeItem::new("fail", "Tests").status("failed"),
    TreeItem::new("note", "Draft").status("muted").tag(),
];
rsx! {
    div { style: "width:300px;display:grid;gap:16px",
        Tree { nodes: nodes.clone(), size: TreeSize::Sm }
        Tree { nodes, size: TreeSize::Md }
    }
}
```

## インタラクション：シェブロンと、ミラーが足すカーソル

Vue にはキーボードのサポートがまったくありません。ツリーのルートはフォーカスを取らず、行は素の `div` で、ノードを開く唯一の方法はそのシェブロンです。ミラーはフォーカス可能なルート（`role="tree"`、`tabindex="0"`、ホストの接頭辞付きの行の id を指す `aria-activedescendant`）に標準のツリーカーソルを足します。ArrowDown / ArrowUp は折り返さずに平坦化したリストを歩き、ArrowRight は閉じた親を開き、そうでなければ開いたものへ入り、ArrowLeft は開いた親を閉じ、そうでなければそこから出て、Home / End は両端へ飛び、Enter か Space は選択します。解決は `tree_keydown_action` に住み、`on_active_change` で報告されます。`id_prefix` は複数のツリーがページを共有するときに行の id を一意に保ちます。

行のクリックもアクティブな行を報告するので、カーソルはポインターに追随し、ホストが 2 つを別々に配線する必要はありません。Rust の形では、この 2 つの報告（`on_select`、続いて `on_active_change`）はコンテナ行では summary の `onclick` に、葉行では行 `div` の `onclick` に乗ります。`expand_on_click` の下では、コンテナのクリックはさらにトグル（`on_toggle`）、または何も読み込まれていない親については遅延読み込み（`on_load`）をリクエストします。

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", width: "280px" };
const logLine: CSSProperties = { fontFamily: "var(--font-mono)", fontSize: "12px" };

const nodes = [
  { id: "app", label: "App", children: [
    { id: "app-api", label: "API" },
    { id: "app-worker", label: "Worker", children: [{ id: "jobs", label: "Jobs" }] },
  ] },
  { id: "docs", label: "Docs" },
];

const log = ref("press a chevron");

export default () => (
  <div style={frame}>
    <div style={logLine}>{log.value}</div>
    <HkTree
      nodes={nodes}
      onToggle={(node: { id: string }) => { log.value = `toggle ${node.id}`; }}
      onSelect={(node: { id: string }) => { log.value = `select ${node.id}`; }}
    />
  </div>
);
```

Rust の形は宣言的なだけです（スナップショットはハンドラーを実行しません）。同じ状態には、ホストが保持していたはずのプロップを渡すことで到達します。ネイティブの `<details>` の折りたたみは、静的スナップショットがブラウザー内で*実際に* 応答する唯一のインタラクションです。それ以外（選択、アクティブ化、制御されたトグル）はすべてランタイムホストが必要です。

## 遅延読み込みと見えているリスト

遅延読み込みはミラーの拡張です。Vue は常にツリー全体を受け取ります。`.expandable()` で作られたノードはまだ何も読み込まれていない親として宣言され、親のシェブロンを描画し、その上での**展開リクエスト**が `lazy` の間 `on_load` を 1 度 emit します。唯一のフェッチのトリガーです。`loading_keys` は取得中の行を `data-loading` として印し、これは描画には効きません（シートにスピナーはありません）。コンポーネントの中で何が確保されたり記憶されたりすることはありません。ホストが `children` を満たし、キーを落とします。`tree_ancestor_path` はノードの祖先を与え、ホストがそこへの連なりを開けます。`tree_subtree_keys` はノードのサブツリー全体を与え、選択の集約がそれを消費します。

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").children(vec![
        TreeItem::new("app-api", "API"),
        TreeItem::new("app-worker", "Worker").expandable(),
    ]),
    TreeItem::new("docs", "Docs"),
];
let loaded = vec![tree_subtree_keys(&nodes[0])];
rsx! {
    div { style: "display:grid;gap:16px",
        Tree {
            nodes: nodes.clone(),
            lazy: true,
            expanded_keys: vec!["app".to_string()],
            loading_keys: loaded[0].clone(),
        }
        Tree {
            nodes,
            lazy: true,
            expanded_keys: vec!["app".to_string()],
            loading_keys: loaded[0].clone(),
            id_prefix: "second-".to_string(),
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
| `nodes` | `Array as PropType<TreeNode[]>` | `() => []` | — |
| `size` | `String as PropType<TreeSize>` | `"sm"` | — |
| `defaultExpandAll` | `Boolean` | `false` | — |
| `indent` | `Number` | `16` | — |
| `expandOnClick` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `select` | `TreeNode` |
| `toggle` | `TreeNode` |

### Rust

**プロップ** — `Tree`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreeItem>` | `[]` | The roots (Vue: `nodes`, default `[]`). |
| `size` | `TreeSize` | `TreeSize::Sm` | Size step, carried as the root's `data-size`. |
| `indent` | `u32` | `16` | Indent step in px (Vue: `indent`, default 16). |
| `expand_on_click` | `bool` | `false` | A row click also toggles a parent (Vue: `expandOnClick`). |
| `expanded_keys` | `Vec<String>` | `[]` | Controlled open ids (Vue: the local `expanded` set). |
| `selected_keys` | `Vec<String>` | `[]` | Controlled selected ids (mirror extension — Vue emits `select` only). |
| `active_key` | `Option<String>` | `None` | The keyboard cursor's row (mirror extension). |
| `lazy` | `bool` | `false` | Lazy-load shell: an expansion request on an unloaded parent emits `TreeProps::on_load`. |
| `loading_keys` | `Vec<String>` | `[]` | Rows whose children the host is fetching (`data-loading`). |
| `id_prefix` | `String` | `""` | Prefix for the row ids (`id_prefix + item.id`), so several trees on one page keep `aria-activedescendant` unique. |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | Fires with the toggled row id (Vue: the `toggle` emit, node payload). |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fires with the selected row id (Vue: the `select` emit, node payload). |
| `on_active_change` | `Option<EventHandler<String>>` | `None` | Fires with the row id the cursor moved to (mirror extension). |
| `on_load` | `Option<EventHandler<String>>` | `None` | Fires with a lazy parent's id when its children should be fetched (mirror extension). |
| `class` | `String` | `""` | Appended to `div.hk-tree`. |

<!-- api:end -->

## アクセシビリティ

- ルートは `role="tree"` と `tabindex="0"` で、独自のアクセシブル名を持ちません。`aria-label` のプロップがないので、ツリーは名前のないツリーとして読み上げられます。周囲の見出しから名付けるか、その上のホスト自身のマークアップにラベルを置いてください。
- 各行は `aria-level` を持つ `role="treeitem"` です。開いたノードの子は `div.hk-tree-children` に住み、`role="group"` で**包まれます**（ARIA ツリーの形 `treeitem > group > treeitem`）。そのため支援技術はレベルの番号と宣言されたグループの境界の両方を得ます。ガイドの線は装飾的な CSS です。
- シェブロンの `span` はどちらの形でも `aria-expanded` もラベルも持ちません。開いた状態は `data-open` 属性と回転したグリフで、視覚的なものにすぎません。**Rust ではコンテナ行はネイティブの `<summary aria-expanded>` です**。フォーカス可能で、Enter / Space で折りたため、`<details>` 要素自身のセマンティクスからアナウンスされます（静的な埋め込みではユーザーの折りたたみで `aria-expanded` 属性は再同期されません。ネイティブの disclosure のアナウンスが権威です）。さらにツリーカーソル（ArrowRight / ArrowLeft）もあります。Vue では行は素の `div` で、キーボードの経路がまったくありません。Rust のミラーはここで Vue の半分より先行しています。
- Vue ではツリーの中で何もフォーカス可能ではありません。ルートはタブの停止点を取らず、どの行もコントロールではないので、Vue のツリーはポインター専用です。ミラーのフォーカス可能なルート、`aria-activedescendant`、カーソルがアクセシブルな経路で、`aria-selected` / `data-selected` が読み上げられる唯一の選択の事実です。
- アイコンのセルはラベルのない装飾的なグリフで、ステータスの行はラベルのテキストとしてしか読み上げられません。`completed` / `failed` / `muted` は決して語にならないので、状態を声に出してもらう必要のあるホストは、ラベルか兄弟のテキストにそれを入れなければなりません。

## 関連コンポーネント

- [JsonTree](./json-tree.md) — 同じ行の文法を JSON のペイロードに適用したもの。コンテナ、型ヒント、クリックでコピーです。
- [NavItem](./nav-item.md) — サイドバーの行。ツリーのセマンティクスの代わりにリンクとアコーディオンの分岐を持ちます。
- [TreeNode](./tree-node.md) — 独自の矢印 / 中身 / ラベルの部品を持ち、両半分にミラーされている（`HkTreeNode` / `TreeNode`）旧式のノード。
- [DragDropTree](./drag-drop-tree.md) — 両半分にミラーされている（`HkDragDropTree` / `DragDropTree`）旧式の並べ替えの面。行を開くだけでなく動かさなければならないときのもの。
