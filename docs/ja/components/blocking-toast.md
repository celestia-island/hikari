---
title: ブロッキングトースト
icon: octagon-alert
component:
  layer: layer2
  group: popovers
  order: 190
  vue: HkBlockingToast
  rust: BlockingToast
  rust_parts: [BlockingToastCard]
---

# BlockingToast

`HkBlockingToast` はトーストの形をした、フローを止める同意の問いかけを描画します。一時的なスタックが使うのと同じ固定の右上端の列に置かれる小さなカードで、色調の字形、任意の太字のタイトル、メッセージ、確認ボタン、キャンセルの ✕ を持ちます。自動で消えることは決してなく、フローは利用者の答えか、任意のタイムアウトを待ちます。これはゲート `useBlockingToast` / `use_blocking_toast` のレンダラーで、`BlockingToastCard` が 1 枚のカード（Vue では `HkBlockingToastCard`）であり、それを並べるホストとともに文書化しています。

- 答えが呼び出し元を止めるとき（「このデバイスを削除しますか?」「このグループの管理者にあなたの利用状況を見せますか?」）、中央のモーダルでは重すぎる場合に使います。
- 利用者が無視できるメッセージは [Toast](./toast.md)、しばらく成り立ち続ける条件は [PersistentToast](./persistent-toast.md) です。
- 問いかけは**積み重なります**。`showBlockingToast` の呼び出しはそれぞれ即座に自分のカードを描画し、独立して落ち着きます。2 つ目の問いかけが 1 つ目を待つことは決してありません。

## インポート

```tsx
import {
  HBlockingToast,
  useBlockingToast,
  showBlockingToast,
  resolveBlockingToast,
  clearBlockingToasts,
} from "@celestia-island/hikari";
import type { BlockingToastItem, BlockingToastOptions, BlockingToastVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BlockingToast, BlockingToastCard, BlockingToastItem,
                                   // BlockingToastOptions, BlockingToastVariant, BlockingToastOutcome,
                                   // BlockingToastStore, use_blocking_toast, show_blocking_toast,
                                   // resolve_blocking_toast, clear_blocking_toasts, blocking_toast_timeout_ms
use hikari_components::prelude::*; // BlockingToastProps, BlockingToastCardProps, rsx!, VNode, Callback
```

Vue のコンポーネントは **`HBlockingToast`** としてエクスポートされています（`HkBlockingToast` ではありません）。Rust の形はホスト用が `BlockingToast(BlockingToastProps { … })`、1 枚のカード用が `BlockingToastCard(BlockingToastCardProps { … })` です。

## 問いかける：Vue では promise、Rust ではコールバック

`showBlockingToast(message, options)` は Vue で `Promise<boolean>` を返します。確認で `true`、キャンセル**または**タイムアウトで `false` です。Rust のゲートには待つべきものが何もないので、結果はコールバックとして届きます。`BlockingToastOptions` の `on_confirm`、`on_cancel`、`on_timeout` です。そして Vue が 1 つにまとめる 2 つの結果は分けて保たれます。タイムアウトには通常別の文面が要るからです。Vue の形に戻すには、同じハンドラーを `on_cancel` と `on_timeout` に渡してください。`resolveBlockingToast(id, true)` は問いかけをプログラムで落ち着かせ、`clearBlockingToasts()` は保留中のすべての問いかけをキャンセルとして落ち着かせます。

ゲートはキューから描画するので、ホストはシェルのレベルで、トーストのホストの隣に**一度だけ**マウントしてください。すべてのカードが `role="alertdialog"` と `aria-label` = `title ?? message` を運びます。確認ボタンは danger のカードでは `danger`、他の 2 つでは `primary` で、常に small です。キャンセルはサイズ 24 の家のゴーストの ✕ で、そのアクセシブル名は解決されたキャンセルのラベルであり、ボタンの順序は**プライマリが先（左）、閉じるが後（右）**です。他の確認のサーフェスと同じ順序です。

```hikari tsx
import { ref } from "vue";
import { HBlockingToast, showBlockingToast } from "@celestia-island/hikari";

const answer = ref<string | null>(null);

async function removeDevice() {
  const confirmed = await showBlockingToast("Disconnect `laptop-14` from your account?", {
    title: "Remove device",
    confirmLabel: "Remove",
    cancelLabel: "Keep device",
    variant: "danger",
    timeoutMs: 30000,
  });
  answer.value = confirmed ? "removed" : "kept";
}

removeDevice();

export default () => (
  <div>
    <HBlockingToast />
    <p>{`Decision: ${answer.value ?? "pending"}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div {
        BlockingToastCard {
            item: BlockingToastItem {
                id: 4002,
                title: Some("Remove device".to_string()),
                message: "Disconnect `laptop-14` from your account?".to_string(),
                confirm_label: Some("Remove".to_string()),
                cancel_label: Some("Keep device".to_string()),
                variant: BlockingToastVariant::Danger,
                timeout_ms: blocking_toast_timeout_ms(Some(30000)),
                ..Default::default()
            },
        }
    }
}
```

どちらのカードも同じことを問います。TSX のものはライブです。Remove か Keep device を押すとその下の行が `removed` か `kept` に変わり、30 秒放っておくと `kept` に変わります。タイムアウトは `false` に解決し、キャンセルが生むのと同じ値です。Rust のカードは静止画で、danger の色調、`Alert` の字形、危険なボタンに Remove、✕ の名前に Keep device です。サンプルで押しても何も落ち着きません。ドキュメントのページにストアがマウントされていないからです。

## 色調、ラベル、Rust の継ぎ目

色調は 3 つです。`info`（既定、「Confirm」）、`warning`（`AlertTriangle` の字形）、`danger`（破壊的なもの）です。すべてのラベルは i18n にフォールバックします（`hikari::blockingToast.confirm` / `hikari::blockingToast.cancel`）。そのため `confirmLabel` / `cancelLabel` のないカードも利用者の言語で読めます。キャンセルのテキストは ✕ のアクセシブル名（`aria-label` + `title`）に**だけ**住み、目に見えるテキストには決してなりません。

> **ソースで宣言されている Rust の差。** Rust の確認ボタンは Rust の `Button`（今では `HButton` の鏡で、同じ `hk-btn*` クラスを出します）を組み立てるのではなく、`hk-btn*` の契約を直接出します（`hk-btn hk-btn-primary hk-btn-sm`）— 差はコードの形であってマークアップではありません。コンテナはカードごとのインラインの z-index なしでその場に描画され（スタイルシートの帯がカードを並べ、最新が最後です）、トランジションと退出時の形状の固定は再現されず、danger の字形は `MdiIcon::Alert` です。lucide の `XCircle` / `CheckCircle` は、これらの名前が描く字形（`circle-alert` と `check`）ではありません。

> **Rust の欠落。** `BlockingToast` はプロップを `items` として取ります（`Option<Vec<BlockingToastItem>>`、`None` は共有のキューを描画します）。ドキュメントのページがキューに入れていないカードを示せるプロップはなく、フェンスの中の `BlockingToast { items: … }` はビルドできません。`error[E0422]: cannot find struct, variant or union type 'BlockingToastProps' in this scope` になります。また `BlockingToastOptions` は Vue のオプションがデータだけを運ぶところに `on_confirm` / `on_cancel` / `on_timeout` を運ぶので、カードは `BlockingToastItem` で直接組み立ててください。`timeout_ms: blocking_toast_timeout_ms(Some(n))` はストアが適用するのと同じ正規化です（`Some(0)` は「タイムアウトなし」を意味します）。

```hikari rust
rsx! {
    div {
        BlockingToastCard {
            item: BlockingToastItem {
                id: 4001,
                title: Some("Attack blocked".to_string()),
                message: "snowfox tried to take 14 damage; 6 absorbed by the ward.".to_string(),
                confirm_label: Some("Retaliate".to_string()),
                variant: BlockingToastVariant::Warning,
                ..Default::default()
            },
        }
    }
}
```

同じサーフェス上の warning のカードです。三角の字形、タイトルの行、メッセージ、確認のラベルに Retaliate です。`cancel_label` は空のままなので、✕ は i18n の既定の「Cancel」で名付けられます。フォールバックの経路であり、名前の欠落ではありません。

<!-- api:start -->
## API

### Vue

### Rust

**プロップ** — `BlockingToast`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `items` | `Option<Vec<BlockingToastItem>>` | `None` | Render exactly these cards instead of the shared queue (keeps the card layer usable standalone / in tests). |
| `class` | `String` | `""` | — |


**プロップ** — `BlockingToastCard`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `item` | `BlockingToastItem` | `Default::default()` | — |
| `on_resolve` | `Option<Callback<bool>>` | `None` | Fired with `true` on confirm and `false` on cancel (Vue: the `confirm` / `cancel` emits). |

<!-- api:end -->

## アクセシビリティ

- カードは `role="alertdialog"` で `aria-label` = `title ?? message` なので、アナウンスは素の本文を読むのではなく問いかけを名指します。
- モーダルとは異なります。フォーカストラップもスクロールロックも初期フォーカスもなく、問いかけが待つ間も利用者は他の場所で作業を続けられます。カードには通常の Tab 順で到達し、ライブリージョンでは**ない**ので、キューに積まれた問いかけが無関係な更新のたびに再アナウンスされることはありません。
- 確認ボタンの目に見えるテキストがその名前です。キャンセルのコントロールはアイコンボタンで、その `aria-label` と `title` が解決されたキャンセルのラベルなので、ボタンが ✕ しか示していなくても「Keep device」が聞こえます。
- 順序が意味を 2 度符号化します。字形が色調を名指し、プライマリ / 閉じるの順序（確認が左、キャンセルが右）が確認のサーフェス全体の家の慣習です。
- タイムアウトは支援技術にとって無音です。問いかけが期限切れになることをアナウンスするものは何もありません。期限が重要ならメッセージの中で述べてください。

## 関連コンポーネント

- [Toast](./toast.md) — これらのカードが並ぶ一時的なスタックです。
- [IconButton](./icon-button.md) — キャンセルが乗るゴーストの ✕ の座席です。
- [Button](./button.md) — 確認のクローンが間隔とラベルをなぞるボタンの一団です。
- [PersistentToast](./persistent-toast.md) — 一度問うのではなく、条件が成り立つ間ずっと残るチップです。
