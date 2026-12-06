---
title: 認証ハンドオフ
icon: log-out
component:
  layer: layer3
  group: auth-identity
  order: 30
  vue: HkAuthHandoff
---

# AuthHandoff

`HkAuthHandoff` は **フォームではない** サインイン画面です。ブラウザーが中央ログインへ離れる前の中継スプラッシュ、コールバックを交換しているあいだの「完了処理中」の状態、そして 4 つの終状態（success、failed、expired、forbidden）を描きます。認証カードの文法（ロゴ、タイトル、説明）を [AuthScreen](./auth-screen.md) に載せたもので、`status` という 1 つのプロップだけで全体が決まります。

- サインインのステップにフィールドがないときは常に使います。シングルサインオンのリダイレクト、OAuth のコールバックハンドラー、トークン交換がすでに終わったあとにユーザーが着地するページなどです。
- **制御型** のコンポーネントです。URL を組み立てることも、トークンを読むこともありません。ホストが `href` を渡すか（`redirect` イベントで自分で遷移するか）し、`retry` と `back` が何を意味するかを決めます。
- フィールドを持つサーフェスは [AuthCard](./auth-card.md) です。このコンポーネントは状態を描くだけです。

このコンポーネントは **Vue 専用** です。Rust クレートには `AuthHandoff` のミラーはありません。

## インポート

```tsx
import {
  HkAuthHandoff,
  type HkAuthHandoffAction,
  type HkAuthHandoffStatus,
} from "@celestia-island/hikari";
```

`status` が唯一の必須プロップです。それ以外にはすべて既定値があり、その既定値がこのコンポーネントを自己完結させています。`title` は `hikari::authHandoff.*` バンドルの状態コピーにフォールバックし、`delayMs` は `0`、`actions` は `failed` / `expired` / `forbidden` では `["back"]` に、他の 3 つの状態ではボタンなしにフォールバックします。

## 6 つの状態

`status` は `"redirecting" | "completing" | "success" | "failed" | "expired" | "forbidden"` のいずれかで、3 つの独立したことを決めます。

- **コピー** — 既定のタイトルはバンドルから来ます（「サインインへリダイレクトしています…」「サインインを完了しています…」「サインインしました」「サインインを完了できませんでした」「セッションの有効期限が切れました。続けるにはサインインしてください。」「このページへのアクセス権がありません」）。`title` を渡すと完全に上書きされ、`description` を渡すとその下に 1 行追加されます。
- **ライブ領域** — `redirecting` と `completing` は一時的な状態です。ルートは `aria-live="polite"` 付きの `role="status"` になり、`is-transient` クラスを帯び、本文には中央寄せのスピナーが描かれます。`success`、`failed`、`expired`、`forbidden` は終状態で、スピナーはなく、3 つの拒否状態はルートを `role="alert"` に切り替えます。
- **本文** — 一時的な状態ではスピナー、`success` では成功バッジ（同じバンドルのコピーで名付けられ、`title` も渡されたときだけ表示）、それ以外ではアクション行です。

ルートは `hk-auth-handoff--<status>` も帯びるので、ホストのスタイルシートは個々の状態を対象にできます。拒否された説明（failed、expired、forbidden）はサブタイトルとしては描画されません。ルートがすでにアナウンスを担っているため、ライブ領域を切ったエラーの [Alert](./alert.md) として描画されます。

### `forbidden` — サインイン済みだが、ここへのアクセスが許されていない

`forbidden` は、**サインイン済み** でありながら、それでもこのサーフェスを開くことが許されない呼び出し手のための状態です。管理者専用のページ、別のテナント、プランに含まれない機能などがそれにあたります。`failed` と意図的に同じシェルとカード文法を共有し（1 つのコンポーネント、アクセス拒否のサーフェスは 2 つ目を作らない）、ファミリーのエラー文法に従います。タイトル、読める 1 行、復帰のためのアクションです。既定のアクション集合は `["back"]` です。再試行は権限を付与できません。だから再試行は、2 度目の試みで実際に解消しうる拒否に対して、ホストが明示的に選ぶもの（`actions={["retry", "back"]}`）なのです。

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";

export default () => (
  <HkAuthHandoff
    status="forbidden"
    title="Administrators only"
    description="This page needs the admin role. Ask a workspace owner to grant it."
    onBack={() => { window.location.assign("/"); }}
  />
);
```

プロバイダーのコードとして返ってきた拒否は、共有の表と組み合わせると読みやすくなります。`description={oauthErrorLine(code, t)}`（[ログインモード](./layer3/login-modes.md#sign-in-error-codes) を参照）

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={stack}>
    <HkAuthHandoff status="redirecting" title="Redirecting to sign-in…" />
    <HkAuthHandoff status="completing" title="Completing sign-in…" />
  </div>
);
```

シェルが `min-height: 100dvh` を要求するので、その列にある各カードはページサイズのブロックになります。ホストは一度にちょうど 1 つをマウントし、この文書のように並べるのはドキュメント内だけです。

## リダイレクトの契約

`redirecting` だけが自ら動作する状態です。マウント時、および `status`、`href`、`delayMs` が変わるたびに、コンポーネントは `delayMs` ミリ秒のタイマーを仕掛け、そのあと次のことをします。

1. 対象（`href`、渡されていなければ空文字列）付きで `redirect` を発行します。
2. ハンドラーが返した値を読みます。`emit()` は戻り値を返せないので、生のリスナーはコンポーネントの vnode から直接呼ばれ、**`false` が拒否** になります。取り消すにはハンドラーが `return false` する必要があります。
3. 何も拒否せず `href` が設定されていれば、`window.location` に代入します。

`href` がないとき、コンポーネントは何も遷移せず、ホストが `redirect` ハンドラーの中で移動を行います。タイマーはアンマウント時にクリアされるので、離れていったスプラッシュが後から発火することはありません。

`[D]` `redirect` の拒否が働くのは、直接 `false` を返したときだけです。ブロック本体のアロー関数として書かれ何も返さないハンドラーは拒否せず、戻り値を握りつぶすラッパーで登録されたものも拒否できません。
```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import { ref } from "vue";

const target = ref("/login");
const note = ref("Navigation is vetoed below, so this panel stays put.");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkAuthHandoff
      status="redirecting"
      href={target.value}
      delayMs={60000}
      description={note.value}
      onRedirect={(href: string) => {
        note.value = `Would have navigated to ${href}`;
        return false;
      }}
    />
  </div>
);
```

この例が長い `delayMs` を使っているのは、読んでいる途中でプレビューが遷移しないようにするためです。タイマー発火後も画面にとどまるのは拒否のおかげです。

## アクション、スロット、retry / back の動詞

`actions` は組み込みボタンのリストで、描画順に並び、`"retry" | "back"` から取ります。各要素はバンドルからラベルを取った [Button](./button.md)（「もう一度試す」／「サインインに戻る」）になり、failed / expired / forbidden の既定の形でのみ先頭が `primary` として読まれ、それ以外はすべて `secondary` です。

`actions` スロットが完全に優先します。ホストが指定したときは、組み込みのリストはまったく描画されません。`header` と `footer` はシェルに転送され、ブランドの帯やリンクの組をハンドオフのページに加える手段になります。

`retry` と `back` はただのイベントです。何を意味するかは完全にホストの裁量です。通常、retry は交換をやり直し、back はサインインページへ戻ります。

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import { ref } from "vue";

const status = ref<"failed" | "expired" | "forbidden">("failed");
const trail = ref("no action yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <div style={{ display: "flex", gap: "8px" }}>
      <button type="button" onClick={() => { status.value = "failed"; }}>failed</button>
      <button type="button" onClick={() => { status.value = "expired"; }}>expired</button>
      <button type="button" onClick={() => { status.value = "forbidden"; }}>forbidden</button>
      <span>{trail.value}</span>
    </div>
    <HkAuthHandoff
      status={status.value}
      description="The provider did not return a usable assertion."
      onRetry={() => { trail.value = "retry"; }}
      onBack={() => { trail.value = "back"; }}
    />
  </div>
);
```

## The screen is optional

The component brings its own screen by default: `HkAuthScreen` around the card, which is where the `min-height: 100dvh`, the header strip and the footer come from. A host that **already** owns the page — an app shell with its own `<main>`, a login page that wraps the card in its own `AuthScreen`, a stage that swaps hand-off states in place — passes `screen={false}`; leaving the default on nests two shells, which is two `100dvh` rows and a second `<main>` landmark in one document (celestia-erp #403 R2/R3: 996px of page in a 900px viewport).

`screen={false}` renders the card and nothing else:

- the same state root — `hk-auth-handoff--<status>`, the `is-transient` class, `role="status"` / `role="alert"` and the polite live region — so every status, action and announcement behaves exactly as it does on the full screen;
- **no** `HkAuthScreen`, therefore **no** `<main>`, no header strip, no footer and no `100dvh` of its own; the card is the only element the component renders;
- the `header` and `footer` slots are not rendered — there is no shell to feed, so that chrome belongs on your screen. The `actions` slot still lands, because it belongs to the card.

The live region stays the card's own: the card is the element that changes when `status` changes, so the host screen needs none — and must not wrap a second one around it, or every flip is announced twice.

```hikari tsx
import { HkAuthHandoff, HkAuthScreen } from "@celestia-island/hikari";
import { ref } from "vue";

const status = ref<"failed" | "expired" | "forbidden">("failed");

export default () => (
  <HkAuthScreen>
    {{
      header: () => <strong>Workspace</strong>,
      default: () => (
        <HkAuthHandoff status={status.value} screen={false} onBack={() => { /* route away */ }} />
      ),
    }}
  </HkAuthScreen>
);
```

The same shape inside a host shell that brings its OWN landmark is the erp case — the host's `<main>` is the only one on the page:

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";

export default () => (
  <main class="app-stage">
    <HkAuthHandoff status="forbidden" screen={false} description="This page needs the admin role." />
  </main>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `status` | `String as PropType<HkAuthHandoffStatus>` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `logoSrc` | `String` | `undefined` | — |
| `href` | `String` | `undefined` | — |
| `delayMs` | `Number` | `0` | — |
| `actions` | `Array as PropType<readonly HkAuthHandoffAction[]>` | `undefined` | — |
| `screen` | `Boolean` | `true` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `redirect` | `string` |
| `retry` | — |
| `back` | — |

<!-- api:end -->

## アクセシビリティ

- ライブ領域はカードのルートにあり、その politeness は状態に従います。一時的なあいだは `polite`、成功時は追加なし、失敗、期限切れ、禁止は `role="alert"`（暗黙に assertive）です。失敗の説明は意図的に **2 つ目のライブ領域を開きません**。内側のエラーアラートは `ownsLiveRegion={false}` を持ちます。そのため状態の反転は 1 回だけ読み上げられます。
- `role="status"` と `role="alert"` は状態をまたいで同じ要素から出るので、状態の変化はその要素のロールとテキストの同時の変化になります。マウント済みのインスタンスで `status` を差し替えるホストは変化ごとに 1 回のアナウンスを得て、状態ごとに再マウントするホストはそのたびに新しい領域を得ます。
- ロゴは構造上装飾です。`alt=""` と `aria-hidden="true"` を持つ `<img>` なので、カードのアクセシブルな名前をタイトルと奪い合うことはありません。
- 成功バッジはカード内の素のテキストで、ライブ領域ではありません。フォーカスや読み上げ順がそこに達したときにだけカードの本文の一部として読み上げられます。
- アクションボタンは本文のあとに読み上げ順で並ぶ普通のボタンです。フォーカス管理はなく、マウント時に何もフォーカスされず、アンマウント時に何も復元されません。そのため imperative に遷移するホストは、遷移先のページでフォーカスがどこに落ちるかを考えるべきです。
- 一時的な状態が描くスピナーは、ロールもテキストもない `<div>` です。装飾であり、アナウンスはカード自身のライブ領域から来ます。リダイレクト待ちのあいだ、カードに「ビジー」状態はありません。
- リダイレクトのタイマーは支援技術からは見えません。「N 秒後に移動します」と告げるものは何もありません。それを求めるホストは自前のカウントダウンを `description` として描画し、`delayMs` をそれに合わせてください。

## 関連コンポーネント

- [AuthScreen](./auth-screen.md) — この画面が組み立てられているシェル。
- [AuthCard](./auth-card.md) — フィールドを持つサーフェス向けの、同じカード文法。
- [Alert](./alert.md) — 失敗、期限切れ、禁止のハンドオフが説明として描画するエラー行。
- [ログインモード](./layer3/login-modes.md#sign-in-error-codes) — RFC 6749 / OIDC のエラーコード表と `oauthErrorText`。
- [Button](./button.md) — 組み込みの `retry` / `back` アクションが使うボタン。
