---
title: Divider ディバイダー
icon: separator-horizontal
component:
  layer: layer2
  group: scroll-layout
  order: 50
  vue: HkDivider
  rust: Divider
---

# Divider

`HkDivider` は表示専用の罫線です。1px のボーダーをまとった素の `div` 1 つで、4 つの直交する修飾の軸——`orientation`、`tone`、`variant`、`spacing`——と、縦専用の `length` を持ちます。子もテキストも状態もなく、アクセシビリティツリーから身を隠すので、スクリーンリーダーが読み上げるセパレーターになることは決してありません。

- 散文の 2 つのブロックの間の罫線はディバイダーです。見出しと本体が必要なパネル全体は [HkSectionCard](./section-card.md) です。
- リストの中の行を区切るには、リスト自身の行の間隔が正しい場所です。すべての行の間にディバイダーを置くのは、リストがすでに所有しているクロームです。
- 線のない隙間はディバイダーではなく余白です。ここでの `spacing` は、罫線そのものに伴う呼吸の余地を測るだけです。

## インポート

```tsx
import { HkDivider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Divider, DividerOrientation, DividerTone, DividerVariant, DividerSpacing, DividerLength
use hikari_components::prelude::*; // rsx!, VNode
```

Rust の形は通常の関数 `Divider(DividerProps { … })` です。`rsx!` の中ではどのプロップも省略でき、5 つすべてを省略すると Vue のコンポーネントがデフォルトで描画するのと同じ素の `hk-divider` の罫線になります。

## 向きと色調

`orientation` は軸を選びます。`horizontal`（デフォルト）は修飾のない基底のクラスで、インラインの幅いっぱいを取ります。`vertical` は `hk-divider-vertical` を足し、フレックスの行のブロック軸に沿って伸びる罫線になります。`tone` はインクの重さで、`subtle` がデフォルト、`faint` はゾーンの間で使うより軽いヘアライン、`input` は入力の行を区切るのにより重い線です。修飾のクラスを出すのはデフォルトでない値だけなので、クラス一覧は設定と同じだけ短くとどまります。

縦の罫線は、そのフレックスの行の高さに応じて伸びます。`alignItems: "stretch"`（または交差軸のデフォルト）の行を与えれば最も高い隣人に広がり、`length` を固定すればそのサイズで自分を中央に寄せます。`alignItems: "center"` の行も伸びる罫線にとって問題ありません。`align-self: stretch` がコンテナの揃えに優先するからです。

```hikari tsx
import { HkDivider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "stretch", minHeight: "40px" };

export default () => (
  <div style={column}>
    <p>Above the subtle rule.</p>
    <HkDivider />
    <p>Below it.</p>
    <HkDivider tone="faint" />
    <HkDivider tone="input" />
    <div style={row}>
      <span>Left</span>
      <HkDivider orientation="vertical" />
      <span>Right</span>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        p { "Above the subtle rule." }
        Divider {}
        p { "Below it." }
        Divider { tone: DividerTone::Faint }
        Divider { tone: DividerTone::Input }
        div { style: "display:flex;gap:12px;align-items:stretch;min-height:40px",
            span { "Left" }
            Divider { orientation: DividerOrientation::Vertical }
            span { "Right" }
        }
    }
}
```

## バリアント、余白、縦の長さ

`variant` は線を替えます。`solid` がデフォルトで何も出力せず、`dashed` が `hk-divider-dashed` を足します。`spacing` は罫線の周りの呼吸の余地で、`none`（デフォルト、余白なし）、続いて `xs` / `sm` / `md` / `lg` / `xl` で、水平の罫線には `margin-block`、縦の罫線には `margin-inline` として適用されます。同じ段でも軸によって縦の空気にも横の空気にも読めるのです。

`length` は縦の罫線のその軸に沿ったサイズです。`stretch`（デフォルト）は `align-self: stretch` と `height: auto` を保ち、それ以外の段は罫線を中央に寄せ（`align-self: center`）、高さを固定します。水平の罫線は `length` をまったく無視します。シートのすべての長さの規則は `.hk-divider-vertical` の下にスコープされているからです。

```hikari tsx
import { HkDivider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", minHeight: "40px" };

export default () => (
  <div style={column}>
    <p>Dashed, with md spacing on both sides.</p>
    <HkDivider variant="dashed" spacing="md" />
    <p>Solid without spacing.</p>
    <HkDivider variant="solid" />
    <div style={row}>
      <span>Short</span>
      <HkDivider orientation="vertical" length="sm" tone="input" />
      <span>rule</span>
      <HkDivider orientation="vertical" length="lg" spacing="sm" />
      <span>Tall</span>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        p { "Dashed, with md spacing on both sides." }
        Divider { variant: DividerVariant::Dashed, spacing: DividerSpacing::Md }
        p { "Solid without spacing." }
        Divider { variant: DividerVariant::Solid }
        div { style: "display:flex;gap:12px;align-items:center;min-height:40px",
            span { "Short" }
            Divider { orientation: DividerOrientation::Vertical, length: DividerLength::Sm, tone: DividerTone::Input }
            span { "rule" }
            Divider { orientation: DividerOrientation::Vertical, length: DividerLength::Lg, spacing: DividerSpacing::Sm }
            span { "Tall" }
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
| `orientation` | `String as PropType<DividerOrientation>` | `"horizontal"` | — |
| `tone` | `String as PropType<DividerTone>` | `"subtle"` | — |
| `variant` | `String as PropType<DividerVariant>` | `"solid"` | — |
| `spacing` | `String as PropType<DividerSpacing>` | `"none"` | — |
| `length` | `String as PropType<DividerLength>` | `"stretch"` | — |

### Rust

**プロップ** — `Divider`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `orientation` | `DividerOrientation` | `DividerOrientation::Horizontal` | The rule's axis (Vue default `"horizontal"`). |
| `tone` | `DividerTone` | `DividerTone::Subtle` | Color weight (Vue default `"subtle"`). |
| `variant` | `DividerVariant` | `DividerVariant::Solid` | Stroke (Vue default `"solid"`). |
| `spacing` | `DividerSpacing` | `DividerSpacing::None` | Breathing room (Vue default `"none"`). |
| `length` | `DividerLength` | `DividerLength::Stretch` | Vertical height (Vue default `"stretch"`). |

<!-- api:end -->

## アクセシビリティ

- 罫線はどちらの形でも `aria-hidden="true"` なので、支援技術からは見えません。境界を読み上げることはできず、フォーカスもキーボードからの到達もできません。
- 意味を運ぶ視覚的な区切り——「この 2 つのグループは別のもの」——は、その意味をマークアップに必要とします。見出し、ラベル付きのグループ、または内容の周りに自分で著す `role="separator"` の要素です。ディバイダーはスタイリングにすぎません。
- ディバイダーは装飾なので、スタイルシートを失ったページは線だけを失います。フォームやリストの中で、理解するためにディバイダーに依存しているものは何もありません。

## 関連コンポーネント

- [HkSectionCard](./section-card.md) — 見出し付きのセクション。見出し、ヒント、カードという、ディバイダーがほのめかすだけの構造です。
- [HkScrollContainer](./scroll-container.md) — このファミリーの他のページがその端を扱うスクロール領域。
- [HkCard](./card.md) — 区切られたセクションが通常その中に座る、縁のある面。
