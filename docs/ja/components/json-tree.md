---
title: JSON ツリー
icon: braces
component:
  layer: layer2
  group: trees
  order: 20
  vue: HkJsonTree
  rust: JsonTree
---

# JsonTree

`HkJsonTree` はインタラクティブな **JSON ビューアー**です。生の JSON 文字列（`text`）または解析済みのオブジェクト（`value`）を渡すと、そのペイロードを展開可能なツリーとして描画します。キーごとに 1 行、値は型（`null` / `boolean` / `number` / `string`）ごとに色分けされ、その脇に型ヒントが付きます。コンテナは閉じているあいだ 1 行に切り詰めて要約され、開くと `{n}` / `Array(n)` バッジにたたまれます。コンテナでない入力はまったく描画されないので、このコンポーネントにはどんなツール出力でもガードなしに渡せます。

- 汎用の入れ子行ビュー（JSON ペイロードではなく任意のラベル・アイコン・ステータスを使うもの）は [Tree](./tree.md) です。両者はトグル用シェブロンとインデントされた子という文法だけを共有し、それ以外は共有しません。
- JSON ツリーは既定で **読み取り専用** で、*テキスト選択を意図的に禁止* します（「コピー、選択、モーション」参照）。ペイロードは代わりにコピー用の操作口から取り出します。
- Vue の `editable` モード（メニュー駆動のキー／値編集）は Vue 専用です。ミラー側には編集経路がありません（「ミラーにないもの」参照）。

## インポート

```tsx
import { HkJsonTree, buildJsonTree, type HJsonNode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // JsonTree, JsonValue, JsonNode
use hikari_components::prelude::*; // JsonTreeProps, rsx!, VNode
```

Rust の形式は通常の関数 `JsonTree(JsonTreeProps { … })` です。プレリュードにあるのは `JsonTreeProps` だけで、`JsonValue` と `JsonNode`（および `json_*` パーサーヘルパー）はクレートルートから取ります。Vue のバレルはこのコンポーネントを **2 通りの綴り**（`HkJsonTree` とエイリアスの `HJsonTree`）でエクスポートし、あわせて `buildJsonTree` と `HJsonNode` 型も出しています。どちらの名前でもコンパイルできます。

## ペイロードの渡し方

Vue は `value` を先に読み、なければ `text` にフォールバックします。`text` の経路では `JSON.parse` を実行し、オブジェクトと配列だけを残すので、裸のスカラーや構文エラーは何も描画しません。`maxDepth`（既定 8）はツリーを **構築する** 深さを制限します。それより深いコンテナも描画はされますが、子を持たない状態になります。

ミラー側は `text`（内部で解析、コンテナのみ）または事前に解析した `value` を受け取り、後者が優先されます。またクレートが `serde_json` に依存していないため、独自の RFC 8259 リーダーを実装しています。このリーダーは `JSON.parse` が拒否する非厳密な綴り（`1.` や `+1`）を受け入れ、重複したオブジェクトキーはソース順で保持します（`JSON.parse` は最後の値を保持し、整数風のキーを先頭に並べ替えます）。`1e999` のようなオーバーフローはエラーにします（`JSON.parse` は `Infinity` を返します）。ネストは 128 階層で打ち切ります。

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

const payload = {
  service: "edge-proxy",
  healthy: true,
  regions: ["fra", "nrt", "iad"],
  limits: { rps: 1200, burst: 60 },
};

export default () => (
  <div style={frame}>
    <HkJsonTree value={payload} />
  </div>
);
```

```hikari rust
let text = r#"{"service":"edge-proxy","healthy":true,"regions":["fra","nrt","iad"],"limits":{"rps":1200,"burst":60}}"#;
rsx! {
    div { style: "width:360px",
        JsonTree { text: text.to_string() }
    }
}
```

## 折りたたみ — 開いている集合と、ミラー側の制御版

Vue は展開集合を **ルートとその直接のコンテナ** で初期化し、ツリーが再構築されるたび（新しいノード id）にリセットします。以降の折りたたみはすべて内部状態で、コンポーネントはそれについて何も発行しません。唯一の発行は `update:value` で、これは編集可能な経路だけが使います。

ミラー側はこの集合を `expanded` プロップとして受け取ります。`None` は Vue の初期集合を再現し（`json_initial_expanded`）、トグルはノード id とともに `on_toggle` で通知されます。id は Vue とまったく同じく再帰の後（後順）に番号付けされるので、特定のノードを事前に折りたたみたいホストは、インデックスを推測するのではなく `JsonNode.children` をたどる必要があります。**長い文字列**（72 文字超、`JSON_STR_PREVIEW_LEN`）は折りたたみ上コンテナとして扱われます。閉じているときは先頭 72 文字と `string (n)` ヒントを表示し、開くと 1 行につき 1 行を表示します。

```hikari rust
let text = r#"{"regions":["fra","nrt","iad"],"limits":{"rps":1200,"burst":60},"note":"kept short"}"#;
rsx! {
    div { style: "display:grid;gap:16px",
        JsonTree { text: text.to_string(), aria_label: Some("Open to depth 2".to_string()) }
        JsonTree { text: text.to_string(), expanded: Some(Vec::new()), aria_label: Some("All folded".to_string()) }
    }
}
```

上の 2 つのスナップショットは静止画です。Rust の形式は渡された折りたたみ状態を描画するだけで、何も実行しません。

## コピー、選択、モーション

**葉** の行を押すと、Vue ではペイロードがクリップボードにコピーされ、ミラー側では生の JSON を引数に `on_copy` が発火します（wasm ターゲットにはクリップボードがありません）。**親** の行を押すと代わりにトグルし、コピーは決して行いません。ルートの押下ハンドラーは `.s-jt-row[data-parent]` を飛ばします。`selectable` を指定するとホストは行のテキスト選択を使えるようになります。指定しない場合、シートは選択を禁止するので、トグルやコピーを意図したクリックが選択途中のペイロードを残すことはなく、選択許可済みのツリー内で始まった選択ドラッグはハンドラーを発火せずに保持されます。

ミラー側は折りたたみ状態は保ちますがモーションは保ちません。シェブロンは静的ミラーではネイティブの `open` 属性から回転します（Vue の div グループは `data-open` から回転します）が、**高さ方向の折りたたみは Vue 専用** です（JS で測るトランジションであり、tairitsu のレンダラーにはトランジション機構がありません）。さらに Vue は折りたたみトランジションに安定した場所を与えるため、どちらの状態でも各ノードを `.s-jt-group` で包みます。Vue の折りたたみはモーション低減設定とグローバルのアニメーションスイッチにも従い、その場合はアニメーションせずに即座に切り替えます。ネイティブの `<details>` の開閉はシェブロンを動かし子要素の表示を切り替えるだけです。summary のバッジや切り詰めたプレビューは最初の描画時のまま残ります（ミラー側に書き換えるコードはありません）。

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px", display: "grid", gap: "16px" };

const payload = { ids: [10, 11, 12], note: "selectable" };

export default () => (
  <div style={frame}>
    <HkJsonTree value={payload} />
    <HkJsonTree value={payload} selectable ariaLabel="Selectable payload" />
  </div>
);
```

```hikari rust
let text = r#"{"ids":[10,11,12],"note":"selectable"}"#;
rsx! {
    div { style: "width:360px;display:grid;gap:16px",
        JsonTree { text: text.to_string() }
        JsonTree { text: text.to_string(), selectable: true, aria_label: Some("Selectable payload".to_string()) }
    }
}
```

## ミラーにないもの

- **`editable` はありません。** Vue のメニュー駆動編集（API 表の `Editable`）は行ごとにコンテキストメニューを開き、行をインラインエディターに切り替え、すべてのコミットを `update:value` で返します。ミラー側にはこのプロップも `update:value` の発行もなく、外向きのシグナルは `on_toggle` と `on_copy` だけです。
- **トランジションはありません。** Rust 側では時間をかけて折りたたまれるものはなく、最終状態がそのまま描画されます。
- **`value` のコピーペイロードが異なります。** Vue は `value` を 2 スペースインデントで文字列化します（`JSON.stringify(value, null, 2)`）。ミラー側は `json_serialize` で **コンパクトに** シリアライズします。
- **描画ホストが異なります。** ルートはホストがそれを対象にしているため旧来の `s-tool-json-tree` クラスを保ち、320px の最大高さと独自のオーバーレイスクローラーで制限されます。ミラー側は同じシートをコンパイルするので、上限とスクロールバーは一致します。

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

const long = "a long value that is kept in one clipped line while the node is folded, and paged when it opens";

export default () => (
  <div style={frame}>
    <HkJsonTree value={{ label: long, count: 3 }} />
  </div>
);
```

```hikari rust
let long = "a long value that is kept in one clipped line while the node is folded, and paged when it opens";
let text = format!(r#"{{"label":"{long}","count":3}}"#);
rsx! {
    div { style: "width:360px",
        JsonTree { text }
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `value` | `null` | `undefined` | — |
| `maxDepth` | `Number` | `8` | — |
| `ariaLabel` | `String` | `""` | — |
| `selectable` | `Boolean` | `false` | — |
| `editable` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:value` | — |

### Rust

**プロップ** — `JsonTree`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | Raw JSON text, parsed internally (containers only). |
| `value` | `Option<JsonValue>` | `None` | Pre-parsed value; takes precedence over `text` (Vue: `value`). |
| `max_depth` | `usize` | `JSON_TREE_MAX_DEPTH (8)` | Child depth to build (Vue default 8). |
| `expanded` | `Option<Vec<usize>>` | `None` | Controlled expansion set; `None` uses Vue's initial set. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the tree role. |
| `selectable` | `bool` | `false` | Deliberate opt-in to row text selection (Vue `selectable`; the sheet denies selection by default). |
| `on_toggle` | `Option<EventHandler<usize>>` | `None` | A parent row was clicked (its node id). |
| `on_copy` | `Option<EventHandler<String>>` | `None` | A leaf row was clicked (the raw JSON text). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- ルートは `role="tree"` で、`ariaLabel` / `aria_label` から `aria-label` を付けます。空文字列はどちらの形式でも属性を書き出さないので、1 ページに複数のツリーがある場合は必ず名前を付けてください。
- **折りたたみ可能なグループはネイティブの `<details>/<summary>` です。** その行は `summary.s-jt-row`（葉の行は従来どおり `div.s-jt-row`）で、`role="treeitem"` と `aria-level` は依然としてなく、読み上げられる構造は「テキストを含むツリー」のままです。スクリーンリーダーはキー／値のテキストを得られ、位置と折りたたみ状態はグループ側に載ります。開閉状態は意味論に載ります：`details` の `open` 属性と回転したシェブロンで、Vue の形式では開いたグループを `data-open` で示します。ネイティブの開閉は summary のテキストを書き換えません。表示されるバッジやプレビューは描画時の状態のままです。
- **折りたたみ可能なグループはキーボードに最初から対応しています。** コンテナと長い文字列のグループは `summary.s-jt-row` で、ブラウザが Tab フォーカスと Enter/Space による折りたたみをネイティブに提供します。葉の行のコピーはポインター専用のまま、ツリー自体に `tabindex` もロービングカーソルもないので、行ごとのカーソルアクセスが必要なホストは自前のコントロールから `expanded` を駆動してください。
- コピーの操作口は葉の行の押下であり、ボタンもラベルもアナウンスもありません。スクリーンリーダーの利用者はたどり着けません。コピーが重要なら、ツリーの脇に本物のボタンを置き、同じコード経路を呼んでください（ミラー側では `on_copy` がその接点です）。
- 長い文字列とコンテナは **意図的に切り詰められて** います（`.s-jt-clamp` / `.s-jt-preview`）。折りたたまれたテキストは値の全体ではないので、見えているものをペイロードとみなしてはいけません。
- 選択は既定で禁止されており、これは断片をコピーしたい読み手から値をも奪います。`selectable` は意図的なオプトインで、支援技術が読み上げる内容は一切変えません。
- 値の型を示すのは色だけです（`.s-jv-null` / `bool` / `num` / `str`）。そのため型は値の脇にプレーンテキスト（`s-jt-type`）としても書かれており、スタイルシートなしでも残るのはこちら側です。

## 関連コンポーネント

- [Tree](./tree.md) — ラベル、アイコン、ステータスを備えた汎用の入れ子行ビュー。
- [TreeNode](./tree-node.md) — 旧来のノード。両半分にミラーされ（`HkTreeNode` / `TreeNode`）、自前の矢印・内容・ラベルのマークアップを持つ単一の葉です。
- `HkToolBlock` — このビューアーを JSON 結果の表示に使う、チャットのツール出力ペイン。
- [Collapse](./collapse.md) — 旧来のアニメーション付き折りたたみ。Rust の JSON ツリーにはない高さトランジションをホストが求める場合に使います。
