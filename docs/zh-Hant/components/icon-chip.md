---
title: IconChip 圖示芯片
icon: square-round-corner
component:
  layer: layer1
  group: data-display
  order: 70
  vue: HkIconChip
  rust: IconChip
---

# IconChip 圖示芯片

`HkIconChip` 是標準的前置圖示晶片：一個小圓角方形，以語氣色的 12% 淡染繪出，並以同一個語氣色作為字形墨色。那是過去被當成行內樣式複製貼上到名冊列、卡片頁首與統計條上的解剖——現在是一個元件、一個調色板。依契約這個晶片純屬裝飾：它的根是 `aria-hidden="true"`，所以字形的意義必須由它旁邊的文字承載。

- 語氣調色板是統計卡片所擁有的那一套（`primary` / `info` / `success` / `warning` / `error` / `muted`），所以統計卡片裡的晶片永遠與該卡片自己的健康色相符。
- 當字形*就是*動作時，控制項是 [HkIconButton](./icon-button.md)；晶片從不取得焦點，也從不觸發事件。
- 需要自己無障礙名稱的字形屬於具名控制項，而不是晶片：晶片刻意被輔助技術略過。

## 匯入

```tsx
import { HkIconChip } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // IconChip, IconChipTone, IconChipSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## 語氣

六種語氣，預設 `primary`。語氣同時驅動兩個通道：背景是語氣色的 12% 淡染，而字形以該顏色繪出，所以晶片永遠不會讀成帶有色標記的灰盒。Vue 的 `icon` prop 取元件（一個 lucide 匯出）；Rust 的 prop 是具型別的 `MdiIcon`。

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

## 尺寸

兩個盒階：`md`（預設）是 28px 方形配 15px 字形，`sm` 是 24px 方形配 13px 字形——那是能放進密集表格列的一階。字形由元件縮放而不是呼叫方，所以兩個級距保持比例。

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

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `icon` | `[Object, Function] as PropType<Component>` | — | ✓ |
| `tone` | `String as PropType<StatTone>` | `"primary"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

### Rust

**屬性** — `IconChip`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `icon` | `MdiIcon` | `MdiIcon::Help` | The glyph (Rust: a typed MDI icon — Vue passes a component). |
| `tone` | `IconChipTone` | `IconChipTone::Primary` | — |
| `size` | `IconChipSize` | `IconChipSize::Md` | — |

<!-- api:end -->

## 無障礙

- 晶片的根帶 `aria-hidden="true"`，所以字形永不以無名圖片到達無障礙樹。它旁邊的文字——列標題、卡片標籤——才是命名該物的東西。
- 晶片裡沒有任何東西可聚焦，晶片也不發出任何事件，所以它不在 Tab 順序中增加停靠點，也永遠不從它的列偷走點擊。
- 語氣只是顏色通道：它不為輔助技術編碼任何文字。當狀態必須被播報時，請把字放進相鄰文字，而不是晶片的墨色。

## 相關元件

- [HkIconButton](./icon-button.md) —— 字形本身就是動作時的可點擊對應物。
- [HkStatusRow](./status-row.md) —— 在前置插槽掛載晶片、並以該列自己的語氣著色的列。
- [HkStatusPill](./status-pill.md) —— 緊湊的健康讀數，當狀態需要圓點與文字而不是圖示時。
