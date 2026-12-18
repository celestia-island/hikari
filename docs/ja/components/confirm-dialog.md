---
title: 確認ダイアログ
icon: circle-question-mark
component:
  layer: layer2
  group: dialogs
  order: 30
  vue: HkConfirmDialog
  rust: ConfirmDialog
---

# ConfirmDialog

`HkConfirmDialog` は短い確認を担うコンポーネントです。メッセージ、実行用の動詞、取り消し用の動詞を、半分空いたモーダルではなく 24rem のコンパクトな枠に収めます。[HkModal](./modal.md) を薄く組み合わせたもので、枠、暗く覆う背景、フォーカストラップ、Escape とオーバーレイの経路はすべてモーダル側のものです。このコンポーネント自身の契約は、*決定* が何を意味するかにあります。つまり、ウィンドウの飾りがどの経路を通るのか、そして呼び出し側が受け取るのは 2 つの emit のどちらか、という点です。

- 答えが二択で文が短いときに使います。「この 3 件のルールを削除しますか?」のように、動詞と取り消しの 2 つだけが並びます。
- フォーム、複数のフィールド、操作前に読ませる本文がある面には [Modal](./modal.md) を使ってください。チェックボックスや入力による確認を伴う長めの決定でも、モーダルが適切な置き場所です。
- コンポーネントを描画しない呼び出し元から命令的に確認を出すなら、同じ 2 つのボタンを載せるコマンド形式の兄弟である [MessageBox](./message-box.md) を使います。

## インポート

```tsx
import { HkConfirmDialog } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ConfirmDialog, ConfirmVariant
use hikari_components::prelude::*; // ConfirmDialogProps, rsx!, VNode, EventHandler, MouseEvent
```

Rust の形式は通常の関数 `ConfirmDialog(ConfirmDialogProps { … })` です。`rsx!` の中ではどのプロップも省略でき、閉じた状態では何も描画しません。Vue 側の開閉フラグの名前にも注意してください。このコンポーネントは `open` / `update:open` を使い、`modelValue` は**使いません**。

決定、2 つのボタン、1 つの取り消し経路

この 2 つはモーダルの footer 帯に並びます。**主アクションが先**、取り消しが次です。ファミリー全体で共通のメッセージボックスと同じ順序です。この行は純粋に見た目だけの行なので、並べ替えのロジックなしで `dir="rtl"` の下では鏡像になります。メッセージはその上の本文に置き、4rem の下限に対して縦方向の中央に揃えるので、1 行の確認でも窮屈に見えません。

`confirmVariant` は確認側の色合いを選びます。`danger`（デフォルト。確認はたいてい取り消せないものについて行うため）か `primary` です。取り消しボタンは常に `secondary` です。どちらのラベルもプロップが空のときはローカライズ済みの `hikari::confirmDialog.confirm`（「Confirm」）と `hikari::confirmDialog.cancel`（「Cancel」）にフォールバックするので、翻訳されていない空のボタンが出荷されることはありません。

`loading` は決定をロックします。✕ が消え（モーダルは `closable: false` で描画されます）、取り消しボタンが `disabled` になり、確認ボタンが処理中の状態を表示します。確認の背後にあるアクションを待つあいだに呼び出し側が求める形であり、同じ答えが 2 回出ることはありません。

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    title="Delete rules"
    message="Three rules will stop running immediately. This cannot be undone."
    confirmLabel="Delete"
    cancelLabel="Keep"
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```

```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        title: "Delete rules".to_string(),
        message: "Three rules will stop running immediately. This cannot be undone.".to_string(),
        confirm_label: "Delete".to_string(),
        cancel_label: "Keep".to_string(),
    }
}
```

どちらのカードも、タイトルバーと footer の 2 つを備えた同じ 24rem の枠を描きます。スナップショットではどちらのボタンも何もしません。Vue 側では 3 つの emit を、Rust 側では 2 つの `on_*` ハンドラーを配線してください。

ウィンドウの飾りがすること、そしてそれが決して何もしない操作にならない理由

`open` はどちらの形式でも**呼び出し側が所有**するので、取り消しはあくまで要求です。コンポーネントは呼び出し側に閉じるよう伝え、呼び出し側がフラグを書き戻すまで描画を続けます。重要なのは、取り消しが*どの*経路をたどるかです。

**[D]** Vue と Rust ではウィンドウの飾りの意味が食い違っており、製品が必要とするのは Vue の挙動です。

- **Vue** — `onModalUpdate` がモーダルの要求を調べます。`true` は `update:open` として中継され、`false` は `onCancel()` を通り、これが `cancel` **と** `update:open(false)` を emit します。したがって ✕、オーバーレイの押下、Escape はすべて**キャンセル**です。答えを待っている呼び出し側は決着し、ウィンドウは閉じます。これは意図的なもので、以前の挙動は閉じる要求を `update:open` だけとして中継していたため、ダイアログが画面に残り、呼び出し側の promise がアンマウントまで未解決のままでした（2026-09-11 のインシデント）。
- **Rust** — 飾りからの取り消しは**内部でモーダルの `on_close` に回され、ミラーはこれを `on_cancel` と同じハンドラーに配線しています**。そのため `on_cancel` が発火し、`on_open_change` には `false` が渡り*ません*。`ConfirmDialogProps` は独自の `on_close` を公開していないので、`on_open_change` だけを購読するホストには、`on_cancel` も処理するまで ✕ が何も起きないように見えます。

`loading` はどちら側でも正直にミラーされています。モーダルは `closable: false`、取り消しボタンは無効、確認ボタンは処理中表示です。Vue ではこの状態で ✕ が消えるので、飾りからの経路は完全に閉ざされます。

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    title="Archive project"
    message="The project is removed from every dashboard. History is kept."
    confirmVariant="primary"
    confirmLabel="Archive"
    cancelLabel="Not now"
    loading
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```

```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        title: "Archive project".to_string(),
        message: "The project is removed from every dashboard. History is kept.".to_string(),
        confirm_variant: ConfirmVariant::Primary,
        confirm_label: "Archive".to_string(),
        cancel_label: "Not now".to_string(),
        loading: true,
    }
}
```

処理中の枠では、タイトルバーに ✕ がなく（モーダルは閉じられない形で描画されます）、取り消しボタンが淡色になり、確認側がスピンします。どちらのカードも同じ状態で、どちらもその状態を書き換えません。`loading` はプロップであり、コンポーネントが独断で終わらせるものではありません。

見た目より狭い: 転送されないもの

ラッパーが描くのはモーダルの面のうち固定された一部だけで、その一部こそが契約のすべてです。`title`、`closable`、幅のプリセット `24rem`、それにメッセージと 2 つのボタンです。HkModal のそれ以外には手が届きません。しかも 2 つの実装は、2 つのボタンを*どこに*置くかでも食い違っています。

- **[D] 2 つのボタンが描画される位置。** Vue は確認の 2 つを HkModal の `footer` スロットに載せるので（2026-11-05 の変更で、[MessageBox](./message-box.md) と同じスロット）、ボタンは罫線付きの footer 帯に収まります。Rust のミラーはメッセージ*と* `hk-confirm-dialog-actions` の行を `Modal` の body の子として渡すため、2 つは**本文の中**に、枠の下部パディングの上に、区切りの帯なしで描画されます。クラスは同一（`hk-confirm-dialog`、`hk-confirm-dialog-message`、`hk-confirm-dialog-actions`、`hk-confirm-dialog-btn`）で、共有スタイルシートはいずれの形でも行を同じように寸法付けます。異なるのは帯の有無です。
- **ボタンの描画経路。** Vue は `HButton`（`size="md"`）を使い、Rust のミラーはクレート自身の `Button` を `ButtonSize::Md` で使います。どちらも同じクラス契約（`.hk-btn` と `.hk-btn-<variant>` と `.hk-btn-md`）を emit するので、行の見た目は同じです。別の機能ではなく同じボタンと見なしてください。
- どちらの形式も `width`、`padding`、`surfaceTitle`、その他のモーダルの実行時プロップを公開していません。それらは決定済みの領域です。確認にそのどれかが必要なら、それはもはや確認ではありません。[HkModal](./modal.md) で組み立ててください。
- `title` は任意ですが、省略にはコストがあります。モーダルのヘッダー帯はタイトル、header スロット、**または** `closable` があるときに描画されるので、ここではヘッダーが常に存在します。タイトルのない確認は**空の `h2`** と ✕ を持つバーを描き、そのアクセシブル名も空になります。スクリーンリーダーが触れるものにはタイトルを渡してください。

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    message="Discard the unsaved draft?"
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```

```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        message: "Discard the unsaved draft?".to_string(),
    }
}
```

デフォルトのラベル組を使うメッセージのみの確認です。「Confirm」と「Cancel」はどちら側でも i18n バンドルから来るので、同じフェンスがどのページでもローカライズされたボタンを描きます。このフェンスの Rust 側の描画結果は、枠の `aria-label=""`、ヘッダーの中の空の `<h2 class="hk-modal-title"></h2>`、本文の中の 2 つのボタンです。だからこそ、この形は出荷前に `title` を必要とします。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `open` | `Boolean` | — | ✓ |
| `title` | `String` | `""` | — |
| `message` | `String` | `""` | — |
| `confirmLabel` | `String` | `""` | — |
| `confirmVariant` | <code>String as () =&gt; "primary" &#124; "danger"</code> | `"danger"` | — |
| `cancelLabel` | `String` | `""` | — |
| `loading` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `confirm` | — |
| `cancel` | — |
| `update:open` | `boolean` |

### Rust

**プロップ** — `ConfirmDialog`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `open`, required). |
| `title` | `String` | `""` | — |
| `message` | `String` | `""` | — |
| `confirm_label` | `String` | `""` | Confirm button label; falls back to the localized default. |
| `confirm_variant` | `ConfirmVariant` | `ConfirmVariant::Danger` | Confirm ink: danger (default) or primary. |
| `cancel_label` | `String` | `""` | Cancel button label; falls back to the localized default. |
| `loading` | `bool` | `false` | Busy state: disables the cancel path and the ✕. |
| `on_confirm` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user confirms (before the close request). |
| `on_cancel` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user cancels — including ✕ / overlay / Esc dismissals, so callers can settle their pending decision. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the desired open state after either path. |

<!-- api:end -->

## アクセシビリティ

- 面はモーダルのものです。`role="dialog"`、`aria-modal="true"`、閉じ込められた Tab の循環、閉じたときに開いた要素へ戻るフォーカスです。確認の枠は幅 `24rem` で、タッチ幅では 2 つのボタンが 44px の最小ターゲットまで広がり、それぞれ自分のラベルに合わせた幅になります — 長い確認ラベルでも内側の余白は保たれます。
- アクセシブル**名**はモーダルの `aria-label` から来ており、その値は `title` です。タイトルのない確認は名前のないダイアログであり、メッセージのテキストは名前ではなく*コンテンツ*です。常に `title` を渡してください。
- 主の動詞が DOM で先頭に来て、メッセージボックスファミリーと一致します。`confirmVariant="danger"` はコンポーネントが独自に持つ唯一の信号ですが、それは色だけです。文言（「OK」ではなく「Delete」）は呼び出し側の仕事であり、スクリーンリーダーが実際に読み上げるのもそちらです。
- デフォルトのラベルは `hikari::confirmDialog.confirm` / `hikari::confirmDialog.cancel` を通じてローカライズされるので、ラベルを渡さない確認でもページの言語で通知されます。カスタムのラベルはそのフォールバックを黙って置き換えるため、自分側で翻訳してください。
- **[D]** Rust の枠は `aria-label` を無条件に書き込むので、タイトルのない確認では Vue のように属性を省くのではなく `aria-label=""` が描画されます。どちらにせよダイアログは名前なしで、違いは属性が存在するかどうかだけです。
- `loading` のあいだは取り消しボタンが `disabled` で ✕ もまったく描画されないため、呼び出し側がフラグをクリアするまでダイアログは完全な行き止まりです。待っている処理が必ず状態を決着させるようにしてください（失敗時も `loading: false` にするか、ダイアログを閉じる）。そうしないと、ユーザーはもはや何も閉じない Escape キーだけを残されます。
- **[D]** Rust の飾りはキーボードやオーバーレイによる取り消しで `on_cancel` に達しますが、`on_open_change(false)` を呼ぶことはありません。そのため `on_open_change` を唯一の取り消し経路として扱うホストには、閉じたことが見えません。取り消しには `on_cancel` を処理してください。開閉フラグも同時に切り替える必要があるホストは、このコンポーネントからはそれを得られません。フラグを権威にしたいなら `Modal` 自体からダイアログを組み立ててください。

## 関連コンポーネント

- [Modal](./modal.md) — このコンポーネントの土台となる枠で、より長い決定の置き場所です。
- [MessageBox](./message-box.md) — 同じ footer の 2 つを載せる命令的な兄弟です。
- [AdaptiveDialog](./adaptive-dialog.md) — フローがスマートフォンで変わる場合に、外枠を適応させるダイアログです。
- [Drawer](./drawer.md) — 中央の割り込みではなく、端に固定される面です。
- [ProgressDialog](./progress-dialog.md) — 答えが「選ぶ」ではなく「待つ」であるときの、閉じられない処理中ウィンドウです。
