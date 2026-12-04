---
title: StatusRow ステータス行
icon: badge-check
component:
  layer: layer1
  group: data-display
  order: 100
  vue: HkStatusRow
  rust: StatusRow
---

# StatusRow

`HkStatusRow` はファミリーの標準の「あるものとその状態」の行です。左端の 3px のステータスレール、アイコンチップ、その下に任意のステータス行を積んだタイトル、そして任意の末尾のアクションです。1 つの構造がメンバー、サービス、インストールチェックリストの項目のあらゆる一覧に使えるので、登録ウィザードのメンバーリストとデスクトップのサービスパネルは同じように読めます。

- `tone` は行の唯一の状態の軸です。`neutral`、`info`、`success`、`warning`、`error` です。ホストが自分のドメインの状態を色調に対応付け、行がそれを推測することは決してありません。
- `absent` は静かなバリアントです。期待されているが存在しない項目のために、破線の縁と下げた不透明度を使います。
- 必要なのがサービスの稼働状態だけなら、それは [HkStatusPill](./status-pill.md) です。行は、名前と文、おそらくボタンも必要とする場合のためのものです。

## インポート

```tsx
import { HkStatusRow } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusRow, StatusRowTone
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## 色調

5 つの色調で、デフォルトは `neutral` です。レール、枠、チップの塗りはすべて色調のクラスからセレクターで決まるので、3 つのチャネルが食い違うことはありません。Vue の `HkStatusRow` は色調をまさにこの 5 つの文字列に対して検証し、Rust の enum はそれ以外を強制変換せずに拒否します。

```hikari tsx
import { HkStatusRow } from "@celestia-island/hikari";
import { HkIconChip } from "@celestia-island/hikari";
import { Server, CircleCheck, TriangleAlert, CircleAlert, CircleHelp } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px" };

export default () => (
  <div style={column}>
    <HkStatusRow tone="neutral" title="gateway" status="Not classified yet" v-slots={{ icon: () => <HkIconChip icon={CircleHelp} tone="muted" /> }} />
    <HkStatusRow tone="info" title="hub" status="Running 0.2.0" v-slots={{ icon: () => <HkIconChip icon={Server} tone="info" /> }} />
    <HkStatusRow tone="success" title="edge-1" status="Online" v-slots={{ icon: () => <HkIconChip icon={CircleCheck} tone="success" /> }} />
    <HkStatusRow tone="warning" title="edge-2" status="High round-trip latency" v-slots={{ icon: () => <HkIconChip icon={TriangleAlert} tone="warning" /> }} />
    <HkStatusRow tone="error" title="edge-3" status="Unreachable" v-slots={{ icon: () => <HkIconChip icon={CircleAlert} tone="error" /> }} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px",
        StatusRow {
            tone: StatusRowTone::Neutral,
            title: "gateway".to_string(),
            status: "Not classified yet".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Help, tone: IconChipTone::Muted } }),
        }
        StatusRow {
            tone: StatusRowTone::Info,
            title: "hub".to_string(),
            status: "Running 0.2.0".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Cog, tone: IconChipTone::Info } }),
        }
        StatusRow {
            tone: StatusRowTone::Success,
            title: "edge-1".to_string(),
            status: "Online".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Check, tone: IconChipTone::Success } }),
        }
        StatusRow {
            tone: StatusRowTone::Warning,
            title: "edge-2".to_string(),
            status: "High round-trip latency".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::AlertTriangle, tone: IconChipTone::Warning } }),
        }
        StatusRow {
            tone: StatusRowTone::Error,
            title: "edge-3".to_string(),
            status: "Unreachable".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Alert, tone: IconChipTone::Error } }),
        }
    }
}
```

## 本体、extra スロット、アクション

`title` は見出しの行で常に描画されます。`status` はその下の文の行で、空でないときにだけ描画されます（空白だけの文字列も、Vue の真偽判定とまったく同じくコンテンツとみなされます）。`extra` スロットは本体のステータス行の後に収まり、`action` スロットは独自の末尾のボックスを得ますが、それは実際に何かを渡したときにだけ現れます。

Rust のミラーは 3 つのスロットすべてを `Option<Element>` のプロップとして受け取ります。Vue はアクションのラッパーを `action` スロットがノードを生み出すかどうかで条件付け、ミラーはプロップが存在するかどうかで条件付けます。同じ問いをホストに対して尋ねているのです。

```hikari tsx
import { HkStatusRow, HkIconChip, HkIconButton } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px" };

export default () => (
  <div style={column}>
    <HkStatusRow
      tone="info"
      title="hub"
      status="Running 0.2.0 · 34 ms"
      v-slots={{
        icon: () => <HkIconChip icon={Server} tone="info" />,
        extra: () => <span>4 peers connected</span>,
        action: () => <HkIconButton icon="Copy" size={28} aria-label="Copy the hub address" />,
      }}
    />
    <HkStatusRow tone="neutral" title="edge-4" absent status="Never registered" />
    <HkStatusRow tone="success" title="station-7" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px",
        StatusRow {
            tone: StatusRowTone::Info,
            title: "hub".to_string(),
            status: "Running 0.2.0 · 34 ms".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Cog, tone: IconChipTone::Info } }),
            extra: Some(rsx! { span { "4 peers connected" } }),
            action: Some(rsx! {
                IconButton { icon: Some(MdiIcon::ContentCopy), size: IconButtonSize::S28, aria_label: Some("Copy the hub address".to_string()) }
            }),
        }
        StatusRow {
            tone: StatusRowTone::Neutral,
            title: "edge-4".to_string(),
            status: "Never registered".to_string(),
            absent: true,
        }
        StatusRow {
            tone: StatusRowTone::Success,
            title: "station-7".to_string(),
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
| `tone` | `String as PropType<HkStatusRowTone>` | `"neutral"` | — |
| `title` | `String` | — | ✓ |
| `status` | `String` | `""` | — |
| `absent` | `Boolean` | `false` | — |

### Rust

**プロップ** — `StatusRow`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `tone` | `StatusRowTone` | `StatusRowTone::Neutral` | The state axis (Vue default `neutral`). |
| `title` | `String` | `""` | Heading line — the member / service name (Vue: required `title`). |
| `status` | `String` | `""` | Status line under the title (Vue default `""`). |
| `absent` | `bool` | `false` | Quiet variant: dashed edge + reduced opacity for absent rows. |
| `icon` | `Option<Element>` | `None` | The icon slot (the chip's content). |
| `extra` | `Option<Element>` | `None` | The extra slot, rendered inside the body after the status line. |
| `action` | `Option<Element>` | `None` | The action slot; its wrapper only renders when this is `Some`. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## アクセシビリティ

- 行はグループのロールを持たない `div` です。視覚的なカードで、読み上げ順は DOM の順——アイコン、タイトル、ステータス、extra、アクション——です。中の何も見出しとして読み上げられないので、多くの行を並べるホストはリストの上に本物の見出しを置くべきです。
- アイコンチップは装飾（`aria-hidden`）なので、項目を名指しするのはタイトルです。`action` スロットはデフォルトで行の唯一のフォーカス可能な部分なので、独自のアクセシブル名を持つコントロールを渡してください。
- 色調は色だけです。スクリーンリーダーのユーザーが状態を知るために読むのは `status` の言葉です。色調を「失敗」「警告」の唯一の担い手にしないでください。
- `absent` は視覚的な静けさ（破線の縁、下げた不透明度）です。行を支援技術から隠すことはないので、項目がなぜ欠けているのかについて `status` の行を正直に保ってください。

## 関連コンポーネント

- [HkStatusPill](./status-pill.md) — 単一のサービスのための 1 行のヘルス読み取り。
- [HkIconChip](./icon-chip.md) — この行の先頭のスロットに取り付けられるチップ。
- [HkIconButton](./icon-button.md) — 末尾の `action` スロットの通常の中身。
