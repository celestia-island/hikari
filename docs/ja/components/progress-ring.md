---
title: ProgressRing プログレスリング
icon: circle-dot-dashed
component:
  layer: layer1
  group: feedback
  order: 30
  vue: HkProgressRing
  rust: ProgressRing
---

# ProgressRing

`HkProgressRing` は円形のプログレスアークです。任意の中央部の周りにストロークで描くリングで、サイズはピクセルで指定し、`success` / `exception` のインク、任意の背景トラック、中央に寄せたパーセント表示、そして中央に呼び出し側が任意の内容を置けるスロットを備えます。

- 長さとして読める比率（実際のステップのあるジョブ、ファイル転送、ストレージの内訳など）は [HkProgressBar](./progress-bar.md) の出番です。残りのトラックはひと目で判断できます。
- 測れる割合のない処理には描くべきアークがありません。ゼロで止まったリングではなく、[HkSpinner](./spinner.md) を使ってください。

## インポート

```tsx
import { HkProgressRing } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProgressRing, ProgressRingVariant, ProgressRingSegment
use hikari_components::prelude::*; // rsx!, VNode
```

## 値、サイズ、バリアント

`value` は 0〜100 のパーセント値です。呼び出し側がすでに丸めた数値を持っている場合は `pct` がそれを上書きします。`size` は外径のピクセル値で、`strokeWidth` は帯の太さです。形状はこの 2 つから計算されるので、どんな組み合わせでもきれいなリングが描けます。`variant` はアークの色を変え、`normal`（デフォルト）、`success`、`exception` のいずれかです。`showTrack` は背景の円を描きます。リングを独自のダイヤルの上に置くときはオフにしてください。

```hikari tsx
import { HkProgressRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing value={25} />
    <HkProgressRing value={60} variant="success" />
    <HkProgressRing value={80} variant="exception" size={80} strokeWidth={6} />
    <HkProgressRing value={45} showTrack={false} size={64} strokeWidth={10} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing { value: 25.0 }
        ProgressRing { value: 60.0, variant: ProgressRingVariant::Success }
        ProgressRing { value: 80.0, variant: ProgressRingVariant::Exception, size: 80.0, stroke_width: 6.0 }
        ProgressRing { value: 45.0, show_track: false, size: 64.0, stroke_width: 10.0 }
    }
}
```

## 中央部

`showLabel` はリングの直径の 5 分の 1 のサイズで、丸めたパーセント値を表示します。デフォルトスロットを使うとそこが独自の内容に置き換わります。転送が終わったときのチェックグリフ、件数、キャプションなどで、数値だけではリングが何を測っているのか伝わらないときに選ぶ形です。Rust のミラーではそのスロットは `overlay` 要素プロップで、overlay があれば Vue とまったく同じく組み込みのラベルが抑制されます。

```hikari tsx
import { HkProgressRing, HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing value={72} showLabel />
    <HkProgressRing value={100} variant="success">
      <HkIcon name="Check" size={24} />
    </HkProgressRing>
    <HkProgressRing value={38} size={96} strokeWidth={10}>
      <span>38/100</span>
    </HkProgressRing>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing { value: 72.0, show_label: true }
        ProgressRing {
            value: 100.0,
            variant: ProgressRingVariant::Success,
            overlay: Some(rsx! { Icon { icon: MdiIcon::Check, size: 24 } }),
        }
        ProgressRing { value: 38.0, size: 96.0, stroke_width: 10.0, overlay: Some(rsx! { span { "38/100" } }) }
    }
}
```

## セグメント

`segments` を指定すると、1 本の塗りではなく要素ごとに 1 本のアークが描かれます。各値はリング全体に対するパーセント値で、アークは端から端へ並び、隣り合うアークの間には 1 パーセント分のすき間が空けられるので決して接しません。値は 100% までの残り分にクランプされ、何も残らないアークは省略されます。このモードでは `value`、`pct`、`variant` は無視され、アクセシブルな合計値はセグメントの和になります。色はインラインの `stroke` で渡されるため、`rgb(var(--x) / a)` も解決されます。

```hikari tsx
import { HkProgressRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const parts = [
  { value: 45 },
  { value: 25, color: "rgb(34 197 94)" },
  { value: 15, color: "rgb(59 130 246)" },
];
const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing segments={parts} showLabel size={120} />
    <HkProgressRing segments={parts} showTrack={false} size={72} strokeWidth={8} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing {
            show_label: true,
            size: 120.0,
            segments: Some(vec![
                ProgressRingSegment { value: 45.0, ..Default::default() },
                ProgressRingSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressRingSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246)".to_string()),
                    ..Default::default()
                },
            ]),
        }
        ProgressRing {
            show_track: false,
            size: 72.0,
            stroke_width: 8.0,
            segments: Some(vec![
                ProgressRingSegment { value: 45.0, ..Default::default() },
                ProgressRingSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressRingSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246)".to_string()),
                    ..Default::default()
                },
            ]),
        }
    }
}
```

## アクセシビリティ

- ルートは `progressbar` です。`aria-valuenow`（パーセント値、またはセグメントの合計）、最小値 0、最大値 100 を公開するので、リングが読めるようになるための別個のキャプションは要りません。
- アークは完全な円からダッシュオフセットで切り出されます。つまり値はどのピクセルサイズでもズームや印刷に耐え、リングは数値を伝えるのに色だけに頼る部分がありません。
- セグメントモードでは合計が小数第 1 位に丸められ 100 にクランプされます。アーク自体は個別には読み上げられません。
- リングはインタラクティブではありません。フォーカスもキーボード入力も受け取りません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `value` | `Number` | `0` | — |
| `pct` | `Number` | `undefined` | — |
| `size` | `Number` | `120` | — |
| `strokeWidth` | `Number` | `8` | — |
| `variant` | <code>String as PropType&lt;"normal" &#124; "success" &#124; "exception"&gt;</code> | `"normal"` | — |
| `showLabel` | `Boolean` | `false` | — |
| `showTrack` | `Boolean` | `true` | — |
| `segments` | `Array as PropType<HProgressRingSegment[]>` | `undefined` | — |

### Rust

**プロップ** — `ProgressRing`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Ring value 0-100 (Vue default 0). |
| `pct` | `Option<f64>` | `None` | Explicit percentage override (Vue: `pct` wins over `value`). |
| `size` | `f64` | `120.0` | Outer ring diameter in px (default 120). |
| `stroke_width` | `f64` | `8.0` | Stroke width in px (default 8). |
| `variant` | `ProgressRingVariant` | `ProgressRingVariant::Normal` | Fill ink flavor. |
| `show_label` | `bool` | `false` | Render the centered percentage label (suppressed when `overlay` is present, like Vue's default-slot check). |
| `show_track` | `bool` | `true` | Render the background track circle (false for overlay-only use). |
| `segments` | `Option<Vec<ProgressRingSegment>>` | `None` | Segmented mode: when `Some` (an empty vec included) each segment is its own arc; `value`/`pct`/`variant` are ignored. |
| `overlay` | `Option<Element>` | `None` | Centered overlay content (Vue: the default slot). |

<!-- api:end -->

## 関連コンポーネント

- [HkProgressBar](./progress-bar.md) — 同じ比率をトラックで表したもの。セグメントとキャプション行を備えます。
- [HkSpinner](./spinner.md) — リングだと止まって見えてしまう場面の、不定のビジー表示です。
- [HkSkeleton](./skeleton.md) — リングが測っているもののプレースホルダーの形です。
- [HkEmptyState](./empty-state.md) — 待機が何もなく終わったときに示すパネルです。
- [HkIconButton](./icon-button.md) — リングをボタンの内側に置きたいときの、アイコンだけのトリガーです。
