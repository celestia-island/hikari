---
title: ベクトル場
icon: orbit
component:
  layer: layer3
  group: canvas-visualization
  order: 330
  vue: HkVectorField
---

# VectorField

`HkVectorField` は 1 つの実際の埋め込みベクトルを比較可能な絵にします。各次元が球または立方体の内側の点になり、固定の正投影ビューがその形を canvas 2D の描画面へ投影します。

正・負・ゼロの値はそれぞれ別のテーマ色を使い、点のサイズと不透明度は `|value| / max|value|` に従って 8 段階に分かれるため、768・1024・3072 次元の行が一目で区別できます。

- プロットの下のキャプションは `model` プロップと次元数から作られ（`"DeepSeek Embedding · 768 dims"` のようにロケールのテンプレートを使います）、生の埋め込みとラベルを切り離します。
- 次元数と `shape` が同じなら配置は決定的です。乱数も捏造値も使わないので、同じベクトルは常に同じ場を描きます。
- `null` と `[]` は空の状態（ローカライズされた空状態の文言と破線の輪郭）を描き、`NaN` や無限大の項目は描画されず統計にも数えられません。

## インポート

```tsx
import {
  HkVectorField,
  HVectorField,
  vectorFieldStats,
  vectorFieldPoints,
  vectorFieldFrame,
  type VectorFieldShape,
} from "@celestia-island/hikari";
```

このコンポーネントは Vue 専用（Rust の対応物なし）で、同じパッケージ入口から純粋なヘルパー `vectorFieldStats`、`vectorFieldPoints`、`vectorFieldFrame` と別名 `HVectorField` もエクスポートされます。

## フィールドの描画方法

球は `n` 次元のうち `i` 番目を球面 Fibonacci 格子（Vogel 1979 の黄金角螺旋、Roberts 2018 で再訪）に、立方体はそれを基数 2・3・5 の 3D Halton 系列（Halton 1960）に置きます。どちらのビューも固定の正投影（ヨー 45°、続くピッチ `atan(1 / sqrt(2))`）を共有し、立方体を球と同じ単位円盤に収めます。

- 値は点の位置を動かさず、符号（負・ゼロ・正の 3 色）と 8 段階の大きさの階段で表され、強い次元が弱い次元の上に読み取れる状態で残ります。
- テーブル行では `size={40}` と `:show-caption="false"` で `HkVectorField` を 1 つ置き、詳細パネルではより大きい `size` を使って既定のキャプションを残せます。
- canvas は `--hk-vector-field-ink-positive`、`--hk-vector-field-ink-negative`、`--hk-vector-field-ink-zero`、`--hk-vector-field-ink-frame` を読むため、描画はハードコード色なしで明暗テーマに従います。

```hikari tsx
import { HkVectorField } from "@celestia-island/hikari";

const wave = (dimensions: number, scale: number): number[] =>
  Array.from({ length: dimensions }, (_, index) => scale * Math.cos(index * 1.7));

const samples = [
  { model: "DeepSeek Embedding", vector: wave(1024, 2), shape: "sphere" as const },
  { model: "Qwen Embedding", vector: wave(768, 1.2), shape: "cube" as const },
  { model: "Unembedded", vector: null, shape: "sphere" as const },
];

export default () => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "flex-start" }}>
    {samples.map((sample) => (
      <HkVectorField
        key={sample.model}
        vector={sample.vector}
        model={sample.model}
        shape={sample.shape}
        size={140}
      />
    ))}
  </div>
);
```

`vector={null}` または `vector={[]}` を渡すと、ローカライズされた空状態のキャプションと破線の空輪郭が描かれ、`canvas` 要素は作られません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `vector` | <code>Array as PropType&lt;readonly number[] &#124; null&gt;</code> | `null` | — |
| `model` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `shape` | `String as PropType<VectorFieldShape>` | `"sphere"` | — |
| `size` | `Number` | `64` | — |
| `ariaLabel` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `showCaption` | `Boolean` | `true` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `(value: number) => value.toFixed(3)` | — |

<!-- api:end -->

## アクセシビリティ

- プロットは `role="img"` で、`ariaLabel` が渡されたときはそれを、なければ次元数・最小・最大・平均・L2 ノルムのローカライズされた要約をアクセシブル名に使います。
- キャプションと要約は hikari の 11 ロケール `hikari::vectorField.*` のキーから作られます。ホストは `ariaLabel` でプロット名を覆い、`formatValue` で要約の数値を整形できます。
- canvas 自体は `aria-hidden="true"` で、空の状態ではプロットのアクセシブル名がすでに空状態を表すのでキャプションも支援技術から隠します。
- 1 行の全次元が 1 つの canvas を共有するため、数百から数千次元の行が数十あっても次元ごとの DOM ノードは増えません。`ResizeObserver` とリスナーの解除が再描画を可視レイアウトの範囲に保ちます。

## 関連コンポーネント

- [CalendarHeatmap](./calendar-heatmap.md) は時間に沿った値のグリッドを表示します。ベクトル場は同じ考えを 1 つのベクトルの次元に適用したものです。
- [GaugeRing](./gauge-ring.md) は、このコンポーネントがテキスト要約で示す統計量のための簡潔な単一値表示です。
