---
title: PlaceholderMarquee プレースホルダーマーキー
icon: type-outline
component:
  layer: layer1
  group: text-inputs
  order: 120
  vue: HkPlaceholderMarquee
---

# PlaceholderMarquee

`HkPlaceholderMarquee` は、入力欄に収まらないプレースホルダーのためのオーバーフロー戦略です。`marquee` モードでは、テキストが収まっている間はオーバーレイが目に見えない計測プローブとして DOM に残り、ホストの input はネイティブのプレースホルダーを示します。テキストがあふれるとオーバーレイが可視になり、クリッピングウィンドウの中でテキストを 3 つ横に並べて描画し、帯をループで平行移動させます。`truncate` モードでは、代わりにコンテナの端でテキストを切り落とします。

このコンポーネントに Rust のミラーはありません。Vue 専用です。

- 単位ピッカー付きのトークン予算は [HkTokenInput](./token-input.md)、タグフィールドは [HkTagInput](./tag-input.md) です。
- 通貨の金額は [HkMoneyInput](./money-input.md) です。

## インポート

```tsx
import { HkPlaceholderMarquee, type PlaceholderVariant } from "@celestia-island/hikari";
```

コンポーネントが描画するのはオーバーレイだけです。input を所有するのはホストで、`overflowChange` を監視し、そのエッジでネイティブのプレースホルダーをこのオーバーレイと入れ替えます。

## マーキーと切り詰め

`variant="marquee"`（デフォルト）はあふれた部分を流し、`variant="truncate"` は省略記号を付けます。`text` はプレースホルダーの文字列で、`text` が空なら何も描画されません。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkPlaceholderMarquee } from "@celestia-island/hikari";

const stage: CSSProperties = {
  display: "grid",
  gap: "8px",
  padding: "12px 0",
  maxWidth: "240px",
  border: "1px solid #d4d4d8",
  borderRadius: "8px",
  color: "#71717a",
  overflow: "hidden",
};

export default () => (
  <div style={stage}>
    <HkPlaceholderMarquee text="Search across every indexed document" />
    <HkPlaceholderMarquee text="Search across every indexed document" variant="truncate" />
  </div>
);
```

## 速度と方向

`speed` は帯の移動速度でピクセル毎秒、デフォルトは 24 です。負の速度では右向きに流れ（ループが逆再生されます）、速度 0 では帯は静止したテキストとして止まります。非有限の速度も同様で、デフォルトの速さにフォールバックします。動きは純粋に CSS です。登録済みの無限キーフレームアニメーション 1 つで、ループの距離と時間はインラインのカスタムプロパティにあり、毎フレームではなくジオメトリの変化ごとに 1 度だけ測定されます。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkPlaceholderMarquee } from "@celestia-island/hikari";

const stage: CSSProperties = {
  display: "grid",
  gap: "6px",
  padding: "12px 0",
  maxWidth: "200px",
  border: "1px solid #d4d4d8",
  borderRadius: "8px",
  color: "#71717a",
  overflow: "hidden",
};

export default () => (
  <div style={stage}>
    <HkPlaceholderMarquee text="Slow, left to right" speed={8} />
    <HkPlaceholderMarquee text="Fast, right to left" speed={-64} />
    <HkPlaceholderMarquee text="Parked in place" speed={0} />
  </div>
);
```

## input への組み込み

オーバーレイは入力ではなくジオメトリに反応します。ホスト要素の `ResizeObserver` がサイズの変化のたびに再測定し、`text` の変更は次の描画のあとに再測定します。オーバーレイ自身のエッジはホストより半ピクセル外側にあり、このイプシロンがぴったり収まる場合を静止させます。また `setActive(active)` を公開してホストが input にフォーカスしている間は帯を止められるようにし、`measure()` で強制的に計測を 1 度走らせられます。オーバーレイは `aria-hidden` なので、input 自身のアクセシブル名と競合することはありません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `variant` | `String as PropType<PlaceholderVariant>` | `"marquee"` | — |
| `speed` | `Number` | `24` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `overflowChange` | `boolean` |

<!-- api:end -->

## アクセシビリティ

- オーバーレイは `aria-hidden="true"` です。プレースホルダーのオーバーレイはテキストを覆うもので、フィールドの名前や説明になることは決してありません。
- 流れる帯は視覚的なアフォーダンスにすぎません。ポインターやキーボードのユーザーは、これまでどおりフィールドの `placeholder` / `aria-label` を読みます。
- アニメーションはコンポジター上で動き、ホストの input にフォーカスしている間はコンポーネントがそれを止めるので、アクティブなカーソルの下で走ることはありません。アニメーションコンテキストの切り替え（`html[data-css-animations="0"]` とモーション低減）でも止まります。

## 関連コンポーネント

- [HkMoneyInput](./money-input.md) — 正準の 10 進テキストの上の通貨金額です。
- [HkTokenInput](./token-input.md) — 単位ピッカー付きのトークン予算です。
- [HkTagInput](./tag-input.md) — 検索できるカタログ付きの、順序付きのタグフィールドです。
- [HkTemplateField](./template-field.md) — `{{ token }}` の埋め込みテンプレート用エディターです。
