---
title: ProtocolModal プロトコルモーダル
icon: scroll-text
component:
  layer: layer2
  group: dialogs
  order: 80
  vue: HkProtocolModal
  rust: ProtocolModal
---

# ProtocolModal

`HkProtocolModal` は利用規約 / EULA / プライバシーのモーダルです。読む必要のある markdown の本文と、下部に「拒否」と「同意」の動詞を持ちます。[Modal](./modal.md) を薄く組み合わせたもので、枠、背景、取り消しの経路はモーダル側のものです。このコンポーネント自身の契約は、本文が文書である面にとって「同意する」とは何を意味するかにあります。

- 続行する前にユーザーが何かに同意しなければならないときに使います。初回起動時のライセンス、データ処理の通知、ポリシー変更後の再同意などです。
- 問いが 1 文で読み込みが不要なら [ConfirmDialog](./confirm-dialog.md) を使ってください。文面が 1 段落のプロトコルはそちらの置き場所であり、ここではありません。
- 本文は常に markdown（`content`）で、スロットになることはありません。2 つの実装は異なるレンダラーで描画し、その違いは隠さず下で文書化しています。

## インポート

```tsx
import { HkProtocolModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProtocolModal, ProtocolModalAction, ProtocolModalVerb
use hikari_components::prelude::*; // ProtocolModalProps, rsx!, VNode, EventHandler
```

Rust の形式は通常の関数 `ProtocolModal(ProtocolModalProps { … })` です。`rsx!` の中ではどのプロップも省略できます。`open: false`（デフォルト）では何も描画しません。

制御された開閉と、footer の 3 つの動詞

`modelValue`（Rust では `open`）は呼び出し側の状態です。枠を閉じること（✕、背景の押下、Escape）は `update:modelValue` を `false` で emit するだけで、それが拒否と見なされるかどうかは呼び出し側の判断です。まさにそれがプロトコルの要点で、閉じることは拒否ではないからです。

同意と拒否は別々の emit（`accept` / `decline`、Rust では `on_accept` / `on_decline`）で、**コンポーネントはどちらの後にも自分を閉じません**。同意することが何を意味するか（同意を記録してから閉じる、拒否を記録してから別の結果で閉じる）は呼び出し側が決めます。Rust の目立つヘルパーは同じ規則の上の純粋な関数です。`protocol_modal_actions(content, accept_label, decline_label)` は Vue の順序と Vue の有効フラグで 3 つの動詞を返し、`protocol_modal_can_accept(content)` がそのゲートです。

footer の順序はコピー、拒否、同意で、声は secondary、secondary、primary です。順序と無効フラグは見た目だけの話ではありません。コピーと同意はいずれも空でない `content` で条件付けられるので、文書の読み込みに失敗したモーダルは同意できません。また、ゲートになるのは空文字列だけで、空白も内容として扱われます。

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";

const terms = `## Data processing

We process the workspace name and the e-mail address of each member.

- **Storage** — in the region you picked at sign-up.
- **Retention** — deleted projects are purged after 30 days.

You can revoke this consent at any time in the workspace settings.`;

export default () => (
  <HkProtocolModal
    modelValue
    title="Data processing agreement"
    content={terms}
    acceptLabel="Accept"
    declineLabel="Decline"
    onUpdate:modelValue={() => {}}
    onAccept={() => {}}
    onDecline={() => {}}
  />
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Data processing agreement".to_string()),
        content: "## Data processing\n\nWe process the workspace name and the e-mail address of each member.\n\n- **Storage** — in the region you picked at sign-up.\n- **Retention** — deleted projects are purged after 30 days.".to_string(),
        accept_label: Some("Accept".to_string()),
        decline_label: Some("Decline".to_string()),
    }
}
```

どちらのカードも開いた文書を描きます。48rem の枠、✕ 付きのタイトル行、レンダリングされた markdown、3 つの動詞です。TSX のカードの動詞は emit するだけで閉じません。Rust のカードの動詞も同じように配線されていますが、スナップショットはハンドラーを実行しません。

幅、単一スクロールバーの規則、狭い画面

`width` はプリセット（`xs` … `xl`）か任意の CSS の `max-width` の値を受け取り、デフォルトは `48rem` です。フォーム用のダイアログより広いのは、本文が読みやすい行長の散文だからです。`[D]` Vue の形式はこのプロップを `ModalWidth`（名前付きのプリセット）として型付けし、他の CSS の長さも実行時には機能しますが、Rust の形式は素の `String` を受け取ります。この違いは挙動ではなく型チェックの厳しさの違いです。

ウィンドウごとにスクロールバーはちょうど 1 つです。本文は内容に応じて伸び、[Modal](./modal.md) の本文のスクローラーが唯一のスクローラーです。かつての `bodyHeight` プロップ、つまり高さを制限したスクロール領域をモーダル自身のスクローラーの中に入れるもの（このライブラリが取り除くために存在する二重スクロールです）は、死んだ API として廃止されました。ファミリーの利用者の誰も渡したことがありません。`.s-protocol-modal` のラッパーは殻のフック用のクラスであり、塗られる面ではありません。見た目はすべてモーダル自身のスタイルシートから来ます。

スマートフォンではモーダルがボトムシートとして固定され、同じ単一のスクローラーがそれに付いてきます。散文はシートの幅に合わせて折り返され、footer 帯は本文の下に固定されたままです。

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Read the notice</button>
    <HkProtocolModal
      modelValue={open.value}
      title="Privacy notice"
      width="36rem"
      content={"# Privacy\n\nWe keep the smallest set of records that lets the product work."}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onAccept={() => {}}
      onDecline={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Privacy notice".to_string()),
        width: "36rem".to_string(),
        content: "# Privacy\n\nWe keep the smallest set of records that lets the product work.".to_string(),
    }
}
```

TSX のカードは 1 段落のプロトコルを持つ、実際により狭いウィンドウを開きます。Rust のカードは同じ 36rem の枠を開いた状態で宣言します。段落が 1 つならスクロールバーはほとんど問題になりません。単一スクロールバーの規則が見えてくるのは文書が長いときで、それは次の節です。

Markdown、コピーの動詞、2 つのレンダラー

**レンダラーは異なります。** Vue は `HMarkdownRenderer`（`marked` のパイプラインで、ブラウザ内で DOMPurify によりサニタイズされます）を通じて描画します。Rust のミラーは自身の `MarkdownRenderer` を通じて描画します。これは 1 つの決定論的なレンダラーで、ソースをエスケープし、生のホスト HTML を決して注入しません。ラッパーのクラスはバイト単位で同一なので、通常の見出し、リスト、強調、引用ではどちらのカードも同じに見えます。しかし同じエンジンではなく、生の HTML に頼るプロトコルは異なる描画になります。

**コピーの動詞は Rust 側ではホストのものです。** Vue のコピーはクリップボードサービスをトースト付きで実行しますが、wasip2 にはクリップボードがなく、このリリースにはトーストのホストもないので、Rust のミラーは `on_copy` を通じて押下を報告し、ホストがコピー（および任意の確認）を行います。ボタンは依然として内容で条件付けられるので、コピーするものがないのに有効になることはありません。

**[D]** Rust の形式は動詞をモーダルの `footer_actions` リストではなく `footer` スロットを通じて描画します。ミラーの `ModalAction` は確かに `on_click` を持ちますが、それは `EventHandler<()>`（ユニットのペイロード）であり、これら 3 つの動詞はハンドラーの内側で内容のゲートと動詞の同一性を必要とします。スロットなら各ボタンを両方とともに組み立てられるので、DOM は同じ `.hk-modal-footer` 帯に、同じ順序で同じ 3 つの小さなボタンが並び、すべてのハンドラーが生きたままになります。

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open agreement</button>
    <HkProtocolModal
      modelValue={open.value}
      content={""}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onAccept={() => {}}
      onDecline={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Agreement".to_string()),
        content: String::new(),
    }
}
```

どちらのカードも**空の**プロトコルを示します。`content` がどちら側でも `""` なので、コピーと同意にはネイティブの `disabled` 属性が付き、生きているのは拒否だけです。タイトルは 2 つのフォールバックです。TSX のカードは `title` を省くのでローカライズされた「Agreement」を得て、Rust のカードは明示的に渡します。これはページが文書の取得に失敗したときに着地する状態であり、ゲートが重要な理由でもあります。ユーザーは空のプロトコルをいつでも拒否でき、決して同意はできないのです。

インタラクション

インタラクティブな例は開閉フラグを `ref` に保ち、同意をページが所有する決定として扱います。同意すると同意を記録してから閉じ、拒否すると拒否を記録してから閉じます。コンポーネント自体は動詞の後に `modelValue` を書き込むことはありません。このカードの Rust 側は上記の宣言的な形です。スナップショットはハンドラーを実行しません。

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const decision = ref("No answer yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Review terms</button>
    <span>{decision.value}</span>
    <HkProtocolModal
      modelValue={open.value}
      title="Terms of service"
      content={"## Short version\n\nUse the service kindly, and keep your key to yourself."}
      onUpdate:modelValue={(value: boolean) => { open.value = value; decision.value = value ? decision.value : "Closed without a decision."; }}
      onAccept={() => { open.value = false; decision.value = "Accepted."; }}
      onDecline={() => { open.value = false; decision.value = "Declined."; }}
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
| `title` | `String` | `undefined` | — |
| `content` | `String` | `""` | — |
| `acceptLabel` | `String` | `undefined` | — |
| `declineLabel` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `width` | `String as PropType<ModalWidth>` | `"48rem"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `boolean` |
| `accept` | — |
| `decline` | — |

### Rust

**プロップ** — `ProtocolModal`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, default false). |
| `title` | `Option<String>` | `None` | Modal title (Vue: `title`, defaulting to the bundle's "Agreement"). |
| `content` | `String` | `""` | The protocol body as markdown (Vue: `content`, default empty). |
| `accept_label` | `Option<String>` | `None` | Accept button label override (Vue: `acceptLabel`). |
| `decline_label` | `Option<String>` | `None` | Decline button label override (Vue: `declineLabel`). |
| `closable` | `bool` | `true` | Allow dismissing without a decision (✕ / overlay / Esc); Vue default true. |
| `width` | `String` | `"48rem".to_string()` | Modal width — a preset or any CSS max-width (Vue default `"48rem"`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (Vue: `update:modelValue`); the shell only ever requests `false`, and the caller decides whether close means decline. |
| `on_accept` | `Option<EventHandler<()>>` | `None` | The Accept verb (gated on content, like Vue's disabled button). |
| `on_decline` | `Option<EventHandler<()>>` | `None` | The Decline verb (always live). |
| `on_copy` | `Option<EventHandler<()>>` | `None` | The Copy verb — the mirror's stand-in for Vue's clipboard + toast service; the host copies `content` (see the header delta). |

<!-- api:end -->

## アクセシビリティ

- 枠は [Modal](./modal.md) のダイアログです。`role="dialog"`、`aria-modal="true"` を持ち、`aria-label` はタイトルから来ます（渡さなければローカライズされた「Agreement」、明示的な空のタイトルは空のままです。Vue の `??` は nullish です）。
- 本文は通常の markdown の出力です。見出し、リスト、強調はネイティブの意味を保つので、スクリーンリーダーのユーザーは見出しで文書を拾い読みできます。プロトコルには太字の段落ではなく本物の見出し（`##`）を入れてください。
- 動詞は footer 帯の中の本物のボタンで、読み取り順に並びます。拒否は視覚的にもタブ順でも同意より先に来て、主の動詞が最後です。
- 無効な同意はネイティブの `disabled` ボタンです。利用不可として読み上げられ、フォーカスもされません。通常の原因は文書の読み込み失敗なので、周囲のページは死んだ動詞でユーザーを推測させず、文書の読み込みに失敗したと伝えるべきです。
- ✕ は答えずに閉じます。これは意図的で、コンポーネントが閉じることを拒否として扱わない理由でもあります。
- Rust は同じ属性に従います。フォーカストラップ、Escape の重複排除、フォーカス復元はモーダルのミラーの `role` / `tabindex` からのみ得られ、Rust のホストはフォーカスを自分で置き、復元します。

## 関連コンポーネント

- [Modal](./modal.md) — このページが土台とする枠、スクローラー、取り消しの契約です。
- [ConfirmDialog](./confirm-dialog.md) — 文書を読む必要がないときの、1 文の決定です。
- [MessageBox](./message-box.md) — 呼び出し元から同意を出すための命令的な双子です。
- [Drawer](./drawer.md) — 文書がページへの関門ではなく付随物であるときのサイドパネルです。
