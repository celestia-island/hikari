---
title: モーダル
icon: app-window
component:
  layer: layer2
  group: dialogs
  order: 10
  vue: HkModal
  rust: Modal
---

# Modal

`HkModal` はライブラリのウィンドウの枠です。薄暗くぼかしたバックドロップの上に中央寄せしたダイアログで、タイトルバー、スクロールする本文、任意のフッター帯を備え、その背後にウィンドウレイヤーの仕組み一式を載せています。フォーカストラップ、Escape とオーバーレイによる閉じる操作、戻るジェスチャーが消費する履歴エントリー、他のサーフェスとの z バンド、内容に応じて高さが変わるモーフです。ライブラリの中でトースト以外のすべてのダイアログが、この枠の上に組み立てられています。

- ページが再び意味を持つ前にタスクを終えなければならないときは、いつでもこれを使ってください。フォーム、設定のパネル、破壊的な選択などです。ページが使えるままの状態で読めるものは、ここではなくポップオーバーに属します。
- スマートフォンでは同じ枠がボトムシートとしてドッキングする（768px 未満）ので、1 つのコンポーネントで両方の形態をカバーします。[Drawer](./drawer.md) は意図的に側面に置くパネルで、[AdaptiveDialog](./adaptive-dialog.md) はビューポートの幅でこの枠とドロワーを選ぶラッパーです。
- Rust の `Modal` は 2 層の契約（マスクと枠）で、teleport せずに**その場で**レンダリングされ、スタック、フォーカス、モーションの仕組みを持ちません。3 番目の節が、ホストに委ねるものを正確に列挙しています。

## インポート

```tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Modal, ModalAction, ModalActionVariant
use hikari_components::prelude::*; // ModalProps, rsx!, VNode, Element, EventHandler, KeyboardEvent, MouseEvent
use hikari_components::utils::HkPad; // the named padding step the `padding` prop takes
```

Rust の形式は通常の関数 `Modal(ModalProps { … })` です。`rsx!` の中ではどのプロップも省略でき、閉じた状態のデフォルトは何もレンダリングしません。クレートの glob の外にあるプロップの型は `HkPad` だけです。プレリュードではなく `hikari_components::utils` にあるので、`padding: Some(HkPad::Lg)` を設定するホストには 3 行目のインポートが必要です。

## 制御された開閉と、閉じる操作の意味

状態は `modelValue` だけです。コンポーネントは自分では決して閉じません。✕（`closable` が false のときは隠されます）、オーバーレイの押下、Escape キーはすべて `false` で `update:modelValue` を発火し、呼び出し側がプロップを書き戻すまでダイアログは画面に残ります。どのサーフェスが求めたとしても、チャネルは `update:modelValue` の 1 つだけです。別の `close` イベントはありません。

枠の内側の押下はオーバーレイに決して届きません（枠が伝播を止めます）ので、フォームのフィールドをクリックしても閉じる操作にはなりません。Escape はルートで読まれ、すでにキーを消費した入れ子のコントロール（`event.defaultPrevented`）はそれを保持します。ダイアログの中のピッカーが、下のウィンドウを閉じさせずに Escape を所有できます。

`surfaceTitle` はダイアログのアクセシブル名（`aria-label`）で、`title` に勝ちます。ヘッダーのないウィンドウ（ライトボックスやグラフ）は、サーフェスに名前が残るようにこれを渡します。`title` は見える `h2` も埋めます。`[D]` 2 つの名前は効果が同一ではありません。Vue では `surfaceTitle` が、モーダルスタックのパンくずが並べるポップアップマネージャーのレイヤーにもラベルを付けますが、Rust 形式にはスタックがないので、そこでは `aria-label` に届くだけです。

```hikari tsx
import { HkModal } from "@celestia-island/hikari";

export default () => (
  <HkModal modelValue title="Rename project" surfaceTitle="Rename project" onUpdate:modelValue={() => {}}>
    <p>The name is shown in every list, mention and export.</p>
  </HkModal>
);
```

```hikari rust
rsx! {
    Modal {
        open: true,
        title: Some("Rename project".to_string()),
        surface_title: Some("Rename project".to_string()),
        "The name is shown in every list, mention and export."
    }
}
```

どちらのカードも開いた枠を静的に表示しています。スナップショットは閉じる経路を決して実行しないので、✕ はそこに描かれるだけです。TSX のカードでは、スナップショットがレンダリングされているあいだ押下に応答するものがありません。`onUpdate:modelValue` を `ref` に配線すると（下のインタラクションの例を参照）、✕、マスク、Escape のすべてがそれを閉じます。

## 幅、パディング、フッター帯

`width` は名前付きのプリセット（`xs` 20rem、`sm` 32rem（デフォルト）、`md` 40rem、`lg` 56rem、`xl` 72rem）か、任意の CSS の `max-width` 値（`"560px"`、`"50%"`）を受け取ります。どちらの形式も、まずプリセットを解決してから結果を `min(<value>, calc(100% - 2 * var(--viewport-gutter, 16px)))` で上限を付け、枠が端から端まで広がらないようにします。≤767px のスタイルシートのルールが上限を全幅で上書きするのは、意図されたスマートフォンのレイアウトです。プリセットでも長さでもない値（迷い込んだ `"wide"`）はそのまま渡され、ブラウザがそれを捨てて枠がビューポートいっぱいに広がります。Vue は開発ビルドでそれを一度警告しますが、Rust 形式は沈黙します。

`padding` は**本文だけ**を調整します。共有の `--hk-pad` トークン（`none` / `xs` / `sm` / `md` / `lg`）を書き込み、スタイルシートの 1.5rem の本文のパディングに勝ります。Rust 側ではプロップは `Some(HkPad::Sm)` で、型は別にインポートします（上記参照）。下の例ではフェンスをプレリュードの内側に保つため、これを省略しています。タイトルバーとフッターは自前のテーマトークンを保つので、ホストが本文を詰めてもヘッダーを事故で潰すことはありません。

`bodyFill` は本文の高さの意味を変えます。オフ（デフォルト）では、本文は内容に合わせてサイズを決め、`max-height: 70vh` を超えるとスクロールします。オンにすると、本文の高さは**内容が分け合う予算**になります。スクロールコンテナとその内側が flex 列になるので、`flex: 1 1 auto; min-height: <floor>` を持つ子は本文にあるスペースをすべて取り込み、ウィンドウが低くなるにつれてそれを手放します——本文がスクロールするのは、すべての子が下限に達してからだけです。これは、内容がビューポート大の面（画像ビューアーやエディター）で、その面がまだ縮められるうちはスクロールさせたくないウィンドウのためのものです。それ以外のウィンドウは、内容に合わせたサイズの本文のままです。 `windowed` はこれと組み合わせられます——行のラッパーは自身の高さを保ち、本文がスクロールします。埋める本文は flex 列であり、そこではマージンは決して折り畳まれません。素のスタックのリズム（`> * + *` のマージン規則）はそのまま当てはまり、兄弟間のマージンを自分で設定するコンシューマーは、それがこのリズムに加算されるのを見ます（埋める本文は通常ひとつの表面です）。

フッターは優先順に 4 つのうちの 1 つです。`footer` スロットはそのままレンダリングされます。そうでなければ `footerActions` が与えられた順の小さなボタンとしてレンダリングされます。`footerLead` スロットはその同じ行のインライン方向の開始端に置かれ、アクションはインライン方向の終端に固定されます。どれもなければフッター帯そのものがありません（枠線だけの空の帯ではありません）。フッターのアクションの `variant` は `secondary` がデフォルトで、`primary` / `danger` / `ghost` / `outline` を受け付け、さらに独自の `loading` と `disabled` を持ちます。

```hikari tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";

const actions: ModalAction[] = [
  { label: "Cancel", variant: "ghost" },
  { label: "Delete", variant: "danger" },
  { label: "Move", variant: "primary" },
];

export default () => (
  <HkModal
    modelValue
    title="Move 3 files"
    width="md"
    footerActions={actions}
    v-slots={{ footerLead: () => <span>3 of 40 selected</span> }}
    onUpdate:modelValue={() => {}}
  >
    <p>The destination keeps the current folder structure.</p>
  </HkModal>
);
```

```hikari rust
let actions = vec![
    ModalAction { label: "Cancel".to_string(), variant: ModalActionVariant::Ghost, ..Default::default() },
    ModalAction { label: "Delete".to_string(), variant: ModalActionVariant::Danger, ..Default::default() },
    ModalAction { label: "Move".to_string(), variant: ModalActionVariant::Primary, ..Default::default() },
];
rsx! {
    Modal {
        open: true,
        title: Some("Move 3 files".to_string()),
        width: "md".to_string(),
        footer_actions: Some(actions),
        footer_lead: Some(rsx! { span { "3 of 40 selected" } }),
        "The destination keeps the current folder structure."
    }
}
```

## ヘッダー：縮むタイトル、そのメタデータ、アクション

タイトルが何かをヘッダーの外へ押し出すことはありません。タイトルは `min-width: 0` の flex アイテムなので、長い名前は縮んで省略記号で終わり、アクションと ✕ はインライン方向の終端に固定されたままです。`headerMeta` は、タイトルを修飾するチップ——ファイルの種類とサイズ——をタイトルの直後に、タイトル群のインライン方向の終端として置き、群が 1 つの単位として読めるようにします（`title [image/png] [4.7 MiB] …… [actions] [✕]`）。`headerActions`（アイコンボタン、ステータスピル）は閉じるボタンの直前、インライン方向の終端に留まり、`headerLead` はタイトルの前に置かれます。ヘッダーがレンダリングされるのは、`title`、`closable`、または `headerActions` 以外のヘッダースロットのいずれかがそれを埋めるときだけです（`headerActions` は、すでに表示されているヘッダーを飾るものです）。

```hikari tsx
import { HkModal, HkTag } from "@celestia-island/hikari";

export default () => (
  <HkModal
    modelValue
    title="橘子洲头.png"
    v-slots={{
      headerMeta: () => (
        <>
          <HkTag variant="default" size="sm">image/png</HkTag>
          <HkTag variant="default" size="sm">4.7 MiB</HkTag>
        </>
      ),
    }}
    onUpdate:modelValue={() => {}}
  >
    <p>A window whose body sizes to this sentence.</p>
  </HkModal>
);
```

```hikari rust
rsx! {
    Modal {
        open: true,
        title: Some("橘子洲头.png".to_string()),
        header_meta: Some(rsx! {
            Tag { "image/png" }
            Tag { "4.7 MiB" }
        }),
        body_fill: true,
        div { style: "flex: 1 1 auto; min-height: 18rem", "A surface that fills the body" }
    }
}
```

## 枠が載せるランタイムと Rust のサブセット

マークアップに加えて、Vue の枠はウィンドウレイヤーの仕組みを動かします。ポップアップマネージャーの z バンド（オーバーレイが下、枠が上で、サーフェスが重なるたびに両方の番号が振り直されます）、Tab のフォーカストラップで、開いたときに最初のフォーカス可能な要素にフォーカスし、閉じたときに開いた要素へフォーカスを戻します。`backGuard` の履歴エントリーにより、ブラウザの戻るジェスチャーがページを離れる代わりにウィンドウを閉じます。離脱トランジションのあいだの内容の保持、内容に合わせて枠を飛ばさずに拡大縮小するサイズのモーフ、離脱アニメーションが終わったあとの `afterLeave` です。`backGuard` は true がデフォルトで、`closable` と併せてのみ意味を持ちます。Escape を拒むウィンドウは戻るジェスチャーを飲み込むことも拒みます。

内容に関する 2 つのオプションは Vue 専用です。`draggable` はヘッダーを、デスクトップの枠を動かすつかみ手に変えます（スマートフォンのシートは決してドラッグしません）。`windowed` と `overscanScreens` はスクロールする本文の中でビューポートの近くの子だけをレンダリングし、`autoFollow` はストリーミングする本文を下端に固定します。追従中はローカライズされた「Auto」タグが、ユーザーがスクロールで離れると下端へ戻る FAB が表示されます。

**[D]** Rust の `Modal` は枠の契約を鏡写しにし（同じ `.hk-modal-*` クラス、`HkModal.scss` からコンパイルされた同じスタイルシート）、そのランタイムを一切持ちません。`position: fixed` で `<Teleport>` なしにその場でレンダリングするので、ホストは transform や `contain` のある祖先の外に保つ必要があります。z バンドを持たないので、何が上に描かれるかは DOM の順序とホストのスタッキングコンテキストが決めます。Escape は Vue とまったく同じく `.hk-modal-root` に束縛されますが、フォーカストラップがないので、ダイアログは内側の何かがフォーカスを保持しているあいだしかキーを受け取りません。したがって Rust のホストは、枠にフォーカスする（`tabindex="-1"`）か、Escape を自分で配線するかです。`afterLeave` はなく（離脱のドライバーもありません）、戻るガードもドラッグもウィンドウ化も自動追従もありません。

Rust 側の `footerActions` は、任意の `on_click` を持つデータです。ハンドラーは鏡写しの `Button` に配線されますが、スナップショットはそれを実行しません。`on_close` は ✕、オーバーレイの押下、Escape で共有されます。

```hikari rust
// A controlled Rust window is a Signal<bool> the host owns: both closure
// channels get their own clone, and `open: opened.read()` is what the
// component renders from. Nothing inside Modal flips that flag.
let opened = use_signal(|| true);
let dismiss_sink = opened.clone();
let reopen_sink = opened.clone();
rsx! {
    Modal {
        open: opened.read(),
        title: Some("Release notes".to_string()),
        width: "lg".to_string(),
        on_close: Some(event_handler(move |_event: MouseEvent| dismiss_sink.set(false))),
        Button {
            onclick: Some(event_handler(move |_event: MouseEvent| reopen_sink.set(true))),
            "Reopen"
        }
    }
}
```

押下は信号を `false` にします。開き直された枠は、ホストが `true` を書き戻すまで空の vnode をレンダリングします。これは Vue のプロップと同じ呼び出し側が所有する契約です。静的なスナップショットでは何も動かないので、カードは「Reopen」ボタンの周りに開いた枠を描きます。

## インタラクション

インタラクティブな例は `modelValue` を `ref` に保ちます。✕、マスク、Escape はすべて `false` を発火し、ホストがそれを書き戻し、枠はその離脱のあとにアンマウントされます。このカードの Rust 側は上の宣言的な形です。スナップショットには実行するハンドラーがありません。

```hikari tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

const actions: ModalAction[] = [
  { label: "Later", variant: "ghost", onClick: () => { open.value = false; } },
  { label: "Save", variant: "primary", onClick: () => { open.value = false; } },
];

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open dialog</button>
    <HkModal
      modelValue={open.value}
      title="Publish changes"
      width="sm"
      footerActions={actions}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    >
      <p>Press the ✕, the backdrop or Escape to dismiss; focus returns to the opener.</p>
    </HkModal>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"32rem"` | — |
| `contentClass` | `String` | `undefined` | — |
| `surfaceTitle` | `String` | `undefined` | — |
| `closeLabel` | `String` | `undefined` | — |
| `footerActions` | `Array as PropType<ModalAction[]>` | `undefined` | — |
| `windowed` | `Boolean` | `false` | — |
| `overscanScreens` | `Number` | `1` | — |
| `autoFollow` | `Boolean` | `false` | — |
| `backGuard` | `Boolean` | `true` | — |
| `draggable` | `Boolean` | `false` | — |
| `bodyFill` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**プロップ** — `Modal`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Header title (`hk-modal-title`). |
| `closable` | `bool` | `true` | Render the ✕ and allow overlay-click close (Vue default true). |
| `padding` | `Option<HkPad>` | `None` | Body container-padding override (`--hk-pad`); unset keeps the sheet's own body padding. |
| `width` | `String` | `"32rem".to_string()` | Named preset (`xs`…`xl`) or any CSS max-width value (default `"32rem"`). |
| `content_class` | `String` | `""` | Extra class appended to the `.hk-modal-content` frame so hosts can restyle the surface without forking the modal. |
| `surface_title` | `Option<String>` | `None` | Accessible name for header-less surfaces; takes precedence over `title` for `aria-label`. |
| `footer_actions` | `Option<Vec<ModalAction>>` | `None` | Footer buttons rendered when no `footer` slot is provided. |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `header` | `Option<Element>` | `None` | Header slot body rendered inside `hk-modal-subheader`. |
| `header_lead` | `Option<Element>` | `None` | Header lead slot (inline-start of the title bar). |
| `header_actions` | `Option<Element>` | `None` | Header actions slot (inline-end, before the close button). |
| `header_meta` | `Option<Element>` | `None` | Header metadata slot (Vue `headerMeta`): chips that qualify the title (a file's type and size), rendered right after the title as the title cluster's inline-end edge; the header wears `hk-modal-header--meta` while it is present. |
| `body_fill` | `bool` | `false` | Let the body FILL its height instead of sizing to its content (Vue `bodyFill`, default false): the frame is marked `data-body-fill=""` and the mirrored sheet turns the body's scroller and inner into flex columns, so a child with `flex: 1 1 auto; min-height: <floor>` takes the room the body has. |
| `footer` | `Option<Element>` | `None` | Custom footer content (wins over `footer_actions`). |
| `footer_lead` | `Option<Element>` | `None` | Footer lead slot (inline-start of the footer row). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Esc). |
| `close_label` | `Option<String>` | `None` | Accessible name of the header's ✕ button (Vue `closeLabel`). |
| `backdrop` | `Option<Element>` | `None` | Window-level material layer (Vue: the `backdrop` slot). |
| `draggable` | `bool` | `false` | Make the header a grab handle that moves the frame (Vue `draggable`, default false). |
| `instance_key` | `String` | `""` | The per-instance identity the drag latch is keyed by (the `scene/node_canvas.rs` pattern). |
| `shift_x` | `Option<f64>` | `None` | Horizontal drag shift in px (Vue: `dragShift.value.x`), rendered as `--hk-modal-shift-x`. |
| `shift_y` | `Option<f64>` | `None` | Vertical drag shift in px (Vue: `dragShift.value.y`), rendered as `--hk-modal-shift-y`. |
| `on_drag_shift` | `Option<EventHandler<(f64, f64)>>` | `None` | Fired while a drag publishes a new shift: `(x, y)` in px, already resolved against the shift the press started from (Vue: `dragShift.value = { x, y }`). |
| `windowed` | `bool` | `false` | &#91;carrier&#93; Virtualize the scrolling body (Vue `windowed`). |
| `overscan_screens` | `i32` | `1` | &#91;carrier&#93; How many viewports of overscan the windowing above reads (Vue `overscanScreens`, default 1). |
| `auto_follow` | `bool` | `false` | &#91;carrier&#93; Keep a streaming body pinned to the bottom (Vue `autoFollow`). |
| `back_guard` | `bool` | `true` | &#91;carrier&#93; Consume the system back gesture while open (Vue `backGuard`, default true; only meaningful together with `closable`). |

<!-- api:end -->

## アクセシビリティ

- 枠は `aria-modal="true"` を持つ `role="dialog"` で、`aria-label` はまず `surfaceTitle` から、次に `title` から取ります。どちらもないダイアログには**アクセシブル名がありません**。クロームだけのウィンドウでも、2 つのうちどちらかを渡してください。
- Vue は枠の中で Tab をトラップし、開いたときにフォーカスをその中へ移し、閉じたときに以前フォーカスされていたものへ戻します。その復元は finalize の縁、つまり離脱アニメーションのあとに行われます。Rust の枠は `role` / `aria-modal` / `aria-label` の属性と `tabindex="-1"` を出荷しますが、トラップもフォーカス管理も持ちません。ホストがフォーカスを置き、復元する必要があります。
- Escape が閉じるのは `closable` のあいだだけです。Vue はキーをルートで読み、処理したら飲み込み（ページレベルの Escape のリスナーは 2 度目の動作を見ません）、すでに `preventDefault` を呼んだ入れ子のコントロールに譲ります。Rust の枠はルートの押下処理を鏡写しにしますが、トラップがないのでフォーカスがダイアログの内側にあるあいだしか Escape を見ません。
- ✕ は i18n キー `hikari::modal.close`（「Close」）で名指される本物のボタンです。Vue はさらに、より具体的な文言（「Dismiss message」）のための `closeLabel` を受け付けますが、Rust 形式は常にローカライズされたデフォルトを使います。
- オーバーレイは素の `div` で、フォーカス可能な要素ではありません。ポインターによる閉じる操作専用で、同じ結果へのキーボードの経路は Escape です。オーバーレイの押下は `closable` で制御されるので、閉じられないウィンドウが迷い込んだタップで閉じられることはありません。
- 開いているあいだ、Vue は履歴エントリー（`backGuard`）を積むので、システムの戻るジェスチャーが最上位のウィンドウを閉じます。閉じたときに解放され、閉じられないウィンドウではスキップされます。果たせないジェスチャーを飲み込んではならないからです。

## 関連コンポーネント

- [AdaptiveDialog](./adaptive-dialog.md) — 同じ契約ですが、スマートフォンではこの枠ではなくドロワーをレンダリングします。
- [ConfirmDialog](./confirm-dialog.md) — この枠の上に組んだ 24rem の確認で、閉じる経路がキャンセルに配線されています。
- [Drawer](./drawer.md) — 端にドッキングするウィンドウ。サーフェスが中央ではなく側面から来るべきときに使います。
- [ProgressDialog](./progress-dialog.md) — シングルトンのサービスが動かす、閉じられない進捗のウィンドウ。
- [MessageBox](./message-box.md) — コンポーネントをレンダリングしない呼び出し側のための命令的な確認の API。
- [Popover](./popover.md) — ページが使えるまま背後の面のための、アンカー付きのレイヤー。
