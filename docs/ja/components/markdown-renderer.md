---
title: マークダウンレンダラー
icon: file-text
component:
  layer: layer3
  group: docs-code
  order: 641
  parent: markdown-editor
  vue: HkMarkdownRenderer
  rust: MarkdownRenderer
---

# MarkdownRenderer

`HkMarkdownRenderer` はマークダウンの文字列を描画された散文に変えます。見出し、段落、リスト、引用、表、フェンス付きコード、リンクで、DOM に届く前にサニタイズされます。マークダウンファミリーの読み取り専用の半分であり、[MarkdownEditor](./markdown-editor.md) のプレビューペインでもあります。その複合の一部です。

またこれはストリーミングのレンダラーです。少しずつ届く返答はパースを合体させるので、トークンごとに成長する本文がチャンクごとに完全なパースを払うことはありません。チャットのトランスクリプト、エージェントのトレース、組み立て中のレポートは、どれも同じコンポーネントを使います。

### 使うべきとき

- ホストがマークダウンのテキストを持ち、レンダリング結果を求めるときはいつでも選びます。メッセージの本文、ドキュメントビューアー、コメントスレッドなどです。
- 編集の半分は [MarkdownEditor](./markdown-editor.md) です。このページはレンダリングだけです。
- 空の言語タグ ` ` の直後に `mermaid ` を置いたフェンスは、ホストがエンジンを登録していれば [MermaidDiagram](./mermaid-diagram.md) を通じてライブな図になります。登録がなければ通常のコードブロックとして描画されます。

## インポート

```tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MarkdownRenderer
use hikari_components::prelude::*; // MarkdownRendererProps, rsx!, VNode
```

`content` は必須で、出力を駆動する唯一の入力です。`[D]` 2 つの側はパーサーを**共有しません**。Vue は `marked` を遅延読み込みし（GFM 有効、`breaks: true`）、コードと表のレンダラーを上書きし、結果を DOMPurify と、危険な `href` / `src` の値を掃引するサニタイズ後の処理でサニタイズします。Rust クレートは依存を追加できないため、ミラーは独自の決定論的な GFM の**サブセット**のトークナイザーとレンダラーを同梱します。どの構文を扱うかの正確な一覧は 2 つ目のセクションを参照してください。

## Vue のレンダラーが扱うもの

Vue は完全な GFM を描画します。見出し、段落、入れ子のリスト、表、引用、フェンス付きコード、インラインの強調で、`breaks: true` なので単一の改行が `<br>` になります。フェンス付きコードは、消費者が `highlight.js` をグローバルにインストールしていればホストのシンタックスハイライトを得ます（mermaid エンジンが使うのと同じ取り決めです）。なければエスケープされた `<pre>` ブロックになります。

`marked` の上に 2 つの上書きがあります。ターゲットが危険なスキームのリンクは、`href` をまったく持たない不活性な `<span>` として描画されます。傍受するものも開くものもないからです。そしてサニタイズの後、最終 HTML のすべてのアンカーの `href` と画像の `src` を 2 度目の掃引が辿ります。マークダウンに直接書かれた生の HTML はリンクトークンの上書きを通らないからです。本文に描画されるものはすべて 1 つのリンクコーディネーターを通じて起動し、webview 自体は決してナビゲートしません。

`linkContext` はサーフェスごとの不透明なタグで、すべてのリンク起動に載ります。ホストのコーディネーターがそれで解決の範囲を定めます。hikari は決してそれを解釈しません。

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const prose: CSSProperties = { width: "480px" };
const body = "## Status\n\nThe **registry** is up.\n\n- two regions\n- one drain pending\n\n> Rolled out at 09:14.";

export default () => (
  <div style={prose}>
    <HkMarkdownRenderer content={body} />
  </div>
);
```

```hikari rust
let body = "## Status\n\nThe **registry** is up.\n\n- two regions\n- one drain pending\n\n> Rolled out at 09:14.";
rsx! {
    div { style: "width:480px",
        MarkdownRenderer { content: body.to_string() }
    }
}
```

`linkContext` はリンクのアクティベーションごとに運ばれる不透明なサーフェスタグです。ホストのリンクコーディネーターが解決の範囲を定めるために使い、hikari はそれを解釈しません。

### 画像とメディアリンク

本文中の画像、または拡張子でメディアファイルと読めるリンク（png/jpg/gif/webp/avif/svg/bmp、mp4/webm/mov/m4v/mkv、mp3/wav/ogg/m4a/aac/flac、pdf/docx/doc/pptx/ppt/xlsx/xls）は、ホストが監視しているときに `mediaActivate` を `{ kind, src }` とともに発火します。レポートのメディア入口はこれを受けてビューアや添付ウィンドウなど、ホストが決める場所で開きます。リスナーがなければ何も変わりません。単独の画像に既定の動作はなく、リンク内の画像とメディアリンクは通常のリンク経路にフォールバックし、通常のリンクは常にコーディネーターを通ります。種別は拡張子のみで判定し、レンダラーは対象を取得しません。

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import { ref } from "vue";

type Media = { kind: "image" | "video" | "audio" | "document"; src: string };

export default () => {
  const opened = ref<Media | null>(null);
  const content = "![chart](https://picsum.photos/320/180) and [clip](https://example.test/clip.mp4)";
  return (
    <div>
      <HkMarkdownRenderer content={content} onMediaActivate={(m) => (opened.value = m)} />
      <p>{opened.value ? `${opened.value.kind}: ${opened.value.src}` : "Click an image or a media link"}</p>
    </div>
  );
};
```

## Rust のサブセットと、省かれるもの

ミラーが対応するブロックは、ATX 見出し `#`〜`######`、情報文字列付きのフェンス付きコード（` ` か `~~~`）、ヘッダー行と区切り行を持つ GFM の表、`-` / `*` / `+` と `1.` のリスト、`>` の引用、3 つの区切り線の形式、そして段落です。対応するインラインは `**strong**`、`*em*`、`~~strike~~`、コードスパン ` `、`[text](href)`、`![alt](src)` で、裸の改行は `<br>` になります。なお、言語タグと閉じの間の ` ` はそのまま、`,` の後は `, ` の空白を含めて原文のまま扱われ、行末は ` and a bare newline as ` として扱われ、裸の改行は `<br>` に変換されます。

意図的に行わないことは次のとおりです。アンダースコアの強調（決して推測しないので `snake_case` はリテラルのまま）、リスト項目内の入れ子ブロック（インデントされたマーカーは兄弟を始めます）、setext 見出し、参照リンク、脚注、タスクリスト、HTML の通過（エスケープされ、決してパースされません）、highlight.js の着色（文法エンジンがないので、ホストの CSS が着色できるよう `hljs` クラスは依然として出力します）。表の配置マーカーはパースされますが出力されません。

安全性は仕組みが異なるだけで、意図は同じです。ミラーはサニタイザーを実行しません。呼び出し側が制御するマークアップを決して出力しないからです。呼び出し側の文字列はすべて `md_escape` を通り、フェンスの言語は Vue 自身の `[a-zA-Z0-9+#._-]{1,32}` の規則でホワイトリスト化され、すべてのリンクと画像のターゲットは `markdown_sanitize_url` を通ります。これは空白と大文字小文字を畳んだ後に有効なスキーム（`javascript:`、`vbscript:`、`data:`、`file:`、`blob:`）を拒否します。拒否されたターゲットはリテラルのテキストとして描画され、アンカーになることは決してありません。

そのサブセットの外にある構文に依存する Rust のスナップショットを書くと、2 つのプレビューは一致しません。上の表が照合すべき一覧です。

```hikari rust
let body = "# Registry\n\n| Region | State |\n| --- | --- |\n| eu | up |\n| ap | drain |\n\n```rust\nlet n = 1;\n```";
rsx! {
    div { style: "width:480px",
        MarkdownRenderer { content: body.to_string() }
    }
}
```

## ストリーミング、読み込み、プレーンモード

チャンクで届く本文はストリーミングのケースであり、Vue のコンポーネントが薄い `innerHTML` ではない場所です。かつてはチャンクごとにパイプライン全体が走りました（パース、サニタイズ、URL の掃引、innerHTML の置換、mermaid の完全な再マウント）。これは O(L) の可視テキストに対して O(n·L) の仕事です。今では 50 ms のウィンドウに入るチャンクは、最新のプロップに対する 1 回のパースにまとまります。先頭の端はレンダラーがアイドルのときにすぐ描画し、ウィンドウ内の変更はその終わりまで遅延し、末尾の端は最後のチャンクが必ず描画されることを保証します。新しいパースは、遅れて終わる古いパースに常に勝ちます。

mermaid の図は再パースを**再利用**で乗り切ります。再構築ではありません。テキストが変わっていないフェンスは、マウントされたライブの図を新しい本文へ引き渡すので、後ろの段落が増える本文が、その上にあるすべての図を再レイアウトすることはありません。

`loading` は本文の上にスピナーのベールを落とします。`plain` はマークダウンを完全に省き、ソース全体を 1 つの `<pre>` にエスケープします。ログや生のペイロードに正しいモードです。

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const prose: CSSProperties = { width: "480px" };
const chunks = ref(["## Deployment\n\n", "Building the image…\n\n", "Done: **v42** is live."]);

export default () => (
  <div style={prose}>
    <HkMarkdownRenderer content={chunks.value.join("")} loading />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownRenderer { content: "plain log line\nsecond line".to_string(), plain: true }
        MarkdownRenderer { content: "## Deployment\n\nDone: **v42** is live.".to_string() }
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `content` | `String` | — | ✓ |
| `loading` | `Boolean` | `false` | — |
| `plain` | `Boolean` | `false` | — |
| `inlineChips` | `Boolean` | `false` | — |
| `linkContext` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `mediaActivate` | <code>{ kind: "image" &#124; "video" &#124; "audio" &#124; "document"; src: string }</code> |

### Rust

**プロップ** — `MarkdownRenderer`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `content` | `String` | `""` | The markdown source (Vue: required). |
| `plain` | `bool` | `false` | Plain-text mode: escape the whole source into one `<pre>` (`data-plain`). |
| `loading` | `bool` | `false` | Show the loading veil over the body (`data-loading`). |
| `inline_chips` | `bool` | `false` | Opt-in inline chip pass: `{{ token }}` fill-template tokens and `@level/name` / bare `@name` asset references inside literal text render as `.hk-tpl-chip` spans (refs carry `data-ref`). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- 出力はブロック要素の中の普通の散文です。見出しは見出しのまま、リストはリストのまま、表は表のままで、スクリーンリーダーのユーザーは描画された本文を見出しと表で辿り、位置で辿ることはありません。
- リンクコーディネーターは修飾キー付きのクリックも含め、すべてのアンカーの起動を傍受します。アンカーは `href` を保つので、支援技術は引き続きそれらをリンクとして通知し「新しいタブで開く」を提供し、実際にどこへ行くかをコーディネーターが決めます。
- 危険なターゲットはアンカーになることすらありません。リンクのテキストと、リンクが削除されたことを伝える `title` を持つスパンになるので、テキストは失われず、安全でない動作も提供されません。
- コードブロックと表のスクローラーは家のオーバーレイスクロールバーを使い、Tab 順を奪いません。幅の広い表はページを横に押し出すのではなく、自身のフレームの中でスクロールします。
- `loading` は内容が DOM にあるまま本文の上にスピナーのベールを描画するので、テキストがチャンクの間で消えて明滅することはありません。`[D]` Rust のミラーは同じベールを描画しますが、その中身は 1 回の決定論的なパスなので、ストリームするものはありません。
- エンジンが登録されていない mermaid のフェンスは、Rust のミラーの下ではすべてのフェンスが、プレーンな `<pre><code>` になり、コードとして通知されます。空のフレームではなく、正直なフォールバックです。

## 関連コンポーネント

- [MarkdownEditor](./markdown-editor.md) — プレビューペインがこのレンダラーをマウントする 2 ペインのエディターです。
