---
title: ScrollPin スクロールピン
icon: pin
component:
  layer: layer2
  group: scroll-layout
  order: 20
  vue: HkScrollPin
---

# ScrollPin

`HkScrollPin` は余白の契約を持つスティッキーな内容です。スロットは最も近い印の付いたスクロールホストの 1 つの端に乗って決してスクロールし去らず、ホストのパディングもそれと一緒に動くので、固定されたツールバーやステップのヘッダーは上のヘッダーに隙間なく接するのではなく、息継ぎの余地を保ちます。素の `position: sticky` のラッパーで、描画するのはそれと、余白がどこから来るかを決める契約だけです。

- スクロール領域そのものには [HkScrollContainer](./scroll-container.md) を使ってください。このコンポーネントはその中に入れるものです。
- スクロールするリストの上にピルやドックを浮かべるのは固定ではなく [HkScrollProgressDock](./scroll-progress-dock.md) です。
- スクロール領域ではなくカードに属するヘッダーには、カード自身のヘッダーのスロットが正しい場所です。

## インポート

```tsx
import { HkScrollPin } from "@celestia-island/hikari";
```

このページは Vue の実装だけを文書化しています。`packages/components/src` は Rust のスクロールピンを出荷していないので、下のすべての例は TSX です。

## 側

`side` は固定するスクロールホストの端で、`top`（既定）、`bottom`、`left`、`right` です。垂直のスクローラーは上下を、水平のものは左右を固定します。ホストが宣言した軸と矛盾する側は、実行時のエラーではなく開発時の警告を出します。したがって食い違いは作っている間ずっと見えるままです。

ピンはホストのスクロールフローの内側に置かなければなりません。`position: absolute` や `position: fixed` の祖先の内側ではなく、ピンとホストの間の `overflow: hidden` の祖先の背後でもありません。そうすると粘着性が壊れます。積み重ねは扱われており、ピンはスクロールの内容の上に浮かび、ホストは `--hk-scroll-pin-z` か `z` プロップでレイヤーを再調整できます。

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollPin } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const top: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderBottom: "1px solid var(--hi-color-border)" };
const bottom: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderTop: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollPin side="top">
      <div style={top}>Inbox</div>
    </HkScrollPin>
    <div style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
    </div>
    <HkScrollPin side="bottom">
      <div style={bottom}>5 threads</div>
    </HkScrollPin>
  </HkScrollContainer>
);
```

## 戦略

`strategy` は、ホストが内容のために確保する余白を誰が所有するかを決めます。

- `auto`（既定）はホストを読みます。自分の溝を自分で塗るホスト（`data-pad-cover` 属性を持ち、対応する `--hk-scroll-pad-*` の値を宣言しているもの）は `offset` に解決され、それ以外のホストは `bleed` に解決されます。
- `offset` はホストが宣言した溝の線で止まり、ピンの上か下の領域をホストに塗らせます。そのためスクロールされた内容は隙間から透けて見えるのではなく、余白の下で消えます。
- `bleed` はホストのフロー内のパディングをピン自身へ吸収します（パディングと負のマージン）。そのためピン自身の背景がパディングの領域の上に塗られ、余白は固定された内容とともに動きます。これが安全なのは境界のピンだけです。上端のブリードのピンはスクロールの内容の最初の要素で、下端のブリードのピンは最後でなければなりません。そうでなければ負のマージンが直前の兄弟と重なります。
- `none` は端にぴったり接した素のスティッキーな要素で、宣言されたパディングのないホストや、契約から抜ける消費者のためのものです。

解決された戦略はルートに `data-strategy` として書かれるので、スタイルシートは 1 つのスイッチで分岐できます。解決はマウント時に 1 回だけ走ります。ホストを変えるピンは、消費者がキーを付け直さなければなりません。

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollPin } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const bar: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)" };
const barTop: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderBottom: "1px solid var(--hi-color-border)" };
const barBottom: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderTop: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollPin side="top" strategy="bleed">
      <div style={barTop}>Filters</div>
    </HkScrollPin>
    <div style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
    </div>
    <HkScrollPin side="bottom" strategy="bleed">
      <div style={barBottom}>Summary</div>
    </HkScrollPin>
  </HkScrollContainer>
);
```

上の 2 つのピンはいずれもスクロールの内容の境界にあり、そのため `bleed`（自分の溝を塗らないホストで `auto` が解決する戦略）がそれらにとって正当です。フローの途中のツールバーには `strategy="none"` を与えるべきです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `side` | `String as PropType<ScrollPinSide>` | `"top"` | — |
| `strategy` | `String as PropType<ScrollPinStrategy>` | `"auto"` | — |
| `z` | `Number` | `undefined` | — |

<!-- api:end -->

## アクセシビリティ

- ピンは独自のロールも名前も Tab の停止点も加えません。ラッパーです。中に入るものは自分のセマンティクスを保つので、ピンの中のツールバーは依然としてツールバーで、固定された内容も読み上げの順序で到達できます。
- スティッキーな内容はレイアウトが置く場所に留まるので、DOM の順序が読み上げの順序です。スクロールの内容の最初の子であるピンは、それが浮かぶすべてよりも先行し、アクセシビリティツリーでも画面でも同じです。
- 粘着したときに内容を覆う固定された行は視覚的なオーバーレイにすぎません。その下で実際の内容は依然としてツリーにあります。そのためスクリーンリーダーの利用者はスクロールせずにリスト全体を読めます。
- コンポーネントは開発時に、ホストが印なしのとき、または側がホストの軸と矛盾するときに警告します。どちらの警告も実際の使い勝手の失敗を指しています。余白の契約のないピンは端に接して座り、垂直のスクローラー上の水平のピンは決して粘着しません。
- ここにはリスナーが何もないので、アンマウントに後片付けは要らず、ピンは状態を何も残しません。

## 関連コンポーネント

- [HkScrollContainer](./scroll-container.md) — このピンがそのビューポートの内側に粘着する、印の付いたスクロールホストです。
- [HkScrollProgressDock](./scroll-progress-dock.md) — ビューポートの端にドッキングされた行の帯のピルです。
- [HkEdgeGlow](./edge-glow.md) — 粘着するのではなく隠れる内容のための、塗られた端の帯です。
- [HkCard](./card.md) — スクロールする本体の上に自分のヘッダーを固定の行として持つカードです。
