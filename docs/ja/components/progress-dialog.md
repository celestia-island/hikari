---
title: ProgressDialog プログレスダイアログ
icon: loader-circle
component:
  layer: layer2
  group: dialogs
  order: 50
  vue: HkProgressDialog
  rust: ProgressDialog
---

# ProgressDialog

`HkProgressDialog` は**シングルトン**のタスクウィンドウです。1 つのグローバルな面で、プロップではなくサービス呼び出しで開きます。タイトル、確定値を示すバーか不確定のスピナーのいずれか、そしてスクロールするログの末尾を表示します。[HkModal](./modal.md) の上に `closable: false` で描画されるので、ユーザーが途中で Escape を押して閉じられるジョブにはならない形です。

- 長時間の操作がパーセントだけでなく言葉でも進捗を報告するときに使います。インポート、ビルド、マイグレーション、一括アップロードなどです。
- アプリケーションに 1 つしかありません。そこが要点です。呼び出し側はコンポーネントを描画せず、`showProgressDialog({ title })` を呼んで、行や値を流し込むためのハンドルを受け取ります。2 つのジョブが同時に走ると同じ面を取り合うので、直列に並べるか、2 つ目には独自の本文を与えてください。
- 小さなインライン表示には、バーそのもの [ProgressBar](./progress-bar.md) か [Spinner](./spinner.md) を使ってください。ユーザーが*閉じられる*モーダルが必要なら [Modal](./modal.md) です。

## インポート

```tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog, useProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";
```

```rust
use hikari_components::*;          // ProgressDialog, use_progress_dialog, show_progress_dialog,
                                   // ProgressDialogHandle, ProgressDialogState, MAX_LOG_LINES
use hikari_components::prelude::*; // rsx!, VNode
```

2 つの実装は同じようにはエクスポートされておらず、このページを頼りにコードを書く前に知っておくべき最大の点です。

- **Vue** は面のコンポーネント（`HkProgressDialog`）をパッケージのバレルからエクスポートしますが、サービス（`showProgressDialog`、`useProgressDialog`、`ProgressDialogHandle` 型）は `@celestia-island/hikari` から**再エクスポートされません**。上記のインポートのように、パッケージの `./composables/*` サブパスを通じてのみ届きます。
- **Rust** はコンポーネント（`ProgressDialog`）とサービス一式（`show_progress_dialog`、`use_progress_dialog`、`ProgressDialogHandle`、`ProgressDialogState`、`MAX_LOG_LINES`）をクレートのルートからエクスポートするので、通常の glob がすべてを拾います。

Rust の `ProgressDialog` は、このファミリーの「どのプロップも省略できる」という規則の例外です。**プロップをまったく取りません。** 描画するものすべてはシングルトンのストアから来るので、引数を渡して開いたウィンドウを描くことは Rust のフェンスではできません。下の例は先にストアを開く必要があります。

1 つのストア、3 つの動詞

`showProgressDialog({ title })`（Rust では `show_progress_dialog(title)`）はストアを作るか**リセット**し（タイトルを設定、ログを空に、`value` を `null` に、`max` を `100` に戻し、`open` を true に）、ハンドルを返します。ハンドルはどちら側でもちょうど 3 つの動詞を持ちます。

- `log(line)` は 1 行を追記します。200 行を超えると先頭が切り捨てられるので（Vue の `MAX_LOG_LINES`、Rust の公開 `MAX_LOG_LINES`）、饒舌なジョブが DOM を無限に膨らませることはありません。
- `setProgress(done, total?)` は値を設定し、合計が与えられたときは分母も設定します。合計がない場合は以前の `max` が保たれ、これはどちら側でも同じ規則です。
- `close()` は `open` を偽に切り替えます。

**`showProgressDialog` の呼び出しはタイトルだけではなくストア全体をリセットします。** ログは空になり、進捗は不確定状態に戻ります。そのため、以前の行を保ちたい 2 段階のジョブは、2 つ目を開くのではなく最初のハンドルを再利用する必要があります。ストアはアプリケーションに 1 つなので、ジョブの途中で 2 人目の呼び出し元が開くと、1 人目のウィンドウを黙って引き継ぎます。

`value` が `null` のあいだ本文は中央寄せのスピナーを表示し、`setProgress` が一度でも実行されるとパーセントのラベル付きの小さなプログレスバーを表示します。インジケーターの下のログは `.s-progress-dialog-log` という等幅フォントのペインに置かれ、少なくとも 1 行あるときにだけ描画されます。

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

// The service is a module singleton: opening it here paints the surface on
// this very card, which keeps the preview self-contained.
const handle = showProgressDialog({ title: "Importing records" });
handle.log("Reading people.csv");
handle.log("12 columns detected");
handle.setProgress(42, 120);

export default () => <HkProgressDialog />;
```

```hikari rust
// The store is a thread-local singleton: `show_progress_dialog` resets it and
// returns the handle the fence below reads its state from.
let handle = show_progress_dialog("Importing records");
handle.log("Reading people.csv");
handle.log("12 columns detected");
handle.set_progress(42.0, Some(120.0));
rsx! {
    ProgressDialog {}
}
```

どちらのカードも同じウィンドウを示しています。タイトル、ラベル付きの 42/120 のバー、2 行のログです。渡すべきプロップはありません。面はシングルトンを読むので、先に状態を仕込んでおく必要があります。

ログ、スクロール、2 つの形式

ログのペインは**独立したスクロール領域ではありません**。モーダルの本文のスクローラーの中で上限なしに伸び、それがウィンドウ唯一のスクロールバーになります（2026-09-08 の監査で、ペインが持っていた入れ子のレールは取り除かれました）。Vue は行が届くたびにそのウィンドウを一番下までスクロールして最新行を見せ続けます。この追従のウォッチャーは DOM の計測を必要とするため、Rust のミラーはそれを省いています。ログは単に伸び、スクロールはホストの仕事です。

`close()` がウィンドウを消す唯一の方法です。モーダルは `closable: false` で描画され、コンポーネントの `update:modelValue` ハンドラーは意図的に何もしないからです。これには呼び出し側が計画に入れておくべき結果が 1 つあります。**✕ はまったく描画されず、Escape もオーバーレイの押下もウィンドウを閉じません。** ジョブがハングする可能性があるなら、ユーザーに別の出口を与えてください。周囲のページに取り消しボタンを置く、`close()` を呼ぶウォッチドッグを用意する、などです。

**[D]** `use_progress_dialog()`（Rust）/ `useProgressDialog()`（Vue）はいずれもコピーではなく生のストアを返します（Rust では `Signal<ProgressDialogState>`）。呼び出しのたびに同じハンドルのクローンが返るので、それを読む 2 つのコンポーネントは同じ状態を見ます。Vue ではストアが `reactive` オブジェクトなので、`state.logs` を読むコンポーネントは行が届くたびに再描画されます。Rust では読み取りは `ProgressDialog` が描画された時点のスナップショットで、ホストはシグナルの変化で再描画します。

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog, useProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

const handle = showProgressDialog({ title: "Rebuilding index" });
handle.log("Scanning 1 of 4 shards");

// Reading the store directly is the escape hatch for a page that wants to
// render its own status line beside the window.
const state = useProgressDialog();

export default () => (
  <div>
    <HkProgressDialog />
    <p>{`Open: ${String(state.open)} — ${state.logs.length} line(s) buffered`}</p>
  </div>
);
```

```hikari rust
let handle = show_progress_dialog("Rebuilding index");
handle.log("Scanning 1 of 4 shards");
// No `set_progress` call: `value` stays `None`, so the surface draws the
// indeterminate spinner instead of the bar.
let state = use_progress_dialog();
let buffered = state.read().logs.len();
rsx! {
    div { style: "display:grid;gap:8px",
        ProgressDialog {}
        p { {format!("{buffered} line(s) buffered")} }
    }
}
```

不確定の分岐です。`setProgress` を呼ばなければ、ウィンドウはスピナーとログを表示します。パーセントを報告できないジョブにはこれが正しい形です。

Vue 専用のものと、ミラーが省いているもの

- **タイトル、幅、閉じられるかどうか。** どちらの形式も同じ飾りに固定されます。`closable: false` と幅 `30rem` です。どちらも設定できないので、長いタイトルのジョブはウィンドウを広げるのではなく切り詰められます。
- **追従。** Vue は追記のたびにウィンドウを最新行までスクロールします。Rust のミラーには計測のパスがないので、ログは単に伸び、スクロールはホストが行います。
- **実行時登録。** Vue のサービスは初回使用時にランタイムレジストリ（`readHkRuntime("progressDialog")`）へ自分を登録するので、ライブのダイアログツリーを検査できます。Rust のストアには対応するものがありません。
- **`afterLeave` なし、戻るガードなし。** 面はどちら側でも leave イベントを公開していません。Vue のモーダルは戻るジェスチャー用に履歴エントリを積むはずですが、そのガードは `closable` で条件付けられており、ここでは `false` なので、ウィンドウが戻る操作を消費することはありません。Rust の枠にはどちらもありません。

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

const handle = showProgressDialog({ title: "Exporting archive" });
handle.setProgress(0, 3);
handle.log("Packing documents");
handle.log("Packing images");

export default () => <HkProgressDialog />;
```

```hikari rust
let handle = show_progress_dialog("Exporting archive");
handle.set_progress(0.0, Some(3.0));
handle.log("Packing documents");
handle.log("Packing images");
rsx! {
    ProgressDialog {}
}
```

ステップ数しか持たないジョブでは、`setProgress(0, 3)` が分母をあらかじめ確定させます。そのため、合計なしで後から呼ぶ `setProgress(n)` はバーを 3 分割のまま保ち、塗りだけを動かします。

<!-- api:start -->
## API

### Vue

### Rust

**プロップ** — `ProgressDialog`

<!-- api:end -->

上の 2 つの表が空なのは意図的です。どちらの形式もここではプロップなしとして扱われ、生成される
ブロックは見出しだけを印字することでそれを示しています。**`ProgressDialog` はプロップをまったく宣言しておらず**——空の
構造体ですらなく——Vue の面も何も宣言していません。この 2 つのコンポーネントの契約のすべては、
シングルトンのサービスとそのハンドル（「1 つのストア、3 つの動詞」で説明）にあります。閉じる側の
`setProgress` / `close` の挙動だけが、この 2 つのコンポーネントが持つ唯一の API です。

## アクセシビリティ

- ウィンドウはモーダルの `role="dialog"` と `aria-modal="true"` を持ち、**名前もあります**。ストアのタイトルは枠の `aria-label` にも表示中の見出しにも届くので、描画結果には `aria-label="<title>"` が入ります（ビルド済みのスナップショットで確認済み）。タイトルが唯一の名前で、より多くの文脈が必要なジョブはログの行に置くべきです。
- ここにはライブリージョンはありません。`log()` も `setProgress()` も支援技術に何も通知しないので、目の見えないユーザーはダイアログの中を移動して初めて進捗を知ります。読み上げによる進捗が必要なページは、ハンドルの状態を独自の `aria-live="polite"` のステータス行にミラーしてください。ストアはまさにそのために読めます。
- **閉じる手段はありません**。✕ も Escape もオーバーレイの押下もありません。終わらねばならないジョブには正しい挙動ですが、逃げ道は呼び出し側が持つという意味です。プログレスウィンドウには常に取り消しの経路を添えてください（周囲のページのボタン、`close()` を呼ぶタイムアウト）。そうしないと、ハングしたジョブはユーザーに離れられないウィンドウを残します。
- ログのペインは等幅で素朴です。各項目はロールも独自のスタイルもない裸の `<li>` なので、「失敗」や「スキップ」と書かれた行はダイアログの中の普通のテキストとして読まれます。ユーザーが*見つける*のではなく*告げられる*べきものは、色や末尾内の位置ではなく、下のステータス行を通してください。
- Rust の面はプロップを取らず、ストアが閉じているあいだは何も描画しません。アプリのルートに一度マウントして `show_progress_dialog` だけで動かすホストは、Vue の契約に正確に一致します。

## 関連コンポーネント

- [Modal](./modal.md) — このウィンドウが乗る枠で、ユーザーが閉じられなければならない場合の選択肢です。
- [ProgressBar](./progress-bar.md) — このウィンドウの中のトラックであり、それより小さいすべてのもののインライン表示です。
- [Spinner](./spinner.md) — ジョブが最初の計測の前に示す不確定状態です。
- [ConfirmDialog](./confirm-dialog.md) — こうしたジョブをたいてい*開始*する決定です。
- [Toast](./toast.md) — ユーザーが別の場所にいる間に終わったジョブの短命な通知です。
