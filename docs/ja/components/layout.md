---
title: Layout レイアウト
icon: layout-template
component:
  layer: layer2
  group: scroll-layout
  order: 110
  rust: Layout
  rust_parts: [Aside, Content, Header, Footer]
---

# Layout

`Layout` は Rust 専用のアプリケーションの骨組みです。固定の背景、幅いっぱいのヘッダー、アサイドとスクロールするメインの領域を持つ本体の行、そして幅いっぱいのフッターからなります。配置する 4 つの部品——`Header`、`Aside`、`Content`、`Footer`——は独自のページを持たないので、このページはそれらを、配置するフレームとともに文書化します。

このページは**旧式の移行用サーフェス**を扱います。`Layout` はコンポーネントページが存在する前に Rust クレートへ定着し、`packages/vue/src` は `HkLayout` を出荷していないので、Vue の twin も共有スタイルシートのミラーもありません。その形は家のパターンではなく凍結されたものとして扱ってください。新しい作業では、ホスト自身のページの骨組み（ページの実際のリージョンを囲む CSS グリッドかフレックスのシェル）が `Layout` を置き換えます。このコンポーネントは `100vh` のボックス、ヘッダーが 64px なのに `calc(100vh - 60px)` の本体、そしてすべてのツリーへの `Background` のレイヤーをハードコードしており、すでに自前のレイアウトを所有するページと衝突します。`Header` / `Aside` / `Footer` はそうしたシェルの中で単独でも使えます。

- ページやキャンバスの上の浮くバーは [DockBar](./dock-bar.md) で、ページの骨組みはホスト自身のマークアップです。
- フレームの後の内容は普通のセクションです。見出し付きのブロックは `Section`、隙間は `Space`、罫線は [Divider](./divider.md) です。
- レスポンシブな列のシステムは [Grid](./grid.md) です。

## インポート

```rust
use hikari_components::*;          // Layout, Header, Aside, Content, Footer
use hikari_components::prelude::*; // rsx!, VNode
```

いずれもプロップを直接受け取る通常の関数です。`Layout(LayoutProps { … })`、`Header(HeaderProps { … })`。`Layout` / `Header` / `Content` / `Aside` はインラインの引数のリストで宣言されているので、その `*Props` の構造体はプレリュードで再エクスポートされません。型を名指しする必要のあるホストは明示的にインポートしてください。`FooterProps` を宣言しているのは `Footer` だけで、それはプレリュードにあります。`Grid` / `Row` / `Col` も同じ分け方に従います（[Grid](./grid.md) を参照）。`rsx!` の中では必須の `children` スロット以外のどのプロップも省略でき、5 つすべてでそれにデフォルトはありません (omitting it panics with `` `children` is required but was not provided ``). In these examples `children` is written as `children: Some(rsx! { … })` on `Layout`, `Header` and `Aside` — the shape the macro accepts here — and as the bare `children: rsx! { … }` the `Footer` and `Content` blocks take; `header`, `aside` and `right_content` are `Option` slots written as `Some(rsx! { … })`.

## フレーム（Layout、Header、Aside、Footer）

`Layout` は 3 つのスロットのプロップと 1 つのデフォルトスロットを持ちます。`header` は上部に幅いっぱいで描画され、`aside` はサイドバーになり `hk-layout-has-sidebar` のクラスをオンにし（メインの領域の隣の 260px の固定の列）、`footer` は下部に幅いっぱいで描画され、子は `<main class="hk-layout-content">`——フレームで唯一のスクロール領域——を満たします。`glassmorphism` と `background_color` は宣言されていますがシートはどちらも無視します。ルートは `transparent` で `hk-layout-light` が自前の背景を上書きするので、フレームの後ろに描かれるのはコンポーネントが常に最初に出力する `Background` の要素だけです。

フレームは `height: 100vh` と `overflow: hidden` なので、どこにマウントされてもビューポート全体を主張します。したがってドキュメントの例の中では、ステージに収められるのではなくステージを満たします。

```hikari rust
rsx! {
    Layout {
        header: Some(rsx! { Header { children: Some(rsx! { h1 { "Console" } }) } }),
        aside: Some(rsx! { Aside { children: Some(rsx! { nav { a { "Overview" } a { "Members" } } }) } }),
        footer: Some(rsx! { Footer { children: rsx! { p { "Built 2026" } } } }),
        children: Some(rsx! { p { "Main region." } }),
    }
}
```

## Header と Aside

`Header` はスティッキーな上部バーです。高さ 64px、`top: 0` の `position: sticky`、`z-index: 100`、`bordered: false` が透明のバリアントに切り替えるまでの下の縁を持ちます。その子は先頭の塊で、`right_content` は反対の端に固定される末尾の要素です。`show_menu_toggle` はハンバーガーを足し、それは 768px より上では `display: none` で、狭いビューポートでだけ到達可能になり、`on_menu_toggle` はそのためのホストのハンドラーです。

`Aside` はサイドバーの列です。`width` は `sm` / `md` / `lg` のいずれか（シート自身の値で 200 / 260 / 320px。`Layout` は配置する列に 260px をハードコードしています）、`variant` は `light`、または `dark` にするならそれ以外の何かで、`header` / `footer` はスクロールするコンテンツの領域を縁取る任意の要素のスロットです。`rtl` はこのインスタンスのためにテーマのレイアウトの方向を上書きします。宣言されていても無効なプロップが 2 つあります。`collapsible` と `initial_open` はローカルの `use_signal` に種をまきますが、シートのどの規則もそれを読みません。ドロワーがパネルの周りで実際に閉じることは決してないので、折りたたみが必要なホストは自分の側で保ってください。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Header {
            children: Some(rsx! { h1 { "Console" } }),
            right_content: Some(rsx! { span { style: "font-size:12px", "ada" } }),
        }
        div { style: "display:flex;height:180px",
            Aside {
                children: Some(rsx! { nav { a { "Overview" } a { "Members" } } }),
                header: Some(rsx! { h2 { "Menu" } }),
                width: "sm".to_string(),
            }
        }
    }
}
```

## Content と Footer

`Content` はメインの領域のラッパーです。`background_color` はデフォルトが `var(--hi-background, #f5f5f5)`、`padding` はデフォルトが文字列 `"p-6 lg:p-10"` で、コンポーネントはそれを `style="padding: …"` にそのまま書き込みます。そのためデフォルトは CSS の値のための padding の宣言としてしか機能せず、意図した内側の余白が欲しいホストは本物の長さを渡します。`scrollable`（デフォルト）は `overflow-y-auto` を足します。

`Footer` は上の縁を持つ、中央寄せの 24px の余白のあるストリップで、その子が唯一の中身です。`Header` と `Aside` はどちらもフレームの本体の行の中に座り、`Content` はメインの領域がフレーム自身の `<main>` ではないときに手を伸ばすラッパーです。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Content {
            children: Some(rsx! { p { "Main region." } }),
            padding: "16px".to_string(),
        }
        Footer { children: rsx! { p { "Built 2026" } } }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `Layout`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `header` | `Option<Element>` | `None` | — |
| `aside` | `Option<Element>` | `None` | — |
| `footer` | `Option<Element>` | `None` | — |
| `children` | `Element` | — | — |
| `glassmorphism` | `bool` | `true` | — |
| `background_color` | `String` | `"var(--hi-background, #f8fafc)".to_string()` | — |
| `class` | `String` | `""` | — |


**プロップ** — `Aside`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `header` | `Option<Element>` | `None` | — |
| `footer` | `Option<Element>` | `None` | — |
| `width` | `String` | `"md".to_string()` | — |
| `variant` | `String` | `"white".to_string()` | — |
| `collapsible` | `bool` | `true` | — |
| `initial_open` | `bool` | `false` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `class` | `String` | `""` | — |


**プロップ** — `Content`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `background_color` | `String` | `"var(--hi-background, #f5f5f5)".to_string()` | — |
| `padding` | `String` | `"p-6 lg:p-10".to_string()` | — |
| `scrollable` | `bool` | `true` | — |
| `class` | `String` | `""` | — |


**プロップ** — `Header`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `bordered` | `bool` | `true` | — |
| `show_menu_toggle` | `bool` | `false` | — |
| `on_menu_toggle` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `class` | `String` | `""` | — |
| `right_content` | `Option<Element>` | `None` | — |


**プロップ** — `Footer`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- フレームは本物の `header`、`main`、`footer` の要素を描画するので、支援技術はタグ名から `banner` と `contentinfo` のランドマークを得ます。ただしフレームがページの最上位のレイアウトであるときだけで、別の article / section の中に入れ子にすると、それらはスコープされたランドマークになります。
- `Aside` は素の `<aside>` を描画し、それは名付けられたときにだけ complementary のランドマークになります。そのヘッダーのスロットに本物の見出し（`h2`）を与えて、ランドマークや見出しのジャンプで列を飛ばせるようにしてください。
- スクロールする領域は `<main class="hk-layout-content">` です。キーボードのユーザーがそれをフォーカス可能なスクロールのボックスとして届くのはそれがフォーカスされたときだけなので、領域そのものを停止点として頼るのではなく、フォーカスされた内容をその内側に保ってください。
- `Header` が描画できるメニューのトグルは `aria-label="Toggle menu"` をハードコードし、768px より上では CSS で隠されます。`on_menu_toggle` をドロワーに向けると、そのドロワーが存在する間だけボタンは正直でいられます。
- `Layout` はすべてのツリーに `Background` の要素を描き、それにテキストを与えません。それは装飾で、名前を運びません。

## 関連コンポーネント

- [DockBar](./dock-bar.md) — フレームの中ではなくページやキャンバスの上に住むドックのための浮くバー。
- [Grid](./grid.md) — ホストが自前の骨組みを組むのに使える列のシステム。
- `Section` — 見出し付きのコンテンツのブロック。隙間には `Spacer` を使います。
- `Container` — ページの内容のためのレスポンシブな最大幅のラッパー。
- [Divider](./divider.md) — 手で組む骨組みのリージョン間の罫線。
