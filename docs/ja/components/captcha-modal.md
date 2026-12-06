---
title: CAPTCHA モーダル
icon: shield-check
component:
  layer: layer3
  group: auth-identity
  order: 60
  vue: HkCaptchaModal
  rust: CaptchaModal
---

# CaptchaModal

`HkCaptchaModal` は [CaptchaWidget](./captcha-widget.md) のモーダルホストです。要求に応じて開く [Modal](./modal.md) の枠（通常は送信時）で、プロバイダーのウィジェットをプロンプトの行とともに描画し、検証トークンを転送し、プロバイダーがエラーを報告すると自分で閉じ、呼び出し側が自前のメッセージを出せるようにします。

`CaptchaModal` は Rust のミラーで、同じ枠と同じプロンプトを持ち、チャレンジはホストが用意します。

- チェックがフローをある瞬間に中断すべきとき（送信、すでに記入済みのフォームの「続ける」）は、フォームの場所を占めるのではなくモーダルを使います。
- CAPTCHA がフォーム自体のレイアウトの一部で、訪問者に早く見せるべきときはインラインのウィジェットを使います。
- 既定の幅は `30rem` です。枠の既定 `32rem` より 1 段狭く、チャレンジがより引き締まったカードに収まります。

## インポート

```tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CaptchaModal, CaptchaChallenge, CaptchaProvider, CaptchaState
use hikari_components::prelude::*; // CaptchaModalProps, rsx!, VNode
```

`CaptchaModal` は通常の関数 `CaptchaModal(CaptchaModalProps { … })` で、`rsx!` の中では要素形式 `CaptchaModal { … }` になります。描画する枠はすでにミラーされている `feedback::Modal` なので、そのマークアップと Vue の枠のマークアップは `hk-modal*` クラスを共有します。

## 開く、閉じる、プロンプト

`modelValue`（Vue）/ `open`（Rust）が唯一の状態で、制御されます。モーダルが自分から開くことはありません。Vue は `modelValue` が真のあいだだけ内側のウィジェットを描画し、Rust の枠は `open` が偽のとき vnode 全体を空で返します。閉じる要求は ✕、オーバーレイの押下、Escape のいずれかで出され、コンポーネントはそこで止まります。

Vue はその要求を `update:modelValue(false)` として再発行し、ウィジェットがエラーを報告したときは **自分で** 閉じるので、失敗したチャレンジが死んだウィジェット付きのモーダルを画面に残すことはありません。`[D]` Rust の形式はすべての閉じる要求を `on_open_change(false)` で報告し、自分では閉じません。ウィジェットの中にプロバイダーがないため反応すべきエラーチャネルがなく、試行が失敗したかどうかはホストが決めて枠を自分で閉じます。

プロンプトの行は固定の文言（「続けるには下の検証を完了してください」）で、プロップではありません。タイトルはプロップですが、未設定のタイトルは空文字列ではありません。「Security check」にフォールバックし、Vue の検索は nullish なので、明示的に空のタイトルは空のままです。

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";

export default () => (
  <HkCaptchaModal
    modelValue
    siteKey=""
    title="Security check"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    CaptchaModal {
        open: true,
        site_key: String::new(),
    }
}
```

サイトキーが空のとき、どちらのカードも枠の中でウィジェットのプレースホルダーの注意書きを描画します。モーダルが枠で、ウィジェットがその枠がホストするもので、ウィジェット自身の未設定モードがそのまま透けて見えます。Rust のカードにある短く、不格好に見えるスナップショットは **ミラーの不具合であり契約ではありません**。`Modal` ブロックの中の `connect(props, (…).map(…))` が props から転送関数を落として戻り値に置き換えるので、子スロットは `Option<Void>` として届き、枠の内容があるべき場所に `undefined` というテキストを描画します。

## 枠が転送するもの

Vue は 4 つのプロップ（`siteKey`、`provider`、`scriptUrl`、`attempt`）をウィジェットに転送し、その `verify` イベントをそのまま再発行します。`disabled` の転送はなく、モーダルはウィジェットを無効にする手段を持たないので、キーのないデプロイはプレースホルダーモードを通ります。

Rust の形式は代わりにホスト側のチャレンジのボキャブラリーを転送します。`challenges`、`attempt`、`state`、`challenge_content` がすべてウィジェットに届き、`site_key` / `provider` はデータとして一緒に運ばれます。`[D]` `scriptUrl` は Rust のサーフェスにはなく、`verify` / `error` もここではイベントではありません。答えの経路はホストのものです。

`[D]` Rust の形式には、Vue にない **children スロット** が追加されます。プロンプトとウィジェットのあとに `.s-captcha-modal` の中で描画される内容です。Vue の答えの UI はプロバイダーの iframe の中にあり、チャネルを必要としないので、答えの入力欄と送信ボタンはここに置かれます。さらに枠はウィジェットの視覚状態を `.s-captcha-modal` の `data-state` として公開しますが、Vue はそうしません。

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const attempt = ref(0);
const last = ref("no token yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { attempt.value += 1; last.value = `attempt ${attempt.value}`; }}>
      Force a fresh challenge
    </button>
    <span>{last.value}</span>
    <HkCaptchaModal
      modelValue={open.value}
      siteKey=""
      attempt={attempt.value}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onVerify={(token: string) => { last.value = `token ${token}`; }}
      onError={(message: string) => { last.value = `error ${message}`; }}
    />
  </div>
);
```

```hikari rust
let close = use_signal(|| true);
rsx! {
    CaptchaModal {
        open: true,
        site_key: "host-issued".to_string(),
        challenges: vec![CaptchaChallenge::new("H7Q2", 21)],
        attempt: 0,
        state: CaptchaState::Idle,
        width: "30rem".to_string(),
        on_open_change: Some(event_handler(move |_value: bool| close.set(false))),
    }
}
```

## 幅、タイトル、その下の枠

`width` は枠自身のプリセット（`xs` 20rem、`sm` 32rem、`md` 40rem、`lg` 56rem、`xl` 72rem）または任意の CSS `max-width` 値を受け取ります。既定は `30rem` で、CAPTCHA のカードが普通のモーダルより少し狭いのはそのためです。値は枠によって `min(<value>, calc(100% - 2 * var(--viewport-gutter, 16px)))` に制限され、スマートフォンでは枠がボトムシートとしてドッキングします。

`[D]` Rust では枠がホストに委ねているものすべてをモーダルも引き継ぎます。`<Teleport>` がないので、サーフェスは `position: fixed` でその場に描画され、transform された祖先や `contain` された祖先の中に置いてはいけません。ホストのスタッキングコンテキストを越える z 帯もなく、フォーカストラップもなく、退出トランジションもないので `afterLeave` もありません。

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(false);
const trail: string[] = [];

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { open.value = true; }}>Verify to continue</button>
    <HkCaptchaModal
      modelValue={open.value}
      siteKey=""
      title="One more check"
      width="sm"
      onUpdate:modelValue={(value: boolean) => { open.value = value; trail.push(String(value)); }}
      onError={(message: string) => { trail.push(message); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaModal {
            open: true,
            title: Some("One more check".to_string()),
            site_key: String::new(),
            width: "sm".to_string(),
        }
        CaptchaModal { open: false, site_key: String::new() }
    }
}
```

2 つ目の Rust インスタンスは閉じているので何も描画しません。それは枠自身の空 vnode の分岐であり、スタイルされた穴ではありません。上のカードではどれもスナップショット内では閉じられません。スナップショットはハンドラーを決して実行しないので、✕ とオーバーレイはライブなホストが答える要求の経路を描いているだけです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `siteKey` | `String` | — | ✓ |
| `provider` | `String as PropType<HkCaptchaProvider>` | `"turnstile"` | — |
| `scriptUrl` | `String` | `undefined` | — |
| `attempt` | `Number` | `0` | — |
| `title` | `String` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"30rem"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `boolean` |
| `verify` | `string` |
| `error` | `string` |

### Rust

**プロップ** — `CaptchaModal`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Header title; unset falls back to the catalog's "Security check" (Vue: `title ?? t(...)`). |
| `width` | `String` | `"30rem".to_string()` | Named preset (`xs`…`xl`) or any CSS max-width (Vue's `HkCaptchaModal` default is `30rem`). |
| `site_key` | `String` | `""` | Forwarded to the widget (Vue: `siteKey`). |
| `provider` | `CaptchaProvider` | `CaptchaProvider::Turnstile` | Forwarded to the widget (Vue: `provider`). |
| `attempt` | `u32` | `0` | Forwarded to the widget: bumping it rotates the challenge (&#91;D3&#93; of the widget mirror). |
| `challenges` | `Vec<CaptchaChallenge>` | `[]` | Forwarded to the widget: the host's challenge list. |
| `state` | `CaptchaState` | `CaptchaState::Idle` | Forwarded to the widget: the controlled visual state. |
| `challenge_content` | `Option<Element>` | `None` | Forwarded to the widget: a host-painted challenge that wins over `challenges`. |
| `children` | `Element` | `(empty)` | Host content rendered inside `.s-captcha-modal` after the widget (&#91;D4&#93;): the answer field / submit button the provider iframe used to own. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (Vue: `update:modelValue`); the modal only ever requests `false` (✕, overlay click or Esc), and the host owns `open`. |

<!-- api:end -->

## アクセシビリティ

- 枠は `role="dialog"` と `aria-modal="true"` を持ち、タイトルからアクセシブルな名前を取ります。タイトルが空でフォールバックもない CAPTCHA モーダルは名前なしになってしまいます。「Security check」への nullish フォールバックが、それを事故で起こさないようにしています。
- Vue はモーダルのフォーカストラップを実行します。Tab は枠の中にとどまり、フォーカスは開いたときに入り、閉じたときに開いた要素へ戻ります。Rust の枠は ARIA 属性と `tabindex="-1"` は備えますが、トラップもフォーカス管理もないので、Rust のホストが自分でフォーカスを置き、戻します。
- Escape が枠に届くのは `closable`（既定）が真のあいだだけです。Vue ではキーはルートで読まれ、すでに `preventDefault` を呼んだ入れ子のコントロールには譲ります。Rust ではトラップがないので、フォーカスがダイアログの中にあるあいだしか見えません。
- プロバイダーが自前の iframe の中で描画するので、チャレンジの内部のキーボード経路は Cloudflare か Google のものです。モーダルもウィジェットも、その周りにランドマークやラベルを追加しません。
- エラー時の自動クローズは静かです。モーダルが消えたことを告げるものは何もありません。聞こえる失敗メッセージが必要なホストは、閉じたあとに自前のライブ領域を描画してください。
- Rust の children スロットが答えの入力欄の置き場所であり、その欄は Rust の形式で唯一キーボードから到達できる CAPTCHA の入力です。プレースホルダーではなく、本物の `<label>` を付けてください。

## 関連コンポーネント

- [CaptchaWidget](./captcha-widget.md) — このモーダルがホストするウィジェット、およびそのインラインの代替。
- [Modal](./modal.md) — 土台の枠。独自の幅、パディング、閉じる契約を持ちます。
- [AuthSubmitButton](./auth-submit-button.md) — 送信時にこのモーダルを開く送信コントロール。
