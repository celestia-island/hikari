---
title: トースト
icon: bell
component:
  layer: layer2
  group: popovers
  order: 180
  vue: HkToast
  rust: Toast
  rust_parts: [ToastItemView]
---

# Toast

`HkToast` は一時的な隅のスタックを描画します。固定された右上端の列に**種類**ごとに 1 枚のカードがあり、各カードは 1 つのメッセージ（入れ替えが終わった最新のもの）、種類ごとの字形、任意の「N msgs」カウンター、任意のインラインアクションボタン、任意のコピーボタン、閉じる ✕ を示します。これはストア `useToast()` / `use_toast()` のレンダラーです。何が積まれるかはストアが決め、カードはそれを描くだけです。

- ページが何かを伝えて仕事を続ける必要があるときに使います。「Saved」「Upload failed」などです。カードを手でマウントするのではなくストア（`toast.success("…")`）を通じて押し込んでください。種類ごとの枠、長さ、メッセージの上限、タイマーはストアが所有します。
- フローが続く前に**答えなければならない**問いかけは [BlockingToast](./blocking-toast.md) です。自動で消えることはありません。
- 条件の脇のクロームバーに住むステータスのチップ（実行中の読み込み、上流の障害）は [PersistentToast](./persistent-toast.md)、あふれるものがあるそれらの行は [PersistentToastGroup](./persistent-toast-group.md) です。

## インポート

```tsx
import { HToast, useToast } from "@celestia-island/hikari";
import type { ToastAction, ToastItem, ToastMessage, ToastType } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Toast, ToastItemView, use_toast, ToastStore, ToastType,
                                   // ToastSlot, ToastMessage, ToastAction, ToastOptions,
                                   // toast_count_label, toast_auto_dismiss_ms
use hikari_components::prelude::*; // ToastProps, ToastItemViewProps, rsx!, VNode, Callback, Signal
```

Vue のコンポーネントは **`HToast`** としてエクスポートされています。`HkToast`（および `HkToastItem`）はルートのバレルにないので、`import { HkToast } from "@celestia-island/hikari"` は解決に失敗します。`HToast` を使ってください。そのプロップは `teleport` で、既定は `true` です。Rust の形は `Toast(ToastProps { … })` です。

## 種類ごとに 1 つの枠と、メッセージの落ち方

押し込みは**種類**ごとに集約されます。`error`、`success`、`warning`、`info`、`loading` で、それぞれ最大 1 つの枠を最初に押し込まれた順に持ちます。同じ種類のさらなる押し込みはその枠のメッセージリストに追加され、`MAX_TOASTS_PER_SLOT`（5）までで、それを超えると**最も古いメッセージが落ちます**。同じテキストが続けて 2 回押し込まれると**重複**です。追加するのではなく前の項目を置き換え、その id を再利用し、消える時計をリセットします。`count > 1` のときカードは「N msgs」のカウンターを示しつつ、本体はいまだに一度に 1 つのメッセージ、つまり入れ替えの窓が閉じてから（下を参照）の最新のものを示します。

```hikari tsx
import { ref, onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

const toast = useToast();
const mounted = ref(false);

onMounted(() => {
  mounted.value = true;
  toast.success("Config saved");
  toast.show("Export queued", { type: "info" });
  toast.error("Upload failed");
});

export default () => (
  <div>
    <HToast />
    <p>{`Slots: ${toast.toasts.length}`}</p>
  </div>
);
```

```hikari rust
fn ignore_copy(_text: String) {}

rsx! {
    div {
        Toast { on_copy: Some(Callback::new(ignore_copy)) }
    }
}
```

TSX のカードはマウント時に 3 つの枠を仕込みます。緑の success、青の info、赤の error で、それぞれ独自の字形と独自の時計を持ちます。Rust のカードは**静止画**です。何も押し込まれないので、スタックは空の列です。そちらのストア API は `use_toast()` で、`success`、`error`、`show`、`push`、`loading`、`remove`、`slots` を持つコピー可能な `ToastStore` のハンドルです。

## アクションボタン、コピーボタン、閉じる ✕

インラインのアクション（`action.label` + `action.onClick`、今は削除後の「Undo」）は**最新の押し込みが所有**します。押し込みのたびにそれが設定されるか消されるので、素のメッセージは共有の枠からボタンを取り除きます。アクションはワンショットで、カードが**先に**消え、ハンドラーは**その後に**走ります。例外を投げるハンドラーが消えたトーストを画面に残すことはできません。`copyable` は単調な引き上げで（明示的な `true` は枠全体でそれを有効にし、決して無効に戻りません）、`error` / `warning` にだけ既定で `true` です。コピーのペイロードは積まれたすべてのメッセージを空行で結んだものです。✕ は常に枠を取り除きます。

Rust のホストはクリップボードの受け口を自分で供給します。`Toast { on_copy }` はその結合されたテキストを受け取る `Callback<String>` で、クレートがクリップボードの操作を公開していないからです。`ToastItemView` の内側でも同じ継ぎ目は `on_copy` です。

```hikari rust
rsx! {
    div {
        ToastItemView {
            slot: ToastSlot {
                id: 1,
                toast_type: ToastType::Error,
                messages: vec![
                    ToastMessage { id: 1, text: "Upload failed: 503 from storage".to_string() },
                    ToastMessage { id: 2, text: "Upload failed: 504 from storage".to_string() },
                ],
                duration: Some(30000),
                copyable: true,
                action: Some(ToastAction {
                    label: "Retry".to_string(),
                    on_click: None,
                }),
            },
            displayed: Some(ToastMessage {
                id: 2,
                text: "Upload failed: 504 from storage".to_string(),
            }),
        }
    }
}
```

```hikari tsx
import { onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

export default () => {
  const toast = useToast();
  onMounted(() => {
    toast.show("Upload failed: 503 from storage", {
      type: "error",
      copyable: true,
      action: { label: "Retry", onClick: () => {} },
    });
    toast.show("Upload failed: 504 from storage", { type: "error", copyable: true });
  });
  return <HToast />;
};
```

1 つの枠、2 つのメッセージ、最新のものが表示され、カウンターは「2 msgs」と読みます。カードはインラインのアクション、コピーボタン、✕ を運び、1 つの行に 3 つのコントロールです。Vue のカードは生きています。✕ は toast ストア（ドキュメントページが共有するモジュールレベルの単一インスタンス）からその 1 件を取り除き、コピーボタンはクリップボードに書き込み、Retry は何もしないコールバックを実行します。Rust のカードは静止フレームで、そのコントロールは動きません。

## タイミング、ローテーション、Rust の差

各種類に既定の長さがあります。`error` / `warning` は 30 秒、`success` / `info` は 3 秒、`loading` はなし（`0`）です。呼び出しごとの `duration` がそれを上書きし、`0` は「✕ を待つ」を意味します。時計は枠への押し込みのたびに**リセットされます**。複数のメッセージが積まれると、本体は最新のものへ out-in で入れ替わります（約 150 ms の窓です）。スナップショットで見るカードはそのローテーションの 1 フレームにすぎず、アニメーションではありません。

> **ソースで宣言されている Rust の差。** ストアはすべての `Toast` ホストで共有されるスレッドローカルなので、マウントされた 2 つのホストは同じスタックを描画します。スタイルシートの `hk-toast-enter/leave/move` のトランジションクラスと退出時の形状の固定は再現されず（取り除かれた枠は次の描画では消えています）、コンテナはその場に描画され（`position: fixed` が仕事をします）、オーバーレイルートの積み重ねの囲いを失います。`error` は `MdiIcon::Alert` を、`success` は `MdiIcon::Check` を使います。これらの名前が描くのは lucide の `circle-alert` と `check` で、Vue が使う `XCircle` / `CheckCircle` の双子ではありません。

> **数値リテラル。** 例は長さを桁区切りなし（`Some(30000)`）で書き、型の既定値の読み方（`error` / `warning` は 30 秒、`success` / `info` は 3 秒）に合わせています。それはスタイルであり制限ではありません。`Some(30_000)` のような区切りのあるリテラルも普通の Rust で、問題なくビルドできます。

> **Rust の欠落。** Rust では `Toast` / `ToastItemView` がアイコンのプロップを取らず、`ToastItemViewProps` は `slot`、`displayed`、`on_remove`、`on_copy` です。`rsx!` のブロックの中で `icon: …` を渡すと `error[E0560]: struct 'hikari_components::ToastItemViewProps' has no field named 'icon'` で失敗します。`Toast` 自体の描画はビルドできます。スレッドローカルのストアのコンテナをマウントし、ストアがすでに持っているものを出力します（`Toast {}` は空の `div.hk-toast-container` を描画します）。これはまだ何も押し込んでいないホストの正直なスナップショットです。

```hikari tsx
import { ref, onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

const toast = useToast();
const mounted = ref(false);

onMounted(() => {
  mounted.value = true;
  toast.show("Preparing export", { type: "info", action: { label: "Undo", onClick: () => toast.show("Export cancelled") } });
});

export default () => (
  <div>
    <HToast teleport={false} />
    <p>{`Slots: ${toast.toasts.length}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div {
        ToastItemView {
            slot: ToastSlot {
                id: 2,
                toast_type: ToastType::Warning,
                messages: vec![ToastMessage {
                    id: 3,
                    text: "Disk is 91% full".to_string(),
                }],
                duration: Some(30000),
                copyable: true,
                action: None,
            },
            displayed: Some(ToastMessage {
                id: 3,
                text: "Disk is 91% full".to_string(),
            }),
        }
    }
}
```

TSX のカードはスタックを `teleport: false` でマウントします。これは自分の積み重ねのコンテキストを持つホストのシェル向けの形で、テレポートされた帯はシェル自身の背景に塗りつぶされてしまいます。Rust のカードは単一メッセージの形で、warning 1 つ、コピーボタン、カウンターなし、アクションなしです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `teleport` | `Boolean` | `true` | — |

### Rust

**プロップ** — `Toast`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `on_copy` | `Option<Callback<String>>` | `None` | Copy sink for the per-item copy button: receives the slot's messages joined by a blank line (Vue: the item's own `useClipboard()`). |
| `class` | `String` | `""` | — |


**プロップ** — `ToastItemView`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `slot` | `ToastSlot` | `Default::default()` | The aggregated slot (Vue: the item's `toast` prop). |
| `displayed` | `Option<ToastMessage>` | `None` | The message the rotation gate displays (Vue: `displayedMessage`); `None` renders empty text. |
| `on_remove` | `Option<Callback<u64>>` | `None` | Fired with the slot id when the ✕ or the inline action dismisses it (Vue: the `remove` emit). |
| `on_copy` | `Option<Callback<String>>` | `None` | Fired with the joined text when the copy button is clicked. |

<!-- api:end -->

## アクセシビリティ

- 各カードは独自のライブリージョンです。`error` は `role="alert"` + `aria-live="assertive"`、それ以外のすべての種類は `role="status"` + `aria-live="polite"` です。したがってエラーはスクリーンリーダーを中断し、他のものはそれが話していることの後ろに並びます。
- カウンター（「2 msgs」）はライブリージョンの内側の素のテキストなので、隣に並ぶメッセージとともにアナウンスされ、別の更新としてではありません。
- コピーと閉じるのコントロールは本物のボタンで、アクセシブル名は i18n の文字列 `hikari::toast.copy` / `hikari::toast.close`（ホバーのヒントには `title`）から来ます。インラインのアクションの見えているラベル**が**その名前です。Vue は意図的に `title` を加えないので、ツールチップがボタンを繰り返すことはありません。
- メッセージのスパンは 3 行にクランプされたメッセージの唯一のホバー手段として、`title` に全文を運びます。
- スタックはランドマークのロールを持たない固定の列で、カードごとのボタン以外にフォーカスできるものはありません。トーストは決してフォーカスを取らないので、キーボードの利用者がそのボタンに到達するには隅へ Tab で入るしかありません。

## 関連コンポーネント

- [BlockingToast](./blocking-toast.md) — 答えを待つトースト形の問いかけです。
- [PersistentToast](./persistent-toast.md) — 条件が成り立つ間ずっと残るクロームバーのチップです。
- [PersistentToastGroup](./persistent-toast-group.md) — そうしたチップの行で、「+N」のあふれを伴います。
- [IconButton](./icon-button.md) — カードが乗るコピー / 閉じるの座席です。
