---
title: Link リンク
icon: link
component:
  layer: layer1
  group: typography
  order: 90
  rust: Link
---

# Link

`Link` は Rust 専用のアンカーの原子です。`hk-link` クラスを持つ `<a>` で、ホストの `href`、任意の `target`、そしてテキストとしての子を持ちます。出荷される状態の文法が、ホバーの下線とオフセット、フォーカスリング、押下状態、訪問済みのインクを加えます。クレートがリンクを名指す唯一の場所なので、家のアンカーを使いたい Rust ホストは、`<a>` を手書きする代わりにこれを使います。

このページは**旧式の移行用サーフェス**を扱います。`Link` はコンポーネントページができる前に Rust クレートへ定着したコンポーネントのひとつで、デザインシステムに Vue の双子はありません。`packages/vue/src` は `HkLink` を出荷しておらず、Vue のバレルからエクスポートされることもないので、他のページが説明している共有スタイルシートのミラーにもここには対応物がありません。Rust ホストが使い続けられるように、また将来の置き換えが移行元として明示的な契約を持てるように、ここで文書化しています。その形は凍結されたものとして扱い、新しいリンクの家のパターンとは見なさないでください。

- 最も近い置き換えはネイティブの `<a>` 要素です。`a { href: "https://example.com", class: "hk-link", "Read the handbook" }` は標準の要素のセマンティクスとともにこのコンポーネントの見た目を得られ、テキストの脇の `Icon` が先頭のマークの代わりになります。
- プロップから設定されるのは `href` と `target` だけです。リンクがよく必要とするその他のもの（`rel`、`hreflang`、`download`、`aria-*`）はコンポーネントが公開していないので、そうしたリンクはホスト自身の `<a>` です。
- スタイルシートのサイズ（`hk-link-xs`…`hk-link-lg`）、色（`hk-link-secondary`、`-danger`）、`-underlined`、`-ghost`、`-external` のクラスにはプロップがありません。`class` を通してクラス文字列を渡すことでのみ到達できます。

## インポート

```rust
use hikari_components::*;          // Link, LinkProps
use hikari_components::prelude::*; // rsx!, VNode
```

`Link` は通常の関数 `Link(LinkProps { … })` です。`rsx!` の中では要素形式 `Link { … }` になり、どのプロップも省略できます。`href` を省略すると `href=""` がレンダリングされます。ソースの `href` の上のドキュメント注釈はこのカーネルでは効きません（値を伴わない `#[default]` だけがプロップスの DSL が読む形で、`#[default = "#"]` はそれではありません）ので、リンクを省略したときに得るのは `String::default()` の空文字列です。現在のページへのリンクであり、禁じられた状態ではありません。意図した `String` を渡し、子も渡してください。子がテキストで、スタイルシートはプレースホルダーを描きません。

## href と target

`href` はアンカーにそのまま書き込まれます。コンポーネントは正規化も検証もしないので、空文字列は現在のページへのリンクになります。`target` は空のとき省略されます。空の `target` は `target="_blank"` ではなく、`target` がないのと同じです。

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px",
        Link { href: "https://example.com/handbook".to_string(), "Read the handbook" }
        Link { href: "https://example.com/changelog".to_string(), target: "_blank".to_string(), "Open the changelog" }
    }
}
```

## クラスのフック

`class` は `hk-link` の後に追加され、`style` はアンカーに書き込まれます。スタイルシートはコンポーネント自身が決して設定しない修飾クラスを出荷しているので、下線付きのリンク、控えめなリンク、破壊的なリンクを望むホストは、プロップではなくクラス名を渡します。

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px",
        Link { href: "https://example.com/a".to_string(), class: "hk-link-underlined".to_string(), "Always underlined" }
        Link { href: "https://example.com/b".to_string(), class: "hk-link-ghost".to_string(), "Underlines on hover" }
        Link { href: "https://example.com/c".to_string(), class: "hk-link-danger".to_string(), "Destructive action" }
    }
}
```

## インラインでの位置

アンカーは `display: inline-flex` なので、地の文の中ではインラインボックスのように振る舞います。そしてインラインフレックスのボックスとして、独自のベースラインと配置を保つため、導きの文が余分な行を上に押し出すことがあります。周囲のレイアウトが詰まっているときは、`Link` を独立した行か短いフレックスの行の中に保ってください。

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:8px",
        span { "Documentation" }
        Link { href: "https://example.com/docs".to_string(), "Open" }
        span { "Changelog" }
        Link { href: "https://example.com/changelog".to_string(), "Open" }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `Link`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `href` | `String` | `""` | — |
| `target` | `String` | `""` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## アクセシビリティ

- 名前は子から来て、`aria-label` はありません。テキストが「Open」で行に並ぶリンクは、いくつもの同じリンクとして読まれるので、テキストがどこへ行くかを述べるようにしてください。
- `target="_blank"` は `rel` なしで適用されます。新しいタブに `noopener` は付きません。コンポーネントは `rel` を公開していないので、それを必要とする外部リンクはホスト自身の `<a>` です。
- スタイルシートは `focus-visible` のアウトライン（`2px`、オフセット `2px`）を描くので、アンカーはキーボードから到達でき、見えます。押下状態はアンカーを拡大もしますが、スタイルシートの reduced-motion のブロックがそれを無効にします。
- 訪問済みの状態は独自のインク（`--hi-secondary`）を持ちます。地の文では有用で、ボタン形のリンクでは誤解を招きます。訪問済みの状態をスクリーンリーダーに告げるものはなく、色が唯一の手がかりです。
- `hk-link-underlined` があるのは、デフォルトのリンクがホバーまで下線を持たないからです。テキストのブロックの中で支持要素になるリンクは、色だけに頼らずこれを渡してください。

## 関連コンポーネント

- [Typography](./typography.md) — テキストの原子。リンクが置かれる地の文に使います。
- [Arrow](./arrow.md) — 方向インジケーター。リンクがテキストの後にマークを必要とするときに使います。
- [HkQuote](./quote.md) — 引用文のブロック。リンクが述べられたメッセージからの出口であるときに使います。
