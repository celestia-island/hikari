---
title: モデルカード
icon: bot
component:
  layer: layer3
  group: onboarding-system
  order: 330
  vue: HkModelCard
---

# ModelCard

`HkModelCard` は、階層でグループ化したモデルのグリッド向けの高密度なモデルカードです。4 本のレーンを持つ表示用のシェルで、先頭の識別レーン（`title` スロット）、任意のアクションレーン（`actions`）、任意のキャプション（`caption`、統合されたカードがどのプロバイダー由来かなど）、任意のフッター（`footer`、使用状況と機能のヒント）からなります。能力の階層は先頭の辺に沿った内側の 3 色のうち 1 色の帯としてカードに乗ります。カードが解釈するのはこれだけです。

- モデルの一覧をグリッドとして表示し、各エントリが独自のコントロールを持つときに使います。標準的な例は提供スイッチです。カードは脇に徹します。枠、アクセント、ホバーは持ちますが、内容は持ちません。
- `disabled` はカードを暗くしてアクセントを外しますが、**コントロールは意図的に操作可能なまま**にします。カード内の提供スイッチこそがそれを解除するものだからです。`pointer-events: none` ではありません。
- 独自の全ページ詳細を持つモデルは [PageHeader](./page-header.md) と、そのページが持つ本文の組み合わせです。1 つのモデルの使用量シェアは [GaugeRing](./gauge-ring.md) です。

## インポート

```tsx
import { HkModelCard, type ModelCardTier } from "@celestia-island/hikari";
```

`HkModelCard` には **Rust の対応物がありません**。クレートで `ModelCard` 関数を探しても存在しません。そのため以下の 3 セクションは TSX のフェンスだけです。

## 階層の帯と 4 本のレーン

`tier` は `deep`、`normal`、`basic` のいずれかで、先頭の辺に沿った内側 2px の帯である `--hk-model-card-accent` を駆動するだけです。primary、success、45% の淡いウォッシュの順になります。省略すると帯はまったく描かれません。階層のないカードは正しい状態であり、値の欠落ではありません。一覧側の受け入れ基準はホストのもので、たとえば `HkUsageFlow` の一覧はまったく別の形をしています。

レーンはすべてスロットで、何も描画しないものはそれぞれ消えます。`actions` はタイトルの右、`caption` は最上行の下、`footer` は最下部です。タイトルだけのカードはタイトルだけのカードであり、空の帯はありません。

```hikari tsx
import { HkModelCard, HkTag, type ModelCardTier } from "@celestia-island/hikari";

const tiers: { tier: ModelCardTier; name: string; caption: string; footer: string }[] = [
  { tier: "deep", name: "opus", caption: "edge-eu · merged", footer: "200k context · vision" },
  { tier: "normal", name: "sonnet", caption: "edge-us", footer: "200k context" },
  { tier: "basic", name: "haiku", caption: "edge-apac", footer: "32k context" },
];

export default () => (
  <div style={{ display: "grid", gap: "8px", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", width: "640px" }}>
    {tiers.map((entry) => (
      <HkModelCard
        key={entry.name}
        tier={entry.tier}
        v-slots={{
          title: () => <strong style={{ fontFamily: "var(--font-mono, monospace)" }}>{entry.name}</strong>,
          actions: () => <HkTag size="sm">{entry.tier}</HkTag>,
          caption: () => <span style={{ fontSize: "12px" }}>{entry.caption}</span>,
          footer: () => <span style={{ fontSize: "12px" }}>{entry.footer}</span>,
        }}
      />
    ))}
  </div>
);
```

## 無効、ホバー可能、インタラクティブ

3 つのフラグがカードの*見た目*を変え、1 つがカードの*主張*を変えます。

- `hoverable`（既定は `true`）はホバー時の枠線色だけです。カードは決して変形しないので、ホバーで隣のカードを押しのけたりグリッドを再配置したりしません。これは記録された製品上の判断で、見落としではありません。
- `disabled` はカードを暗くし（`opacity: 0.5`）、アクセントを外し、`data-hoverable` と `data-interactive` の両方を消しますが、ポインターはそのままにします。
- `interactive` はクリック可能な見た目を追加します。`cursor: pointer`、`user-select: none`、`:focus-visible` のアウトラインです。role も tabindex もキー操作も**追加しません**。カードは `div` のままで、インタラクティブなカードが到達可能で操作可能になるのは、ホストが配線したときだけです。

```hikari tsx
import { HkModelCard } from "@celestia-island/hikari";

const cell = { display: "grid", gap: "8px", width: "220px" } as const;

export default () => (
  <div style={{ display: "flex", gap: "12px" }}>
    <div style={cell}>
      <HkModelCard
        tier="deep"
        v-slots={{ title: () => <strong>serving</strong> }}
      />
      <span style={{ fontSize: "12px" }}>default</span>
    </div>
    <div style={cell}>
      <HkModelCard tier="deep" disabled v-slots={{ title: () => <strong>paused</strong> }} />
      <span style={{ fontSize: "12px" }}>disabled</span>
    </div>
    <div style={cell}>
      <HkModelCard
        tier="normal"
        hoverable={false}
        v-slots={{ title: () => <strong>pinned</strong> }}
      />
      <span style={{ fontSize: "12px" }}>hoverable=false</span>
    </div>
  </div>
);
```

## クリックイベントと、`interactive` が見た目だけである理由

`HkModelCard` が宣言する emit は `click` の 1 つだけで、`interactive` の設定に関わらず**すべての**押下で発火します。このフラグが変えるのはカーソル、選択の挙動、フォーカスリングだけです。イベントは生の `MouseEvent` を運ぶので、クリックで状態を切り替えるホストは意味論（とアクセシビリティの配線）を自分の側に保てます。

これはプロップ自身のドキュメントに書かれており、文字どおりに受け取る価値があります。role のない `interactive` なカードはボタンではありません。安全な形は、(a) `actions` スロットに本物のコントロールを置いて `interactive` を付けない、または (b) 周囲のホストに本物のボタンを与えてカードを装飾にとどめる、のどちらかです。`interactive` をそのどちらの代わりにもしないでください。

```hikari tsx
import { HkModelCard } from "@celestia-island/hikari";
import { ref } from "vue";

const order = ["serving", "draining", "paused"];
const state = ref(0);

export default () => (
  <div style={{ display: "flex", alignItems: "center", gap: "12px", width: "420px" }}>
    <div style={{ flex: "1 1 auto" }}>
      <HkModelCard
        tier="normal"
        interactive
        onClick={() => { state.value = ((state.value ?? 0) + 1) % order.length; }}
        v-slots={{
          title: () => <strong>sonnet</strong>,
          caption: () => <span style={{ fontSize: "12px" }}>{order[state.value]}</span>,
        }}
      />
    </div>
    <button
      type="button"
      onClick={() => { state.value = ((state.value ?? 0) + 1) % order.length; }}
    >
      Cycle state
    </button>
  </div>
);
```

押下されたカードと上のボタンは同じ `ref` を設定しています。キーボードで操作できるのはボタンだけです。これがこのフラグの正直な実演です。`interactive` が与えるのはカーソルとリング、本物のコントロールが与えるのはインタラクションです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `tier` | `String as PropType<ModelCardTier>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `hoverable` | `Boolean` | `true` | — |
| `interactive` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `click` | `MouseEvent` |

<!-- api:end -->

## アクセシビリティ

- カードはどのモードでも、`interactive` のときも含めて、role も名前も tabindex もない `div` を描画します。そのスロット内のテキスト以外に読み上げられるものはありません。
- `data-interactive` は `:focus-visible` のアウトラインを備えますが、カードにフォーカスするコード経路はありません。アウトラインが現れるのは、ホスト自身が要素をフォーカス可能にしたときだけです。
- `disabled` は視覚的な状態（`data-disabled`、不透明度、アクセントなし）です。何にも `aria-disabled` を付けないので、支援技術はモデルが停止していることを知りません。同じ理由で、表示されるキャプションが言葉でそう伝えるべきです（「paused」など）。
- 階層の帯が `deep`、`normal`、`basic` の唯一の違いで、色だけのチャネルです。その区別が重要な意味を持つなら、スロット内のテキストとして階層を提示してください。
- カードのクリックハンドラーは面全体で発火するので、`actions` スロットに本物の `<button>` を置くホストは重なったヒット領域を 2 つ得ることになります。ボタン側で伝播を止めるか、`interactive` を省いてください。

## 関連コンポーネント

- [GaugeRing](./gauge-ring.md) — こうしたカードの一覧の隣に置くモデルごとの数値です。カードのフッターがほのめかしている「クォータのうちどれだけか」が問いであるときに使います。
