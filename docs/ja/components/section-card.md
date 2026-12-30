---
title: セクションカード
icon: square
component:
  layer: layer2
  group: scroll-layout
  order: 60
  vue: HkSectionCard
  rust: SectionCard
---

# SectionCard

`HkSectionCard` は標準の見出し付きセクションです。任意のヒント行を伴う見出しが本体を運ぶ 1 つのカードの上にあり、カードの下には任意の脚注の行があります。これによって、設定のカテゴリー、タブのパネル、ダッシュボードなど、いくつかのリストからなるページが、呼び出し側ごとに余白を手書きするのではなく、見出しから本体へのリズムとヒントのタイポグラフィを 1 つの定義から得られます。

- 見出しのない素の面には [HkCard](./card.md) を使ってください。カードがパネル全体で、キャプションが単純な `title` なら、カードだけで足ります。
- 見出しを必要としない 2 つのブロックの間の罫線には [HkDivider](./divider.md) を使ってください。
- ページレベルの足場がリフレッシュの間も中身のある行を画面に保つところで、このセクションは `loading` が true のときはいつでも本体を置き換えます。下の状態の注記を参照してください。

## インポート

```tsx
import { HkSectionCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SectionCard, SectionCardProps, SectionHeadingLevel
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

Rust の形は通常の関数 `SectionCard(SectionCardProps { … })` です。`rsx!` の中ではどのプロップも省略できます。`title` は `#[default]` を持たない唯一のフィールドで、自身のデフォルトが空文字列なので、省略されたタイトルは何も描かないのではなく空の見出しの要素を描画します。

## 見出し、ヒント、件数

`title` は必須です。`hint` は見出しの下の説明の行で、あらゆるセクションがかつて自前で綴っていた「このリストは何のためか」の文言です。`level` は見出しの要素だけを選び（デフォルトは `h2`、`h3`、キャプションが文書のアウトラインに加わるべきでないときは `div`）、見た目のサイズはヘッダーのスタイルが固定します。`count` はタイトルの隣の末尾のバッジとして描画されます。`dense` は密なパネルのためにヘッダーの間隔を詰めます。

セクションが所有するのはセクション内のリズム（見出しのブロック、次にカード）だけです。セクション*間*の隙間はページに属します。複数の兄弟には親自身の `gap` が必要なのは、このコンポーネントが設計上外側の余白を足さないからで、サンプルのフレックスの列もそのためです。

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };

export default () => (
  <div style={page}>
    <HkSectionCard title="Deployments" hint="One row per release, newest first." count="3">
      <p>The last release went out twelve minutes ago.</p>
    </HkSectionCard>
    <HkSectionCard title="Constraints" level="h2" dense>
      <p>Dense headers suit panels that already sit inside a card.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Deployments".to_string(),
            hint: Some("One row per release, newest first.".to_string()),
            count: Some("3".to_string()),
            p { "The last release went out twelve minutes ago." }
        }
        SectionCard {
            title: "Constraints".to_string(),
            level: SectionHeadingLevel::H2,
            dense: true,
            p { "Dense headers suit panels that already sit inside a card." }
        }
    }
}
```

## スロット：アイコン、アクション、説明、フッター

`icon` は先頭のグリフで、`actions` はタイトルの隣の右揃えの塊です。Vue ではどちらもヘッダーのスロットを通るので、型が通るのは `v-slots` の形です。`description` スロットはテキストでないヒントのためのヘッダーのフォールバックで、`hint` プロップが未設定のときにだけ描画されます。ヘッダーの中のプロップ優先の規則とまったく同じです。`footer` スロットはカードの下に同じリズムで末尾の注記を足すので、それらの注記は利用側ごとの余白ではなくなります。

Rust のミラーでは同じ 4 つが `Element` のスロットです。ヘッダーのアイコンのサイズはホスト自身のものなので、注入されることを期待するのではなく、ヘッダーが使うサイズ（15 単位）でグリフを組み立ててください。

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import { HkButton } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { Component, CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };
const exportIcon: Component = () => <HkIcon name="Layers" size={16} />;

export default () => (
  <div style={page}>
    <HkSectionCard
      title="Exports"
      hint="Runs nightly at 02:00 UTC."
      icon={exportIcon}
      v-slots={{
        actions: () => <HkButton size="sm" variant="secondary">Run now</HkButton>,
        footer: () => <p>Every file lands in the shared bucket under the tenant prefix.</p>,
      }}
    >
      <p>Two exports are queued.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Exports".to_string(),
            hint: Some("Runs nightly at 02:00 UTC.".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::Layers, size: 16 } }),
            actions: Some(rsx! { button { "Run now" } }),
            footer: Some(rsx! { p { "Every file lands in the shared bucket under the tenant prefix." } }),
            p { "Two exports are queued." }
        }
    }
}
```

## 状態と本体の余白

本体には 3 つの状態があります。`error` はアラートで置き換え、`loading` は中央に寄せたスピナーで置き換え、それ以外ではデフォルトスロットが描画されます。両方が設定されていると `error` が優先し、空文字列はエラーなしと数えます。状態は JavaScript の真偽判定に従います。常設の 2 つの状態は*余白のある*カードに乗り（状態はテーブルではなく内容です）、通常の本体は `padded` に従います。`padded` のデフォルトが `false` なのは、テーブルが自前のセルの余白を運び、カードの中にぴったり収まるべきだからです。

`loading` は true のときはいつでも本体を置き換えます。これはページレベルの足場との意図的な違いで、あちらは空の本体だけを置き換え、中身のある行をリフレッシュの間も画面に保ちます。`loading` はセクションの最初の読み込みにだけ渡し、毎回の再取得には渡さないでください。そうしないとリフレッシュがユーザーの読んでいるリストを空白にしてしまいます。

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };

export default () => (
  <div style={page}>
    <HkSectionCard title="Failed to load" error="The export service did not answer.">
      <p>This paragraph is replaced by the alert above.</p>
    </HkSectionCard>
    <HkSectionCard title="Loading" loading>
      <p>This paragraph is replaced while the section is in flight.</p>
    </HkSectionCard>
    <HkSectionCard title="Padded body" padded>
      <p>Prose needs its own inset; a table would sit flush instead.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Failed to load".to_string(),
            error: Some("The export service did not answer.".to_string()),
            p { "This paragraph is replaced by the alert above." }
        }
        SectionCard {
            title: "Loading".to_string(),
            loading: true,
            p { "This paragraph is replaced while the section is in flight." }
        }
        SectionCard {
            title: "Padded body".to_string(),
            padded: true,
            p { "Prose needs its own inset; a table would sit flush instead." }
        }
    }
}
```

## 追加の動詞

`add` は見出しの標準的なローカル追加動詞を転送します。24px のゴーストのプラスボタンが見出しのアクション群の先頭に並びます。アクセシブル名は既定でセクションの `title` を取り、`addLabel` で上書きでき、`addDisabled` で無効になり、クリックはマウスイベント付きの `add` を発火します——セクションはもう `actions` スロットでこのボタンを手作りする必要がありません。Rust ミラーでは同じ動詞は `add`、`add_disabled`、`add_label`、`on_add` です。

カスタムの `actions` は追加ボタンの後に描画され、`add` も `actions` もなければ見出しはアクション群を描画しません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `hint` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `level` | <code>String as PropType&lt;"h2" &#124; "h3" &#124; "div"&gt;</code> | `"h3"` | — |
| `count` | `String` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |
| `error` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `padded` | `Boolean` | `false` | — |
| `add` | `Boolean` | `false` | — |
| `addDisabled` | `Boolean` | `false` | — |
| `addLabel` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `add` | `MouseEvent` |

### Rust

**プロップ** — `SectionCard`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Section heading (Vue: required; the Rust default is the empty title, which still renders the heading element). |
| `hint` | `Option<String>` | `None` | Explanatory line under the heading — the standard place for the "what this list is for" copy. |
| `icon` | `Option<Element>` | `None` | Leading glyph slot (Vue: a component HkSectionHeader mounts at size 15; see the header delta). |
| `level` | `SectionHeadingLevel` | `SectionHeadingLevel::H3` | Heading element: h2 / h3 (default) / div. |
| `count` | `Option<String>` | `None` | Trailing count beside the title (e.g. "3"). |
| `dense` | `bool` | `false` | Tighter header spacing for dense panels. |
| `error` | `Option<String>` | `None` | Hard failure: replaces the body with an alert (empty string = no error, Vue truthiness). |
| `loading` | `bool` | `false` | In-flight: replaces the body with a centred spinner — pass it for the FIRST load, not every refetch, or it blanks a table the user is reading (the documented difference from the scaffold). |
| `padded` | `bool` | `false` | Body padding for non-table content (tables stay flush). |
| `add` | `bool` | `false` | Standard local-add verb (Vue: `add`): render the 24px ghost plus button in the header's action cluster. |
| `add_disabled` | `bool` | `false` | Disable the add verb's button (Vue: `addDisabled`). |
| `add_label` | `Option<String>` | `None` | Accessible name override for the add verb (Vue: `addLabel`); defaults to the section title. |
| `on_add` | `Option<EventHandler<MouseEvent>>` | `None` | Add-verb click handler (Vue: the `add` emit). |
| `actions` | `Option<Element>` | `None` | Right-aligned cluster beside the title (Vue: the header's `actions` slot). |
| `description` | `Option<Element>` | `None` | Description fallback when `hint` is unset (Vue: the header's `description` slot). |
| `footer` | `Option<Element>` | `None` | Trailing notes under the card (placeholder grammars, "what this list feeds" details) with the same rhythm. |
| `children` | `Element` | `(empty)` | The section body (Vue: the default slot). |

<!-- api:end -->

## アクセシビリティ

- 見出しはタイトルのテキストを包む本物の `h2` か `h3` の要素なので、文書のアウトラインに加わります。すでに自前の見出しを持つページの中にセクションが入れ子になるとき、そのアウトラインをまともなものに保つのが `level` です。`level="div"` はアウトラインの項目を持たない視覚的な見出しを描画します。周囲の構造がすでにそのグループを名付けているときだけ使ってください。
- セクションの要素は `<section>` で、アクセシブル名を持つまでは汎用のリージョンです。名付けるというのは、ラッパーに頼るのではなく見出しに正しいレベルを与えてアウトラインに落とすことです。
- 説明の行は見出しの下の `<p>` で、その名前の一部ではありません。スクリーンリーダーのユーザーは見出しを聞き、その次にヒントを聞きます。
- `count` はタイトルの隣の素のスパンなので、見出しのテキストの一部として読まれます（「Deployments 3」）。短く保ってください。`error` も `loading` も本体の上に乗るのではなく本体を置き換えるので、状態が続く間アクセシビリティツリーに古いものが残ることはありません。

## 関連コンポーネント

- [HkCard](./card.md) — このセクションが包む縁のある面。独自の余白とスクロールのオプションを備えます。
- [HkDivider](./divider.md) — 見出しを必要としない区切りのための素の罫線。
- `HkTable` — 通常、ぴったり合う余白のない本体を満たすリスト。
- [HkAlert](./alert.md) — `error` 状態が描画するアラート。
