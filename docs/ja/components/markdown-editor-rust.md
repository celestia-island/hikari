---
title: マークダウンエディター（Rust 版）
icon: file-pen-line
component:
  layer: layer3
  group: docs-code
  order: 644
  parent: markdown-editor
  rust: MarkdownEditor
---

# MarkdownEditor (Rust)

`MarkdownEditor` はRust クレートのネイティブコンポーネント（ミラー以前のオリジナル）です。Rust クレートの古いマークダウンエディターで、枠線付きのコンテナに、任意のツールバー、モードの切り替え（Edit / Preview / Split）、簡素化されたレンダラーを備えます。既存の Rust ページをビルドし続けさせるためのもので、マークダウンエディターの複合には名前だけの関係で属しています。

これは [MarkdownEditor](./markdown-editor.md) のミラーでは**ありません**。Vue の `HkMarkdownEditor` は構造の異なる別のコンポーネントです。ツールバーのアクションが現在の選択範囲の純粋な変換である 2 ペインのエディター、[MarkdownRenderer](./markdown-renderer.md) を通じたライブプレビュー、3 方向のビューコントロール、画像ドロップの報告チャネルを備えます。このファイルの中身はそれと何も共有しません。

### 使うべきとき

- すでにこの形をレンダリングしている Rust のページを移行している間は、これを使ってください。新しい作業には Vue の [MarkdownEditor](./markdown-editor.md) を使ってください。
- Vue 側はありません。`packages/vue/src/index.ts` は `MarkdownEditor` をエクスポートせず、`HkMarkdownEditor` だけをエクスポートします。
- 似た外装を持つ Rust 専用の兄弟は [RichTextEditor](./rich-text-editor.md) で、そちらはさらに振る舞いが少なくなっています。

## インポート

```rust
use hikari_components::*;          // MarkdownEditor, MarkdownEditorMode, MarkdownEditorSize
use hikari_components::prelude::*; // MarkdownEditorProps, rsx!, VNode
```

コンポーネントは `hikari_components::production` にあり、クレートのルートで再エクスポートされているので、通常の 2 行で足ります。これはスコープの問題がない珍しいテーマファミリーのページです。どちらもプロップを直接受け取るプレーンな関数 `MarkdownEditor(MarkdownEditorProps { … })` です。すべてのフィールドにデフォルトがあるので、`rsx!` の中ではどのプロップも省略できます。`MarkdownEditorProps` を手で組み立てるホストは、クレート自身のテストがしているように `hikari_components::production` からインポートしてください。

`mode` と `size` はプロップの宣言に `#[default(...)]` 属性を持たないため、`#[define_props]` マクロが列挙型自身の `Default`（`Edit` と `Medium`）からそれらを埋めます。属性を持つフィールドとまったく同じです。そのため構造体のすべてのフィールドがデフォルトを持ち、`MarkdownEditorProps::default()` は常に有効です。

## ツールバーと簡素化されたレンダラー

`toolbar: true`（デフォルト）では、コンポーネントは 9 つの書式ボタンの行に、区切り線と 3 つのモードボタンを加えて描画します。書式ボタンは Bold、Italic、Heading、Code Block、Link、Image、List、Numbered List、Quote で、モードボタンは Edit、Preview、Split であり、アクティブなものには追加のクラスが付きます。

`[D]` すべての書式ボタンは現在の選択範囲ではなく**現在の値全体**を包みます。`abc` で Bold を押すと `**abc**` になり、Link は `[abc](url)` になり、Code Block はテキスト全体をフェンス付きブロックで包みます。Vue エディターの選択範囲の意味論はここには当てはまらず、これは設計上の選択ではなくファミリー標準に対する欠陥です。ボタンは選択範囲への操作のように見えて、ドキュメント全体への操作のように振る舞います。

プレビューは `render_markdown_simple` で、マークダウンのパーサーではなく文字列置換のパスです。`<`、`>`、`&` をエスケープし、`\n# ` を見出しにし、`**` / `*` / コード用のバックティック ` ` を `<strong>` / `<em>` / `<code>` に盲目的な置換で変え、最後にすべての改行を `<br>` にします。原文の ` into ` と ` with a blind replacement, and finally turns every newline into ` という置換の連なり、そして `. The escaping runs first and the replacements after, so the emitted tags survive, but the result is unbalanced markup for any realistic document — a single ` から ` produces an orphan ` に至る流れは、そのまま同じ順序で適用されます。エスケープが先に走り置換が後に走るので出力されたタグは生き残りますが、現実的なドキュメントでは結果は不平衡なマークアップになります。単一の `**` が孤立した `<strong>` を生み、原文では ` produces an orphan ` の位置に対応します。プレビューは例示のためだけのものとして扱ってください。

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "## Rollout\n\nQueue drained at 09:14.".to_string(),
            mode: MarkdownEditorMode::Split,
            size: MarkdownEditorSize::Medium,
            height: Some("260px".to_string()),
        }
    }
}
```

## モード、サイズ、高さの上書き

`mode` は初期モードであり、ライブのバインディングではありません。コンポーネントはマウント時にそれを内部状態へコピーし、ツールバーのモードボタンがその内部状態を変更します。異なる `mode` で再レンダリングするホストはエディターを動かしません。配線する前に知っておく価値のある、Rust 側の制御/非制御の不一致です。

`size` は最小の高さを持つ 3 つのクラスの 1 つ（`150px`、`250px`、`400px`）を書き、`height` は生の `height: …;` 宣言をルートのインラインスタイルの先頭に前付けし、これが最小値を上回ります。`class` はコンテナのクラスの後に追加され、自前のサイズを求めるホストのための逃げ道です。

コンテナはフレックスの列です。ツールバーは自然な高さを保ち、内容の領域が `flex: 1` を取るので、ルートはホストによって境界を与えられることを意図しています。境界を与えなければ内容の高さまで成長します。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownEditor { value: "Small, edit only.".to_string(), size: MarkdownEditorSize::Small, mode: MarkdownEditorMode::Edit }
        MarkdownEditor { value: "Large, no toolbar.".to_string(), size: MarkdownEditorSize::Large, toolbar: false, mode: MarkdownEditorMode::Preview }
    }
}
```

## 内容、変更の報告、対応物のないもの

`value` は内容のシグナルを初期化し、`on_change` は各入力の後に（打鍵が挿入した断片ではなく）**フィールドの値全体**で発火します。そのため差分を求めるホストは前の値を自分で保たなければなりません。編集はプレーンなテキストエリアで行われるので、ブラウザの取り消しスタック、キャレット、スクロールの挙動はブラウザのものです。Vue エディターのツールバー駆動の選択範囲の復元とは異なります。

`placeholder` はテキストエリアに渡されます。`disabled` も、読み取り専用モードも、画像ドロップのチャネルも、モードボタンとは別のビューコントロールも、ファミリーの残りが使うレンダラーへのリンクもありません。`line_numbers` はプロップに宣言されていますが**どのコード経路もそれを読みません**。設定しても何も変わりません。

`[D]` サーフェス全体が一方向です。Rust クレートがマークアップを描画し、`on_change` で報告します。マウント後にホストが再マウント以外の方法でエディターの内部モードや内容を動かす仕組みはありません。

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "".to_string(),
            placeholder: "Write the release note…".to_string(),
            mode: MarkdownEditorMode::Edit,
            line_numbers: false,
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `MarkdownEditor`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `value` | `String` | `String::default()` | — |
| `placeholder` | `String` | `String::default()` | — |
| `mode` | `MarkdownEditorMode` | `MarkdownEditorMode::Edit` | — |
| `size` | `MarkdownEditorSize` | `MarkdownEditorSize::Medium` | — |
| `toolbar` | `bool` | `true` | — |
| `line_numbers` | `bool` | `false` | — |
| `height` | `Option<String>` | `None` | — |
| `class` | `String` | `String::default()` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->

## アクセシビリティ

- モードボタンは目に見えるテキスト（「Edit」「Preview」「Split」）を持つプレーンな `<button>` なので、ラベルで名付けられています。アクティブなモードはクラスだけで伝えられ、**`aria-pressed` はありません**。スクリーンリーダーのユーザーはどれが現在のモードかわかりません。
- 9 つの書式ボタンはラベルのない `<button>` で、唯一の名前はネイティブの `title`（「Bold」「Italic」「Heading」「Code Block」「Link」「Image」「List」「Numbered List」「Quote」）です。3 つはテキストのグリフ（`H`、`Link`、`"`）を表示し、6 つはアイコンを表示します。実際には `title` がアクセシブル名であり、ブラウザのツールチップでもあります。
- テキストエリアは `placeholder` を持ちますが**アクセシブル名を持ちません**。ラベルも `aria-label` もないので、それを必要とするホストはコンポーネントを包むか独自のテキストを供給しなければなりません。
- プレビューのリージョンは `dangerous_inner_html` を持つプレーンな `div` です。見出しと強調はマークアップとしてアクセシビリティツリーに届きますが、リージョンのロールも名前もなく、内容が変わったときのライブの通知もありません。
- フォーカスは管理されません。モードの切り替えやツールバーの押下はフォーカスを動かさずにサブツリーを再レンダリングするので、キーボードユーザーはテキストエリアへ連れて行かれるのではなく、ブラウザが残した場所にとどまります。

## 関連コンポーネント

- [MarkdownEditor](./markdown-editor.md) — このコンポーネントが名前を共有する Vue の 2 ペインエディターです。新しい作業にはこちらを使ってください。
