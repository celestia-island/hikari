---
title: MessageBox メッセージボックス
icon: message-square-warning
component:
  layer: layer2
  group: dialogs
  order: 60
  vue: HkMessageBox
  rust: MessageBox
---

# MessageBox

`HkMessageBox` は Windows 風のメッセージボックスです。26rem の小さなモーダルで、通知を表示するか、はい/いいえの質問をするか、**1 つ**の値を収集します。Vue 側ではコンポーネントではなく、3 つのコマンドメソッドを持つサービスオブジェクトです。各メソッドは短命な独自のホストをマウントし、ユーザーの決定に対する promise を返します。

- ダイアログを載せる描画ツリーを自分で持たないコードから使います。クリックハンドラー、キーボードショートカットのハンドラー、テーブル行のコールバック内の削除確認などです。呼び出し元は promise を await して結果に応じて動きます。
- ボックスは意図的に最小限です。入力は最大 1 つで、任意の内容を入れるスロットはありません。フィールドが 2 つ、チェックボックスやリストが必要になったら、フォームを入れた本物の [Modal](./modal.md) を作り、コンポーネントとしてマウントしてください。
- Rust 側は逆の形です。`MessageBox` は通常の `#[component]` で、`open` のときに同じボックスを描画し、`on_resolve` で結果を報告します。サービスではなくコンポーネントのミラーです。この違いは最後の節で扱います。
- ページが*実際に描画する*決定には、同じボタン順を持つ宣言的な双子の [ConfirmDialog](./confirm-dialog.md) を使ってください。

## インポート

```tsx
import { HkMessageBox, type HkMessageBoxOptions, type HkMessageBoxPrompt } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MessageBox, MessageBoxKind, MessageBoxTone, MessageBoxOutcome,
                                   // MessageBoxPromptSpec
use hikari_components::prelude::*; // MessageBoxProps, rsx!, VNode, EventHandler
```

`HkMessageBox` はコンポーネントではなくオブジェクトリテラルです。`HkMessageBox.alert(options)` / `HkMessageBox.confirm(options)` / `HkMessageBox.prompt(options)` だけがあり、他には何もありません。Rust の形式は通常の関数 `MessageBox(MessageBoxProps { … })` で、`rsx!` の中では `message` 以外のすべてのプロップを省略できます。開閉状態はプロップではなくコンポーネント自身のレジストリにあります。

3 つのコマンド、3 つの promise 型

`alert` は閉じられると `void` で解決します。`confirm` は確認の動詞で `true`、取り消し・Escape・背景の押下で `false` で解決します。`prompt` は確認でフィールドの文字列、どの取り消しでも `null` で解決します。いずれの場合も取り消しの経路は promise を 1 度だけ決着させます。取り消しと確認が競合しても 2 度解決されることはありません。各呼び出しはワンショットのフラグの背後で promise を解決するためです。

ボックスはマクロタスク（`setTimeout(…, 0)`）で開き、呼び出し元のクリックのディスパッチの中で同期的に開くことはありません。ディスパッチの途中でマウントされたボックスは、同じクリックが新たに登録した document レベルのリスナーに届き、即座に自分を閉じてしまうからです。ホストは leave のトランジションが終わったとき、遅くとも 360ms 後に回収され、決して答えられないボックスには 5 分の安全網があります。失われた `afterLeave`（ルート変更による DOM の消去など）がアプリをリークさせてはならないからです。

`tone` は 2 つの役割を同時に担います。アイコンの色合いと、確認ボタンの声（`danger` → danger、それ以外 → primary）を選びます。取り消しボタンは `alert` では隠されます（アラートは定義上取り消しを持ちません）。また `hideCancel` を持つボックスでも隠されます。

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
    <button type="button" onClick={() => { void HkMessageBox.alert({ message: "The report was queued." }); }}>
      Alert
    </button>
    <button type="button" onClick={() => { void HkMessageBox.confirm({
      title: "Delete rule",
      message: "The rule stops running immediately.",
      tone: "danger",
      confirmText: "Delete",
      cancelText: "Keep",
    }); }}>
      Confirm
    </button>
    <button type="button" onClick={() => { void HkMessageBox.prompt({
      title: "Rename space",
      message: "Names are shown in every list and export.",
      prompt: { label: "Name", placeholder: "Workspace name", value: "" },
    }); }}>
      Prompt
    </button>
  </div>
);
```

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Confirm,
        tone: MessageBoxTone::Danger,
        title: Some("Delete rule".to_string()),
        message: "The rule stops running immediately.".to_string(),
        confirm_text: Some("Delete".to_string()),
        cancel_text: Some("Keep".to_string()),
        request_id: Some("delete-rule-1".to_string()),
    }
}
```

TSX のカードが API のすべてです。3 つのボタンがそれぞれ 1 つのコマンドを発火します。1 つを押すとボックスがページの上に現れます。Rust のカードは確認の形です。色合い、2 つの動詞、リクエストの識別子を持つコンポーネントで、スナップショットではコマンドを実行できないためです。`alert` と `prompt` の変種にはそれぞれ、このページのさらに下に独自の Rust カードがあります。

2 つの動詞の順序に注意してください。確認ボタンが先、取り消しが次で、デスクトップの「OK が左、取り消しが右」という慣習を [ConfirmDialog](./confirm-dialog.md) と共有しています。この順序は RTL に応じた反転ではなく、行はインライン方向に組まれます。

prompt のフィールドと、何が検証するか

`prompt` は最大 1 つのフィールドで、`HkMessageBoxPrompt` によって記述されます。初期の `value`、`label`、`placeholder`、`"text" | "password" | "number"` の `type`、接辞用のレンダー関数である `prefix` / `suffix`（国番号チップ、単位など）、確認時の `validate(value)` フックです。Rust 側でも同じ形が `MessageBoxPromptSpec`（`value` / `label` / `placeholder` / `input_type` / `prefix` / `suffix` / `validate`）です。接辞はレンダー関数ではなく `Option<Element>` のスロットなので、ホストは `Some(rsx! { … })` を渡します。`validate` は確認を**ブロック**するためのエラー文字列を返し、その文字列はフィールドの下に表示されてボックスは開いたままになります。新しい打鍵で失敗した検証がクリアされるので、ユーザーが古いメッセージで閉じ込められることはありません。Enter で確定し、Vue は `isComposing` を確認するので IME の変換候補リストは確定操作になりません。

空はデフォルトでは検証の失敗ではありません。`validate` が唯一の規則なので、バリデーターのないボックスは空文字列を受け入れます。値が必須なら `validate: (value) => (value.trim() ? undefined : "Enter a name")` と書いてください。

**[D]** Rust のミラーは `HkInput` のミラーができるまでクレートの `Input` を描画し、そのラベルと検証の行には `.hk-message-box-prompt-label` / `.hk-message-box-prompt-error` を使います。これらは Vue のスタイルシートがスタイルしていないクラスなので、フィールドの後に素朴な行として描かれます。Vue ではエラーが入力自身のエラースロットの中に置かれるのに対し、という違いです。Enter による確定はどちら側でも同じです。バリデーター自体は `Rc<dyn Fn(String) -> Option<String>>`（`MessageBoxPromptSpec::validate`）で、下のカードはそれを `None` にしています。スナップショットはフィールドに入力して失敗例を見せることができないためです。

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";

export default () => (
  <button type="button" onClick={() => { void HkMessageBox.prompt({
    title: "New API key",
    message: "Give the key a recognisable name.",
    tone: "info",
    confirmText: "Create",
    prompt: {
      label: "Key name",
      placeholder: "ci-runner",
      type: "text",
      validate: (value: string) => (value.trim().length >= 3 ? undefined : "Use at least 3 characters"),
    },
  }); }}>
    Create a key
  </button>
);
```

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Prompt,
        title: Some("New API key".to_string()),
        message: "Give the key a recognisable name.".to_string(),
        confirm_text: Some("Create".to_string()),
        request_id: Some("new-key-1".to_string()),
        prompt: Some(MessageBoxPromptSpec {
            value: "ci-runner".to_string(),
            label: Some("Key name".to_string()),
            placeholder: Some("ci-runner".to_string()),
            ..Default::default()
        }),
    }
}
```

TSX のカードはバリデーターを実際に動かします。「Create a key」を押し、1 文字入力し、Enter を押すと、次の打鍵までエラーが確認をブロックするのが見えます。Rust のカードは同じプロンプトを `ci-runner` で事前入力して宣言します。スナップショットにはキーボードがないので、フィールドと動詞を描くだけです。

Rust のミラー: サービスではなくコンポーネント

2 つの側を比べる前に正しく押さえておくべき点です。Vue の `HkMessageBox` は*サービス*です。`HkMessageBox.confirm({…})` がアプリ、promise、後片付けを作り、呼び出し元が持つのは promise だけです。Rust には promise がないので、`MessageBox` は小さなモジュールレジストリに `open` 的なライフサイクルを組み込んだコンポーネントです。

- ボックスはレジストリのエントリが開いているあいだだけ描画されます。エントリは `instance_key` で識別され（デフォルトは `"message-box"` で、1 ページに 2 つのボックスを置くなら別々のキーを渡す必要があります）、`request_id` が刻まれます。**決着したボックスを再表示するホストは新しい `request_id` を渡さねばなりません。** レジストリは決着フラグを保持しており、決着後に同じリクエストを渡すと何も描画されないからです。Vue では `show()` のたびに新しいホストがマウントされるので、これは不要です。
- 結果は `on_resolve` に `MessageBoxOutcome` として届きます。`AlertDismissed`、`Confirmed`、`Cancelled`、`PromptValue(String)`、`PromptCancelled` のいずれかです。promise のペイロードを列挙型に平らにしたもので、ワンショットのゲートはレジストリにあり、1 tick の中で確認と取り消しが競合しても 1 度だけ解決します。
- 復帰の経路は呼び出し元の `.then()` ではなくホストが持つフラグです。ホストは「どのボックスが開いているか」を（リクエスト id の `Signal<String>`、または `Signal<Option<Request>>` として）保持し、`on_resolve` から `false`/`None` を書き戻します。ライブラリの他のすべてのダイアログと同じ、呼び出し側が所有する契約です。
- `hide_cancel` は Vue の `hideCancel` をミラーし、`kind` がどの動詞が存在するかを決めます。`Alert` は取り消しがなく、`Confirm` と `Prompt` は `hide_cancel` が設定されない限りそれを表示します。
- プロンプトフィールドのエラーの経路はミラーでも生きており、クレートの `Input` に載る Enter で確定する縁も同様です。この入力はこのリリースではパスワード用の変種を持たない（Vue のキャンバスのドット表示ではなく、素の `type="password"` のフィールドにフォールバックする）ので、`"password"` のプロンプトはマスクされますがドットマトリクス表示にはなりません。エラーの経路自体はこうです。`MessageBoxPromptSpec::validate` は `Rc<dyn Fn(String) -> Option<String>>` で、確認の決着前に実行され、返された文字列はレジストリに保存されてフィールドの下に描かれ、打鍵でクリアされます。Enter による確定はどちら側でも同じですが、Vue は変換中に届いたキー（`isComposing`）を飛ばすのに対し、このスタックの `KeyboardEvent` にはそのフラグがないため（同じ注意が `Input` 自身の Enter ガードにも当てはまります）、IME の変換候補リストを確定する Enter がボックスも確定してしまいます。

`on_resolve` はリクエストごとにちょうど 1 回発火します。Vue は決着時に promise を解決し、ミラーは同じ時点でハンドラーを `request_id` ごとに 1 回呼びます。同じ id での 2 度目の決着は何もしません。

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Alert,
        tone: MessageBoxTone::Success,
        title: Some("Invitation sent".to_string()),
        message: "Ana will receive the invite in a moment.".to_string(),
        confirm_text: Some("OK".to_string()),
        request_id: Some("invite-sent".to_string()),
    }
}
```

アラートのボックスです。動詞は 1 つ、取り消しはなく、成功の色合いのチェックのグリフが付きます。画面上に他は何もありません。アラートには決めることがないので、取り消しボタンは CSS で隠すのではなく存在しません。

インタラクション

`HkMessageBox` はハンドラーから呼ばれて await されます。管理すべき描画時の状態はありません。下の例は現実的な呼び出し元です。破壊的なアクションがまず尋ね、それから初めて処理を行い、2 度目の呼び出しではバリデーターが不満を述べているあいだに問い直すプロンプトを出します。このカードの Rust 側は上記の宣言的な形です。スナップショットには実行するハンドラーがありません。

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const log = ref("Nothing asked yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

async function removeAll() {
  const ok = await HkMessageBox.confirm({
    title: "Delete every draft",
    message: "Four drafts will be removed. This cannot be undone.",
    tone: "danger",
    confirmText: "Delete all",
    cancelText: "Keep them",
  });
  log.value = ok ? "Deleted four drafts." : "Kept the drafts.";
}

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { void removeAll(); }}>Delete all drafts</button>
    <span>{log.value}</span>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `message` | `String` | — | ✓ |
| `tone` | `String as PropType<NonNullable<HkMessageBoxOptions["tone"]>>` | `"info"` | — |
| `confirmText` | `String` | `undefined` | — |
| `cancelText` | `String` | `undefined` | — |
| `hideCancel` | `Boolean` | `false` | — |
| `prompt` | `Object as PropType<HkMessageBoxPrompt>` | `undefined` | — |
| `resolve` | `Function as PropType<Resolve>` | — | ✓ |
| `kind` | <code>String as PropType&lt;"alert" &#124; "confirm" &#124; "prompt"&gt;</code> | — | ✓ |
| `onSettled` | `Function as PropType<() => void>` | — | ✓ |

### Rust

**プロップ** — `MessageBox`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `message` | `String` | `""` | Body text. |
| `tone` | `MessageBoxTone` | `MessageBoxTone::Info` | — |
| `confirm_text` | `Option<String>` | `None` | — |
| `cancel_text` | `Option<String>` | `None` | — |
| `hide_cancel` | `bool` | `false` | Hide the cancel button (pure notice; vue default false). |
| `prompt` | `Option<MessageBoxPromptSpec>` | `None` | Present for prompt boxes (exactly one field). |
| `kind` | `MessageBoxKind` | `MessageBoxKind::Alert` | — |
| `instance_key` | `String` | `"message-box".to_string()` | Registry key for the box's transient state (two boxes on one page must pass different keys; the default suits the usual singleton). |
| `request_id` | `Option<String>` | `None` | Request identity: when it changes, the box resets (open + field value + error). |
| `on_resolve` | `Option<EventHandler<MessageBoxOutcome>>` | `None` | Fires once when the box settles. |

<!-- api:end -->

## アクセシビリティ

- ボックスは `role="dialog"` と `aria-modal="true"` を持ち、タイトル（`title`、なければ種類ごとのローカライズされたフォールバック「Notice」「Please confirm」「Input」）で名付けられます。Escape、背景、✕ はいずれも取り消しとして扱われ、取り消し後にボックスが半開きのまま残ることはありません。
- メッセージはプレーンテキストで、HTML として解釈されることはありません。またボックスが受け入れる本文の内容はこれだけです。`tone="danger"` のときテキストブロックは `role="alert"` を持ち、スクリーンリーダーは緊急のメッセージが現れるとすぐに通知します。
- 色合いのグリフは `aria-hidden` です。緊急性は言葉と確認ボタンの声にあり、スクリーンリーダーが名指しできない色にあるのではありません。
- フォーカスは枠の中の最初のコントロール（確認ボタン）に移り、閉じると開いた要素へ戻ります。それが [Modal](./modal.md) のトラップです。Rust 側にはトラップがなく、ホストがフォーカスを置き、復元します。
- プロンプトのエラーは入力自身のエラースロットを通じて通知され、フィールドはラベルを保ちます。ボックスの確認ボタンはフォーカス可能なままなので、キーボードのユーザーは移動せずに再試行できます。
- `confirmText` / `cancelText` は呼び出し側が渡す文字列なので、正確に述べるべきコマンド（「OK」ではなく「Delete 3 rules」）はそう言えます。名詞ではなく動詞にしてください。

## 関連コンポーネント

- [ConfirmDialog](./confirm-dialog.md) — 同じ二択の決定をコンポーネントとして提供するもので、ダイアログをすでに描画しているページ向けです。
- [Modal](./modal.md) — ボックスの背後の枠で、フォームが 1 つのフィールドを超えて育ったときの正しい置き場所です。
- [ProgressDialog](./progress-dialog.md) — 長時間処理の対応物で、1 つの答えより長く続く作業向けです。
- [Toast](./toast.md) — 非ブロッキングの通知で、ユーザーが確認しなくてよいもの向けです。
