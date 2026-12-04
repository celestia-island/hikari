---
title: StatusRow 狀態列
icon: badge-check
component:
  layer: layer1
  group: data-display
  order: 100
  vue: HkStatusRow
  rust: StatusRow
---

# StatusRow 狀態列

`HkStatusRow` 是家族標準的「一個東西與它的狀態」列：左緣一條 3px 狀態軌條、一個圖示晶片、一個下方疊著選填狀態行的標題，以及選填的尾端動作。一套解剖服務成員、服務或安裝檢查清單條目的每個清單，所以註冊精靈的成員清單與桌面服務面板讀起來一樣。

- `tone` 是這一列唯一的狀態軸——`neutral`、`info`、`success`、`warning`、`error`。宿主把它的領域狀態對映到語氣；這一列永不猜。
- `absent` 是安靜變體：虛線邊緣與降低不透明度，用於預期存在卻不在的條目。
- 只需要服務的生命跡象時那是 [HkStatusPill](./status-pill.md)；這一列是還需要名稱、散文、也許一顆按鈕的情形。

## 匯入

```tsx
import { HkStatusRow } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusRow, StatusRowTone
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## 語氣

五種語氣，預設 `neutral`。軌條、框線與晶片淡染全都由語氣類別經選擇器驅動，所以三個通道永不彼此不一致。Vue `HkStatusRow` 對正好這五個字串驗證語氣；Rust 列舉拒絕其他任何東西而不是強轉它。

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

## 內容體、額外插槽與動作

`title` 是標題行且永遠渲染；`status` 是它下方的散文行，只在非空時渲染（只有空白的字串仍算內容，正如 Vue 的真值檢查）。`extra` 插槽落在內容體裡狀態行之後，而 `action` 插槽得到自己的尾端盒——只在你真的傳了東西給它時出現。

Rust 鏡像把三個插槽都當 `Option<Element>` props 接收：Vue 在 `action` 插槽產出節點時閘控動作包裝，鏡像在 prop 存在時閘控它——對宿主問同一個問題。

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

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `tone` | `String as PropType<HkStatusRowTone>` | `"neutral"` | — |
| `title` | `String` | — | ✓ |
| `status` | `String` | `""` | — |
| `absent` | `Boolean` | `false` | — |

### Rust

**屬性** — `StatusRow`

| 屬性 | 類型 | 預設值 | 說明 |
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

## 無障礙

- 這一列是沒有群組角色的 `div`：它是視覺卡片，而閱讀順序是 DOM 順序——圖示、標題、狀態、額外、動作。它裡面沒有東西被播報為標題，所以列出許多列的宿主應該在清單上方放真標題。
- 圖示晶片是裝飾（`aria-hidden`），所以標題才是命名條目的東西。`action` 插槽預設是這一列唯一可聚焦的部分——請傳帶自己無障礙名稱的控制項。
- 語氣只有顏色：`status` 裡的文字才是螢幕閱讀器使用者讀來得知狀態的東西。永不讓語氣成為「failed」或「warning」的唯一承載者。
- `absent` 是視覺上的安靜（虛線邊緣、降低不透明度）。它不把這一列從輔助技術隱藏，所以請讓 `status` 行誠實說明條目為何缺席。

## 相關元件

- [HkStatusPill](./status-pill.md) —— 單一服務的一行健康讀數。
- [HkIconChip](./icon-chip.md) —— 掛在這一列前導插槽裡的晶片。
- [HkIconButton](./icon-button.md) —— 尾端 `action` 插槽通常的內容。
