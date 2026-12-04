---
title: AuthSsoButton 認証 SSO ボタン
icon: key-round
component:
  layer: layer1
  group: buttons
  order: 80
  vue: HkAuthSsoButton
---

# AuthSsoButton

`HkAuthSsoButton` は、チャネル全体が 1 回のリダイレクトである認証画面のための、単一プロバイダーのサインインボタンです。プロバイダのマークを載せた大きな正方形のタイルと、その下にはっきり見えるプロバイダ名からなります。クリック対象はタイルで、ラベルはその外側にあるので、対象はきれいな正方形のまま、名前も静止時に読めるままです。

- 自前のバックエンドへ送信するサインインフォームは [HkAuthSubmitButton](./auth-submit-button.md) を使います。
- 複数のプロバイダを提示するときは、プロバイダごとに 1 つのボタンを並べて描画してください。互いに独立していて、グループではありません。

## インポート

```tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";
```

このコンポーネントは Vue ライブラリのみに収録されています。Rust のミラーはありません。

## ブランドのマーク

`label` は必須で、キャプションとボタンのアクセシブル名の両方を兼ねます。`icon` は描画可能な任意のノード——ブランドの SVG、`<img>`、アイコンコンポーネント——です。Vue JSX では SVG の属性はケバブケースで綴ります（`strokeWidth` ではなく `stroke-width`）。ボタンはバックエンドと通信することも、OAuth の URL を組み立てることも決してありません。リダイレクトは消費側のもので、`click` を処理します。

```hikari tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";

const mark = (
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#4f46e5" />
    <path
      d="M8 12.5l2.5 2.5L16 9.5"
      fill="none"
      stroke="#ffffff"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);

export default () => <HkAuthSsoButton label="Continue with Celestia" icon={mark} />;
```

## フォールバックと状態

`icon` がないときは、タイルにラベルの先頭の文字を表示します。`loading` は外部の実行中状態で、リダイレクトが始まりページがナビゲーションの着地を待っていることを表します。`disabled` は追加のガードです。どちらか一方でタイルは無効になります。

```hikari tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkAuthSsoButton label="Workspace" />
    <HkAuthSsoButton label="Passkey" loading />
    <HkAuthSsoButton label="Recovery code" disabled />
  </div>
);
```

## インタラクション

`click` は押下、または Enter / Space で発火します。例はタイルを実行中の状態に切り替えます。実際のホストは同じハンドラーの中でリダイレクトを開始します。

```hikari tsx
import { ref } from "vue";
import { HkAuthSsoButton } from "@celestia-island/hikari";

const mark = (
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#4f46e5" />
    <path
      d="M8 12.5l2.5 2.5L16 9.5"
      fill="none"
      stroke="#ffffff"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);

export default () => {
  const leaving = ref(false);
  return (
    <HkAuthSsoButton
      label="Continue with Celestia"
      icon={mark}
      loading={leaving.value}
      onClick={() => {
        leaving.value = true;
      }}
    />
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
| `icon` | `null` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `loading` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `click` | — |

<!-- api:end -->

## アクセシビリティ

- タイルは `<button type="button">` で、そのアクセシブル名は `label` です。アイコンは装飾なので `aria-hidden` を持たせるべきです。
- タイルの下のキャプションは別のテキストノードで、ボタンの一部ではないので、名前が 2 回読み上げられることはありません。
- `loading` または `disabled` の間は、ネイティブの `disabled` 属性が設定されます。

## 関連コンポーネント

- [HkAuthSubmitButton](./auth-submit-button.md) — 認証情報フォームの送信コントロール。
