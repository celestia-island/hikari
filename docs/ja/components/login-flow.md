---
title: ログインフロー
icon: log-in
component:
  layer: layer3
  group: auth-identity
  order: 600
  vue: HkLoginFlow
---

# LoginFlow

認証情報の本体は [HkSignInCard](./sign-in-card.md) です。`bare` モードでマウントされるので、本体だけが変わるときでもフレーム、ヘッダー、タブが溶けてなくなることはありません。
ステップアップの本体は [HkMfaVerifyCard](./mfa-verify-card.md) で、これも `bare` モードで、アナウンスされるファクターの梯子を運びます。
単一プロバイダーと複数プロバイダーの `sso` チャネルはどちらも [HkAuthChannelList](./auth-channel-list.md) を描画します。行き先ごとに全幅の行 1 つで、行をフォームの下に積むことは決してありません。

デプロイメントが複数の入口（クラウドアカウント、組織のファネル、OAuth プロバイダー）でユーザーをサインインさせ、アプリごとのログイン画面ではなくファミリー共通のカードを使いたいときに選んでください。
コンポーネントは**見た目のすべてを所有し、バックエンドについて何も所有しません**。エンドポイントも、URL の組み立て、ファクターポリシーも持ちません。ホストは自分の auth クライアントを保ち、プロップとイベントでパネルを駆動します。
カードが単独で成り立つ場合（パスワードを再要求する設定ダイアログ、招待の受諾フォームなど）は、[HkSignInCard](./sign-in-card.md) を単体でマウントしてください。フローの余分な仕組みは、順序付けるべきチャネルや第二要素があるときに初めて元を取ります。

## インポート

```tsx
import {
  HkLoginFlow,
  type HkLoginChannel,
  type HkLoginCredentialsChannel,
  type HkLoginSsoChannel,
  type HkLoginSsoProvider,
} from "@celestia-island/hikari";
```

`HkLoginFlow` は Vue 専用です。`packages/components/src` は `LoginFlow` のミラーを出荷していないため、Rust 側にはこの波での対応物がありません（ページ末尾の注記を参照）。`HkLoginChannel` は `mode` による判別可能な共用体です。`"credentials"` はカード形のフィールドを、`"sso"` は行形のフィールドに加えて任意の `providers` リストを取ります。

## チャネルとセグメントグループ

エントリが 1 つだけのチャネルリストは、セグメントグループなしの普通のカードを描画します。孤立したセグメントは壊れたスイッチに見えるからです。2 つ以上のエントリがあれば本体の上にピルグループが描画され、そのグループが**唯一の**切り替え手段になります。プライマリ以外のあらゆる入口はそれぞれ独自のチャネルであり、フォームの下の行になることは決してありません。選択は `modelValue` で制御され、押下は押されたキーを持つ `update:modelValue` を発行し、フロー自身がそれを変えることはありません。どのチャネルにも一致しないキーは、何も描画するのではなく先頭にフォールバックします。

セグメントのラベルは常にパネル自身の語彙から来て、サーバーが提供する表示名から来ることは決してありません。明示的な `label`、なければ慣習的な `cloud` / `org` キーに対する `hikari::loginFlow.channelCloud` / `channelOrg` のロケール、そしてそれもなければ生のキーです。

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  {
    key: "cloud",
    mode: "credentials",
    title: "Sign in",
    subtitle: "Continue with your Celestia account",
    usernamePlaceholder: "name@example.com",
    usernameType: "email",
    usernameAutocomplete: "email",
    initialUsername: "ada",
    passwordField: false,
    submitLabel: "Continue",
  },
  {
    key: "org",
    mode: "sso",
    title: "Organization login",
    icon: null,
    buttonLabel: "Continue to your organization",
    href: "https://example.com/oauth/org",
  },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow channels={channels} modelValue="cloud" />
  </div>
);
```

`credentials` チャネルはフィールドごとに [HkSignInCard](./sign-in-card.md) に対応します。`usernameType`、`usernamePlaceholder`、`usernameAutocomplete`、`submitLabel`、`passwordField`、`disabled` は転送され、`account-submit` は `(channel, username, password)` を運びます。`passwordField` のデフォルトは **false** です。アカウント優先がファミリーの姿勢なので、冒頭のカードはアカウント名を集め、パスワードはアナウンスされたファクターの 1 つとしてステップアップで証明されます。

`sso` チャネルは [HkAuthChannelList](./auth-channel-list.md) を通じて 1 行を描画し、`sso-click(channel)` を発行します。`providers` がある場合は代わりにプロバイダーごとに 1 行を描画し、`provider-select(channel, provider)` を発行します。`href` を持つ行は本物のリンクです。イベントが先に発火し、ナビゲーションは妨げられません。

## ステップとステップアップの本体

`step` はホストの梯子状態です。`"account"` はチャネルの本体を示し、`"verify"` はカード自身の中身を [HkMfaVerifyCard](./mfa-verify-card.md) に差し替えます。差し替えはステップをキーとするので、パネル全体（ヘッダーのコピーと本体）が、再マウントされないフレームの内側でクロスフェードし、ヘッダーのコピーはステップアップの語彙（`hkMfaVerifyTitle` / `hkMfaVerifySubtitle`）に切り替わります。アカウントステップの `title` / `subtitle` が止まったままのサインイン画面として読まれてしまうなら、`verifyTitle` / `verifySubtitle` がそのヘッダーをブランドし直します。

`credentials` チャネルは常に第 2 ステップを持ちます。`sso` チャネルは構造上それを持ちません。`step="verify"` は、**ホストがファクターテーブルを渡さないかぎり**、アカウント本体をフェイルセーフとして描画します。これが SSO のみのデプロイメントが `mfa_pending` のハンドオフを扱う方法です。梯子が答える前は空の `verifyFactors` を渡し、答えが出たら同じカードがどのチャネルでも本物のステップアップを描画します。

`verifyFactors` はアナウンスされる梯子、`verifyProven` は 2 つの証明を持つアカウントのためにすでに証明済みのファクターを固定し、`verifyLoading` / `verifyResending` は処理中のフラグ、`passkeyRetryHint` / `verifyShowFactorPicker` はそのまま転送されます。イベントは 1 段上に上がってきます。`verify(kind, proof)`、`verify-resend`、`verify-back` です。`logoSrc` はヘッダーのロゴ枠に供給します。

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  {
    key: "cloud",
    mode: "credentials",
    title: "Sign in",
    subtitle: "Continue with your Celestia account",
    usernameType: "email",
    initialUsername: "ada",
    passwordField: false,
  },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow
      channels={channels}
      modelValue="cloud"
      step="verify"
      verifyFactors={["totp", "password"]}
      verifyAccountName="ada"
    />
  </div>
);
```

上の 2 つの例はフローの 2 つの世代です。2 つ目はユーザーのアカウント名が受け入れられた後に見えるもので、同じフレーム、同じカード、しかし違うヘッダー（「Verify account」）と、以前は認証情報フォームがあった場所のファクターピッカーです。

## 処理中の送信

`loading` は認証情報の送信の処理中状態で、[HkSignInCard](./sign-in-card.md) へ降りてゆき、両方のフィールドを無効化して送信ボタンのビジーな見た目を駆動します。フロー自身は余分なスピナーを描画しません。`initialUsername` は認証情報本体の初期値で、アカウント → 検証 → 戻るの往復を生き延びます。ユーザーが戻ると本体は再マウントされるので、打ち込んだ名前は本体とともに死ぬのではなくプロップを通じて旅をするのです。チャネルごとの `initialUsername` はフローレベルの初期値を上書きし、組織のファネルを空で始めつつ、クラウドチャネルは記憶された名前を保つことを可能にします。

フォーカスとレイアウトの理由から、フローはどちらの差し替えの前にも去ってゆく世代をぼかします。チャネルの差し替えでは差し替わった本体だけをぼかし（アクティブになったタブはフォーカスを保ちます）、ステップの差し替えではパネル全体をぼかします。入ってくるステップアップの本体が `autofocus` で自分からキャレットを要求するからです。

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  { key: "cloud", mode: "credentials", usernameType: "email", initialUsername: "ada", passwordField: false },
  { key: "sso", mode: "sso", icon: null, buttonLabel: "Continue with the central login" },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow channels={channels} modelValue="cloud" loading />
  </div>
);
```

## 完全なサインイン

インタラクションの例は契約の全体を 1 か所にまとめたものです。ホストはチャネル、ステップ、処理中フラグを保ち、パネルは意図を報告します。`account-submit` はホストが自前の認証エンドポイントを呼ぶ場所、`verify` はファクターを証明し先へ進むか決める場所です。フローのどこも、バックエンドとは何かを知りません。

```hikari tsx
import { HkLoginFlow, type HkLoginChannel, type HkMfaFactor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  { key: "cloud", mode: "credentials", title: "Sign in", initialUsername: "ada", passwordField: false },
  { key: "org", mode: "sso", title: "Organization login", icon: null, buttonLabel: "Continue to your organization" },
];

const channel = ref("cloud");
const step = ref<"account" | "verify">("account");
const pending = ref(false);
const account = ref("");
const factors = ref<string[]>([]);

function begin(_channel: string, username: string, _password: string): void {
  account.value = username;
  factors.value = ["totp"];
  step.value = "verify";
}

function verify(_kind: HkMfaFactor, _proof: string): void {
  pending.value = true;
  step.value = "account";
  pending.value = false;
}

export default () => (
  <div style={frame}>
    <HkLoginFlow
      channels={channels}
      modelValue={channel.value}
      onUpdate:modelValue={(key: string) => { channel.value = key; }}
      step={step.value}
      loading={pending.value}
      initialUsername={account.value}
      verifyFactors={factors.value}
      verifyAccountName={account.value}
      onAccount-submit={begin}
      onVerify={verify}
      onVerify-back={() => { step.value = "account"; }}
    />
  </div>
);
```

`logo` はスロット（ヘッダーの印）で、`top` と `below` はカード自身のフレームの外に描画されます（上には通知、下には法的な行）。`usernameIcon` / `footer` は、ホストが渡したときにだけ認証情報本体へ転送されます。無条件に転送すると本体自身のフォールバックを覆ってしまうからです。

フレームをすでに持つ外側の面（本フローをダイアログの本体に載せるホストなど）は `framed={false}` を渡します。カードは幅の上限・中央寄せ・内側の余白を保ち、背景・枠線・角丸・影・入場アニメーションだけを落とします。

**Vue 専用。** `HkLoginFlow` に Rust の双子はありません。`packages/components/src` に `login_flow.rs` も `pub fn LoginFlow` もないので、Rust ホストは同じ画面を [SignInCard](./sign-in-card.md) と [MfaVerifyCard](./mfa-verify-card.md) から自分で組みます。存在するミラーはこの 2 つだけです。したがってこのページの Rust の例ペアはどれも、省略ではなく事実上存在せず、上記の振る舞いは Vue 実装のみを記述しています。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `channels` | `asPropType<HkLoginChannel[]>(Array)` | — | ✓ |
| `modelValue` | `String` | — | ✓ |
| `step` | <code>String as PropType&lt;"account" &#124; "verify"&gt;</code> | `"account"` | — |
| `loading` | `Boolean` | `false` | — |
| `logoSrc` | `String` | `undefined` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `verifyTitle` | `String` | `undefined` | — |
| `verifySubtitle` | `String` | `undefined` | — |
| `initialUsername` | `String` | `""` | — |
| `verifyFactors` | `Array as PropType<readonly string[]>` | `() => []` | — |
| `verifyProven` | `String` | `undefined` | — |
| `verifyAccountName` | `String` | `""` | — |
| `verifyLoading` | `Boolean` | `false` | — |
| `verifyResending` | `Boolean` | `false` | — |
| `passkeyRetryHint` | `String` | `undefined` | — |
| `verifyShowFactorPicker` | `Boolean` | `true` | — |
| `framed` | `Boolean` | `true` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `string` |
| `account-submit` | `string, string, string` |
| `sso-click` | `string` |
| `provider-select` | `string, string` |
| `verify` | `HkMfaFactor, string` |
| `verify-resend` | — |
| `verify-back` | — |

<!-- api:end -->

## アクセシビリティ

セグメントグループは HkTabs のピルストリップです。矢印キーでナビゲートできる `tablist` で、アクティブになったタブはチャネルの差し替えをまたいでフォーカスを保ちます。差し替えがぼかすのは本体だけだからです。
カードは自前の `role` を持たない 1 つの `<div>` フレームです。スクリーンリーダーはヘッダー（`h1.s-auth-title`）に出会い、次にフォームか梯子に出会います。パネルをまとめるランドマークはないので、それが必要なホストはフローを自前のラベル付き領域で包んでください。
ステップの差し替えでは、パネル内でフォーカスを持っていたものがぼかされ、次に入ってくるステップアップの本体がキャレットを要求します。パスキーのみのアカウントにはテキストフィールドがないので、フローはフォーカスを `<body>` に残すのではなくパスキーのアクションに移します。
ヘッダーのコピーは導出され、ステップをまたいで継承されることはありません。ステップアップの本体の上にサインインのタイトルが固まってしまうのを防ぐために、検証ステップの語彙は存在します。パネルをブランドするホストは `verifyTitle` / `verifySubtitle` も渡すべきで、そうすれば 2 つの世代が 1 つの製品として読まれます。
チャネルの行は、チャネルが `href` を運ぶときは本物の `<a>` 要素なので、中クリック、ctrl クリック、クローラーが機能します。無効な行は `href` を失い `aria-disabled="true"` を保ちます。アンカーはネイティブに無効化できないからです。

## 関連コンポーネント

- [SignInCard](./sign-in-card.md) — すべての `credentials` チャネルの背後にある認証情報の本体であり、このパネルが `bare` モードでマウントするカードです。
