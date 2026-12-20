---
title: 使用フロー
icon: chart-network
component:
  layer: layer3
  group: canvas-visualization
  order: 310
  vue: HkUsageFlow
---

# UsageFlow

`HkUsageFlow` は 3 段構成のサンキーです。呼び出し元 → 上流 → モデルを 1 つの使用量ウィンドウ上に描き、その下に登録済みの全モデルの凡例テーブルを置きます。「トラフィックはどこへ行ったのか」に答えるためのもので、どのキーがどのバックエンドを駆動してどのモデルに届いたか、どのモデルが登録されているが遊んでいるかが分かります。このコンポーネントは**意図的に無知**です。行の集計、メトリックの選択（トークン、リクエスト、コスト）、ロケール文字列の用意はホストが行い、このコンポーネントは確定済みの数値を配置するだけです。

- 3 つの既知の次元にまたがる分布を同時に見せる必要のある管理画面やコンソール画面で使います。レイアウトはメトリックに依存しないので、どのような数量でも同じ行がそのまま描画されます。
- リボンは**目標**ノードの色で塗られるので、フローは常に「あのバーの中へ」と読めます。
- 2 段階の内訳は [DonutChart](./donut-chart.md) と凡例の組み合わせ、時間に沿った値は [TrendChart](./trend-chart.md) です。このコンポーネントは 3 つ目の次元を受け持ちます。

## インポート

```tsx
import {
  HkUsageFlow,
  type HkUsageFlowRow,
  type HkUsageFlowRosterEntry,
} from "@celestia-island/hikari";
```

`HkUsageFlow` にはこのリリースでの **Rust の対応物がありません**。クレートは `UsageFlow` を出荷していないので、Rust のページでは数値をテーブルとして描画するか、Vue アイランドをホストするしかありません。以下の内容はすべて Vue の契約であり、3 つのセクションがすべて TSX のフェンスなのはそのためです。

## 行、モデル一覧、レイアウトの枠

`rows` は `{ source, middle, target }` の異なる組ごとに 1 エントリで、メトリックを `value` に持ちます。コンポーネントは集計を行いません。同じ組を 2 回渡せば、2 行とも描画されます。値が正の数でない行は何も寄与せず、正の行を**1 つも**持たない集合は、バーのない軸ではなく空の表示面を描画します。

`models` は登録済みの*完全な*一覧です。一覧の順序が各モデルの色スロットを決めるので、トラフィックのないモデルも見本色を保ち、消える代わりに灰色の `--idle` 凡例行として現れます。一覧のエントリなしでトラフィックを処理したモデルは一覧の後ろに追加されます。チャートは起きたことを示し、凡例は存在するものを示すわけです。

`width` / `height` は SVG の `viewBox` をレイアウト単位で指定するもので、CSS ピクセルではありません。チャートは `preserveAspectRatio="xMidYMid meet"` でコンテナに合わせて拡大縮小し、ラベルの文字も同じ単位でサイズ指定されます。そのためホストはブレークポイントを追うのではなく、自分のカラムに合う幅を選びます。

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 420_000 },
  { source: "key:ada", middle: "edge-eu", target: "opus", value: 120_000 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 310_000 },
  { source: "key:grace", middle: "edge-us", target: "haiku", value: 260_000 },
  { source: "key:linus", middle: "edge-us", target: "haiku", value: 180_000 },
];

const models: HkUsageFlowRosterEntry[] = [
  { label: "opus" },
  { label: "sonnet" },
  { label: "haiku" },
  { label: "embed" },
];

export default () => (
  <div style={{ width: "720px" }}>
    <HkUsageFlow rows={rows} models={models} width={720} height={340} ariaLabel="Token usage by key, edge and model" />
  </div>
);
```

バーが短くて読みやすい文字を載せられないとき（`labelVisible`）、バー内部のラベルは省かれます。密なテールで文字列どうしが重ならないようにするためです。`data-hint` のペイロードと凡例の行は、引き続きそのノードの名前を示します。

## 長いテールの畳み込み

`maxNodes` は列ごとのノード数を制限し、あふれたテールは `othersLabel` でラベル付けした 1 つのバケットにまとめます。ローカライズした文字列（「その他」「Others」など）を渡してください。上限は最低でも `2` に、かつフレームが実際に積める数に丸められるので、収まらないレイアウトをホストが要求することはできません。バケットは通常のノードと同じ形を保つので、他のノードと同じようにホバーのヒントと凡例表示の対象になります。

`labelMaxChars` はノードのラベルの切り詰め上限で、文字単位です。CJK は 2 文字として数えるので、アルファベットと日本語が混ざったキー ID に、ラテン文字の 2 倍の余地が与えられることはありません。ホバーすれば `data-hint` から完全な文字列が得られます。

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const models: HkUsageFlowRosterEntry[] = [
  { label: "opus" },
  { label: "sonnet" },
  { label: "haiku" },
  { label: "embed" },
];

const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 420_000 },
  { source: "key:ada", middle: "edge-eu", target: "opus", value: 120_000 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 310_000 },
  { source: "key:grace", middle: "edge-us", target: "haiku", value: 260_000 },
  { source: "key:linus", middle: "edge-us", target: "embed", value: 90_000 },
  { source: "key:ops-nightly", middle: "edge-apac", target: "haiku", value: 60_000 },
];

export default () => (
  <div style={{ width: "720px" }}>
    <HkUsageFlow
      rows={rows}
      models={models}
      maxNodes={2}
      othersLabel="Others"
      labelMaxChars={14}
      width={720}
      height={340}
    />
  </div>
);
```

`maxNodes={2}` を渡すと、上流の列は最大の 2 本のバーを残して `edge-apac` を「Others」に畳み込みます。モデルの列も同じことをし、凡例には登録済みの 4 つのモデルがそれぞれ実際に処理したトラフィックとともにすべて並びます。

## 数値、色、空の表示面

`formatValue` はすべての凡例の数値とヒントを整形します。省略するとランタイムのロケールの `toLocaleString()` が使われるので、ロケールを固定したいホストは独自のフォーマッターを渡してください。凡例のパーセント列は**丸める前**のシェアに対して `formatFlowPercent` を適用して得られるので、行を足し直してもずれません。

`colors` は組み込みの意味的なはしご（テーマトークンの式）を上書きします。凡例の見本色、バーの塗り、リボンの塗りはすべて同じ解決済みの色を読むので、1 回の上書きで十分です。`showLegend={false}` にするとテーブルは消えますが、チャートのアクセシブル名は残ります。その場合は凡例自身のシェア要約文字列にフォールバックします。

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const models: HkUsageFlowRosterEntry[] = [{ label: "sonnet" }, { label: "embed" }];

// "embed" is registered but carried no traffic in this window: it renders
// an idle legend row at 0 while the chart draws only what happened.
const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 12_480 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 8_120 },
];

const money = (value: number): string => `$${(value / 1_000).toFixed(2)}`;

export default () => (
  <div style={{ width: "640px" }}>
    <HkUsageFlow rows={rows} models={models} width={640} height={300} formatValue={money} emptyText="No usage in this window" />
  </div>
);
```

`rows={[]}` を渡すと、コンポーネントは `hk-usage-flow--empty` に切り替わります。`emptyText` の行に加え、一覧が渡されていればその一覧テーブルも表示するので、「登録済みのモデルすべて」には引き続き答えられます。この分岐はすべての行を `0%` かつ `--idle` として扱います。これはエラーではなく正直な状態です。 空状態はチャートのアスペクト比と同じ占有面積を確保し（コンテナ幅でチャートが占める面積と同じ）、名簿の凡例はその下で必要に応じて折り返します。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `rows` | `asPropType<readonly HkUsageFlowRow[]>(Array)` | — | ✓ |
| `models` | <code>asPropType&lt;readonly HkUsageFlowRosterEntry[] &#124; null&gt;(Array)</code> | `null` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `null` | — |
| `width` | `Number` | `960` | — |
| `height` | `Number` | `420` | — |
| `maxNodes` | `Number` | `10` | — |
| `othersLabel` | `String` | `"Others"` | — |
| `labelMaxChars` | `Number` | `28` | — |
| `colors` | <code>asPropType&lt;readonly string[] &#124; null&gt;(Array)</code> | `null` | — |
| `showLegend` | `Boolean` | `true` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `null` | — |

<!-- api:end -->

## アクセシビリティ

- データがあるとき、円グラフ風の `<svg>` は `role="img"` でアクセシブル名を持ちます。`ariaLabel` が指定されていればそれを使い、なければ凡例から組み立てたシェア要約（「sonnet 71%, embed 0%」など）を使います。バーごとの `aria-label` は意図的にありません。`img` ロールのサブツリーは表示専用とみなされるので、置いても無効なマークアップになるだけです。
- チャートの下の凡例テーブルは本物のテキスト（ラベル、値、パーセントを持つ `ul` / `li` の行）であり、**これが**アクセシブルな内訳です。ホストが同じ数値を別の場所にも描画しない限り、`showLegend` はオンのままにしてください。
- 空の表示面では、ルートが `ariaLabel`（または名前なし）を持つ `role="group"` になり、その中に `emptyText` が入ります。凡例の行は引き続きすべてのモデルを `0` として列挙します。
- ホバーのヒントはファミリーの慣例どおり `data-hint` に載ります。ネイティブの `title` バブルもチャートライブラリもないので、勝手に開くものもフォーカスを奪うものもありません。
- フォーカスできるものはありません。バーも凡例の行もフォーカスを取らないので、キーボード利用者はチャートではなくテーブルを読みます。

## 関連コンポーネント

- [DonutChart](./donut-chart.md) — 2 段階のシェア内訳です。3 つ目の次元があるとページが読み取れる量を超えてしまうときに使います。
