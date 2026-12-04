---
title: Waterfall ウォーターフォール
icon: gallery-vertical
component:
  layer: layer2
  group: scroll-layout
  order: 90
  vue: HkWaterfall
  rust: Waterfall
---

# Waterfall

`HkWaterfall` はバケットでグループ化されたカードのウォーターフォールの基本ビューです。項目の流れを順序付きのセクション（レポートや履歴のビューの日ごとのバケット）にグループ化し、各セクションを独立した列にレイアウトし、そのすべてをコンポーネントが所有する 1 つのスクロール領域の中に収めます。チャットのウォーターフォールが共有する親で、仕組み（バケット化、列、ウィンドウ化、アクティブなバケットの追跡）を所有し、内容はスロットから届くので所有しません。

- ホスト自身のスクロールの面——モーダルの本体、ページのセクション——の中に住み、密な詰め込みだけを必要とする有界のカードの集合は [HkMasonry](./masonry.md) です。同じ列の考え方で、スクロールを所有せず、仮想化もしません。
- 列のない素の縦のリストは `HkCardList` です。ウォーターフォールは、カードの高さが異なり、帯に分かれるのではなく詰め込まれるべき内容のためのものです。
- ウォーターフォールが転送するドックのスロット（`dockTop` / `dockBottom`）は [HkScrollContainer](./scroll-container.md) に属し、ページの上に浮くドックは [HkDockBar](./dock-bar.md) です。

## インポート

```tsx
import { HkWaterfall, type WaterfallBucket, type WaterfallCardSlotProps } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Waterfall, WaterfallBucket, WaterfallItem, WaterfallColumns, waterfall_group_buckets
use hikari_components::prelude::*; // rsx!, VNode
```

Rust の形は通常の関数 `Waterfall(WaterfallProps { … })` です。2 つの形は構造の上で 1 点異なります。Vue は平坦な `items` の流れと `bucketOf(item, index)` のコールバックを受け取って自分でグループ化し、Rust のミラーはセクションをデータ（`buckets: Vec<WaterfallBucket>`）として受け取ります。平坦な流れをいまだに保持しているホストは `waterfall_group_buckets` でバケット化してください。各項目自身の `bucket` フィールドを読み、Vue のマップが行うのと同じ初出順を保ちます。

## バケットと列

セクションは `bucketOf` から来ます。`itemKeyOf` と違い、項目と**流れ全体**でのそのインデックスで呼ばれ、キーは初出の順を保ちます。`null`、`undefined`、`""` のキーは同じ名前のないセクションに着地し、`bucketOf` がまったくないとリストは 1 つの平坦なセクションになります。各セクションはそのキーを `data-*` 属性（デフォルトは `data-waterfall-bucket`）に載せるので、ジャンプがそこを指せます。

`columns` は個数か `"auto"` です。`"auto"` は計測された幅と `columnMinWidth` から個数を導出します。セクションの中では項目は**古い → 新しい**の順に歩かれ、それぞれが現在最も短い列に落とされます。新しく先頭に追加された（最新の）項目は歩みの最後の段なので、古い項目が列を変えることはありません。列よりカードの少ないセクションは、行の取り分を食うのではなく幅ゼロに畳まれる「空の」列を残します。

```hikari tsx
import { HkWaterfall, HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

interface Report { id: string; day: string; title: string }

const reports: Report[] = [
  { id: "r3", day: "Today", title: "Nightly export" },
  { id: "r2", day: "Today", title: "Index rebuild" },
  { id: "r1", day: "Yesterday", title: "Backup" },
];

const frame: CSSProperties = { height: "320px", maxWidth: "520px" };

export default () => (
  <div style={frame}>
    <HkWaterfall
      items={reports}
      columns={2}
      bucketOf={(item) => (item as Report).day}
      itemKeyOf={(item) => (item as Report).id}
      ariaLabel="Reports"
      v-slots={{
        bucketHeader: ({ bucketKey }: { bucketKey: string }) => <h3>{bucketKey}</h3>,
        card: ({ item }: { item: unknown }) => (
          <HkCard title={(item as Report).title}>
            <p>Finished with no warnings.</p>
          </HkCard>
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:320px;max-width:520px",
        Waterfall {
            aria_label: Some("Reports".to_string()),
            columns: WaterfallColumns::Count(2),
            buckets: vec![
                WaterfallBucket {
                    key: "Today".to_string(),
                    header: Some(rsx! { h3 { "Today" } }),
                    items: vec![
                        WaterfallItem { key: "r2".to_string(), bucket: "Today".to_string(), content: rsx! { Card { title: Some("Index rebuild".to_string()), p { "Finished with no warnings." } } } },
                        WaterfallItem { key: "r3".to_string(), bucket: "Today".to_string(), content: rsx! { Card { title: Some("Nightly export".to_string()), p { "Finished with no warnings." } } } },
                    ],
                },
                WaterfallBucket {
                    key: "Yesterday".to_string(),
                    header: Some(rsx! { h3 { "Yesterday" } }),
                    items: vec![
                        WaterfallItem { key: "r1".to_string(), bucket: "Yesterday".to_string(), content: rsx! { Card { title: Some("Backup".to_string()), p { "Finished with no warnings." } } } },
                    ],
                },
            ],
        }
    }
}
```

どちらの形でも 2 つ目のセクションは 1 枚のカードを 2 列にまたがって持ち、その 2 つ目の列は隣に半幅のゴーストを残すのではなく畳まれます。Rust のサンプルで末尾の `data-empty` の列がマークアップに見えるのは、まさにそのためです。

## 自動の列とレール

`columns="auto"` では個数は `floor(width / columnMinWidth)` で、1 を下回りません。Vue はその幅を自前のルートの `ResizeObserver` を通して読み、Rust のミラーはそれを `width` プロップとして受け取ります（0 は「不明」を意味し、1 列になります）。`rail` スロットはスクローラーの上に兄弟として描画されます。Vue 側ではバケット、アクティブなキー、`jumpToBucket` の関数を受け取り、Rust のミラーでは同じデータでホストが組み立てる素の `Option<Element>` です。ミラーは自前の `jumpToBucket` を出荷せず、スクロールの仕組みはホストに委ねて、代わりに純粋な判断の関数（`waterfall_active_bucket`、`waterfall_back_top_visible`）をエクスポートします。

Vue の形はさらに `jumpToBucket`、`backToTop`、`getScrollTop`、`refresh` と、ライブな `activeBucket` / `backTopVisible` の ref を公開し、`update:activeBucket` / `update:backTopVisible` を emit します。これにより利用側のトップへ戻るボタンは、独自のリスナーを足すのではなく同じスクロールのパスに乗ります。

```hikari tsx
import { HkWaterfall, HkCard, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", maxWidth: "640px" };

function card(label: string) {
  return (
    <HkCard title={label}>
      <p>Two lines of summary.</p>
      <p>And a second paragraph.</p>
    </HkCard>
  );
}

export default () => (
  <div style={frame}>
    <HkWaterfall
      items={[{ id: "n1" }, { id: "n2" }, { id: "o1" }]}
      columns="auto"
      columnMinWidth={180}
      bucketOf={(item) => ((item as { id: string }).id.startsWith("n") ? "Newest" : "Older")}
      estimatedItemHeight={140}
      ariaLabel="Recent activity"
      v-slots={{
        bucketHeader: ({ bucketKey }: { bucketKey: string }) => <h3>{bucketKey}</h3>,
        rail: () => <div style={{ display: "flex", gap: "6px", paddingBottom: "8px" }}>
          <h3 style={{ margin: 0, fontSize: "12px" }}>Newest</h3>
          <HkButton size="sm" variant="ghost">Jump</HkButton>
        </div>,
        card: ({ item }: { item: unknown }) => card((item as { id: string }).id),
        overlay: () => <HkButton size="sm" variant="secondary">Back to top</HkButton>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:320px;max-width:640px",
        Waterfall {
            aria_label: Some("Recent activity".to_string()),
            columns: WaterfallColumns::Auto,
            width: 640.0,
            column_min_width: 180.0,
            buckets: waterfall_group_buckets(&[
                WaterfallItem { key: "n1".to_string(), bucket: "Newest".to_string(), content: rsx! { Card { title: Some("n1".to_string()), p { "Two lines of summary." } } } },
                WaterfallItem { key: "n2".to_string(), bucket: "Newest".to_string(), content: rsx! { Card { title: Some("n2".to_string()), p { "Two lines of summary." } } } },
                WaterfallItem { key: "o1".to_string(), bucket: "Older".to_string(), content: rsx! { Card { title: Some("o1".to_string()), p { "Two lines of summary." } } } },
            ]),
            overlay: Some(rsx! { Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Back to top" } }),
        }
    }
}
```

## 空状態

`empty` スロットはバケットがまったくないとき、セクションの代わりに描画されます。Vue 側では空の `items` 配列、Rust 側では空の `buckets` ベクターです。スクロール領域、レール、オーバーレイはその周りにマウントされたままなので、トップへ戻るボタンやコンポーザーのドックが内容とともにちらついて消えることはありません。

```hikari tsx
import { HkWaterfall, HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px", maxWidth: "480px" };

export default () => (
  <div style={frame}>
    <HkWaterfall
      items={[]}
      ariaLabel="Reports"
      v-slots={{ empty: () => <HkEmptyState title="No reports yet" description="Runs appear here as they finish." /> }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:220px;max-width:480px",
        Waterfall {
            aria_label: Some("Reports".to_string()),
            buckets: Vec::new(),
            empty: Some(rsx! { EmptyState { title: Some("No reports yet".to_string()), description: Some("Runs appear here as they finish.".to_string()) } }),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<readonly unknown[]>` | — | ✓ |
| `bucketOf` | <code>Function as PropType&lt;(item: unknown, index: number) =&gt; string &#124; null &#124; undefined&gt;</code> | `undefined` | — |
| `itemKeyOf` | `Function as PropType<(item: unknown, index: number) => string>` | `undefined` | — |
| `columns` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `1` | — |
| `columnMinWidth` | `Number` | `320` | — |
| `estimatedItemHeight` | `Number` | `120` | — |
| `estimatedItemHeightOf` | `Function as PropType<(item: unknown, index: number) => number>` | `undefined` | — |
| `overscanScreens` | `Number` | `1` | — |
| `animate` | `Boolean` | `true` | — |
| `activeBucket` | `String` | `undefined` | — |
| `activeThreshold` | `Number` | `24` | — |
| `backTopShow` | `Number` | `undefined` | — |
| `backTopHide` | `Number` | `undefined` | — |
| `sectionAttr` | `String` | `"data-waterfall-bucket"` | — |
| `ariaLabel` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:activeBucket` | — |
| `update:backTopVisible` | — |

### Rust

**プロップ** — `Waterfall`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `buckets` | `Vec<WaterfallBucket>` | `[]` | The sections to render (Vue: `items` + `bucketOf`). |
| `columns` | `WaterfallColumns` | `WaterfallColumns::Count(1)` | Column count, or `Auto` from `width` / `column_min_width`. |
| `column_min_width` | `f64` | `WATERFALL_DEFAULT_COLUMN_MIN_WIDTH (320.0)` | Minimum column width (px) used by `Auto` (Vue: `columnMinWidth`). |
| `width` | `f64` | `0.0` | Container width in px for `Auto` (Vue measures it; 0 = unknown → one column). |
| `section_attr` | `String` | `WATERFALL_DEFAULT_SECTION_ATTR.to_string()` | The `data-*` attribute carrying each section's bucket key (Vue: `sectionAttr`); validated by `waterfall_section_attr`. |
| `aria_label` | `Option<String>` | `None` | Accessible label for the waterfall region (Vue: `ariaLabel`). |
| `rail` | `Option<Element>` | `None` | The `rail` slot, drawn behind the scroller (a timeline mirroring the buckets). |
| `overlay` | `Option<Element>` | `None` | The `overlay` slot (floating affordances such as a back-to-top FAB). |
| `empty` | `Option<Element>` | `None` | The `empty` slot, rendered instead of the sections when there are no buckets. |

<!-- api:end -->

## アクセシビリティ

- リージョンは `ariaLabel`（ウォーターフォールのルートの `aria-label`）から名前を得ます。それがなければルートは名前のない `div` なので、ウォーターフォールがページの区別できるリージョンであるときはいつでも渡してください。
- すべてのカードはホストのスロットの中身なので、読み上げ順は列の描画順です。古い順から新しい順への配置は、DOM の順が項目の流れではなく列に従うことを意味します。流れの順で到達する必要があるカードは、自前の見出しを運ぶべきです。
- Vue のウィンドウ化はビューポート付近の画面だけをマウントしたままに保ちます（`overscanScreens`）。Rust のミラーにはウィンドウ化がなくすべてのカードをマウントするので、非常に長いセクションはそちらでは DOM 全体のコストになります。
- プログラムによるジャンプは Vue 側で `prefers-reduced-motion` を読み、即時のスクロールにフォールバックします。Rust のミラーは自前のスクロール要素を所有するホストのために、純粋な判断の関数をエクスポートします。

## 関連コンポーネント

- [Masonry](./masonry.md) — ホスト自身のスクロールの面の中の有界のカードの集合のための、計測され仮想化されない詰め込み。
- [Card](./card.md) — `card` スロットの中の通常のカード。
- `CardList` — カードの、素の 1 列のリスト。
- [ScrollContainer](./scroll-container.md) — ウォーターフォールがドックのスロットを転送するスクロールのホスト。
