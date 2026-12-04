---
title: MenuSection メニューセクション
icon: list-collapse
component:
  layer: layer2
  group: menus-tabs
  order: 80
  vue: HkMenuSection
  rust: MenuSection
---

# MenuSection

`HkMenuSection` はキャプション付きのメニューの行の連なりです。行の上の小さなキャプションを、`label` で名付けられた `role="group"` の箱で包みます。キャプションはライブラリの統一されたメニュー項目の文法の 1 つの帯（下が重いリズムなので、キャプションは行の 1 つではなく、下の行の見出しとして読まれます）で、このコンポーネントがその唯一のマークアップです。以前は同じキャプションを呼び出し元ごとに独自のインセットで手書きしていました。

- 中の行はホストが書いたものです。[MenuActionItem](./menu-action-item.md) の行、ナビゲーションの行、手で組んだボタンなどです。セクションはそれらをまとめてキャプションを付けるだけです。
- キャプションはグループのアクセシブル名なので、標準のグループ化の規則に従います。グループが名前を通知し、目に見える帯は支援技術から隠され、グループごとに 2 度ではなく 1 度だけ通知が残ります。
- ユーザーのメニューの上の識別の行は [MenuIdentityItem](./menu-identity-item.md)、インタラクティブなナビゲーションの行は [NavItem](./nav-item.md) です。

## インポート

```tsx
import { HkMenuSection } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuSection, menu_section_caption_visible
use hikari_components::prelude::*; // MenuSectionProps, rsx!, VNode
```

Rust の形式は通常の関数 `MenuSection(MenuSectionProps { … })` で、`MenuSectionProps` は prelude にあります。Vue の `label` はそこでも `label` で、`#label` スロットは `caption: Option<Element>`（`Some(rsx! { … })`）、デフォルトのスロットは `children` です。

`label` は Vue では必須です。Rust の構造体は `Default` で構築できるので、要件は強制ではなくフィールドの上で文書化されています。省略された `label` は空のキャプションと空の `aria-label` を描画し、それはまさにこのコンポーネントが防ぐために存在する名前のないグループです。

ラッパーは独自の飾りを持たず、帯はキャプションが所有します。このコンポーネントは独自のスタイルシートも出荷しません。`HkMenuSection.tsx` は scss をインポートせず、2 つのクラス名（`.hk-menu-section`、`.hk-menu-section-label`）はライブラリのグローバルの管理トークンの規則によってメニュー項目の文法に束縛されているので、同じクラスを手で描画するホストとこのコンポーネントは 1 つの宣言を共有します。Rust のミラーも同じ規則に従い、独自のシートを登録しません（2 つ目のコピーは規則を 2 度 emit することになります）。

キャプションと、それを上書きするスロット

`label` は 2 つの役割を同時に担います。グループのアクセシブル名（`role="group"` のラッパーの `aria-label`）であり、デフォルトの目に見えるキャプションのテキストです。`#label` スロット（Rust では `caption`）は*目に見える*テキストだけを置き換え（件数、バッジ、より豊かなマークアップ）、`aria-label` はプロップの素の文字列を保ちます。

スロットは目に見えるものを持つときにだけ尊重されます。空白のテキスト、空白だけの文字列、空のフラグメント、コメントだけのフラグメントはすべてプロップのテキストにフォールバックするので、条件付きのキャプションがパディングだけの空の `aria-hidden` の帯を残すことはありません。Vue は描画関数の中で `hasVisibleContent` を使ってその判断をします（親の再描画で vnode が古くなるキャッシュされた computed ではありません）。Rust は同じ走査を `menu_section_caption_visible` として移植しますが、コメントノードの場合を除きます。Rust の vdom にはコメントノードがないので、その分岐はそこで起こりえません。

```hikari tsx
import { HkMenuActionItem, HkMenuSection, iconByName } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuSection label="Temp spaces">
          <HkMenuActionItem label="Scratch" icon={iconByName("FolderOpen")} />
          <HkMenuActionItem label="Sandbox" icon={iconByName("Box")} />
        </HkMenuSection>
        <HkMenuSection label="Long-term">
          <HkMenuActionItem label="Production" icon={iconByName("Layers")} />
        </HkMenuSection>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;width:240px",
        MenuSection {
            label: "Temp spaces".to_string(),
            div { class: "hk-menu-action-item", "Scratch" }
            div { class: "hk-menu-action-item", "Sandbox" }
        }
        MenuSection {
            label: "Long-term".to_string(),
            div { class: "hk-menu-action-item", "Production" }
        }
    }
}
```

Rust クレートには [MenuActionItem](./menu-action-item.md) のミラーがないので、Rust の例は文法のクラスを運ぶ行を手で書きます。まさに文法が意図されている場合です。これらのクラスを自分で描画するホストとコンポーネントが 1 つの宣言を共有します。コンポーネント自身のスタイルシートが同じ理由で意図的に空なのも、同じ規則の 2 つ目のコピーがそれらを 2 重にしてしまうからです。

テキスト以上のキャプション

スロットの目的はすべて、プロップでは表現できないキャプション（「Spaces」と件数、名前とバッジ）です。それには 2 つの規則が伴います。内容はインタラクティブであってはならず（`aria-hidden` の帯の中に描画されるので、そこのフォーカス可能なノードは `aria-hidden` のフォーカス違反です）、その目に見えるテキストはプロップと矛盾してはなりません。支援技術が通知するのは依然としてプロップだからです。

```hikari tsx
import { HkMenuActionItem, HkMenuSection } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const count: CSSProperties = { marginLeft: "6px", color: "#8a929e" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuSection
          label="Spaces"
          v-slots={{ label: () => <span>Spaces<span style={count}>3</span></span> }}
        >
          <HkMenuActionItem label="Personal" active />
          <HkMenuActionItem label="Team" />
          <HkMenuActionItem label="Archive" />
        </HkMenuSection>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;width:240px",
        MenuSection {
            label: "Spaces".to_string(),
            caption: Some(rsx! {
                span {
                    "Spaces"
                    span { style: "margin-left:6px;color:#8a929e", "3" }
                }
            }),
            div { class: "hk-menu-action-item", "Personal" }
            div { class: "hk-menu-action-item", "Team" }
            div { class: "hk-menu-action-item", "Archive" }
        }
    }
}
```

リズムの出どころ

ラッパーは flex の列で、その間隔は親のメニュー自身の行のリズムを写します。デフォルトは 2px で、メニュー自身が使うパネルのクラスは 4px を公開します。積み重なった 2 つのセクションは 6px の積み重ねの余白を取るので、2 つのキャプション付きの連なりは 1 つの長いリストではなく 2 つのグループとして読めます。ここには水平方向のパディングはありません。面自身のインセットが行が受け取る唯一のインセットで、キャプションのインライン方向のインセットは意図的に行よりわずかに小さく、行のアイコンの列のすぐ左にぶら下がります。

リストが間隔ではなく余白で行を分けているなら、セクションの間隔のトークンを `0` にして余白を保ってください。余白はラッパーの内側でも効きます。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |

### Rust

**プロップ** — `MenuSection`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `label` | `String` | `""` | Accessible group name AND the default visible caption text (Vue: `label`, REQUIRED — a Rust props struct is `Default`-constructible, so the required-ness is documented rather than enforced). |
| `caption` | `Option<Element>` | `None` | Richer visible caption content — a badge, a count (Vue: the `#label` slot). |
| `children` | `Element` | `(empty)` | The captioned rows (Vue: the default slot). |

<!-- api:end -->

## アクセシビリティ

- ラッパーは `role="group"` と `label` に等しい `aria-label` を持つ `div` なので、支援技術はその行の前にグループの名前を通知し、箱がキャプション以外何も描かなくてもグループ化は保たれます。
- 目に見えるキャプションの帯は `aria-hidden="true"` です。これは意図的で、グループがすでに名前を通知しているので、帯をアクセシビリティツリーに残すとキャプションを 2 度読むことになります。`#label` スロットがフォーカス可能なものを保持してはならない理由でもあります。`aria-hidden` のサブツリーの中のフォーカス可能なノードは `aria-hidden` のフォーカス違反です。
- キャプションは `text-transform` を帯びません。大文字小文字は翻訳者のものであり、プロップが「Spaces」と言うところにスロットが「spaces」を描画するのは、見えるものと通知されるものの食い違いです。
- セクションはリストではありません。その中にあるという理由で行が `role="option"` や `role="menuitem"` になることはなく、`aria-activedescendant` も書かれません。行の意味論は行自身から、メニュー階層のキーボードの扱いはメニューのコンテナから来ます。
- Rust でも同じ構造が emit されますが、1 つ少ない場合があります。vdom にはコメントノードがないので、Vue でコメントの vnode にコンパイルされるキャプション（空の `v-if` のルート）は生み出せません。残りの可視性の規則（空白のテキスト、空か入れ子のフラグメント、任意の要素）はそのまま移植されます。

## 関連コンポーネント

- [MenuActionItem](./menu-action-item.md) — このセクションがキャプションを付ける行です。
- [MenuIdentityItem](./menu-identity-item.md) — たいてい最初のセクションの上にある識別のブロックです。
- [NavItem](./nav-item.md) — 行の連なりがポップアップのメニューではなくサイドバーに属するときの、ナビゲーションの行です。
- [NavSidebar](./nav-sidebar.md) — グループ化がメニューのセクションではなくアプリ自身のナビゲーションであるときの、ナビゲーションの帯全体です。
