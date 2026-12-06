---
title: レンジリボン
icon: waves
component:
  layer: layer3
  group: canvas-visualization
  order: 320
  vue: HkRangeRibbon
---

# RangeRibbon

`HkRangeRibbon` は、ホストから渡された 1 つの系列から投影した 2 層のシーケンスリボンのウォーターフォールです。上の層（`data-layer="minimap"`）はコンパクトなストリップで、各レーンの区間を**ドメイン**でクリップして塗り、ウィンドウには決して追随しないので、いま見ている場所がどこかを常に特定できます。ブラシの面、ウィンドウの枠、外側の 2 枚のスクリム、両端のハンドル、リセットボタンはこの層が持ちます。下の層（`data-layer="detail"`）はより背の高いレーン一覧で、選択中のウィンドウに注目し、トラックがそのウィンドウに正規化されます。

- 長いシーケンスに見ておくべき構造があるときに使います。リプレイのフレーム、スケジュールの枠、予算の推移などで、読者が全体を失わずに一部分の範囲を選ぶ必要がある場合です。
- リボンは**内容の語彙を持ちません**。`lanes` は行の構造、`segments` はその部品、`domain` はそれらを測る軸です（既定は `[0, 1]`、おなじみの 0%…100%）。
- `minimal` モードは、レーン行も detail 層もない素の両側ハンドル付きレンジバーで、チャートではなくフォームの値に向きます。単純な進捗量は `HkProgressBar`、時系列チャートは [TrendChart](./trend-chart.md) です。

## インポート

```tsx
import {
  HkRangeRibbon,
  type RibbonLane,
  type RibbonSegment,
  type RibbonTone,
} from "@celestia-island/hikari";
```

`HkRangeRibbon` には **Rust の対応物がありません**。クレートは `RangeRibbon` を出荷していないので、Rust のページでは Vue アイランドをホストしたときにしかバーを利用できません。そのため以下の 3 セクションはすべて TSX のフェンスです。

## レーン、セグメント、ドメイン軸

レーンは `{ key, label }` で、セグメントは `{ id, lane, start, end, label }` に、任意の `tone`（`success` / `secondary` / `warning` / `error` / `muted`）、`status`（`pending` / `error`）、スタイリング用のフックとして `data-kind` で前方に流される自由形式の `kind`、ホバー時やフォーカス時に表示される `tip` カード（`{ title, lines? }`）を加えたものです。

`start` と `end` は**呼び出し側のドメイン軸上の絶対座標**で、ズームされたビューの割合ではありません。`[0.35, 0.67]` のウィンドウは、ドメインがどこに置かれていても detail を 0 で始めて 100% で終わらせます。既定の軸ならその座標はおなじみの 35%…67% です。ドメインの外の内容は切り捨てられ、ドメイン内で内容が埋めない空間は空白のまま残ります。10% の助走は単なる 10% の空白の助走です。

```hikari tsx
import { HkRangeRibbon, type RibbonLane, type RibbonSegment } from "@celestia-island/hikari";
import { ref } from "vue";

const lanes: RibbonLane[] = [
  { key: "edge-eu", label: "edge-eu" },
  { key: "edge-us", label: "edge-us" },
  { key: "edge-apac", label: "edge-apac" },
];

const segments: RibbonSegment[] = [
  { id: "eu-1", lane: "edge-eu", start: 0, end: 0.22, label: "deploy", tone: "success" },
  { id: "eu-2", lane: "edge-eu", start: 0.22, end: 0.35, label: "drain", tone: "warning" },
  { id: "eu-3", lane: "edge-eu", start: 0.35, end: 0.72, label: "steady", tone: "success" },
  { id: "us-1", lane: "edge-us", start: 0.05, end: 0.28, label: "deploy", tone: "success" },
  { id: "us-2", lane: "edge-us", start: 0.4, end: 0.48, label: "incident", tone: "error", status: "error" },
  { id: "us-3", lane: "edge-us", start: 0.48, end: 0.9, label: "steady", tone: "success" },
  { id: "apac-1", lane: "edge-apac", start: 0.12, end: 0.6, label: "ramp", tone: "secondary" },
  { id: "apac-2", lane: "edge-apac", start: 0.6, end: 1, label: "steady", tone: "success" },
];

const window = ref<number[] | null>([0.3, 0.55]);

export default () => (
  <div style={{ width: "720px" }}>
    <HkRangeRibbon
      lanes={lanes}
      segments={segments}
      window={window.value}
      onWindowChange={(next: [number, number] | null) => { window.value = next; }}
    />
  </div>
);
```

`window` は渡すと制御値になり、まったく省略すると（`undefined`）非制御になります。また `window === null` は制御された全体表示です。出力される値は常にドメイン座標なので、自分の行リストをそのままの値でフィルタリングできます。ホスト側での再スケーリングは不要です。

## ブラッシング、キーボード、リセット

ストリップ上でドラッグすると新しいウィンドウをブラッシングでき、どちらかの端のハンドルをドラッグするとサイズを変更できます。リセットは、リセットボタン、ストリップのダブルクリック、リボン内のどこかでの Escape、またはレンジ面（ストリップ、ハンドル、リセットボタン）にフォーカスがあるときの Home で行えます。ストリップ自体はフォーカス可能な `role="slider"` で、矢印キーでウィンドウをスライドさせ、Shift と矢印キーの組み合わせで軸幅の 5% 刻みでサイズを変更します。各ハンドルもそれ自身がスライダーで、自分の端だけを動かします。

`minWindow` はウィンドウ幅の下限をドメイン単位で指定するもので（既定は `0.02`）、軸幅を上限として丸められます。`windowEnabled={false}` は遮断スイッチです。リボンはドメイン全体を表示する静的な表示になり、渡したウィンドウは無視され、ハンドル・スクリム・リセットといったウィンドウの操作要素はすべて消えます。

```hikari tsx
import { HkRangeRibbon, type RibbonLane, type RibbonSegment } from "@celestia-island/hikari";
import { ref } from "vue";

const lanes: RibbonLane[] = [
  { key: "cpu", label: "cpu" },
  { key: "io", label: "io" },
];

const tones = ["success", "warning", "error", "secondary"] as const;
const segments: RibbonSegment[] = lanes.flatMap((lane, laneIndex) =>
  Array.from({ length: 14 }, (_, i) => ({
    id: `${lane.key}-${i}`,
    lane: lane.key,
    start: i / 14,
    end: (i + 1) / 14,
    label: `${lane.label} ${i + 1}`,
    tone: tones[(i + laneIndex) % tones.length],
    tip: { title: `${lane.label} slot ${i + 1}`, lines: [`${Math.round((i / 14) * 100)}% – ${Math.round(((i + 1) / 14) * 100)}%`] },
  })),
);

const window = ref<number[] | null>(null);
const selected = ref<string | null>(null);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "640px" }}>
    <HkRangeRibbon
      lanes={lanes}
      segments={segments}
      window={window.value}
      selectedId={selected.value}
      minWindow={0.08}
      onWindowChange={(next: [number, number] | null) => { window.value = next; }}
      onSelect={(id: string) => { selected.value = id; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      {window.value ? `window ${window.value[0].toFixed(2)} – ${window.value[1].toFixed(2)}` : "no window (full view)"}
      {selected.value ? ` · selected ${selected.value}` : ""}
    </p>
  </div>
);
```

セグメントは `tabindex={0}` を持つ `role="button"` で、クリック時と Enter または Space で `select` を発火します。そのため読者が必要とする 2 つのチャネル、範囲を選ぶこととセグメントを選ぶことがどちらも存在します。`selectedId` はホストが持つ値で、id を渡し直すとそのセグメントが選択状態で塗られます。

## 軸、`headroom`、minimal モード

`domain` はすべての測定の基準となる軸です。これは検証されます。2 つの有限な数値で正の幅を持つこと、逆順の組は並べ替えられること、それ以外（配列でない、メンバーが有限でない、幅が 0）は単位軸にフォールバックすることが保証されます。200% の予算（`[0, 2]`）、中心を 0 にした軸（`[-0.5, 1.5]`）、関心のある範囲へのズーム（`[0.2, 0.8]`）はそういう形で表します。

`headroom` は末尾の軸を扱うための**非推奨**の略記です。正の値なら軸は `[0, 1 + headroom]` になるので、「110%」を読みたいときは `headroom={0.1}` とします。有効な `domain` が指定されていればそちらが優先されます。旧プロップとのソース互換性はありますが、挙動互換性はわざと**ありません**。特別な末尾のクランプはなく、リボン全体が `[0, 1 + headroom]` を座標系として読むので、以前の予約された末尾が選択可能な軸になり、軸の終端（内容の 100% ではなく）がリセット状態になります。新しいコードでは `domain` を渡してください。

`minimal` は minimap のレーン行と detail 層全体を抑止しつつ、素のバーを概要コンテナに残します。このモードでは `segments` と `selectedId` は無視されます（選択できるセグメントの DOM がないため）。グリップはウィンドウが非 null のときだけ描かれるので、制御された「すべて選択」の表示には既定のドメインで `window={[0, 1]}` を渡してください。

```hikari tsx
import { HkRangeRibbon } from "@celestia-island/hikari";
import { ref } from "vue";

const low = ref(0);
const high = ref(1);

export default () => (
  <div style={{ display: "grid", gap: "16px", width: "420px" }}>
    <HkRangeRibbon
      minimal
      lanes={[]}
      segments={[]}
      domain={[0, 1]}
      window={[low.value, high.value]}
      onWindowChange={(next: [number, number] | null) => {
        if (!next) { low.value = 0; high.value = 1; return; }
        low.value = next[0];
        high.value = next[1];
      }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      budget window {Math.round(low.value * 100)}% – {Math.round(high.value * 100)}%
    </p>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `lanes` | `Array as PropType<RibbonLane[]>` | — | ✓ |
| `segments` | `Array as PropType<RibbonSegment[]>` | — | ✓ |
| `selectedId` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `window` | <code>Array as PropType&lt;number[] &#124; null&gt;</code> | `undefined` | — |
| `windowEnabled` | `Boolean` | `true` | — |
| `minWindow` | `Number` | `MIN_WINDOW_FALLBACK` | — |
| `domain` | <code>Array as PropType&lt;number[] &#124; null&gt;</code> | `undefined` | — |
| `headroom` | `Number` | `0` | — |
| `minimal` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `select` | `string` |
| `windowChange` | <code>WindowRange &#124; null</code> |

<!-- api:end -->

## アクセシビリティ

- ストリップは `role="slider"` で、`aria-orientation="horizontal"`、`aria-valuemin` / `aria-valuemax` / `aria-valuenow`、ウィンドウの両端を表す `aria-valuetext`（「35% – 67%」）を持ちます。名前は `aria-label`（「Observation range」）で、ドラッグの操作方法を持つヒント要素で説明されます。`windowEnabled={false}` のときは `aria-disabled="true"` になり、tabindex は `-1` に下がります。
- 両端のハンドルはそれぞれ独立した `role="slider"` で、「Window start」と「Window end」という名前を持ち、それぞれに min / max / now があるので、2 つを互いの向こう側へ黙って動かすことはできません。
- セグメントは `role="button"` でフォーカスを受け取ります。Enter と Space は `select` を発火し、セグメントをホバーまたはフォーカスすると、その tip カードが `role="tooltip"` として浮かびます。tip は装飾で、セグメント自身のラベルがアクセシブル名です。
- リボンにウィンドウも進行中のドラッグもないときは、Escape をホストに委ねます。そのためリボンの上に開いたダイアログでも、1 回目の Escape で閉じられます。Home はレンジ面自体にフォーカスがあるときだけリセットを行い、フォーカス中のセグメントのネイティブな Home の挙動を損ないません。
- ラベル列は JS で測ってルートの CSS 変数として公開されるので、両方の層が同じインライン x から始まります。ラベルの上にスタイルを重ねるホストも、ラベルを隠さない限りその揃いを保てます。

## 関連コンポーネント

- [TrendChart](./trend-chart.md) — 同じウィンドウの考えをチャートにしたもので、読者に系列の構造ではなく値の形が必要なときに使います。
