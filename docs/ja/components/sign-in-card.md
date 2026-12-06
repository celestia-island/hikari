---
title: サインインカード
icon: user
component:
  layer: layer3
  group: auth-identity
  order: 601
  vue: HkSignInCard
  rust: SignInCard
  parent: login-flow
---

# SignInCard

`HkSignInCard` は [LoginFlow](./login-flow.md) に属します。認証情報の本体、すなわちユーザー名フィールド、任意のパスワードフィールド、ブロック送信ボタンからなり、フローがすべての `credentials` チャネルに対して自身のカードフレームの内側にマウントするものです。また単体でも完全なカードなので、設定ダイアログや招待フォームがチャネルの仕組みを持ち込まずに名前とパスワードを尋ねられます。

サーフェスが自前のフレームを所有するときは単体でマウントし、ホストのフレームがすでにあり本体だけを差し替えたいときは `bare` を渡してください。[LoginFlow](./login-flow.md) はまさにそう使っています。
カードは値を集めて意図を発行するだけで、バックエンドとは一切話しません。だからこそ各アプリは自前の auth クライアントを保ちつつ、視覚言語は同一のままになります。
第二要素は [MfaVerifyCard](./mfa-verify-card.md)、プロバイダーごとの行のリストは [AuthChannelList](./auth-channel-list.md) です。

## インポート

```tsx
import { HkSignInCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SignInCard
use hikari_components::prelude::*; // SignInCardProps, SignInSubmit, rsx!, VNode
```

Rust 版は通常の関数 `SignInCard(SignInCardProps { … })` です。どちらのフィールドもプロップ構造体に無条件で存在します（`title` と `username_type` がデフォルトを持ちます）。そのため省略されたフィールドはエラーではなくデフォルトになります。唯一の構造上の違いは 2 つ目のセクションで述べます。Vue は 2 つの文字列を ref に保ち、ミラーは完全に制御されています。

## 2 フィールドのカードとアカウント優先のカード

`passwordField`（デフォルト `true`）はパスワードフィールドがそもそも存在するかを決めます。アカウント優先のフローは `false` を渡します。フィールドは隠されるのではなく**省略**されるので、カードが決して集めないパスワードを保存しようとクレデンシャルマネージャーが申し出ることはありません。`submit` は空のパスワードで発火し、実際の証明はホストの次のステップで行われます。

カードは処理中（`loading` または `disabled`）のとき、ユーザー名が空のとき、そして `passwordField` がオンのときだけ空のパスワードのときに送信を拒否します。ユーザー名は発行前にトリムされ、パスワードは生のまま流れます。送信ボタンは `disabled` 式と同じガードに加え、自身の `loading` プロップを通じて処理中状態を帯びます。

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      subtitle="Continue with your account"
      initialUsername="ada"
      submitLabel="Sign in"
    />
    <HkSignInCard
      title="Continue"
      subtitle="We will ask for your password on the next step"
      usernameType="email"
      usernamePlaceholder="name@example.com"
      passwordField={false}
      submitLabel="Continue"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            subtitle: Some("Continue with your account".to_string()),
            username: "ada".to_string(),
            submit_label: Some("Sign in".to_string()),
        }
        SignInCard {
            title: "Continue".to_string(),
            subtitle: Some("We will ask for your password on the next step".to_string()),
            username_type: "email".to_string(),
            username_placeholder: Some("name@example.com".to_string()),
            password_field: false,
            submit_label: Some("Continue".to_string()),
        }
    }
}
```

`[D]` 2 つの形式は文字列をどこに置くかで異なります。Vue は `username` と `password` をローカル ref に保ち、最初の値を `initialUsername` から与え、`submit(username, password)` を発行します。ミラーは**完全に制御**されます。ホストが両方の文字列を所有し、すべてのキー入力を `on_username_change` / `on_password_change` で受け取り、意図は `on_submit` に `SignInSubmit { username, password }` として届きます。したがって `initialUsername` に Rust の対応物はなく、値を渡すこと*が*初期値です。まだ一度も打ち込まれていないカードは、両形式とも空のパスワードボックスを描画するので、上のペアが示しているのはそれです。

## オートコンプリート、プレースホルダー、ヘッダー

`usernameAutocomplete` と `passwordAutocomplete` は nullish に解決されます。明示的なトークンが勝ち、未設定のものは hikari のランタイム認証情報ポリシーを通ります。ブラウザでは標準的なブラウザのトークン（`username` / `current-password`）、ネイティブシェルでは抑制用のトークンです。事情を知っているホストは自分でトークンを渡してください。

`usernamePlaceholder`、`submitLabel`、パスワードのプレースホルダーは `hikari::signIn.*` のロケールにフォールバックするので、コピーを一切持たないカードも現在の言語で読めます。`usernameType` は識別子ログインのためにフィールドを `"email"` に切り替えます。`title`、`subtitle`、`logoSrc` がシェルのヘッダーを組み、`logo` は `logoSrc` に勝つスロットです。

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      usernameType="email"
      usernamePlaceholder="name@example.com"
      usernameAutocomplete="email"
      passwordAutocomplete="current-password"
      initialUsername="ada@example.com"
    />
    <HkSignInCard title="Sign in" loading initialUsername="ada" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            username_type: "email".to_string(),
            username_placeholder: Some("name@example.com".to_string()),
            username_autocomplete: Some("email".to_string()),
            password_autocomplete: Some("current-password".to_string()),
            username: "ada@example.com".to_string(),
        }
        SignInCard {
            title: "Sign in".to_string(),
            loading: true,
            username: "ada".to_string(),
            password: "correct horse battery".to_string(),
        }
    }
}
```

`loading` はホストの処理中フラグです。ボタンだけでなく**両方の**フィールドを無効化し、送信ボタンのビジーな見た目を駆動します。上の 2 つ目のカードがその状態です。`[D]` Vue のパスワードフィールドは `HkInput variant="password"`（hikari のドットマトリクスのサーフェスで、長押しで表示する目が付きます）ですが、ミラーはネイティブな `type="password"` を持つ素の `Input` を描画します。あのサーフェスに Rust のミラーがないからです。`name` / `autocomplete` / `placeholder` の契約は同一です。

## ホストのフレームの内側の素の本体

`bare` は認証情報のフラグメント（`<form>` とフッターブロックで、ラッパーのクラスは同じ）だけを描画し、カードのシェルもヘッダーも `top` スロットも描画しません。これが [LoginFlow](./login-flow.md) が安定したフレームの内側にマウントする形です。チャネルを切り替えるときは本体がクロスフェードすべきで、周囲のシェルが溶けてはならないからです。`bare` は静的な形と同じくセットアップ時に一度だけ読まれます。ref を反転させるのではなく、再マウントして切り替えてください。

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const shell: CSSProperties = {
  width: "360px",
  padding: "24px",
  borderRadius: "16px",
  border: "1px solid rgba(127,127,127,0.25)",
  display: "grid",
  gap: "16px",
};

export default () => (
  <div style={shell}>
    <h2 style={{ margin: 0, fontSize: "18px" }}>Sign in</h2>
    <HkSignInCard
      bare
      initialUsername="ada"
      usernameType="email"
      passwordField={false}
      submitLabel="Continue"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px;padding:24px;border-radius:16px;border:1px solid rgba(127,127,127,0.25);display:grid;gap:16px",
        h2 { style: "margin:0;font-size:18px", "Sign in" }
        SignInCard {
            title: "Sign in".to_string(),
            username: "ada".to_string(),
            username_type: "email".to_string(),
            password_field: false,
            submit_label: Some("Continue".to_string()),
        }
    }
}
```

`[D]` ミラーには `bare` スイッチがありません。常に完全なカードを組むからです。自前のフレームを所有する Rust ホストは、ヘッダーを自分でマウントしてその中に `SignInCard` にカードを描かせるか、フォームを直接描画します。上のペアは正直な比較を示しています。Vue の本体はホストのヘッダーの内側にあり、Rust のカードは自前のヘッダーを持ってきます。2 つの DOM の形が一致しているふりはしません。

`top` スロットはカードのヘッダーとフォームの間に、`<form>` の**外側**に描画されるので、その中のタブや SSO の押下が送信につながることは決してありません。`usernameIcon` はユーザー名フィールドのユーザーグリフを上書きし、`footer` は送信ボタンの下に描画されます。どちらもホストが渡したときにだけシェルへ転送されるので、空のパディングされた帯が現れることはありません。

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      initialUsername="ada"
      v-slots={{
        top: () => <p style={{ margin: 0, fontSize: "13px" }}>Use the account your administrator gave you.</p>,
        footer: () => <p style={{ margin: 0, fontSize: "12px" }}>By continuing you accept the terms of use.</p>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            username: "ada".to_string(),
            top: Some(rsx! { p { style: "margin:0;font-size:13px", "Use the account your administrator gave you." } }),
            footer: Some(rsx! { p { style: "margin:0;font-size:12px", "By continuing you accept the terms of use." } }),
        }
    }
}
```

Rust 側ではどちらのスロットも `Option<Element>` なので、`Some(rsx! { … })` で包まれます。ミラーはホストが渡したときにだけそれを転送するので、空のパディングされた帯が描画されることは決してありません。

**ソース上の奇妙さ。** Vue のプロップは `title` を必須として文書化しています（「Card title (shell mode). Unused in `bare` mode」）が、`default: ""` として宣言しており、単体のカードは常にそれを `HkAuthCard` へ渡します。そのためタイトルなしのカードは失敗するのではなく、空の `<h1 class="s-auth-title"></h1>` を描画します。これは欠陥であり、サポートされた振る舞いではありません。シェルモードでは常に `title` を渡してください。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `logoSrc` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `usernameAutocomplete` | `String` | `undefined` | — |
| `passwordAutocomplete` | `String` | `undefined` | — |
| `submitLabel` | `String` | `undefined` | — |
| `usernameType` | `String` | `"text"` | — |
| `usernamePlaceholder` | `String` | `undefined` | — |
| `passwordField` | `Boolean` | `true` | — |
| `initialUsername` | `String` | `""` | — |
| `bare` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `submit` | `string, string` |

### Rust

**プロップ** — `SignInCard`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Card title (Vue: `title`, required). |
| `subtitle` | `Option<String>` | `None` | Card subtitle; empty/absent renders no line. |
| `logo_src` | `Option<String>` | `None` | Logo image URL (Vue: `logoSrc`); ignored when `logo` is set. |
| `logo` | `Option<Element>` | `None` | Logo slot (Vue: the `logo` slot) — wins over `logo_src`, like Vue. |
| `loading` | `bool` | `false` | External in-flight state; disables both fields and drives the submit button's loading look. |
| `disabled` | `bool` | `false` | Extra guard on top of the built-in empty-field gate (Vue: `disabled`). |
| `top` | `Option<Element>` | `None` | Content between the card header and the credential form (Vue: the `top` slot). |
| `username` | `String` | `""` | Controlled username value (Vue: the local `username` ref, seeded by `initialUsername`). |
| `password` | `String` | `""` | Controlled password value (Vue: the local `password` ref, always ""). |
| `username_placeholder` | `Option<String>` | `None` | Username placeholder; `None` falls back to the locale string. |
| `username_type` | `String` | `"text".to_string()` | Native username field type (Vue: `usernameType`, default `"text"`); switch to `"email"` for identifier logins. |
| `username_autocomplete` | `Option<String>` | `None` | Username autocomplete token; `None` uses the browser default (`username`). |
| `password_autocomplete` | `Option<String>` | `None` | Password autocomplete token; `None` uses the browser default (`current-password`). |
| `submit_label` | `Option<String>` | `None` | Submit caption; `None` falls back to the locale string. |
| `password_field` | `bool` | `true` | Render the password field at all (Vue: `passwordField`, default true). |
| `footer` | `Option<Element>` | `None` | Footer slot (remember-me, protocol links, …), forwarded to the card. |
| `on_username_change` | `Option<EventHandler<String>>` | `None` | Field updates (Vue: `update:modelValue` on each `HkInput`) — the host owns the values. |
| `on_password_change` | `Option<EventHandler<String>>` | `None` | Password field updates (Vue: `update:modelValue`). |
| `on_submit` | `Option<EventHandler<SignInSubmit>>` | `None` | The credential intent (Vue: the `submit` emit). |
| `class` | `String` | `""` | Host class, appended to the card's `.s-auth-card-height` wrapper (Vue falls `attrs.class` through to the root). |

<!-- api:end -->

## アクセシビリティ

- 認証情報のフィールドは本物の `<form class="s-auth-credentials">` の内側にあり、その送信ハンドラーはデフォルトをキャンセルしてカード自身のガードを呼びます。どちらのフィールドで Enter を押してもボタンを押しても同じチェックが走るので、2 つの経路が食い違うことはありません。
- 両方のフィールドは `name` 属性（`signin-username` / `signin-password`）と明示的な `autocomplete` トークンを帯び、これがパスワードマネージャーに正しく入力させる仕組みです。アカウント優先モードではパスワード入力がまったく存在しないので、カードが送らないフィールドをマネージャーに提示することはありません。
- 送信ボタンはネイティブな `<button>` で、アクセシブルな名前は可視のラベルです。テキストとずれうる別の `aria-label` はありません。`disabled` はネイティブの属性なので、ビジー状態はボタンを Tab 順から外します。処理中状態はボタン自身のローディング表示としても伝わります。
- ヘッダーは `h1`（カードのタイトル）と任意の段落で、フィールドはプレースホルダーを持ちますが、シェルのヘッダーはそれらへの `aria-labelledby` の結び付きを持ちません。1 ページに複数の認証カードを描画するホストは、それぞれに区別できる `title` を与えるべきです。
- `bare` モードではフラグメントはヘッダーなしで描画されるので、フォームのアクセシブルな名前は完全にホスト自身のマークアップに依存します。だからこそ [LoginFlow](./login-flow.md) は素の本体の上にヘッダーを描画します。

## 関連コンポーネント

- [LoginFlow](./login-flow.md) — このカードが認証情報の本体となっているパネルです。カードを `bare` モードでマウントし、その周りのチャネル切り替えとステップアップの差し替えを所有します。
