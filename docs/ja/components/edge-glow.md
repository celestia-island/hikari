---
title: EdgeGlow エッジグロー
icon: zap
component:
  layer: layer2
  group: scroll-layout
  order: 40
  vue: HkEdgeGlow
---

# EdgeGlow

`HkEdgeGlow` はライブラリで唯一のエッジグローの描き手です。配置された親の 1 つ以上の端に沿って敷かれる、ぼかしたグラデーションの帯です。スクロールの面は、内容がその端の先にまだ隠れていることを伝えるためにこれを使います。グラフ、カルーセル、固定ヘッダーなど、切り取るものは何でも、同じ疑似要素のレシピを書き直す代わりにこれを直接マウントできます。

- スクロール領域の中の帯は通常、あなたの代わりにマウントされます。[HkScrollContainer](./scroll-container.md) が `fade` と `overflowGlow` のためにそれを描画します。
- これはスクリムではありません。帯は端に寄り添って内側へ消えていき、面全体を暗くしたり曇らせたりは決してしません。すべてのものの前に置くオーバーレイは別のコンポーネントです。
- 端を溶かすのではなく 2 つのブロックを区切る細い線は、帯ではなく罫線です。[HkDivider](./divider.md) を使ってください。

## インポート

```tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
```

このページが扱うのは Vue の実装だけです。`packages/components/src` は Rust のエッジグローを出荷していないので、下の例はすべて TSX です。

## 端

`edges` は物理的な側——`top`、`bottom`、`left`、`right`——を取り、論理的なインラインやブロックの側は決して取りません。これは意図的です。描き手を必要とする利用側はスクロールのアフォーダンスであり、スクロールコンテナはすでに書字方向を自分で解決し、感知したインラインの始まりと終わりを、帯を導出するのと同じパスで物理的な側に写しているからです。ここで論理的な端を使うと、コンポーネントが自分が描く幾何と食い違ってしまいます。

デフォルトは読み進む流れの 2 つの水平の端（`top` と `bottom`）を灯します。帯は呼び出し側がどの順で並べても正準の `top`、`bottom`、`left`、`right` の順で描画されるので、DOM はレンダリングをまたいで安定します。空の配列は帯のない無効なルートをマウントし、これによって機能が描き手をマウント・アンマウントせずに帯をトグルできます。

ルートは `position: absolute; inset: 0` なので、ホストは配置されている必要があります。その配置された祖先の最後の子として——典型的にはスクロールするビューポートの後に——マウントして、内容の上に描かれるようにしてください。

```hikari tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { padding: "8px" };

export default () => (
  <div style={frame}>
    <div style={body}>
      <p>Content clips under the bands on both edges.</p>
      <p>The frame clips it at both edges.</p>
    </div>
    <HkEdgeGlow edges={["top", "bottom"]} />
  </div>
);
```

## サイズ、フェザー、色

`size` は端から内側へ測った帯の厚みで、`feather` は帯の 2 つのインラインの端がどれだけ溶けるかです。どちらも共有の `--space-24` トークンがデフォルトで、`feather: "0"` は帯の端を硬く戻します。`color` は端におけるグラデーションのインクで、内側へ透明に消えていき、デフォルトはプライマリのトークンを 32% にしたもの、設定のレールが出荷する重さです。

すべてのノブは CSS の値空間の普通の文字列なので、通常の形はライブラリの値をフォールバックにした利用側自身の変数です。ホストが `var(--my-glow-size, var(--space-24))` を設定し、ツリーのどこからでも帯をテーマ付けできます。端のフェザーは 2 つ目のグラデーションではなくマスクなので、マスク合成のないエンジンでも幾何が正確に保たれます。

```hikari tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const wide: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", marginTop: "16px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const inset: CSSProperties = { padding: "8px" };

export default () => (
  <>
    <div style={frame}>
      <p style={inset}>A thinner, harder band.</p>
      <HkEdgeGlow edges={["bottom"]} size="var(--space-8)" feather="0" />
    </div>
    <div style={wide}>
      <p style={inset}>The shipped weight, on one side only.</p>
      <HkEdgeGlow edges={["bottom"]} color="rgb(var(--color-primary) / 24%)" />
    </div>
  </>
);
```

## アニメーションとスタッキング

`animate` は共有のブリーズ——不透明度が 0.62 と 1 の間を 2.6 秒かけて往復する、無限の CSS ループ——を足します。デフォルトでオフなのは意図的です。静止した帯は状態のヒント（「選択された行はこの端の先にある」）で、脈打つヒントは注意を間違ったものへ向けます。アニメーションする帯は環境のクローム（「ストリップがスクロールしている間、この端の先にもっと内容がある」）です。

描き手は装飾だけです。`aria-hidden`、`pointer-events: none`、フォーカス可能な中身を収めず、独自のレイアウトも持ちません。その `z-index: 2` はオーバーレイのスクロールバーのクローム（10）とジャンプバックのボタン（11）の下にとどめ、それらは操作可能なままでなければなりません。ループはホストのアニメーションのバスに登録されるので、グローバルのアニメーションのスイッチがそれを一時停止し、`prefers-reduced-motion: reduce` も同様です。

```hikari tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { padding: "8px" };

export default () => (
  <div style={frame}>
    <div style={body}>
      <p>Ambient chrome: the band breathes while content hides past it.</p>
    </div>
    <HkEdgeGlow edges={["top", "bottom", "left", "right"]} animate size="var(--space-16)" />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `edges` | `Array as PropType<EdgeGlowEdge[]>` | `() => ["top", "bottom"] as EdgeGlowEdge[]` | — |
| `animate` | `Boolean` | `false` | — |
| `size` | `String` | `"var(--space-24)"` | — |
| `feather` | `String` | `"var(--space-24)"` | — |
| `color` | `String` | `"rgb(var(--color-primary) / 32%)"` | — |

<!-- api:end -->

## アクセシビリティ

- 描き手は自分のマークアップの中で `aria-hidden="true"` なので、アクセシビリティツリーに何も寄与しません。名前もロールも読み上げもありません。スクリーンリーダーのユーザーは、内容が端の先に隠れていることを決して告げられません。
- つまりグローが視覚的に伝える情報には、アクセシブルな twin がありません。「まだある」がキーボードやスクリーンリーダーのユーザーにとって重要なら、スクロール領域自身の aria の面がそれを運ぶ場所です。[HkScrollContainer](./scroll-container.md) からの名前付きのリージョンか、ホストが描くステータスの行です。
- `pointer-events: none` は帯が重なっているもののクリックを飲み込まないようにするので、端の帯がその下の内容のための空白の領域になることは決してありません。
- ブリーズのループは `prefers-reduced-motion: reduce` の下と、ホストのグローバルのアニメーションのスイッチによって無効になります。静止のデフォルトは決して動きません。

## 関連コンポーネント

- [HkScrollContainer](./scroll-container.md) — フェード、選択のヒント、オーバーフローのグローのためにこの描き手をマウントします。
- [HkScrollPin](./scroll-pin.md) — もう 1 つの端のアフォーダンス。溶けるのではなく留まる内容です。
- [HkDivider](./divider.md) — 硬い区切りに使う細い罫線。
- [HkCard](./card.md) — 切り取られた枠が通常その中に座る、縁のある面。
