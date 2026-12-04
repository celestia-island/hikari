---
title: TouchHintBar 觸控提示條
icon: hand
component:
  layer: layer2
  group: popovers
  order: 220
  rust: TouchHintBar
---

# TouchHintBar 觸控提示條

`TouchHintBar` 是函式庫觸控提示故事的僅限 Rust 那一半：一條停靠在視窗區頂端中央、遠離手指的提示條，顯示長按某元素意味著什麼。手指無法懸停，所以滑鼠得到錨定氣泡的地方，觸控使用者得到這條條——它永不覆蓋它所解釋的元素，也不追著顫抖的接觸點跑。

**這一側沒有 Vue 元件。** Vue 函式庫以**執行期 API** 而不是元件提供同一條條：`installHkTouchHintBridge()` 在 `[title]` 元素上安裝文件層級觸控／筆長按辨識器、`showHkTouchHintBar(text)` 命令式呈現條、而 `armTouchHint(el, text, opts)` 為一個已知元素上膛辨識器（`HkTooltip` 所執行的交接）。三者都自己建條的 DOM，而附帶的 `.hk-touch-hint-bar` 標記與樣式表在 `runtime/touchHint.ts` / `runtime/touchHint.scss` 裡。那就是為什麼本頁只記載 Rust 元件——沒有 `HkTouchHintBar` 可匯入，而上面提到的 Vue 列會是捏造的名字。

- 在已經知道哪次按壓是長按、也知道提示說甚麼的宿主裡用 Rust 元件：它是**受控呈現器**（`visible` + `text`），不是辨識器。
- 辨識器的計時以值與一個純判斷式匯出，所以擁有手勢的宿主能精確重現 Vue 的感覺：`TOUCH_HINT_HOLD_MS`（450）、`TOUCH_HINT_SLOP_PX`（10.0）、`TOUCH_HINT_LINGER_MS`（2200）與 `touch_hint_move_cancels(origin, point, slop)`。
- 錨定懸停氣泡是不同元件（[Tooltip](./tooltip.md)）；本頁是手指路徑。

## 匯入

```rust
use hikari_components::*;          // TouchHintBar, TouchHintBarComponent, touch_hint_bar_classes,
                                   // touch_hint_move_cancels, TOUCH_HINT_HOLD_MS, TOUCH_HINT_SLOP_PX,
                                   // TOUCH_HINT_LINGER_MS, TOUCH_HINT_BAR_CLASS, TOUCH_HINT_ON_CLASS,
                                   // TOUCH_HINT_ROLE, TOUCH_HINT_ARIA_LIVE
use hikari_components::prelude::*; // TouchHintBarProps, rsx!, VNode
```

Rust 形態是 `TouchHintBar(TouchHintBarProps { … })`；在 `rsx!` 裡每個 prop——`text`、`visible`、`class`——都可以省略，而省略的 `text` 渲染空的條。

## 顯示與隱藏

條是一個 `role="status"` 與 `aria-live="polite"` 的 `div`，只以文字節點持有提示文字（提示永不是標記）。`visible` 是顯示狀態：它加上 `is-on`，樣式表所動畫而 Vue 呈現器所切換的類別。隱藏的條仍在文件裡——樣式表的 `opacity: 0` 在視覺上藏起它，而文字留在一個看起來空的即時區域裡，直到宿主清掉它。

```hikari rust
rsx! {
    div {
        TouchHintBar { text: "Hold to inspect".to_string(), visible: true }
    }
}
```

## 手勢：宿主欠條的那一份

元件**沒有辨識器也沒有頁面層級監聽器**：Vue 為 `pointerdown` / `pointermove` / `pointerup` / `pointercancel` / `scroll` / `keydown` / `contextmenu` 的文件捕獲監聽器從出貨的 wasm 產物到不了，所以由宿主決定哪次按壓是長按並把文字交出來。三個常數與一個判斷式讓那個宿主保持誠實：

- 按壓在 `TOUCH_HINT_HOLD_MS` 之後變成提示；任何超過 `TOUCH_HINT_SLOP_PX` 的移動取消它——比較是嚴格的，所以剛好走到容差上仍算長按。`touch_hint_move_cancels` 就是那個算術，而它是歐幾里得的，不是逐軸的。
- 手指抬起後條停留 `TOUCH_HINT_LINGER_MS`；新的按壓、捲動、Escape 或視窗失去焦點都會立刻藏起它。那些是宿主要綁的監聽器。
- Vue 也在長按期間守護錨點的內行 `user-select` / `-webkit-touch-callout`，並吞掉正好一次 Android 長按 `contextmenu`。這裡兩者都是宿主側職責；元件不在任何人的錨點上寫行內樣式。

```hikari rust
rsx! {
    div {
        TouchHintBar {
            text: "Open details".to_string(),
            visible: true,
            class: "page-hint".to_string(),
        }
    }
}
```

`class` 接在基底類別與 `is-on` 之後，所以渲染讀作 `hk-touch-hint-bar is-on page-hint`——宿主自己的鉤子，最後，正如 Vue 的穿透屬性合併。

## 與 Vue 執行期的差異

> **差異，於原始碼中宣告。** Vue 在首次顯示時建立條；鏡像從首繪渲染它，因為 Rust 元件無法從命令式側路徑掛載元素——在宿主提供文字之前什麼都不播報，因為 `text` 預設 `""` 而空即時區域沒有東西可讀。Vue 向 popup manager 註冊條並行內寫帶的 z；crate 沒有 popup manager，所以樣式表的 `--hk-overlay-z-tooltip` 回落就是全部的層疊故事。而宿主類別以 `class` prop 到達而不是 Vue 穿透屬性。

`touch_hint_bar_classes(visible, host_class)` 匯出給自己建類別字串的宿主；它回傳元件所發出的同樣三段順序。

<!-- api:start -->
## API

### Rust

**屬性** — `TouchHintBar`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | The hint text. |
| `visible` | `bool` | `false` | Show the bar (Vue: the `is-on` class the presenter adds / removes). |
| `class` | `String` | `""` | Extra class appended after `hk-touch-hint-bar` (host fallthrough). |

<!-- api:end -->

## 無障礙

- 條是 `role="status"` + `aria-live="polite"`：它播報自己一次而不打斷，取代觸控使用者讀不了的的原生提示。
- 它不錨在手指上，也不是彈出層：沒有建立到錨點的 `aria-describedby` 關係，所以播報是一句赤裸的句子，螢幕閱讀器使用者必須把它連到自己按的元素上。請讓提示自我完整（「Hold to archive」而不是「This action…」）。
- 隱藏的條把文字留在 DOM 裡；Vue 自己的呈現器也一樣。提示退役時請清掉 `text`，如果即時區域裡的過期句子會造成混淆。
- 條不可聚焦，也不取鍵盤輸入——Escape 由宿主自己的監聽器處理，不是元件。
- 只用文字：傳一句話，永不用標記，並避免在實用提示裡塞還需要顏色或圖示才能詮釋的資訊。

## 相關元件

- [Tooltip](./tooltip.md) —— 能懸停的指標所用的錨定懸停氣泡。
- [Toast](./toast.md) —— 角落堆疊，用於應用升起的訊息而不是手勢。
- [PortalProvider](./portal-provider.md) —— Rust 覆蓋層宿主，若條應該坐在傳送門根裡而不是頁面裡。
