---
title: Breadcrumb (legacy) パンくずリスト（旧）
icon: route
component:
  layer: layer2
  group: navigation
  order: 120
  rust: Breadcrumb
  rust_parts: [BreadcrumbItem, BreadcrumbSeparator]
---

# Breadcrumb (legacy)

`Breadcrumb` は旧式の移行用サーフェスです。Rust クレートのパスの軌跡で、`BreadcrumbItem` を収める `<nav aria-label="Breadcrumb">` からなり、各項目はアンカー（または素のスパン）とその後に続くシェブロンの区切りです。`BreadcrumbSeparator` は同じシェブロンを独立した要素にしたものです。既存の Rust ページがビルドし続けられるように残っており、新しいコードは Vue の軌跡 [HkBreadcrumb](./breadcrumb.md) を選ぶべきです。

3 つの部品には独自のページがありません。`BreadcrumbItem` と `BreadcrumbSeparator` は、それらを並べるコンテナとともにここで文書化します。

- 名前を共有していても、両者は**互いのミラーではありません**。`HkBreadcrumb` は Vue 専用のコンポーネントで、1 つの `items` 配列（`{ label, to }`）を取り、その項目を生成する `<ol>` を描画します。この `Breadcrumb` は Rust のコンテナで、子はホストが書き、リンクかスパンの選択は `href` と `onclick` から項目ごとに行い、リストの要素も独自の `separator` も描画しません。2 つの言語で同じ名前が 2 つの異なるコンポーネントを意味します。
- すでにこの形を描画している Rust ページを移行する間はこれを使ってください。新しいサーフェスでは [HkBreadcrumb](./breadcrumb.md) を使います。リストのセマンティクスとサイズの段階はそちらが持ちます。
- 脇のレールに並ぶセクションの軌跡は [Sidebar (legacy)](./sidebar-legacy.md) です。単一の「リストへ戻る」リンクは `Link` です。

## インポート

```rust
use hikari_components::*;          // Breadcrumb, BreadcrumbItem, BreadcrumbSeparator
use hikari_components::prelude::*; // BreadcrumbProps, BreadcrumbItemProps, rsx!, VNode
```

いずれもプロップの構造体を取る通常の関数です。`Breadcrumb(BreadcrumbProps { … })`、`BreadcrumbItem(BreadcrumbItemProps { … })`、`BreadcrumbSeparator(BreadcrumbSeparatorProps { … })` です。フィールドを持つ 2 つのプロップ構造体 `BreadcrumbProps` と `BreadcrumbItemProps` はプレリュードにありますが、`BreadcrumbSeparator` は唯一の引数をインラインで宣言するので、その構造体はありません。3 つともすべてのフィールドに既定値があるので、`rsx!` の中ではどのプロップも省略でき、`item_key` も省略できます（その場合は空文字列として描画されます）。**動かない**書き方が 2 つあり、どちらも必須スロットの移送ルールから来ます。`Breadcrumb` の末尾の `children` はそのまま（`children: rsx! { … }`）書く必要があり、項目の `children` も同様です（`children: rsx! { span { "Home" } }`。末尾のカンマに注意）。どちらかを `Some(…)` で包むと型エラーになります。

## 軌跡とその項目

`Breadcrumb` はパレットからクラスリストを組み立て（`hk-breadcrumb` にフレックスの行と 0.5rem の間隔）、`class` を追加し、`aria-label="Breadcrumb"` を `<nav>` に書きます。その子は順序どおりの項目だけで、それ以外はありません。コンポーネントは葉も末尾の区切りも追加しません。

`BreadcrumbItem` は 2 つのフィールドで決まる 3 つの形を取ります。`href` があれば `<a class="hk-breadcrumb-link">` を、`href` がなく `onclick` があれば、ハンドラーを依然として運ぶ `<span class="hk-breadcrumb-link">` を、どちらもなければ `<span class="hk-breadcrumb-current">` を描画します。どの形でも、シェブロンを収める `span.hk-breadcrumb-separator` がラベルの**後ろ**に追加されるので、3 項目の軌跡は 3 つのシェブロンを描き、最後の 1 つは現在のページの後ろに付きます。`item_key` の既定は空文字列で、マークアップはそれをまったく読みません。

```hikari rust
rsx! {
    Breadcrumb { children: rsx! {
        BreadcrumbItem {
            item_key: "home".to_string(),
            href: Some("/".to_string()),
            children: rsx! { span { "Home" } },
        }
        BreadcrumbItem {
            item_key: "projects".to_string(),
            href: Some("/projects".to_string()),
            children: rsx! { span { "Projects" } },
        }
        BreadcrumbItem {
            item_key: "atlas".to_string(),
            children: rsx! { span { "Atlas" } },
        }
    } }
}
```

## リンクの代わりの押下と、`class`

`onclick` があり `href` のない項目は、ホスト自身のルーターのケースです。スパンはフォーカスできずロールも持ちませんが、ハンドラーは配線されており、スタイルシートの `.hk-breadcrumb-item:last-child .hk-breadcrumb-link` ルールが最後の項目のテキストを現在ページとして読ませ、ポインターイベントを奪います。そのためクリックのハンドラーは**最後より前**の項目に属します。

コンテナ上の `class` はパレットのクラスの後ろに、項目上の `class` はその項目自身のクラスの後ろに追加されます。どちらも 1 本の軌跡の間隔を調整するための逃げ道です。

```hikari rust
let on_click_sink = use_signal(|| 0_u32);
let on_click_label = on_click_sink.clone();
let on_click_handler = on_click_sink.clone();
rsx! {
    Breadcrumb {
        class: "host-breadcrumb".to_string(),
        children: rsx! {
            BreadcrumbItem {
                item_key: "root".to_string(),
                class: "host-breadcrumb-item".to_string(),
                onclick: Some(event_handler(move |_event: MouseEvent| on_click_sink.set(on_click_label.read() + 1))),
                children: rsx! { span { "Root" } },
            }
            BreadcrumbItem {
                item_key: "leaf".to_string(),
                onclick: Some(event_handler(move |_event: MouseEvent| on_click_handler.set(on_click_handler.read() + 1))),
                children: rsx! { span { "Leaf" } },
            }
        },
    }
}
```

## 独立した区切り

`BreadcrumbSeparator` は `span.hk-breadcrumb-separator` を描画し、単一の `separator` 文字列を取り、既定は空です。空は 16px のシェブロン SVG を意味し、空でない値は代わりにテキストとして書かれるので、`separator: "›".to_string()` は文字の区切りになります。これが `BreadcrumbProps` の `separator` では**ない**ことに注意してください。そちらはコンテナに宣言され、既定は `"/"` で、どのコード経路も読まないため、項目にもページにも届きません。

項目はすでに自身のシェブロンを追加するので、項目の間に置いた区切りは区切りを二重にします。独立した要素は、シェブロンを抑止した項目と組み合わせるか、手書きの軌跡の区切りとして使ってください。

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        BreadcrumbSeparator { separator: String::new() }
        BreadcrumbSeparator { separator: "›".to_string() }
        BreadcrumbSeparator { separator: "/".to_string() }
        BreadcrumbSeparator { separator: "»".to_string() }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `Breadcrumb`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `separator` | `String` | `"/".to_string()` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |


**プロップ** — `BreadcrumbItem`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `href` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |


**プロップ** — `BreadcrumbSeparator`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `separator` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- コンテナは「Breadcrumb」と名付けられた本物の `<nav>` なので、スクリーンリーダーの利用者は飛べる `navigation` ランドマークを得ます。1 つのページに 2 つの軌跡があれば同じ名前のランドマークが 2 つできるので、分けるか、ホストのマークアップで片方の名前を変えてください。
- **リストはありません**。項目はリンクとスパンの `div` なので、階層の数も「現在のページ」もアナウンスされません。`aria-current="page"` はどちらのコンポーネントも書きません。現在の項目は `hk-breadcrumb-current` クラスとスタイルシートの last-child ルールだけでマークされます。
- シェブロンの区切りは `aria-hidden` もタイトルもないインライン SVG なので、スクリーンリーダーがそこで止まって何もアナウンスしないことがあります。最後の項目の末尾のシェブロンがよくある問題です。Vue の軌跡 [HkBreadcrumb](./breadcrumb.md) は最後の項目の後の区切りを省きます。
- `href` なしで `onclick` によってクリック可能にした項目は `<span>` です。フォーカスできずロールもないので、操作はポインター専用です。軌跡をキーボードから操作できなければならないときは、ホストに本物のリンク（`href`）を与えてください。
- 最後の項目のポインターイベントはスタイルシートが外し、これは「ここにいます」としては正しい形ですが、メニューを置くには間違った場所です。

## 関連コンポーネント

- [HkBreadcrumb](./breadcrumb.md) — 同じ名前の Vue の軌跡。新しいサーフェスの推奨の綴りで、このコンポーネントのミラーではありません。
- [Sidebar (legacy)](./sidebar-legacy.md) — 軌跡がパスではなくレールであるときの、Rust のセクションツリーです。
- [Stepper](./stepper.md) — 階層の中の位置ではなくフローの中の位置が重要なときの、番号付きの順序バーです。
