---
title: CopyBadge コピーバッジ
icon: copy
component:
  layer: layer1
  group: data-display
  order: 160
  vue: HkCopyBadge
  rust: CopyBadge
---

# CopyBadge

`HkCopyBadge` はインタラクティブなタグの標準です。テキストを選択せず、クリックでコピーするバッジで、「Click to copy」のツールチップが付きます。どのバッジでもテキスト選択は無効ですが、このバッジは契約の残り半分を足します。ホバーのヒントとコピー自体で、共有のクリップボード＋トースト経路を通るので、どのホストも同じローカライズ済みトーストで確認を返します。

- 描画されたラベルがデフォルトのペイロードです。コピーすべき文字列が表示と異なるとき（短い表示 ID の背後に長い ID があるなど）は `value` を渡してください。
- 単なるラベルのタグは [HkTag](./tag.md)、状態の表示は [HkStatusPill](./status-pill.md) です。コピーバッジだけが*ボタン*です。
- `action` はクリックの挙動を丸ごと差し替えます（パネルを開く、レコードへ飛ぶなど）。ツールチップがコピーを名乗り続けないときにだけ正直になります。`tooltip` も併せて渡してください。

## インポート

```tsx
import { HkCopyBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::copy_badge::CopyBadge; // under `theme::copy_badge`, not at the crate root
use hikari_components::prelude::*;                   // rsx!, VNode, Callback, BadgeVariant, BadgeSize
```

Rust 側のインポートは意図的に長い形になっています。`CopyBadge` は `theme/copy_badge.rs` で宣言され、クレートのルートはそれを再エクスポートしません。`theme/mod.rs` はそのモジュールの項目を再エクスポートしますが、ルート自身の `pub use theme::{ … }` はテーマ API しか列挙していないので、`use hikari_components::*` でも `use hikari_components::theme::CopyBadge` でもこのコンポーネントは入ってきません。Rust 形式はステートレスで、クリップボードも持ちません。`on_copy` が解決済みのペイロードを受け取り、書き込みと確認のトーストはホストが行います。

## コピーの面

クリックはまず伝播を止めます（選択可能な行の中のタグが、行を選択せずにコピーできるように）。その後でコピーします。キーボード経路は Enter か Space で、スクロールを抑止し行へ到達しないようにしたうえで、同じアクティベーションを行います。`value` は空白のまま保持されます。空の `value` は何もコピーせず、`value` がないときは前後を詰めたラベルがペイロードになります。

インタラクションを動かして見せられるのは TSX のフェンスだけです。下のバッジをクリックすると、共有のクリップボード＋トースト経路でペイロードがコピーされます。

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkCopyBadge>acct_9f2c41</HkCopyBadge>
    <HkCopyBadge value="build_7c3e91aa4f2b">build_7c3e</HkCopyBadge>
    <HkCopyBadge variant="primary">#release-055</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "acct_9f2c41".to_string() }
        CopyBadge {
            label: "build_7c3e".to_string(),
            value: Some("build_7c3e91aa4f2b".to_string()),
        }
        CopyBadge { label: "#release-055".to_string(), variant: BadgeVariant::Primary }
    }
}
```

Rust のフェンスは静的なバッジの面を描画します。スナップショットはクリックを実行できないので、そちらのコピー経路は `on_copy` の受け口です。ホストが配線し、クリップボードへの書き込みとトーストを所有します。

## バッジの構造

`variant` と `size` は `HkBadge` 自身のトークン（`default` / `primary` / `success` / `error` / `warning` / `info` / `muted`、および `sm` / `md`）なので、このピルは隣のバッジと揃います。`mono` はラベルを等幅フォントに、`uppercase` は大文字に、`pill`（デフォルトでオン）は完全な丸に、`dot` は先頭のステータスドットを加えます。`dot` にラベルがないときはドットだけのバッジに縮みます。`color`、`bgColor`、`borderColor` はバッジの CSS 変数を通じてトーンを上書きします。

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkCopyBadge variant="success" size="sm">ready</HkCopyBadge>
    <HkCopyBadge variant="warning" dot>degraded</HkCopyBadge>
    <HkCopyBadge variant="info" mono>trace_4a91</HkCopyBadge>
    <HkCopyBadge variant="muted" uppercase pill={false}>edge-2</HkCopyBadge>
    <HkCopyBadge bgColor="#eef2ff" color="#3730a3">themed</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "ready".to_string(), variant: BadgeVariant::Success, size: BadgeSize::Sm }
        CopyBadge { label: "degraded".to_string(), variant: BadgeVariant::Warning, dot: true }
        CopyBadge { label: "trace_4a91".to_string(), variant: BadgeVariant::Info, mono: true }
        CopyBadge {
            label: "edge-2".to_string(),
            variant: BadgeVariant::Muted,
            uppercase: true,
            pill: false,
        }
        CopyBadge {
            label: "themed".to_string(),
            bg_color: Some("#eef2ff".to_string()),
            color: Some("#3730a3".to_string()),
        }
    }
}
```

## 無効時とアクション時の面

`disabled` はインタラクティブ性を丸ごと落とします。ツールチップもポインターカーソルもボタンのセマンティクスもなくなり、不活性なバッジの面がそのまま描画されます。コピー専用クラスも外れるので、スタイルシートのカーソルとフォーカスの規則も当たりません。`action` はコピーをコールバックに置き換えるので、自前の `tooltip` を必ず添えてください。さもなければホバーのヒントがコピーを名乗り続けます。

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };
const open = () => window.alert("The host opens its own panel here.");

export default () => (
  <div style={row}>
    <HkCopyBadge disabled>acct_9f2c41</HkCopyBadge>
    <HkCopyBadge action={open} tooltip="Open the run panel">#run-4a91</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "acct_9f2c41".to_string(), disabled: true }
        CopyBadge {
            label: "#run-4a91".to_string(),
            action: Some(Callback::new(|_unit: ()| {})),
            tooltip: Some("Open the run panel".to_string()),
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
| `value` | `String` | `undefined` | — |
| `tooltip` | `String` | `undefined` | — |
| `action` | `Function as PropType<() => void>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `variant` | `String as PropType<BadgeVariant>` | `"default"` | — |
| `dot` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `mono` | `Boolean` | `false` | — |
| `uppercase` | `Boolean` | `false` | — |
| `pill` | `Boolean` | `true` | — |
| `color` | `String` | `undefined` | — |
| `bgColor` | `String` | `undefined` | — |
| `borderColor` | `String` | `undefined` | — |

### Rust

**プロップ** — `CopyBadge`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | What a click copies; `None` falls back to the rendered `label` (Vue: the badge root's `textContent`, trimmed). |
| `tooltip` | `Option<String>` | `None` | Tooltip override; `None` uses the localized "Click to copy". |
| `action` | `Option<Callback<()>>` | `None` | Swaps the click behavior outright (must come with a custom `tooltip` so the hint stops claiming copy — Vue warns otherwise). |
| `disabled` | `bool` | `false` | Render the inert badge face: no tooltip, no click, no cursor. |
| `variant` | `BadgeVariant` | `BadgeVariant::Default` | — |
| `dot` | `bool` | `false` | — |
| `size` | `BadgeSize` | `BadgeSize::Md` | — |
| `mono` | `bool` | `false` | — |
| `uppercase` | `bool` | `false` | — |
| `pill` | `bool` | `true` | — |
| `color` | `Option<String>` | `None` | — |
| `bg_color` | `Option<String>` | `None` | — |
| `border_color` | `Option<String>` | `None` | — |
| `label` | `String` | `""` | The rendered badge text (also the default copy payload base). |
| `class` | `String` | `""` | Host class merged onto the badge root (Vue: `attrs.class`). |
| `on_copy` | `Option<Callback<String>>` | `None` | Copy sink — receives the resolved payload (wasip2 has no clipboard; see the CLIPBOARD delta). |

<!-- api:end -->

## アクセシビリティ

- タグは本物のボタンです。`role="button"` と `tabindex="0"` を持ち、Enter と Space はどちらもアクティベーションの前に `preventDefault` と `stopPropagation` を行います。選択可能な行の中のタグが、行を選択したりスクロールさせたりすることはありません。
- クリックはコピーの前に伝播を止めるので、タグをクリック可能なカードで包んでも安全です。
- 表示されている間、Vue ではツールチップのポップアップが `aria-describedby` でバッジに結び付けられ、フォーカス時にヒントが読み上げられます。Rust ミラーでは `Tooltip` がラッパーの層でその結び付けを担います。
- 無効時の面はボタンのセマンティクスもツールチップも保たないので、操作可能として読み上げられません。状態は文言で伝えてください。
- `.hk-badge` は基底でテキスト選択を禁じているので、周囲の散文から始まったドラッグでコピーバッジが中途半端に選択されることはありません。

## 関連コンポーネント

- [HkTag](./tag.md) — コピーの契約を持たない同じピル。ユーザーが外せるフィルターや選択に使います。
- [HkStatusPill](./status-pill.md) — ドットと語で表す、コンパクトなヘルス表示。
- [HkShareBar](./share-bar.md) — 比率の行。Rust ミラーも同じ `on_copy` の継ぎ目を持ちます。
- [Comment](./comment.md) — コメントブロック。コピー可能なハンドルが著者名の横に置かれることが多い場所です。
