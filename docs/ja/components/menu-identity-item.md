---
title: メニュー識別項目
icon: id-card
component:
  layer: layer2
  group: menus-tabs
  order: 70
  vue: HkMenuIdentityItem
  rust: MenuIdentityItem
---

# MenuIdentityItem

`HkMenuIdentityItem` はユーザーのメニューの先頭にある識別の行です。名前と任意の補足の隣に丸いアバターを置き、その下に任意のバッジの連なりを付けます。アバターは URL を与えれば画像になり、与えなければ文字のチップになります。読み込みに失敗した URL は、ブラウザの壊れた画像のグリフではなく同じチップにフォールバックします。

- これは*見た目*の行で、コントロールではありません。どちら側でもクリックのハンドラーもフォーカスの対象もホバーの状態もないので、その隣のアカウントの操作は [MenuActionItem](./menu-action-item.md) のような別々の行から組み立てます。
- そのパディングはメニューパネル自身の行のパディングに、予約された透明の枠線を加えたものなので、同じリストの上のアクションの行やナビゲーションの行と揃います。
- キャプションの下の行のグループは [MenuSection](./menu-section.md)、独自の状態を持つナビゲーションの行は [NavItem](./nav-item.md) です。

## インポート

```tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuIdentityItem
use hikari_components::prelude::*; // MenuIdentityItemProps, rsx!, VNode
```

Rust の形式は通常の関数 `MenuIdentityItem(MenuIdentityItemProps { … })` で、構造体は prelude にあります。`rsx!` の中ではどのプロップも省略できます（5 つのフィールドすべてにデフォルトがあります）ので、空のブロックは「?」のチップと空のテキストの列を描画します。Vue の `#badges` スロットは `badges` フィールドで、`Option<Element>` です。`badges: Some(rsx! { … })` と書いてください。

ミラーは Vue の描画の行単位の移植で、両方は同じスタイルシートから同じクラス名を生みます（クレートに `no_hash` で取り込んであるので、`.hk-menu-identity-item*` はどちら側でもリテラルです）。挙動の差分が 2 つあり、発見に委ねず下で文書化しています。

アバター、文字のフォールバック、alt テキスト

アバターのセルは 36px で `aria-hidden="true"` です。アバターは装飾で、隣の名前が身元です。セルを何が満たすかは `avatarUrl` によります。

- 真の URL は `object-fit: cover` の `<img>` を描画します。alt テキストは `avatarAlt`、`avatarAlt` が空なら `name` です（Vue は `avatarAlt || name` を描画し、Rust の `menu_identity_img_alt` は同じ関数です）。
- 空の URL、またはブラウザが読み込みに失敗した URL は、文字のチップを描画します。`name` の最初の文字を大文字にしたもの、名前がなければ `?` です。失敗のラッチは `HkAvatar` と `HkAvatarButton`（`useAvatarImage`）と共有され、URL ごとなので、新しい `avatarUrl` は行の寿命のあいだ壊れたままではなく新たな試行を得ます。

`name` と `subtitle` はそれぞれ空でないときだけ描画されるので、空文字列は空の行ではなく「行なし」を意味します。列より長い名前は省略記号で切られ、どちらの行も `white-space: nowrap` と `text-overflow: ellipsis` です。

```hikari tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem
          avatarUrl="https://example.com/ada.png"
          name="Ada Lovelace"
          subtitle="ada@celestia.world"
          avatarAlt="Portrait"
        />
        <HkMenuIdentityItem
          avatarUrl="https://example.com/missing.png"
          name="Grace Hopper"
          subtitle="grace@celestia.world"
        />
        <HkMenuIdentityItem name="ada lovelace" subtitle="Fallback letter, unnamed alt" />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem {
            avatar_url: "https://example.com/ada.png".to_string(),
            name: "Ada Lovelace".to_string(),
            subtitle: "ada@celestia.world".to_string(),
            avatar_alt: "Portrait".to_string(),
        }
        // A 404 in the browser flips Vue's row to the letter chip; the
        // snapshot has no such event, so the mirror renders the image branch.
        MenuIdentityItem {
            avatar_url: "https://example.com/missing.png".to_string(),
            name: "Grace Hopper".to_string(),
            subtitle: "grace@celestia.world".to_string(),
        }
        MenuIdentityItem {
            name: "ada lovelace".to_string(),
            subtitle: "Fallback letter, unnamed alt".to_string(),
        }
    }
}
```

失敗のラッチは Vue 専用です。描画のあいだ生き残る状態だからです。Rust のミラーはインスタンスごとの状態を持たず、`avatar_url` が空でなければ常に `img` の枝を描画するので、Rust の形式で古い URL は、ホストが別の URL を渡すまでブラウザの壊れた画像のグリフを保ちます。

バッジと、空のスロットの帯

`#badges` スロットは `div.hk-menu-identity-item__badges` の中に描画され、補足の 2px 下で折り返す flex の行です。そこに置いたチップは自身のサイズと色を保ち、行はそれらを揃えて折り返すだけです。

ラッパーはスロットが*与えられた*ときは常に存在し、何も保持していなくても同じです。提供されたが空の Vue のスロットがパディング付きの帯を保つのとまったく同じです。Vue ではスロットの存在を確かめる（`slots.badges && …`）ので、空の関数を渡してもラッパーは描画されます。Rust でも与えられた `badges: Some(…)` がそれを描画し、`Some(empty_vnode())` も同じです。ラッパーをまったく得ないためにはスロットを省くか `None` を渡してください。

```hikari tsx
import { HkMenuIdentityItem, HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };
const chips: CSSProperties = { display: "flex", gap: "4px", flexWrap: "wrap" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem
          name="Ada Lovelace"
          subtitle="Owner"
          v-slots={{
            badges: () => (
              <div style={chips}>
                <HkTag variant="primary">PRO</HkTag>
                <HkTag>2FA</HkTag>
              </div>
            ),
          }}
        />
        <HkMenuIdentityItem name="Ada Lovelace" subtitle="No badges slot at all" />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem {
            name: "Ada Lovelace".to_string(),
            subtitle: "Owner".to_string(),
            badges: Some(rsx! {
                div { style: "display:flex;gap:4px;flex-wrap:wrap",
                    span { class: "hk-badge", "PRO" }
                    span { class: "hk-badge", "2FA" }
                }
            }),
        }
        MenuIdentityItem {
            name: "Ada Lovelace".to_string(),
            subtitle: "No badges slot at all".to_string(),
        }
    }
}
```

Vue の例のチップは [Tag](./tag.md) のチップです。Rust クレートにはそのコンポーネントのミラーがない（その `Tag` は Rust クレートのネイティブコンポーネント、ミラー以前のオリジナルです）ので、Rust の例は `span.hk-badge` でチップの見た目を保ちます。それはライブラリのバッジがすでに使っているクラスです。

フォールバックの文字、バイト単位で

Vue は `(name || "?").charAt(0).toUpperCase()` を読み、Rust の `menu_identity_fallback_initial` は名前の最初の `char` を読んで大文字にします。ASCII と BMP の文字では両者は一致し、両方のエンジンが共有する展開の場合も同じです（`"ß".toUpperCase()` はどちら側でも `"SS"` です）。

両者は astral の文字では食い違います。JavaScript の `charAt(0)` は UTF-16 のコード単位を指すので、絵文字で始まる名前はサロゲートペアの半分を生み、`toUpperCase` はそれを変えません。Rust の `char` は 1 つの Unicode スカラーなので、ミラーは絵文字そのものを表示します。結合文字や異体字セレクターで始まる名前も同じように振る舞います。Vue は 1 つのコード単位を、Rust は 1 つのスカラーを取ります。フォールバックのチップが重要なときは、最初の文字を素の文字にしておいてください。

```hikari tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem name="ada lovelace" />
        <HkMenuIdentityItem name="ß-traße" />
        <HkMenuIdentityItem name="🦦 otter" subtitle="astral first character" />
        <HkMenuIdentityItem />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem { name: "ada lovelace".to_string() }
        // Both engines expand the sharp s: "ß".to_uppercase() is "SS".
        MenuIdentityItem { name: "ß-traße".to_string() }
        // Vue takes one UTF-16 code unit here (half the pair); Rust takes
        // the whole scalar, so the glyph below is the emoji.
        MenuIdentityItem {
            name: "🦦 otter".to_string(),
            subtitle: "astral first character".to_string(),
        }
        MenuIdentityItem {}
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `avatarUrl` | `String` | `""` | — |
| `name` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `avatarAlt` | `String` | `""` | — |

### Rust

**プロップ** — `MenuIdentityItem`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `avatar_url` | `String` | `""` | Avatar image URL; empty renders the letter fallback (Vue: `avatarUrl`). |
| `name` | `String` | `""` | Primary line (Vue: `name`, default `""`). |
| `subtitle` | `String` | `""` | Secondary line under the name — login email, department… (Vue: `subtitle`, default `""`). |
| `avatar_alt` | `String` | `""` | Accessible label for the avatar image; empty falls back to `name` (Vue: `avatarAlt`, default `""`). |
| `badges` | `Option<Element>` | `None` | The badges run (Vue: the `#badges` slot). |

<!-- api:end -->

## アクセシビリティ

- 行自体は `role="presentation"` でハンドラーを束縛しないので、その中でフォーカスできるものはなく、通知される状態もありません。「アカウント設定を開く」が必要なメニューは、この行をクリック可能にするのではなく、隣に本物のコントロールを置きます。
- アバターのセルは `aria-hidden="true"` なので、`<img>` の `alt` は決して通知されません。スクリーンリーダーが読むのは名前の行です。それでも `avatarAlt` は設定する価値があります。画像がその隠されたセルの外から到達される場合（コピーされた URL、コンテキストメニューの「画像を開く」）のためで、空なら `name` にフォールバックします。
- 文字のチップは隠されたセルの中の `span` なので、これも通知されません。フォールバックのアバターが名前の後で余計な文字として読まれることはありません。
- 名前と補足は列の中の素の `span` なので、レイアウト以外の区切りなしに順に読まれます（「Ada Lovelace, Owner」）。補足は 2 つ目の名前ではなく説明の句にとどめてください。
- バッジはテキストの列の中に描画され、隠され*ません*。そのテキスト（例のチップ、または手書きの文字列）は補足の後に通知されます。短いチップ 2 つはよく読めますが、長い文字列はそうではありません。

## 関連コンポーネント

- [MenuActionItem](./menu-action-item.md) — この識別のブロックの下のインタラクティブな行です。
- [MenuSection](./menu-section.md) — 識別のブロックの下でそれらの行をまとめる、キャプション付きの連なりです。
- [NavItem](./nav-item.md) — 問いの行が身元ではなく行き先であるときの、ナビゲーションの行です。
- [NavSidebar](./nav-sidebar.md) — その行がこの行と同じ先端を共有する、既製のナビゲーションの帯です。
