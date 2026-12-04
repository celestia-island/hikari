---
title: PersistentToast 常駐提示
icon: bell-ring
component:
  layer: layer2
  group: popovers
  order: 200
  vue: HkPersistentToast
  rust: PersistentToast
---

# PersistentToast 常駐提示

`HkPersistentToast` 是外觀列用的常駐狀態晶片：一個語氣圖示（或轉圈）加一個截斷而不換行的標籤、旁邊一個選填的 ✕，以及——有 `detail` 插槽時——一張在晶片下方於懸停或聚焦時開啟、並可點擊釘住的豐富卡片。它永不自動消失：宿主在條件成立期間掛載它（一次進行中的載入、一次上游中斷），條件清除時卸載。

- 當狀態屬於**列**而不是頁面內容時用它——標題列的載入晶片、狀態條的故障指示——而細節值得不只一個提示。
- 應該自己消失的瞬時訊息是 [Toast](./toast.md)；流程等待的問題是 [BlockingToast](./blocking-toast.md)；帶「+N」溢出的一排這種晶片是 [PersistentToastGroup](./persistent-toast-group.md)。
- 沒有 `detail` 插槽時，晶片是樸素的 `span`——帶圖示的狀態文字，沒有東西可懸停，也沒有東西可聚焦。

## 匯入

```tsx
import { HkPersistentToast } from "@celestia-island/hikari";
import type { PersistentToastTone } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PersistentToast, PersistentToastTone, use_portal, PersistentToastComponent,
                                   // persistent_toast_card_style, persistent_toast_wrap_style,
                                   // persistent_toast_is_escape
use hikari_components::prelude::*; // PersistentToastProps, rsx!, VNode, EventHandler
```

Vue 元件以兩個名字匯出，已棄用的 `HPersistentToast` 與 `HkPersistentToast`——請匯入 `Hk` 拼法。Rust 形態是 `PersistentToast(PersistentToastProps { … })`。

圍欄外晶片是直接呼叫的——`PersistentToast(PersistentToastProps { … })`。在 `rsx!` 區塊裡，`PersistentToast { … }` 只在沒有提供 `detail` 時編譯：卡片在指標到達晶片時開啟，而那條路徑呼叫 `use_portal()`，它對晶片之上的 `PortalProvider` 做 `expect()`。所以沒有提供者的圍欄會在執行期以 `called `Option::unwrap()` on a `None` value` 失敗（panic 位置是 `use_context::<PortalContext>().expect("PortalContext not found")`）。

## 語氣、標籤與 ✕

Vue 宣告五種語氣；Rust 宣告四種——`loading` 渲染樣式表的 CSS 轉圈，`warning` / `error` 是警告三角形，而 `info` 是資訊字形。標籤截斷且永不換行——晶片是外觀，長文字不得重排標題列。`iconOnly` 整個丟掉標籤 span 並把標籤移到晶片的無障礙名稱，用於窄列。`dismissible` 把 ✕ 渲染成晶片的**兄弟**按鈕，永不是子節點（按鈕裡的按鈕是死標記）並發出 `dismiss`。

```hikari tsx
import { HkPersistentToast } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkPersistentToast tone="loading" label="Loading stats" />
    <HkPersistentToast tone="success" label="All services healthy" />
    <HkPersistentToast tone="warning" label="Upstream fault" dismissible />
    <HkPersistentToast tone="error" label="Persistence unavailable" dismissible />
  </div>
);
```

```hikari rust
rsx! {
    div {
        PersistentToast { tone: PersistentToastTone::Loading, label: "Loading stats".to_string() }
        PersistentToast { tone: PersistentToastTone::Info, label: "All services healthy".to_string() }
        PersistentToast {
            tone: PersistentToastTone::Warning,
            label: "Upstream fault".to_string(),
            dismissible: true,
        }
        PersistentToast {
            tone: PersistentToastTone::Error,
            label: "Persistence unavailable".to_string(),
            dismissible: true,
        }
    }
}
```

兩張卡片是同樣四個晶片：一個轉圈、兩個資訊字形、一個警告三角形——以及兩個可關閉晶片上的 ✕。在 TSX 卡片裡按 ✕，晶片什麼都不會發生：關閉是**宿主**的決定（`dismiss` 告訴它使用者要求了），而文件頁沒有宿主。

## 細節卡：懸停、釘住、Escape

有 `detail` 插槽時晶片變成**按鈕**。懸停 `openDelay`（150 ms）或聚焦它會開啟錨定在晶片下方、行尾對齊的卡片；把指標移到卡片上會取消關閉計時器，離開則重新上膛 `closeGrace`（250 ms）。點擊**釘住**卡片：釘住的卡片忽略懸停離開，只在它自己的 Escape、按晶片或外部點擊時關閉。包裝帶 `role="status"` + `aria-live="polite"`，所以標籤變更在不搶焦點下被播報——那正是標題列載入晶片所依賴的性質。

```hikari tsx
import { HkPersistentToast } from "@celestia-island/hikari";

export default () => (
  <HkPersistentToast
    tone="error"
    label="Upstream fault"
    dismissible
    detailLabel="Fault detail"
    v-slots={{ detail: () => <p>Retrying in 30 seconds.</p> }}
  />
);
```

```hikari rust
rsx! {
    div {
        PersistentToast {
            tone: PersistentToastTone::Error,
            label: "Upstream fault".to_string(),
            dismissible: true,
            detail_label: "Fault detail".to_string(),
            detail: Some(rsx! {
                p { "Retrying in 30 seconds." }
            }),
        }
    }
}
```

兩張卡片都展示**關閉**面容——帶 ✕ 的晶片——因為卡片的開啟狀態是互動而不是標記：懸停或點擊 TSX 晶片就能看到卡片，而那張卡片從 `detail` 插槽渲染。Rust 卡片把 `detail` 留在同一份文件裡；快照無法開啟它。

> **Rust 差異，於原始碼中宣告。** 鏡像以 CSS 而不是版面讀取定位卡片：包裝是 `position: relative`，卡片是 `position: absolute; top: calc(100% + 6px); inset-inline-end: 0`，所以行尾對齊的 6 px 間隙在沒有 `getBoundingClientRect` 下存活，而 8 px 視窗區夾限與 resize 監聽器都不在了。卡片留在晶片的包裝裡而不是 teleport 到覆蓋根，那會在包裝的 `span` 裡嵌一個 `div`。沒有**文件層級監聽器接縫**，所以釘住的卡片在按晶片、晶片聚焦時按 Escape，或晶片失焦時關閉——不在外部點擊時。卡片保留 Vue 的 `hii-dropdown-content` 類別但不保留它所命名的玻璃表面（那個樣式表在 Vue 一側），所以它只以這份樣式表的幾何繪出。而晶片字形無法像 lucide svg 那樣帶 `aria-hidden`。

> **Rust 缺口。** 只設 `.to_string()`／列舉欄位的 `rsx!` 列（上下那些晶片）建得起來；另外傳 `detail:` 的列編譯得過，但除非晶片之上有 `PortalProvider`，它的卡片到不了。`PersistentToastTone` 沒有 `Success` 變體——Vue 的 `tone="success"`（勾選字形與 `hk-persistent-toast--success` 樣式表規則）沒有 Rust 對應件，所以那裡的成功晶片以 `Info` 畫出。互動狀態住在以 `instance_key`（回落到 `tone|label`）為 key 的模組註冊表裡，因為逐渲染的 signal 會重設觸發那次渲染的狀態本身。同一條列裡語氣**與**標籤都相同的兩個晶片共用開啟／釘住狀態，而卡片開著時標籤改變的晶片會失去那個開啟狀態——這種情況可能發生時請傳 `instance_key`。`PersistentToast` 也沒有 `icon_only` 對應件：`iconOnly` 是僅限 Vue 的 prop。

```hikari rust
rsx! {
    div {
        PersistentToast {
            tone: PersistentToastTone::Loading,
            label: "Loading stats".to_string(),
            instance_key: "stats".to_string(),
        }
        PersistentToast {
            tone: PersistentToastTone::Loading,
            label: "Loading stats".to_string(),
            instance_key: "stats-archive".to_string(),
        }
    }
}
```

兩個語氣與標籤都相同、由 `instance_key` 分開的晶片——沒有它，懸停第一個會開啟兩張卡。Vue 沒有這種接縫，因為每個晶片擁有自己的元件實例。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `tone` | `String as PropType<PersistentToastTone>` | `"info"` | — |
| `label` | `String` | `""` | — |
| `detailLabel` | `String` | `""` | — |
| `dismissible` | `Boolean` | `false` | — |
| `openDelay` | `Number` | `150` | — |
| `closeGrace` | `Number` | `250` | — |
| `iconOnly` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `dismiss` | — |

### Rust

**屬性** — `PersistentToast`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `tone` | `PersistentToastTone` | `PersistentToastTone::Info` | Chip tone: `loading` renders the spinner, the rest a static glyph. |
| `label` | `String` | `""` | Text beside the icon (truncates, never wraps). |
| `detail_label` | `String` | `""` | `aria-label` of the detail card (Vue: `detailLabel`). |
| `dismissible` | `bool` | `false` | Render the ✕ affordance beside the chip and fire `Self::on_dismiss`. |
| `open_delay` | `u32` | `150` | Hover delay before the card opens (ms). |
| `close_grace` | `u32` | `250` | Grace period before the card closes after a hover-out (ms). |
| `detail` | `Option<Element>` | `None` | The card content (Vue: the `detail` slot). |
| `on_dismiss` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the ✕ is clicked (Vue: the `dismiss` emit). |
| `instance_key` | `String` | `""` | Interaction-state identity (see the STATE HOME delta). |

<!-- api:end -->

## 無障礙

- 包裝是即時區域（`role="status"`、`aria-live="polite"`）：晶片坐在列上時改變的標籤會被禮貌地播報一次，不移動焦點。
- 互動晶片是真正的 `button`，帶 `aria-expanded`、`aria-haspopup` 與指向卡片 id 的 `aria-controls`，所以控制項類型、開啟狀態與它擁有的彈出層全都被陳述。非互動晶片是 `span`——正確地不可聚焦。
- `iconOnly` 模式下標籤移進 `aria-label`，所以晶片只顯示字形時仍保有名稱。
- ✕ 是帶 i18n `Dismiss` 名稱的兄弟圖示按鈕；卡片是 `role="group"`，其名稱是 `detailLabel`（有給時）——群組而不是對話框，因為它從不鎖住互動。
- 卡片由懸停**與**聚焦開啟，而點擊釘住它，所以鍵盤與觸控使用者得到與滑鼠使用者相同的卡片。
- 語氣字形是裝飾；意義在標籤裡。不要只靠語氣：請在標籤裡說出條件是什麼。

## 相關元件

- [PersistentToastGroup](./persistent-toast-group.md) —— 帶「+N」溢出的這排晶片。
- [Toast](./toast.md) —— 自行退場的訊息所用的瞬時堆疊。
- [BlockingToast](./blocking-toast.md) —— 等待回答的提示。
- [IconButton](./icon-button.md) —— 關閉所搭的 ghost ✕。
