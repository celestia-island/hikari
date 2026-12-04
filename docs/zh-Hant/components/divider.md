---
title: Divider 分隔線
icon: separator-horizontal
component:
  layer: layer2
  group: scroll-layout
  order: 50
  vue: HkDivider
  rust: Divider
---

# Divider 分隔線

`HkDivider` 是純呈現的規則線：一個帶 1px 框線的裸 `div`，帶四個正交的修飾軸——`orientation`、`tone`、`variant`、`spacing`——外加一個僅限垂直的 `length`。它沒有子節點、沒有文字、沒有狀態，並從無障礙樹中隱藏，所以它永遠不會變成螢幕閱讀器會播報的分隔符。

- 兩段散文之間的線是分隔線；需要標題與內容體的整個面板是 [HkSectionCard](./section-card.md)。
- 要分隔清單內的列，清單自己的列跨距才是正確的地方——每列之間一條分隔線是清單已經擁有的外觀。
- 沒有線的空隙是間距，不是分隔線：這裡的 `spacing` 只為規則本身帶來的那點呼吸空間定尺寸。

## 匯入

```tsx
import { HkDivider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Divider, DividerOrientation, DividerTone, DividerVariant, DividerSpacing, DividerLength
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形態是普通函式 `Divider(DividerProps { … })`。在 `rsx!` 裡每個 prop 都可以省略；全省略時，得到的是與 Vue 元件預設渲染相同的裸 `hk-divider` 規則。

## 方向與語氣

`orientation` 選軸：`horizontal`（預設）是未修飾的基礎類別，佔滿行內寬度；`vertical` 加上 `hk-divider-vertical`，變成沿 flex 列的區塊軸延伸的規則。`tone` 是墨色輕重——`subtle` 是預設，`faint` 是區塊之間用的較淡細線，而 `input` 是分隔輸入列用的較粗線。只有非預設值才發出修飾類別，所以類別清單維持與設定一樣短。

垂直規則會延伸過 flex 列所擁有的任何高度——給它一個 `alignItems: "stretch"` 的列（或交叉軸預設），它就會跨到最高的鄰居，或者釘住 `length`，它以那個尺寸自我置中。`alignItems: "center"` 的列對拉伸的規則也仍然沒問題，因為 `align-self: stretch` 勝過容器的對齊。

```hikari tsx
import { HkDivider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "stretch", minHeight: "40px" };

export default () => (
  <div style={column}>
    <p>Above the subtle rule.</p>
    <HkDivider />
    <p>Below it.</p>
    <HkDivider tone="faint" />
    <HkDivider tone="input" />
    <div style={row}>
      <span>Left</span>
      <HkDivider orientation="vertical" />
      <span>Right</span>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        p { "Above the subtle rule." }
        Divider {}
        p { "Below it." }
        Divider { tone: DividerTone::Faint }
        Divider { tone: DividerTone::Input }
        div { style: "display:flex;gap:12px;align-items:stretch;min-height:40px",
            span { "Left" }
            Divider { orientation: DividerOrientation::Vertical }
            span { "Right" }
        }
    }
}
```

## 變體、間距與垂直長度

`variant` 換筆觸：`solid` 是預設、不發出任何修飾，`dashed` 加上 `hk-divider-dashed`。`spacing` 是規則周圍的呼吸空間——`none`（預設，完全沒有邊距），然後 `xs` / `sm` / `md` / `lg` / `xl`，在水平規則上套為 `margin-block`、在垂直規則上套為 `margin-inline`，所以同一個級距依軸讀成垂直的空氣或水平的空氣。

`length` 是垂直規則沿自身軸的尺寸：`stretch`（預設）保持 `align-self: stretch` 配 `height: auto`；任何其他級距都把規則置中（`align-self: center`）並釘住高度。水平規則完全忽略 `length`——樣式表裡每條長度規則都限定在 `.hk-divider-vertical` 之下。

```hikari tsx
import { HkDivider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", minHeight: "40px" };

export default () => (
  <div style={column}>
    <p>Dashed, with md spacing on both sides.</p>
    <HkDivider variant="dashed" spacing="md" />
    <p>Solid without spacing.</p>
    <HkDivider variant="solid" />
    <div style={row}>
      <span>Short</span>
      <HkDivider orientation="vertical" length="sm" tone="input" />
      <span>rule</span>
      <HkDivider orientation="vertical" length="lg" spacing="sm" />
      <span>Tall</span>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        p { "Dashed, with md spacing on both sides." }
        Divider { variant: DividerVariant::Dashed, spacing: DividerSpacing::Md }
        p { "Solid without spacing." }
        Divider { variant: DividerVariant::Solid }
        div { style: "display:flex;gap:12px;align-items:center;min-height:40px",
            span { "Short" }
            Divider { orientation: DividerOrientation::Vertical, length: DividerLength::Sm, tone: DividerTone::Input }
            span { "rule" }
            Divider { orientation: DividerOrientation::Vertical, length: DividerLength::Lg, spacing: DividerSpacing::Sm }
            span { "Tall" }
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `orientation` | `String as PropType<DividerOrientation>` | `"horizontal"` | — |
| `tone` | `String as PropType<DividerTone>` | `"subtle"` | — |
| `variant` | `String as PropType<DividerVariant>` | `"solid"` | — |
| `spacing` | `String as PropType<DividerSpacing>` | `"none"` | — |
| `length` | `String as PropType<DividerLength>` | `"stretch"` | — |

### Rust

**屬性** — `Divider`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `orientation` | `DividerOrientation` | `DividerOrientation::Horizontal` | The rule's axis (Vue default `"horizontal"`). |
| `tone` | `DividerTone` | `DividerTone::Subtle` | Color weight (Vue default `"subtle"`). |
| `variant` | `DividerVariant` | `DividerVariant::Solid` | Stroke (Vue default `"solid"`). |
| `spacing` | `DividerSpacing` | `DividerSpacing::None` | Breathing room (Vue default `"none"`). |
| `length` | `DividerLength` | `DividerLength::Stretch` | Vertical height (Vue default `"stretch"`). |

<!-- api:end -->

## 無障礙

- 規則在兩種形態裡都是 `aria-hidden="true"`，所以它對輔助技術是隱形的：它無法宣告邊界，也無法被聚焦或用鍵盤到達。
- 帶有意義的視覺分隔——「這兩組是不同的東西」——需要那個意義在標記裡：一個標題、一個具名群組，或你自己在內容周圍撰寫的 `role="separator"` 元素。分隔線純粹是樣式。
- 因為分隔線是裝飾，失去樣式表的頁面只失去那條線。表單或清單裡沒有任何東西靠分隔線才被理解。

## 相關元件

- [HkSectionCard](./section-card.md) —— 具名區塊：標題、提示與卡片，那是分隔線只能暗示的結構。
- [HkScrollContainer](./scroll-container.md) —— 這個家族其他頁所描述的邊緣與捲動區。
- [HkCard](./card.md) —— 被分隔的區段通常坐在其中的帶框線表面。
