---
title: Anchor アンカー
icon: anchor
component:
  layer: layer2
  group: navigation
  order: 110
  rust: Anchor
---

# Anchor

`Anchor` は Rust 専用のページ内ナビゲーションのレールです。`AnchorItem` をボタンとして並べたリストと、その後ろにホストの子要素、つまりそれらが指すセクションが続きます。押下するとその項目がアクティブになり、ブラウザーターゲットではその項目が指すセクションへページをスクロールします。

このページは**旧式の移行用サーフェス**を扱います。`Anchor` はコンポーネントページができる前に Rust クレートへ定着したコンポーネントで、`packages/vue/src` は `HkAnchor` を出荷しておらず、Vue の双子も共有スタイルシートのミラーもありません。その形は狭く、素のテキストのボタンの固定された脇のレールとホストのコンテンツだけであり、スムーズスクロールの挙動はクレートが `wasm32` 向けにコンパイルされたときだけ存在します。他のターゲットでは押下のハンドラーはアクティブマーカーを動かすだけです。新しい作業では、ホスト自身の目次マークアップが置き換え先です。カードの中の見出しリストとスクロールコンテナの `scroll-behavior: smooth` で、固定配置やターゲットに依存したスクロールなしに同じ範囲をカバーできます。

- このレールは長いドキュメントのために作られています。各 `href` はフラグメント（`"#section-id"`）で、各ターゲットは同じドキュメントのどこかでその `id` を持つ要素でなければなりません。
- ページの内側ではなくページ間を移動するメニューは `Menu` か [Sidebar (legacy)](./sidebar-legacy.md) です。
- リンクを持たず、並びの中の位置を示すステップバーは [Stepper](./stepper.md) です。

## インポート

```rust
use hikari_components::*;          // Anchor, AnchorItem
use hikari_components::prelude::*; // AnchorProps, rsx!, VNode
```

`Anchor` はプロップを構造体のフィールドリストではなく関数の引数として宣言し、`#[component]` がそれらから構造体を組み立てます。`#[props(default = …)]` のない引数は、ビルダーが `Some` で埋める `Option<T>` のフィールドになります。したがって `items` と `children` は構造体では必須で、ブロックはそれらを `Some(…)` と書かなければなりません。`items: Some(vec![…])` と `children: Some(rsx! { … })` です。`items` をそのまま書くのは、関数を直接呼ぶ他所のドキュメントだけです。`position`、`offset`、`class` は既定値を持ち、そのまま書けます。`AnchorItem` はクレート自身の 2 フィールドの構造体（`{ href: String, title: String }`）で、プレリュードではなく `hikari_components` にあります。

## レールとその項目

すべての項目は `<button class="hk-anchor-link">` になります。レールのクラスはパレットのユーティリティビルダーから来ており（フレックスの列、0.5rem の間隔、0.75rem のパディング）、各ボタン自身のスタイルシートのルール（8px / 12px のパディング、nowrap、ホバーの色合い）はその上に載ります。アクティブな項目は `href` が押されたもので、`hk-anchor-active` を持ちます。

`position` は既定で `"right"` で `hk-anchor-right` を選び、それ以外の値は `hk-anchor-left` にフォールバックします。既定でない値は文字列 `"left"` だけです。どちらのクラスも `position: fixed` で垂直方向に中央寄せなので、レールはフローから切り離され、その端から 20px 離れた位置でページの上に浮かびます。

```hikari rust
rsx! {
    div { style: "max-width:420px;text-align:left;display:grid;gap:8px",
        Anchor {
            items: Some(vec![
                AnchorItem { href: "#overview".to_string(), title: "Overview".to_string() },
                AnchorItem { href: "#access".to_string(), title: "Access".to_string() },
                AnchorItem { href: "#billing".to_string(), title: "Billing".to_string() },
            ]),
            children: Some(rsx! {
                h2 { id: "overview", "Overview" }
                p { "What the workspace contains." }
                h2 { id: "access", "Access" }
                p { "Who may open the workspace." }
                h2 { id: "billing", "Billing" }
                p { "What the workspace costs." }
            }),
        }
    }
}
```

## 子のスロットとオフセット

子要素はセクションであり、`Anchor` はそれらをレールと同じラッパーの内側にそのまま描画します。`href` を超えてそれらを覗くことはありません。レールは固定なのでラッパー内で幅を取りません。ボタンが脇に浮かぶ間、ホストはセクションの列をフローに保ちます。

`offset` はピクセル単位の `i32` で、既定は `20` です。ブラウザーターゲットでは押下が対象要素の `rect.y - offset - scrollY` を計算し、その量だけ `smooth` の挙動でスクロールするようプラットフォームレイヤーに求めます。そのためセクションの上端はビューポートの原点から `offset` ピクセル下に落ち着きます。スティッキーなページヘッダーのための場所の確保がまさにその数の用途で、この定数自体が他の何かに足されることはありません。

```hikari rust
rsx! {
    div { style: "max-width:420px;text-align:left;display:grid;gap:8px",
        Anchor {
            items: Some(vec![
                AnchorItem { href: "#install".to_string(), title: "Install".to_string() },
                AnchorItem { href: "#upgrade".to_string(), title: "Upgrade".to_string() },
            ]),
            offset: 64,
            class: "host-anchor".to_string(),
            children: Some(rsx! {
                h2 { id: "install", "Install" }
                p { "Add the crate to the manifest." }
                h2 { id: "upgrade", "Upgrade" }
                p { "Change the version and rebuild." }
            }),
        }
    }
}
```

## スクロールの出どころ

ターゲットで条件付けられているのは押下のハンドラーだけではありません。コンポーネントの `use_scrollspy` ヘルパー、つまりアクティブマーカーをスクロール位置に追従させるフックも `#[cfg(target_arch = "wasm32")]` の下に宣言されており、ブラウザー以外のビルドではコンパイルもエクスポートもされません。押下の裏にあるエクスポートされたスクロールのヘルパー（`get_element_rect_by_id`、`get_scroll_y`、`scroll_to_with_options`）は、プラットフォームモジュールの何もしないスタブ付きの通常の関数なので、上のサンプルはどのターゲットでも描画もコンパイルもできます。ブラウザー以外のターゲットが失うのは実際の移動だけです。

この分かれ方は、レールが静的ビルドで描画されるときに知っておく価値があります。スナップショットはすべての項目を示し、そのどれにもマーカーは付きません。マーカーは空の状態から始まり、押下だけがそれを埋めるからです。

```hikari rust
rsx! {
    Anchor {
        items: Some(vec![
            AnchorItem { href: "#one".to_string(), title: "One".to_string() },
            AnchorItem { href: "#two".to_string(), title: "Two".to_string() },
        ]),
        children: Some(rsx! {
            h2 { id: "one", "One" }
            p { "The first section." }
            h2 { id: "two", "Two" }
            p { "The second section." }
        }),
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `Anchor`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `items` | `Vec<AnchorItem>` | — | — |
| `position` | `String` | `"right".to_string()` | — |
| `offset` | `i32` | `20` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | — | — |

<!-- api:end -->

## アクセシビリティ

- レールは `<button>` の集まりである `div` で、リストのセマンティクスもグループ名もありません。スクリーンリーダーは「このページ内」ではなく、ばらばらのボタンに出会います。レールが本当のランドマークであるべきなら、ホストのマークアップで一式を `aria-label` 付きの `nav` で包んでください。
- `title` がボタンの唯一の内容なので、アクセシブル名は項目のテキストです。`href` はリンクとして描画されることも説明されることもなく、タイトルが見出しとして読めるときは問題ありませんが、そうでないときは誤解を招きます。
- どの項目がアクティブかは何も明かしません。`hk-anchor-active` は背景が変わるだけのクラスで、`aria-current` も押下状態もありません。そのためスクリーンリーダーの利用者はレールから自分の位置を知ることができません。
- ボタンは本物のボタンです。Tab が順に到達し、Enter / Space で起動します。それが起こすページのスクロールは `smooth` スクロールで、ブラウザーのモーションのルールが抑止することがあります。
- レールは `position: fixed` で垂直方向に中央寄せです。低いビューポートでは長い `items` リストが両端を越えてあふれ得ます。スタイルシートが最大の高さも独自のスクロールも設定していないからです。

## 関連コンポーネント

- [Sidebar (legacy)](./sidebar-legacy.md) — リンクが他の見出しではなく他のページへ行くときの、Rust のナビゲーションツリーです。
- [Stepper](./stepper.md) — リンクではなく位置が重要なときの、順序のバーです。
- [Layout](./layout.md) — 通常ドキュメントのセクションを収める旧式の枠です。
