---
title: コードハイライト
icon: code
component:
  layer: layer3
  group: docs-code
  order: 530
  rust: CodeHighlight
---

# CodeHighlight

`CodeHighlight` はコードの**カード**です。言語ラベルとコピーコントロールを備えたヘッダー、任意の行番号ガター、そして `language-<lang>` クラス付きの `pre > code` に入ったソースからなり、外部のハイライターがそれを装飾できます。コードブロックの Rust 側の描画で、コンポーネントページが存在する前に docs とエディターのファミリーで生まれました。

このページは**旧式の移行用サーフェス**を扱います。`packages/vue/src` に `HkCodeHighlight` はなく、Vue の双子もまったくありません。Vue 側のコード用レンダラーは `HkMarkdownRenderer` のフェンス付きブロック（`useHighlight` インフラを通じた遅延ハイライト）と `HkToolBlock` で、どちらもこのカードのクロームをミラーしていません。Rust コンポーネントが文書化されているのは、Rust ホストが引き続き使えるように、また将来の置き換えが移行元として明示的な契約を持てるようにするためです。**その形は凍結されたものとして扱い、新しいコード UI の標準パターンとは見なさないでください。**

タブバーによる置き換えが来たとき、方向は逆です。[Terminal](./terminal.md) と markdown レンダラーが*ライブ*なサーフェスを所有しており、今日コードカードを必要とするホストは、このコンポーネントを新しい場所へ出荷するのではなく `SectionCard` + `MarkdownRenderer` から組みます。
**差分**はこのコンポーネントではありません。[DiffViewer](./diff-viewer.md) が変更を解析して折りたたみます。
**インタラクティブ**なセッションは [Terminal](./terminal.md) です。このカードは静的なテキストです。

## インポート

```rust
use hikari_components::*;          // CodeHighlight, CodePalette
use hikari_components::prelude::*; // CodeHighlightProps, rsx!, VNode
```

`CodeHighlight` はクレートルートの通常の関数 `CodeHighlight(CodeHighlightProps { … })` で、`CodeHighlightProps` はプレリュードに含まれます。`CodePalette` はプレリュードに**含まれない**クレートルートの名前で、名指しするなら `hikari_components::*` からインポートしてください。Vue 側にインポートすべきものがないため、このページに TSX のインポートはありません。

## ヘッダーとその 2 つのクラスター

ヘッダーは任意です（`show_header`、デフォルト `true`）。描画されるとき、**左**のクラスターにラベルと、ホストがその後にドッキングした追加の印が入り、**右**のクラスターにまずホストの `actions`、次にカード自身のコピーコントロールが入ります。ファミリーのヘッダーアクション順で、カード自身のコントロールが最も角に近くなります。

ラベルは `label` があればそれ、なければ生の `language` トークンです。`language` は二役を務めます。可視のトークンであり**かつ** `code` 要素の `language-{lang}` クラスで、これが外部ハイライター（Prism、highlight.js）との統合点です。コンポーネント自身はトークナイザーを一切出荷しません。`label_extra` はラベルの後ろのスロットです（バッジ、`<kbd>` のヒント、ファイル名チップ）。

`show_header: false` はヘッダー**丸ごと**を閉じます。`actions` もコピーコントロールもヘッダーに属するので一緒に消えます。そのためオフにするホストは、まだ必要なアクションをすべて自分で描画しなければなりません。

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight { language: "rust".to_string(), code: "fn main() {\n    println!(\"hi\");\n}".to_string() }
    }
}
```

この単一フェンスのカードがコンポーネントのデフォルトの形のすべてであり、単一フェンスなのは意図的です。**対になる Vue の対応物が存在せず**、偽の TSX の双子を書くことは旧式ページが決してしてはならない唯一のことだからです。描画されたカードは `data-framed="true"`、`data-palette="tokyonight"`、`rust` ラベルと `Copy` ボタンを持つ `.hk-code-highlight-header`、3 行のガター、そしてソースを保持する `pre.hk-code-highlight-code > code.language-rust` を帯びます。

## ソース、行番号、フレームモード

`code` はソーステキストです。ガターは 1 から `line_count` まで採番し、1 行につき 1 つの `div.hk-code-highlight-line-number` を置きます。`line_numbers: false` ではガターは完全にスキップされます。`framed`（デフォルト `true`）はカード自身の枠線、角丸、影を保ちます。埋め込みのペインは `false` を渡し、外側のカードが唯一の額縁を所有します。`max_height` はコンテンツボックスに `max-height` と `overflow-y: auto` を設定し、長いファイルをダイアログ内に収める仕組みです。

`code_html` は、すでにハイライト済みのホストのための逃げ道です。ハイライト済みの**ソースマークアップ**は `code` に優先し、HTML として注入されます。これがあるのは、サーバー側のハイライター（docs レンダラーでの syntect パイプライン）が、スパンを捨てずにこのカードへ素のテキストを渡せないからです。カードの仕事はクロームであり、トークンのマークアップはそれを生成できる者に属します。信頼できるマークアップのみです。エスケープされずに注入されます。

```hikari rust
let actions = rsx! {
    button { "Raw" }
};

rsx! {
    div { style: "width:520px",
        CodeHighlight {
            language: "rs".to_string(),
            label: Some("src/main.rs".to_string()),
            label_extra: Some(rsx! { span { style: "opacity:0.6", "readonly" } }),
            actions: Some(actions),
            code: "fn main() {\n    let x = 1;\n    let y = 2;\n}".to_string(),
            max_height: Some("12rem".to_string()),
            palette: CodePalette::GithubLight,
        }
    }
}
```

2 つ目のカードはすべてのヘッダースロットを一度に示します。ラベルはファイル名 `src/main.rs`（`rs` トークンを上書きします）、「readonly」の注記は `label_extra` に乗り、ホストの「Raw」ボタンは右クラスターでコピーコントロールの**前**に座り、コンテンツは `12rem` で上限され自前のスクロールを持ち、`palette: CodePalette::GithubLight` が `data-palette` 属性を `github-light` に切り替えます。可視のラベルがもう示していなくても、`language` は依然として `code` 要素に `language-rs` として届きます。2 つの役割は独立です。

## パレット、コピー、そして正直なフィードバック

`palette` は 6 つの自己完結したトークンセットの 1 つを選びます。`TokyoNight`（デフォルト）、`Catppuccin`、`Gruvbox`、`Nord`、`OneDark`、`GithubLight` で、それぞれ `data-palette` の値として、したがって明示的な CSS 変数の組として公開されます。どれも選ばなければ `data-palette` はデフォルトのままで、カードがパレットの CSS を発明することはありません。これは意図的です。Vue 側の `HkToolBlock`（ホストテーマの `--code-*` ファミリーを読みます）と違い、このカードはパレットをコンテンツとして出荷するので、Rust ホストはテーマプロバイダーなしで読めるコードブロックを得ます。

`copyable`（デフォルト `true`）はコピーコントロールを追加し、`copy_as_icon`（デフォルト `false`）はファミリー標準の `IconButton` として描画します。両方とも同じ `hikari.code.copy` キーを読みます。コントロールの**表示は一定**で、決して「Copied」に変わらず、リセットタイマーもありません。実際の書き込み結果はクレート自身のトーストストアに押し込まれ、ファミリーの `ToastComponent` を描画するホストは「Copied」または「Copy failed」を見、それがないホストは何も聞きません。クリックは静かで、ボタンは決して嘘をつきません。

<!-- api:start -->
## API

### Rust

**プロップ** — `CodeHighlight`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `language` | `String` | `"".to_string()` | Language token shown in the header's LEFT slot (also the `language-<lang>` class the highlighter keys off). |
| `label` | `Option<String>` | `None` | Custom header label, replacing the uppercased language token (`CardHeaders`/`SectionCard` precedent: a `title` that wins over the derived value). |
| `label_extra` | `Option<Element>` | `None` | Extra marks rendered AFTER the label in the header's left cluster (badges, `<kbd>` hints, a copy-of filename chip). |
| `actions` | `Option<Element>` | `None` | Host controls rendered in the header's RIGHT cluster, BEFORE the copy button — the family's other header action docks (`PageHeader`, `SectionCard`, `TitleBar` all take an `actions` element this way). |
| `code` | `String` | `"".to_string()` | — |
| `code_html` | `Option<String>` | `None` | ALREADY-HIGHLIGHTED source markup, which wins over `Self::code` — the card never discards a host's token spans. |
| `line_numbers` | `bool` | `true` | — |
| `show_header` | `bool` | `true` | Render the card's own header. |
| `framed` | `bool` | `true` | Standalone cards keep their border/radius/shadow. |
| `copyable` | `bool` | `true` | — |
| `copy_as_icon` | `bool` | `false` | Render the copy control as an `IconButton` (the family's standard icon button) instead of the text button. |
| `copy_icon_size` | `IconButtonSize` | `IconButtonSize::S28` | Icon size for the `Self::copy_as_icon` face. |
| `palette` | `CodePalette` | `CodePalette::TokyoNight` | Syntax highlighting palette. |
| `max_height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## アクセシビリティ

- コピーコントロールは本物の `<button>` で、`aria-label` と `title` を同じ i18n キー（`hikari.code.copy`）から持ちます。ツールチップとアクセシブルな名前が一致し、可視の語「Copy」はボタンの唯一の名前ではなく子です。アイコン版も同じ 2 つの属性を保ち、グリフを隠します。
- ヘッダーのラベルはプレーンな `<div>` で、見出しではありません。コードカードはアウトラインに何も加えません。ページのアウトラインにこのブロックが必要なら、タイトル付きの `SectionCard` で包んでください。
- 行番号は数字をテキストとして持ちロールを持たない `<div>` です。スクリーンリーダーはガターをコードに挟まれた数字として読みます。だからこそ、番号がノイズになる描画済みドキュメントの中では `line_numbers: false` を設定する価値があります。
- `code_html` は信頼できる HTML として注入され、**サニタイズされません**。ホストが渡したものはどんな属性も含めて DOM の一部になります。自分が生成したマークアップを渡し、ユーザー入力は決して渡さないでください。
- コピーの結果はトーストストアを通じてのみアナウンスされます。`ToastComponent` を持たないホストは、コピーの成功にも失敗にもスクリーンリーダーのユーザーへ何のフィードバックも与えず、一定のボタン表示も視覚的なフィードバックを与えません。それが重要なら自前のアナウンスを押し込んでください。
- キーボードトラップもフォーカス管理もありません。停止点はホストの `actions` とコピーコントロールだけで、描画順に並びます。

## 関連コンポーネント

- [Terminal](./terminal.md) — ライブで打ち込めるサーフェスです。コードブロックが静的でなくなったときの自然な行き先です。
