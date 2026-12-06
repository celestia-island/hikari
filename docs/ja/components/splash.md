---
title: スプラッシュ
icon: rocket
component:
  layer: layer3
  group: onboarding-system
  order: 380
  vue: HkSplash
  rust: Splash
---

# Splash

`HkSplash` はビューポート全体を占めるブランディング用のスプラッシュです。ロゴ、タイトル、任意のサブタイトルと説明、ステータスバッジ、アクション行、フッターの帯からなります。アプリそのものがメッセージであるときに製品が見せる面で、メンテナンスのお知らせ、「近日公開」ページ、オフライン画面、リリースの告知などに使います。

- このコンポーネントは**静的な構成**です。スタイルシートには `@keyframes` も `transition` もまったくなく、何もアニメーションせず、JS のタイムラインの裏に隠れるものもありません。描画されるものがスナップショットそのものです。
- 状態を持つのはステータスバッジだけです。`status` は `online` / `offline` / `loading` / `coming-soon` のいずれか（既定は `coming-soon`）で、固定のバッジの種類に対応します。
- 再試行の手段を持つエラーページは `HkErrorLanding`、装飾的なテーマウィジェットは [ThemeDecor](./theme-decor.md) です。

## インポート

```tsx
import { HkSplash } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // SplashProps, rsx!, VNode
use hikari_components::theme::{Splash, SplashStatus};
```

Rust の `Splash` は **`theme::`** の中にあり、クレートの glob には入りません。これを確定するために 4 とおりの書き方をコンパイルしました。

| 書き方 | 結果 |
| --- | --- |
| クレート・プレリュードの glob だけを伴う `rsx! { Splash { … } }` | **失敗** — `E0425: cannot find function, tuple struct or tuple variant \`Splash\` in this scope` |
| `rsx! { theme::Splash { … } }` | **失敗** — `error: unexpected token` |
| `use hikari_components::theme::Splash;` の後に `rsx! { Splash { … } }` | **コンパイル成功** |
| `use hikari_components::theme::splash::{Splash, SplashStatus};` の後に裸のタグ | **コンパイル成功** |

`SplashProps` はプレリュードに**ある**ので（テーマのプロップ構造体はそこで再エクスポートされています）、名前付きインポートが必要なのは関数とステータスの列挙型だけです。

## ロゴ、タイトル、サブタイトル、説明スロット

`logo` は画像の URL、`title` は見出しで、同時にロゴの `alt` です。見出しは**必ず**描画される唯一の要素です。`title` が未設定なら `title` スロットにフォールバックし、どちらもなければ空の `h1` になります。そのためタイトルのないスプラッシュも正しい見出し構造を保ちます（中身を入れるべき空の見出しは残りますが）。

`subtitle` は見出しの下の 1 行です。それより長いものは `description` スロットに置き、サブタイトルの下に自由な内容として描画されます。`logo`、`subtitle`、`title` は**両側とも**真偽値で判定されます。空文字列なら何も描画されないので、データ駆動のスプラッシュはホスト側で分岐せずに「ロゴなし」を `""` で渡せます。

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

export default () => (
  <HkSplash
    logo="/logos/hikari.webp"
    title="Hikari"
    subtitle="Console for the island"
    status="coming-soon"
    statusLabel="Preview"
    v-slots={{
      description: () => <p>The console is in preview. Everything you see is live, and nothing is final.</p>,
      actions: () => (
        <a href="#signup">Join the preview</a>
      ),
      footer: () => <span>Build 41 · 2026</span>,
    }}
  />
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    Splash {
        logo: Some("/logos/hikari.webp".to_string()),
        title: Some("Hikari".to_string()),
        subtitle: Some("Console for the island".to_string()),
        status: SplashStatus::ComingSoon,
        status_label: "Preview".to_string(),
        description: Some(rsx! {
            p { "The console is in preview. Everything you see is live, and nothing is final." }
        }),
        actions: Some(rsx! {
            Button { variant: ButtonVariant::Primary, "Join the preview" }
        }),
        footer: Some(rsx! { span { "Build 41 · 2026" } }),
    }
}
```

## ステータスバッジと 2 つのラベルのチャネル

`status` は固定の表を通じてバッジの種類を選びます。`online` → success、`offline` → error、`loading` → warning、`coming-soon` → primary です。認識できないものも `|| "primary"` のガードを伴って表を引くので primary になります。Vue の `status` 文字列を打ち間違えても例外にならず primary のバッジが出るわけです。Rust の `SplashStatus` 列挙型には本物のトークンが 4 つしかないので、このガードが効くのはプロップ経由ではなく `splash_badge_variant(raw)` を通したときです。

**表示されるテキスト**は `statusLabel` が設定されていればそれ、そうでなければ生のトークン（`online`、`offline`、`loading`、`coming-soon`）です。ここが、この API で両側とも利用者に見える唯一の箇所です。「Coming soon」ではなく「coming-soon」とハイフン付きで表示している製品は、ミスではなくトークンをそのまま見せています。

`statusLabel` は両側にあります。`status` は Rust 側では列挙型（`SplashStatus::Offline`）、Vue 側では文字列のユニオンです。

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

const statuses = ["online", "offline", "loading", "coming-soon"] as const;

export default () => (
  <div style={{ display: "grid", gap: "24px" }}>
    {statuses.map((status) => (
      <HkSplash key={status} title={`Status: ${status}`} status={status} />
    ))}
  </div>
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    div { style: "display:grid;gap:24px",
        Splash { title: Some("Status: online".to_string()), status: SplashStatus::Online }
        Splash { title: Some("Status: offline".to_string()), status: SplashStatus::Offline }
        Splash { title: Some("Status: loading".to_string()), status: SplashStatus::Loading }
        Splash { title: Some("Status: coming-soon".to_string()), status: SplashStatus::ComingSoon }
    }
}
```

この 4 つのスプラッシュはどれもビューポート全体を占有します。ルートは箱ではなく高さいっぱいのページ構成だからです。1 つの例に 2 つを積むのはドキュメント上の形だけであり、実際のページにはスプラッシュが 1 つだけあります。

## フッターの帯と見出しのフォールバック

`footer` は構成の最下部、中央寄せの `<main>` の外に `<footer>` の帯を描画するスロットです。ビルド番号、法的な表記、リンクの行など、メッセージではなくページの備品に属する内容を置く場所です。`actions` は `<main>` の中、ステータスバッジの下にある行で、任意のノードを受け取ります。ボタン、リンク、小さなフォームなどです。

`title`（プロップ）は `title` スロットより優先されます。スロットがあるのは、ホストがロゴに対するプロップの `alt` の挙動をあきらめずにスタイル付きのワードマークを描画できるようにするためで、プロップが設定されていれば両側ともスロットは完全に無視されます。

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

export default () => (
  <HkSplash
    subtitle="Scheduled maintenance ends at 04:00 UTC"
    status="loading"
    statusLabel="Maintenance"
    v-slots={{
      title: () => <span>Back in an hour</span>,
      actions: () => (
        <div style={{ display: "flex", gap: "8px" }}>
          <button type="button">Check status</button>
          <button type="button">Notify me</button>
        </div>
      ),
      footer: () => <span>hikari.island · status page</span>,
    }}
  />
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    Splash {
        subtitle: Some("Scheduled maintenance ends at 04:00 UTC".to_string()),
        status: SplashStatus::Loading,
        status_label: "Maintenance".to_string(),
        title_slot: Some(rsx! {
            span { "Back in an hour" }
        }),
        actions: Some(rsx! {
            div { style: "display:flex;gap:8px",
                Button { "Check status" }
                Button { "Notify me" }
            }
        }),
        footer: Some(rsx! { span { "hikari.island · status page" } }),
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `logo` | `String` | `""` | — |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `status` | <code>String as PropType&lt;"online" &#124; "offline" &#124; "loading" &#124; "coming-soon"&gt;</code> | `"coming-soon"` | — |
| `statusLabel` | `String` | `""` | — |

### Rust

**プロップ** — `Splash`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `logo` | `Option<String>` | `None` | Logo image source; `None`/empty skips the `img` entirely. |
| `title` | `Option<String>` | `None` | Heading text; wins over the `title` slot (Vue: <code>props.title &#124;&#124;</code>). |
| `subtitle` | `Option<String>` | `None` | Subtitle line; `None`/empty skips the `p`. |
| `status` | `SplashStatus` | `SplashStatus::ComingSoon` | — |
| `status_label` | `String` | `""` | Badge text override (Vue default `""` → falls back to the token). |
| `title_slot` | `Option<Element>` | `None` | Heading fallback (Vue: the `title` slot). |
| `description` | `Option<Element>` | `None` | Extra copy under the subtitle (Vue: the `description` slot). |
| `actions` | `Option<Element>` | `None` | Action row under the status badge (Vue: the `actions` slot). |
| `footer` | `Option<Element>` | `None` | Bottom band content (Vue: the `footer` slot). |

<!-- api:end -->

## アクセシビリティ

- 見出しは本物の `h1` で、必ず存在する唯一の要素なので、ページには常に最上位の見出しがあります（`title` もスロットも埋まっていなければ空ですが）。実際のページでは空のままにしないでください。
- ロゴの `alt` はタイトルで、タイトルがないときはローカライズされた「Logo」（`hikari::logo.fallbackAlt` / `components.hk.logo.fallbackAlt`）にフォールバックします。隣の `h1` のテキストを繰り返すロゴ画像は 2 回読み上げられます。タイトルを渡して alt にそれを繰り返させるか、重複を受け入れてください。コンポーネントは画像を装飾扱いにしません。
- ステータスバッジは視覚的なものです。バッジの種類が色を担い、テキストは `statusLabel` か生のトークンです。`role="status"` もライブリージョンもないので、状態の変化は読み上げられません。「loading」から「online」へ切り替わるスプラッシュは、ホストがフォーカスを動かすか、アナウンスする必要があります。
- フッターは `<footer>` 要素として描画され、スプラッシュがページの最上位であるときだけ `contentinfo` になります。他の article や section の中に入れ子になると、スコープ付きのフッターになります。
- 構成の中でマウント時にフォーカスを取るものはなく、アクション行は普通の内容です。スプラッシュ自体がキーボード操作可能になることを当てにせず、その中に本物のコントロールを置いてください。

## 関連コンポーネント

- [ThemeDecor](./theme-decor.md) — ページをメッセージで置き換えるのではなく、ページに装飾的なウィジェットを置きたいテーマ向けです。
