---
title: ドーナツグラフ
icon: chart-pie
component:
  layer: layer3
  group: canvas-visualization
  order: 270
  vue: HkDonutChart
  rust: DonutChart
---

# DonutChart

`HkDonutChart` はドーナツのリングと、区切った DOM の凡例を描きます。正方形の viewBox に配置された path のセグメント（内側半径 40%、外側 68%、12 時の位置から入力順に時計回り）と、固定高さの列に積まれ各割合をその場に表示する凡例の行、そしてスライスとその凡例の行を持ち上げつつ残りを暗くする、対になったホバーのフォーカスです。

- 問いが「全体のどれだけの割合か」であるときに使います。足し合わせられ、分数として比較されるべき計数の集合です。
- 割合ではなく大きさとして比較すべき系列は [BarChart](./bar-chart.md) です。ドーナツは正規化し、棒グラフはしません。
- 幾何は純粋なモジュール（Vue では `donutSlices`、Rust では `donut_slices`）にあり、自前のテストで固定されているので、どちらの形式も同じ入力から同一の弧を計算します。

## インポート

```tsx
import { HkDonutChart, donutSlices, chunkLegendItems, focusState } from "@celestia-island/hikari";
import type { HkDonutEntry, HkDonutSlice } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DonutChart, DonutEntry, DonutSlice, donut_slices, DONUT_SIZE
use hikari_components::prelude::*; // DonutChartProps, rsx!, VNode, Callback
```

`HkDonutEntry` と `HkDonutSlice` は名前でバレルからエクスポートされます。Rust ではミラーは通常の関数 `DonutChart(DonutChartProps { … })` で、エントリは `DonutEntry { key, label, value, color, icon }` です。

## エントリ、割合、既定の塗り分けのラダー

`entries` は必須です。各エントリは `{ key, label, value, color?, icon? }` で、`key` はホバーのフォーカスと選択のペイロードに使う安定した身元、`label` はローカライズされた名前、`value` は生の大きさです。割合は **表示される合計** に対して計算されるので、正でないエントリは落とされ、残りが正規化し直されます。100% のエントリ 1 つは 180° の 2 つに分けられます。単独の 360° の弧は退化してしまうからです。

色はあらかじめ解決されます。エントリ自身の `color` が勝ち、持たないエントリは `color-mix(in srgb, var(--color-primary) N%, var(--hi-color-muted))` の 10 段のラダーを 100% から降順に使います。トークン純粋なので、テーマを切り替えると JavaScript なしでリングが塗り直されます。意図した見た目にするには計数を降順で渡してください。

```hikari tsx
import { HkDonutChart } from "@celestia-island/hikari";
import type { HkDonutEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "420px" };
const entries: HkDonutEntry[] = [
  { key: "battleship", label: "Battleship", value: 42 },
  { key: "cruiser", label: "Cruiser", value: 28 },
  { key: "destroyer", label: "Destroyer", value: 19 },
  { key: "submarine", label: "Submarine", value: 11 },
];

export default () => (
  <div style={frame}>
    <HkDonutChart entries={entries} ariaLabel="Fleet composition" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "max-width:420px",
        DonutChart {
            entries: vec![
                DonutEntry { key: "battleship".to_string(), label: "Battleship".to_string(), value: 42.0, ..Default::default() },
                DonutEntry { key: "cruiser".to_string(), label: "Cruiser".to_string(), value: 28.0, ..Default::default() },
                DonutEntry { key: "destroyer".to_string(), label: "Destroyer".to_string(), value: 19.0, ..Default::default() },
                DonutEntry { key: "submarine".to_string(), label: "Submarine".to_string(), value: 11.0, ..Default::default() },
            ],
            aria_label: Some("Fleet composition".to_string()),
        }
    }
}
```

## 凡例、その列、中央のキャプション

凡例は `div.hk-donut__legend` で、`legendRows` 行ずつ（既定 5）の `div.hk-donut__legend-col` の列を持ちます。各行は色のドット、ラベル、そして割合を `%` 付きの整数パーセントで示します。`showLegend`（既定 `true`）を切ると凡例全体が消え、リングはどちらの場合もアクセシブルな名前を保ちます。

行のパーセントは生の割合の **整数** の `Math.round` であり、スライスのヒントが使うのと同じ数値です。2 桁の `percent` を丸め直すと凡例と食い違うことがあるので、実装は一度だけ丸めて保存します。

`centerValue` はリングの内側に任意のキャプションを描画し、箱の中央に固定します。自由なテキストなので、合計も件数もラベルも何も計算されません。何を入れるかはホストの選択です。`size`（既定 150）は正方形のリングの本来の幅と高さ、およびその viewBox なので、大きなリングは拡大されたものではなく、より大きな描画です。

```hikari tsx
import { HkDonutChart } from "@celestia-island/hikari";
import type { HkDonutEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };
const entries: HkDonutEntry[] = [
  { key: "idle", label: "Idle", value: 60 },
  { key: "busy", label: "Busy", value: 30 },
  { key: "fault", label: "Fault", value: 10 },
];

export default () => (
  <div style={frame}>
    <HkDonutChart entries={entries} size={180} centerValue="100" ariaLabel="Node states" />
    <HkDonutChart entries={entries} size={120} legendRows={2} showLegend={false} ariaLabel="Node states, no legend" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        DonutChart {
            entries: vec![
                DonutEntry { key: "idle".to_string(), label: "Idle".to_string(), value: 60.0, ..Default::default() },
                DonutEntry { key: "busy".to_string(), label: "Busy".to_string(), value: 30.0, ..Default::default() },
                DonutEntry { key: "fault".to_string(), label: "Fault".to_string(), value: 10.0, ..Default::default() },
            ],
            size: 180.0,
            center_value: Some("100".to_string()),
            aria_label: Some("Node states".to_string()),
        }
        DonutChart {
            entries: vec![
                DonutEntry { key: "idle".to_string(), label: "Idle".to_string(), value: 60.0, ..Default::default() },
                DonutEntry { key: "busy".to_string(), label: "Busy".to_string(), value: 30.0, ..Default::default() },
                DonutEntry { key: "fault".to_string(), label: "Fault".to_string(), value: 10.0, ..Default::default() },
            ],
            size: 120.0,
            legend_rows: 2,
            show_legend: false,
            aria_label: Some("Node states, no legend".to_string()),
        }
    }
}
```

## 空状態、ヒント、ホバーのフォーカス

すべてのエントリがゼロかリストが空のとき、コンポーネントは `emptyText`（「No data」）を持つ `div.hk-donut.hk-donut--empty` だけを描画します。リングも凡例もありません。

`hintOf` は各スライスのホバーのテキストを作ります。既定は `"{label} · {value} · {percentInt}%"` です。この文字列はスライスの `aria-label` と `data-hint`、そしてその凡例の行の `data-hint` に載ります。hikari はネイティブの title の吹き出しを描画しないので、ホストのツールチップがその属性を読みます。

スライスかその凡例の行にホバーすると、その対が浮き（`is-hot`）、ブロックの兄弟が暗くなります（`is-dim`）。形は何も拡大縮小しません。ミラーされたホバーの状態は `entries` が変わるたびにクリアされます。ホバー中の要素が保持されたポインターの下でアンマウントされると `mouseleave` が発火しないことがあるからです。死んだキーはさもないと、ポインターが意図的にそこへ入り直すまでチャート全体を暗くしてしまいます。

2 つの形式の間の、文書化された差分は次のとおりです。

- **ホバーのフォーカスはミラーされません。** 対の浮きはインスタンスごとのリアクティブな `hovered` の値を必要とし、Rust の形式はそれを許しません。クラスはミラーされたシートに残りますが、ミラーはそれを決して出力しません。
- **`select` は凡例の行にだけ配線されます。** Vue は各スライスの `<path>` からも発行しますが、それらは不透明な `dangerous_inner_html` の塊の中にあり、Rust のリスナーを付けられません。`showLegend: false` ではミラーに **クリックのチャネルがまったくありません**。
- **スコープ付きの `legendIcon` スロットは `DonutEntry::icon`** になり、行のテキストラベルの代わりに描画される任意のノードです。色のドットと行のヒントはそのまま残り、Vue のスロットとまったく同じです。
- **`hintOf` は Rust では `Callback<DonutSlice, String>`** で、`None` が Vue の既定を再現します。属性のフォールスルー（`class` / `style`）はミラーされません。

```hikari tsx
import { HkDonutChart } from "@celestia-island/hikari";
import type { HkDonutEntry } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "420px" };
const entries: HkDonutEntry[] = [
  { key: "alpha", label: "Alpha", value: 34 },
  { key: "beta", label: "Beta", value: 26 },
  { key: "gamma", label: "Gamma", value: 40 },
];

export default () => {
  const picked = ref<string | null>(null);
  return (
    <div style={frame}>
      <HkDonutChart
        entries={entries}
        ariaLabel="Segments"
        onSelect={(key: string) => { picked.value = key; }}
      />
      <p>{picked.value === null ? "Click a slice or a legend row." : `Selected: ${picked.value}`}</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "max-width:420px",
        DonutChart {
            entries: vec![
                DonutEntry { key: "alpha".to_string(), label: "Alpha".to_string(), value: 34.0, ..Default::default() },
                DonutEntry { key: "beta".to_string(), label: "Beta".to_string(), value: 26.0, ..Default::default() },
                DonutEntry { key: "gamma".to_string(), label: "Gamma".to_string(), value: 40.0, ..Default::default() },
            ],
            hint_of: Some(Callback::new(|slice: DonutSlice| format!("{} — {} units", slice.label, slice.value))),
            aria_label: Some("Segments".to_string()),
        }
    }
}
```

Vue のカードはインタラクティブなほうです。スライスか凡例の行をクリックするとエントリの `key` を発行します。Rust のカードはカスタムのヒントフォーマッターを使う同じチャートです。スナップショットはポインターを決して実行しないので、ホバーの浮きも選択もなく描画されます。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `entries` | `Array as PropType<HkDonutEntry[]>` | — | ✓ |
| `size` | `Number` | `150` | — |
| `legendRows` | `Number` | `LEGEND_ROWS_PER_COLUMN` | — |
| `showLegend` | `Boolean` | `true` | — |
| `centerValue` | `String` | `null` | — |
| `hintOf` | `Function as PropType<(slice: HkDonutSlice) => string>` | `null` | — |
| `ariaLabel` | `String` | `null` | — |
| `emptyText` | `String` | `"No data"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `select` | `string` |

### Rust

**プロップ** — `DonutChart`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `entries` | `Vec<DonutEntry>` | `[]` | The slices' source rows; pass count-desc for the wowsp look (Vue: `entries`, required). |
| `size` | `f64` | `DONUT_SIZE (150.0)` | Square ring size (px, Vue default 150) — the SVG's intrinsic width/height and the viewBox. |
| `legend_rows` | `usize` | `DONUT_LEGEND_ROWS_PER_COLUMN (5)` | Legend rows per column (Vue default 5). |
| `show_legend` | `bool` | `true` | Render the DOM legend (Vue default true). |
| `center_value` | `Option<String>` | `None` | Optional center caption inside the ring (Vue default null). |
| `hint_of` | `Option<Callback<DonutSlice, String>>` | `None` | Per-slice hover hint (Vue: `hintOf`). |
| `aria_label` | `Option<String>` | `None` | Accessible name; `None` derives the legend summary. |
| `empty_text` | `String` | `"No data".to_string()` | Rendered when there is nothing to show (Vue default `"No data"`). |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fired with the slice key when a legend row is clicked (Vue's `select` — see the header for the slice-side gap). |

<!-- api:end -->

## アクセシビリティ

- ルートは `role="img"` と `aria-label` を持つ div です。明示的な `ariaLabel` がないとき、名前は凡例の要約（各スライスを `"{label} {percentInt}%"` としてカンマで連結したもの）です。数個のスライスなら読めますが、十数個では使いものになりません。本物の名前を渡してください。
- ドーナツは **1 枚の画像** として読み上げられます。同じサブツリーの中の凡例の行、色のドット、パーセントには個別に到達できません。スクリーンリーダーの利用者は表ではなく要約を得ます。スライスごとの内訳が必要なホストは、チャートの脇に自前のリストを描画する必要があります。
- 各スライスの path は `tabindex="0"` とそのヒントを `aria-label` として持ちます。そのため `role="img"` のコンテナの中にありながら、スライスは Tab の停止点です。これは知っておく価値のある矛盾です。フォーカスはスライスに入りますが、周囲の構造は公開されていません。
- 対のフォーカスは色と不透明度だけ（`is-hot` / `is-dim`）で、アクセシブルな対応物はありません。ポインターがリング上を動いてもスクリーンリーダーは何の変化も聞きません。
- 凡例の行は `data-hint` 属性とクリックハンドラーを持つ div で、ボタンではありません。フォーカスできず、ロールもないので、凡例自身の `select` の経路はポインター専用です。
- 既定の塗り分けのラダーはプライマリのトークンの 10 段の混合で、これは順序付きの陰影の段階であってカテゴリのパレットではありません。ラダーの中ほどの隣り合うスライスは明度が近くなります。凡例なしで識別しなければならないときは、明示的な `color` を渡してください。

## 関連コンポーネント

- [BarChart](./bar-chart.md) — 同じ集計を、割合ではなく比較可能な大きさとして描くもの。
