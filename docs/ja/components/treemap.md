---
title: ツリーマップ
icon: layout-dashboard
component:
  layer: layer3
  group: canvas-visualization
  order: 490
  vue: HkTreemap
  rust: Treemap
---

# Treemap

`HkTreemap` はファミリー純正のスクエアリファイド・ツリーマップです。セルは DOM で描画され、チャートライブラリも `<svg>` も使いません。セルはスクエアリファイ・アルゴリズム（Bruls / Huizing / van Wijk）で配置されるので、構成が面積として読めます。最大の葉は最大の箱になり、どの箱も余地のあるかぎりラベルとシェアを帯びます。

読み取り順は切り捨てではなく段階です。背の高いセルはラベル、値、シェアを示し、より低いセルはラベルだけを示し、テキストには小さすぎるセルは黙った色のブロックのままで、そのツールチップが完全な説明を運びます。視覚的に隠された要約とホバーのヒントは、画面に収まるかどうかに関係なく、常にすべての葉を説明します。

**インタラクティブ**版、すなわちグループをクリックして掘り下げ、パンとズーム、パンくずを備えるものは [TreemapStage](./treemap-stage.md) です。このページは静的なチャートで、あのページは操作するサーフェスです。
階層ではなく割合である構成は `DonutChart` か `BarChart` です。ツリーマップは木に対して面積を課します。
Rust 版の `Treemap` は `TreemapStage` とレイアウトの核を共有し（文字どおり `data::treemap` の同じ純粋関数です）、Vue とは文書化された 3 点（計測、ツールチップ、フォーマッター）で異なります。

## インポート

```tsx
import { HkTreemap, type HkTreemapNode, type HkTreemapValueFormatter } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Treemap, TreemapNode
use hikari_components::prelude::*; // TreemapProps, rsx!, VNode
```

`HkTreemap` はこのモジュールに対するバレルのデフォルトエクスポート（`HkTreemap`、別名 `HTreemap`）であり、ホストが必要とする 2 つの型、`HkTreemapNode` と `HkTreemapValueFormatter` もエクスポートします。`Treemap` はクレートルートの通常の関数 `Treemap(TreemapProps { … })` で、`TreemapNode` はプレリュードに**含まれない**クレートルートの名前です（`TreemapProps` は含まれます）。

## ノードモデル

ノードは `{ id, label, value, color?, children?, labelItalic? }` です。**空でない `children` リストを持つノードはグループ**です。そのノード自身の `value` は決して信用されず、子孫から導出されるので、`0` を渡して葉の合計をレイアウトに計算させてください。子を持たないノードは葉で、その `value` が面積になります。

`color` は任意の不透明な sRGB 色です。`#rgb`、`#rrggbb`、`#rrggbbaa`、`rgb()` / `rgba()`、あるいは `hsl()` / `hsla()` が使えます。セルは DOM で描画されるので、技術的には描画時にどんな CSS 色でも動きますが、ラベルのコントラスト用インクと凡例は解析可能な具体的な値を必要とします。そのため解析できない色や半透明の色は、継承されたパレット色にフォールバックします。パーサーは Rust 側では厳格です（`"10x"` のような末尾にゴミがある文字列は解析されずフォールバックします。JavaScript の `parseFloat` なら切り捨てていたところです）。

`labelItalic` は、明示的に**不明**または帰属先なしのバケットに印を付けます。ラベルを斜体で描画するので、その箱は普通のカテゴリとして読まれません。また子孫にも継承されます。

```hikari tsx
import { HkTreemap, type HkTreemapNode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const nodes: HkTreemapNode[] = [
  {
    id: "api",
    label: "api",
    value: 0,
    color: "#3b82f6",
    children: [
      { id: "api-edge", label: "edge-proxy", value: 40 },
      { id: "api-bill", label: "billing", value: 24 },
    ],
  },
  { id: "web", label: "web", value: 36, color: "#6366f1" },
];

export default () => (
  <div style={frame}>
    <HkTreemap nodes={nodes} height={240} />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "api".to_string(),
        label: "api".to_string(),
        value: 0.0,
        color: Some("#3b82f6".to_string()),
        children: Some(vec![
            TreemapNode { id: "api-edge".to_string(), label: "edge-proxy".to_string(), value: 40.0, ..Default::default() },
            TreemapNode { id: "api-bill".to_string(), label: "billing".to_string(), value: 24.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "web".to_string(), label: "web".to_string(), value: 36.0, color: Some("#6366f1".to_string()), ..Default::default() },
];
rsx! {
    Treemap { nodes, width: 480.0, height: 240.0 }
}
```

上の `api` グループは**意図的に** `value: 0` を宣言しています。実際の重み（64）は 2 つの子から来ており、レイアウトが合計を導出するので、凡例は `api 64 (64%)` と表示します。両方のカードとも構成上 480px 幅です。Vue のカードは `height={240}` を渡してチャートに自身の幅を測らせ、Rust のカードは `width: 480.0` を明示的に告げられます。これが下記の計測の差分です。

## レイアウト、凡例、段階

チャートは 1 つの座標空間にセルの平坦なリストを 1 つ描きます。グループは色の**プレート**（グループの塗り、`aria-hidden`）、**ヘッドバンド**（最大 22px で、グループのラベルとその値/シェアを運びます）、そしてその子らを寄与し、子らは描画順でプレートの上に乗ります。奥行きの順が描画順なので、入れ子のセルに z-index の管理は要りません。

`showLegend`（デフォルト `true`）はチャートの上にカテゴリ凡例の帯を描画します。**可視の葉**ごとに 1 項目で、見本色、ラベル、値、割合が付きます。`emptyText`（デフォルト「No data」）は空の状態です。`valueFormatter` は `(value: number) => string` で、なければデフォルトは `String(value)` です。ミラーでは `Option<Callback<f64, String>>` と綴られ、`None` がまさに同じデフォルトです。

段階はセルごとに、描画された幅と高さを固定の下限（ラベルには最小幅 24px、値とシェアには 56×40）と比べて計算されます。したがって大きい箱ほど多くを明かし、メタ行は常に `value · percent` と読みます。

```hikari tsx
import { HkTreemap, type HkTreemapNode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const nodes: HkTreemapNode[] = [
  {
    id: "attributed",
    label: "attributed",
    value: 0,
    color: "#0ea5e9",
    children: [
      { id: "a-1", label: "desk", value: 52 },
      { id: "a-2", label: "mobile", value: 30 },
    ],
  },
  { id: "unknown", label: "unattributed", labelItalic: true, value: 18, color: "#f59e0b" },
];

export default () => (
  <div style={frame}>
    <HkTreemap
      nodes={nodes}
      height={220}
      valueFormatter={(value: number) => `${value} req/s`}
    />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "attributed".to_string(),
        label: "attributed".to_string(),
        value: 0.0,
        color: Some("#0ea5e9".to_string()),
        children: Some(vec![
            TreemapNode { id: "a-1".to_string(), label: "desk".to_string(), value: 52.0, ..Default::default() },
            TreemapNode { id: "a-2".to_string(), label: "mobile".to_string(), value: 30.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "unknown".to_string(), label: "unattributed".to_string(), label_italic: true, value: 18.0, color: Some("#f59e0b".to_string()), ..Default::default() },
];
rsx! {
    Treemap {
        nodes,
        width: 520.0,
        height: 220.0,
        value_formatter: Some(Callback::new(|value: f64| format!("{value} req/s"))),
    }
}
```

斜体のバケットがこのペアの要点です。`unattributed` はセルでも凡例でも `hk-treemap__label--unknown` で描画されるので、明示的な「誰かは分からない」バケットが「unattributed」という普通のカテゴリとして読まれることはありません。フォーマッターはコード上で両側が分かれる箇所です。Vue では関数プロップ、Rust では `Callback<f64, String>` で、出力は同じでも配管が違います。

## 計測、ツールチップ、数値テキスト

2 つの形式を比べるときに重要な差分は 3 つあり、いずれも見た目ではなく構造的なものです。

- **Rust に計測 API はありません。** Vue はチャート要素を測り（`ResizeObserver` → `clientWidth` / `clientHeight`）、測った箱にレイアウトするので、チャートはレスポンシブで親を埋めます。ミラーにはそのような API がなく、キャンバスの箱を `width` / `height` プロップとして受け取り（各デフォルト 320）、`height` を `.hk-treemap__body` に書き込みます。ホストは実際に描画する幅を渡さなければならず、そうでないとセルは誤った矩形にレイアウトされます。
- **Rust にセル単位のツールチップはありません。** Vue はすべてのセルを `HkTooltip` で包み、そのラッパーが*そのまま*絶対配置のセルフレームになります。箱にホバーするとフローティングの説明が出ます。ミラーの `Tooltip` には `style` プロップがなく、ラッパーは `position:relative` なので、そのフレームにはなれません。代わりにミラーは同じヒントテキストを各セルのネイティブな `title` に入れます。情報は同じで、提示はプラットフォームのやり方です。
- **`summary_id` はホストの関心事になります。** Vue は視覚的に隠された要約段落の id を `useId()` で割り当て、インスタンスごとに一意で SSR セーフです。ミラーはリテラル `hk-treemap-summary` をデフォルトにするので、ホストが別々の `summary_id` 値を渡さないかぎり、**1 ページに 2 つのツリーマップがあると id を共有します**。そして id の重複は、両方のチャートの `aria-describedby` が最初の段落を指すことを意味します。チャートごとに 1 つ渡してください。

数値テキストも端で異なります。`toFixed(1)` は 0 から遠ざかる方向に半分を丸め、Rust の `{:.1}` は偶数への丸めを行い、`1e21` の表示も異なります。チャートが運ぶ普通の値では両者は一致しますが、正確な中間点の割合では一致しないことがあります。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<HkTreemapNode[]>` | `() => []` | — |
| `height` | `[String, Number]` | `"320px"` | — |
| `showLegend` | `Boolean` | `true` | — |
| `valueFormatter` | `Function as PropType<HkTreemapValueFormatter>` | `undefined` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `"Treemap"` | — |

### Rust

**プロップ** — `Treemap`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreemapNode>` | `[]` | Caller-supplied tree (Vue: `nodes`, default `[]`). |
| `width` | `f64` | `320.0` | Plot canvas WIDTH in px. |
| `height` | `f64` | `320.0` | Plot canvas HEIGHT in px — written onto `.hk-treemap__body`, exactly the box Vue measures. |
| `show_legend` | `bool` | `true` | Render the categorical legend strip above the chart. |
| `empty_text` | `String` | `"No data".to_string()` | Text of the empty state (Vue: `emptyText`). |
| `aria_label` | `String` | `"Treemap".to_string()` | Accessible name of the chart region (Vue: `ariaLabel`). |
| `value_formatter` | `Option<Callback<f64, String>>` | `None` | Value formatter (Vue: `valueFormatter`); `None` is Vue's default. |
| `summary_id` | `String` | `"hk-treemap-summary".to_string()` | Unique id of the visually-hidden summary paragraph. |

<!-- api:end -->

## アクセシビリティ

- チャートの領域は `ariaLabel`（デフォルト「Treemap」）で名付けられた単一の `role="img"` で、データがあるときは隠された要約段落を `aria-describedby` します。したがってスクリーンリーダーのユーザーは、ラベルのない何十もの箱を歩き回る代わりに、チャートの名前と、可視のすべての葉の完全なテキスト記述（`api / edge-proxy: 40 (40%); api / billing: 24 (24%); web: 36 (36%)`）を得ます。
- 描画された各セルも自身の `role="img"` と `aria-label`（`label: value · percent`）、および対応する `title` を帯びます。親の領域がすでに説明付きの画像なので、これらの入れ子の名前はスクリーンリーダーにはほとんど重複し、ポインターホバーには有用です。無害ですが、頼りになるものではありません。
- グループの色プレートは `aria-hidden="true"` です。子らの背後の塗りであり、内容ではありません。
- `labelItalic` の印は**視覚のみ**です。マークアップにもアクセシブルな名前にも「unknown」とは書かれません。その区別が重要なら、上の例のようにラベルテキスト自体に（「unattributed」として）入れてください。
- 可視の凡例はラベルをテキストに持つ `<li>` 項目の普通の `<ul>` で、読めますし、見本色は `aria-hidden` です。要約の情報を複製するので、スクリーンリーダーは同じ数値を 2 度聞くことになります。それを受け入れるか、要約だけを説明にしたいなら `showLegend={false}` を設定してください。
- 色はホストの入力で、インクは各中実プレート自身の輝度（WCAG コントラスト）から導出され、白もファミリーのほぼ黒も AA をクリアしない場合は純黒にフォールバックします。**半透明**の色は計測されず、テーマのテキストトークンにフォールバックするので、低アルファの塗りは低コントラストのラベルを生みかねません。不透明な色を渡してください。
- 静的チャートの中でフォーカス可能なものはありません。セルはボタンではなく、Tab 順にも何も追加されず、特定のセルのツールチップにキーボードで到達する方法もありません。そのために [TreemapStage](./treemap-stage.md) が存在します。あちらのセルは本物のボタンです。

## 関連コンポーネント

- [TreemapStage](./treemap-stage.md) — インタラクティブな兄弟です。同じレイアウトの核を持ち、ドリルダウン、パン/ズーム、キーボードで起動できるセルを備えます。
