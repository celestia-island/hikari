---
title: ターミナル
icon: terminal
component:
  layer: layer3
  group: docs-code
  order: 510
  vue: HkTerminal
  rust: Terminal
---

# Terminal

`HkTerminal` はこのライブラリのターミナル描画サーフェスです。xterm.js のライフサイクル全体（生成、フィット、イメージプロトコルのデコード、hikari のテーマチャネルからのテーマ付け、破棄）を所有し、**データ**をあなたに渡します。露出した `write` ハンドルを通じてバイトを流し込み（`Uint8Array` のパススルーによって分割された UTF-8 や APC / SIXEL / kitty のペイロードが壊れません）、`data` / `resize` を購読してトランスポートを駆動します。`HkMarkdownRenderer` のクラスに属するリッチなコンポーネントで、薄いラッパーではありません。

Rust 版の `Terminal` はエミュレーターではありません。wasm32-wasip2 には xterm.js もキャンバスも `ResizeObserver` もないため、ミラーは**画面**を行指向のサーフェスとして描画し、確定した行を描いて、実際の画面と同じバッファパイプラインを適用します。2 つを 1 つの API と 2 つの描画モデルと考えてください。どこで分かれるかはこのページで正確に述べます。

タブと一時停止/コピー/クリアのコントロールを備えた、収集済みログ行の読み取り専用ビューアーは [LogWindow](./log-window.md) です。
インタラクティブなセッションではないコードサンプルは [MarkdownRenderer](./markdown-renderer.md) です。フェンス付きブロックを含む markdown ドキュメントは `MarkdownRenderer` です。
このコンポーネントはサーフェス（枠線、角丸、暗いキャンバス）を所有します。2 つ目の額縁で包まないでください。二重フレームは報告された不具合でした。

## インポート

```tsx
import { HkTerminal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Terminal, TERMINAL_DEFAULT_* constants
use hikari_components::prelude::*; // TerminalProps, rsx!, VNode
```

`HkTerminal` はこのモジュールに対するバレルのデフォルトエクスポート（別名 `HTerminal`）です。`Terminal` はクレートルートの通常の関数 `Terminal(TerminalProps { … })` で、`TerminalProps` はプレリュードに含まれます。Vue 側はさらに xterm 自身のスタイルシート（`@xterm/xterm/css/xterm.css`）に依存しますが、これはモジュール自身がインポートするので、ホストが読み込む必要はありません。

## プロップ、露出したハンドル、イベント

Vue: `cols`（80）と `rows`（24）は初期グリッド、`autoFit`（true）は `ResizeObserver` を通じてグリッドをホストの箱に合わせ続け、`enableImages`（true）は kitty graphics / SIXEL / iTerm2 IIP を帯域内でデコードし、`fontSize`（13）と `fontFamily`（hikari の等幅スタック）がタイポグラフィを設定し、`scrollback`（2000）がバッファのサイズを、`cursorBlink`（true）がキャレットを決めます。`autoFit` と `enableImages` は**マウント時のみ**で、マウント後にトグルしても効果はありません。描画する前に設定してください。

セットアップは命令的ハンドルを露出します。`write(data: string | Uint8Array)`、`writeln(data)`、`clear()`、`reset()`、`fit()`、`focus()`、`hasSelection()`、`getSelection()`、`getSelectionPosition()`、`clearSelection()`、`paste(data)`、そして `dimensions` ゲッター（`{ cols, rows } | null`、マウント前は null）です。選択系メソッドは xterm の生の状態を読み（選択がなければ `hasSelection()` / `getSelection()` / `getSelectionPosition()` は `false` / `""` / `undefined` を返します）、`clearSelection()` が選択を消し、`paste(data)` は xterm 自身の貼り付け経路を通ってテキストを `data(text)` として返します。コンポーネントはブラウザのクリップボードに触れません。2 つのイベントが返ります。キー入力と貼り付け（xterm が発する UTF-8）に対する `data(text)` と、グリッドが変わったとき（`autoFit` から、またはオプション変更から）の `resize({ cols, rows })` です。`term.resize()` がすでに xterm 自身のイベントを発火しているのにコンポーネントが再度 `resize` を発行することは意図的に避けられており、変更ごとに 1 回だけ受け取ります。

```hikari tsx
import { HkTerminal } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "200px" };

export default () => (
  <div style={frame}>
    <HkTerminal rows={6} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px",
        Terminal { lines: vec!["$ cargo test".to_string(), "test result: ok".to_string()], rows: 6, aria_label: Some("Terminal".to_string()) }
    }
}
```

TSX のカードは**空の**ターミナルをマウントします。xterm のキャンバスはマウント時に作られ、ホストが書き込むまで空白のままです。これが「ここにターミナルがある」という正直なスチルです。Rust のカードは確定した 2 行を与えられ、それぞれ `div.hk-terminal-line` として描画し、キャレットが最後の行に置かれます。絵が違うのは機械が違うからです。片方はまだ入力のないライブのエミュレーターで、もう片方は画面が示すもののスナップショットです。

## テーマ付けと、キャンバスの色の出どころ

キャンバスはターミナルであり、**すべてのアプリテーマで暗いまま**です。背景と前景は固定のターミナルパレット（`#14161a` / `#d6dde6`）にデフォルトし、選択範囲は `#3b4356` に `88` のアルファ接尾辞を付け、カーソルのアクセントは hikari の `--color-primary` チャネルから導出されます。明るいターミナルはウェブペインとして扱われ、ターミナルとは見なされません。ホストは 3 つのサーフェスチャネルを `--color-terminal-bg` / `--color-terminal-fg` / `--color-terminal-selection` で調整できます。チャネルは `r g b` の 3 つ組としても、完全な色としても書け、コンポーネントは document 要素の class や style が変わったとき（アプリがライト/ダークを切り替える仕組みです）にパレットを再導出します。

ミラーは計算済みスタイルを読めないので、同じ 4 つのチャネルがプロップとして届きます。`background`、`foreground`、`cursor`、`selection` で、`terminal_channel_to_hex`（Vue の `channelToHex`）を通じて解決されます。`r g b` の 3 つ組は `#rrggbb` になり、すでに完全な色はそのまま通り、それ以外はフォールバックします。それらは `.hk-terminal` のカスタムプロパティとして出ていきますが、xterm のキャンバスがもう存在しないため、そこから描画されるのはキャレットだけです。

```hikari tsx
import { HkTerminal } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "180px", width: "480px" };

export default () => (
  <div style={frame}>
    <HkTerminal rows={8} cols={60} fontSize={12} scrollback={5000} cursorBlink={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:180px;width:480px",
        Terminal {
            lines: vec![
                "$ cargo build --release".to_string(),
                "   Compiling hikari v0.1.0".to_string(),
                "    Finished `release` in 12.4s".to_string(),
            ],
            cols: 60,
            rows: 8,
            scrollback: 5000,
            font_size: 12.0,
            cursor_blink: false,
            foreground: Some("214 221 230".to_string()),
            aria_label: Some("Build log".to_string()),
        }
    }
}
```

Rust のカードはバッファパイプラインが見える場所です。`lines` は ANSI の除去を通り、次に `scrollback` の上限、次に `cols` での強制折り返しを経て、最後に `rows` 行のフォローウィンドウが描画されます。`scrollback: 5000` と 3 行なら何も切り詰められず、`rows: 8` ならすべての行がウィンドウ内に収まります。`foreground: "214 221 230"` の 3 つ組は `#d6dde6` に解決され、Vue の `#d6dde6` フォールバックが生むのと同じ値になります。

## ミラーのモデル: VT ではなく行

Rust の `Terminal` は**行を渡す画面**であり、その差分リストが両者の違いを正直に述べたものです。

- **`lines` が命令的な `write` を置き換えます。** 呼び出し側が確定した行を渡し、ミラーが描画します。`terminal_split_chunk` は生の PTY チャンクを保持するホストにとっての `write` の純粋な等価物で（CR による上書き、バックスペース、タブ、改行、ANSI 除去）、`terminal_trim_scrollback` が `scrollback` オプション、`terminal_wrap_line` が `cols` での自動折り返し、`terminal_tail_window` が `autoFit` とフォローを合わせたビューポートです。4 つとも純粋関数です。
- **`autoFit` と `enableImages` はプロップではありません。** どちらもマウント時の DOM の振る舞いで、ミラーに相当するものがありません。何も変えないプロップは、存在しないプロップより悪いからです。代わりにフォローのピン留めは `follow: bool`（デフォルト true）です。`autoFit` は「ホストが描画する先の箱を渡す」ことになります。
- **`data` イベントも `resize` イベントもありません。** キーボードがないので、ミラーはテキストを描画し、キー入力は決して収集しません。入力が必要な Rust ホストは入力フィールドを自分で所有し、結果の行を追加します。代わりに `data-cols` / `data-rows` / `data-follow` / `data-cursor-blink` がホスト CSS 用の属性として公開されます。
- **選択と貼り付けは Vue 専用です。** `hasSelection()`、`getSelection()`、`getSelectionPosition()`、`clearSelection()`、`paste(data)` は Vue のハンドルにのみ存在します。行指向の Rust ミラーは選択状態を持たず入力も収集しないため、対応するものがありません。
- **`aria_label` はミラー側の追加です。** Vue にそのようなプロップはありません（xterm の画面はラベル付き領域ではありません）。したがってミラーの `role="log"` と `aria_label` によって、Rust ホストは Vue 側には決してなかった名前を得ます（アクセシビリティの節を参照）。
- **アイコンとグリフ:** キャレットは解決済みテーマから描画される `span.hk-terminal-cursor` で、他には何も描かれません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `cols` | `Number` | `80` | — |
| `rows` | `Number` | `24` | — |
| `autoFit` | `Boolean` | `true` | — |
| `enableImages` | `Boolean` | `true` | — |
| `fontSize` | `Number` | `13` | — |
| `fontFamily` | `String` | `FAMILY_FALLBACK` | — |
| `scrollback` | `Number` | `2000` | — |
| `cursorBlink` | `Boolean` | `true` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `data` | `string` |
| `resize` | `{ cols: number; rows: number }` |

### Rust

**プロップ** — `Terminal`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `lines` | `Vec<String>` | `[]` | Committed screen lines (the counterpart of Vue's `write`; feed raw chunks through `terminal_split_chunk` first when needed). |
| `cols` | `usize` | `TERMINAL_DEFAULT_COLS (80)` | Grid columns; hard-wraps the painted lines (Vue default 80). |
| `rows` | `usize` | `TERMINAL_DEFAULT_ROWS (24)` | Grid rows; sizes the follow window (Vue default 24). |
| `scrollback` | `usize` | `TERMINAL_DEFAULT_SCROLLBACK (2000)` | Scrollback cap in lines; `0` lifts the cap (Vue default 2000). |
| `follow` | `bool` | `true` | Pin the viewport to the newest lines (Vue: the fitted grid). |
| `cursor_blink` | `bool` | `true` | Blinking caret (Vue default true). |
| `font_size` | `f64` | `TERMINAL_DEFAULT_FONT_SIZE (13.0)` | Terminal font size in px (Vue default 13). |
| `font_family` | `Option<String>` | `None` | Terminal font family (defaults to the hikari mono stack). |
| `background` | `Option<String>` | `None` | `--color-background` channel (`r g b` triplet or a full color). |
| `foreground` | `Option<String>` | `None` | `--color-text` channel. |
| `cursor` | `Option<String>` | `None` | `--color-primary` channel. |
| `selection` | `Option<String>` | `None` | `--color-selected-bg` channel. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the log region (Vue has no prop; xterm's screen is a labelled region). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- **Vue:** xterm は自身の DOM を描画し、そこにはフォーカスとキーを受け取る隠しのヘルパー `<textarea>` も含まれます。これがターミナルをキーボードで操作する唯一の手段です。画面の内容は xterm 自身のアクセシビリティ層によって公開され、コンポーネントはそれを上書きしません。また独自のラベルも追加しないので、Vue 側ではターミナルは周囲のマークアップが名付けないかぎり**名前なし**です。
- **Rust:** ルートは `role="log"`（「新しい情報が意味のある順序で追加されるライブリージョン」）で、`aria_label` を名前として受け取ります。`log` 領域は更新時にアナウンスされますが、それはビルドログには正しく、ユーザーが行ごとに読んでいる画面には正しくありません。内容が追記されないなら、`aria_label` と非ライブのラッパーの組み合わせを検討してください。
- キャレットの `span.hk-terminal-cursor` は空で、隠されてもいません。テキストを寄与しないので何かを名付けることも汚すこともありませんが、ロールを持たない要素としてアクセシビリティツリーに存在します。これは装飾であり、ホストの CSS で `aria-hidden` にしても構いません。
- Rust 側では描画されるウィンドウは**末尾だけ**です。`follow: true` で `rows` より行が多い場合、それ以前の行は DOM にまったくありません。したがってスクリーンリーダーは、目で見るユーザーが Vue の xterm ビューポートでスクロールして到達できるスクロールバックに届きません。全履歴が利用可能である必要があるなら、コンポーネントの外で描画するか、`rows` をそれに足る数にしてください。
- ANSI シーケンスは解釈されずに除去されるので、PTY ストリームの色分けされた重要度は Rust ユーザーには素のテキストとして届きます。情報は失われませんが、強調も残りません。
- フォーカス: Vue のターミナルは本物のフォーカス対象（xterm のヘルパー textarea）で、`focus()` がキャレットをそこへ移します。Rust のミラーには**フォーカス可能な要素がまったくない**ので、Tab 順に現れることもキーを横取りすることもありません。

## 関連コンポーネント

- [LogWindow](./log-window.md) — 収集済みの行のためのタブ式ログビューアーです。サーフェスを打ち込むのではなく読むだけでよいときに使います。
