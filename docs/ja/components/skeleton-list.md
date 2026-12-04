---
title: SkeletonList スケルトンリスト
icon: list-start
component:
  layer: layer1
  group: feedback
  order: 70
  vue: HkSkeletonList
---

# SkeletonList

`HkSkeletonList` は積み重ね型のローディングプレースホルダーです。同じ高さの行を 1 段の間隔で区切って並べたリスト状のブロックで、本来の行がまだ届いていない間に描画します。これは [HkSkeleton](./skeleton.md) から作られた Vue 側の便利コンポーネントなので、リストのページではアトムをループする代わりにコンポーネント 1 つで済みます。

- 単独のバーやアバター、任意のサイズのプレースホルダーは [HkSkeleton](./skeleton.md) です。このコンポーネントは全幅の行しか描きません。
- リスト以外の形をした待機（グラフ、カード、ページ全体など）は [HkSpinner](./spinner.md) か、手で配置したスケルトンブロックのセットの担当です。
- リクエストが行 0 件で終わったら、プレースホルダーは [HkEmptyState](./empty-state.md) にバトンを渡します。

## インポート

```tsx
import { HkSkeletonList } from "@celestia-island/hikari";
```

このコンポーネントに Rust の対応物はありません。ミラーのクレートが出荷しているのは [HkSkeleton](./skeleton.md) のアトムだけであり、その `rows` プロップが Rust 側で同じケースをカバーします。

## 件数、高さ、間隔

`count` は描く行数（デフォルト `3`）、`itemHeight` は各行の高さ（デフォルト `"40px"`、典型的なリスト行の高さ）、`gap` は行の間隔（デフォルト `"8px"`）です。`count` はページ数ではなく、スクロールせずに見える範囲に収まる行数に合わせてください。ビューポートより長いプレースホルダーリストは終わらないままスクロールしてしまい、そんな印象は決して望ましくありません。

```hikari tsx
import { HkSkeletonList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px" };

export default () => (
  <div style={column}>
    <HkSkeletonList />
    <HkSkeletonList count={5} itemHeight="56px" gap="12px" />
  </div>
);
```

## トーン

`tone` はそのままアトムに渡されます。`primary`（デフォルト）か `muted` で、`muted` は色付きのパネルの上に置くリスト向けの落ち着いたグレーです。1 つのリストの行はすべて同じトーンになります。明るい行と暗い行が混ざったリストは、プレースホルダーではなくデータとして読めてしまうからです。

```hikari tsx
import { HkSkeletonList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = {
  padding: "16px",
  border: "1px solid #e4e4e7",
  borderRadius: "8px",
  background: "#fafafa",
};

export default () => (
  <div style={panel}>
    <HkSkeletonList count={4} itemHeight="48px" tone="muted" />
  </div>
);
```

## アクセシビリティ

- リストも `aria-hidden` で、中の各行も同様です。ここにあるのはコンテンツではないので、スクリーンリーダーは空の行の列をたどってはいけません。
- ローディング状態はリストを所有する領域側に持たせてください。行の取得中はその領域に `aria-busy="true"` を設定し、届いたら外します。
- プレースホルダーの寸法（高さと間隔）は実際の行に近づけてください。狙いはレイアウトを確保することであり、ずれがあればスケルトンが存在する理由である飛び跳ねをそのまま生んでしまいます。
- 行には名前がないので、領域には独自のビジーテキストか見出しも必要です。プレースホルダーだけでは支援技術に何も伝わりません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `count` | `Number` | `3` | — |
| `itemHeight` | `String` | `"40px"` | — |
| `gap` | `String` | `"8px"` | — |
| `tone` | `String as PropType<SkeletonTone>` | `"primary"` | — |

<!-- api:end -->

## 関連コンポーネント

- [HkSkeleton](./skeleton.md) — このリストを作っている単独のプレースホルダーアトムです。
- [HkEmptyState](./empty-state.md) — 読み込みが何も返さなかったときに示すパネルです。
- [HkSpinner](./spinner.md) — レイアウトがリストでない待機のビジー表示です。
- [HkLoadingVeil](./loading-veil.md) — 面全体が待機しているときのブロッキングオーバーレイです。
