---
title: スクロールコンテナ
icon: scroll
component:
  layer: layer2
  group: scroll-layout
  order: 10
  vue: HkScrollContainer
---

# ScrollContainer

`HkScrollContainer` はライブラリのスクロールホストです。既定スロットをサーフェスの唯一のスクロール領域に変え、ネイティブのスクロールバーをオーバーレイの外枠に置き換え、ライブなスクロールの形状を感知することで、ホストが端の周りにぶら下げるもの（フェード、グロー、ドック、先頭へ戻る信号）がそれに反応できるようにします。内容がボックスより大きくなり、周囲のレイアウトが動いてはいけない場所で使ってください。

- 本体が自分の外枠の内側でスクロールするカードには、`scrollable` を付けた [HkCard](./card.md) を使ってください。そこではカードがスクロールを所有します。
- 内容がその下でスクロールする間、ツールバーやステップのヘッダーを端に固定するには、絶対配置のラッパーではなく、このコンテナの内側の [HkScrollPin](./scroll-pin.md) に入れてください。
- スクロールしているリストの見えている行の帯を名指すには、内容を [HkScrollProgressDock](./scroll-progress-dock.md) で包んでください。
- 端のフェードとグローは [HkEdgeGlow](./edge-glow.md) が描きます。`fade` か `overflowGlow` がオンの間は、このコンテナがそれをマウントします。

## インポート

```tsx
import { HkScrollContainer } from "@celestia-island/hikari";
```

このページは Vue の実装だけを文書化しています。`packages/components/src` は Rust のスクロールコンテナを出荷していないので、下のすべての例は TSX です。

## 軸、あふれ、フェード

`axis` はスクロールの方向を選びます。`vertical`（既定）、`horizontal`、`both` です。コンテナは感知した軸ごとのあふれを、ルートに `data-h-overflow` / `data-v-overflow` として書きます。どちらも `none` / `start` / `end` / `both` のいずれかで、ホストは純粋な CSS で端の機能をスタイルできます。感知は 1px の不感帯を使うので、サブピクセルのレイアウトがあふれを報告することはありません。

`fade` は内容がまだ隠れている側でビューポートをマスクします。`fadeDistance`（既定 96）は、点いた帯が鋭い切断から完全な帯へ深まる隠れ距離のピクセルで、帯を引くと末尾のフェードが育ち、戻すと退きます。`0` か負の値は、点いた端が直接完全な帯へ跳ぶ二値の形に縮退します。

コンテナは文脈から有限のボックス（グリッドの伸長、最大の高さ、フレックスの親）を必要とします。そうでなければスクロールするものが何もありません。

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const box: CSSProperties = { maxHeight: "140px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };
const strip: CSSProperties = { display: "flex", gap: "8px", padding: "8px", width: "900px" };

export default () => (
  <div style={column}>
    <HkScrollContainer fade style={box}>
      <div style={body}>
        <p>Line one.</p>
        <p>Line two.</p>
        <p>Line three.</p>
        <p>Line four.</p>
        <p>Line five.</p>
      </div>
    </HkScrollContainer>
    <HkScrollContainer axis="horizontal" fade style={box}>
      <div style={strip}>
        <span>One</span>
        <span>Two</span>
        <span>Three</span>
        <span>Four</span>
        <span>Five</span>
        <span>Six</span>
      </div>
    </HkScrollContainer>
  </div>
);
```

水平の例は、オーバーレイのスクロールバーとインライン軸のフェードが存在する理由そのもので、ボックスより広い帯です。`align="center"` もそこでは有効で、収まる内容を中央に置きつつ、あふれる内容はインラインの先頭へフォールバックします。`justify-content: center` が与えられない安全な中央寄せで、あちらはスクロールせずに切り取ってしまうからです。

## ドック、選択のヒント、あふれのグロー

3 つのオプトインが感知に乗ります。`overflowGlow` はまだ内容を隠している物理的な端を点灯して呼吸させます。ネイティブのバーを外したのに「まだ先がある」と言い続けなければならないサーフェス向けです。`selectionHint` は `selectionSelector`（既定では `aria-current`、`aria-selected="true"`、`.is-active`）に一致する子孫が見えている帯の外にあるとき、上端か下端を点灯します。どちらも共有の [HkEdgeGlow](./edge-glow.md) の描画器をルートのスクロールしない子としてマウントするので、帯が内容と一緒にスクロールして消えることはありません。

`dockTop` / `dockBottom` スロットは、内容がスクロールする間ずっと固定されるドックを入れます。既定の `dockMode="pin"` ではドックはビューポートのスクロールしないフレックスの兄弟なので、ビューポートはその高さだけ縮み、余った窓の高さが短い内容の下に見えます。`dockMode="ride"` は代わりに下端のドックをフローの内側、内容の後ろに、計測したドックの高さちょうどのブロックのスペーサーの背後にマウントします。短い内容はドックのすぐ下に続き、長い内容はスクロールの終わりに同じ余白を得ます。ライドは `axis="horizontal"` では無視され、`autoFollow` と併用できないと文書化されています。

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "180px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };
const dock: CSSProperties = { padding: "8px", borderTop: "1px solid var(--hi-color-border)" };

export default () => (
  <HkScrollContainer
    style={box}
    overflowGlow
    v-slots={{
      dockBottom: () => <div style={dock}>12 rows · pinned dock</div>,
      default: () => (
        <div style={body}>
          <p>Line one.</p>
          <p>Line two.</p>
          <p>Line three.</p>
          <p>Line four.</p>
          <p>Line five.</p>
        </div>
      ),
    }}
  />
);
```

固定されたドックはフレックスの兄弟です。コンテナに与えたボックスがサーフェス全体で、ドックが自分の高さをそこから取り、内容は残りの部分でスクロールします。`dockFade` は既定でオンで、固定されたドックに適用されます。スクロールの途中では下端がその下で溶け、最後の行が端に接すると帯が退役するので、置き去りにされたリストが恒久的に陰ることはありません。

## キーボード、名前付け、公開された API

`keyboardScroll`（既定でオン）はビューポートを `tabindex="0"` でフォーカス可能にし、矢印、PageUp / PageDown、Home、End を扱います。ただしビューポート自身がフォーカスを持つ間だけで、内側の入力やボタンは自分のキーを保ちます。修飾キーが押されていると降りるので、IME とブラウザーのズームも影響を受けません。`scrollRole` と `scrollLabel` はビューポートに名前を付けます。ストリーミングする内容には `region` のような非ライブのロールを使ってください。`log` と `feed` は追加されるすべての行をアナウンスしてしまうからです。

コンポーネントは命令的なサーフェスを公開します。`scrollTo`、`scrollToElement`、`scrollToEnd`、`scrollToStart`、`getScrollElement`、`getScrollTop`、`refresh`、`getOverflow`、`isNearEnd`、`recheck` と `backTopVisible` の ref です。`approachEnd` と `approachDistance` は、ビューポートが垂直の終端のしきい値に近づいたときに `approachEnd` を emit します。無限読み込みのフックです。どちらもインタラクティブな機能なので、ここに静止した例はありません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `as` | `String` | `"div"` | — |
| `axis` | `String as PropType<ScrollAxis>` | `"vertical"` | — |
| `mode` | `String as PropType<ScrollMode>` | `"traditional"` | — |
| `scrollbar` | `Boolean` | `true` | — |
| `markers` | `Array as PropType<OverlayScrollbarMarker[]>` | `() => []` | — |
| `markersWidth` | `Number` | `undefined` | — |
| `mapSegments` | `Array as PropType<OverlayScrollMapSegment[]>` | `undefined` | — |
| `autoFollow` | `Boolean` | `false` | — |
| `keyboardScroll` | `Boolean` | `true` | — |
| `scrollRole` | `String` | `undefined` | — |
| `scopeRole` | `String as PropType<ScrollRole>` | `undefined` | — |
| `scrollLabel` | `String` | `undefined` | — |
| `overscanScreens` | `Number` | `1` | — |
| `align` | `String as PropType<ScrollAlign>` | `"start"` | — |
| `anchor` | <code>String as PropType&lt;"start" &#124; "end"&gt;</code> | `"start"` | — |
| `fade` | `Boolean` | `false` | — |
| `fadeDistance` | `Number` | `96` | — |
| `overflowGlow` | `Boolean` | `false` | — |
| `followAffordance` | `Boolean` | `false` | — |
| `approachEnd` | `Boolean` | `false` | — |
| `approachDistance` | `Number` | `160` | — |
| `dockFade` | `Boolean` | `true` | — |
| `dockTailClearance` | `Boolean` | `false` | — |
| `dockMode` | <code>String as PropType&lt;"pin" &#124; "ride"&gt;</code> | `"pin"` | — |
| `backTopShow` | `Number` | `undefined` | — |
| `backTopHide` | `Number` | `undefined` | — |
| `selectionHint` | `Boolean` | `false` | — |
| `selectionSelector` | `String` | `'[aria-current]:not([aria-current="false"]), [aria-selected="true"], .is-active'` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `approachEnd` | — |
| `update:backTopVisible` | `boolean` |

<!-- api:end -->

## アクセシビリティ

- ビューポートは既定でフォーカス可能です（`keyboardScroll`）。これがキーボードの利用者にとってスクロール領域に到達する唯一の手段であり、切ると Tab の停止点が 1 つ減る代わりに準拠を失います。
- `scrollRole` と `scrollLabel` がビューポートの aria のサーフェスです。どちらも持たないスクロール領域は名前なしです。個別の内容を持つスクロール領域には `scrollRole="region"` と `scrollLabel` を与え、スクリーンリーダーのランドマークの一覧に現れるようにしてください。
- 成長し続ける内容には非ライブのロールを選んでください。`log` と `feed` は暗黙のライブの意味を持ち、届くたびに追加されるすべての行を読み上げてしまいます。
- Home と End はフォーカスを変えずにビューポートの先頭と終端へ跳ぶので、キーボードのフォーカスがその場に留まったままスクロール位置が動くことがあります。
- オーバーレイのスクロールバーはクロームです。領域のスクロールは依然としてブラウザー自身のものなので、キーボードやスクリーンリーダーの利用者が描かれたバーに妨げられることは決してありません。

## 関連コンポーネント

- [HkScrollPin](./scroll-pin.md) — このコンテナのビューポートの内側のスティッキーな内容で、余白の契約を伴います。
- [HkScrollProgressDock](./scroll-progress-dock.md) — ビューポートの内側のリストの見えている行の帯を名指すピルです。
- [HkEdgeGlow](./edge-glow.md) — `fade` と `overflowGlow` のためにこのコンテナがマウントする、共有の端の描画器です。
- [HkCard](./card.md) — 自分の本体をスクロールする小さなサーフェスです。
