---
title: トレンドチャート
icon: chart-line
component:
  layer: layer3
  group: canvas-visualization
  order: 280
  vue: HkTrendChart
  rust: TrendChart
---

# TrendChart

`HkTrendChart` はラベル付きの時系列を、コンポーネント自身が *ペン* と呼ぶ単位で、ローリングの時間ウィンドウ上に描画します。任意でアラームしきい値のガイドも描けます。各ペンは `{ label, data: [{ time, value }], thresholds? }`、各しきい値グループは `hh` / `h` / `l` / `ll` で、アラーム色の破線・点線の水平ガイドとして描画されます。

- 「この指標が今どうなっているか」が問いであるときに使います。CPU、レイテンシ、キューの深さ、リクエストレートなどです。ウィンドウは直近の `timeWindowMs`（既定は 5 分）であり、履歴全体ではありません。
- **依存関係がありません**。ECharts も canvas も計測 API もアニメーションも使っていません。コンポーネントは手書きの宣言的な SVG サブツリーなので、最初の描画がすでに完成したフレームです。スナップショットとライブのチャートは同じマークアップになります。
- 1 つのウィンドウ上のカテゴリ別の内訳は [DonutChart](./donut-chart.md) です。カテゴリ間の棒グラフ比較は `HkBarChart` です。どちらも時間軸を持ちません。

## インポート

```tsx
import { HkTrendChart, type TrendPen, type AlarmThresholds } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TrendChart, TrendPen, TrendPoint, AlarmThresholds
use hikari_components::prelude::*; // TrendChartProps, rsx!, VNode
```

Rust 形式は通常の関数 `TrendChart(TrendChartProps { … })` です。`rsx!` の中ではどのプロップも省略できます。`pens` のないチャートは空のフレームを描画します。投影の計算は両側とも純粋関数にまとまっており（`data::trend_chart` の `trend_geometry`、`trendGeometry.ts` の `trendGeometry`）、描画層は文字列を連結するだけです。

## ペン、サンプル、ローリングウィンドウ

サンプルは `{ time: epochMs, value }` で、ペンのサンプルは時刻の昇順に並んでいる前提です。コンポーネントは並べ替えを行いません。ウィンドウは `now - timeWindowMs … now` で両端を含み、それより古いものや新しいものは投影の前に捨てられます。同じ x に落ちるサンプルも実際の線分として描かれるので、密な系列はポリラインになり、サンプルが 1 つだけの系列は何も描きません（ポリラインには 2 点が必要です）。

`now` は**両側ともプロップ**で、コンポーネント内で唯一の時計です。省略するとウィンドウは全ペンの中で最新のサンプルに固定され、それによって同一に描画できる再現性が生まれます。タイムスタンプを渡せばウィンドウはそこで終わります。`timeWindowMs` が 0 以下でもゼロ除算にはならず、ウィンドウは一点に潰れます。

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const BASE = 1_000_000;
const frame: CSSProperties = { width: "560px" };
const PEN_COLORS = ["rgb(var(--color-primary))", "rgb(var(--color-success))"];

const pens: TrendPen[] = [
  {
    label: "cpu",
    data: [
      { time: BASE, value: 22 },
      { time: BASE + 20_000, value: 31 },
      { time: BASE + 40_000, value: 28 },
      { time: BASE + 60_000, value: 42 },
      { time: BASE + 80_000, value: 57 },
      { time: BASE + 100_000, value: 51 },
      { time: BASE + 120_000, value: 68 },
    ],
  },
  {
    label: "memory",
    data: [
      { time: BASE, value: 31 },
      { time: BASE + 30_000, value: 34 },
      { time: BASE + 60_000, value: 39 },
      { time: BASE + 90_000, value: 44 },
      { time: BASE + 120_000, value: 52 },
    ],
  },
];

export default () => (
  <div style={frame}>
    <HkTrendChart pens={pens} now={BASE + 120_000} timeWindowMs={120_000} />
    <ul style={{ listStyle: "none", padding: 0, margin: "8px 0 0", display: "flex", gap: "16px" }}>
      {pens.map((pen, index) => (
        <li key={pen.label} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px" }}>
          <span
            aria-hidden="true"
            style={{ width: "12px", height: "2px", background: PEN_COLORS[index % PEN_COLORS.length] }}
          />
          <span>{pen.label}</span>
        </li>
      ))}
    </ul>
  </div>
);
```

```hikari rust
let base = 1_000_000.0_f64;
let cpu: Vec<TrendPoint> = [0.0_f64, 20_000.0, 40_000.0, 60_000.0, 80_000.0, 100_000.0, 120_000.0]
    .into_iter()
    .zip([22.0, 31.0, 28.0, 42.0, 57.0, 51.0, 68.0])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let memory: Vec<TrendPoint> = [0.0_f64, 30_000.0, 60_000.0, 90_000.0, 120_000.0]
    .into_iter()
    .zip([31.0, 34.0, 39.0, 44.0, 52.0])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let pens = vec![
    TrendPen { label: "cpu".to_string(), data: cpu, thresholds: None },
    TrendPen { label: "memory".to_string(), data: memory, thresholds: None },
];
rsx! {
    div { style: "width:560px",
        TrendChart {
            pens,
            now: Some(base + 120_000.0),
            time_window_ms: 120_000.0,
        }
    }
}
```

どちらの側も凡例は描きません。ペンの *ラベル* はデータに載っていますが描画はされないので、凡例はホストが自分で用意します（TSX のカードではフレームの下に小さなリストを置いています）。これは両側とも意図された挙動であり、スタイルの不足ではありません。

## しきい値ガイド

ペンの `thresholds` オブジェクトには最大 4 つの値が入ります。`hh` と `ll` は破線で描く極値、`h` と `l` は点線で描くソフトリミットです。値があるものはそれぞれ投影後の y に 1 本の水平線として描かれ、ペンより**前に**描かれるので、線の上でもペンは読みやすく残ります。色は固定でテーマ化されません。`hh` と `ll` は `#FF1744`、`h` は `#FF6D00`、`l` は `#FFD600` で、これはコンポーネントが置き換えた ECharts 実装から引き継いだアラームのはしごです。

`showThresholds`（既定は `true`）はすべてのしきい値ガイドを消すためのスイッチです。表示中の値域の外にあるしきい値は端に寄せられるのではなく切り捨てられるので、超えられないガイドは単に表示されません。

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const BASE = 1_000_000;
const frame: CSSProperties = { width: "400px" };

const pens: TrendPen[] = [
  {
    label: "load1",
    data: [
      { time: BASE, value: 2.1 },
      { time: BASE + 15_000, value: 3.4 },
      { time: BASE + 30_000, value: 5.8 },
      { time: BASE + 45_000, value: 7.2 },
      { time: BASE + 60_000, value: 9.1 },
    ],
    thresholds: { hh: 9, h: 7, l: 3 },
  },
];

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "400px" }}>
    <HkTrendChart pens={pens} now={BASE + 60_000} timeWindowMs={60_000} height="160px" />
    <HkTrendChart
      pens={pens}
      now={BASE + 60_000}
      timeWindowMs={60_000}
      height="160px"
      showThresholds={false}
    />
    <p style={{ margin: 0, fontSize: "12px", ...frame }}>Above: guides on. Below: `showThresholds` off.</p>
  </div>
);
```

```hikari rust
let base = 1_000_000.0_f64;
let load: Vec<TrendPoint> = [0.0_f64, 15_000.0, 30_000.0, 45_000.0, 60_000.0]
    .into_iter()
    .zip([2.1, 3.4, 5.8, 7.2, 9.1])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let limits = AlarmThresholds { hh: Some(9.0), h: Some(7.0), l: Some(3.0), ll: None };
let upper_limits = limits.clone();
rsx! {
    div { style: "display:grid;gap:12px;width:400px",
        TrendChart {
            pens: vec![TrendPen { label: "load1".to_string(), data: load.clone(), thresholds: Some(limits) }],
            now: Some(base + 60_000.0),
            time_window_ms: 60_000.0,
            height: "160px".to_string(),
        }
        TrendChart {
            pens: vec![TrendPen { label: "load1".to_string(), data: load, thresholds: Some(upper_limits) }],
            now: Some(base + 60_000.0),
            time_window_ms: 60_000.0,
            height: "160px".to_string(),
            show_thresholds: false,
        }
    }
}
```

## Vue 形式が備える追加機能

`HkTrendChart` は Rust ミラーの枠を超える任意プロップを受け付けます。チャート単位の名前付き `guides`（左端にラベルを持つ破線の段階線）、サンプルごとのドットの色（`TrendPoint.fill` / `.hint`）、y 軸の目盛り数値（`yAxisFormat` と衝突回避の `yAxisClearancePx`）、ベースラインの x 目盛り（`xTickCount` + `xTickFormat` + `xTickDomain`）、淡い背景 `grid`、調整可能な `plotPadding` の画枠、段階的な y 範囲（`yDomain` と `padToMultiple` / `minSpan` / `floorAtZero`）、`preserveAspectRatio` の上書きです。**これらすべてを省略するとマークアップは Rust ミラーとバイト単位で同一になります**。上の対になる例が両側で同じ見た目なのはそのためです。

`grid`（既定 `false`）は軸の追加機能が定義する目盛りの位置にだけ淡いインクを描きます。横線には `yAxisFormat`（下・中・上の 3 本）が要り、縦線には `xTickCount` と `xTickFormat` が要ります。目盛りがなければグリッドもありません。

`plotPadding` は viewBox px の内側余白マップ `{ top?, right?, bottom?, left? }` です。省略した辺はフルサイズの画枠の余白（上 30 / 右 20 / 下 40 / 左 50）を引き継ぐので、コンパクトなカードはフルサイズの余白を継承せず高さをプロットに使えます。`HkMetricCard` は `{ top: 4, right: 8, bottom: 20, left: 32 }` を渡します。

`xTickDomain`（既定 `"data"`）は x 目盛りが覆う範囲を選びます。`"data"` は従来どおりで、目盛りは**表示中の**サンプルに均等配置され、本数は存在するサンプル数に切り詰められるため、サンプルが 1 つだけだと軸は潰れます。`"window"` は代わりにローリングする `timeWindowMs` の窓全体をラベル付けし、サンプルが 1 つずつ届いても目盛りは動きません。各ラベルは引き続き `xTickFormat` で整形されます。

同じマークアップは Vue をマウントせずに純粋な文字列としても取得できます。`renderTrendChartSvg(pens, options)` がパッケージのルートからエクスポートされており、ホストは静的なエクスポートをインライン化したり `data:` URL として設定したりできます。`trendGeometry`、`trendPenColor`、`trendWindowEnd`、`TREND_CHART_*` 定数も一緒にエクスポートされています。

**[D]** Rust ミラーはこの共有フレームまでです。`grid`、`plotPadding`、`xTickDomain` は prop として記録するだけで実装せず、`guides` もドットも軸テキストも `yDomain` も `preserveAspectRatio` もなく、各線の下の面塗りだけは常に描画します。Vue の既定のフレームも同じなので基本の絵は一致しますが、追加機能は Vue 側にしかありません。ホスト属性のフォールスルー（`<HkTrendChart>` への `class` / `style`）も Vue 専用です。Rust のチャートを配置したい場合は `div` で包んでください。

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";

const BASE = 1_000_000;

const pens: TrendPen[] = [
  {
    label: "cost",
    data: [
      { time: BASE, value: 1.2 },
      { time: BASE + 30_000, value: 1.8 },
      { time: BASE + 60_000, value: 2.9 },
      { time: BASE + 90_000, value: 6.4 },
    ],
    thresholds: { hh: 5 },
  },
];

export default () => (
  <div style={{ width: "480px" }}>
    <HkTrendChart
      pens={pens}
      now={BASE + 90_000}
      timeWindowMs={90_000}
      height="180px"
      guides={[{ value: 3, label: "warning tier" }]}
      yAxisFormat={(value: number) => value.toFixed(1)}
      yDomain={{ padToMultiple: 2, floorAtZero: true }}
      xTickCount={3}
      xTickFormat={(timeMs: number) => `${Math.round((timeMs - BASE) / 1000)}s`}
    />
  </div>
);
```

上の `guides` の指定を `TrendGuide[]` 型注釈ではなくインラインで書いているのは意図的です。`HkTrendChart.tsx` は自モジュールから `TrendGuide` と `TrendYDomain` を再エクスポートしていますが、`packages/vue/src/index.ts` はこの 2 つの名前までには届いていません。`import { type TrendGuide } from "@celestia-island/hikari"` は現在 `TS2305` になりますが、`TrendPen`、`TrendPoint`、`AlarmThresholds` はバレル経由で入ります。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `pens` | `Array as PropType<TrendPen[]>` | `() => []` | — |
| `height` | `String` | `"240px"` | — |
| `showThresholds` | `Boolean` | `true` | — |
| `timeWindowMs` | `Number` | `300_000` | — |
| `now` | `Number` | `undefined` | — |
| `width` | `Number` | `640` | — |
| `guides` | `Array as PropType<TrendGuide[]>` | `undefined` | — |
| `yAxisFormat` | `Function as PropType<(value: number) => string>` | `undefined` | — |
| `yAxisClearancePx` | `Number` | `0` | — |
| `xTickCount` | `Number` | `undefined` | — |
| `xTickFormat` | `Function as PropType<(timeMs: number) => string>` | `undefined` | — |
| `xTickDomain` | <code>String as PropType&lt;"data" &#124; "window"&gt;</code> | `"data"` | — |
| `grid` | `Boolean` | `false` | — |
| `plotPadding` | `Object as PropType<TrendPlotPadding>` | `undefined` | — |
| `yDomain` | `Object as PropType<TrendYDomain>` | `undefined` | — |
| `preserveAspectRatio` | <code>String as PropType&lt;"none" &#124; "xMidYMid meet"&gt;</code> | `"none"` | — |

### Rust

**プロップ** — `TrendChart`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `pens` | `Vec<TrendPen>` | `[]` | The labelled series (Vue: `pens`, default `[]`). |
| `height` | `String` | `"240px".to_string()` | Vue's inline height on the root div (default `"240px"`); its px value also sizes the viewBox. |
| `show_thresholds` | `bool` | `true` | Draw the alarm threshold guides (Vue default true). |
| `time_window_ms` | `f64` | `TREND_CHART_TIME_WINDOW_MS (300_000.0)` | Rolling window length in ms (Vue default 300_000 — five minutes). |
| `now` | `Option<f64>` | `None` | The window's "now" in epoch ms. |
| `width` | `f64` | `TREND_CHART_WIDTH (640.0)` | The viewBox width (the mirror's frame; Vue let ECharts measure the container instead). |
| `grid` | `bool` | `false` | Vue-only visual ink: this mirror records the prop without drawing it. |
| `x_tick_domain` | `String` | `"data".to_string()` | Vue-only axis rule: this mirror records the prop without implementing it. |
| `plot_padding` | `TrendPlotPadding` | `Default::default()` | Vue-only plot frame: this mirror records the prop without implementing it. |

<!-- api:end -->

## アクセシビリティ

- ルートは**両側とも** role もアクセシブル名もない `div` で、ペンのラベルは決して描画されません。スクリーンリーダーはチャートから何も得られないので、代替テキストはホストが用意する必要があります。キャプション、`figure` / `figcaption` の組、あるいは隣に同じ数値を並べたテーブルなどです。
- 描画されるレイヤーはすべて装飾です。`<svg>` にテキストがまったく含まれないためだけに、`aria-hidden` 相当の不可視性を保っています。しきい値ガイド、面塗り、ポリラインはいずれもアクセシブルな内容を持たないパスです。
- インタラクティブなものは何もありません。ホバーでの読み取りもクロスヘアもツールチップもキーボード操作経路もなく、コンポーネントは決してフォーカスを取りません。利用者が値を問い合わせる必要のあるチャートでは、数値をすぐ隣に提示してください。
- ペンの色のはしご（ペンのインデックス順にテーマの primary → success → warning → error → info）と固定のアラーム色だけが、ペンどうしを区別する唯一のチャネルです。1 つのフレームに 3 つ以上のペンを描くホストは、色相以外の手段でもそれらを区別すべきです。

## 関連コンポーネント

- [DonutChart](./donut-chart.md) — 時間軸ではなく全体に占める割合の内訳に使える、同じ依存なしの SVG 手法です。
