---
title: CornerBadge コーナーバッジ
icon: badge-plus
component:
  layer: layer1
  group: data-display
  order: 60
  vue: HkCornerBadge
  rust: CornerBadge
---

# CornerBadge

`HkCornerBadge` はアンカーに固定する印です。ドット、または `N+` で頭打ちにした通知件数、または短い任意ラベルを、デフォルトスロットの中身の角に（あるいはその脇に）置きます。手作りの「トリガーの上のバッジ」がどれも収束していったのがこのコンポーネントで、デフォルトでは装飾です。アンカーがすでに公開している状態を見える形にするだけで、何かを読み上げるのは `label` プロップを与えたときだけです。

- スロットは**アンカー**であって、ラベルのテキストではありません。ここに両方を詰め込むと、子のアンカー自身のテキストがバッジへ漏れ出していました。このコンポーネントはそのバグを退場させるためのものです。
- コンテンツの流れに属する単体のステータスピルには [Badge](./badge.md) を、外せる実体チップには [Tag](./tag.md) を使ってください。

## インポート

```tsx
import { HkCornerBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::CornerBadge;  // not in the crate root, see the note below
use hikari_components::prelude::*;          // rsx!, VNode
```

Rust ミラーは `hikari_components::theme` の下にあります。このページのコンポーネントはクレートのルートではなくテーマモジュール側にあるので、`use hikari_components::*;` では `CornerBadge` がスコープに入らず、モジュールから名前をインポートする必要があります。列挙型 `CornerBadgeVariant` と `CornerBadgePlacement` も同じモジュールから一緒に付いてきます。以下の各例は単体でコンパイルされるので、どれもこのインポートを繰り返しています。

`rsx!` のコンポーネントブロックは識別子しか受け付けてパスを受け付けません。`theme::CornerBadge { … }` は解析できません。インポートは `rsx!` の前にブロックレベルの `use` として置く必要があり、例もその形に従っています。

Rust 形式は通常の関数 `CornerBadge(CornerBadgeProps { … })` です。`rsx!` の中ではどのプロップも省略でき、コンポーネントの子がアンカーになります。

## 件数、頭打ち、任意テキスト

`count` はその数を描画します。`0` は `showZero` がない限り印を隠し（通知の意味論です）、`max` を超える件数は `{max}+` と描画され、`max` に等しい件数はそのままの数を描画します。件数がないときは `text` がラベルになり、空文字列なら印は隠れます。件数の形が `text` より優先されます。

印そのものは `label` を与えない限り `aria-hidden` です。件数がここでは視覚的な主張にとどまるのはそのためで、ホストが名前を付けるまで何も読み上げません。

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge count={3}>
      <HkBadge variant="primary">Inbox</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={128} max={99} label="128 unread messages">
      <HkBadge variant="primary">Unread</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge text="beta" variant="info">
      <HkBadge>Release</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={0}>
      <HkBadge>Zero</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { count: Some(3),
            Badge { variant: BadgeVariant::Primary, "Inbox" }
        }
        CornerBadge { count: Some(128), max: Some(99),
            Badge { variant: BadgeVariant::Primary, "Unread" }
        }
        CornerBadge { text: Some("beta".to_string()), variant: CornerBadgeVariant::Info,
            Badge { "Release" }
        }
        CornerBadge { count: Some(0),
            Badge { "Zero" }
        }
    }
}
```

## ドット

`dot` はテキストをまったく持たない、ドットだけの形（信号機のマーカー）を描画します。テキストの解決が件数を隠したときでも `dot` が設定されていれば表示され、そのとき印はドット自身の形状を保ちます。

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge dot variant="success">
      <HkBadge>Online</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge dot variant="error" label="Degraded">
      <HkBadge>Degraded</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge dot>
      <HkBadge>Idle</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { dot: true, variant: CornerBadgeVariant::Success,
            Badge { "Online" }
        }
        CornerBadge { dot: true, variant: CornerBadgeVariant::Error, label: Some("Degraded".to_string()),
            Badge { "Degraded" }
        }
        CornerBadge { dot: true,
            Badge { "Idle" }
        }
    }
}
```

## 配置とオフセット

6 つの配置は 2 つの系統に分かれます。`top-right`、`top-left`、`bottom-right`（デフォルト）と `bottom-left` はアンカーに**重なります**。印は角を中心に据わり、半分が縁をまたぎます。`right` と `left` はラッパーの流れの中でアンカーの脇に、縦方向に中央揃えで置かれるので、アンカー自身の箱とテキストを覆いません。ボタングループやタブトリガーのデフォルトはこちらです。

`offset` は追加の余白をピクセル数で表します。角に置くときは印を角から押し出し、脇に置くときは共通の隙間に加算します。`0`（デフォルト）は「角に据わる」という意味で、カスタムプロパティはまったく書きません。

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge count={2} placement="top-right">
      <HkBadge>Sessions</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={2} placement="bottom-left" offset={4}>
      <HkBadge>Sessions</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={2} placement="right">
      <HkBadge>Filters</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge text="5h" placement="left">
      <HkBadge>Range</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::TopRight,
            Badge { "Sessions" }
        }
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::BottomLeft, offset: 4,
            Badge { "Sessions" }
        }
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::Right,
            Badge { "Filters" }
        }
        CornerBadge { text: Some("5h".to_string()), placement: CornerBadgePlacement::Left,
            Badge { "Range" }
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
| `variant` | `String as PropType<CornerBadgeVariant>` | `"primary"` | — |
| `dot` | `Boolean` | `false` | — |
| `count` | `Number` | `undefined` | — |
| `max` | `Number` | `undefined` | — |
| `showZero` | `Boolean` | `false` | — |
| `text` | `String` | `undefined` | — |
| `placement` | `String as PropType<CornerBadgePlacement>` | `"bottom-right"` | — |
| `offset` | `Number` | `0` | — |
| `label` | `String` | `undefined` | — |

### Rust

**プロップ** — `CornerBadge`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `variant` | `CornerBadgeVariant` | `CornerBadgeVariant::Primary` | — |
| `dot` | `bool` | `false` | Bare dot form (the green/red/traffic light) — renders no text. |
| `count` | `Option<i64>` | `None` | Count form: the number, or `{max}+` past `max`, hidden at `0` unless `show_zero`. |
| `max` | `Option<i64>` | `None` | — |
| `show_zero` | `bool` | `false` | — |
| `text` | `Option<String>` | `None` | Custom label text (the pill form). |
| `placement` | `CornerBadgePlacement` | `CornerBadgePlacement::BottomRight` | Where the mark hangs (Vue: `placement`; the three corner families overlay, `Right`/`Left` sit beside the anchor). |
| `offset` | `i64` | `0` | Extra clearance in px. |
| `label` | `Option<String>` | `None` | Accessible name; without it the mark is decorative (`aria-hidden`). |
| `children` | `Element` | `(empty)` | The anchored child (Vue: the default slot). |

<!-- api:end -->

## アクセシビリティ

- `label` がないとき、印は `aria-hidden="true"` の装飾で、丸ごと読み飛ばされます。アンカーが同じことをすでに述べているならそれは正しい挙動です。件数がどこでも読み上げられていないなら `label` を渡してください。印はその `aria-label` を持つ `role="img"` になり、件数がスクリーンリーダーに届く唯一の経路になります。
- 印は `pointer-events: none` を設定し、フォーカスもできません。アンカーからクリックやタブの停止点を奪うことはありません。
- 脇への配置（`right` / `left`）は文書順でアンカーの後に読まれます。`left` ではスタイルシートが DOM を変えずに印をアンカーより手前へ動かすので、ラベルは単体でも意味が通じるようにしてください。
- ラベルは完結した句として読めるべきです。「128 unread messages」のように。「128」だけだと、主語のない裸の数として読み上げられます。

## 関連コンポーネント

- [Badge](./badge.md) — アンカーの角ではなくコンテンツの流れに置く、単体のトーン付きラベル。
- [Tag](./tag.md) — 外せる実体チップ。
- [HkAvatar](./avatar.md) — この印を載せることが多い、丸い身元チップ。
