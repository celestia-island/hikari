---
title: ログインモード
icon: git-fork
component:
  layer: layer3
  group: auth-identity
  order: 604
  vue: HkLoginFlow
  parent: login-flow
---

# ログインモード

Hikari はひとつのサインインフロー（`HkLoginFlow`）と、その周囲に三つの部品を提供します。これにより、すべての Celestia フロントエンドはサーバーのログインポリシードキュメントから同じログイン UI をマウントできます。ディスカバリアダプター、ハンドオフ画面、そして本物のリンクになれるチャネル行です。

```mermaid
flowchart LR
  D[ログインポリシードキュメント] --> A[hkLoginPlanFromDiscovery]
  A -->|local / federated| F[HkLoginFlow]
  A -->|relay| S[HkAuthHandoff status=redirecting]
  S --> R[中央ログイン]
  R -->|コールバック| C[HkAuthHandoff status=completing]
  C -->|成功| O[HkAuthHandoff status=success]
  C -->|失敗| X[HkAuthHandoff status=failed / expired]
```

## 三つのモード

| モード | パスワードフォーム | プロバイダー行 | ホストがマウントするもの |
| --- | --- | --- | --- |
| `local` | 認証情報チャネルひとつ | `oauth` 以外の種類の入口すべて（現在は `passkey`、`custom`） | チャネルひとつの `HkLoginFlow`。セグメントなし |
| `federated`、`password: true` | 認証情報チャネルひとつ | フォームの下にすべてのメソッド（`oauth`、`passkey`、`custom`） | チャネルひとつの `HkLoginFlow` |
| `federated`、`password: false` | なし | 各メソッドがそれぞれ `sso` チャネルになる | メソッドごとにチャネルを持つ `HkLoginFlow` |
| `relay` | なし | なし | **`HkLoginFlow` はマウントしない**——`HkAuthHandoff` が中央ログインへリダイレクト |

## ディスカバリアダプター

`loginDiscovery.ts` は純関数の集まりです。リアクティブなし、エンドポイントなし、URL の組み立てなし。型はワイヤードキュメント（`version`、`mode`、`password`、`methods[]`、`relay`）とフィールド単位で対応します。

```tsx
import {
  hkLoginPlanFromDiscovery, hkRelayEntryHref,
  HkAuthHandoff, HkLoginFlow,
} from "@celestia-island/hikari/vue";

const plan = hkLoginPlanFromDiscovery(policy, {
  credentialsKey: "cloud",          // 既定 "cloud"
  credentialsLabel: "Celestia",     // 任意のセグメントラベル
  divider: "他の方法でログイン",      // 任意。渡さなければ表示されない
});
const channel = ref(plan.defaultChannel ?? "");
```

| エクスポート | 結果 |
| --- | --- |
| `hkLoginPlanFromDiscovery(doc, copy?)` | `{ mode, channels, defaultChannel }`。relay モードでは `channels` は `[]`、`defaultChannel` は `null` |
| `hkRelayEntryHref(doc, returnTo?)` | relay モード以外では `null`。それ以外はエントリ URL を返し、戻り先が同一オリジンのパスのときだけ追加する |
| `hkIsSameOriginPath(raw)` | `/x` は `true`。`//host`、`/`、相対・絶対 URL、およびバックスラッシュ・制御文字・表示を組み替える書式文字を含むパスは `false`（kirino がナビゲーション先に適用するのと同じ規則） |

不明なメソッド種別や `id` が空のメソッドは無視されます。アダプターは理解できないドキュメントに対して決して例外を投げません。

## ハンドオフ画面

`HkAuthHandoff` はフォームではないサインイン画面です。relay のスプラッシュ、コールバックの交換、そして終端状態を担います。`HkAuthScreen` の上に構築され、認証カードの文法（logo、タイトル、説明）を使います。

```tsx
<HkAuthHandoff
  status={state}                 // "redirecting" | "completing" | "success" | "failed" | "expired"
  logoSrc="/logo.svg"
  href={entryHref ?? undefined}  // redirecting: 遷移先
  delayMs={600}
  onRedirect={(href) => allow(href)}  // false を返すとキャンセル
  onRetry={() => restart()}
  onBack={() => router.push("/login")}
/>
```

| プロップ | 既定値 | 効果 |
| --- | --- | --- |
| `status` | 必須 | `redirecting` / `completing`: スピナーと丁寧なライブリージョン。`failed` / `expired`: `role="alert"` |
| `title` / `description` | `undefined` | `hikari::authHandoff.*` の状態文言を上書き。説明は既定ではなし |
| `logoSrc` | `undefined` | ロゴなし |
| `href` | `undefined` | 指定すると `delayMs` 後に遷移。未指定ならホストが `redirect` で遷移する |
| `delayMs` | `0` | スプラッシュを表示してから遷移するまでの時間 |
| `actions` | `failed` / `expired` は `["back"]`、それ以外は `[]` | 組み込みボタン。`actions` スロットが置き換える |

イベント: `redirect(href)`、`retry()`、`back()`。スロット: `header`、`footer`（`HkAuthScreen` へ転送）、`actions`。

## サインインエラーコード

OAuth / OIDC のラウンドトリップを終えたすべてのフロントエンドは、ワイヤー上でエラーコードを受け取ります——プロバイダーのもの（`access_denied`、`invalid_scope`、…）か、relay 自身のもの（`unlinked`、`already_linked`、…）です。hikari はその両方にひとつの表を用意しているので、失敗がどの層で起きても、ユーザーが読むのは同じ種類の文になります:

```tsx
import { oauthErrorCodeFromQuery, oauthErrorLine, oauthErrorText, useI18n } from "@celestia-island/hikari";

const { t } = useI18n();
const code = oauthErrorCodeFromQuery(window.location.search);   // reads `error`, then `oauth_error`
const text = oauthErrorText(code, t);                           // a sentence, in the app's locale
```

| エクスポート | 結果 |
| --- | --- |
| `OAUTH_ERROR_CODES` | RFC 6749 §4.1.2.1 の集合: `invalid_request`、`unauthorized_client`、`access_denied`、`unsupported_response_type`、`invalid_scope`、`server_error`、`temporarily_unavailable` |
| `OIDC_ERROR_CODES` | OpenID Connect Core §3.1.2.6 の追加分: `login_required`、`consent_required`、`interaction_required`、`account_selection_required`、`registration_not_supported` |
| `TOKEN_ENDPOINT_ERROR_CODES` | relay がサーバー側で行うトークン交換から転送する RFC 6749 §5.2 の集合: `invalid_client`、`invalid_grant`、`unsupported_grant_type` |
| `JAR_ERROR_CODES` | 署名付きリクエストオブジェクト向けの RFC 9101 §7 の集合——ちょうど 4 つで、この節が定義するのはそれだけです: `invalid_request_uri`、`invalid_request_object`、`request_not_supported`、`request_uri_not_supported` |
| `BEARER_ERROR_CODES` | ハンドオフ中に Bearer で保護されたリソースが返す RFC 6750 の集合: `invalid_token`、`insufficient_scope` |
| `OIDC_REQUEST_NOT_SUPPORTED_CODE` | `request_not_supported_oidc`——RFC 9101 の `request_not_supported` に対する OpenID Connect の綴り。どちらも表にあります。OIDC 側は名前空間付きです。`hikari::oauthError.*` ファミリーは同じキーを 2 つ持てないからです |
| `HIKARI_HANDOFF_ERROR_CODES` | ファミリー自身のハンドオフ理由——ayane のバックエンドが `?oauth_error=` に書き込む**すべての**ワイヤー語彙: `denied`、`state`、`code`、`binding`、`mismatch_provider`、`token`、`identity`、`unreachable`、`unlinked`、`already_linked`、`link_failed`、`store`、`unconfigured`、`unknown_provider`、`not_configured` |
| `KNOWN_OAUTH_ERROR_CODES` | 上記すべての和集合——37 個のコード、重複なし |
| `oauthErrorText(code, t?)` | 読める文。翻訳器を渡さない場合は英語。雑なワイヤー表記（`" access_denied "`、`"Access_Denied"`）は対応するコードに畳み込まれます |
| `oauthErrorLine(code, t?)` | `oauthErrorText` と同じ文（別名——元の綴りは、ログに残したいホスト向けに `oauthErrorCodeLabel` から取得できます） |
| `oauthErrorKey(code)` | 文の背後にある `hikari::oauthError.*` キー |
| `oauthErrorCodeLabel(code)` | 画面に表示すべき生のコード（`""` / `null` / `undefined` なら空） |
| `oauthErrorCodeFromQuery(query)` | コールバック URL から取り出したコード: 先に `error`、次に `oauth_error` |

リダイレクトの背後にある 3 つの RFC 集合が表にあるのは、サーバー側の relay がそれらを**転送**するからです: relay 自身がコード交換を行うので、プロバイダーの §5.2 の応答がリダイレクトとしてブラウザーに届くことはありません——relay が自身の `error` フィールドでそれを再送信します。JAR の拒否（§9101）や、ハンドオフ中に行われる Bearer で保護された呼び出し（§6750）も同様です。そうして届いたコードはサーバーの癖ではなく本物のワイヤー値なので、3 つとも「不明なサインインエラー」ではなく文として読めます。

すべてのコードに、11 言語すべてで専用の文があります。**未知のコードはフェイルオープンしますが、飲み込まれません**: それは汎用の文を、*コードを残したまま*——「不明なサインインエラー (xyz123)」——描画します。コードを繰り返し伝えてくれるサポートへの問い合わせは診断可能で、「失敗しました」とだけ言う問い合わせは診断できないからです。どの文にも `{code}` プレースホルダーはありません: コードは関数が付加するので、補間を行わない hikari 自身の `t()` でも機能します。ハンドオフ画面で `description` として渡せば描画できます:

```tsx
import { HkAuthHandoff, oauthErrorCodeFromQuery, oauthErrorLine, useI18n } from "@celestia-island/hikari";

export default () => {
  const { t } = useI18n();
  const code = oauthErrorCodeFromQuery(window.location.search);
  return (
    <HkAuthHandoff
      status="failed"
      description={oauthErrorLine(code, t)}
      onBack={() => { window.location.assign("/login"); }}
    />
  );
};
```

表がまだ知らないコードについては、`oauthErrorCodeLabel(code)` の生の値を報告してください（あるいは `code` をエラーレポーターに送ってください）——それが汎用の文では提供できない半分です。

## リンク行

`HkAuthChannelListEntry`、およびそれを転送する `HkLoginSsoChannel` は `href` を持てます。その行は本物の `<a href>` として描画されます。中クリックと Ctrl クリックが機能し、クローラーもリンク先を認識します。`select(key)`（または `sso-click`）は先に発火し、ナビゲーションは決して妨げられません。無効なリンクには `href` がなく、無効なボタンと同様にスキップされ、`aria-disabled="true"` を持ちます。`href` がなければ行は以前どおり `<button type="button">` です。

## ホストの責務

- ログインポリシードキュメントはサーバー側で検証する。hikari は渡されたものを信頼する。
- relay モードでは `HkLoginFlow` をマウントせず、`HkAuthHandoff` をマウントする。
- 戻り先として渡すのは同一オリジンのパスのみ。`hkIsSameOriginPath` か独自の許可リストを使う。
- 行の `href` も同一オリジンのパスでなければなりません（文書はサーバー側で検証されます）。hikari は検査しません。

## 内蔵の中央 ID プロバイダー行の既定表示

中央 ID プロバイダー（ログインポリシー文書の `provider: "erp"`）はワイヤ上に自前の名前もアイコンも持たないため、これまで各ホストが独自に用意していた——行に裸の `erp` を出すか、「Celestia ID」と手書きしてアイコンを付けないか。hikari はその両方の既定値を提供する:

- **名前** —— `hkCentralAuthName()`、または手書きする `t(HK_CENTRAL_AUTH_NAME_KEY, HK_CENTRAL_AUTH_NAME_EN)`（`hikari::loginFlow.providerCelestiaAuth`、11 言語すべてに収録）。`hkCentralAuthName()` を推奨する。hikari 自身のロケール文脈から読むため、`hikari::` キーをマージしていないホストの i18n カタログでも翻訳されたままになる。レンダー関数または `computed` 内で呼び、モジュール先頭で値を持たないこと。
- **アイコン** —— `hkCentralAuthMarkSrc`、64×64 のインライン WebP data URI。16×16 で描画する。元画像は周囲のグリフと同じ光学サイズになるよう余白を持たせてある。

運用者の設定が常に優先される: デプロイ設定で与えた provider の `label` や `icon` を置き換えることはない。内蔵名を使うのは label が id に退化しているときだけ（`hkProviderLabelIsId` で判定）、内蔵アイコンを使うのはサーバーが icon を渡さなかったときだけ。この provider を設定していないデプロイは一切変わらない——セルフホストの既定は従来どおりローカルのユーザー名／パスワード。

さらにもう一つ、ハンドオフに由来する描画規則がある: リダイレクト（sso）チャネルは本来二段目を持たないため、`step="verify"` を渡すとフェイルセーフとしてアカウント本文を表示する。OAuth のハンドオフで二段階認証の因子表を受け取ったホストが `verifyFactors` を渡した場合、その sso チャネルは資格情報チャネルと同じく検証ステップを描画する——さもなければ「SSO のみ＋MFA」のデプロイは行き止まりになる。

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
