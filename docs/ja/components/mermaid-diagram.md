---
title: Mermaid 図
icon: chart-spline
component:
  layer: layer3
  group: docs-code
  order: 642
  parent: markdown-editor
  vue: HkMermaidDiagram
---

# MermaidDiagram

`HkMermaidDiagram` は mermaid のソース文字列を本物の図として描画します。パースがレイアウト済みのノードとエッジのモデルを生み、そのモデルがライブラリのボードサーフェス（パンとズームを持つワールドカメラ、任意のミニマップとズームのコントロール）に描かれます。[MarkdownRenderer](./markdown-renderer.md) が空の言語タグ ` ` の直後に `mermaid ` を置いたフェンスのためにこれをマウントするので、マークダウンエディターの複合に属します。

コンポーネントはパーサーを決して同梱しません。図を求めるホストは `globalThis.hkMermaidParser` にエンジンをインストールします（`globalThis.hljs` でシンタックスハイライトを得るのとまったく同じ取り決めです）。ファーストパーティのエンジンは `@celestia-island/hikari/mermaid` サブパスから利用できます。エンジンがない場合、パースに失敗した場合、サポートされない図の種類の場合は、ソースがプレーンなコードブロックにフォールバックします。壊れたサーフェスになることは決してありません。

このページは **Vue 専用**です。`packages/components/src` は `#[component] pub fn MermaidDiagram` を宣言していないため、Rust のスナップショットはありません。以下の例はすべて TSX のフェンスです。

### 使うべきとき

- ホストがマークダウンの本文の中ではなく、自分でレンダリングする mermaid のソース（設計ドキュメント、アーキテクチャのビューなど）を持つときは、これを直接使ってください。
- マークダウンの中ではレンダラーを通じて無料で得られます。意識する必要があるのは、ホストが何を登録しなければならないかだけです。
- カメラ、ズームのラダー、ミニマップはボードの契約なので、インタラクションの語彙は [Board](./board.md) と同じです。このページは図に固有の部分だけを扱います。

## インポート

```tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
```

```rust
// No Rust counterpart: `packages/components/src` declares no
// `#[component] pub fn MermaidDiagram`.
```

`source` は生の mermaid テキストで、唯一の必須入力です。コンポーネントは変更のたびにそれをパースします。エンジンのレジストリはリアクティブではありません。ホストが `hljs` を配線するのと同じく、最初の本文がレンダリングされる前に起動時に登録してください。そのためエンジンより先にマウントされた図は、エンジンのモジュールが落ち着くまで読み込み状態にとどまり、その後自分でパースします。

## ソース、エンジン、フォールバックの梯子

パースはグローバルを読む `getMermaidEngine()` を通って走ります。結果はパースされたドキュメント（ノード、エッジ、クラス、ノート、サブグラフ）、パース失敗による `null`、またはエンジンがまだなかったことによる `null` のいずれかで、後ろの 2 つは意図的に異なる扱いをされます。エンジンのモジュールがまだ読み込み中の間、コンポーネントは生のソースではなくスピナーを表示します。生のテキストを見せるのは、まさに現れようとしている図の不正直なプレビューだからです。コードブロックへのフォールバックは、**確定した**失敗だけが起こします。

フォールバックが発火したときは、ソースをそのまま含む枠付き（または枠なし）のノートとして描画されるので、内容が失われることは決してありません。読者は空の箱ではなくソースを見ます。

エンジンは非同期に読み込まれるので、リアクティブな epoch が落ち着いた時点でパースを再実行します。それがなければ、最初のパースが失敗を永遠にキャッシュしてしまいます。

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px" };
const source = "graph TD\n  A[Client] --> B[Gateway]\n  B --> C[Registry]\n  B --> D[Logs]";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram source={source} />
  </div>
);
```

## 描画されるボード

レイアウト済みのモデルはボードのノードとエッジになります。図形は自身の輪郭の描画器を持ち（角丸の箱、ひし形、ピル、サブルーチン、円柱、六角形、平行四辺形、台形、旗、二重円）、エッジはそのスタイル、アンカー、破線、矢印、ラベル（クラスの多重度を含む）を持ちます。エッジのインクはボードの控えめなデフォルトではなく原色の 62% に設定されます。図のエッジこそがその内容であり、ノードの境界線と同じ可読性の帯に収まらなければならないからです。

`height: "auto"`（デフォルト）はレイアウトが提案する高さを使い、`maxHeight`（デフォルト `40vh`、`"none"` で無効）で頭打ちにします。明示的な数値や CSS の長さはどちらも置き換えます。デフォルトは意図的に読みやすくしてあります。背の高いグラフは読めない縮小版に自動フィットするのではなく 50% の下限でパンし、`fitCap: 1` は小さな図が自然なサイズを越えて拡大されるのを防ぎます。

`framed`（デフォルト true）は単体の図に独自の境界線を与えます。埋め込まれたカードは `false` を渡すので、外側のカードが唯一の枠を所有します。`grid` はデフォルトで無効です。図は地図ではありません。

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { display: "grid", gap: "12px", width: "480px" };
const source = "sequenceDiagram\n  Alice->>Bob: Hello\n  Bob-->>Alice: Hi";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram source={source} height={240} />
    <HkMermaidDiagram source={source} framed={false} interactive={false} minimap={false} />
  </div>
);
```

## 外装、インタラクション、2 つのホスト

`interactive` はキャンバスのジェスチャー（ドラッグとホイールズーム）をゲートし、ノードのタップはどちらの場合も機能し続けます。`minimap` はボードの完全な概要（ノードマップ、ライブのビューポート矩形、パンのジェスチャー、ズームのコントロール）をオンにし、`minimapCollapsible` はそのマップを標準のアイコンボタンへ折りたたませ、`minimapFitReserve` はデフォルトのカメラがノードを概要の下に置くのを防ぎます。

ズームのガバナンスは抽象的な倍率ではなくパーセントのラダーです。`minZoomPercent`（50）、`maxZoomPercent`（200）、`zoomStepPercent`（5）が段で、`fitCap`（1）は自動フィットの上限です。

入口は 2 つあり、それらは異なります。**単体**では、ホストがこのコンポーネントをマウントし、すべてのプロップを所有します。**マークダウンの中**では、[MarkdownRenderer](./markdown-renderer.md) が空の言語タグ ` ` の直後に `mermaid ` を置いた各フェンスに対して `minimap: false` と `interactive: true` でこれをマウントし（レポートの文脈は、概要がノイズになる狭い読み取りペインです）、再パースがバイト単位で同一のフェンスに出会うとマウント済みの図を*再利用*します。そのため本文をストリーミングしても、成長する段落の上にあるすべての図が再レイアウトされることはありません。

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px" };
const source = "stateDiagram-v2\n  [*] --> Idle\n  Idle --> Running\n  Running --> [*]";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram
      source={source}
      minimap
      minimapCollapsible
      minZoomPercent={75}
      maxZoomPercent={150}
      zoomStepPercent={25}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `source` | `String` | — | ✓ |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `true` | — |
| `minimapFitReserve` | `Number` | `MERMAID_DEFAULT_MINIMAP_FIT_RESERVE` | — |
| `interactive` | `Boolean` | `true` | — |
| `grid` | `Boolean` | `false` | — |
| `height` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `"auto"` | — |
| `maxHeight` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | `MERMAID_DEFAULT_MAX_HEIGHT` | — |
| `minZoomPercent` | `Number` | `MERMAID_DEFAULT_MIN_ZOOM_PERCENT` | — |
| `maxZoomPercent` | `Number` | `MERMAID_DEFAULT_MAX_ZOOM_PERCENT` | — |
| `zoomStepPercent` | `Number` | `MERMAID_DEFAULT_ZOOM_STEP_PERCENT` | — |
| `fitCap` | `Number` | `1` | — |
| `framed` | `Boolean` | `true` | — |

<!-- api:end -->

## アクセシビリティ

- 描画された図は `role="img"` で、図の種類とその最初の非コメントのソース行からアクセシブル名が作られます（`mermaid graph diagram: graph TD`）。スクリーンリーダーのユーザーはその絵に同一性を得られ、コードブロックがラベルの山として通知されることもありません。
- 読み込み状態は「Loading mermaid diagram」と名付けられた `role="status"` でスピナーを含むので、待ちが空の箱として現れるのではなく通知されます。
- フォールバックは `role="note"` で、ソースを `<pre><code>` に保持します。コードとして通知され、完全に読めるままです。パースの失敗は何もない状態ではなくテキストに劣化します。
- キャンバスはポインタの道具です。パンとズームはドラッグとホイールのジェスチャーでキーボードの等価物はなく、ミニマップが提供するズームのコントロールは名前（「Zoom in」「Zoom out」「Reset view」）を持つ本物のボタンです。ポインタを使えない読者も、ボードの DOM ラベル層を通じてノードのラベルにテキストとして到達できます。
- マークダウンの本文の中では、図はレンダリングされた HTML の中の独自のサブアプリケーションとしてマウントされるので、そのラベルは他の内容と同じようにページのアクセシビリティツリーに参加します。レンダラー自身のリンクと図のノードは別々の起動経路です。

## 関連コンポーネント

- [MarkdownRenderer](./markdown-renderer.md) — mermaid のフェンスに対してこのコンポーネントをマウントするレンダラーで、ホストが一度だけ行うエンジン登録を記述するページです。
