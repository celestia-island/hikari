---
title: 日光位置設定
icon: sun
component:
  layer: layer3
  group: window-desktop
  order: 654
  parent: theme-toggle
  vue: HkSolarLocationSetting
  rust: SolarLocationSetting
---

# SolarLocationSetting 日光位置設定

`HkSolarLocationSetting` 是日光位置卡片：一張標準卡片，其內容體命名太陽時鐘當前遵循的策略，帶即時摘要與一顆純圖示的 Edit 按鈕，開啟 [SolarLocationEditor](./solar-location-editor.md)。它屬於主題切換複合元件，因為 hikari 的太陽驅動主題經由使用者能看見與更改的策略解析地理定位。

策略階梯有三階，而卡片命名称哪一階在生效：**timezone**（預設，完全離線——經度從裝置的 IANA 區推導，沒有請求也沒有權限提示）、**ip**（經典網頁串接：已授予的瀏覽器地理定位 → IP 查詢 → 時區估計）與 **manual**（明確挑選的 IANA 區加一個半球）。

### 何時使用

- 當宿主想讓太陽時鐘可見且可編輯時，把它放在設定頁底部；卡片加編輯器模態涵蓋整個互動。
- 當宿主想讓入口搭模式條——主題面板所用的形式——對 [ThemePanelContent](./theme-panel-content.md) 傳 `solarEditor` 並略過這張卡片。
- 它是一般業務零件，不是表單控制項：在 Vue 裡它自己讀主題狀態，所以放在模式切換下方不需要接線。

## 匯入

```tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SolarLocationSetting, SolarLocationStrategy, SolarManualLocation, SolarHemisphere
use hikari_components::prelude::*; // SolarLocationSettingProps, rsx!, VNode, EventHandler
```

Rust 元件在 crate 根，連同它的值型別——這是主題切換複合元件裡唯一不需要 `theme::` 匯入的頁面，因為 `SolarLocationSetting` 住在 `layout`，不在 `theme`。`SolarLocationSettingProps` 也在 prelude，所以上面兩行就是普通那兩行。

宿主直接指名的四個列舉是 `SolarLocationStrategy`（`Timezone` / `Ip` / `Manual`）、`SolarHemisphere`（`North` / `South`）、`SolarManualLocation` 與 `SolarGeo`；每個策略也有一個 `token()` 回傳 Vue 所存的聯合字串（`"timezone"`、`"ip"`、`"manual"`），那也是卡片所寫的 `data-strategy` 屬性。

## 摘要行與策略圖示

內容體是一列：一個字形、摘要文字與 Edit 動作。字形跟隨策略——timezone 是時鐘、IP 是地球、manual 是地圖釘——而是 `aria-hidden`，因為摘要文字已經說同一件事。

摘要形狀固定以便一致可讀：`Auto · By time zone`、`Auto · IP location` 或 `Manual · {zone} · {hemisphere}`。只有手動階梯在行裡釘住具體區；timezone 階梯的裝置區住在編輯器的偵測值讀數裡，所以卡片不重複它。

`title` 覆寫卡片頁首；**空字串**完全藏起頁首，用於把自家區段標籤放在卡片上方的宿主。

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting onApplied={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SolarLocationSetting {
            strategy: SolarLocationStrategy::Timezone,
            system_time_zone: "Asia/Shanghai".to_string(),
        }
    }
}
```

## 編輯可負擔性與自動模式閘門

Edit 是 28 尺寸、帶鉛筆字形的標準 ghost 圖示按鈕——不是文字藥丸。它由自動模式閘控：太陽時鐘只在模式是 `system` 時驅動主題，所以手動淺色或深色模式時按鈕停用並變灰。

閘門也刻意被解釋兩次。包裝擁有原生 `title`，因為停用按鈕收不到指標事件、永不顯示提示；而同一句話（「Switch to Auto mode to change the daylight location」）搭在按鈕經 `aria-describedby` 引用的視覺隱藏 span 上，因為原生停用的控制項不可聚焦，鍵盤使用者否則永不知道原因。

`[D]` Vue 自己從 `useTheme().currentMode` 推導閘門，所以卡片不需要接線。Rust 鏡像沒有主題引擎，把 `editor_disabled` 當 prop 接收；餵它 `current_mode != System` 的宿主完全重現 Vue 行為。

`[D]` 原因 span 的 id 在 Rust 一側是靜態的（`hk-solar-edit-reason`），而 Vue 配置逐實例計數 id，好讓有兩張卡的頁面不衝突。掛載好幾張卡的 Rust 宿主必須自己界定 id。

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting title="Daylight location" onApplied={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SolarLocationSetting {
            strategy: SolarLocationStrategy::Manual,
            manual_location: Some(SolarManualLocation {
                time_zone: "Europe/Berlin".to_string(),
                hemisphere: SolarHemisphere::North,
            }),
            editor_disabled: true,
        }
    }
}
```

## 它開啟的編輯器，以及引擎邊界

按 Edit 以小型模態開啟 [SolarLocationEditor](./solar-location-editor.md)。它每次開啟都從引擎重新種下草稿，所以兩者都掛著的宿主每次造訪得到新草稿。套用時編輯器呼叫引擎的 setters、重新整理主題時鐘、關閉並觸發 `applied`——這張卡片再發出它。獨立編輯器不帶自動模式閘門：閘控*可負擔性*由宿主決定，而這張卡片就是閘控宿主。

`[D]` 引擎完全沒有鏡像。Rust 卡片把策略、所存手動定位與系統區 id 當 props 接收，而編輯器的偵測值讀數以完成的 `detected` prop 到達；宿主擁有 IP 探測與它的重試。一個後果值得說出：`detected` 是 `Some` 時 crate 為**任何**草稿策略渲染讀數區塊，包括 manual——而 Vue 永遠藏起它。鏡像 Vue 的宿主對手動草稿應該傳 `None`。

`[D]` 套用時 Vue 也呼叫 `refreshThemeClock()`。Rust 一側沒有那樣的呼叫可做；宿主經由 `on_apply` 套用草擬的策略並重新整理自己的時鐘。

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting title="" onApplied={(_strategy) => {}} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `applied` | `SolarLocationStrategy` |

### Rust

**屬性** — `SolarLocationSetting`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The live strategy (Vue: `solarLocationStrategy`). |
| `manual_location` | `Option<SolarManualLocation>` | `None` | The stored manual fix (Vue: `solarManualLocation`). |
| `system_time_zone` | `String` | `"UTC".to_string()` | The device's IANA zone id (Vue: `systemTimeZoneId()` — `Intl` is the host's job here; the default matches Vue's fallback). |
| `card_title` | `Option<String>` | `None` | The settings card's header title (Vue: the `title` prop). |
| `detected` | `Option<SolarDetectedReadout>` | `None` | The editor's detected-value readout (Vue renders it for the timezone / ip drafts from its engine). |
| `on_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed (Vue: `probeSolarIpInsight(true)` — the host owns the probe). |
| `open` | `bool` | `false` | Editor visibility (Vue: the `open` ref — the host seeds the draft on every open, like `seedDraft()`). |
| `draft_strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The drafted strategy (Vue: `draftStrategy`). |
| `draft_time_zone` | `String` | `""` | The drafted IANA zone id (Vue: `draftTimeZone`). |
| `draft_hemisphere` | `SolarHemisphere` | `SolarHemisphere::North` | The drafted hemisphere (Vue: `draftHemisphere`) — NEVER re-derived from the zone; picking it is the point of the manual knob. |
| `resolved_geo` | `Option<SolarGeo>` | `None` | The manual pane's resolved readout. |
| `editor_disabled` | `bool` | `false` | Locks the Edit control (native `disabled`) and switches the wrapper's tooltip to the `editAutoOnly` string. |
| `on_open` | `Option<EventHandler<()>>` | `None` | The Edit button was pressed; the host seeds the draft and opens. |
| `on_close` | `Option<EventHandler<()>>` | `None` | The modal asked to close (✕ / overlay / Cancel). |
| `on_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy option was picked in the editor. |
| `on_time_zone_change` | `Option<EventHandler<String>>` | `None` | A globe band was picked (Vue: `onSelectTimeZone` — the zone only, never the hemisphere). |
| `on_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | A hemisphere option was picked. |
| `on_apply` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | OK was pressed; carries the drafted strategy. |

<!-- api:end -->

## 無障礙

- Edit 控制項是真 `<button>`，無障礙名稱「Edit」；它的停用狀態是原生的（`disabled`），所以也被移出 Tab 順序——那正是解釋必須存在於別處的原因。
- 那個解釋在兩條通道可得：給指標使用者的包裝 span 上的 `title`，以及給鍵盤與輔助技術使用者、由 `aria-describedby` 引用的視覺隱藏文字節點。第二條通道才是要緊的；重新為卡片上樣式的宿主必須把被引用的節點留在 DOM 裡。
- 摘要字形是 `aria-hidden`，所以那一列把策略字播報一次，而不是又作為無名圖片播報一次。
- 卡片頁首顯示時是真卡片標題（卡片頁首裡的 `h3`）；`title=""` 時完全沒有標題，而周圍區段自己的標籤成為唯一標題——那是那個 prop 的預期用法。
- 它開啟的模態是帶 Cancel / Apply 頁腳的具名對話框；它自己的無障礙事實（分段策略條、可複製偵測徽章、探測狀態區域）屬於 [SolarLocationEditor](./solar-location-editor.md)。那一頁記載僅限 Vue 的一側；這張卡片的 Rust 鏡像嵌入鏡像模態，其焦點行為是框架的，沒有陷阱。

## 相關元件

- [SolarLocationEditor](./solar-location-editor.md) —— 這張卡片所開啟的策略模態，也是宿主擁有自己入口時可直接掛載的表面。
