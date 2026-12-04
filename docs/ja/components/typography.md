---
title: Typography タイポグラフィ
icon: case-sensitive
component:
  layer: layer1
  group: typography
  order: 70
  rust: Typography
---

# Typography

`Typography` は Rust 専用のテキスト原子です。1 組のクラス（`hk-typography` と `hi-typography-{variant}` の段）を子の周りに巻き、11 のバリアントが見出し、本文、キャプション、インラインコード、控えめなテキスト、オーバーラインをカバーします。クレートがタイプスケールを名指す唯一の場所なので、Rust で地の文をレンダリングするホストは、クラス一覧を手書きする代わりにこれを使います。

このページは**旧式の移行用サーフェス**を扱います。`Typography` はコンポーネントページができる前に Rust クレートへ定着したコンポーネントのひとつで、デザインシステムに Vue の双子はありません。`packages/vue/src` は `HkTypography` を出荷しておらず、Vue のバレルからエクスポートされることもないので、他のページが説明している共有スタイルシートのミラーにもここには対応物がありません。Rust ホストが使い続けられるように、また将来の置き換えが移行元として明示的な契約を持てるように、ここで文書化しています。その形は凍結されたものとして扱い、新しい地の文の家のパターンとは見なさないでください。

- 最も近い置き換えは、ホスト自身の地の文での普通の組版です。文書の基本の文字組みを一度だけ設定し、構造は本物のマークアップに運ばせます。すべての行にテキストのシェルを振りかけるのではありません。
- バリアントのあいだで違うのはクラス一覧と要素のタグだけです。タイプスケール自体は `--hi-*` 変数ファミリーから来ており（`1rem` の基本、`0.75rem`–`1.25rem` の段に表示用サイズの `1.5rem` を加えたもの、最大の 2 つの見出しは `1.5rem`–`1.875rem`）、ここにはブロックをテーマプロバイダーに結び付けるものはありません。`--color-*` ファミリーだけを配線したホストでは、テキストはサイズを保ちますが周囲のテーマからインクを受け取りません。
- キーキャップはテキストのバリアントではありません。[HkKbd](./kbd.md) です。引用された地の文の一節は [HkQuote](./quote.md) です。

## インポート

```rust
use hikari_components::*;          // Typography, TextVariant
use hikari_components::prelude::*; // rsx!, VNode
```

`Typography` は通常の関数 `Typography(TypographyProps { … })` です。`rsx!` の中では要素形式 `Typography { … }` になり、`variant`、`class`、`style` は省略できます。デフォルトスロットは `children` フィールドで、これ自身のデフォルトはありません。子のないブロックは空の要素をレンダリングします。

## タイプスケール

各バリアントは 1 つのクラスで、クラスはサイズ、ウェイト、行の高さだけが違います。`Body` が基本の段で、`H1`…`H6` はスケールを下っていき、最初の 3 つは下のマージンを持ちます。`Muted` と `Caption` は控えめな段、`Overline` は字間を加えてテキストを大文字にし、`Code` は等幅ファミリーに切り替えて控えめなインラインのチップを塗ります。

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Typography { variant: TextVariant::H1, "Quarterly review" }
        Typography { variant: TextVariant::H4, "Region totals" }
        Typography { variant: TextVariant::Body, "The figures below are drawn from the same export." }
        Typography { variant: TextVariant::Muted, "Updated a moment ago" }
    }
}
```

## タグと地の文の形

タグは呼び出し側ではなくバリアントに従います。`Code` は `<code>` 要素をレンダリングし、6 つの見出しバリアントは `<div>` を、それ以外はすべて `<span>` をレンダリングします。つまりどのバリアントも見出しの要素を生みません。`H1` は見出しの*サイズ*であって、そのロールではありません。ブロックがページのアウトラインのための本物の見出しである必要があるときは、ホストが書く見出し要素の中に `Typography` ブロックを置き、アウトラインとタイプスケールを別々の判断のままにしてください。

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Typography { variant: TextVariant::Overline, "Release notes" }
        Typography { variant: TextVariant::H2, "Export finished" }
        Typography { variant: TextVariant::Body, "Run the import again with the same ledger." }
        Typography { variant: TextVariant::Code, "cargo build --offline" }
    }
}
```

## バリアントと逃げ道

どのバリアントも `class` と `style` と組み合わせられます。`class` はコンポーネント自身の 2 つのクラスの後に追加され、`style` は同じ要素に書き込まれるので、ホストはスタイルシートを分岐させずに 1 つのブロックを調整できます。この 2 つが、スケールにないサイズへ到達するための意図された方法です。

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px;max-width:420px",
        Typography { variant: TextVariant::Caption, "Seeded from the nightly job" }
        Typography { class: "host-lede".to_string(), variant: TextVariant::Body, "A paragraph the host wants slightly larger than body copy." }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `Typography`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `variant` | `TextVariant` | `TextVariant::Body` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## アクセシビリティ

- ブロックは自前のロールも名前も追加しません。スクリーンリーダーが読み上げるのはタグとテキストが言っていることであり、スケールは見た目だけのものです。
- `H1`…`H6` は `<div>` をレンダリングするので、フォーカス可能な対象もアウトラインの項目も追加しません。見出しのセマンティクスは、ホストがブロックの周りに書く要素から来ます。本物の見出しの代わりにこれらのバリアントを使ったページは、区別のない 1 続きのテキストとして読まれてしまいます。
- `Code` は `<code>` 要素なので、支援技術はすでにコードとして読み上げます。リテラルのテキストを子として渡し、チップの描画はスタイルシートに任せてください。コンポーネントは `aria-label` を追加しません。
- `caption`、`muted`、`overline` は `Body` と色とサイズだけが違います。その区別が意味を運ぶとき（警告の行、必須の段）は、テキストでも述べてください。スタイルシートのインクはセマンティックな手がかりではありません。
- `style` と `class` が唯一の調整手段です。スケールを超えてサイズを上書きするホストは、結果のコントラストも確認してください。インクは依然としてテーマのテキストスロットから来るからです。

## 関連コンポーネント

- [HkQuote](./quote.md) — アクセントバー付きの引用文のブロック。何かを伝えたい一節に使います。
- [HkKbd](./kbd.md) — キーキャップの原子。地の文の中で名指されるショートカットに使います。
- [Comment](./comment.md) — コメントブロック。その本文はこの原子が組む地の文です。
