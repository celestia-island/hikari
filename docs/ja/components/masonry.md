---
title: Masonry メイソンリー
icon: brick-wall
component:
  layer: layer2
  group: scroll-layout
  order: 100
  vue: HkMasonry
---

# Masonry

`HkMasonry` は軽量で計測に基づくメイソンリーです。項目の流れが独立したフレックスの列に詰め込まれ、各カードは**計測された**高さによって現在**最も短い**列に落とされます。なのでどの列も 1 つの連続した積み重ね——カードの後にカード、最も高い隣人を待つ行の帯には決してならない——として読めます。スクロールも仮想化も所有せず、中身から自分のサイズを決める普通のブロックです。

- 仮想化され、スクロールを所有し、バケットでグループ化された兄弟は [HkWaterfall](./waterfall.md) です。カードの集合が有界で、ホストがすでにスクロールする面——モーダルの本体、設定のドロワー、ページのセクション——の中に住むときにこのコンポーネントを使ってください。
- カードの 1 列のリストは `HkCardList` です。すべてのカードが同じ高さなら、詰め込むより普通のグリッドのほうが単純です。
- このコンポーネントは Vue の形 1 つを出荷し Rust のミラーを持たないので、同じ面の Rust のホストは自前のレイアウトを保ちます。

## インポート

```tsx
import { HkMasonry, type MasonryCardSlotProps } from "@celestia-island/hikari";
```

Rust の対応物はありません。`packages/components/src` は `Masonry` もメイソンリーの基本要素も運んでいないので、詰め込みは Vue 側にだけ存在します。

## 計測に基づく詰め込み

すべてのカードはコンポーネントが `ResizeObserver` で監視するラッパーに座ります。カードの中身の高さが変わると——行がその場で入れ替わるなど——新しい高さが報告され、その下のすべてが詰め込み直されます。ラッパーはレイアウトに透明（`min-width: 0`）で、カードが何を描画してもオブザーバーがキーごとに 1 つの安定したボックスを持つために存在します。高さゼロの報告（`display: none` のサブツリー）は無視されるので、隠れたカードは表を汚すのではなく最後に知られた高さを保ちます。

これがレイアウトを CSS の multicol ではなくフレックスの列にする理由です。multicol のバランサーは内容を断片化し、古いままになりえます。変化前の列の高さを保って、カードを古い下端で切り取るのです。フレックスの列には断片化するものが何もありません。カードはまるごと置かれるか、レイアウトが壊れているかのどちらかです。

```hikari tsx
import { HkMasonry, HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

interface Note { id: string; title: string; lines: string[] }

const notes: Note[] = [
  { id: "a", title: "Short", lines: ["One line."] },
  { id: "b", title: "Tall", lines: ["First.", "Second.", "Third."] },
  { id: "c", title: "Medium", lines: ["First.", "Second."] },
  { id: "d", title: "Short", lines: ["One line."] },
];

const frame: CSSProperties = { maxWidth: "520px" };

export default () => (
  <div style={frame}>
    <HkMasonry
      items={notes}
      columns={2}
      itemKeyOf={(item) => (item as Note).id}
      ariaLabel="Notes"
      v-slots={{
        card: ({ item }: { item: unknown }) => (
          <HkCard title={(item as Note).title}>
            {(item as Note).lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </HkCard>
        ),
      }}
    />
  </div>
);
```

## 列

`columns` は個数か `"auto"`（デフォルト）です。`"auto"` はルートの計測された幅と `columnMinWidth`（デフォルト 220px）から個数を導出し、1 を下回りません。すべての列が `flex: 1 1 0` を共有するので、ある列で計測した高さは他のすべての列でも有効なままです。その不動点のおかげで、計測 / 詰め込みのループは振動するのではなく 1 回の再分配で収束します。

項目は**最初 → 最後**の順に、現在最も短い列へ歩きます。そのため詰め込みは、高さが許す限り読み上げ順を保ちます。オブザーバーがまだ報告していない高さはゼロではなく**1 単位**として数えます。素のゼロではどの合計も等しいままで、走査は流れ全体を最初の列に取り残してしまうからです。計測されていない流れは個数に貪欲に詰め込まれ、最初の観測のパスで自分を正します。

列の間隔は兄弟のマージンで、コンテナの `gap` ではありません。畳まれた空の列がどちらの端でも隙間を生まないためです。カードのない列（項目が列より少ない）は、生き残ったカードを半幅でゴーストの隣に残すのではなく幅ゼロに畳まれます。ホストは `--hk-masonry-gap` のカスタムプロパティで密度を調整し、それがカードの縦の隙間と兄弟の横のマージンの両方を駆動します。

```hikari tsx
import { HkMasonry, HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const labels = ["A", "B", "C", "D", "E", "F"];

const frame: CSSProperties = { maxWidth: "560px", ["--hk-masonry-gap" as string]: "16px" };

export default () => (
  <div style={frame}>
    <HkMasonry
      items={labels}
      columns="auto"
      columnMinWidth={160}
      itemKeyOf={(item) => String(item)}
      ariaLabel="Cards"
      v-slots={{ card: ({ item }: { item: unknown }) => <HkCard title={String(item)}><p>Body</p></HkCard> }}
    />
  </div>
);
```

## 空状態とキー

`itemKeyOf` は高さの表と列をまたぐ移動のキーになる安定した同一性を供給します。それがなければ位置のインデックスが流れのキーになり、描画はされますが、途中から項目が削除されるたびにすべてのラッパーを計測し直します。空の `items` の配列は、同じルートの中で列の代わりに `empty` スロットを描画します。

```hikari tsx
import { HkMasonry, HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "480px" };

export default () => (
  <div style={frame}>
    <HkMasonry
      items={[]}
      ariaLabel="Notes"
      v-slots={{ empty: () => <HkEmptyState title="Nothing pinned yet" description="Pin a note to see it here." /> }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<readonly unknown[]>` | — | ✓ |
| `itemKeyOf` | `Function as PropType<(item: unknown, index: number) => string>` | `undefined` | — |
| `columns` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `"auto"` | — |
| `columnMinWidth` | `Number` | `220` | — |
| `ariaLabel` | `String` | `undefined` | — |

<!-- api:end -->

## アクセシビリティ

- ルートは `ariaLabel` から名前を得ます。それがなければメイソンリーは名前のない `div` で、スクリーンリーダーのユーザーは飛ばすためのリージョンなしにそのカードに出会います。
- 読み上げ順は列の DOM の順で、詰め込みは最短の列へ流れを最初 → 最後の順に歩くので、カードの DOM 上の位置は `items` の中の位置ではありません。流れの順が重要なら、各カードに自前の見出しを与え、その見出しをナビゲートの単位にしてください。
- 計測用のラッパーはレイアウトに透明で独自のセマンティクスを持たないので、カード自身のアクセシブル名はカードのままです。
- コンポーネントはキーボードの処理を足しません。フォーカスの停止点はすべて中身のもので、通常の文書の順に並びます。

## 関連コンポーネント

- [Waterfall](./waterfall.md) — チャットの流れのための、仮想化され、スクロールを所有し、バケットでグループ化された兄弟。
- `CardList` — ページ送りと空状態を備える 1 列のカードのリスト。
- [Card](./card.md) — `card` スロットが通常描画するカード。
- [EmptyState](./empty-state.md) — `empty` スロットが通常描画するパネル。
