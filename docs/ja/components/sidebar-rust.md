---
title: サイドバー（Rust 版）
icon: panel-left-dashed
component:
  layer: layer2
  group: navigation
  order: 130
  rust: Sidebar
  rust_parts: [SidebarSection, SidebarItem, SidebarLeaf]
---

# Sidebar (Rust)

`Sidebar` はRust クレートのネイティブコンポーネント（ミラー以前のオリジナル）です。Rust クレートの多階層ナビゲーションツリーで、`SidebarSection`、`SidebarItem`、`SidebarLeaf` を子に持つ `<nav aria-label="Sidebar navigation">` からなり、各階層が自分の子を折りたたみます。既存の Rust ページがビルドし続けられるように残っており、新しいコードは Vue のパネル [HkSidebar](./sidebar.md) を選ぶべきです。

3 つの行のコンポーネントには独自のページがないので、このページは選択のコンテキストを提供するコンテナとともにそれらを文書化します。

- 名前を共有していても、両者は**互いのミラーではありません**。`HkSidebar` は Vue 専用のパネルで、`header` / `footer` スロットを持つ `<aside>`、ホバーで覗ける折りたたみ可能なアイコンレールを備え、行はまったく描画しません（ホストが中にメニューを入れます）。この `Sidebar` は Rust の `<nav>` で、セクション・項目・葉からなる独自のツリーを出荷します。2 つの言語で同じ名前が 2 つの異なるコンポーネントを意味します。
- すでにこの形を描画している Rust ページを移行する間はこれを使ってください。新しいサーフェスでは [HkSidebar](./sidebar.md) を使います。枠を所有し、ナビゲーションはそれを包むメニューに任せます。
- ツリーではなくパスの軌跡は [Breadcrumb (Rust)](./breadcrumb-rust.md) です。同じドキュメント上のページ内レールは `Anchor` です。

## インポート

```rust
use hikari_components::*;          // Sidebar, SidebarItem, SidebarLeaf, SidebarSection
use hikari_components::prelude::*; // SidebarProps, SidebarSectionProps, SidebarItemProps, SidebarLeafProps, rsx!, VNode
```

いずれもプロップの構造体を取る通常の関数です。`Sidebar(SidebarProps { … })`、`SidebarSection(SidebarSectionProps { … })`、他の 2 つも同様です。4 つのプロップ構造体はすべてプレリュードにあり、4 つともすべてのフィールドに既定値があります。`id` もタイトルも持たない行も合法で、空に描画されます。意識して書く必要があるのは入れ子のスロットです。`SidebarSection` と `SidebarLeaf` では `children` フィールドをそのまま（`children: rsx! { … }`）書き、`SidebarItem` では `items: Option<Element>` スロットを `Some(rsx! { … })` と書きます。`SidebarItem` の `content` スロットも同様に `Some(…)` です。

## コンテナと選択のコンテキスト

`Sidebar` は `role="navigation"` とハードコードされた `aria-label="Sidebar navigation"` を持つ `<nav class="hk-sidebar">` を描画し、`class` を追加し、そして行が動く要になる部分として、その下のすべてに `SidebarContext` を提供します。現在の `active_id` と `on_select` のコールバックです。`SidebarLeaf` はそのコンテキストを読み、自分の `id` を `active_id` と比較し、一致すれば自分に `data-active="true"` を付け、クリックされると自分の `id` で `on_select` を呼びます。

したがって形は `Sidebar { active_id, on_select, … rows … }` で、状態はホストが所有します。葉を押すと id が報告され、ホストが新しい `active_id` を渡し戻します。コンテキストの項目ではない `SidebarItem` は押下を報告しません。

スタイルシートはパネルに `width: 100%` と `height: 100%` を与えるので、ホストが与えるどのボックスも埋めます。サイズの決まった親がなければ、ドキュメントのフローの中でコンテンツの大きさまで潰れます。

```hikari rust
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "overview".to_string(),
            children: rsx! {
                SidebarLeaf { id: "overview".to_string(), children: rsx! { span { "Overview" } } }
                SidebarLeaf { id: "members".to_string(), children: rsx! { span { "Members" } } }
            },
        }
    }
}
```

## セクション、項目、葉

`SidebarSection` はトップレベルのグループです。クリック可能なヘッダー（`div.hk-sidebar-section-header` で、タイトル、任意の `secondary_title`、シェブロンを収めます）が子のコンテナの `data-expanded` 属性を切り替え、その `aria-hidden` も同じ状態に従います。`default_expanded` は初期値で、スナップショットが示す値でもあります。`class` はセクション自身のクラスの後ろに追加され、セクション唯一のスタイル用フックです。

`SidebarItem` は中間の階層です。常に見えるヘッダー、任意の `content` 要素（ホストの `a`、バッジ、ラベルの代わりにその行が示すべきもの）、任意の `items` 要素（入れ子の行）を持ちます。シェブロンが付くのは `items` を持つ項目だけで、そのときだけヘッダーが切り替わります。子を持たない項目はクリックできますが不活性です。

`SidebarLeaf` は末端の行です。`role="button"`、`tabindex="0"`、`data-id`、`data-active` とその子（任意の `secondary_label` を加えることもできます）を持つ `div` です。選択を報告する行はこれです。

入れ子は任意の深さです。追加の `.hk-sidebar-item-children` の階層ごとにヘッダーのパディングへ 0.5rem のインデントが加わり、4 階層目のルールまで続きます。

```hikari rust
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "members".to_string(),
            children: rsx! {
                SidebarSection {
                    id: "workspace".to_string(),
                    title: "Workspace".to_string(),
                    secondary_title: Some("3".to_string()),
                    default_expanded: true,
                    children: rsx! {
                        SidebarItem {
                            id: "people".to_string(),
                            label: "People".to_string(),
                            default_expanded: true,
                            items: Some(rsx! {
                                SidebarLeaf { id: "members".to_string(), children: rsx! { span { "Members" } } }
                                SidebarLeaf { id: "invites".to_string(), children: rsx! { span { "Invites" } } }
                            }),
                        }
                        SidebarLeaf {
                            id: "settings".to_string(),
                            secondary_label: Some("admin".to_string()),
                            children: rsx! { span { "Settings" } },
                        }
                    },
                }
            },
        }
    }
}
```

## 行の内側のホストの内容と、ホストのクラス

`SidebarItem` の `content` スロットはラベルのマークアップを丸ごと置き換えます。スタイルシートは子孫の `a` をその行のパディングに対して位置指定することでヘッダーの行全体を埋めさせるので、ホストのリンクは全幅のヒット領域を得ます。`SidebarLeaf` に content スロットはありません（子がその行の本体です）ので、そこでのリンクはホスト自身の `<a>` を子に入れたもので、ポインターが当たるのは `div` ではなくそのアンカーです。

4 つのコンポーネントはいずれも `class` を取ります。行では行自身のクラスの後ろに追加され、これがこの一族が持つ唯一のスタイル用フックです。どこにも `style` プロップはありません。

`on_select` は `Callback<String>` です。サンプルは id をホストのシグナルに書き込むものを渡しており、これがライブのページが使う配線です。スナップショットはそれを決して走らせません。サンプルの中のマークは `active_id` だけで得られています。

```hikari rust
let on_select_sink = use_signal(String::new);
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "reports".to_string(),
            on_select: Some(Callback::new(move |id: String| {
                on_select_sink.set(id);
            })),
            children: rsx! {
                SidebarSection {
                    id: "library".to_string(),
                    title: "Library".to_string(),
                    class: "host-section".to_string(),
                    default_expanded: true,
                    children: rsx! {
                        SidebarItem {
                            id: "files".to_string(),
                            label: "Files".to_string(),
                            content: Some(rsx! { a { href: "/files", "Files" } }),
                        }
                        SidebarLeaf { id: "reports".to_string(), class: "host-leaf".to_string(), children: rsx! { span { "Reports" } } }
                        SidebarLeaf { id: "archive".to_string(), children: rsx! { span { "Archive" } } }
                    },
                }
            },
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `Sidebar`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `active_id` | `String` | `"".to_string()` | — |
| `on_select` | `Option<Callback<String>>` | `None` | Called with the clicked leaf's `id`. |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |


**プロップ** — `SidebarSection`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `title` | `String` | `"".to_string()` | — |
| `secondary_title` | `Option<String>` | `None` | — |
| `default_expanded` | `bool` | `false` | — |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |


**プロップ** — `SidebarItem`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `label` | `String` | `"".to_string()` | — |
| `secondary_label` | `Option<String>` | `None` | — |
| `default_expanded` | `bool` | `false` | — |
| `class` | `String` | `"".to_string()` | — |
| `content` | `Option<Element>` | `None` | — |
| `items` | `Option<Element>` | `None` | — |


**プロップ** — `SidebarLeaf`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `secondary_label` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |

<!-- api:end -->

## アクセシビリティ

- コンテナは `aria-label` を持つ本物の `<nav>` で、領域がアナウンスする概要はハードコードされた「Sidebar navigation」です。ページ上のすべてのインスタンスが同じ名前で、ホストは名前を変えられません。
- Tab 順に入るのは葉だけ（`role="button"`、`tabindex="0"`）です。セクションと項目は `onclick` を持つ素の `div` なので、折りたたみはポインター専用です。葉にもキーの扱いはなく、Enter と Space は何もしません。キーの押下をクリックに変えるものが何もないからです。
- 葉はボタンとして名乗り、行のテキストがその名前になりますが、どの行が現在かは何も言いません。`data-active` はスタイルシートが色合いのために読む属性で、`aria-current` も `aria-pressed` も書かれません。
- 折りたたまれたセクションの子は `display: none` と `aria-hidden="true"` になり、読み上げからも Tab 順からも同時に外れます。一貫していますが、ヘッダー自身は展開状態をスクリーンリーダーにまったく示しません（`aria-expanded` はヘッダーの `div` に設定されますが、そこにはそれを運ぶボタンのロールがありません）。
- シェブロンはアイコンセットの装飾的な SVG で `aria-hidden` がなく、どの行にも名前を追加しません。
- Vue のパネル [HkSidebar](./sidebar.md) は枠（`header` と `footer` のスロットを持つ `<aside>`、レール、モバイルのドロワー）を解決します。そのナビゲーションの行はホストがその中にマウントするメニューから来ます。

## 関連コンポーネント

- [HkSidebar](./sidebar.md) — 同じ名前の Vue のパネル。新しいサーフェスの枠で、このコンポーネントのミラーではありません。
- [Breadcrumb (Rust)](./breadcrumb-rust.md) — 位置がツリーではなくパスであるときの、Rust のパスの軌跡です。
- `Anchor` — 1 つのドキュメント上のページ内レールです。
- [Layout](./layout.md) — 旧式のページ枠で、その `Aside` がこのパネルを通常入れる列です。
