---
title: AvatarButton アバターボタン
icon: circle-user
component:
  layer: layer1
  group: buttons
  order: 100
  vue: HkAvatarButton
  rust: AvatarButton
---

# AvatarButton

`HkAvatarButton` はアバターのトリガーです。あらゆるアプリケーションの画面上部にある丸いアカウントボタンです。共有のアバター文法——画像、画像がないか読み込みに失敗したときの優雅な文字フォールバック、28px の丸い足場——を所有するので、どの画面も同じようにこれを描画します。

- これはトリガーであり、メニューではありません。押すと何が開くかはホストのものです。それが最初から入っている標準のコンソールヘッダーについては、管理ヘッダーを参照してください。
- あるコンテンツが誰のものかを、アクションなしで示すときは、ボタンではなくアバターを使ってください。

## インポート

```tsx
import { HkAvatarButton } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::AvatarButton;
```

Vue 形式ではコンポーネントは名前付きエクスポートの `HkAvatarButton` です。Rust 形式では関数は `hikari_components::theme::AvatarButton` なので、フェンスはそのためのブロックスコープの `use` で始まります。

## 画像、文字、空の名前

`avatarUrl` が画像です。`username` は画像がないときに表示する文字——先頭の 1 文字を大文字にしたもの——であり、画像の alt テキストでもあります。どちらもなければ、ボタンは `?` を表示します。`label` はトリガーのアクセシブル名で、ユーザーが誰かをではなく、何を開くかを述べるべきです。

```hikari tsx
import { HkAvatarButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };
const indigo = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%236366f1'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";

export default () => (
  <div style={row}>
    <HkAvatarButton avatarUrl={indigo} username="Hikari" label="Account menu" />
    <HkAvatarButton username="Hikari" label="Account menu" />
    <HkAvatarButton label="Sign in" />
  </div>
);
```

```hikari rust
use hikari_components::theme::AvatarButton;
let indigo = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%236366f1'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        AvatarButton {
            avatar_url: indigo.to_string(),
            username: "Hikari".to_string(),
            label: Some("Account menu".to_string()),
        }
        AvatarButton { username: "Hikari".to_string(), label: Some("Account menu".to_string()) }
        AvatarButton { label: Some("Sign in".to_string()) }
    }
}
```

## 開くもの

`popup` は `aria-haspopup` の値で、ドロップダウンなら `"menu"`、ドロワーなら `"dialog"` です。`expanded` は `aria-expanded` で、そのメニューが開いているかどうかを表します。ドロワーモードのトリガーは展開状態を持ちません。通知すべき状態がないからです。

```hikari tsx
import { HkAvatarButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };
const teal = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%230d9488'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";

export default () => (
  <div style={row}>
    <HkAvatarButton avatarUrl={teal} username="Nadiya" label="Account menu" popup="menu" expanded />
    <HkAvatarButton avatarUrl={teal} username="Nadiya" label="Account menu" popup="menu" expanded={false} />
    <HkAvatarButton avatarUrl={teal} username="Nadiya" label="Profile drawer" popup="dialog" />
  </div>
);
```

```hikari rust
use hikari_components::theme::{AvatarButton, AvatarButtonPopup};
let teal = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%230d9488'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        AvatarButton {
            avatar_url: teal.to_string(),
            username: "Nadiya".to_string(),
            label: Some("Account menu".to_string()),
            popup: Some(AvatarButtonPopup::Menu),
            expanded: Some(true),
        }
        AvatarButton {
            avatar_url: teal.to_string(),
            username: "Nadiya".to_string(),
            label: Some("Account menu".to_string()),
            popup: Some(AvatarButtonPopup::Menu),
            expanded: Some(false),
        }
        AvatarButton {
            avatar_url: teal.to_string(),
            username: "Nadiya".to_string(),
            label: Some("Profile drawer".to_string()),
            popup: Some(AvatarButtonPopup::Dialog),
        }
    }
}
```

## インタラクション

`click` はネイティブの `MouseEvent` を運びます。例はアカウントの切り替えで、押すたびに次のユーザーへ進み、新しい `avatarUrl` は読み込みをやり直します。小さなメニューが並んで開き、`expanded` がそれに従います。

```hikari tsx
import { ref } from "vue";
import { HkAvatarButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const indigo = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%236366f1'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";
const teal = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%230d9488'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";
const users = [
  { name: "Hikari", avatar: indigo },
  { name: "Nadiya", avatar: teal },
  { name: "Guest", avatar: "" },
];
const box: CSSProperties = { position: "relative", width: "fit-content" };
const menu: CSSProperties = {
  position: "absolute",
  top: "36px",
  left: 0,
  minWidth: "160px",
  padding: "4px",
  border: "1px solid #e4e4e7",
  borderRadius: "8px",
  background: "#ffffff",
  boxShadow: "0 4px 16px rgba(0, 0, 0, 0.12)",
};

export default () => {
  const index = ref(0);
  const open = ref(false);
  const user = () => users[index.value] ?? users[0];
  return (
    <div style={box}>
      <HkAvatarButton
        avatarUrl={user().avatar}
        username={user().name}
        label="Account menu"
        popup="menu"
        expanded={open.value}
        onClick={() => {
          index.value = (index.value + 1) % users.length;
          open.value = !open.value;
        }}
      />
      {open.value ? <div style={menu}>Signed in as {user().name}</div> : null}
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
| `avatarUrl` | `String` | `""` | — |
| `username` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `popup` | <code>String as PropType&lt;"menu" &#124; "dialog" &#124; undefined&gt;</code> | `undefined` | — |
| `expanded` | `Boolean` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**プロップ** — `AvatarButton`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `avatar_url` | `String` | `""` | Avatar image URL; empty renders the letter fallback (Vue `avatarUrl`, default ""). |
| `username` | `String` | `""` | Signed-in name: the fallback letter, and the image's `alt`. |
| `label` | `Option<String>` | `None` | Accessible label for the trigger — what it OPENS, not who it is. |
| `popup` | `Option<AvatarButtonPopup>` | `None` | `aria-haspopup` value (Vue `popup`). |
| `expanded` | `Option<bool>` | `None` | `aria-expanded`; omit for drawer-mode triggers (no open state). |
| `failed` | `bool` | `false` | CONTROLLED failed-load latch (Vue: the internal `avatarFailed` ref). |
| `on_error` | `Option<EventHandler<()>>` | `None` | The trigger image failed to load (the host sets `failed`). |
| `on_click` | `Option<EventHandler<MouseEvent>>` | `None` | Trigger pressed (Vue: the `click` emit, the event verbatim). |

<!-- api:end -->

## 注意

- Rust のミラーは状態を持ちません。画像の読み込み失敗は `on_error` で報告され、ホストが `failed` プロップを設定したときにだけ記憶されます。新しい `avatar_url` でそれを消すのもホストの仕事です。
- Vue 形式では追加の属性がボタン要素へそのまま渡ります。Rust 形式は型付きのプロップだけです。
- ボタンには意図的にホバーのベールがありません。開くのはメニューであり、アバターのエディターではないからです。

## アクセシビリティ

- 常に `label` を渡してください。これはボタンのアクセシブル名（`aria-label`）で、行き先を名指しすべきです。「ユーザー名」ではなく「アカウントメニュー」のように。
- `popup` と `expanded` は、実際に開くものと合うように設定してください。支援技術が読み上げるのはこれらです。
- 画像の alt テキストはユーザー名です。文字のフォールバックは、ラベル以外に支援技術へ渡すテキストを持ちません。

## 関連コンポーネント

- [HkAuthSsoButton](./auth-sso-button.md) — サインイン中のユーザーではなく、サインインのためのアイデンティティタイル。
- [HkHoverRevealAction](./hover-reveal-action.md) — 行のアクションを求められるまで隠しておきます。
