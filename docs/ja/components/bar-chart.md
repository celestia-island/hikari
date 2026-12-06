---
title: 棒グラフ
icon: chart-bar
component:
  layer: layer3
  group: canvas-visualization
  order: 260
  vue: HkBarChart
  rust: BarChart
---

# BarChart

`HkBarChart` は手書きの宣言的な SVG の上に、バケットごとに 1 本の棒を描きます（チャートライブラリは使いません）。ゼロ、半分、きりのよい最大値の位置にガイド線、各棒の下に x ラベルがあり、ホバーのヒントは消費側自身のツールチップチャネルを通して運ばれます。設計上、馬鹿正直です。呼び出し側が集計し、確定したバケットを渡します。

- ラベルの付いた大きさの系列を一目で比較したいときに使います。日ごとの再生時間、階層ごとの件数、時間ごとのリクエストなどです。
- 同じ数値の合計に対する割合の内訳は [DonutChart](./donut-chart.md) です。棒グラフは「それぞれどれだけ大きいか」に答え、ドーナツは「全体のどれだけの割合か」に答えます。
- 幾何はすべて純粋なレイアウトのモジュール（Vue では `barLayout`、Rust では `bar_layout`）にあり、どちらも自前のテストで固定されているので、2 つの形式は同じ値から同一のパスを描きます。

## インポート

```tsx
import { HkBarChart, barLayout, niceMax, BAR_FRAME } from "@celestia-island/hikari";
import type { BarLayout, BarSlot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BarChart, BarDatum, bar_layout, nice_max, BAR_CHART_WIDTH
use hikari_components::prelude::*; // BarChartProps, rsx!, VNode, Callback
```

バケットの Vue の型（`HkBarChartBar`）はバレルから **再エクスポートされません**。自前の `{ label: string; value: number; hint?: string }` の配列を宣言して推論させるか、コンポーネント自身のモジュールから型をインポートしてください。Rust ではミラーは通常の関数 `BarChart(BarChartProps { … })` で、バケットは `BarDatum { label, value, hint }` です。

## バケット、枠、軸のラダー

`bars` は必須です。軸の順に並んだバケットです（時系列なら古い → 新しい）。`width` と `height` は SVG の viewBox で、既定は 640×220 です。CSS が描画を拡大縮小するので、枠はピクセルの予算ではなく比率です。

縦のスケールは生の最大値ではありません。`nice_max` がピークを 1-2-5 のラダーへ切り上げるので、ピーク 3 の軸は 5 まで、ピーク 3.7 の軸は 4 まで引かれ、軸は「3.7」ではなく「4」と読まれます。ゼロ、負、`NaN` の入力は `1` にフォールバックするので、チャートの軸は常にまともです。3 本のガイドは 0、半分、きりのよい最大値の位置に引かれ、それぞれの値が軸のラベルになります。

棒の幅は等分のスロットです。スロットの幅は `(width − 2 × 44) / n` で、中の棒はスロットの 62% を 36px で上限を付けたもの、角丸は上の角だけです（潰れた棒で角丸が反転しないよう制限されています）。

```hikari tsx
import { HkBarChart } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Bar = { label: string; value: number };

const frame: CSSProperties = { maxWidth: "520px" };
const playtime: Bar[] = [
  { label: "Mon", value: 3 },
  { label: "Tue", value: 7 },
  { label: "Wed", value: 5 },
  { label: "Thu", value: 9 },
  { label: "Fri", value: 4 },
];

export default () => (
  <div style={frame}>
    <HkBarChart bars={playtime} ariaLabel="Playtime per weekday, hours" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "max-width:520px",
        BarChart {
            bars: vec![
                BarDatum { label: "Mon".to_string(), value: 3.0, hint: None },
                BarDatum { label: "Tue".to_string(), value: 7.0, hint: None },
                BarDatum { label: "Wed".to_string(), value: 5.0, hint: None },
                BarDatum { label: "Thu".to_string(), value: 9.0, hint: None },
                BarDatum { label: "Fri".to_string(), value: 4.0, hint: None },
            ],
            aria_label: Some("Playtime per weekday, hours".to_string()),
        }
    }
}
```

## 値、ヒント、空状態

`formatValue` はチャートが書くすべての数値（軸のガイド、任意の棒の上のラベル、導出されるアクセシブルな名前）をテキストに変えます。既定は Vue で `String(Math.round(v))`、ミラーでも同じ整数への丸めです。大きさが素の件数でないとき（期間、パーセント、通貨）はフォーマッターを渡してください。

バケットの `hint` は棒の `aria-label` **および** `data-hint` 属性に載ります。既定は `"{label}: {formatted value}"` です。hikari はネイティブのツールチップの吹き出しを描画しません。ホスト自身のツールチップが `data-hint` を読むので、同じ文字列が両方の役目を果たします。

すべてのバケットがゼロかリストが空のとき、コンポーネントは `emptyText`（「No data」）を帯びた `div.hk-bar-chart.hk-bar-chart--empty` だけを描画します。空でないチャートの中のゼロのバケットは棒をまったく描画しません。ホバーできる見えないスライバーがないので、そこにクリックやフォーカスできるものもありません。

```hikari tsx
import { HkBarChart } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Bar = { label: string; value: number; hint?: string };

const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "520px" };
const mixed: Bar[] = [
  { label: "T1", value: 12, hint: "Tier 1 · 12 items" },
  { label: "T2", value: 0 },
  { label: "T3", value: 34, hint: "Tier 3 · 34 items" },
];
const idle: Bar[] = [
  { label: "Mon", value: 0 },
  { label: "Tue", value: 0 },
];

export default () => (
  <div style={frame}>
    <HkBarChart
      bars={mixed}
      showValues={true}
      formatValue={(value: number) => `${value}`}
      ariaLabel="Items per tier"
    />
    <HkBarChart bars={idle} emptyText="No activity this week" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:520px",
        BarChart {
            bars: vec![
                BarDatum { label: "T1".to_string(), value: 12.0, hint: Some("Tier 1 · 12 items".to_string()) },
                BarDatum { label: "T2".to_string(), value: 0.0, hint: None },
                BarDatum { label: "T3".to_string(), value: 34.0, hint: Some("Tier 3 · 34 items".to_string()) },
            ],
            aria_label: Some("Items per tier".to_string()),
        }
        BarChart {
            bars: vec![
                BarDatum { label: "Mon".to_string(), value: 0.0, hint: None },
                BarDatum { label: "Tue".to_string(), value: 0.0, hint: None },
            ],
            empty_text: "No activity this week".to_string(),
        }
    }
}
```

## 暗くする対、スロットのマーク、差分のサーフェス

2 つの任意のプロップが階層ヒストグラムの要求を担います。`showValues` は整形した値を各棒の上の小さなラベルとして描画します（ゼロのバケットにはラベルが付かないので、未再生のスロットに迷子の「0」が出ることはありません）。`activeIndex` は**暗くする対**の頭で、そのインデックスの棒はホバーの浮き（`data-hot`）を保ち、他のすべての棒は暗くなります（`data-dim`、不透明度およそ 0.45）。ホストが `hover` のイベントから配線し、`null` なら対を描画しません。

バケットの `icon` は可視の x ラベルをマーク（スーパーシップの星）に置き換え、24 単位の lucide の箱から、ラベルの視覚的な中心に合わせた 12 単位のマークへ位置を合わせます。アクセシブルな文字列はなおバケットの `label` を使います。

2 つの形式の間の、文書化された差分は次のとおりです。

- **`select` はミラーされません。** Vue の棒は個別にクリック可能な `<path>` で `select(index)` を発行しますが、ミラーのマークは不透明な `dangerous_inner_html` の塊の中にあり、Rust のリスナーを付けられません。そのためミラーは、決して発火できない `on_select` ではなく、`on_select` 自体を公開しません。各棒は Vue の `data-hint` / `aria-label` / `tabindex="0"` を保つので、ホストはバケットのインデックスで自分で委譲できます。
- **`formatValue` は `Callback` です。** Vue は素の関数を取りますが、ミラーは `Option<Callback<f64, String>>` を取り、`None` が Vue の既定を再現します。
- **属性のフォールスルーはミラーされません。** ミラーのルートは不活性な `display: contents` のホストで、Vue の `<svg>` のルートではありません。そのため `<BarChart>` に渡した `class` / `style` には落ち着く先がありません。

```hikari tsx
import { HkBarChart } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

type Bar = { label: string; value: number; hint?: string };

const frame: CSSProperties = { maxWidth: "520px" };
const tiers: Bar[] = [
  { label: "T1", value: 12 },
  { label: "T2", value: 20 },
  { label: "T3", value: 34 },
  { label: "T4", value: 9 },
];

export default () => {
  const active = ref<number | null>(null);
  return (
    <div style={frame}>
      <HkBarChart
        bars={tiers}
        activeIndex={active.value}
        showValues={true}
        ariaLabel="Tier histogram"
        onHover={(index: number | null) => { active.value = index; }}
        onSelect={(index: number) => { active.value = index; }}
      />
      <p>{active.value === null ? "Hover or focus a bar to isolate it." : `Focused: T${active.value + 1}`}</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "max-width:520px",
        BarChart {
            bars: vec![
                BarDatum { label: "T1".to_string(), value: 12.0, hint: None },
                BarDatum { label: "T2".to_string(), value: 20.0, hint: None },
                BarDatum { label: "T3".to_string(), value: 34.0, hint: None },
                BarDatum { label: "T4".to_string(), value: 9.0, hint: None },
            ],
            format_value: Some(Callback::new(|value: f64| format!("{value:.0} pts"))),
            aria_label: Some("Tier histogram".to_string()),
        }
    }
}
```

Vue のカードはインタラクティブなほうです。棒にホバー、フォーカス、クリックするとホストから `activeIndex` が書かれ、暗くする対がそれに従います。Rust のカードは `Callback` のフォーマッターを使う同じチャートです。スナップショットはホバーを決して実行しないので、対をまったく持たずに描画されます。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `bars` | `Array as PropType<HkBarChartBar[]>` | — | ✓ |
| `width` | `Number` | `640` | — |
| `height` | `Number` | `220` | — |
| `formatValue` | `Function as PropType<(v: number) => string>` | `(v: number) => String(Math.round(v))` | — |
| `ariaLabel` | `String` | `null` | — |
| `emptyText` | `String` | `"No data"` | — |
| `showValues` | `Boolean` | `false` | — |
| `activeIndex` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `select` | `number` |
| `hover` | <code>number &#124; null</code> |

### Rust

**プロップ** — `BarChart`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `bars` | `Vec<BarDatum>` | `[]` | The buckets, in axis order (Vue: `bars`, required). |
| `width` | `f64` | `BAR_CHART_WIDTH (640.0)` | Frame size — the SVG viewBox; CSS scales it (Vue default 640). |
| `height` | `f64` | `BAR_CHART_HEIGHT (220.0)` | Vue default 220. |
| `format_value` | `Option<Callback<f64, String>>` | `None` | Value formatter for the axis guides and the aria label. |
| `aria_label` | `Option<String>` | `None` | Accessible name; `None` derives the value summary. |
| `empty_text` | `String` | `"No data".to_string()` | Rendered when every bucket is zero / the list is empty (Vue default `"No data"`). |

<!-- api:end -->

## アクセシビリティ

- svg は `role="img"` と `aria-label` を帯びます。明示的な `ariaLabel` がないとき、名前はすべてのバケットを `"{label} {formatted value}"` として連結して導出されます。数本の棒なら使えるフォールバックですが、30 本なら読めません。本物の名前を渡してください。
- 各棒は `tabindex="0"` を持つ path なので、棒はキーボードから到達でき、それぞれの `aria-label` はそのヒントです。したがってチャートのアクセシブルな内容は棒の総和であり、視覚的な構造ではありません。これは平坦な系列にとって正しいトレードオフです。
- path の `aria-label` は path 自身の内容を置き換えるので、ホバーのヒントが **そのまま** アクセシブルな名前になります。ホストの視覚的なツールチップと読み上げのテキストは同期していなければならず、両方が同じ文字列から来るのはそのためです。
- 暗くする対は色と不透明度だけです。`data-dim` は棒の不透明度を約 45% に下げますが、アクセシブルな対応物はないので、スクリーンリーダーは対が有効かどうかにかかわらず同じラベルを聞きます。
- 軸と x ラベルは同じ `<svg role="img">` の中のテキストノードです。つまりスクリーンリーダーは画像の名前を取り、個々のテキストノードを **歩きません**。軸のラベルが読み上げられることに頼らないでください。
- Vue の棒はクリックで `select` に応答しますが、どちらの形式も「この棒をアクティブにする」のキーボードの相当物を提供しません。そのためクリック専用のドリルダウンはポインター専用です。

## 関連コンポーネント

- [DonutChart](./donut-chart.md) — 同じ種類の集計のための、合計に対する割合のリング。
