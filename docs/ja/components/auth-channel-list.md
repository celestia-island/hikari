---
title: 認証チャネルリスト
icon: rows-2
component:
  layer: layer3
  group: auth-identity
  order: 603
  vue: HkAuthChannelList
  parent: login-flow
---

# AuthChannelList

行き先を推測させるのではなく名指ししたいところでは、どこでも使ってください。行がチャネルの名前を述べますが、それまで使われていた小さな正方形のアイコンタイルは、その名前をホバーのツールチップの裏に隠していました。
コントロールの契約は認証キットの他の部分と同じです。このリストはバックエンドと一切話しません。ホストが `methods` を注入して `select(key)` を処理するか、行に `href` を与えて行自身にナビゲートさせます。
親の他の本体は、認証情報用の [SignInCard](./sign-in-card.md) と、ステップアップ用の [MfaVerifyCard](./mfa-verify-card.md) です。

## インポート

```tsx
import { HkAuthChannelList, type HkAuthChannelListEntry } from "@celestia-island/hikari";
```

`HkAuthChannelList` は Vue 専用です。`packages/components/src` は `AuthChannelList` のミラーも `pub fn AuthChannelList` も出荷していないため、このページの Rust 側にはこの波での対応物がありません。エントリは `{ key, label, icon?, disabled?, href? }` です。

## 行、名前、印

各エントリは 1 つの行になります。印は任意の、事前に組み立て済みの vnode です（ブランドの SVG、`<img>`、ホストが描画する何でも）。そして `aria-hidden` なので、アイコンが欠けてもスロットは空のままで、ラベルが依然として行を支えます。ラベルは可視の名前であり、同時に行のアクセシブルな名前でもあります。

`href` を持たない行は `<button type="button">` です。押すと `select(key)` を発行し、ホストが自分でナビゲートします。`href` を持つ行は本物の `<a>` 要素なので、中クリック、ctrl クリック、クローラーが機能します。`select(key)` は先に発火し（同期的に、ブラウザがリンクを辿る前に）、デフォルトのナビゲーションは**妨げられません**。

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const methods = [
  { key: "cloud", label: "Celestia Cloud", href: "https://example.com/oauth/cloud" },
  { key: "github", label: "GitHub", href: "https://example.com/oauth/github" },
  { key: "feishu", label: "Feishu", disabled: true },
];

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={methods} />
  </div>
);
```

このリストは意図的に素のクロームです。チャネルごとに枠線付きの行 1 つで、トークン駆動でダークモード対応、正方形の枠もホバー時の表示もありません。ログインフローの行き先ボタンの形として小さなアイコンタイルを置き換えたのは、タイルがチャネルの名前をツールチップの裏に隠すのに対し、行はそれを述べるからです。

## 無効な行き先

エントリの `disabled` は、行を見えなくするのではなく行動不能にします。配線中の間も Feishu が存在することを示したいデプロイメントもあるでしょう。無効なボタンの行はネイティブな `disabled` 属性を帯びますが、無効な*リンク*の行はそれを帯びられません（アンカーにはネイティブな無効状態がないからです）。そのため `href` を完全に失い、状態がいまもアナウンスされるよう `aria-disabled="true"` を保ちます。どちらの場合も押下ハンドラーは不活性です。

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { width: "360px" };
const methods = [
  { key: "passkey", label: "Passkey", disabled: true },
  { key: "totp", label: "Authenticator app", disabled: true },
  { key: "recovery", label: "Recovery code" },
];

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={methods} />
  </div>
);
```

## 1 行か複数行か

リストはどちらの形でも同じコンポーネントなので、[LoginFlow](./login-flow.md) は 2 つ目を必要としません。単一プロバイダーの `sso` チャネルはちょうど 1 つのエントリを渡し、行が行き先を名指しして `sso-click` がホストを OAuth URL の組み立てへ送り出します。複数プロバイダーのチャネルは各プロバイダーをエントリにマップし、`provider-select` が `(channel, provider)` を運びます。

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", width: "360px" };

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={[{ key: "org", label: "Continue to your organization" }]} />
    <HkAuthChannelList
      methods={[
        { key: "github", label: "GitHub" },
        { key: "qq", label: "QQ" },
      ]}
    />
  </div>
);
```

**Vue 専用。** このコンポーネントに Rust の双子はないので、このページの例はすべて TSX 専用です。同じリストを必要とする Rust ホストは、行を自分で組んで [SignInCard](./sign-in-card.md) と [MfaVerifyCard](./mfa-verify-card.md) にリンクします。存在するミラーはこの 2 つの認証用ミラーだけです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `methods` | `Array as () => HkAuthChannelListEntry[]` | — | ✓ |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `select` | `string` |

<!-- api:end -->

## アクセシビリティ

各行のアクセシブルな名前はその `label` で、コントロール自身の `aria-label` として設定されるので、可視のテキストと読み上げられる名前がずれることはありません。
プロバイダーの印は `aria-hidden` のスパンで包まれます。ブランドのグリフは名前に何も寄与せず、それを持たない行はそれを持つ行とまったく同じく読まれます。
行はネイティブなコントロール（`<button type="button">` か `<a href>`）なので、Tab 順に入り、Enter と Space（ボタン）または Enter（リンク）で起動し、ブラウザ自身のリンクのジェスチャーで新しいタブで開きます。
無効な行は、ネイティブに `disabled`（ボタン）か、`href` を持たず `aria-disabled="true"` を持つ（リンク）かのどちらかです。どちらの形でも押下は不活性ですが行は読めるままなので、状態は行が消えたという意味ではなくアナウンスされます。
リストはコントロールの素の列で、`role="list"` ではありません。アナウンスすべきリストのセマンティクスはなく、ここではそれが正しい振る舞いです。行は順序ではなく選択肢であり、スクリーンリーダーのユーザーが Tab で辿ると行き先を次々に聞くことになります。

## 関連コンポーネント

- [LoginFlow](./login-flow.md) — すべての `sso` チャネル、単一プロバイダーでも複数プロバイダーでも、このリストを描画するパネルです。
