---
title: 氣泡
icon: speech
component:
  layer: layer2
  group: popovers
  order: 110
  vue: HkPopover
  rust: Popover
---

# Popover 氣泡

`HkPopover` 是函式庫通用錨定表面：釘在觸發器上的面板，teleport 出 DOM 流，十二種定位之一，桌機背後有頁面變暗層、手機上是底部底板形態。它擁有表面，別的沒有——內容是宿主的插槽——所以每個「在這個控制項旁開東西」的互動都以它為基礎。

- 當內容屬於觸發器且應該可關閉時用它：從頁首按鈕開的篩選面板、從某一列開的細節卡、從工具列動詞開的緊湊表單。懸停提示請用 [Tooltip](./tooltip.md)——不能放控制項的氣泡；選擇清單請用 [SelectPanel](./select-panel.md) 或 [PopupSelect](./popup-select.md)。
- **它是這個群組的樞紐。** [PopupSelect](./popup-select.md) 為它的清單層掛載它（Rust 鏡像字面上渲染一個嵌套的 `Popover`）；[Tooltip](./tooltip.md) 是它在同樣 popup-manager 帶上的輕量手足；[ContextMenuProvider](./context-menu-provider.md) 與 [SelectPanel](./select-panel.md) 借用家族的*表面*文法（`.hk-select-popout*` 畫布與行內 `position: fixed` 幾何）而不是這個元件。[FloatingLayer](./floating-layer.md) 與 [AmbientLayer](./ambient-layer.md) 是兩條常駐帶，不是錨定表面。
- 觸發器歸宿主：這個元件從不渲染按鈕、從不自己切換、也從不決定何時開啟。`modelValue` / `open` 在兩側都是受控的。

## 匯入

```tsx
import { HkPopover } from "@celestia-island/hikari";
import type { PopupPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Popover, PopoverPlacement, PopoverSide, PopoverAlign,
                                   // PopoverAnchorRect, popover_position_style,
                                   // anchor_rect_from_element_id, popover_shields
use hikari_components::prelude::*; // PopoverProps, rsx!, VNode, EventHandler
```

Rust 形態是 `Popover(PopoverProps { … })`；內容是 `children: Element` 欄位。在 `rsx!` 裡面板內容可以**直接**寫成元件的子節點（那是預設插槽的鏡像），而每個 prop 都可以省略——除了 `open`，它預設 `false`，所以關閉的氣泡什麼都不渲染。在 Rust 預設裡 `backdrop` 是 `true` 而 `placement` 是 `bottom`。

> **Rust 的 `open` 預設 `false`；Vue 的是必填 prop。** Vue 把 `modelValue` 設為 `required: true`，所以那裡沒有「預設狀態」可言——分歧只咬到忘記 `open: true` 的 Rust 宿主。它也意味著**本頁每個 Rust 範例都明確傳 `open: true`**：錨定面板否則對快照不可見，而即使開著，面板也是從行內幾何繪出，不是從互動執行期。

## 定位、幾何與底板那一支

實例還暴露 `reposition()`：在下一個動畫影格重新量測錨點與面板。當布局移動對觀察器不可見時（例如檢視器縮放改變了祖先的 transform，錨點位移但尺寸不變）由宿主呼叫它。

十二種定位是 `side` × `start | center | end`；裸側邊（`top`、`bottom`、`left`、`right`）意指*置中*。Vue 在面板每次開啟或視窗區移動時量測錨點元素，然後在視窗區淨空內翻轉與夾限。Rust 形態取**矩形**——`PopoverAnchorRect { x, y, width, height }`，由宿主以 `platform::get_bounding_client_rect` 或 `anchor_rect_from_element_id("<id>")` 量測——而純函式 `popover_position_style(placement, anchor, offset)` 寫 `left` / `top`（或 `Top*` / `Left*` 側的 `bottom` / `right`）加上對齊 `transform`。側邊偏移兩側都預設 4px。

底板那一支在 Rust 依 `sheet_on_mobile` + 即時視窗區寬度（`< 768px`）、在 Vue 依 `useBreakpoint().isMobile` 決定。底板那一支上面板帶 `role="dialog"`、`aria-modal="true"`、`tabindex="-1"`、抓取條、標題帶與關閉按鈕；錨定那一支有 `role="dialog"`，沒有其他模態性質。

```hikari tsx
import { HkPopover } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "220px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>
      Details
    </button>
    <HkPopover
      modelValue={open.value}
      anchorRef={anchor.value}
      placement="bottom-start"
      title="Details"
      onUpdate:modelValue={(next: boolean) => { open.value = next; }}
    >
      <div>Opened from the toolbar.</div>
    </HkPopover>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;padding-top:40px",
        // The trigger a host renders itself; the popover only needs its rect.
        div { style: "position:absolute;left:0;top:40px;right:0;height:0",
            Popover {
                open: true,
                placement: PopoverPlacement::BottomStart,
                offset: 4.0,
                backdrop: false,
                title: "Details".to_string(),
                anchor: Some(PopoverAnchorRect { x: 0.0, y: 40.0, width: 120.0, height: 32.0 }),
                on_open_change: Some(event_handler(move |_open: bool| {})),
                div { "Opened from the toolbar." }
            }
        }
    }
}
```

`padding` 取 crate 的共用內縮列舉——每個容器都讀的同一個 `HkPad` 刻度。它住在 `hikari_components::utils`，**不在** prelude 也不在 crate 根，所以上面第二個 Rust 圍欄帶著自己的 `use hikari_components::utils::HkPad;` 行：引擎的圍欄包裝只匯入根 glob 與 prelude。省略 `padding` 就永不需要那一行。

兩張卡片都畫出同樣的開啟面板與同樣的修飾類：`div.hk-popover-panel.hk-popover-bottom-start.hii-dropdown-content`，帶 `role="dialog"` 與 `aria-label="Details"`。TSX 卡片行為像真的氣泡——按觸發器、點別處、按 Escape；Rust 卡片是開啟框架的靜態陳述，`backdrop: false`，因為它坐在帶框舞台裡，否則會讓整張卡片變暗。

> **快照備註。** Vue 氣泡只在開啟邊緣（`machine.mounted`）之後掛載，所以它出現在靜態快照裡只是因為那裡 `open` 起始為 `true`。Rust 鏡像在 `open: true` 時從第一繪製就渲染——沒有動畫機器要等，那也是為什麼 Rust 卡片展示不出離開過渡。

`[D]` **Rust 裡沒有自動翻轉、沒有夾限。** 鏡像原樣用所放置的側／對齊——那是 Vue 的 `autoFlip: false` 路徑——因為翻轉與夾限需要面板*實測*的盒子，而 crate 沒有 ref + 量測的配對。實務上：視窗區邊緣附近的 Rust 面板可能溢出；由宿主挑一個放得下的定位。

## 關閉：盾、宿主，以及不在的東西

Vue 在面板開著時安裝捕獲階段 `document` 點擊監聽器；`closeOnBackdrop` 閘控它，而不論背板是否讓頁面變暗它都適用。它也放過錨點（`anchorRef.contains(target)`），而且——要緊地——放過*更高*的彈出層，好在嵌套彈出層裡選一個選項不會把父面板砰地關上。

Rust 鏡像保留同樣規則並重用 crate 的全頁外部點擊盾（`overlay::outside_click`）：錨定分支開著時，在層宿主外與 `anchor_selector` 外的點擊要求宿主經由 `on_open_change(false)` 關閉。**請在 `anchor_selector` 傳觸發器的選擇器**——否則按觸發器會在它自己的切換執行之前先關掉面板，然後切換又重開它。

`popover_shields(close_on_backdrop, sheet_branch)` 是那個閘門的純陳述：只錨定分支，而且只在 `closeOnBackdrop` 允許時。底板分支經由它的遮幕關閉。

```hikari tsx
import { HkPopover } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "240px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} id="details-trigger" type="button" onClick={() => { open.value = !open.value; }}>
      Details
    </button>
    <HkPopover
      modelValue={open.value}
      anchorRef={anchor.value}
      placement="bottom-start"
      backdrop={false}
      closeOnBackdrop={false}
      glass={false}
      padding="md"
      onUpdate:modelValue={(next: boolean) => { open.value = next; }}
    >
      <div>Closes only on Escape.</div>
    </HkPopover>
  </div>
);
```

```hikari rust
use hikari_components::utils::HkPad;

rsx! {
    div { style: "position:relative;height:240px;padding-top:40px",
        div { style: "position:absolute;left:0;top:40px;right:0;height:0",
            Popover {
                open: true,
                placement: PopoverPlacement::BottomStart,
                backdrop: false,
                close_on_backdrop: false,
                glass: false,
                padding: Some(HkPad::Md),
                anchor: Some(PopoverAnchorRect { x: 0.0, y: 40.0, width: 120.0, height: 32.0 }),
                anchor_selector: Some("#details-trigger".to_string()),
                on_open_change: Some(event_handler(move |_open: bool| {})),
                div { "Closes only on Escape." }
            }
        }
    }
}
```

兩張卡片展示「關閉歸宿主」的形狀：TSX 一側用 `backdrop={false}`（沒有頁面變暗）——然後點開啟面板之外並看它關閉，因為無背板的氣泡仍會在外部點擊時關閉，除非 `closeOnBackdrop` 另有指示。Rust 卡片整個停用那條路徑，另外傳 `anchor_selector`，那是唯一能告訴它哪個元素是觸發器的方式。Rust 卡片永不渲染 `#details-trigger`：快照沒有觸發器可畫，而沒有頁面可監聽時那個選擇器也是無作用的（見下一則備註）。

> **快照展示不了什麼（Rust）。** `outside_click::arm` 在伺服器／原生平台上回傳 `false`——沒有文件可監聽——所以層宿主在渲染出的快照裡**不**帶 `data-hk-outside` 屬性。那個行為存在於瀏覽器建置；這裡顯示的標記是誠實的靜態幀。不要把缺少屬性讀成「盾不作用」。

> **原始碼缺陷（Rust）。** `Popover` 的 Escape 處理沒有 `defaultPrevented` 守衛，不像 Vue 的 `onPanelKeydown`——Vue 刻意把鍵讓給插槽裡已消費它的控制項（`HkModal` / `HkDrawer` 的優先序規則），而 Rust 鏡像無條件關閉。自己處理 Escape 的面板（嵌套選擇器、typeahead）會在同一次按壓裡關掉氣泡*並且*執行內層處理器。修好之前，請避免在 Rust `Popover` 裡嵌一層擁有 Escape 的控制項。

> **原始碼缺陷（Rust）。** 底板模式的 `aria-modal="true"` 由鏡像照 Vue 的方式發出，但 Rust 鏡像裡沒有任何東西鎖住焦點或把它移進底板（`tabindex="-1"` 有印，焦點永不放置）。標為對話框而焦點留在觸發器上的表面，是輔助技術使用者會注意到的矛盾。Vue 形態在開啟時聚焦面板；Rust 宿主必須做。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom"` | — |
| `offset` | `Number` | `4` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `backdrop` | `Boolean` | `true` | — |
| `closeOnBackdrop` | `Boolean` | `true` | — |
| `closeOnEscape` | `Boolean` | `true` | — |
| `glass` | `Boolean` | `true` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `anchorRef` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `null` | — |
| `sheetOnMobile` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `registered` | `PopupHandle` |
| `closed` | — |
| `mouseenter` | `MouseEvent` |
| `mouseleave` | `MouseEvent` |

### Rust

**屬性** — `Popover`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::Bottom` | — |
| `offset` | `f64` | `4.0` | Side gap in px (Vue default 4). |
| `backdrop` | `bool` | `true` | Dim/detach the page behind the anchored panel (Vue default true). |
| `close_on_backdrop` | `bool` | `true` | Backdrop / scrim click closes (Vue default true). |
| `close_on_escape` | `bool` | `true` | Escape closes (Vue default true). |
| `glass` | `bool` | `true` | Glass chrome (adds `.hii-dropdown-content`; Vue default true). |
| `padding` | `Option<HkPad>` | `None` | Panel content-inset override (`--hk-pad`; see `utils::pad`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor against (see `anchor_rect_from_element_id`); without it the panel keeps the sheet's fixed default position. |
| `anchor_selector` | `Option<String>` | `None` | A CSS selector for the trigger this popover anchors against (Vue: `anchorRef`). |
| `sheet_on_mobile` | `bool` | `false` | Dock as a bottom sheet on mobile-width viewports (&lt;768px), exactly like Vue's `sheetOnMobile`. |
| `title` | `String` | `""` | i18n-resolved surface name (sheet heading + `aria-label`). |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:modelValue`). |

<!-- api:end -->

## 無障礙

- 錨定面板是 `role="dialog"`，以 `title` 作 `aria-label`（Vue 傳 `title || undefined`，Rust 丟掉空標題）。它是**非模態**的：`aria-modal` 與 `tabindex` 只在底板那一支加上。請給它標題——無標題的氣泡完全沒有無障礙名稱。
- 底板那一支加上 `aria-modal="true"` 並取焦點（`tabindex="-1"`）、一個關它的抓取條，以及一個由本地化「Close」標示的 ✕ 按鈕的標題列。手機上氣泡*就是*視窗層；不要在裡面再放一個對話框。在 Rust 裡焦點那一半不會發生——見上面的原始碼缺陷。
- `closeOnBackdrop` 管的是意外的*關閉手勢*，不是可關性：模態堆疊麵包屑關閉底板時 Vue 從不諮詢它，而底板永遠渲染自己的 ✕。不要把它挪用為「模態」開關。
- Escape 關閉面板，**除非裡面的控制項先消費了那個鍵**（Vue 檢查 `defaultPrevented`）。那個優先序正是讓嵌套選擇器能單獨關閉的東西。
- 氣泡在開著時壓下錨點與其後代的原生 `title` 提示（Vue），所以懸停提示不能在開啟表面上冒出來。*開啟之後*加進子樹的 title 不會被壓下——它們是預期內容。
- Rust：沒有焦點管理。宿主必須在開啟時把焦點移進面板、關閉時還給觸發器，並在把它託管在更大視窗裡時於 Escape 關閉面板。
- `[D]` Vue 的 `mouseenter` / `mouseleave` emit 在整個面板上觸發，所以宿主可以實作觸發器與面板之間的懸停意圖旅行，而不必走 open → leave → close → enter 迴圈。Rust 鏡像沒有這樣一對。

## 相關元件

- [PopupSelect](./popup-select.md) —— 建在這一層上的選擇器。
- [Tooltip](./tooltip.md) —— 僅懸停的手足，用於文字提示。
- [SelectPanel](./select-panel.md) —— 借用同樣畫布與幾何的下拉表面。
- [FilterTrigger](./filter-trigger.md) —— 在氣泡裡託管面板的頁首可負擔性。
- [FloatingLayer](./floating-layer.md) —— 活得比視窗堆疊久的頁面外觀，而不是觸發器的面板。
