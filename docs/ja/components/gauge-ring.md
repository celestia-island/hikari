---
title: ゲージリング
icon: circle-gauge
component:
  layer: layer3
  group: canvas-visualization
  order: 300
  vue: HkGaugeRing
  rust: GaugeRing
---

# GaugeRing

`HkGaugeRing` は同心のパーセントリングを外側から順に積み、任意で中央に数値の読み取りを置きます。各リングは `{ pct, color, trackColor }` で、円周の一部として弧で描かれます。72% のリングはトラックの上に 72% 分の弧が載ったものです。これは「この 1 つの数値がどれだけ埋まっているか」を表す面で、クォータの使用率、予算の消化、キャッシュヒット率、タスクの進捗などに使います。

- 密接に関連するいくつかの割合がまとまっているべきで、数値だけでは上限にどれだけ近いかが示せないときに使います。それらの割合は同じ軸を共有すべきです。ふつうは 100% が「使い切った」を意味する単位です。
- 1 本の線形な量はプログレスバーです。1 つの合計を部分に分けた内訳は [DonutChart](./donut-chart.md)、時間に沿った値は [TrendChart](./trend-chart.md) です。
- Rust 形式は同じコンポーネントで、便利機能が 1 つ余分にあり（`rings` が `None` のときの `pct` / `color` / `trackColor`）、マウント時のアニメーションはありません。

## インポート

```tsx
import { HkGaugeRing } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // GaugeRing, GaugeRingData
use hikari_components::prelude::*; // GaugeRingProps, rsx!, VNode
```

Vue 形式は `HkGaugeRing` で、こちらでは `rings` が必須です。Rust の関数は `GaugeRing(GaugeRingProps { … })` で、`rings` は `Option<Vec<GaugeRingData>>` です。`None` なら単一リングの便利機能を使い、`Some(vec![])` は Vue の「リングをまったく持たない」状態を再現します。`rsx!` の中では他のどのプロップも省略でき、Vue の既定値になります。

## リング、半径、リングの上限

リングは外側から内側へと配置されます。最初の半径は `(size - strokeWidth) / 2` で、以降のリングは `strokeWidth + gap` ずつ内側へ進みます。次の半径が線幅の半分より小さくなる時点でループは**止まります**。小さなゲージでは、重ねて描くのではなく、渡した数より少ないリングが黙って描かれるわけです。`size` は外側の直径で、どちらの側でもルートはちょうど `size × size` になります。

`pct` は上限だけで丸められます（`Math.min(pct, 100)`）。そのため `120` はリングを塗り切って描き、`-20` は負のオフセットを描きます。弧は例外を投げずにトラックの裏へ消えます。これは両側で出荷されている挙動で、「修正」せずに意図的に保っています。

```hikari tsx
import { HkGaugeRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };
const rings = [
  { pct: 72, color: "rgb(var(--color-primary))", trackColor: "rgb(var(--color-text) / 8%)" },
  { pct: 58, color: "rgb(var(--color-success))", trackColor: "rgb(var(--color-text) / 8%)" },
  { pct: 41, color: "rgb(var(--color-warning))", trackColor: "rgb(var(--color-text) / 8%)" },
];

export default () => (
  <div style={frame}>
    <HkGaugeRing rings={rings} size={180} centerValue="72%" centerLabel="Tokens used" />
    <HkGaugeRing rings={[{ pct: 92, color: "rgb(var(--color-error))", trackColor: "rgb(var(--color-text) / 8%)" }]} size={120} centerValue="92%" />
    <HkGaugeRing rings={[]} centerValue="—" />
  </div>
);
```

```hikari rust
let rings = vec![
    GaugeRingData { pct: 72.0, color: "rgb(var(--color-primary))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
    GaugeRingData { pct: 58.0, color: "rgb(var(--color-success))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
    GaugeRingData { pct: 41.0, color: "rgb(var(--color-warning))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
];
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        GaugeRing { rings: Some(rings), size: 180.0, center_value: Some("72%".to_string()), center_label: "Tokens used".to_string() }
        GaugeRing { pct: 92.0, color: "rgb(var(--color-error))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string(), size: 120.0, center_value: Some("92%".to_string()) }
        GaugeRing { rings: Some(vec![]), center_value: Some("—".to_string()) }
    }
}
```

中間のリングだけが 2 つの形式で書き分けられます。Vue には単一リングの略記がなく常に配列を渡し、一方 Rust の `pct` / `color` / `track_color` は `rings` が `None` のときだけ読み取られます。3 番目のゲージはわざと空配列を渡しています。`Some(vec![])` は Vue の `rings={[]}` にあたり、読み取りだけがあってリングのない空のフレームです。

## 中央の読み取り、サイズ、間隔

`centerValue` が見出し（`.hk-gauge-ring-value`）、`centerLabel` がその下のキャプション（`.hk-gauge-ring-label`）です。どちらも空なら描画されず、両方が空なら中央ブロック全体が消えます。他のスロットはありません。中にチャートを入れたゲージは、ホストが 2 つのコンポーネントを重ねたものです。

`strokeWidth`（既定は 8）と `gap`（既定は 6）は px 単位で、`size` に比例して拡大されません。そのため 44px のゲージにリングを 3 本描こうとすると、上のリングの上限によって場所が足りなくなります。上の例のサイズはそれを踏まえて選ばれています。120px のフレームはリング 1 本なら余裕をもって収まりますが、3 本は入りません。

```hikari tsx
import { HkGaugeRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };
const share = (pct: number, color: string) => ({ pct, color, trackColor: "rgb(var(--color-text) / 8%)" });

export default () => (
  <div style={frame}>
    <HkGaugeRing rings={[share(64, "rgb(var(--color-primary))")]} size={96} strokeWidth={12} gap={0} centerLabel="cpu" />
    <HkGaugeRing
      rings={[share(64, "rgb(var(--color-primary))"), share(38, "rgb(var(--color-success))")]}
      size={96}
      strokeWidth={6}
      gap={2}
      centerLabel="cpu"
    />
    <HkGaugeRing
      rings={[share(64, "rgb(var(--color-primary))"), share(38, "rgb(var(--color-success))")]}
      size={96}
      strokeWidth={6}
      gap={8}
      centerLabel="cpu"
    />
  </div>
);
```

```hikari rust
let wide = vec![GaugeRingData { pct: 64.0, color: "rgb(var(--color-primary))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() }];
let pair = vec![
    GaugeRingData { pct: 64.0, color: "rgb(var(--color-primary))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
    GaugeRingData { pct: 38.0, color: "rgb(var(--color-success))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
];
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        GaugeRing { rings: Some(wide), size: 96.0, stroke_width: 12.0, gap: 0.0, center_label: "cpu".to_string() }
        GaugeRing { rings: Some(pair.clone()), size: 96.0, stroke_width: 6.0, gap: 2.0, center_label: "cpu".to_string() }
        GaugeRing { rings: Some(pair), size: 96.0, stroke_width: 6.0, gap: 8.0, center_label: "cpu".to_string() }
    }
}
```

## アニメーションと、ミラーが持たないもの

`animate`（既定は true）はスイープです。Vue は弧を進捗 `0` で描画し、次のフレームでアニメーションバスを通じて `1` に切り替え、弧に `0.8s` の `stroke-dashoffset` トランジションを保ちます。`rings` が変わるとランプが再び始まるので、新しい値は飛び移らずに 0 から掃引されます。

**[D]** Rust ミラーにはランプがありません。そちらの描画パスはリアクティブな状態を保持できない場合があるので、常に落ち着いた `1.0` を渡します。弧には `0.8s` のトランジションが引き続き出力されるため、新しい `pct` を渡す再描画は前回のオフセットからアニメーションします。欠けているのは 0 から始まるマウント時のスイープだけです。`prefers-reduced-motion` はどちらの側でもスタイルシートが扱います。

色はどちらの形式でも `stroke` のプレゼンテーション属性に**加えて**、インラインの `style` 宣言でも指定されます。これは意図的で、どちらのソースにも文書化されています。プレゼンテーション属性の中の `var()` 参照はすべてのエンジンで置換されるわけではなく、そうでない場合 Firefox は宣言を破棄して `stroke: none` を塗ってしまいます。つまり見えないリングになってしまいます。

```hikari tsx
import { HkGaugeRing } from "@celestia-island/hikari";
import { ref } from "vue";

const levels = [12, 47, 88];
const index = ref(0);

export default () => (
  <div style={{ display: "grid", gap: "12px", justifyItems: "start" }}>
    <HkGaugeRing
      rings={[{ pct: levels[index.value] ?? 0, color: "rgb(var(--color-primary))", trackColor: "rgb(var(--color-text) / 8%)" }]}
      size={140}
      centerValue={`${levels[index.value] ?? 0}%`}
      centerLabel="quota"
    />
    <button
      type="button"
      onClick={() => { index.value = ((index.value ?? 0) + 1) % levels.length; }}
    >
      Next value
    </button>
  </div>
);
```

このコンポーネントの Rust カードは、上の宣言的フレームに固定の `pct` を渡したものになるでしょう。スナップショットには実行するハンドラーがないので、対になる例は最初の 2 つのセクションにとどまります。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `rings` | `Array as () => RingData[]` | — | ✓ |
| `size` | `Number` | `140` | — |
| `strokeWidth` | `Number` | `8` | — |
| `gap` | `Number` | `6` | — |
| `centerLabel` | `String` | `""` | — |
| `centerValue` | `String` | `""` | — |
| `animate` | `Boolean` | `true` | — |

### Rust

**プロップ** — `GaugeRing`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `rings` | `Option<Vec<GaugeRingData>>` | `None` | The rings, outermost first (Vue: `rings`, required there). |
| `size` | `f64` | `GAUGE_RING_SIZE (140.0)` | Outer diameter in px (Vue default 140). |
| `stroke_width` | `f64` | `GAUGE_RING_STROKE_WIDTH (8.0)` | Stroke width in px (Vue default 8). |
| `gap` | `f64` | `GAUGE_RING_GAP (6.0)` | Radial gap between rings in px (Vue default 6). |
| `center_label` | `String` | `""` | The read-out's caption (Vue: `centerLabel`, default empty). |
| `center_value` | `Option<String>` | `None` | The read-out's headline (Vue: `centerValue`, default empty). |
| `animate` | `bool` | `true` | Vue default true — see the header for the missing mount ramp. |
| `pct` | `f64` | `0.0` | Single-ring convenience: the drawn share when `rings` is `None`. |
| `color` | `String` | `""` | Single-ring convenience: the progress ink when `rings` is `None`. |
| `track_color` | `String` | `""` | Single-ring convenience: the track ink when `rings` is `None`. |

<!-- api:end -->

## アクセシビリティ

- マークアップのどこにも role もアクセシブル名もありません。SVG は装飾的な図で、読み取りは 2 つの素の `div` です。そのため割合は、ホストが `centerValue` として渡したときだけテキストとして到達可能になります。値が弧の中だけにあるゲージは沈黙します。
- `centerLabel` は DOM 順では値の*後*に来るので、スクリーンリーダーは「72%」のあとに「Tokens used」と読み上げます。読み上げ順が重要な場合は、ラベルに名詞を先に置いてください（`centerValue="used"` にして「used: 72」とするなど）。
- 何もフォーカス可能ではなく、フォーカスを入れることもできません。キーボード経路もツールチップもホバー状態もありません。インタラクティブなクォータ調整には、隣に本物のコントロールが必要です。
- 「リングの残り」とページを隔てているのはトラックの色だけなので、例で使っているのと同じ `trackColor`（`rgb(var(--color-text) / 8%)`）を、その面をテーマ化するホストにも渡してください。

## 関連コンポーネント

- [DonutChart](./donut-chart.md) — 1 つの合計を部分に分けるときに使います。リングがどれだけ埋まっているかだけでなく、個々の部分が重要なときに適しています。
