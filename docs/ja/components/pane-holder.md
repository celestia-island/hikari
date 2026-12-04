---
title: PaneHolder ペインホルダー
icon: square-stack
component:
  layer: layer2
  group: motion
  order: 190
  vue: HkPaneHolder
  rust: PaneHolder
---

# PaneHolder

`HkPaneHolder` は**マウントしたまま**にするペインのスロットです。すべてのペインがツリーに残り、ホルダーは内容を入れ替えるのではなく到達可能性を切り替えます。非アクティブなペインは `display: none` で、レイアウトから外れ、不活性で、支援技術からも読めませんが、そのコンポーネントのインスタンス、状態、ウォッチャーはすべて生きたままです。アクティブなものは流れに戻り、一度だけの不透明度の表示で現れます。

- キー付きのディゾルブのプリミティブでは扱えない内容に使います。保存されていないエディターの状態がコンポーネントの中にある**下書きのストア**、組み直すには高価すぎるキャンバスや WebGL のステージ、抜けてはならないソケットなどです。[Crossfade](./crossfade.md) と [TransitionContainer](./transition-container.md) はキーで入れ替えるので、入れ替えが終わると退出する世代は**アンマウント**されます。そうしたどれにも、まさに間違った選択です。
- `active` は**キーではなくブール値**です。1 つのホルダーは 1 つのペインです。タブの面は、すでにある通常のパネルのスロットの隣に、永続させたいペインごとに 1 つのホルダーを描画します。
- 表示は `--duration-normal` の純粋な不透明度で、ディゾルブの言語に合わせます。動きは決して伴いません。退出のアニメーションも**ありません**。出ていくペインはただ隠れます。たいていは入ってくる通常のパネルに覆われ、そのパネル自身のディゾルブが見える入れ替えになるからです。

## インポート

```tsx
import { HkPaneHolder } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PaneHolder, PaneHolderTag
use hikari_components::prelude::*; // PaneHolderProps, rsx!, VNode
```

`PaneHolder` は通常の関数 `PaneHolder(PaneHolderProps { … })` です。`rsx!` の中ではどのプロップも省略できます。`active` のデフォルトは `false` なので、プロップのないホルダーは隠れたペインを描画します。非アクティブなペインのためのホルダーはそうあるべきです。Vue の `active` にはデフォルトがなく、必須の Boolean なので、それを欠いた `<HkPaneHolder>` は隠れたペインではなく型エラーになります。`PaneHolderTag` は `hikari_components` にあり、prelude にはありません。

アクティブ、非アクティブ、生きたまま残るもの

コンポーネントはスロットを `<Tag class="hk-pane-holder" data-active={active || undefined}>` で包みます。この属性は**存在**のマーカーで、真偽のフラグではありません。アクティブなときは書かれ（`data-active` で、ミラーでは `"true"`、Vue では値のない属性）、非アクティブなときはまったく書かれません。スタイルシートの規則が `[data-active]` でキー付けされており、`data-active="false"` はそれらに一致してペインを表示してしまうからです。

残りはスタイルシートが行います。`.hk-pane-holder` は `display: none` で、`[data-active]` がそれを `display: block` に切り替え、一度だけの `hk-pane-holder-in` の不透明度のアニメーションを加えます。どちらの枝でも何もアンマウントされません。ミラーは**状態を一切**持たないことを明言しています（ローカルのシグナルもレジストリも DOM への書き込みもありません）。keep-alive の不変条件はすべてホストのツリーとスタイルシートの 2 つの規則にあるからです。

`tag` はホストの要素を選びます。Vue 自身の型は `"div"` と `"section"`（デフォルトは `div`）を許し、ミラーはそれを閉じた列挙型 `PaneHolderTag::Div` / `::Section` にします。任意の要素名が事故で描画されることは決してありません。

```hikari tsx
import { HkPaneHolder } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const active = ref("draft");
const panes = ["draft", "preview"];

export default () => (
  <div style={frame}>
    <div style={buttons}>
      {panes.map((pane) => (
        <button type="button" key={pane} onClick={() => { active.value = pane; }}>{pane}</button>
      ))}
    </div>
    <HkPaneHolder active={active.value === "draft"}>
      <p>Draft editor — stays mounted, keeps its unsaved text.</p>
    </HkPaneHolder>
    <HkPaneHolder tag="section" active={active.value === "preview"}>
      <p>Preview — the same draft, rendered.</p>
    </HkPaneHolder>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        div { style: "display:flex;gap:8px",
            button { "draft" }
            button { "preview" }
        }
        PaneHolder {
            active: true,
            children: rsx! { p { "Draft editor — stays mounted, keeps its unsaved text." } },
        }
        PaneHolder {
            tag: PaneHolderTag::Section,
            children: rsx! { p { "Preview — the same draft, rendered." } },
        }
    }
}
```

**スナップショットは両方の枝を示し、それが契約のすべてです。** 1 つ目のホルダーは `data-active` を運び、見えるものとして読まれます。2 つ目は `data-active` を持たず `display: none` ですが、そのマークアップ、その内容、したがってそのマウントされたインスタンスはすべてまだそこにあります。不透明度の表示がスナップショットの運べない唯一の部分です。それはアクティブなホルダーに対するスタイルシートのアニメーションで、属性が効いたときにランタイムが駆動し、静止画は単にその決着した状態です。

切り替えと、スタイルシートの 2 つのオプトアウト

表示は**スタイルシートに宣言されたアニメーション**で、インラインの期間ではありません。したがって [TransitionContainer](./transition-container.md) のモーフと違い、メディアクエリとグローバルのスイッチのどちらもそれに届き、どちらもコンポーネントの中のコードを必要としません。

- `html[data-css-animations="0"] .hk-pane-holder[data-active]` はアニメーションを完全に取り除きます。
- `prefers-reduced-motion: reduce` はそれを `--duration-fast`（0.15s）に短くします。

したがってミラーは低モーションのプロップをまったく持ちません。スタイルシートはどちらの形式でも同じファイルで、ホストのドキュメントに同じ 2 つの事実があれば挙動は同一です。

より小さな非対称が 2 つあり、どちらも Rust では追加的です。`class` は `.hk-pane-holder` の後に付加される明示的なプロップで（Vue は属性のフォールスルーで統合し、同じ順序になります）、どちらの形式にも `style` プロップはありません。タグの列挙型は Vue の文字列のキャストを置き換えるので、`PaneHolderTag::from_name` は `Option` を返し、設定からタグを読むホストは文字列を信じるのではなく `None` を扱う必要があります。

```hikari tsx
import { HkPaneHolder } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkPaneHolder active class="draft-pane">
      <p>A single active pane with a host class — the reveal runs once on becoming active.</p>
    </HkPaneHolder>
    <HkPaneHolder active={false} aria-label="Hidden but mounted">
      <p>The inactive branch: no data-active at all, still in the tree.</p>
    </HkPaneHolder>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        PaneHolder {
            active: true,
            class: "draft-pane".to_string(),
            children: rsx! { p { "A single active pane with a host class — the reveal runs once on becoming active." } },
        }
        PaneHolder {
            children: rsx! { p { "The inactive branch: no data-active at all, still in the tree." } },
        }
    }
}
```

`class` はコンポーネント自身のクラスの**後**に着地する（`hk-pane-holder draft-pane`）ので、ホストの規則はシートを分岐させずに 1 つのインスタンスを狙い直せます。Rust ではそれが明示的な `class` プロップで、Vue ではルートに流れ込む素の属性です。

これがそうでないもの

- **遅延マウントではありません。** どちらの言語でも両方の枝が描画されます。非アクティブなホルダーもそのスロットの要素ツリーを組み立てます。*構築*（レイアウトだけではなく）が高価なペインは、ホストが遅延してマウントし、準備ができてからホルダーに渡すべきです。
- **スクロールのコンテナではありません。** ホルダーは独自にスクロールもせず、スクロールの位置も保ちません。`display: none` はその中の何かのスクロールのオフセットを落とすので、読者がどこにいたかを覚えねばならないペインは自分で保存して復元する必要があります。
- **ディスクロージャーではありません。** トリガーも展開の状態も、コントロールへの関連付けもありません。ホストのタブの帯（たとえば `renderPanels` をオフにした [Tabs](./tabs.md)、または独自のボタン）が選択を所有し、`active` を設定します。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `active` | `Boolean` | — | ✓ |
| `tag` | `String` | `"div"` | — |

### Rust

**プロップ** — `PaneHolder`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Whether THIS pane is the active one (Vue: required `active`). |
| `tag` | `PaneHolderTag` | `PaneHolderTag::Div` | The host element (Vue default `div`). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root element. |
| `children` | `Element` | `(empty)` | The pane's content (Vue: the default slot). |

<!-- api:end -->

## アクセシビリティ

- 非アクティブなペインは**アクセシビリティツリーの外**にあります。`display: none` はそれをボックスのツリーから、したがって a11y のツリーからも取り除きますが、その状態は生き残ります。それがディゾルブのプリミティブが与えられないまさにその組み合わせです。読者からは隠れ、アプリのためには生きています。
- ペインがアクティブになったときに通知されるものはありません。ライブリージョンも、`aria-selected` も、スクリーンリーダーが声にする状態の属性もありません。それを切り替えたタブの帯やボタンがその仕事を所有し、ペイン自身の見出しが読者が今何を見ているかを述べるべきです。
- フォーカスは移されず、閉じ込められもしません。非アクティブになったペインの中のフォーカスは隠されたサブツリーとともに失われるので、ペインの中から切り替えるホストは先にフォーカスを外へ移すべきです。ディゾルブのファミリーが求めるのと同じ注意で、理由も同じです。
- ホストに渡した `class` やその他の属性は目に見えるコンテナに着地します。後でアクティブにするつもりのホルダーに `aria-hidden` を付けるべきではありません。スタイルシートの `display: none` がすでにそれを取り除いており、明示的な `aria-hidden="false"` はそれを取り消さないからです。
- 低モーションとグローバルのアニメーションのスイッチはすべてスタイルシートで扱われ（表示はインラインの期間ではなく `@keyframes` のアニメーションです）、どちらの言語でも、控えることを選んだ読者に対してホルダーがアニメーションすることは決してありません。

## 関連コンポーネント

- [Crossfade](./crossfade.md) — キー付きのディゾルブで、舞台を離れるときにアンマウントされる*べき* ペイン向けです。
- [TransitionContainer](./transition-container.md) — 計測されたモーフで、入れ替えがコンテナの箱を変えるとき向けです。
- [DirectionalSwap](./directional-swap.md) — 方向のあるペインの移動で、これもキー付きなのでアンマウントもされます。
- [Tabs](./tabs.md) — どのホルダーをアクティブにするかをたいてい選ぶ帯です。
- [ListTransition](./list-transition.md) — 少数の永続するペインではなく、多数のキー付きの行です。
