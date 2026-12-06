---
title: ツリーマップステージ
icon: scaling
component:
  layer: layer3
  group: canvas-visualization
  order: 500
  vue: HkTreemapStage
  rust: TreemapStage
---

# TreemapStage

`HkTreemapStage` は**クリックしてズームインできる**ツリーマップです。グループのセルをクリックするとそこへ掘り下げ、その子らがキャンバス全体に再レイアウトされます。細片だったセルにラベル、メタ、入れ子の構造の余地が突然生まれるわけです。またパンくずとフローティングの戻るコントロールが現れ、そこから抜け出せます。葉のクリックは掘り下げではなく選択を発行します。

ステージは 2 つ目のレンダラーではありません。`HkTreemap` の純粋なレイアウト（スクエアリファイ、テーマの目地）とセルのクロームをそのまま再利用し、常に `HkTreemap` をインポートします。逆向きは決してありません。この依存の向きは意図的で珍しいものです。ライブラリの複合パーツは通常、親*によって*マウントされますが、ここでは**ステージがチャートに依存します**。ステージとはチャートにカメラと掘り下げ経路を足したものだからです。どちらのページも他方に `parent` を設定していません。最初のセクションの末尾の注記を参照してください。

ドリルダウンもカメラもキーボードで起動できるセルもない静的なチャートは [Treemap](./treemap.md) です。構成を操作するのではなく読むときに使ってください。
面積のエンコーディングではなく、展開できる行を持つ木が欲しい階層は `Tree` / `DragDropTree` です。
Rust 版の `TreemapStage` は同じレイアウトとセルのクロームを保ちますが、カメラと掘り下げ経路は制御されたプロップになり、ミニマップとズームバーには対応物がありません。

## インポート

```tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TreemapStage, TreemapNode
use hikari_components::prelude::*; // TreemapStageProps, rsx!, VNode
```

`HkTreemapStage` はこのモジュールに対するバレルのデフォルトエクスポート（別名 `HTreemapStage`）です。チャートと同じ `HkTreemapNode` の形を受け取り、これが上で述べた依存のインポートレベルでの表れです。`TreemapStage` はクレートルートの通常の関数 `TreemapStage(TreemapStageProps { … })` で、`TreemapStageProps` はプレリュードに含まれ、`TreemapNode` は含まれません。

## 掘り下げ、プレビュー、パンくず

すべてのセルは起動可能なコントロールです。グループはクリックで**掘り下げ**、葉は**選択**します（葉の id を伴う `select`）。どちらの経路もキーボードにあります。セルは `tabindex="0"` を持つ `role="button"` で、Enter と Space を `preventDefault` 付きで処理するので、掘り下げのやり取り全体にキーボード相当の操作があります。

細分できるほど大きいグループは、子らを非インタラクティブなプレビューとして**その場に**描画するので、操作者は掘り下げる前に構成の一部を見られます。しきい値は両側で同じで、グループはズーム後の 120×90 ピクセルからプレビューを描画し、90×70 未満では再帰し、深さ 3 で止まり、最小 2px を強制します。またプレビューはラベルと同じズーム対応の段階を使うので、より高いズーム段で大きくなるグループは内部も明かします。

ルートでは**ヘッダーがなく、タイトルもありません**。掘り下げると、`nav` のパンくずを持つ `header` が現れます。`ariaLabel` をラベルにしたルートのボタン、続いてホップごとに区切りとそのホップのボタンを含む `span` が並び、最後のものには `data-last` と `aria-current="page"` が付きます。どのパンくずを押しても、経路はその深さまで切り詰められます。右下のクラスター（ミニマップの隣）にあるフローティングの戻るコントロールは 1 段だけ戻ります。

```hikari tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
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
    <HkTreemapStage nodes={nodes} />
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
    TreemapStage { nodes, width: 480.0, height: 240.0 }
}
```

両方のカードとも**ルート**レベルにあり、それがこのスナップショットの正直な限界です。Rust 形式は静止画像なので、ホストがレベルを渡さないかぎり掘り下げたレベルは示せません。示せるのはプレビューです。`api` グループのセルはすでに 2 つの子を `data-depth="0"` の `hk-treemap-stage__nested-cell` ブロックとして自身の中に描画しており、そのプレビューこそがグループをクリック前に掘り下げられそうに見せているものです。TSX のカードでは `api` を押すとそのレベルへ移動し、パンくずが現れます。

## カメラ: ズーム、パン、ミニマップ

カメラはセル層を拡大縮小し平行移動します。ズームバーは右下コーナーの折りたたみ式ミニマップからぶら下がり、50% から 200% の間を 10% 刻みで進みます。ミニマップをドラッグするとパンし、ホイールはポインターのローカルなキャンバス点を中心にズームします。大きい段はセルを拡大するので、より多くのセルがラベル/メタの段階の下限を超えます。「ズームすると詳細が現れる」は別のレンダラーの性質ではなく、レイアウトの性質なのです。

ミニマップは**折りたたまれた**状態、つまり半透明の地図アイコンのボタン（ホバーで不透明になります）がデフォルトで、そのズームバーにある最小化ボタンがそれを畳み戻します。`zoomPercent` と `minimapCollapsed` はどちらも任意で制御可能です。カメラを外から駆動したいときは渡し、省略すればコンポーネントが状態を所有し、それでも `update:zoomPercent` / `update:minimapCollapsed` を発行します。

```hikari tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const zoom = ref(100);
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
    <HkTreemapStage
      nodes={nodes}
      v-model:zoomPercent={zoom.value}
      onSelect={(id: string) => { void id; }}
    />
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
    TreemapStage {
        nodes,
        width: 480.0,
        height: 240.0,
        drill_path: vec!["api".to_string()],
        zoom_percent: 150.0,
        pan_x: 0.0,
        pan_y: 0.0,
    }
}
```

このペアは、最初のペアが示せなかった掘り下げ状態です。Rust のカードには `drill_path: ["api"]` が渡されるので、掘り下げたレベルを描画します。パンくず付きの `header`（ルートのパンくず「Treemap」、続いて `aria-current="page"` を持つ `api` のパンくず）、キャンバス全体に再レイアウトされた 2 つの子、フローティングの戻るボタンです。TSX のカードは同じデータを持ちつつ、もう一方のプロトコルを示すために**外部から制御されたズーム**を使います。`v-model:zoomPercent` がカメラをホストに渡し、`onSelect` が葉の起動を報告します。

**[D] カメラと掘り下げ経路は、Rust ではプロップ、Vue では ref です。** Vue は `drillPath`、`zoom`、`pan` を内部で所有し、ズーム/折りたたみのプロトコルだけを発行します。ミラーにはクレートのどこにもシグナル状態がないので、ホストがそれらを所有し、コンポーネントは起動のエッジを公開します。`on_drill`（グループが起動された。この id を `drill_path` に追加します）、`on_select`（葉が起動された）、`on_pop`（パンくずまたは戻るボタンが `drill_path[..len]` を求めた）。純粋なヘルパー `treemap_stage_resolve_drill`、`treemap_stage_rescale_pan`、`treemap_stage_step_zoom`、`treemap_stage_clamp_zoom` によって、ホストは Vue の振る舞いを正確に再現できます。ホップを消したリフレッシュが経路を切り詰めカメラをリセットする、という規則も含みます。それはウォッチャーではなく、明示的なホストの決定になるのです。

## ミラーがホストに残すもの

ステージの 3 つの部分には Rust の対応物がなく、いずれも見落としではなく意図的な不在です。

- **ミニマップもズームバーもありません。** `HkMinimap` はこの波ではミラーされておらず、ホイールのジェスチャーにはクレートが所有しない `drawnScale` / ポインターの幾何が必要です。したがって `minimap_collapsed` は**戻るボタンの論理インセット**（`12 + (30|160) + 8`）だけを駆動します。そのコーナーに自前のコントロールクラスターをマウントするホストは Vue と同じ配置を得ます。段は `TREEMAP_STAGE_MIN_ZOOM` / `TREEMAP_STAGE_MAX_ZOOM` / `TREEMAP_STAGE_STEP_ZOOM` としてエクスポートされます。
- **計測 API はありません。** Vue はキャンバスを測ります（`clientWidth` / `clientHeight`）。ミラーは箱を `width` / `height` プロップとして受け取ります（デフォルトは各 320）。実際に描画される幅を渡してください。
- **セル単位のツールチップはありません。** Vue は各セルを `HkTooltip` で包みます。ミラーの `Tooltip` は絶対配置のセルフレームになれないので、セルは `aria-label` の隣にネイティブな `title` を帯びます。テキストは同じで、提示はプラットフォームの流儀です。

i18n キーはこの層の他の部分と同じパターンに従います。Vue は `hikari::treemap.drillPath` / `hikari::treemap.back` を読み、ミラーは同じ英語フォールバック（「Drill path」「Back」）を持つ `components.hk.treemap.*` を読みます。

**このページペアについての注記。** `HkTreemapStage` は `HkTreemap` をインポートし、逆は決して真になりません。したがって 2 つのページはナビゲーション上では**フラットな兄弟**（`order` が 490 と 500、どちらも `parent` なし）で、複合とその子という関係ではありません。複合グループはステージがチャートの一部であることを含意してしまいますが、依存の向きは逆です。チャートが再利用可能なレイアウトの核であり、ステージはその上に築かれたサーフェスです。セルが従うレイアウト規則を探しているなら [Treemap](./treemap.md) に文書化されています。構成を操作したいなら、あなたは正しいページにいます。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<HkTreemapNode[]>` | `() => []` | — |
| `valueFormatter` | `Function as PropType<HkTreemapValueFormatter>` | `undefined` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `"Treemap"` | — |
| `zoomPercent` | `Number` | `undefined` | — |
| `minimapCollapsed` | `Boolean` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:zoomPercent` | `number` |
| `update:minimapCollapsed` | `boolean` |
| `select` | `string` |

### Rust

**プロップ** — `TreemapStage`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreemapNode>` | `[]` | Caller-supplied tree (Vue: `nodes`, default `[]`). |
| `width` | `f64` | `320.0` | Canvas WIDTH in px (Vue measures the canvas; see the header). |
| `height` | `f64` | `320.0` | Canvas HEIGHT in px (Vue measures the canvas; see the header). |
| `drill_path` | `Vec<String>` | `[]` | The controlled drill path: ids from the root down to the shown level (Vue owns this internally). |
| `zoom_percent` | `f64` | `TREEMAP_STAGE_DEFAULT_ZOOM (100.0)` | The camera's zoom percent, clamped to 50–200 on render. |
| `pan_x` | `f64` | `0.0` | The camera's pan in canvas-local px. |
| `pan_y` | `f64` | `0.0` | — |
| `minimap_collapsed` | `bool` | `true` | Whether the (host-owned) minimap cluster is folded — it only moves the back button's inset here (see the header). |
| `empty_text` | `String` | `"No data".to_string()` | Text of the empty state (Vue: `emptyText`). |
| `aria_label` | `String` | `"Treemap".to_string()` | Accessible name of the canvas, and the ROOT breadcrumb's label (Vue: `ariaLabel`). |
| `value_formatter` | `Option<Callback<f64, String>>` | `None` | Value formatter (Vue: `valueFormatter`); `None` is Vue's default. |
| `on_drill` | `Option<EventHandler<String>>` | `None` | A GROUP cell was activated: append this id to `drill_path` (Vue: `pushDrill`'s drill branch). |
| `on_select` | `Option<EventHandler<String>>` | `None` | A LEAF cell was activated (Vue: `pushDrill`'s select emit). |
| `on_pop` | `Option<EventHandler<usize>>` | `None` | A breadcrumb / the back button asked for `drill_path[..len]` (Vue: `popTo`). |

<!-- api:end -->

## アクセシビリティ

- キャンバスは `ariaLabel`（デフォルト「Treemap」）で名付けられた `role="application"` です。これは強いロールで、ホストがインタラクションモデルを所有していることを支援技術に告げます。そしてここでは正直です。ステージは実際に矢印キー、Enter、Space を横取りし、ブラウザのスクロールやボタンのセマンティクスに任せていないからです。
- すべてのセルは `tabindex="0"` を持つ `role="button"` で、名前はセルの完全なテキスト（`label: value · percent`）であり、Enter / Space が `preventDefault` 付きで起動します。グループは掘り下げ、葉は選択し、両者は外からは区別できません。スクリーンリーダーのユーザーは「api: 64 · 64%、ボタン」と告げられ、どちらの種類だったかは結果によってのみ明らかになります。
- グループのセル内の入れ子のプレビューブロックは両側とも `aria-hidden="true"` なので、プレビューが、これから掘り下げる子らのアナウンスを二重にすることはありません。
- パンくずは `aria-label`「Drill path」を持つ `nav` で、区切りは `aria-hidden`、現在のレベルのパンくずは `aria-current="page"` を帯びます。各パンくずは本物のボタンなので、抜け出すのは普通の Tab と Enter の経路であり、戻るコントロールは追加の手段であって唯一の出口ではありません。
- 戻るコントロールは、唯一の名前が `aria-label`「Back」であるボタンです。シェブロンのグリフは装飾です。
- 空の状態はテキストです。データがまったくないときは `.hk-treemap__empty`、掘り下げたレベルが空になったとき（リフレッシュ後に子がすべて消えたグループ）はステージレベルの `.hk-treemap-stage__empty` です。どちらも普通のテキストとしてアナウンスされます。
- ズームとパンにはどちらの実装にもキーボード相当がありません。ズームバーとミニマップはポインターのアフォーダンスで、ホイールはポインター専用です。キーボードユーザーは掘り下げて戻ることはできますが、カメラは変えられません。ページが特定の段でないと読めないなら、ユーザーにスクロールを求めるのではなくホストから `zoomPercent` を設定してください。

## 関連コンポーネント

- [Treemap](./treemap.md) — このステージが基礎とする静的チャートです。同じレイアウトの核、同じセルのクローム、そして継承する aria 要約を持ちます。
