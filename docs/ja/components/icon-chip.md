---
title: IconChip アイコンチップ
icon: square-round-corner
component:
  layer: layer1
  group: data-display
  order: 70
  vue: HkIconChip
  rust: IconChip
---

# IconChip

`HkIconChip` は標準の先頭アイコンチップです。トーン色の 12% の淡い塗りで塗った小さな角丸の正方形で、同じトーンがグリフのインクになります。かつては名簿の行、カードのヘッダー、統計の帯にインラインスタイルとしてコピペされていた形が、いまは 1 つのコンポーネントと 1 つのパレットになっています。チップは契約として純粋に装飾です。ルートが `aria-hidden="true"` なので、グリフの意味は隣のテキストが担わなければなりません。

- トーンのパレットは統計カードが持っているもの（`primary` / `info` / `success` / `warning` / `error` / `muted`）なので、統計カードの中のチップは常にそのカード自身の健全性色と一致します。
- グリフ*そのもの*がアクションであるときは、コントロールは [HkIconButton](./icon-button.md) です。チップはフォーカスを取ることもイベントを発火することもありません。
- 独自のアクセシブル名が必要なグリフは、ラベルの付いたコントロールに入るべきで、チップには入りません。チップは意図して支援技術から読み飛ばされます。

## インポート

```tsx
import { HkIconChip } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // IconChip, IconChipTone, IconChipSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## トーン

6 つのトーンがあり、デフォルトは `primary` です。トーンは 2 つのチャネルを同時に決めます。背景はトーン色の 12% の淡色で、グリフはその色で描かれるので、チップが灰色の箱に色付きの記号を載せたように見えることはありません。Vue の `icon` プロップはコンポーネント（lucide のエクスポート）を受け取り、Rust のプロップは型付きの `MdiIcon` です。

```hikari tsx
import { HkIconChip } from "@celestia-island/hikari";
import { Coins, Cpu, ShieldAlert, TriangleAlert, CircleCheck, CircleHelp } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconChip icon={Coins} />
    <HkIconChip icon={Cpu} tone="info" />
    <HkIconChip icon={CircleCheck} tone="success" />
    <HkIconChip icon={TriangleAlert} tone="warning" />
    <HkIconChip icon={ShieldAlert} tone="error" />
    <HkIconChip icon={CircleHelp} tone="muted" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconChip { icon: MdiIcon::Package }
        IconChip { icon: MdiIcon::Cog, tone: IconChipTone::Info }
        IconChip { icon: MdiIcon::Check, tone: IconChipTone::Success }
        IconChip { icon: MdiIcon::AlertTriangle, tone: IconChipTone::Warning }
        IconChip { icon: MdiIcon::Alert, tone: IconChipTone::Error }
        IconChip { icon: MdiIcon::Help, tone: IconChipTone::Muted }
    }
}
```

## サイズ

箱の段階は 2 つです。`md`（デフォルト）は 28px の正方形に 15px のグリフ、`sm` は 24px の正方形に 13px のグリフで、密なテーブル行の中に収まる段階です。グリフは呼び出し側ではなくコンポーネントが拡大縮小するので、2 つの段階は比例を保ちます。

```hikari tsx
import { HkIconChip } from "@celestia-island/hikari";
import { Coins, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconChip icon={Coins} size="md" />
    <HkIconChip icon={Coins} size="sm" />
    <HkIconChip icon={Server} size="sm" tone="info" />
    <span>Small chips sit on the same baseline as a dense row's text.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        IconChip { icon: MdiIcon::Package, size: IconChipSize::Md }
        IconChip { icon: MdiIcon::Package, size: IconChipSize::Sm }
        IconChip { icon: MdiIcon::Table, size: IconChipSize::Sm, tone: IconChipTone::Info }
        span { "Small chips sit on the same baseline as a dense row's text." }
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `icon` | `[Object, Function] as PropType<Component>` | — | ✓ |
| `tone` | `String as PropType<StatTone>` | `"primary"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

### Rust

**プロップ** — `IconChip`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `icon` | `MdiIcon` | `MdiIcon::Help` | The glyph (Rust: a typed MDI icon — Vue passes a component). |
| `tone` | `IconChipTone` | `IconChipTone::Primary` | — |
| `size` | `IconChipSize` | `IconChipSize::Md` | — |

<!-- api:end -->

## アクセシビリティ

- チップのルートは `aria-hidden="true"` を持つので、グリフが無名の画像としてアクセシビリティツリーに届くことはありません。隣のテキスト（行のタイトル、カードのラベル）がその対象に名前を付けます。
- チップの中にフォーカスできるものはなく、チップはイベントを発火しないので、タブ順に停止点を加えることも、行からクリックを奪うこともありません。
- トーンは色のチャネルにすぎず、支援技術向けのテキストを符号化しません。状態を通知する必要があるときは、その語を隣接するテキストに置いてください。

## 関連コンポーネント

- [HkIconButton](./icon-button.md) — グリフ自体がアクションであるときの、クリック可能な対応物。
- [HkStatusRow](./status-row.md) — 先頭のスロットにチップを載せ、行自身のトーンで色を付ける行。
- [HkStatusPill](./status-pill.md) — 状態をアイコンではなくドットと語で示す必要があるときの、コンパクトなヘルス表示。
