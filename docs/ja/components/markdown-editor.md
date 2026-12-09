---
title: マークダウンエディター
icon: file-pen
component:
  layer: layer3
  group: docs-code
  order: 640
  vue: HkMarkdownEditor
  rust: MarkdownEditor
---

# MarkdownEditor

`HkMarkdownEditor` はファミリー標準の 2 ペインのマークダウンエディターです。左がテキストエリアで、その上に、すべてのアクションが現在の選択範囲に対する純粋な文字列変換であるツールバーがあります。右はそのソースを [MarkdownRenderer](./markdown-renderer.md) で描画したライブのレンダリングです。ツールバーの右端のセグメントコントロールで、どのペインを表示するか（ソースのみ、両方、レンダリングのみ）を選びます。

エディターは意図的にドキュメントモデル、永続化、アップロード経路を一切所有しません。画像のドロップと貼り付けは*報告*され（ファイルごとに 1 つの `imageDrop` イベント）、埋め込まれたりアップロードされたりすることは決してありません。アップロードはホストが所有し、独自のマーカーを挿入します。

これは**複合**コンポーネントです。4 つの子にはそれぞれページがあります。

- [MarkdownRenderer](./markdown-renderer.md) — プレビューペインを描画するレンダラーです。
- [MermaidDiagram](./mermaid-diagram.md) — 空の言語タグ ` ` の直後に `mermaid ` を置いたフェンスがなる図のサーフェスで、ホストがエンジンを登録したときのものです。
- [MarkdownEditor (Rust)](./markdown-editor-rust.md) — 同じ名前を持ち、コードを共有しない、古い Rust 専用のエディターです。
- [RichTextEditor](./rich-text-editor.md) — Rust 専用のツールバーシェルで、Vue 側を持たない別のコンポーネントです。

### 使うべきとき

- ユーザーがマークダウンを書き、フィールドを離れずに結果を見たいときに選びます。テンプレートエディター、メッセージのコンポーザー、レポートの本文などです。
- 読み取り専用のレンダリングは [MarkdownRenderer](./markdown-renderer.md) 単体です。このコンポーネントは編集の半分です。
- 3 ペインの挙動は、ユーザーがデータモデルの中で選ぶモードではありません。`view` はプロップで、コントロールは `update:view` を emit するので、その選択を記憶するかどうかはホストが決めます。

## インポート

```tsx
import { HkMarkdownEditor, applyLinePrefix, applyWrap, type HkMarkdownEditorView, type MarkdownTextEdit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MarkdownEditor, MarkdownEditorMode, MarkdownEditorSize
use hikari_components::prelude::*; // MarkdownEditorProps, rsx!, VNode
```

どちらの側もプレーンなプロップを渡します。`[D]` 2 つの名前は 1 つのものの 2 通りの綴りではなく、**異なるコンポーネント**を指します。Vue のエクスポートは `HkMarkdownEditor`（そしてこちらが複合のメインページです）で、クレートのルートの `MarkdownEditor` は [MarkdownEditor (Rust)](./markdown-editor-rust.md) として文書化された、古い Rust クレートのネイティブエディター（ミラー以前のオリジナル）です。`HkMarkdownEditor` に Rust のミラーはありません。このページの例にある Rust のバスはそのオリジナルのもので、すべての違いは以下で明示します。

このモジュールがエクスポートする 2 つの純粋なヘルパー、`applyWrap` と `applyLinePrefix` は、自前のツールバーで同じ選択範囲の意味論を求めるホストが単体で使えます。

## 2 つのペインと 3 つのビュー

`view` は `"text"`、`"both"`（デフォルト）、`"preview"` のいずれかです。ソースペインは**マウントされたまま**で、プレビュービューでは単に隠れます。テキストエリアをアンマウントすると、往復のたびに取り消し履歴、キャレット、スクロール位置が失われるからです。プレビューペインは状態を持たず、表示されている間だけマウントされます。

ここではジオメトリが契約です。ルートは `overflow: hidden` で、各ペインのラッパーは `min-height: 0` のフレックスアイテムです。ルートに境界を与えるホスト（`flex: 1` + `min-height: 0` の連鎖、または明示的な高さ）は、家のオーバーレイレールの下で各ペインが内部でスクロールする 2 ペインを得るので、長いレンダリングがエディターをホストより大きく成長させることはありません。ルートをコンテンツサイズのままにするホストは 12rem の下限を得て、エディターはレンダリングとともに成長することがあります。

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px", height: "260px" };
const text = ref("# Plan\n\nShip the two-pane editor.\n\n- source\n- preview");

export default () => (
  <div style={frame}>
    <HkMarkdownEditor modelValue={text.value} onUpdate:modelValue={(value: string) => { text.value = value; }} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px;height:260px",
        MarkdownEditor {
            value: "# Plan\n\nShip the two-pane editor.".to_string(),
            mode: MarkdownEditorMode::Split,
        }
    }
}
```

## ツールバーと純粋な選択範囲の変換

すべての整形アクションは `(source, selectionStart, selectionEnd)` の純粋な関数で、書き換えたソースと復元する選択範囲を返します。太字 `**`、斜体 `*`、取り消し線 `~~`、インラインコードには `applyWrap`、箇条書き、番号付き、見出し、引用の行には `applyLinePrefix` です。番号付きリストは行を 1 から番号付けします。**リンク**のアクションは、キャレットを包まれたテキストの外へ動かす唯一の wrap です。選択範囲がリンクのテキストになり、キャレットは常に空の URL のスロットに置かれます。

アクションはソースペインが隠れている間は無効になります。見える選択範囲のない整形アクションは、何もしない操作に見えてしまうからです。アクションの後、テキストエリアはフォーカスと復元された選択範囲を 1 パッチ後に受け取るので、次の打鍵はユーザーが期待する場所に入ります。

`[D]` Rust 側のツールバー（ミラー以前のオリジナルのもの）は別物です。アクションは選択範囲ではなく**現在の値全体**を包み（`abc` で太字を押すと、ハイライトされた範囲の周りにマーカーを置くのではなく `**abc**` になります）、リンク/URL のキャレット規則もありません。Vue のツールバーの選択範囲の意味論がファミリーの標準で、オリジナルはそのまま保存されています。

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px", height: "260px" };
const text = ref("A line worth emphasising.");
const view = ref<"text" | "both" | "preview">("both");

export default () => (
  <div style={frame}>
    <HkMarkdownEditor
      modelValue={text.value}
      view={view.value}
      onUpdate:modelValue={(value: string) => { text.value = value; }}
      onUpdate:view={(next: "text" | "both" | "preview") => { view.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "A line worth emphasising.".to_string(),
            mode: MarkdownEditorMode::Edit,
            toolbar: true,
            size: MarkdownEditorSize::Small,
        }
    }
}
```

## ビューのコントロール、画像、無効状態

ビューのコントロールはファミリーの単一選択のピルストリップです。ピッカーは 3 つのピルのうち 1 つを表示し、押下が選択を置き換えて `update:view` を emit します。古いバインディング（引退した `view="split"`）を渡すと、何もアクティブなピルを描画せずに黙って通すのではなく、開発時にプロップのバリデータで失敗します。

`imageDrop`（デフォルトで有効）は、ドラッグドロップされた画像ファイルと貼り付けられた画像ファイルを、ファイルごとに 1 つの `imageDrop` イベントで報告します。コンポーネントは埋め込みもアップロードも決して行いません。画像のペイロードだけを自分のものとし、それ以外はブラウザのデフォルトに流し、ドラッグが上にある間はソースペインに印を付けます。ホストが受け取り、アップロードし、独自のマーカーを挿入します。

`disabled` はテキストエリア、整形アクション、ビューのピルへ一斉に伝わるので、エディター全体が不活性に読まれ、ライブなツールバーを持つフィールドには見えません。`placeholder` はテキストエリアに渡され、テキストエリアは placeholder に頼らず自身のアクセシブル名を持ちます。

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "480px" };

export default () => (
  <div style={frame}>
    <HkMarkdownEditor modelValue="" placeholder="Write a summary…" />
    <HkMarkdownEditor modelValue="# Read-only source" view="preview" disabled />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownEditor {
            value: "".to_string(),
            placeholder: "Write a summary…".to_string(),
            mode: MarkdownEditorMode::Edit,
            height: Some("200px".to_string()),
        }
        MarkdownEditor {
            value: "# Read-only source".to_string(),
            mode: MarkdownEditorMode::Preview,
            toolbar: false,
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `view` | `String as () => HkMarkdownEditorView` | `"both"` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `toolbar` | `Boolean` | `true` | — |
| `imageDrop` | `Boolean` | `true` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `string` |
| `update:view` | `HkMarkdownEditorView` |
| `imageDrop` | `File` |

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

- テキストエリアは明示的なアクセシブル名（「Message body」）を持ち、`<label>` なしでもスクリーンリーダーで機能する本物の名付けです。`placeholder` は助言にすぎません。
- プレビューペインは「Preview」と名付けられた `role="region"` なので、スクリーンリーダーのユーザーはばらばらのテキストとしてタブで渡り歩くのではなく、レンダリング結果へジャンプできます。
- 整形アクションはアクセシブル名（「Bold」「Italic」「Strikethrough」「Inline code」「Link」「Heading」「Bullet list」「Ordered list」「Quote」）を持つアイコンボタンです。アイコンは `aria-hidden` なので、名前だけが通知されます。
- ビューのピルは `aria-pressed` を持つ `role="group"` のピルです。アクティブなピルだけが押下状態なので、現在のビューは位置から推測されるのではなく明示されます。
- 無効化は集団的です。テキストエリアはネイティブに `disabled` で、ボタンとピルは disabled 属性を持つため、フィールドが不活性の間はツールバーのどこにも到達できません。
- ドロップのハイライトは属性であり、色だけの手がかりではありません。また、ドロップされた画像はエディター自身の DOM を変えないホストレベルのイベントを生むので、目の見えるユーザーには見えてスクリーンリーダーのユーザーには見逃される静かな状態変化はありません。
- `[D]` Rust のクレートネイティブエディターは、`title` だけが名前（「Bold」「Italic」など）であるラベルのない `<button>` を描画し、そのモードボタン（「Edit」「Preview」「Split」）には `aria-pressed` がありません。テキストエリアには placeholder がありますがアクセシブル名はありません。Rust 専用のホストは自分で名前を用意する必要があります。

## 関連コンポーネント

- [MarkdownRenderer](./markdown-renderer.md) — このエディターがマウントするプレビューのレンダラーで、内容が読み取り専用のときに使うコンポーネントです。
