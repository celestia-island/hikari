---
title: 差分ビューアー
icon: file-diff
component:
  layer: layer3
  group: docs-code
  order: 520
  vue: HkDiffViewer
  rust: DiffViewer
---

# DiffViewer

`HkDiffViewer` は unified diff を**まとめられた折りたたみ可能なハンク**として描画します。diff をハンクに解析し、各ハンクを折りたためるカードとして描き、ハンク間の未変更領域を展開行に畳み込みます。そのおかげで変更は、色付けされた行の平坦な `<pre>` としてではなく、常にその周辺とともに見られます。

未変更の内容は diff の一部ではないので、Vue 側では展開は非同期です。`loadContext(start, count)`（1 始まり、新側の行番号）を渡すと、コンポーネントはホストが使う任意のトランスポート上で、隠された行をオンデマンドで取得します。渡さなければ展開行は静的な区切りとして描画されます。失敗はインラインで描画され、次のクリックで再試行されます。

コードサンプルは [MarkdownRenderer](./markdown-renderer.md) です。diff は変更であり、それを解析するのはこのコンポーネントだけです。
並べて表示するビューは Vue の機能ではありません。ミラーは Rust 側の拡張として `diff_split_rows` を出荷しており、削除の連続を、それを置き換える追加の連続と対にします。
両形式は同じパーサーのセマンティクスを共有するので（`parse_unified_diff` / `compute_gaps` は `diffParse.ts` の素直な移植です）、片方で解析できる diff はもう片方でも解析できます。

## インポート

```tsx
import { HkDiffViewer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DiffViewer, DiffLineKind, DiffContextLine
use hikari_components::prelude::*; // DiffViewerProps, rsx!, VNode
```

`HkDiffViewer` はこのモジュールに対するバレルのデフォルトエクスポートです。`DiffViewer` はクレートルートの通常の関数 `DiffViewer(DiffViewerProps { … })` で、`DiffViewerProps` はプレリュードに含まれ、行/行の形（`DiffLineKind`、`DiffContextLine`）はクレートルートの名前です。

## ハンク、間隙、生のフォールバック

diff のテキストは `parseUnifiedDiff` を通ります。ファイルヘッダーはスキップされ、ハンクヘッダー（`@@ -a,b +c,d @@` と任意のセクション）は解析され、本体の各行は文脈、追加（`+`）、削除（`-`）に分類されます。旧行番号と新行番号は独立に追跡され 1 始まりです。カウント 0 のハンクアンカーは通常の unified diff の規則に従い、CRLF は許容され、未知の行に当たったハンクは文書全体を失敗させるのではなくそこで終わります。

解析されたハンクから、`computeGaps` がそれらの間の**未変更領域**を導出します。`totalLines`（現在の、新側の行数）が末尾の領域が存在できるようにします。これがなければ末尾の領域はありません。各間隙は、その前に来るハンク、その近傍の先頭に固定されるか末尾に固定されるか、そして保持する行数を知っています。

入力から**ハンクがまったく得られない**場合も、コンポーネントは何も描画しませんということはしません。diff をそのまま保持する `pre.hk-diff-viewer__raw` に退化するので、解析できない貼り付けも空の箱ではなく読めるテキストになります。

```hikari tsx
import { HkDiffViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const diff = [
  "--- a/src/lib.rs",
  "+++ b/src/lib.rs",
  "@@ -1,3 +1,4 @@",
  " fn main() {",
  '-    println!("old");',
  '+    println!("new");',
  "+    let x = 1;",
  " }",
].join("\n");

export default () => (
  <div style={frame}>
    <HkDiffViewer diff={diff} totalLines={9} />
  </div>
);
```

```hikari rust
let diff = concat!(
    "diff --git a/src/lib.rs b/src/lib.rs\n",
    "--- a/src/lib.rs\n",
    "+++ b/src/lib.rs\n",
    "@@ -1,3 +1,4 @@\n",
    " fn main() {\n",
    "-    println!(\"old\");\n",
    "+    println!(\"new\");\n",
    "+    let x = 1;\n",
    " }\n",
);
rsx! {
    div { style: "width:520px",
        DiffViewer { diff: diff.to_string(), total_lines: Some(9) }
    }
}
```

両方のカードが同じハンクヘッド（`@@ -1,3 +1,4 @@` と `+2` / `−1` の統計）、同じ 5 行を 2 つのガターと `+` / `−` / 空白の符号付きで、そして同じ末尾の区切り `5 unchanged lines` を描画します。`total_lines` / `totalLines` が `9` で、ハンクがそのうち 4 行を覆うからです。末尾の区切りはここでは（展開ハンドラーが渡されていないので）**静的**な `div` で、これが正直なデフォルトです。

## 折りたたみ、展開、スクロールマップ

`contextChunk`（デフォルト 40）は、展開を 1 回クリックすると何行明かされるかです。Vue 側の間隙の状態機械は `idle` → `loading` → より多くの行が明かされる（あるいは `failed`。インラインで描画され、次のクリックで再試行になります）のいずれかです。ハンクヘッドはボタンで、押すとそのハンクの本体を折りたたむか展開します。ヘッドはハンク内で唯一のクロームであり、文書の範囲を一切運びません。

`scroll-map` が Vue 側で発行されるのは、diff がスクロールコンテナを正直に駆動できるようにするためです。マップの文書単位は**新側のファイル行**（削除された行は運びません。現在のファイルに存在しないからです）、DOM 単位は描画される行の実測ピクセルで、合計は**折りたたみ不変**です。したがって領域を展開すると、その範囲は区切りの段から本物の行へ移るだけで、文書は変わりません。これをスクロールコンテナの `mapSegments` に結び付けば、何が折りたたまれていてもスクロールバーはファイル全体の地図のままになります。

```hikari tsx
import { HkDiffViewer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const diff = [
  "@@ -1,2 +1,2 @@",
  "-const mode = \"demo\";",
  "+const mode = \"live\";",
  " export default mode;",
  "@@ -40,2 +40,2 @@",
  "-// legacy note",
  "+// current note",
  " export const done = true;",
].join("\n");

export default () => (
  <div style={frame}>
    <HkDiffViewer
      diff={diff}
      totalLines={80}
      contextChunk={20}
      loadContext={(start: number, count: number) => {
        void start;
        return Array.from({ length: count }, () => "");
      }}
    />
  </div>
);
```

```hikari rust
let diff = concat!(
    "@@ -1,2 +1,2 @@\n",
    "-const mode = \"demo\";\n",
    "+const mode = \"live\";\n",
    " export default mode;\n",
    "@@ -40,2 +40,2 @@\n",
    "-// legacy note\n",
    "+// current note\n",
    " export const done = true;\n",
);
rsx! {
    div { style: "width:560px",
        DiffViewer {
            diff: diff.to_string(),
            total_lines: Some(80),
            collapsed: Some(vec![1]),
            on_toggle_hunk: Some(event_handler(|_index: usize| {})),
            on_expand_gap: Some(event_handler(|_start: usize| {})),
        }
    }
}
```

描画された Rust のカードは 2 つのハンクと 2 つのインタラクティブな間隙区切り（2 つの間の `37 unchanged lines`と、2 つ目の後の `39 unchanged lines`。`total_lines: 80` があるので存在します）を帯びており、2 つのカードがやり取りの両半分を示します。Rust のカードは `collapsed: Some(vec![1])` を渡すので、**2 つ目のハンクは折りたたまれています**。描画されるのはヘッドだけで `aria-expanded="false"` で、1 つ目のハンクは本体を保ち `aria-expanded="true"` です。また `on_toggle_hunk` と `on_expand_gap` を配線しているので、間隙区切りが静的な div ではなく `data-state="idle"` を持つ本物の `button` になります。TSX のカードは非同期の半分を示します。`loadContext` が存在するので、同じ区切りが押し下げ可能になり、コンポーネントがオンデマンドで取得します。

**[D] 折りたたみ状態は Rust ではプロップ、Vue では `Set` で、取得はリストになります。** Vue は `collapsedHunks` を `ref<Set<number>>` に保ち、取得のライフサイクルを所有します（`loading` / `failed` 状態は往復に属します）。ミラーにはシグナル状態がないので、`collapsed: Option<Vec<usize>>` が折りたたみ状態（`None` = すべてのハンクが開）で、`on_toggle_hunk` が反転すべきインデックスを報告し、非同期フェッチャーと `contextChunk` は**制御された `revealed` リスト**に置き換わります。ホストが取得して行を `DiffContextLine { new_no, text }` として返し、ミラーは各間隙内の新側の行番号によって描画位置を決めます。したがって間隙の区切りが持つ状態は 2 つだけです。`idle`（インタラクティブで、`on_expand_gap` ハンドラーが存在します）と `static` です。`loading` と `failed` 状態は往復がなければ意味を持ちません。ホストが `revealed` の行ですでに覆った範囲を持つ間隙は区切りを失い、それらの行を普通の文脈行として描画します。

**[D] Rust にシンタックスハイライトはありません。** `language` は Vue 専用のプロップです。ミラーには文法エンジンがなくモデル化もしないので、行のテキストは素のテキストノードです（tairitsu によってエスケープされ、`innerHTML` は決して使われません）。Vue は共有の `useHighlight` インフラを通じて遅延ハイライトし、文法が届くと行を再着色します。メモは `(language, text)` をキーとし、wasm モジュールが到着したときに破棄されます。

**[D] Rust に `scroll-map` はありません。** この発行はスクロールコンテナのための*実測ピクセル*のマップであり、レイアウトエンジンなしでは測るものがありません。比例スクロールバーが必要な Rust ホストは、`total_lines` とハンクの範囲から自作します。

**[D] Rust に `annotations` はない。** 溝のバッジは、議論モデル（どの行にスレッドがあり、いくつあり、どれに注意が必要か）を持つ利用者のための対話的な手がかりです。ミラーは diff を描くだけで、参照すべきモデルを持ちません。必要な Rust ホストはミラーの外でバッジを組み合わせます。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `diff` | `String` | — | ✓ |
| `language` | `String` | `""` | — |
| `totalLines` | `Number` | `null` | — |
| `contextChunk` | `Number` | `40` | — |
| `loadContext` | `Function` | `null` | — |
| `annotations` | <code>Object as PropType&lt;Record&lt;string, DiffAnnotation&gt; &#124; null&gt;</code> | `null` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `scroll-map` | <code>OverlayScrollMapSegment[] &#124; null</code> |
| `line-click` | `DiffLineClick` |

### Rust

**プロップ** — `DiffViewer`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `diff` | `String` | `""` | Unified-diff text (file headers allowed; they are skipped). |
| `total_lines` | `Option<usize>` | `None` | Current (new-side) line count; enables the trailing collapsed region. |
| `collapsed` | `Option<Vec<usize>>` | `None` | Controlled collapsed hunk indexes (`None` = every hunk open). |
| `revealed` | `Vec<DiffContextLine>` | `[]` | Context lines the host has already revealed, grouped into a gap by their new-side line number. |
| `on_toggle_hunk` | `Option<EventHandler<usize>>` | `None` | A hunk head was clicked (its index). |
| `on_expand_gap` | `Option<EventHandler<usize>>` | `None` | A gap divider was clicked (the gap's new-side start). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- ハンクヘッドは `aria-expanded` を持つ `<button>` で、本体が開いている間は `"true"`、折りたたまれている間は `"false"` です。その内容は範囲のテキストと `+n` / `−n` の統計なので、アナウンスされる名前は `@@ -1,3 +1,4 @@ +2 −1` のように読まれます。折りたたみ状態は描かれるだけでなく、述べられるのです。
- シェブロンは状態に従い（開では下向き、折りたたみでは右向き）、装飾です。見えることに依存するものはありません。
- 行番号は素の `<span>` で、旧側に 1 つ、新側に 1 つ、側に番号のない行（削除には新しい行がない）には空のスパンが置かれます。それらは文書順にテキストとして読まれるので、スクリーンリーダーは削除行に対して `2`、*（空）*、`−`、`println!("old");` と聞きます。意味を担うのは符号のガターです。
- 間隙の区切りは、インタラクティブなときは `<button>`、静的なときは `<div>` です。ラベルが唯一のテキスト（`5 unchanged lines`）なので、操作可能な区切りはその件数をアナウンスするだけで、押すと何が起きるかは語りません。その区別が重要なら、周囲の文脈（「load more context」）をホスト側に保ってください。中のアイコンは装飾です。
- 解析できない入力のフォールバックは生の diff を含む `<pre>` で、ロールもインタラクティブ要素もなく、素のテキストとして完全に読めます。
- ハンクヘッド、インタラクティブな間隙区切り、そして各注記バッジはフォーカス可能です。行そのものは停留点ではないので、長いファイルでも行ごとではなく妥当な数の停留点になります。スクリーンリーダーは行番号と符号の間にバッジのラベルを聞きます。
- スクロールマップ（Vue）はデータチャネルであり、アクセシビリティ機能ではありません。目で見るユーザーにとってスクロールバーの正直さを高めますが、アクセシビリティツリーには何も足しません。

## 関連コンポーネント

