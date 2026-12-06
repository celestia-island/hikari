---
title: カレンダーヒートマップ
icon: calendar-range
component:
  layer: layer3
  group: canvas-visualization
  order: 290
  vue: HkCalendarHeatmap
  rust: CalendarHeatmap
---

# CalendarHeatmap

`HkCalendarHeatmap` は GitHub 風のカレンダーヒートマップです。1 日につき 1 つの正方形、月曜始まりの曜日レール、月のマーカー、そしてデータのふりを決してしない 2 種類の灰色セルで構成されます。強度は呼び出し側が選ぶのではなく値から導かれます。ある日のレベルは `ceil(value / max * 4)` を `1…4` に丸めたもので、0 または負の日はレベル `0` です。これは空を表す淡い塗りで、primary トークンのはしごとは意図的に違う色になっています。

- 「ここ数週間あるいは数か月、日ごとにどうだったか」が問いであるときに使います。利用量、支出、インシデント、チェックインなどです。系列は密であること（古い順 → 新しい順、0 埋め、今日を含む）が求められます。取得は呼び出し側の仕事で、このコンポーネントはグリッドを担当します。
- 描画するのは **span 要素だけ**で、`<svg>` も canvas も使いません。そのため各セルはホストが問い合わせたりスタイルを当てたりできる本物の要素です。
- 合計に占める 1 つの数値は [GaugeRing](./gauge-ring.md)、分単位のローリングウィンドウ上の系列は [TrendChart](./trend-chart.md) です。

## インポート

```tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CalendarHeatmap, HeatmapDay
use hikari_components::prelude::*; // CalendarHeatmapProps, rsx!, VNode
```

どちらの形式も、素のデータを入れて DOM を出すだけです。1 日はどちらの側でも `{ date, value }` で、`date` は ISO 形式の `YYYY-MM-DD` 文字列です。`rsx!` の中ではどのプロップも省略できます。`days` が空のときは例外を投げずに空のグリッドを描画します。

## 密な系列、ギャップ、強度スケール

`days` は系列、`first` はアカウントの最初のアクティビティ日（記録がなければ `null`）、そして *今日* がウィンドウを閉じます。今日は Vue 形式では暗黙に与えられ、Rust 形式では `today` プロップで渡します。グリッドは先頭を最初の月曜日まで、末尾を日曜日まで埋めるので、月の途中から始まるウィンドウでも完全なカレンダーグリッドに収まります。セルは 3 種類に分かれます。

- **day** — 実際の値を持ち、レベルの段階色で塗られます。
- **gap before** — `first` より前の日付です。アカウントがまだ存在していませんでした。
- **gap after** — `today` より後の日付です。ウィンドウがまだそこに達していません。

### 3 種類のセルの描き分け

ギャップは `data-gap` と `aria-hidden="true"` を持つ薄暗いセルです。Vue 側では `tooltip` スロットがあるときにホバー対象にもなります。「この日付のデータはない」もひとつの答えだからです。サーバーが実際に送出した日付は、`today` より後であっても**決して**暗くされません。時計がずれた環境で先まで走っている系列は、そのデータを保ちます。

`max` はウィンドウをまたいで強度スケールを固定します。省略すると最大値は `days` から導かれるため、静かな月と忙しい月は別々のスケールで塗られてしまいます。範囲を切り替えるホストはピーク値を渡して、色が比較可能なままになるようにしてください。

```hikari tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const START = Date.UTC(2026, 0, 5); // Mon 2026-01-05
const frame: CSSProperties = { width: "780px" };

const days: HkCalendarHeatmapDay[] = [];
for (let i = 0; i < 12 * 7; i += 1) {
  const date = new Date(START + i * 86_400_000).toISOString().slice(0, 10);
  const weekday = new Date(START + i * 86_400_000).getUTCDay();
  const value = weekday === 0 || weekday === 6 ? 0 : ((i * 37) % 11) * 12;
  days.push({ date, value });
}

export default () => (
  <div style={frame}>
    <HkCalendarHeatmap days={days} first="2026-01-05" max={480} unit="calls" />
  </div>
);
```

```hikari rust
// Mon 2026-01-05 forward, one dense row per day (weekends zero-filled).
// Seven rows per Monday, weekends zero-filled. `heatmap_week` is the one
// helper both Rust examples share; it is plain date arithmetic on the ISO
// string, so a sample never needs a clock.
fn heatmap_week(monday: &str, week: usize) -> Vec<HeatmapDay> {
    let day_of_month = monday[8..10].parse::<usize>().unwrap_or(1);
    (0..7)
        .map(|offset| {
            let value = match offset {
                5 | 6 => 0.0,
                _ => (((week * 7 + offset) * 37) % 11) as f64 * 12.0,
            };
            HeatmapDay {
                date: format!("{}{:02}", &monday[..8], day_of_month + offset),
                value,
            }
        })
        .collect()
}

let starts = [
    "2026-01-05", "2026-01-12", "2026-01-19", "2026-01-26", "2026-02-02", "2026-02-09",
    "2026-02-16", "2026-02-23", "2026-03-02", "2026-03-09", "2026-03-16", "2026-03-23",
];
let days: Vec<HeatmapDay> = starts
    .iter()
    .enumerate()
    .flat_map(|(week, monday)| heatmap_week(monday, week))
    .collect();
rsx! {
    div { style: "width:780px",
        CalendarHeatmap {
            days,
            first: Some("2026-01-05".to_string()),
            max: Some(480.0),
            today: Some("2026-03-29".to_string()),
            unit: "calls".to_string(),
        }
    }
}
```

`today` は Rust 側ではプロップで（ホストとそのテストが時計を固定できます）、**Vue 側ではプロップでさえありません**。Vue は再計算のたびに UTC の日付を読み取ります。ミラーのヘッダーはこれを文書化された差分として記録しています。上の TSX カードが何も渡さず、Rust のカードが明示的な日付を固定しているのはそのためです。`unit` はセルの title（「March 4, 2026 · 120 calls」など）を飾るだけで、それ以外のどこにも描画されません。

## 凡例、ツールバー、スクロール

先頭の行は凡例（「Less」、5 つの見本スウォッチ、「More」）と、その右にホストが `toolbar` スロットへ置いたものです。範囲タブはこのスロットに置くのが定位置です。コンポーネント自体に範囲の概念はなく、渡された密な系列をそのまま描きます。

ストリップはライブラリ独自のオーバーレイスクロールバーで横スクロールし、ネイティブのスクロールバーは使いません。既定では**最も新しい日から開きます**（`anchor="end"` がこのミラーに組み込まれた Vue の既定値です）。1 年分のグリッドがそうでないと色の薄い最も古い端から始まってしまうからです。Vue 形式は `anchor` を公開して `start` に戻せるようにし、`days` が変わるたびに終端に再配置します。

```hikari tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";
import { ref } from "vue";

const START = Date.UTC(2026, 1, 2); // Mon 2026-02-02

function build(weeks: number): HkCalendarHeatmapDay[] {
  const out: HkCalendarHeatmapDay[] = [];
  for (let i = 0; i < weeks * 7; i += 1) {
    const date = new Date(START + i * 86_400_000).toISOString().slice(0, 10);
    out.push({ date, value: ((i * 13) % 9) * 4 });
  }
  return out;
}

const weeks = ref(26);
const series = build(26);

const tabs = [
  { label: "26 weeks", weeks: 26 },
  { label: "52 weeks", weeks: 52 },
];

export default () => (
  <div style={{ width: "700px" }}>
    <HkCalendarHeatmap
      days={series}
      first="2026-02-02"
      unit="requests"
      v-slots={{
        toolbar: () => (
          <div style={{ display: "flex", gap: "6px" }}>
            {tabs.map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => { weeks.value = tab.weeks; }}
                aria-pressed={weeks.value === tab.weeks}
              >
                {tab.label}
              </button>
            ))}
          </div>
        ),
      }}
    />
  </div>
);
```

```hikari rust
fn heatmap_week(monday: &str, week: usize) -> Vec<HeatmapDay> {
    let day_of_month = monday[8..10].parse::<usize>().unwrap_or(1);
    (0..7)
        .map(|offset| HeatmapDay {
            date: format!("{}{:02}", &monday[..8], day_of_month + offset),
            value: (((week * 7 + offset) * 13) % 9) as f64 * 4.0,
        })
        .collect()
}

let days: Vec<HeatmapDay> = ["2026-02-02", "2026-02-09", "2026-02-16", "2026-02-23"]
    .iter()
    .enumerate()
    .flat_map(|(week, monday)| heatmap_week(monday, week))
    .collect();
rsx! {
    div { style: "width:700px",
        CalendarHeatmap {
            days,
            first: Some("2026-02-02".to_string()),
            today: Some("2026-08-01".to_string()),
            unit: "requests".to_string(),
            toolbar: Some(rsx! {
                div { style: "display:flex;gap:6px",
                    Button { size: ButtonSize::Sm, "26 weeks" }
                    Button { size: ButtonSize::Sm, "52 weeks" }
                }
            }),
        }
    }
}
```

ツールバーはどちらの側でも素のスロットです。Rust は組み立て済みの `Element` を 1 つ、Vue はレンダー関数を受け取ります。どちらの形式もスロットに状態は与えません。範囲切り替えはホスト自身の `ref` で管理します。

## ホバー時のツールチップと、ミラーが省くもの

Vue の `tooltip` スロットは、グリッド全体で**共有される 1 つのテレポートされたホバーポップアップ**の内容を決めます（ペイロードは `{ cell }` で、グリッドが描画するのと同じ `CalendarCell`）。これは 1 年幅になると効いてきます。セルごとに素朴にポップオーバーを置くと約 370 個もマウントされてしまうので、コンポーネントは 1 つだけを持ち、表示中はフレームごとにアンカーを付け替えます。スロットがなければ従来の挙動です。日のセルはネイティブの `title` を持ち、ギャップのセルは何も言いません。

Rust ミラーには**ツールチップスロットもポップアップのランタイムもありません**。日のセルは同じアクセシブルな `title` を持ち（同じテンプレートから生成し、クレートの日付層が供給する CLDR 名を使います）、ギャップのセルは沈黙したままです。`anchor` プロップもなく、ストリップは常に最も新しい日から開きます。

移植の前に知っておく価値のある違いがもう 2 つあります。

- **ロケール。** Vue は UTC タイムゾーンを明示して `Intl.DateTimeFormat` で整形します。Rust は `hikari_i18n` の CLDR ベースの `DateLocale` で整形し、`language` プロップ（`None` = i18n コンテキストの言語）で選びます。Vue に `language` プロップはなく、自身のコンテキストに従います。
- **`aria-label` の要約。** どちらも同じ i18n キーファミリー（`components.hk.calendarHeatmap.*` / `hikari::calendarHeatmap.*`）から「Daily usage across N weeks」を組み立てるので、2 つのグリッドは同じ文を読み上げます。

```hikari tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";

const START = Date.UTC(2026, 3, 6); // Mon 2026-04-06

const days: HkCalendarHeatmapDay[] = Array.from({ length: 35 }, (_, i) => ({
  date: new Date(START + i * 86_400_000).toISOString().slice(0, 10),
  value: i % 5 === 0 ? 0 : (i % 7) * 3,
}));

const describe = (cell: { kind: string; date: string; value?: number }): string =>
  cell.kind === "day" ? `${cell.date}: ${cell.value ?? 0} builds` : `${cell.date}: no data`;

export default () => (
  <div style={{ width: "520px" }}>
    <HkCalendarHeatmap
      days={days}
      first="2026-04-06"
      unit="builds"
      v-slots={{
        tooltip: ({ cell }: { cell: { kind: string; date: string; value?: number } }) => (
          <span>{describe(cell)}</span>
        ),
      }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `days` | `Array as PropType<HkCalendarHeatmapDay[]>` | — | ✓ |
| `first` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `unit` | `String` | `""` | — |
| `max` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |
| `cellSize` | `Number` | `14` | — |
| `cellGap` | `Number` | `3` | — |
| `anchor` | <code>String as PropType&lt;"start" &#124; "end"&gt;</code> | `"end"` | — |

### Rust

**プロップ** — `CalendarHeatmap`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `days` | `Vec<HeatmapDay>` | `[]` | The dense daily series, oldest → newest, inclusive of today. |
| `first` | `Option<String>` | `None` | The account's first activity date (Vue: `first`, null = never). |
| `unit` | `String` | `""` | The unit the legend/tooltip names ("" = unitless values). |
| `max` | `Option<f64>` | `None` | Peak day pinned across windows; `None` derives it from `days`. |
| `cell_size` | `f64` | `14.0` | Square-cell scale (Vue: `cellSize`, default 14). |
| `cell_gap` | `f64` | `3.0` | Gap between cells (Vue: `cellGap`, default 3). |
| `today` | `Option<String>` | `None` | The UTC "today" the window is clamped against (Vue calls `todayIso()`); `None` = the host's UTC today. |
| `language` | `Option<hikari_i18n::Language>` | `None` | The label locale; `None` = the i18n context's active language. |
| `toolbar` | `Option<Element>` | `None` | The `toolbar` slot, right of the legend (range tabs / controls). |

<!-- api:end -->

## アクセシビリティ

- グリッドは `role="img"` で、範囲を表す `aria-label`（「Daily usage across N weeks」）を持ち、曜日レールは `aria-hidden` です。したがってスクリーンリーダーの利用者が得るのは要約の 1 文だけで、370 個のセルではありません。数値が重要なときは別の場所にも提示してください。
- ギャップのセルはどちらの側でも `aria-hidden="true"` です。そのため「アカウントが存在する前はデータがない」は視覚だけの区別になります。同じ `aria-hidden` がそれらを読み上げ順から完全に外しています。
- 日のセルが持つのは `aria-label` ではなく `title` です。ツールチップのテキストはスクリーンリーダーにはセルの名前ではなく説明として届き、個々のセルを名前で指せるようにする role はありません。
- Rust 形式のローカライズされたセル title は、Vue 形式と同じテンプレート（`{date} · {n} {unit}` / `{date} · {n}`）から生成されるので、片側で読んだ title はもう片側と同じことを伝えます。
- ストリップは最も新しい日から開きます。キーボード利用者は横スクロールされた領域に入ることになるので、見たい範囲をドラッグせずに到達できるようにしておいてください。

## 関連コンポーネント

- [GaugeRing](./gauge-ring.md) — 1 つの数値についての同じ「合計に占める割合」の読み取りで、日ごとのグリッドがページには履歴として多すぎるときに使います。
