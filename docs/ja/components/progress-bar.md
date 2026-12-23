---
title: プログレスバー
icon: arrow-right-to-line
component:
  layer: layer1
  group: feedback
  order: 20
  vue: HkProgressBar
  rust: ProgressBar
---

# ProgressBar

`HkProgressBar` は水平なプログレストラックです。角丸のレールの中に 1 本の塗りがあり、3 色のステータスインク、3 段階のトラック高さ、任意のキャプション行、さらに「1 つの作業がどこまで進んだか」ではなく「全体がどう分かれているか」を示すバー向けのセグメントモードを備えます。

- 丸いタイルの中に比率を 1 つ収めるもの（スコア、クォータのバッジ、ツールバー内のアップロードリングなど）は [HkProgressRing](./progress-ring.md) です。トラックでは細すぎて読めないサイズでも判別できます。
- 所要時間のわからない処理は [HkSpinner](./spinner.md) か、[HkLoadingVeil](./loading-veil.md) の本体で知らせます。`value` のないバーはすでに不確定スイープを描きますが、何が起きているかについては何も語りません。

## インポート

```tsx
import { HkProgressBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProgressBar, ProgressBarStatus, ProgressBarSize, ProgressBarSegment
use hikari_components::prelude::*; // rsx!, VNode
```

## 値、セカンダリ、ステータス

`value` は `max`（デフォルトは `100`）を基準に読まれ、0〜100% にクランプされるので、呼び出し側はバイト数でも行数でも分でも渡し、計算はバーに任せられます。`secondary` は主塗りの背後にバッファの塗りを描きます。アップロードの形で、淡い塗りがサーバーに確認済みの部分です。`status` はインクを選び、`loading`（デフォルト）、`done`、`error` のいずれかです。最後の段階では `size="md"` も示しています（3 段階のトラック高さ `xs`、`sm`（デフォルト）、`md` のひとつで、詳しくは後述のサイズで説明します）。

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar value={40} />
    <HkProgressBar value={60} secondary={80} />
    <HkProgressBar value={100} status="done" />
    <HkProgressBar value={30} status="error" size="md" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar { value: Some(40.0) }
        ProgressBar { value: Some(60.0), secondary: Some(80.0) }
        ProgressBar { value: Some(100.0), status: ProgressBarStatus::Done }
        ProgressBar { value: Some(30.0), status: ProgressBarStatus::Error, size: ProgressBarSize::Md }
    }
}
```

## サイズとラベル行

`size` はレールの高さを決め、`xs`、`sm`（デフォルト）、`md` の 3 段階があります。`showLabel` を指定するとトラックの上にキャプション行が入ります。デフォルトでは丸めたパーセント値で、`label` を指定すればその内容になります。ジョブ名や「20 ファイル中 12」といった文言はこうして入れます。`value` を指定しなければ、代わりにトラックが不確定スイープを描きます（後述の最後の段階）。

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar value={12} max={40} size="xs" />
    <HkProgressBar value={12} max={40} size="sm" showLabel label="Uploading photos" />
    <HkProgressBar value={12} max={40} size="md" showLabel />
    <HkProgressBar />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar { value: Some(12.0), max: 40.0, size: ProgressBarSize::Xs }
        ProgressBar {
            value: Some(12.0),
            max: 40.0,
            size: ProgressBarSize::Sm,
            show_label: true,
            label: Some("Uploading photos".to_string()),
        }
        ProgressBar { value: Some(12.0), max: 40.0, size: ProgressBarSize::Md, show_label: true }
        ProgressBar {}
    }
}
```

## セグメント

`segments` を指定すると、トラックはブロック表示に切り替わります。各要素は全体に対するパーセント値で、指定した順に左から右へ並び、色には任意の CSS 色が使えます（`rgb(var(--x) / a)` の空白区切り構文も含むので、CSS 変数が解決されます）。要素の合計が 100 を超えてはいけません。セグメントモードは `status` を無視し、出力すべき単一の値も持たないため、明示的な `label` だけが表示されます。Rust では空のベクタを渡しても、Vue の空配列とまったく同じくこのモードが選ばれます。

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const parts = [
  { value: 50 },
  { value: 25, color: "rgb(34 197 94)" },
  { value: 15, color: "rgb(59 130 246 / 0.6)" },
];
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar segments={parts} size="md" showLabel label="Storage by account" />
    <HkProgressBar segments={[{ value: 70 }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar {
            size: ProgressBarSize::Md,
            show_label: true,
            label: Some("Storage by account".to_string()),
            segments: Some(vec![
                ProgressBarSegment { value: 50.0, ..Default::default() },
                ProgressBarSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressBarSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246 / 0.6)".to_string()),
                    ..Default::default()
                },
            ]),
        }
        ProgressBar {
            segments: Some(vec![ProgressBarSegment { value: 70.0, ..Default::default() }]),
        }
    }
}
```

## アクセシビリティ

- トラックは独自の ARIA ロールを持ちません。数値を示すバーは、その数値をテキストでも伝えなければなりません。塗りの幅に任せず、`showLabel` と独自の `label`（「40 ファイル中 12」など）を使ってください。
- ステータスのインクだけに頼らないでください。`done` と `error` は、塗りの色だけが違いなので、周囲の文言やキャプションでも述べてください。
- 不確定スイープは進捗についても所要時間についても何も伝えません。何が実行中なのかを短い 1 行のテキストで添えてください。
- セグメントは 1 つの全体を飾る断片です。支援技術はブロックの幅を合計できないので、合計を表すキャプションをバーに付けてください。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `value` | `Number` | `null` | — |
| `secondary` | `Number` | `null` | — |
| `max` | `Number` | `100` | — |
| `status` | `String as PropType<ProgressBarStatus>` | `"loading"` | — |
| `size` | <code>String as PropType&lt;"xs" &#124; "sm" &#124; "md"&gt;</code> | `"sm"` | — |
| `showLabel` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `segments` | `Array as PropType<HProgressBarSegment[]>` | `undefined` | — |
| `overValue` | `Number` | `null` | — |
| `overspendLabel` | `String` | `undefined` | — |
| `overspendTone` | `String as PropType<OverspendTone>` | `"muted"` | — |
| `ghost` | `Boolean` | `false` | — |
| `debounceMs` | `Number` | `0` | — |
| `monotone` | `Boolean` | `false` | — |

### Rust

**プロップ** — `ProgressBar`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `value` | `Option<f64>` | `None` | Determinate fill percentage input, scaled by `max`. |
| `secondary` | `Option<f64>` | `None` | Secondary (buffered) fill behind the primary one. |
| `max` | `f64` | `100.0` | The `value`/`secondary` scale denominator (default 100). |
| `status` | `ProgressBarStatus` | `ProgressBarStatus::Loading` | Fill ink. |
| `size` | `ProgressBarSize` | `ProgressBarSize::Sm` | Track size (`data-size`). |
| `show_label` | `bool` | `false` | Render the label line above the track. |
| `label` | `Option<String>` | `None` | Explicit label text; when empty the rounded percentage shows (and segments mode shows nothing without it). |
| `segments` | `Option<Vec<ProgressBarSegment>>` | `None` | Segmented mode: when `Some` (an empty vec included) the track renders one block per segment instead of the value/secondary fills. |
| `over_value` | `Option<f64>` | `None` | Overspend amount, in the same unit as `value`/`max`: how far the measured quantity runs past `max`. |
| `overspend_label` | `Option<String>` | `None` | Caption for the overspend stretch ("超支 0.8 度"). |
| `overspend_tone` | `ProgressBarOverspendTone` | `ProgressBarOverspendTone::Muted` | Overspend block tone; see `ProgressBarOverspendTone`. |
| `ghost` | `bool` | `false` | Trailing ghost layer (determinate value mode): a half-strength primary fill under the solid one, whose width rides the trail position prop. |
| `debounce_ms` | `u32` | `0` | Debounce window (ms) for value changes, host-side: the first change of a burst applies immediately, everything landing inside the window coalesces into one trailing apply. |
| `monotone` | `bool` | `false` | Hold the displayed value at its running maximum - progress only ever moves forward while the pass runs; a None value clears the hold. |
| `trail` | `Option<f64>` | `None` | The ghost layer's position in pct units, as animated by the host's clock (exponential approach toward value). |

<!-- api:end -->

## 関連コンポーネント

- [HkProgressRing](./progress-ring.md) — 同じ比率を円弧で表したもの。バッジやコンパクトなタイル向けです。
- [HkSpinner](./spinner.md) — 測れる幅を持たない処理のためのインラインのビジー表示です。
- [HkLoadingVeil](./loading-veil.md) — ページ全体が待機しているときのブロッキングオーバーレイです。
- [HkSkeleton](./skeleton.md) — まだ読み込み中のコンテンツのプレースホルダーの形です。
- [HkEmptyState](./empty-state.md) — 読み込みが終わったものの中身が空だったときに領域が示すものです。
