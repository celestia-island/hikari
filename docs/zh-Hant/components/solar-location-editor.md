---
title: 日光位置編輯器
icon: sunrise
component:
  layer: layer3
  group: window-desktop
  order: 655
  parent: theme-toggle
  vue: HkSolarLocationEditor
  rust: SolarLocationEditor
---

# SolarLocationEditor 日光位置編輯器

`HkSolarLocationEditor` 是日光位置策略模態，從 [SolarLocationSetting](./solar-location-setting.md) 的內容體抽出，好讓任何宿主都能從自己的可負擔性開啟它。它屬於主題切換複合元件：面板的自動選項與設定卡片都止於此。

模態草擬一個策略——分段的 Clock / Globe / MapPin 條——在條下方以一行陳述該策略的原則，而對兩個非手動階梯，接著一條偵測值讀數。OK 套用草稿、重新整理主題時鐘、關閉並觸發 `applied`。

兩半都在：Rust crate 的 `SolarLocationEditor` 是 [SolarLocationSetting](./solar-location-setting.md) 鏡像旁的獨立入口，而兩半包著**同一個**編輯器主體——卡片把它折進自己的模態，入口則自己掛載同一個 `sm` 模態。Rust 半是受控的，和這裡的每個鏡像一樣：草稿（策略、時區、半球）、偵測值讀數與已解析座標都以 prop 到來，而 Vue 的兩次 emit 時刻分別以 `on_close`（`update:modelValue(false)`）與 `on_apply`（`applied`，攜帶草擬的策略）離去。讀數由宿主餵，而非推導——IP 探測與 zone→band 映射是引擎的關注點，這個 crate 不攜帶它們。

### 何時使用

- 從面板的自動選項（[ThemePanelContent](./theme-panel-content.md) 上的 `solarEditor`）或卡片的 Edit 按鈕（[SolarLocationSetting](./solar-location-setting.md)）開啟它；兩個入口都不合適時直接掛載。
- 與卡片不同，編輯器**沒有自動模式閘門**——閘控可負擔性（變灰還是隱藏）由宿主決定，因為這個元件就是編輯表面本身。

## 匯入

```tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // SolarLocationEditor
use hikari_components::prelude::*;               // SolarLocationEditorProps, rsx!, VNode
use hikari_components::layout::SolarLocationEditor;
```

可見的匯出名是 `HkSolarLocationEditor`，barrel 也拼作 `HSolarLocationEditor`。`modelValue` 驅動開啟狀態；`update:modelValue` 從任何路徑回報關閉，而 `applied` 攜帶被提交的策略。

## 策略條與原則行

條是區塊模式的 `HkTabs` 分段，三個選項：timezone（時鐘字形）、ip（地球字形）與 manual（地圖釘字形）。選一個只改變**草稿**——在按 OK 之前什麼都不套用。條下方的原則行隨草稿交換，所以模態永遠說所選策略*會*做什麼，而不是當前策略*已經*在做什麼。

整個模態是 `sm` 寬的視窗，標題「太陽鐘定位」，帶 Cancel / Apply 頁腳。Cancel 不套用而關閉並丟棄草稿；下次開啟重新種下它。

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue onUpdate:modelValue={() => {}} onApplied={() => {}} />
);
```

## 偵測值讀數

**timezone** 階梯的讀數顯示裝置區 id，另當該區的整點標準偏移是 24 個輪扇區之一時，顯示翻譯後的帶名與其範例城市；輪外的區——例如 `Asia/Kolkata` 這樣的半小時區，或 +13 的 `Pacific/Apia` 這樣的整點區——回落到精確 UTC 偏移（`UTC+05:30`、`UTC`），而不是被標成最近的帶。那個回落是刻意的正確性選擇，不是截斷。

**ip** 階梯的模態在進入標籤時探測引擎，並只回報查詢實際回傳的欄位：IP、來源（source）、自治系統、組織、區鏈與 IP 的時區。來源列點明**究竟是哪個已登錄的查詢來源作答**——那是掃描時打上的登錄表條目 id，而非回應內文裡的廠商字串——它會隨掃描產出的每一份讀數一同出現，因為掃描會把作答那個條目的 id 打上去。只有完全**沒有**登錄任何查詢來源的宿主才看不到這一列：探測直接短路到未設定狀態，而不會去建構一份讀數。失敗的**首次**探測顯示失敗行；失敗的**重新整理**保留最後已知值並說出那件事，而不是與它們矛盾。探測進行中時那一列顯示緊湊轉圈，而待決句子搭在視覺隱藏節點上，所以區域仍播報正在發生什麼，而文字不閃進閃出。

每個值都是複製徽章：點擊複製，懸停這麼說。技術 id（區 id、IP、ASN）用等寬字；長散文值（城市清單、區鏈）渲染成軟換行晶片而不是藥丸。

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue={false} onUpdate:modelValue={() => {}} />
);
```

## Rust 入口

Rust 鏡像從 prop 掛載同一個表面：`open` 就是 Vue 的 `modelValue`，`draft_strategy` / `draft_time_zone` / `draft_hemisphere` 是播種用的 ref，而 `detected` / `resolved_geo` 攜帶讀數。Cancel 與模態的 ✕ 觸發 `on_close`；Apply 先觸發 `on_close`，再以草擬的策略觸發 `on_apply`——正是 Vue 自己的順序（先 `update:modelValue(false)`，後 `applied`）。

```hikari rust
use hikari_components::layout::{
    SolarDetectedBadge, SolarDetectedReadout, SolarDetectedRow, SolarDetectedStatus,
    SolarHemisphere, SolarLocationStrategy, SolarProbeStatus, SOLAR_DEFAULT_GEO,
};

let on_strategy = EventHandler::new(|_strategy: SolarLocationStrategy| {});
let on_zone = EventHandler::new(|_zone: String| {});
let on_hemisphere = EventHandler::new(|_hemisphere: SolarHemisphere| {});
let on_applied = EventHandler::new(|_strategy: SolarLocationStrategy| {});
let on_close = EventHandler::new(|()| {});

let detected = SolarDetectedReadout {
    rows: vec![
        SolarDetectedRow {
            label: "Detected zone".to_string(),
            badges: vec![SolarDetectedBadge {
                text: "Asia/Shanghai".to_string(),
                mono: true,
                wrap: false,
            }],
        },
        SolarDetectedRow {
            label: "IP geo".to_string(),
            badges: vec![SolarDetectedBadge {
                text: "31.23, 121.47".to_string(),
                mono: true,
                wrap: false,
            }],
        },
    ],
    status: Some(SolarDetectedStatus {
        status: SolarProbeStatus::Probing,
        message: "IP lookup in flight".to_string(),
        retry_label: None,
    }),
};

rsx! {
    SolarLocationEditor {
        open: true,
        draft_strategy: SolarLocationStrategy::Timezone,
        draft_time_zone: "Asia/Shanghai".to_string(),
        draft_hemisphere: SolarHemisphere::North,
        detected: Some(detected),
        resolved_geo: Some(SOLAR_DEFAULT_GEO),
        on_retry_probe: None,
        on_strategy_change: Some(on_strategy),
        on_time_zone_change: Some(on_zone),
        on_hemisphere_change: Some(on_hemisphere),
        on_apply: Some(on_applied),
        on_close: Some(on_close),
    }
}
```

## 手動窗格：地球與半球

手動階梯以 IANA 地球選擇器取代讀數——旋轉、無框的世界板球體上 24 個等分時區扇，帶常駐的頂置中讀數——加上一個明確的半球分段群組。地球惰性載入：Three.js 地球與它的畫板只在宿主真的開啟手動窗格時才進入 bundle 圖。

**半球永不從區推斷。** 選一個區只移動區；半球維持使用者的明確選擇，預設北半球值。那一對下方是一行已解析座標，由引擎餵給太陽時鐘的同一個解析器算出，所以使用者在此讀到的緯度與經度就是驅動主題的數字。

套用以固定順序呼叫引擎：手動位置只在手動階梯儲存，然後設策略，然後 `refreshThemeClock()` 重新解析，然後模態關閉並觸發 `applied`。setter 丟掉引擎的 memo 但自己不重新解析，那就是為什麼明確的重新整理是元件的一部分而不是宿主的工作。

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue onUpdate:modelValue={() => {}} onApplied={() => {}} />
);
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `applied` | `SolarLocationStrategy` |

### Rust

**屬性** — `SolarLocationEditor`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Editor visibility (Vue: `modelValue`; the setting passes `true` because its own modal already gates it). |
| `draft_strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The drafted strategy (Vue: `draftStrategy`). |
| `draft_time_zone` | `String` | `""` | The drafted IANA zone id (Vue: `draftTimeZone`). |
| `draft_hemisphere` | `SolarHemisphere` | `SolarHemisphere::North` | The drafted hemisphere (Vue: `draftHemisphere`) — NEVER re-derived from the zone; picking it is the point of the manual knob. |
| `detected` | `Option<SolarDetectedReadout>` | `None` | The detected-value readout (Vue derives it; see `SolarLocationSettingProps::detected`). |
| `resolved_geo` | `Option<SolarGeo>` | `None` | The manual pane's resolved readout. |
| `on_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed. |
| `on_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy option was picked in the editor. |
| `on_time_zone_change` | `Option<EventHandler<String>>` | `None` | A globe band was picked (the zone only, never the hemisphere). |
| `on_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | A hemisphere option was picked. |
| `on_apply` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | OK was pressed; carries the drafted strategy (Vue's `applied`). |
| `on_close` | `Option<EventHandler<()>>` | `None` | The modal asked to close (Vue emits `update:modelValue(false)` on ✕ / Cancel / after an apply; the standalone entry calls this). |

<!-- api:end -->

## 無障礙

- 模態是具名對話框（「太陽鐘定位」）；裡面的策略條帶 `ariaLabel` = 同樣的標題，所以 radiogroup 永不是具名彈出層裡的無名群組。
- 條是帶 `aria-checked` 與漫遊 tabindex 的 `radio` 按鈕 `radiogroup`，所以三個策略是一個 Tab 停靠點、可用方向鍵到達——與函式庫其他每個分段條相同的契約。
- 探測的進行中列是 `role="status"` 搭配 `aria-live="polite"`：轉圈是裝飾，而解釋它的句子是視覺隱藏而不是缺席，所以螢幕閱讀器使用者被告知探測正在跑，然後被告知結果。
- 失敗行是真「Retry」按鈕旁的可見文字，所以復原路徑不必讀狀態區域就可到達。
- 複製徽章經由自己的懸停複製播報複製意圖，且是真按鈕；等寬與換行變體只改變字面，不改變語意。
- 半球群組是具名分段條（「Hemisphere」），而已解析座標行是普通散文——它是讀數不是控制項，不帶角色。
- 地球選擇器是互動 3D 表面；它是手動窗格裡的指標儀器，而它寫入的區與國際化區清單會寫入的是同一個值，所以需要純鍵盤路徑的宿主應該提供自己的清單而不是依賴地球。

## 相關元件

- [SolarLocationSetting](./solar-location-setting.md) —— 其 Edit 按鈕開啟這個模態的設定卡片，也是不渲染主題面板的宿主唯一的進入方式。
