---
title: コードハイライト
icon: code
component:
  layer: layer3
  group: docs-code
  order: 530
  rust: CodeHighlight
  vue: HkCodeHighlight
---

# CodeHighlight

`CodeHighlight` はコードの**カード**です。言語ラベルとコピーコントロールを備えたヘッダー、任意の行番号ガター、そして `language-<lang>` クラスを持つ `pre > code` に置かれたソースから成り、外部のハイライターがそれを装飾できます。ライブラリの両側——Rust の `CodeHighlight` と Vue の `HkCodeHighlight`——に、ひとつの視覚的・行動的契約として存在します。

同時にこれは**保守されているペア**であり、退役したものではありません。同一のカードが両側にあり、ひとつの契約を守ります。ユーザーの裁定（2026-12-13、2026-12-14 再確認）は「両側のレンダラーが対等であり続ける」こと——*两边要对等*——であり、いま両側が揃っています。Rust の `CodeHighlight` と Vue の `HkCodeHighlight` は**ひとつの**スタイルシート（`HkCodeHighlight.scss`、Vue パッケージが正典で、クレートはその vendored ミラーをコンパイルします）から描画し、クラス名、ヘッダーの 2 つのクラスター、ガターと `pre > code` の本体、コピーコントロール、6 つのパレットのトークン集合まで同じです。最初の Vue 利用者は chest の登録ウィザードのコードカードで、1 行のインストールコマンド（PowerShell / CMD / Bash）を描画し、カード自身の右上のコピーコントロールに依存します。`lagrange`——かつてすべてのコードカードをこの Rust コンポーネント経由で描画していたドキュメントサイト生成器——は lagrange #262 でこのカードの**独自のコピー**を携え、もはや本クレートに依存していません。その移行はこのペアとは独立です。両側とも本ページで記録し、API の節は各プロップを対応する項目と並べて示します。

- **差分**はこのコンポーネントではありません。[DiffViewer](./diff-viewer.md) が変更を解析して折りたたみます。
- **インタラクティブ**なセッションは [Terminal](./terminal.md) です。このカードは静的なテキストです。
- **レンダリングされた文書の内部**のフェンス付きコードは [MarkdownRenderer](./markdown-renderer.md) の仕事です。このカードはホストが自分で配置する独立したブロックです。

## インポート

```tsx
import { HkCodeHighlight } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CodeHighlight, CodePalette
use hikari_components::prelude::*; // CodeHighlightProps, rsx!, VNode
```

`CodeHighlight` はクレートルートの通常の関数 `CodeHighlight(CodeHighlightProps { … })` で、`CodeHighlightProps` はプレリュードに含まれます。`CodePalette` はプレリュードに**含まれない**クレートルートの名前です——指名するなら `hikari_components::*` からインポートしてください。Vue 側はパッケージのバレルから輸出されるコンポーネントで、フィールドは同じ、綴りだけ Vue 流です：`codeHtml` は `code_html`、`lineNumbers` は `line_numbers`、`showHeader` / `copyAsIcon` / `copyIconSize` / `maxHeight` はそれぞれの snake_case 版、`labelExtra` / `actions` は名前付きスロット——既定値は両側で同じです。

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

```hikari tsx
import { HkCodeHighlight } from "@celestia-island/hikari";

const code = "fn main() {\n    println!(\"hi\");\n}";

export default () => (
  <div style={{ width: "520px" }}>
    <HkCodeHighlight language="rust" code={code} />
  </div>
);
```

この Rust のカードと Vue 側の半分が合わさって、コンポーネントのデフォルトの形のすべてです。描画されたカードは `data-framed="true"`、`data-palette="tokyonight"`、`rust` ラベルと `Copy` ボタンを持つ `.hk-code-highlight-header`、3 行のガター、そしてソースを保持する `pre.hk-code-highlight-code > code.language-rust` を帯びます。

同じカードで `wrap` を有効にしたもの — 両側にひとつずつ実例です：

```hikari tsx
import { HkCodeHighlight } from "@celestia-island/hikari";

const install = "iwr -useb https://example.com/install.ps1 | iex";

export default () => (
  <div style={{ width: "520px" }}>
    <HkCodeHighlight language="powershell" label="PowerShell" code={install} wrap />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight {
            language: "powershell".to_string(),
            label: Some("PowerShell".to_string()),
            code: "iwr -useb https://example.com/install.ps1 | iex".to_string(),
            wrap: true,
        }
    }
}
```

## ソース、行番号、フレームモード

`code` はソーステキストです。ガターは 1 から `line_count` まで採番し、1 行につき 1 つの `div.hk-code-highlight-line-number` を置きます。`line_numbers: false` ではガターは完全にスキップされます。`framed`（デフォルト `true`）はカード自身の枠線、角丸、影を保ちます。埋め込みのペインは `false` を渡し、外側のカードが唯一の額縁を所有します。`max_height` はコンテンツボックスに `max-height` と `overflow-y: auto` を設定し、長いファイルをダイアログ内に収める仕組みです。 `wrap`（既定 `false`）はソフト折り返しに切り替えます：シートの `.hk-code-highlight-wrap` ルールがコード列に `white-space: pre-wrap` と `overflow-wrap: anywhere` を与えるので、数百文字に及ぶ 1 行のインストールコマンドもコード列の右端の外へはみ出さず読めます——chest ウィザードのコマンドがまさにその形です。

`code_html` は既にハイライト済みのホストのための逃げ道です。ハイライト済みの**ソースマークアップ**が `code` に勝り、HTML として注入されます。これがあるのは、サーバー側のハイライター（ドキュメントレンダラー内の syntect パイプライン）が、自分の span を捨てずにこのカードへプレーンテキストを渡すことができないからです。カードの仕事はクロームで、トークンのマークアップはそれを生成できる者のものです。信頼できるマークアップのみ：エスケープせずに注入されます。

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

```hikari tsx
import { HkCodeHighlight } from "@celestia-island/hikari";

const code = "fn main() {\n    let x = 1;\n    let y = 2;\n}";

export default () => (
  <div style={{ width: "520px" }}>
    <HkCodeHighlight
      language="rs"
      label="src/main.rs"
      code={code}
      maxHeight="12rem"
      palette="github-light"
      v-slots={{
        labelExtra: () => <span style={{ opacity: 0.6 }}>readonly</span>,
        actions: () => <button type="button">Raw</button>,
      }}
    />
  </div>
);
```

2 枚目のカードはすべてのヘッダースロットを一度に示します。ラベルはファイル名 `src/main.rs`（`rs` トークンを上書きします）、"readonly" の注記は `label_extra` に乗り、ホストの "Raw" ボタンは右クラスターでコピーコントロール**より前**に座り、コンテンツは `12rem` で上限され独自のスクロールを持ち、`palette: CodePalette::GithubLight` が `data-palette` 属性を `github-light` に切り替えます。`language` は可視ラベルがもう示さなくても `language-rs` として `code` 要素に届きます。2 つの役割は独立しています。

## パレット、コピーと誠実なフィードバック

`palette` は 6 つの自己完結したトークンセットから 1 つを選びます。`TokyoNight`（デフォルト）、`Catppuccin`、`Gruvbox`、`Nord`、`OneDark`、`GithubLight` で、それぞれが `data-palette` 値として、したがって明示的な CSS 変数セットとして公開されます。**描画された**カードのルートは常にデフォルトのセットを帯びます（コンポーネントは必ず `data-palette` を出し、トークンのルールはそれをキーにします）。そのため何も選ばなくても読めるトークンが描かれます。6 つのセットはコンテンツとして出荷されるため、Rust ホストはテーマプロバイダーを必要としません。**カードのシートのすべてのルールは `.hk-code-highlight` の下に限定されています**。Prism（`.token-*`）と syntect（`.comment`、`.keyword` など）両方の語彙のトークン→変数マッピングも同様です。このシートは `register_all()` でホストのバンドルに登録されるため、裸の `.label` / `.tag` / `.number` セレクタはホスト自身の文書を塗り替えてしまいます。カードを一度も描画しないホストは、ルールも `:root` カスタムプロパティも得ません。（Vue 側の無関係なフェンス付きコード経路 [MarkdownRenderer](./markdown-renderer.md) はホスト提供のグローバル `hljs` を通じてハイライトし、両者はパレットの語彙を共有しません。）

`copyable`（デフォルト `true`）はコピーコントロールを追加し、`copy_as_icon`（デフォルト `false`）はファミリー標準の `IconButton` として描画し、`copy_icon_size` はそのアイコンの段を選びます。コピーコントロール自身のラベルが `components.hk.code.copy` を読み、結果は `components.hk.code.copyOk` / `components.hk.code.copyFailed` を読みます（クレートのコンポーネントカタログでの綴り。ホストは自身のバンドルで翻訳を供給します）。コントロールの**表示は一定**で、決して「Copied」に変わらず、リセットタイマーもありません。実際の書き込み結果はクレート自身のトーストストアに `components.hk.code.copyOk` / `components.hk.code.copyFailed` で押し込まれ、ファミリーの `ToastComponent` を描画するホストは「Copied」または「Copy failed」を見、それがないホストは何も聞きません。クリックは静かで、ボタンは決して嘘をつきません。

Vue 側も同じ 2 つの面です：テキストボタン、そして `copyAsIcon` のときは複製グリフを持つ本ファミリーの ghost `HkIconButton`（段は `copyIconSize`）。アクセシブル名とツールチップは既存のカタログキー（テキスト面は `hikari::protocol.copy`、アイコン面は `hikari::clipboard.clickToCopy`）から取り、書き込みは `useClipboardWithToast(useToast())` を通るので、結果はカードローカルではなくファミリー共通のトースト（`hikari::clipboard.copied` / `hikari::clipboard.copyFailed`）です。こちらの面も一定のまま——「Copied」に切り替わらず、リセットタイマーもありません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `language` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `code` | `String` | `""` | — |
| `codeHtml` | `String` | `undefined` | — |
| `lineNumbers` | `Boolean` | `true` | — |
| `showHeader` | `Boolean` | `true` | — |
| `framed` | `Boolean` | `true` | — |
| `copyable` | `Boolean` | `true` | — |
| `copyAsIcon` | `Boolean` | `false` | — |
| `copyIconSize` | `Number` | `28` | — |
| `palette` | `String` | `"tokyonight"` | — |
| `maxHeight` | `String` | `undefined` | — |
| `wrap` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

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
| `wrap` | `bool` | `false` | Soft-wrap long lines instead of scrolling horizontally. |
| `copyable` | `bool` | `true` | — |
| `copy_as_icon` | `bool` | `false` | Render the copy control as an `IconButton` (the family's standard icon button) instead of the text button. |
| `copy_icon_size` | `IconButtonSize` | `IconButtonSize::S28` | Icon size for the `Self::copy_as_icon` face. |
| `palette` | `CodePalette` | `CodePalette::TokyoNight` | Syntax highlighting palette. |
| `max_height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## アクセシビリティ

- コピーコントロールは本物の `<button>` で、`aria-label` と `title` を同じ i18n キー（`components.hk.code.copy`）から持ちます。ツールチップとアクセシブルな名前が一致し、可視の語「Copy」はボタンの唯一の名前ではなく子です。アイコン版も同じ 2 つの属性を保ち、グリフを隠します。
- ヘッダーのラベルは見出しではなく平凡な `<div>` です。コードカードはアウトラインの項目を増やしません。ブロックをアウトラインに入れる必要があるページは、題名付きの `SectionCard` で包みます。
- 行番号は数字をテキストとして持つロールなしの `<div>` です。スクリーンリーダーはガターをコードと交互に並ぶ数として読みます。だからこそ、数が雑音になるレンダリング済み文書の内部では `line_numbers: false` を設定する価値があります。
- `code_html` は信頼された HTML として注入され、**サニタイズされません**。ホストが渡したものは属性も含めて DOM の一部になります。自分が生成したマークアップを渡し、ユーザー入力は決して渡さないでください。
- コピー結果はトーストストアを通じてのみ告知されます。`ToastComponent` のないホストは、成功しても失敗してもスクリーンリーダー利用者に何のフィードバックも与えず、一定のボタン表示も視覚的フィードバックを与えません。それが重要なら独自の告知を押し込んでください。
- キーボードトラップもフォーカス管理もありません。停止点はレンダー順に、ホストの `actions` とコピーコントロールだけです。
- Vue 側のアイコン面は本物の `<button>` で、`aria-label` と `title` は `hikari::clipboard.clickToCopy` から取ります。グリフはボタン自身のアイコンボックスにあり、それ自体はアクセシブル名を持ちません。

## 関連コンポーネント

- [Terminal](./terminal.md) — 生きた、入力できるサーフェス。コードブロックが静的でなくなる自然な行き先です。
- [MarkdownRenderer](./markdown-renderer.md) — レンダリングされた文書の内部のフェンス付きコード経路。
