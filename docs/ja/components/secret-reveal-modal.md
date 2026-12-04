---
title: SecretRevealModal 秘密値表示モーダル
icon: eye-off
component:
  layer: layer2
  group: dialogs
  order: 100
  vue: HkSecretRevealModal
  rust: SecretRevealModal
---

# SecretRevealModal

`HkSecretRevealModal` は一度だけ表示する秘密値のパネルです。API キー、トークン、生成されたパスワードを、「一度だけ表示されます」という通知とコピーの動詞付きで 1 回だけ表示します。サービスが二度と見せないからです。値はプロップで、どこから来たのか、いつ破棄するのか（通常は閉じたとき）は呼び出し側が決めます。

- 作成のフローの最後に、作られた資格情報が消える前にコピーしてもらう必要があるときに使います。新しい API キー、署名用の秘密、招待リンクなどです。
- 値がユーザーが*入力する*入力欄なら [MessageBox](./message-box.md) を使ってください。このパネルは常に、まだユーザーの手にない値を表示するものです。
- Rust のミラーは Vue にない「押しているあいだ表示」のゲートを追加します（第 2 節を参照）。両方の側で動くフローで「値は画面に出ている」と約束する前に、その違いを読んでください。

## インポート

```tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::SecretRevealModal; // the mirror lives in `theme::`, not the crate root
use hikari_components::prelude::*;               // SecretRevealModalProps, rsx!, VNode, EventHandler
```

Rust 側ではインポートに関する 2 つの事実が重要です。第一に、**ミラーは `theme` モジュールの中にあり**、設定とテーマのダイアログの隣にあります。クレートルートの `pub use theme::*` は明示的な `pub use theme::{…}` のリスト（プロバイダー、パレット、フックを挙げており、ダイアログは含みません）に隠されているので、クレートルートの glob では `SecretRevealModal` は入らず、名前付きのパスが必要です。第二に、`rsx!` のコンポーネントブロックは素の識別子を取るので、ブロックレベルの `use hikari_components::theme::SecretRevealModal;` がマクロの中で `SecretRevealModal { … }` を解決させます。フェンスのゲートに対して 3 つの形式を試し、下の 3 つの結果はどれも実際のものです。

- `use hikari_components::theme::SecretRevealModal;`（ブロックレベル）と `SecretRevealModal { … }` — **コンパイルが通ります**。ここのフェンスが使っている形です（`SecretRevealModalProps` は prelude から来ます）。
- `rsx! { theme::SecretRevealModal { … } }` — **fails**: ``error: unexpected token`` with the caret under the `::` of the tag. A component block takes a bare identifier.
- `theme::SecretRevealModal(theme::SecretRevealModalProps { … })` as an ordinary function call, its vnode rendered as `{node}` — **compiles**: the fully qualified path is fine in Rust, just not inside a component block. `use hikari_components::theme::*;` also works, at the cost of pulling the whole theme module's names into the fence.

`SecretRevealModalProps` は prelude に*あります*（他の theme のプロップとともに再エクスポートされています）。したがって型のためには 2 行目で足り、1 行目の名前付きの `use` はコンポーネント関数自体のためだけのものです。

パネル: 通知、値のボックス、コピーの動詞

枠は 34rem の [Modal](./modal.md) で、タイトルは `"{label} — {title}"` として組み立てられます。`title` のデフォルトはローカライズされた「Secret」で、`label` は呼び出し側が秘密値に付ける名前です（「API Key」「Webhook signing secret」など）。明示的な `title` はこの組み立てを完全に上書きし、空文字列も含みます（Vue の nullish な `??` と、ミラーの `Some("")` です）。

本文は 3 つの部分からなります。警告のグリフと `notice`（デフォルトは「Shown only once」）を並べた通知の行で、ユーザーが早まってダイアログを閉じないようにする一文です。秘密値を保持し、状態のフックとして `data-revealed` を持つ `code.s-secret-modal-value` のボックス。そしてコピーの動詞を並べたアクションの行で、これはライブラリの `Button` ではなく独自のスタイルシートのクラスを持つ素の `button` であり、空でない `value` で Vue とまったく同じように条件付けられます（空白も秘密値として扱います）。

footer は `update:modelValue(false)` を emit する単一の secondary な「Close」の動詞です。コピーしてもパネルは**閉じません**。貼り付けを誤った値にはもう一度コピーが必要だからです。

```hikari tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";

export default () => (
  <HkSecretRevealModal
    modelValue
    label="API Key"
    value="sk-live-5f2c9a7e41b8"
    notice="Copy it now — it will not be shown again."
    copyLabel="Copy key"
    onUpdate:modelValue={() => {}}
    onCopied={() => {}}
  />
);
```

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "API Key".to_string(),
        value: "sk-live-5f2c9a7e41b8".to_string(),
        notice: Some("Copy it now — it will not be shown again.".to_string()),
        copy_label: Some("Copy key".to_string()),
        revealed: true,
    }
}
```

どちらのカードもパネルを描きます。TSX のカードは秘密値をそのまま表示します。Vue がそのまま描画するからです。Rust のカードは同じ状態を描くために `revealed: true` を明示的に渡します。スナップショットはホールドを実行しないためです。その 1 つのフィールドを外すと Rust のカードは値を伏せます。理由は次の節で説明します。

Rust のゲート: ホールドで表示、固定のマスク

**[D]** Rust の形式は Vue にはない制御された表示の裏に値を置きます。`revealed`（デフォルト `false`）が `code` ボックスの中身を決めます。真なら秘密値、偽なら**固定の 8 つの丸印のマスク**で、秘密値もその長さも運びません。マスク中はボックスが `aria-label` の「Hold to show」と、ホストのスタイル用の `data-revealed="false"` も持ちます。

ジェスチャーはマウス系です。`mousedown`（主ボタンのみで、テキスト選択を防ぐため `preventDefault` を呼びます）が `on_reveal_request` を通じて `true` を発行し、`mouseup` と `mouseleave` が `false` を発行します。このスタックには document レベルの pointer-up がないので、`buttons == 0` を報告する `mousemove` がフォールバックとして働きます。要素が知らないうちに起きた離し操作のためです。押したままの移動（何らかのボタンが押されている）は何もしません。空の秘密値は何も発行しないので、空のボックスを押しても存在しないものを表示することはできません。

ホストが計画に入れておくべき結果が 2 つあります。タッチの押下だけでは表示を駆動しません。`touch*` の束縛はなく、ホストのプラットフォームがタップに対して合成するマウス互換イベントだけが働きます。そして状態はプロップなので、ホストが `revealed: true` を書き込むまで何も表示されません。このページのフェンスがフラグを明示的に渡すのもそのためで、スナップショットには押すポインターがないからです。

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "Webhook signing secret".to_string(),
        value: "whsec_2f9c1b7d4a".to_string(),
    }
}
```

デフォルトの状態です。秘密値の実際の長さに関係なくボックスは `••••••••` を表示し、コピーの動詞は有効（値は空でない）で、アクセシブル名が値は意図的に隠されていることを伝えます。まだ `on_reveal_request` を配線していない Rust のホストにとって、これは正直なデフォルトです。パネルはスクリーンショットで漏らすのではなく、「ここに秘密値がある、押して見る」に劣化します。

コピーと、それを実行する者

Vue のコピーの動詞はクリップボードサービスを実行し、ローカライズされたトーストで確認します。`copied` は書き込みが成功したときにだけ発火するので、クリップボードの権限が拒否されても成功を偽らず静かに終わります。ゲートはどちら側でも同じです。空の `value` はボタンを無効にし、ハンドラーが改めてそれを確認するので、無効なボタンが不意の合成クリックで発火することはありません。

`[D]` wasip2 にはクリップボードがなく、このリリースにはトーストのホストもないので、Rust のミラーは `on_copied` を通じて押下を報告し、**ホスト**が書き込み（およびその任意の確認）を行います。ボタンは依然として内容で条件付けられ、動かないコピーを提供することはありません。しかし `on_copied` で何もしない Rust のホストは、目に見えて何もしないボタンを出荷することになります。

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "Recovery code".to_string(),
        value: String::new(),
        revealed: true,
        notice: Some("Generate a key first.".to_string()),
        copy_label: Some("Copy code".to_string()),
    }
}
```

空の状態です。`value` が `""` なので、コピーの動詞はネイティブの `disabled` 属性付きで描画され、操作できるのは閉じるだけです。これはパネルが開いた後に作成の呼び出しが失敗したときにページが着地する状態であり、無効フラグが視覚的なスタイルではなく本物の属性である理由でもあります。

インタラクション

インタラクティブな例は開閉フラグとコピーの確認の両方をホストに保ちます。これは Rust のホストが `revealed` に使う形でもあります。このカードの Rust 側は上記の宣言的な形です。スナップショットはハンドラーもホールドも実行しません。

```hikari tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const copied = ref("Not copied yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Create a key</button>
    <span>{copied.value}</span>
    <HkSecretRevealModal
      modelValue={open.value}
      label="Deploy key"
      value="dk_71c0a4e9b3"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onCopied={() => { copied.value = "Copied to the clipboard."; }}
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
| `modelValue` | `Boolean` | `false` | — |
| `label` | `String` | — | ✓ |
| `value` | `String` | — | ✓ |
| `copyLabel` | `String` | `undefined` | — |
| `notice` | `String` | `undefined` | — |
| `title` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `boolean` |
| `copied` | — |

### Rust

**プロップ** — `SecretRevealModal`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `label` | `String` | `""` | Secret label (e.g. "API Key"). |
| `value` | `String` | `""` | The secret value to reveal. |
| `copy_label` | `Option<String>` | `None` | Copy button label override. |
| `notice` | `Option<String>` | `None` | "Shown once" notice override. |
| `title` | `Option<String>` | `None` | Modal title override (Vue: `title`). |
| `revealed` | `bool` | `false` | Controlled reveal state (the wave-brief hold channel — see the header deltas). |
| `on_reveal_request` | `Option<EventHandler<bool>>` | `None` | Fired with the requested reveal state: `true` on press (hold wants the secret), `false` on release / leave / buttonless move. |
| `on_copied` | `Option<EventHandler<()>>` | `None` | The copy verb — the host performs the clipboard write + toast. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`); the shell only ever requests `false`. |

<!-- api:end -->

## アクセシビリティ

- 枠は [Modal](./modal.md) のダイアログです。`role="dialog"`、`aria-modal="true"` を持ち、組み立てられたタイトル `"<label> — <title>"` で名付けられます。具体的な `label` を渡してください。「Secret」より「API key」のほうがダイアログの名前としてよく伝わります。
- 通知は読み取り順の最初に来ます。重要な指示だからです。スクリーンリーダーのユーザーは値に達する前に「一度だけ表示されます」を聞くべきです。
- 値のボックスはプレーンテキストを持つ `code` 要素なので、必要に応じて 1 文字ずつ読まれ、選択もできます。どちら側にも長さから作られるマスクはなく、秘密値の大きさが漏れることはありません。
- コピーの動詞は内容で条件付けられた本物のボタンです。無効なときは利用不可として読み上げられ、Tab からも飛ばされます。ユーザーがそこに到達しうるなら、その状態には目に見える説明を添えてください（通知の行が適切な場所です）。
- Rust 側ではマスク中に値のボックスが `aria-label` の「Hold to show」と `data-revealed="false"` を持ちます。表示の経路は `code` ボックスに束縛されたポインターのホールド（`mousedown` / `mouseup` / `mouseleave` / `mousemove`）で、キーボードの操作ではありません。完全にキーボードで操作できねばならない Rust の面は、`revealed` を書き込む独自の明示的な表示コントロールをパネルに添えてください。
- コピーの確認は Vue では視覚的（トースト）で、Rust ではホストの責任です。どんな確認を描くにせよ、スクリーンリーダーが届く場所にテキストとして描いてください。ボタンの色の変化だけでは、トーストが目の見えるユーザーに与える確認をそれらのユーザーは得られません。

## 関連コンポーネント

- [Modal](./modal.md) — パネルが乗る枠と取り消しの契約です。
- [MessageBox](./message-box.md) — ユーザーが値を提供するときの、命令的なプロンプトです。
- [CopyBadge](./copy-badge.md) — 値がページ上に置けるときの、インラインのコピー手段です。
- [ConfirmDialog](./confirm-dialog.md) — 秘密値をローテートまたは失効させる前の確認です。
