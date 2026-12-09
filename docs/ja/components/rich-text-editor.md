---
title: リッチテキストエディター
icon: bold
component:
  layer: layer3
  group: docs-code
  order: 643
  parent: markdown-editor
  rust: RichTextEditor
---

# RichTextEditor

`RichTextEditor` はリッチテキストエディターに見える Rust 専用のスタイル付きコンテナです。枠線付きのフレームに、3 つのボタン（B / I / U）からなる任意のツールバーと、現在のテキストを表示する内容領域があります。マークダウンエディターの複合に、Rust エディターの兄弟として属しており、そのグループで最も薄いコンポーネントです。

コンポーネント自身のヘッダーがはっきりと述べています。これはツールバーの UI を備えたスタイル付きコンテナを提供する**基本的な実装**であり、本物のリッチテキスト編集（`contenteditable`、`execCommand`、編集モデル）を求めるホストは ProseMirror、Tiptap、Quill を組み込むべきです。ボタンはハンドラーを持ちません。

### 使うべきとき

- Rust のページがすでにこれをマウントしていて、そのページが必要としているのが視覚的な外装だけである場合に限り使ってください。ここでは何も編集しません。
- 実際に機能するエディターは [MarkdownEditor](./markdown-editor.md)（Vue、2 ペイン）と、その Rust のクレートネイティブな同名品 [MarkdownEditor (Rust)](./markdown-editor-rust.md) です。
- Vue 側はありません。`packages/vue/src/index.ts` は `RichTextEditor` をエクスポートせず、`HkRichTextEditor` も存在しません。

## インポート

```rust
use hikari_components::*;          // RichTextEditor
use hikari_components::prelude::*; // RichTextEditorProps, rsx!, VNode
```

`RichTextEditor(RichTextEditorProps { … })` は `hikari_components::production` にあり、クレートのルートで再エクスポートされています。すべてのフィールドにデフォルトがあります。`content` と `placeholder` は空文字列、`toolbar` は有効、`height`、`class`、`style` は空です。そのため `RichTextEditorProps::default()` は常に有効なコンポーネントを描画します。

## フレームとツールバー

ルートは `.hk-rich-text-editor` コンテナです。枠線と角丸があり、`:focus-within` のハイライトを持ちます。これはプレーンなブロックでフレックスの列ではないので、`height` を指定しない限り内容の自然な高さが箱の高さを決めます。

`toolbar`（デフォルト有効）は `B`、`I`、`U` と表示された 3 つのボタンの行を描画します。それらは不活性です。`onclick` も状態も内容への影響もありません。外装がエディターに見えるように存在しており、コンポーネントのヘッダーは、これが機能するエディターではなくスタイル付きコンテナであることを明言しています。

`[D]` ツールバーはそれで全部です。Vue エディターのアクションは本物で（選択範囲の純粋な変換）、Rust のクレートネイティブエディターのアクションも本物ですが（値全体の wrap）、この 3 つは装飾です。

```hikari rust
rsx! {
    div { style: "width:480px",
        RichTextEditor {
            content: "Queue drained at 09:14.".to_string(),
            toolbar: true,
        }
    }
}
```

## 内容、高さ、スタイルの逃げ道

`content` はマウント時に内部のシグナルへコピーされ、エディター本体のテキストとして表示されます。変更のチャネルも入力要素も編集サーフェスもありません。本体はテキストが内容である `div` で、シグナルは一度だけ初期化されるため、異なる `content` で再レンダリングするホストもそれを動かしません。

`height` はルートのインラインスタイルの先頭に `height: …;` として前付けされ、`style` はその後にそのまま追加されるので、2 つは合成されます。固定の箱と自前のパディングを求めるホストは両方を渡します。`placeholder` はプロップに宣言されていますが**どのコード経路もそれを読みません**。空状態のプレースホルダーを `attr(data-placeholder)` で表示する CSS 規則には、コンポーネントが決して書かない属性が必要なので、設定しても何も変わりません。

`style` はルートの style 属性に書き込まれる生の文字列なので、このコンポーネントはファミリーの中でホストの CSS テキストがマークアップに直接入る唯一の場所です。ホスト自身の責任として扱ってください。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        RichTextEditor {
            content: "Fixed height, no toolbar.".to_string(),
            toolbar: false,
            height: Some("180px".to_string()),
        }
        RichTextEditor {
            content: "With the host's own padding.".to_string(),
            style: "padding:8px".to_string(),
            class: "host-editor".to_string(),
        }
    }
}
```

## クラス、スタイリング、欠けているもの

`class` はコンテナのクラスの後に追加されるので、ホストはフレームを分岐させずにターゲットにできます。コンパイル済みのスタイルシートは、コンテナ、ツールバー、3 つのボタン（原色に色付くホバー状態を含む）、そして本体の段落のマージンをスタイルします。

外装を越えてエディターが必要とするものはすべて欠けています。カーソル、選択範囲、取り消し、貼り付けの処理、書式の状態、画像の処理、読み取り専用モード、イベントのいずれもありません。段落の CSS 規則（`.hk-rich-text-editor-editor p`）と空状態のプレースホルダーは、このコンポーネントが決して生成しない DOM を記述しています。テキストを書き、段落要素は決して書かず、`data-placeholder` 属性も決して書きません。そのためそれらの規則はどの消費者にとっても暗いままです。

`[D]` 本当に編集が必要な Rust のページには、テキストエリアと変更チャネルを持つのは Rust クレートネイティブの [MarkdownEditor (Rust)](./markdown-editor-rust.md) です。こちらはどちらも持っていません。

```hikari rust
rsx! {
    div { style: "width:480px;height:200px",
        RichTextEditor {
            content: "".to_string(),
            placeholder: "Write something…".to_string(),
            class: "release-note-editor".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `RichTextEditor`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `content` | `String` | `"".to_string()` | — |
| `placeholder` | `String` | `"".to_string()` | — |
| `toolbar` | `bool` | `true` | — |
| `height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## アクセシビリティ

- コンテナは**ロールも名前も tabindex も持たない**プレーンな `div` です。エディター、テキストボックス、リージョンのいずれとしても通知されず、キーボードユーザーはフォーカスできません。表示するテキストは、ドキュメント順のばらばらのテキストとして読まれます。
- 3 つのツールバーのボタンは本物の `<button>` 要素ですが、名前として目に見える `B` / `I` / `U` だけを持ちます。`aria-label` も `title` も `aria-pressed` もないので、スクリーンリーダーのユーザーは「B」「I」「U」と聞き、たとえ何かをしたとしてもそれが太字、斜体、下線を意味するという表示は一切得られません。
- さらに、押しても何も起きないのに Tab 順では到達できます。これは最悪の組み合わせです。フォーカスが行為を約束し、何も果たさない停止点です。
- ライブリージョンも編集フィールドも変更の通知もありません。編集がないからです。内容はマウント後は静止したテキストです。
- アクセシブルな編集サーフェスが必要なホストは、このコンポーネントを使うべきではありません。Rust のクレートネイティブエディターには少なくとも本物の `<textarea>` があり、Vue のエディターはテキストエリアとプレビューのリージョンに名前を付けています。

## 関連コンポーネント

- [MarkdownEditor (Rust)](./markdown-editor-rust.md) — Rust のページが実際に入力を必要とするとき、本物のテキストエリアと変更チャネルを持つ Rust のエディターです。
