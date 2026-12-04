---
title: Alert アラート
icon: triangle-alert
component:
  layer: layer1
  group: feedback
  order: 10
  vue: HkAlert
  rust: Alert
---

# Alert

`HkAlert` は静的なメッセージの帯です。1 つのグリフ、任意の太字の見出し、1 行の本文を、4 つのセマンティックバリアントのいずれかのインクで描きます。ページ、カード、フォームの流れの中に置かれ、浮かぶこともしなければ、期限切れになることも、フォーカスを取ることもありません。

- 単独で現れ、角から滑り込み、ひとりでに消えるものは一時的な通知であり、アラートではありません。
- ページが続く前に判断を必要とするアクションは、メッセージの帯ではなく [HkConfirmDialog](./confirm-dialog.md) か [HkModal](./modal.md) に入れるべきです。

## インポート

```tsx
import { HkAlert, type AlertVariant, type AlertSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Alert, AlertVariant, AlertSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## バリアント

`variant` はインクと通知の口調を同時に決めます。`error`（デフォルト）、`warning`、`info`、`success` です。各バリアントはグリフも選びます。`error` と `warning` には三角形、`info` には情報の印、`success` にはチェック印です。だから色が登録される前でもメッセージは正しく読めます。

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert variant="error" message="The card was declined by the bank." />
    <HkAlert variant="warning" message="Your session expires in 5 minutes." />
    <HkAlert variant="info" message="Nightly backups run at 02:00 UTC." />
    <HkAlert variant="success" message="Your changes have been saved." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert { variant: AlertVariant::Error, message: "The card was declined by the bank.".to_string() }
        Alert { variant: AlertVariant::Warning, message: "Your session expires in 5 minutes.".to_string() }
        Alert { variant: AlertVariant::Info, message: "Nightly backups run at 02:00 UTC.".to_string() }
        Alert { variant: AlertVariant::Success, message: "Your changes have been saved.".to_string() }
    }
}
```

## タイトル、サイズ、バナー

`title` は本文の上に太字の見出しを加えます。`size` は `sm` から `md`（デフォルト）、`lg` へ文字を段階的に変え、`banner` は帯をページヘッダーの直下にすき間なく収まる全幅の提示に変えます。`padding` はボックスの余白を共有のコンテナの段階——`none`、`xs`、`sm`、`md`、`lg`——の 1 つで上書きし、すべてのコンテナが読む同じ `--hk-pad` カスタムプロパティに書き込むので、1 つのスタイルシートが両方のレンダラーに仕えます。下の Rust の例はサイズの段階だけを示します。ミラーには `padding` フィールドが存在しますが（`Option<HkPad>`）、`HkPad` 型は文書化された `use hikari_components::*` と prelude のインポートからは到達できないので、例ではそれを綴れません。これらのページではなく上流で直す価値のある再エクスポートの抜けです。

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert
      variant="error"
      title="We could not reach the server"
      message="Your draft is kept locally. Retry once the network is back."
    />
    <HkAlert variant="info" message="Compact step" size="sm" padding="xs" />
    <HkAlert variant="warning" message="The database is read-only for maintenance." banner />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert {
            variant: AlertVariant::Error,
            title: Some("We could not reach the server".to_string()),
            message: "Your draft is kept locally. Retry once the network is back.".to_string(),
        }
        Alert {
            variant: AlertVariant::Info,
            message: "Compact step".to_string(),
            size: AlertSize::Sm,
        }
        Alert {
            variant: AlertVariant::Warning,
            message: "The database is read-only for maintenance.".to_string(),
            banner: true,
        }
    }
}
```

## 却下とカスタムコンテンツ

`closable` を付けると、帯の末尾側に ✕ が付き、これは `close` を発火します。Vue は押下時にインスタンス自身を却下します。`v-model` がないので、もう一度表示するには呼び出し側で再マウントする必要があります。Rust のミラーには隠れるべきローカル状態がありません。`visible` が `true` の間は描画し続け、`on_close` を発火し、ホストが `visible` を反転させます（またはアラートをアンマウントします）。下の 2 番目のステージが示すのはその形です。

`icon` スロット（Rust では `icon` 要素のプロップ）はバリアントのグリフを置き換え、デフォルトスロット（Rust では `body`）は `message` のテキストを置き換えます。

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert
      variant="info"
      closable
      message="A new version is available."
      onClose={() => {}}
      v-slots={{ icon: () => <HkIcon name="Package" size={20} /> }}
    />
    <HkAlert variant="success" title="Import finished" message="312 rows added, 4 skipped." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert {
            variant: AlertVariant::Info,
            message: "A new version is available.".to_string(),
            closable: true,
            icon: Some(rsx! { Icon { icon: MdiIcon::Package, size: 18 } }),
        }
        Alert {
            variant: AlertVariant::Success,
            title: Some("Import finished".to_string()),
            message: String::new(),
            body: Some(rsx! { span { "312 rows added, 4 skipped." } }),
        }
    }
}
```

## アクセシビリティ

- ルートはオプトアウトしない限りリビングリージョンを運びます。`error` と `warning` は `role="alert"` と `aria-live="assertive"` を公開し、`info` と `success` は `role="status"` と `aria-live="polite"` を公開します。帯全体が 1 つのリージョンなので、見出しと本文はまとめて読み上げられます。
- リビングリージョンが通知するのは、それが登録された後に挿入された、または変更されたコンテンツだけです。マウント時点ですでに存在するアラートは、静的なテキストと同じく文書順に読まれます。条件が現れたときにアラートをマウントしてください。リポジトリ内の消費側もそう使っています。
- `ownsLiveRegion={false}` は見た目を保ったまま `role` / `aria-live` の組を外します。リビングリージョンをすでに所有するコンテナの内側に入れ子になったアラートのためのものです。オプトアウトがなければ、入れ子のアラートは 2 回読み上げられてしまいます。
- 色だけに頼らないでください。バリアントのグリフがインクと同じ意味を運びます。
- ✕ はアクセシブル名を持つ標準のアイコンボタン（`hikari::alert.close`、なければ「Close」）で、帯の中で唯一フォーカス可能な部分です。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `variant` | `String as PropType<AlertVariant>` | `"error"` | — |
| `message` | `String` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `false` | — |
| `banner` | `Boolean` | `false` | — |
| `size` | `String as PropType<AlertSize>` | `"md"` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `ownsLiveRegion` | `Boolean` | `true` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `close` | — |

### Rust

**プロップ** — `Alert`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `variant` | `AlertVariant` | `AlertVariant::Error` | Semantic variant; also picks the default icon and the ink color. |
| `message` | `String` | `""` | Body text (Vue: `message`, required). |
| `title` | `Option<String>` | `None` | Optional bold heading above the body (`hk-alert-title`). |
| `closable` | `bool` | `false` | Render the ✕ button; clicking hides this instance and fires `AlertProps::on_close`. |
| `banner` | `bool` | `false` | Full-width banner presentation (`hk-alert-banner`). |
| `size` | `AlertSize` | `AlertSize::Md` | Size step (`hk-alert-{size}`). |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`; see `utils::pad`). |
| `owns_live_region` | `bool` | `true` | Mirror of the Vue `ownsLiveRegion` prop (default `true`): `false` drops the root's `role`/`aria-live` pair while keeping the visuals, for an alert nested inside a container that already owns the live region (the failed `HkAuthHandoff` card). |
| `icon` | `Option<Element>` | `None` | Icon slot: replaces the per-variant default icon. |
| `body` | `Option<Element>` | `None` | Body slot (Vue: the default slot). |
| `visible` | `bool` | `true` | Keep rendering the alert (Vue: the uncontrolled local dismissal flag; see the file-header delta — the host owns this on the Rust side). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the ✕ button is clicked; the host flips `visible`. |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 関連コンポーネント

- [HkSpinner](./spinner.md) — メッセージを持たないインラインの処理中インジケーター。
- [HkEmptyState](./empty-state.md) — まだコンテンツのない領域のプレースホルダー。読み込み中のバリアントも含みます。
- [HkLoadingVeil](./loading-veil.md) — ナビゲーションの間の待ちを覆うブロッキングのオーバーレイ。
- [Button](./button.md) — アラートがしばしば指し示すテキストのアクション。
- [HkConfirmDialog](./confirm-dialog.md) — 取り返しのつかない手順の前に尋ねるもの。
