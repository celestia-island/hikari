---
title: 提示
icon: message-square-text
component:
  layer: layer2
  group: popovers
  order: 120
  vue: HkTooltip
  rust: Tooltip
---

# Tooltip 提示

`HkTooltip` 是輕量提示：錨在觸發器上的文字氣泡，懸停或聚焦後短延遲顯示，指標或焦點離開就消失。Vue 一側同一個元件還帶第二種模式——`trigger="click"`——把氣泡變成帶自己動作的小型確認表面。

- 對*描述*某個控制項的註記用它：字形的意思、被截斷的值、鍵盤快捷鍵。它是文字加（點擊模式下）一個決定——永不是選擇選單；清單請用 [PopupSelect](./popup-select.md)，帶內容的面板請用 [Popover](./popover.md)。
- 懸停模式裡氣泡不能放任何使用者必須點的東西，而它永不阻擋指標：樣式表上膛 `pointer-events: none`，所以提示永不可能吃掉召喚它的那次點擊。點擊模式只在氣泡可見時恢復指標事件。
- 它坐在 [Popover](./popover.md) 旁邊而不是上面：兩者都是 popup-manager 表面（提示帶），而兩者都不是用 [FloatingLayer](./floating-layer.md) 建的。[SelectPanel](./select-panel.md) 與 [PopupSelect](./popup-select.md) 不渲染它；選取列上的提示是宿主自己的決定。

## 匯入

```tsx
import { HkTooltip } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Tooltip, TooltipPlacement, TooltipTouchHintRequest, TOOLTIP_GAP_PX,
                                   // TOOLTIP_DEFAULT_DELAY_MS, TOOLTIP_TOUCH_SUPPRESS_MS,
                                   // tooltip_position_style, tooltip_position_declarations,
                                   // tooltip_pixel_snap_delta, next_tooltip_id
use hikari_components::prelude::*; // TooltipProps, rsx!, VNode, EventHandler
```

Rust 形態是 `Tooltip(TooltipProps { … })`；觸發器是 `children: Element` 欄位，在 `rsx!` 裡可直接寫成元件的子節點。每個 prop 都可以省略——`text` 預設 `""`（Vue 也讓它選填，`String` 帶 `default: ""`）、`placement` 預設 top、`delay` 預設 300 ms。

## 懸停、聚焦、延遲與四側

提示在 `mouseenter` 與 `focusin` 上接合（焦點事件會冒泡，那就是為什麼包裝用 `in`／`out` 對而不是 `focus`／`blur`）。`delay` 之後氣泡出現；離開就隱藏它並取消待決顯示。在 Vue 執行期裡，焦點這一半跟隨平台的 `:focus-visible` 啟發式：指令碼在**指標**手勢之後安插的插入符——以滑鼠開啟視窗時把焦點落到首個控制項、宿主指令碼移動焦點——不算鍵盤可見，不彈出提示——**取鍵盤輸入的控制項（`input`、`textarea`）除外**：平台總是把它們標成 focus-visible，所以滑鼠開啟的視窗裡，帶 title 的文字框仍會彈出提示；以**鍵盤**開啟的視窗則保留它所聚焦控制項的提示，那正是鍵盤讀者的線索；引擎沒有該偽類時退回舊行為，任何焦點都會彈出。因焦點而彈出的提示，在指標於觸發器之外再次 **`pointerover`** 時收起（收起的是「進入」外部元素這一刻，而非其內部的移動）——Rust 鏡像兩條都沒有，見「無障礙」下的 `[D]` 註。空的 `text` 完全不顯示——空氣泡比沒有氣泡更糟，兩個執行期都對它設守衛。

定位是四側之一——`top`（預設）、`bottom`、`left`、`right`——帶 8px 間隙（Rust 一側是 `TOOLTIP_GAP_PX`，Vue 的 `runtime/tooltipPosition.ts` 裡是同一個 `TOOLTIP_GAP_PX`）。幾何在兩側都是**純函式**：`tooltip_position_declarations(rect, placement, max_width)` 以 Vue 的順序回傳五個宣告——`width: max-content`、選填 `max-width`、`top`、`left`、`transform`——而 `tooltip_position_style` 把它們接成一個行內字串。

```hikari tsx
import { HkTooltip } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "12px", paddingTop: "48px" };

export default () => (
  <div style={frame}>
    <HkTooltip text="Save changes" placement="top">
      <button type="button">Save</button>
    </HkTooltip>
    <HkTooltip text="Discard this draft" placement="bottom" delay={0}>
      <button type="button">Discard</button>
    </HkTooltip>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;padding-top:48px",
        Tooltip {
            text: "Save changes".to_string(),
            placement: TooltipPlacement::Top,
            button { "type": "button", "Save" }
        }
        Tooltip {
            text: "Discard this draft".to_string(),
            placement: TooltipPlacement::Bottom,
            delay: 0,
            button { "type": "button", "Discard" }
        }
    }
}
```

兩張卡片渲染同樣的 DOM 契約：`span.hk-tooltip-wrapper[data-position]` → `span.hk-tooltip-trigger`（按鈕）與 `div.hk-tooltip-popup.hk-tooltip-{placement}[role="tooltip"]` → `div.hk-tooltip-content`。差異在氣泡*如何*變成可見——而在本頁卡片裡，兩個氣泡都不可見：靜態預覽無法懸停觸發器（見下方備註）。

> **快照展示隱藏狀態（Rust，刻意）。** Vue 在首次接合時惰性掛載彈出層並切換 `.hk-tooltip-visible`；Rust 鏡像從首繪就渲染彈出層，而樣式表自己的 `opacity: 0` 讓它不可見——`HkTooltip.scss` 規則的文件註解就這麼說。兩個範例裡都沒有東西開氣泡，而靜態預覽無法懸停觸發器。所以可見氣泡**不在**本頁範例裡；在 TSX 卡片上同樣兩顆按鈕在懸停或聚焦後、延遲之後真的展示它。

`[D]` **可見性載體依設計不同。** Vue 切換類別；Rust 鏡像寫彈出層的行內 `opacity`（0 ↔ 1）——正是 `.hk-tooltip-visible` 規則所帶的宣告——因為 tairitsu 0.5.22 裡元件內容體鉤子是渲染作用域的，而只活一次渲染的 `visible` 旗標會被任何父層重新渲染重設。類別留在樣式表裡給 Vue 形態與自己設定它的宿主。

`[D]` **可見環只有在落位之後才亮起（2026-12-16）。** Vue 的 `hk-tooltip-visible` 類別掛在 `visible && placed` 上：新掛載的氣泡在落位步驟寫入座標之前帶有 `hk-tooltip-unplaced`（樣式表的 `visibility: hidden`），因此固定定位的氣泡絕不會先畫在自己的靜態位置——即 `body` 末尾——再落到觸發器旁。Rust 鏡像不受影響：它沒有 teleport（彈出層就地渲染在錨點處），首幀本就在錨點上，`reveal()` 仍直接寫 `opacity`。

`[D]` **惰性掛載沒有重現。** Vue 的彈出層只在首次接合之後存在（從未被懸停的密集標籤清單不花任何 teleport 節點、帶註冊或指標接線）。Rust 鏡像從首繪就渲染彈出層，且永不向 popup manager 註冊。

## Rust 鏡像不做什麼

Rust 幾何是 Vue 定位趟的**最小**變體。錨點數學是 Vue 的，但缺三件事，而且它們是刻意缺的而不是意外：

- `ancestorZoom(document.body)` 除法（`runtime/cssZoom.ts`）——在每個不帶 CSS zoom 的根裡那個因子是 1.0；
- `applyTooltipPosition` 的量測並夾限趟（翻轉、封頂、縮小、視窗區內縮夾限）——會溢過內縮的氣泡**不**被翻轉或縮小，它保持錨定定位；
- `afterLeave` 邊緣與任何離開過渡驅動器，所以沒有「已完成離開」事件可回報。

`max_width` 仍覆寫樣式表自己的 280px 上限，而它以 Vue 所寫的同樣位置寫出（先 `width`，然後 `max-width`）。

```hikari tsx
import { HkTooltip } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { paddingTop: "48px" };

export default () => (
  <div style={frame}>
    <HkTooltip text="Region: eu-west-1, zone: b, replica lag: 42 ms" maxWidth="120px" placement="right">
      <button type="button">eu-west-1 · b</button>
    </HkTooltip>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "padding-top:48px",
        Tooltip {
            text: "Region: eu-west-1, zone: b, replica lag: 42 ms".to_string(),
            placement: TooltipPlacement::Right,
            max_width: Some("120px".to_string()),
            delay: 0,
            button { "type": "button", "eu-west-1 · b" }
        }
    }
}
```

上限是這兩張卡片的重點：同樣的長文字在 `max-width: 120px` 而不是樣式表的 280px 換行。Rust 一側彈出層的行內樣式從首繪就是 `width:max-content;max-width:120px`；TSX 一側在氣泡接合時寫出。兩張卡片都無法靜態展示換行後的盒子——懸停 TSX 觸發器，或在 wasm 建置裡跑 Rust 範例。

鍵盤模型，給必須鏡像它的宿主：`ArrowDown` / `ArrowUp` 與 `Enter` 在正常使用中屬於觸發器；提示自己不擁有任何鍵，而 Escape 在懸停模式什麼都不做。點擊模式裡 Vue 形態在 Escape 與觸發器外及氣泡外的指標按壓時關閉，並把焦點交還觸發器。

> **Rust 鏡像跑不了的：觸控。** Vue 把觸控或筆按壓交給 `runtime/touchHint.ts`（`armTouchHint(wrapper, text, { pointerId, origin })`）：長按顯示頂端停靠的提示條、快速輕觸什麼都不顯示，而按壓的合成滑鼠事件被抑制 600 ms（`TOOLTIP_TOUCH_SUPPRESS_MS`）。鏡像跑不了那個辨識器——它需要文件層級捕獲監聽器，而 `tairitsu_vdom::DomOps` 是元素作用域的。改為按壓以 `TooltipTouchHintRequest { text, pointer_id, client_x, client_y }` 經 `on_touch_hint` 離開，而**宿主**上膛自己的長按並掛載 `TouchHintBar`。什麼都不接的宿主得不到觸控提示：輕觸不會回落到錨定氣泡，那正是 Vue 的「快速輕觸什麼都不顯示」。

> **原始碼缺陷（Rust）。** 彈出層 id 按**渲染**配置（`next_tooltip_id()` 在元件內容體裡），而不是像 Vue 那樣每實例一次（setup 裡的 `popupSeq`）。文件註解承認這一點（「re-allocated per render instead of once per instance」）並讓量測鉤子（`data-hk-tooltip-anchor`）保持同步，所以處理器永不指向過期元素——但 Rust 提示的每次重新渲染都重寫包裝上、`aria-describedby` 上與彈出層上的 id。元件之外任何捕捉了該 id 的東西（測試、宿主自己的 `describedby` 接線）在下一次父層重新渲染時就過期。

> **原始碼缺陷（Rust）。** `aria-describedby` **靜態**渲染在包裝上，所以頁面裡每個提示——包括密集清單裡從不顯示的幾千個——都是永久的描述連結。Vue 只在它惰性掛載的彈出層存在（`visible`）時連結它，那就是為什麼 Vue 裡螢幕閱讀器只在提示真的升起時播報。Rust 一側描述永遠附著；那是刻意的交易（彈出層節點永遠存在，所以連結永遠有效），但它改變了輔助技術在聚焦時所讀的東西。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `placement` | `String as PropType<TooltipPlacement>` | `"top"` | — |
| `delay` | `Number` | `300` | — |
| `maxWidth` | `String` | `undefined` | — |
| `trigger` | `String as PropType<TooltipTrigger>` | `"hover"` | — |
| `allowBandOverlap` | `Boolean` | `false` | — |

### Rust

**屬性** — `Tooltip`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | The hint text (`hk-tooltip-content`). |
| `placement` | `TooltipPlacement` | `TooltipPlacement::Top` | Which side of the trigger the bubble is anchored to. |
| `delay` | `u32` | `TOOLTIP_DEFAULT_DELAY_MS (300)` | Milliseconds between the engage and the bubble (Vue default 300). |
| `max_width` | `Option<String>` | `None` | Inline `max-width` override (Vue: `maxWidth`, default `undefined` — the sheet's own `max-width: 280px` then applies). |
| `children` | `Element` | `(empty)` | The trigger (Vue: the default slot), rendered inside `span.hk-tooltip-trigger`. |
| `class` | `String` | `""` | Extra class appended to the wrapper (Vue: attribute fallthrough). |
| `on_touch_hint` | `Option<EventHandler<TooltipTouchHintRequest>>` | `None` | The touch/pen handover (see the file header's touch delta). |

<!-- api:end -->

## 無障礙

- 氣泡是 `role="tooltip"`；包裝是描述它的錨點。在 Vue 裡包裝**氣泡可見時**才帶 `aria-describedby`；Rust 鏡像永久帶它——依賴描述何時被播報之前請讀上面的原始碼缺陷。
- 提示是補充，永不是唯一名稱。請把真正的意義放在觸發器自己的文字或 `aria-label` 裡；若提示在失焦時消失，從不懸停的鍵盤使用者什麼都得不到。
- 懸停模式不取指標事件，所以氣泡永不覆蓋觸發器，也不能自己被子懸停。不要把連結放進懸停提示——它們依設計不可達。
- `trigger="click"`（Vue）是不同契約：氣泡變成 `role="dialog"`，包裝上有 `aria-haspopup="dialog"` 與即時 `aria-expanded`，開啟時取焦點（`tabindex="-1"`），在 Escape（把焦點還給觸發器）與外部指標按壓時關閉，並把關閉的彈出層標 `inert` 好讓它的動作既不是 Tab 停靠點也不被播報。用它做「你確定嗎？」形狀，並在 `text` 裡傳問題——它成為對話框的 `aria-labelledby` 標題。
- 觸控：手指下的錨定氣泡會藏住正在被檢視的那個元素，那就是為什麼兩側都把球交給頂端停靠的提示條。快速輕觸什麼都不顯示。
- `[D]` Rust 鏡像沒有點擊模式、沒有 `inert`、沒有關閉接線，也沒有焦點交還。Rust 一側的確認表面是帶自己 `on_open_change` 的 [Popover](./popover.md)，不是 `Tooltip`。
- `[D]` Rust 鏡像沒有焦點模態閘、也沒有指標讓位：任何 `focusin`（含指令碼安插）都會顯示，只在 focusout 或 mouseleave 時收起。因此指令碼安插插入符的視窗在 Rust 側仍會彈出提示。

## 相關元件

- [Popover](./popover.md) —— 互動手足：同樣的錨定、真面板、關閉與焦點。
- [IconButton](./icon-button.md) —— 字形提示通常的觸發器。
- [PopupSelect](./popup-select.md) —— 當控制項旁邊的東西是選擇而不是描述時。
- [FloatingLayer](./floating-layer.md) —— 同一條帶的另一側：必須活得比視窗久的外觀。
