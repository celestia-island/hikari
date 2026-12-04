---
title: AuthSubmitButton 認証送信ボタン
icon: circle-arrow-right
component:
  layer: layer1
  group: buttons
  order: 70
  vue: HkAuthSubmitButton
  rust: AuthSubmitButton
---

# AuthSubmitButton

`HkAuthSubmitButton` はサインインまたはサインアップのフォームの送信コントロールです。ホストのために認証チャレンジのライフサイクルを実行し、どこまで進んだかを示す、ブロックレベルの [Button](./button.md) です。1 回押すと、バックエンドにプルーフオブワークのチャレンジを要求し、それを解き、フローが要求するときは captcha トークンを取得し、最後に組み立てたコンテキストを `doSubmit` に渡します。その間ボタンはローディングの見た目——キャプションの隣にスピナー——を示し、失敗はボタンの下のエラー行として示されます。

- こうしたものが不要な普通のフォーム送信は、`type="submit"` を付けた [Button](./button.md) です。
- 単一プロバイダーのリダイレクトには専用のコントロール [HkAuthSsoButton](./auth-sso-button.md) があります。

## インポート

```tsx
import { HkAuthSubmitButton } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AuthSubmitButton, ButtonSize, ButtonVariant
use hikari_components::prelude::*; // rsx!, VNode
```

## 状態

`label` は必須です。`loading` はホスト自身の実行中フラグで、`disabled` はボタンを内蔵のビジーロックに加えてロックし、`error` はボタンの下に行を描画します。Rust のミラーも同じ 3 つのプロップを受け取りますが、受けないのはライフサイクルです。下の注意を参照してください。

```hikari tsx
import { HkAuthSubmitButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "flex", flexDirection: "column", gap: "16px", maxWidth: "320px" };
const noop = async () => {};

export default () => (
  <div style={column}>
    <HkAuthSubmitButton label="Sign in" block doSubmit={noop} />
    <HkAuthSubmitButton label="Sign in" block loading doSubmit={noop} />
    <HkAuthSubmitButton label="Sign in" block disabled doSubmit={noop} />
    <HkAuthSubmitButton label="Sign in" block error="Invalid credentials" doSubmit={noop} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:320px",
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true }
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true, loading: true }
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true, disabled: true }
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true, error: Some("Invalid credentials".to_string()) }
    }
}
```

## サイズとバリアント

`block` を付けなければ、ボタンは自然な幅を保ちます。`size` と `variant` は基礎となるボタンのものです。Rust 形式はボタンのバリアントの集合をすべて受け付けます。

```hikari tsx
import { HkAuthSubmitButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };
const noop = async () => {};

export default () => (
  <div style={row}>
    <HkAuthSubmitButton label="Continue" doSubmit={noop} />
    <HkAuthSubmitButton label="Continue" size="lg" doSubmit={noop} />
    <HkAuthSubmitButton label="Continue" variant="secondary" doSubmit={noop} />
    <HkAuthSubmitButton label="Continue" variant="ghost" size="sm" doSubmit={noop} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        AuthSubmitButton { label: Some("Continue".to_string()) }
        AuthSubmitButton { label: Some("Continue".to_string()), size: ButtonSize::Lg }
        AuthSubmitButton { label: Some("Continue".to_string()), variant: ButtonVariant::Secondary }
        AuthSubmitButton { label: Some("Continue".to_string()), variant: ButtonVariant::Ghost, size: ButtonSize::Sm }
    }
}
```

## インタラクション

`doSubmit` は必須で、ライフサイクルの終点です。`onGetChallenge` はプルーフオブワークのチャレンジ、またはスキップするなら `null` を返します。`solver` は内蔵のソルバーを置き換えます。`onCaptcha` はトークン、または `null` を返します。`solvingLabel` はチャレンジを解いている間のキャプションを置き換えます。デフォルトではキャプションはそのまま残り、その隣にスピナーが現れます。例外を投げたものは `error` イベントを通じて報告されます。例は小さなチャレンジでサイクル全体を実行します。Rust のスナップショットは関与できません。スナップショットはハンドラーを実行しないからです。

```hikari tsx
import { ref } from "vue";
import { HkAuthSubmitButton } from "@celestia-island/hikari";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default () => {
  const error = ref<string>();
  const signedIn = ref(false);
  return (
    <div style={{ maxWidth: "320px" }}>
      <HkAuthSubmitButton
        label="Sign in"
        block
        solvingLabel="Solving the challenge…"
        error={error.value}
        onGetChallenge={async () => ({ seed: "docs-demo", bits: 8 })}
        doSubmit={async () => {
          await wait(400);
          signedIn.value = true;
        }}
        onError={(message) => {
          error.value = message;
        }}
      />
      <p>{signedIn.value ? "Signed in." : "Not signed in yet."}</p>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `solvingLabel` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `error` | `String` | `undefined` | — |
| `block` | `Boolean` | `false` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md" &#124; "lg"</code> | `"md"` | — |
| `variant` | <code>String as () =&gt; "primary" &#124; "secondary" &#124; "ghost"</code> | `"primary"` | — |
| `onGetChallenge` | <code>Function as PropType&lt;() =&gt; Promise&lt;PowChallenge &#124; null&gt;&gt;</code> | `undefined` | — |
| `solver` | `Function as PropType<(c: PowChallenge) => Promise<number>>` | `undefined` | — |
| `onCaptcha` | <code>Function as PropType&lt;() =&gt; Promise&lt;string &#124; null&gt;&gt;</code> | `undefined` | — |
| `doSubmit` | `Function as PropType<(ctx: AuthSubmitContext) => Promise<void>>` | — | ✓ |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `error` | `string` |

### Rust

**プロップ** — `AuthSubmitButton`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `label` | `Option<String>` | `None` | Submit caption (Vue: `label`, required); `None` uses the locale string. |
| `solving_label` | `Option<String>` | `None` | Caption shown while the challenge is being solved (Vue: `solvingLabel`). |
| `loading` | `bool` | `false` | External in-flight state (the consumer's request/in-flight flag). |
| `solving` | `bool` | `false` | In-component challenge state — Vue's local `solving` ref, promoted to a controlled prop (see the file header delta). |
| `disabled` | `bool` | `false` | Extra guard on top of the built-in busy lock. |
| `error` | `Option<String>` | `None` | Failure message rendered under the button (Vue: `error`). |
| `block` | `bool` | `false` | Full-width presentation (Vue: `block`). |
| `size` | `ButtonSize` | `ButtonSize::Md` | Button size step (Vue: <code>"sm" &#124; "md" &#124; "lg"</code>, default `md`). |
| `variant` | `ButtonVariant` | `ButtonVariant::Primary` | Button voice (Vue: <code>"primary" &#124; "secondary" &#124; "ghost"</code>, default `primary`). |
| `on_submit` | `Option<EventHandler<()>>` | `None` | The click intent — Vue's `doSubmit` entry point (the challenge lifecycle itself is host-owned; see the file header delta). |
| `class` | `String` | `""` | Host class, appended to the `.s-auth-submit` wrapper (Vue falls `attrs.class` through to the root element). |

<!-- api:end -->

## 注意

- Rust のミラーは状態を持ちません（台帳の状態契約）。`solving` はホストが自身のチャレンジ処理の間に反転させるプロップで、4 つのコールバックは 1 つのクリックの意図 `on_submit` にまとまります。ビジーの見た目は同一で、`loading || solving` です。
- Rust 形式では `label` は任意で、ロケール文字列にフォールバックします。Vue では必須です。
- ボタンがビジーの間の 2 回目の押下は捨てられます。別のラウンドをキューに入れることはありません。

## アクセシビリティ

- ボタンはボタンの振る舞いを引き継ぎます。本物の `<button>` で、ビジーの間は `aria-busy` とネイティブの `disabled` 属性を持ちます。
- エラー行はボタンの下の普通の段落です。フローが求める場合は、リビングリージョンで読み上げるか、周囲のフォームで明示的に関連付けて（`aria-describedby`）ください。

## 関連コンポーネント

- [Button](./button.md) — 土台となるボタン。
- [HkAuthSsoButton](./auth-sso-button.md) — 単一プロバイダーのリダイレクトのトリガー。
