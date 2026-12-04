---
title: Badge バッジ
icon: badge
component:
  layer: layer1
  group: data-display
  order: 20
  vue: HkBadge
  rust: Badge
---

# Badge

`HkBadge` はトーン付きの小さなラベルです。ピル（または角のあるチップ、ドットだけ）で、件数やバージョン、「beta」、稼働中インジケーターといった状態をコンテンツの一部に添え、クリックは受け取りません。配色のモデルは変数ベースです。`variant` がテキスト・背景・枠の 3 つのチャネルを整合させ、`color` / `bgColor` / `borderColor` がそのどこか 1 つを上書きします。

- トークン、フィルター、選択のように × で外せるチップは [Tag](./tag.md) です。
- 件数やドットを別の要素の角に固定するものは [HkCornerBadge](./corner-badge.md) です。
- 人物の写真や頭文字を載せる身元チップは [HkAvatar](./avatar.md) です。

## インポート

```tsx
import { HkBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Badge, BadgeVariant, BadgeSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形式は通常の関数 `Badge(BadgeProps { … })` です。`rsx!` の中ではどのプロップも省略でき、コンポーネントの子がバッジのテキストになります。`Badge { "Beta" }` は `<HkBadge>Beta</HkBadge>` と同じマークアップを描画します。

## バリアント

7 つのトーン、`default`（無地の中立ピル）、`primary`、`success`、`error`、`warning`、`info`、`muted` があります。どれも 3 つの色チャネルをまとめて設定し、それぞれがテーマパレットに乗るので、テーマを差し替えたホストではこれらが一斉に色を変えます。

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge>Default</HkBadge>
    <HkBadge variant="primary">Primary</HkBadge>
    <HkBadge variant="success">Success</HkBadge>
    <HkBadge variant="warning">Warning</HkBadge>
    <HkBadge variant="error">Error</HkBadge>
    <HkBadge variant="info">Info</HkBadge>
    <HkBadge variant="muted">Muted</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { "Default" }
        Badge { variant: BadgeVariant::Primary, "Primary" }
        Badge { variant: BadgeVariant::Success, "Success" }
        Badge { variant: BadgeVariant::Warning, "Warning" }
        Badge { variant: BadgeVariant::Error, "Error" }
        Badge { variant: BadgeVariant::Info, "Info" }
        Badge { variant: BadgeVariant::Muted, "Muted" }
    }
}
```

## サイズ、形、文字組み

`size` は `sm` と `md`（デフォルト）の 2 段階で、`data-size` が担います。`pill` のデフォルトは true で、`pill={false}` にすると角のあるチップになります。`mono` はラベルを等幅フォントに変え、`uppercase` は文字間を少し広げて大文字にします。バージョンタグやコードに便利です。

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge size="sm">Small</HkBadge>
    <HkBadge>Medium</HkBadge>
    <HkBadge pill={false}>Square</HkBadge>
    <HkBadge mono>v0.55.530</HkBadge>
    <HkBadge uppercase variant="info">Beta</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { size: BadgeSize::Sm, "Small" }
        Badge { "Medium" }
        Badge { pill: false, "Square" }
        Badge { mono: true, "v0.55.530" }
        Badge { uppercase: true, variant: BadgeVariant::Info, "Beta" }
    }
}
```

## ドットと色の上書き

`dot` はテキストの前に小さな丸いマーカーを置き、中身がまったくないときはバッジがドットだけに縮みます。そのときバッジは余白も枠も背景も落とすので、残るのは空のピルの中のドットではなく、インジケーターそのものです。Vue 形式の `pulse` はそのドットをアニメーションさせます（稼働中・処理中の状態）。`dot` と一緒に使ったときだけ効き、`prefers-reduced-motion` のホストでは静止したドットになります。

3 つの色プロップは `--hk-badge-text` / `--hk-badge-bg` / `--hk-badge-border` のカスタムプロパティを書き込むので、バリアントのチャネルのうちちょうど 1 つだけを上書きし、残り 2 つには触れません。

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge variant="success" dot>Online</HkBadge>
    <HkBadge variant="error" dot pulse>Live</HkBadge>
    <HkBadge variant="success" dot />
    <HkBadge color="#7c3aed" bgColor="#f3e8ff" borderColor="#d8b4fe">Custom ink</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { variant: BadgeVariant::Success, dot: true, "Online" }
        Badge { variant: BadgeVariant::Error, dot: true, "Live" }
        Badge { variant: BadgeVariant::Success, dot: true }
        Badge {
            color: Some("#7c3aed".to_string()),
            bg_color: Some("#f3e8ff".to_string()),
            border_color: Some("#d8b4fe".to_string()),
            "Custom ink"
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `variant` | `String as PropType<BadgeVariant>` | `"default"` | — |
| `dot` | `Boolean` | `false` | — |
| `pulse` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `mono` | `Boolean` | `false` | — |
| `uppercase` | `Boolean` | `false` | — |
| `pill` | `Boolean` | `true` | — |
| `color` | `String` | `undefined` | — |
| `bgColor` | `String` | `undefined` | — |
| `borderColor` | `String` | `undefined` | — |

### Rust

**プロップ** — `Badge`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `variant` | `BadgeVariant` | `BadgeVariant::Default` | — |
| `dot` | `bool` | `false` | Render the leading dot marker. |
| `size` | `BadgeSize` | `BadgeSize::Md` | — |
| `mono` | `bool` | `false` | Monospace ink (`data-mono`). |
| `uppercase` | `bool` | `false` | Uppercase ink (`data-uppercase`). |
| `pill` | `bool` | `true` | Pill radius (Vue default true; `false` emits `data-pill="false"`). |
| `color` | `Option<String>` | `None` | `--hk-badge-text` override. |
| `bg_color` | `Option<String>` | `None` | `--hk-badge-bg` override. |
| `border_color` | `Option<String>` | `None` | `--hk-badge-border` override. |
| `children` | `Element` | `(empty)` | The badge content (Vue: the default slot). |

<!-- api:end -->

## アクセシビリティ

- バッジは `<span>` です。ロールを持たず、フォーカスもできず、クリックも受け取らないので、タブ順に入ることはありません。
- アクセシブルな内容はテキストであり、バリアントの色が内容になることはありません。緑の塗りだけで「Success」を伝えるバッジは、そのまま「Success」とだけ読み上げられます。意味は必ずテキストに持たせてください。
- テキストのないドットは空のマーカーを描画し、これは装飾です。何も読み上げませんが、それは意図された挙動です。ドットだけが状態を伝える場合、状態は周囲のテキストに書いてください。
- `uppercase` は見た目だけの変換です。テキストノードは支援技術向けにもコピー＆ペースト向けにも元の大文字小文字を保ちます。

## 関連コンポーネント

- [Tag](./tag.md) — 閉じるボタンを任意で持つ、外せるチップ。
- [HkCornerBadge](./corner-badge.md) — 別の要素の角に固定するドットや件数。
- [HkAvatar](./avatar.md) — 丸い身元チップ。
