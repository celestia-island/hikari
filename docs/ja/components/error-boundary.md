---
title: エラーバウンダリ
icon: shield-alert
component:
  layer: layer3
  group: status-feedback
  order: 80
  vue: HkErrorBoundary
  rust: ErrorBoundary
---

# ErrorBoundary

`HkErrorBoundary` はインラインのクラッシュガードです。サブツリーを包み、描画中やライフサイクルフックで子孫が投げたものを捕まえ、エラーがさらに伝播するのを止め、そのサブツリーを共有のエラー着地点（全画面の乗っ取りが使うのと同じカードの `inline` 版）に差し替えます。トーンのアイコン、チップとしてのエラー名、メッセージ、固定高さの詳細ペインに入った生の name / message / stack、そして再試行ボタンを持ちます。

`ErrorBoundary` は Rust のミラーです。ただし捕まえる側では **ありません**。Rust の形式は制御されたエラースロットです。フレームワークにエラー捕捉のフックがないからです。

- 独立に失敗しうるサブツリー（設定ペイン、データパネル、サードパーティのウィジェット）の周りに置きます。1 つのクラッシュがページではなく 1 つの領域の犠牲で済むからです。
- ページ全体には、ページレベルの兄弟である [ErrorLanding](./error-landing.md) の `page` 版があります。何も捕捉しなかったエラーには `createErrorReporting` をマウントし、[ErrorReportingOverlay](./error-reporting-overlay.md) に引き継がせてください。
- バウンダリは着地点を描画し、特注のフォールバックは描画しません。ファミリーの見た目は 1 つのデザインであり、別のカードが欲しいホストは `fallback` を渡します。

## インポート

```tsx
import { HkErrorBoundary } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{BoundaryError, error_boundary_capture};
```

Rust のインポートが意図的に長いのはそのためです。`ErrorBoundary` は `theme/error_boundary.rs` で宣言され、クレートルート自身の `pub use theme::{ … }` の再エクスポートはテーマの **API**（`ThemeProvider`、パレット、レジストリ）を並べていてこのコンポーネントを含まないので、`use hikari_components::*` も素の `ErrorBoundary { … }` もこれを引き込みません。2 つの綴りをゲートに対して試すと、どちらも失敗します。

- 例のラッパーの glob に対する素の `ErrorBoundary { … }` — `error[E0425]: cannot find function, tuple struct or tuple variant `ErrorBoundary` in this scope`。
- `rsx! { hikari_components::theme::ErrorBoundary { … } }` — コンポーネント名のところで `error: unexpected token`（`rsx!` のコンポーネントブロックは識別子を受け取り、パスは受け取りません）。

`rsx!` の前にブロックレベルの `use hikari_components::theme::ErrorBoundary;` を置くのがうまくいくやり方で、このページのすべてのフェンスがそうしています。関数はプロップ構造体を取るので、フェンスは `ErrorBoundaryProps` も名指します。プレリュードにあり、例ではラッパーの glob が何であってもフェンスが同じに読めるよう、関数と並べてインポートします。

コンポーネントタグとは違い、ミラーはプロップ構造体を引数に取るので、このページの Rust のフェンスはどれも `{ErrorBoundary(ErrorBoundaryProps { … })}` という子の式として描画し、`ErrorBoundary { … }` ブロックにはしません。波括弧の式の形もコンパイルしてカードを描画します（ゲートに対して検証済みで、`status_bar.rs` と `admin_table_page.rs` がツリー内で使っているのと同じ形です）。

## 捕捉のモデル — Vue は捕まえ、Rust は受け取る

Vue ではバウンダリが捕捉を所有します。`onErrorCaptured` が子孫の描画エラーを横取りし、`[ErrorBoundary:<name>]` でログし、ローカルの ref に保持して `false` を返して伝播を止めます。ref が null でないあいだコンポーネントはスロットの代わりにフォールバック（または組み込みの着地点）を描画し、`retry()` が ref をクリアするとスロットが再び描画されます。

`[D]` Rust の形式はバウンダリを **制御されたエラースロット** に変えます。ホストが捕捉し、文字列化し、`error` を通して注入するのであり、`error: None` は children をそのまま描画します（Vue の「エラーを捕捉していない」分岐とまったく等価です）。`on_retry` が再試行の動詞です。Vue の `retry()` はローカルの ref をクリアしましたが、ここではコールバックが発火したときにホストが `error` を `None` に戻します。`console.error` の足跡もホスト側にあります。ミラーは描画するだけで、ログしません。

`BoundaryError { name, message, stack }` が捕捉された形で、`error_boundary_capture(name, message, stack)` が Vue の正規化です。空の `name` は `"Error"` になります。`Error` でないものを投げたときに届くのがそれです。

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";

const Boom = () => {
  throw new Error("The settings pane could not load its schema.");
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkErrorBoundary name="settings" errorTitle="Settings unavailable">
      <Boom />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{error_boundary_capture, ErrorBoundaryProps};
let err = error_boundary_capture("Error", "The settings pane could not load its schema.", "");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "settings".to_string(),
            error: Some(err),
            error_title: "Settings unavailable".to_string(),
            ..Default::default()
        })}
    }
}
```

TSX のカードは描画中に投げ、バウンダリに捕まってインラインの着地点を表示します。Rust のカードはホストが提供したエラーから同じカードを表示します。両者の違いはこれで全部、1 枚の絵で表れます。

## フォールバックの中身

`fallback` プロップがないとき、組み込みの着地点は `inline` モードの [ErrorLanding](./error-landing.md) で、次のように渡されます。

- `title` — `errorTitle`、または翻訳済みの既定「Something went wrong」。
- `description` — エラーの `message`。
- `code` — エラーの `name`。トーンに合ったチップとして描画されます。
- `copyText` — 整形されたエラー（`Name: message`、スタックがあれば空行とともにそれ）、着地点の組み込みコピーアクションに渡されます（そのラベルは `copyErrorLabel` で上書きできます）。
- 詳細スロット — `{ name, message, stack?, boundary? }` の [JsonTree](./json-tree.md)。`boundary` はバウンダリが `"unknown"` 以外の名前を持つときだけ現れます。
- アクション行 — 1 つの `Retry` ボタン。そのラベルは `retryLabel` で上書きできます。

`[D]` 再試行ボタンのグリフは `MdiIcon::Loading` です。同梱の lucide `loader-circle` マークで、固定したリリースに `RefreshCw` はありません。また着地点のコピーアクションはこのランタイムにクリップボードを持ちません。`on_copy` を発火するだけで、書き込みとフィードバックの所有は Rust のホストです。

`fallback` はカード全体を置き換えます。Vue では `(formattedError, retry)` の関数です。再試行のクロージャが渡されるので、ホストのカードはバウンダリに触れずに再試行できます。`[D]` Rust では整形済みのエラーだけを取ります。`Option<Rc<dyn Fn(&str) -> Element>>` で、再試行の動詞は捕捉と同様にホストが所有します。

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";

const Boom = () => {
  throw new TypeError("rows.filter is not a function");
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkErrorBoundary
      name="member-list"
      retryLabel="Reload the list"
      copyErrorLabel="Copy the report"
      fallback={(formatted: string, retry: () => void) => (
        <div style={{ display: "grid", gap: "8px", padding: "12px", border: "1px solid #ccc", borderRadius: "8px" }}>
          <strong>The member list crashed.</strong>
          <code style={{ whiteSpace: "pre-wrap" }}>{formatted}</code>
          <button type="button" onClick={retry}>Try the list again</button>
        </div>
      )}
    >
      <Boom />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use std::rc::Rc;
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{
    error_boundary_capture, ErrorBoundaryProps, ErrorLanding, ErrorLandingProps, ErrorLandingVariant,
};
let err = error_boundary_capture("TypeError", "rows.filter is not a function", "");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "member-list".to_string(),
            error: Some(err),
            fallback: Some(Rc::new(|_formatted: &str| {
                ErrorLanding(ErrorLandingProps {
                    variant: ErrorLandingVariant::Inline,
                    title: "The member list crashed.".to_string(),
                    ..Default::default()
                })
            })),
            ..Default::default()
        })}
    }
}
```

2 つのフォールバックは意図的に形が異なります。Vue は整形済みのテキストと再試行のクロージャを受け取り、Rust はテキストを受け取って自分でカードを組み立てます。どちらもミラーの不具合ではありません。クロージャの型が意図的に違うのです。

## 健全性、復旧、詳細の記録

バウンダリが健全なあいだデフォルトスロットをそのまま描画します。ラッパーも、プレースホルダーも、余計な `div` も入れません。これは CSS にとって重要で、flex の親とその子のあいだに置かれたバウンダリは、失敗するまでレイアウトを何も変えません。

復旧はどちらの言語でも呼び出し側が所有しますが、仕組みは異なります。Vue では `retry()` は内部のもので、組み込みのボタンが直接呼びます。ホストの `fallback` はそれを第 2 引数として受け取ります。Rust ではコンポーネントの中の何もエラーを知らないので、組み込みの Retry ボタンは `on_retry` を呼ぶだけで、ホストが自分のシグナルをリセットしなければなりません。リアクティビティはホストのものです。`error: Some(…)` を描画し続けるバウンダリはカードを描画し続けます。

詳細の記録は純粋でテスト可能です。`name` と `message` は常に、`stack` は存在するときだけ、`boundary` は名前が `"unknown"` でないときだけ。最後の規則があるので、既定の名前は `"boundary": "unknown"` と書かずにキーごと省きます。

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";
import { ref } from "vue";

const failing = ref(true);

const Flaky = () => {
  if (failing.value) throw new Error("Transient failure");
  return <p>The pane rendered after a retry.</p>;
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { failing.value = !failing.value; }}>
      {failing.value ? "Break it again" : "Retry state"}
    </button>
    <HkErrorBoundary name="flaky-pane">
      <Flaky />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{error_boundary_capture, ErrorBoundaryProps};
let healthy = use_signal(|| false);
let retry = healthy.clone();
let err = error_boundary_capture("Error", "Transient failure", "at Flaky (pane.tsx:12:9)");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "flaky-pane".to_string(),
            error: if healthy.read() { None } else { Some(err) },
            on_retry: Some(event_handler(move |()| retry.set(true))),
            children: rsx! { p { "The pane rendered after a retry." } },
            ..Default::default()
        })}
    }
}
```

Rust のカードは健全な分岐を描画します（スナップショットは `healthy` を偽で生成しています）。これは Vue が `retry()` で ref をクリアしたあとに取る「スロットそのまま」の分岐と同じです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `name` | `String` | `"unknown"` | — |
| `fallback` | `Function as PropType<(err: string, retry: () => void) => VNode>` | `undefined` | — |
| `errorTitle` | `String` | `""` | — |
| `copyErrorLabel` | `String` | `""` | — |
| `retryLabel` | `String` | `""` | — |

### Rust

**プロップ** — `ErrorBoundary`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `name` | `String` | `"unknown".to_string()` | Boundary identity, reported as `boundary` in the details record (Vue default `"unknown"`, which omits the key). |
| `error` | `Option<BoundaryError>` | `None` | The host-captured error (see the header). |
| `error_title` | `String` | `String::new()` | Headline override for the built-in landing (Vue: `errorTitle`; empty falls back to the landing's own default title). |
| `copy_error_label` | `String` | `String::new()` | Wording override for the landing's built-in copy action (Vue: `copyErrorLabel`). |
| `retry_label` | `String` | `String::new()` | Retry button label override (Vue: `retryLabel`). |
| `fallback` | `Option<Rc<dyn Fn(&str) -> Element>>` | `None` | Host fallback renderer, fed the formatted error (Vue: `fallback(err, retry)` — the retry closure is host-owned here, see the header). |
| `children` | `Element` | `VNode::default()` | The guarded subtree (Vue: the default slot). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | The retry verb — the host clears `error` when it fires. |

<!-- api:end -->

## アクセシビリティ

- フォールバックはダイアログではなくコンテンツです。着地点の `inline` 版にはオーバーレイもフォーカストラップも `role="alert"` もありません。クラッシュをアナウンスするものは何もなく、スクリーンリーダーの利用者はその領域をもう一度読むことで発見します。アナウンスが必要なホストは、バウンダリを polite なライブ領域で包んでください。
- トーンのアイコンは装飾で（`aria-hidden`）、エラー名のチップはテキストとして描画されるので、技術的な名前は 1 回だけ読まれます。
- 詳細ペインのラベル（「Raw error details」）自体が `aria-hidden` で、中身のツリーが構造を与えます。ペインは固定高さでスクロールするので、長いスタックには到達できますが、ページではなくカードの中でスクロールする必要があります。
- Retry ボタンは本物のラベルを持つ普通のボタンで、メッセージのあとの読み上げ順で到達できます。失敗時に何もフォーカスされません。クラッシュはフォーカスをどこにも動かさないので、キーボード利用者は居た場所にとどまります。そこはもう存在しないコントロールかもしれません。
- Rust では `error` が `Some` のあいだサブツリー全体が単に存在しません。children は描画されず、隠されもしないので、クラッシュしたツリーの何もアクセシビリティツリーに残りません。
- 詳細の記録の `boundary` キーが、レポートにクラッシュの場所を語らせる唯一の手段です。既定の名前のままのバウンダリは、場所のまったくない記録を生みます。

## 関連コンポーネント

- [ErrorLanding](./error-landing.md) — バウンダリが描画するカードのインライン版。
- [ErrorReportingOverlay](./error-reporting-overlay.md) — 何も捕捉しなかったエラーのための、ビューポート全体を乗っ取る同じ着地点。
- [JsonTree](./json-tree.md) — 生の詳細ペインの中のビューアー。
