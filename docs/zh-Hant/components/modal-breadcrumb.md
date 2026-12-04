---
title: ModalBreadcrumb 模態麵包屑
icon: layers-2
component:
  layer: layer2
  group: navigation
  order: 70
  vue: HkModalBreadcrumb
  rust: ModalBreadcrumb
---

# ModalBreadcrumb 模態麵包屑

`HkModalBreadcrumb` 是開啟**視窗**的麵包屑，而不是頁面的：一條置中在應用頁首上方的條帶，列出圖層堆疊——每個對話框與抽屜，加上任何正以視窗方式阻擋頁面的下拉類表面——並讓使用者往外退。它在堆疊持有兩層之前什麼都不渲染，因為單一視窗沒有之間可導覽。

- 條帶的圖層是彈出層堆疊，不是路由器：要跨路由的軌跡請用普通連結麵包屑，而堆疊的表面見 `HkModal`、`HkDrawer` 與 `HkPopover`。
- 每個碎屑顯示一層的名稱（依標籤預算裁切）；完整堆疊（最上層在前、全名）在「…」選單裡——條帶是導覽輔助，不是完整清單。
- 條帶是外觀，不是對話框：它不開自己的視窗，而要求關閉某次選取之上的層是請求——擁有者沒有註冊關閉通道的層就留著。

## 匯入

```tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ModalBreadcrumb, ModalBreadcrumbProps, ModalBreadcrumbLayer
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, PopoverAnchorRect
```

Rust 形態是普通函式 `ModalBreadcrumb(ModalBreadcrumbProps { … })`。在 `rsx!` 裡每個 prop 都可以省略；省略的 `layers` 是空堆疊，什麼都不渲染——與 Vue 的 `visible` 閘門相同。

## 堆疊與它的碎屑

條帶依 `z_index`——堆疊的繪製順序，所以最上層視窗是最後一個碎屑——排序交給它的圖層，並無條件保留視窗類（`modal`、`drawer`），其他類只在 `blocking` 時保留。阻擋旗標就是下拉類表面停靠成底部底板時所帶的東西；錨定的桌機選單是不阻擋的附件，永不在此出現。每個存活的圖層變成一個碎屑，而當前（最上層）那個取強調類別，好讓眼睛落在使用者實際所在之處；碎屑之間以雪佛龍分隔。

沒有名稱的圖層不會被留下無名：它回落到本地化的最後手段——視窗類是「Window」，下拉類表面是「Menu」——所以無名視窗仍讀作視窗，而不是赤裸的「Layer 3」。*空的*標題也取同樣的回落，因為 Vue 的 `title || fallback` 是真值測試而不是 null 檢查。

`max_label_units` 是標籤可渲染的最長長度，以全寬字形單位計（一個 CJK 表意字是 1，一個拉丁字形 0.5），而省略號算在那個預算之內。放得下的標籤逐位元渲染；放不下的被裁切，並變成可輕觸的碎屑，揭露全名（見最後一節）。

```hikari tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "120px", background: "#eef2f7", borderRadius: "12px" };

export default () => (
  <div style={stage}>
    <HkModalBreadcrumb />
  </div>
);
```

```hikari rust
let layers = vec![
    ModalBreadcrumbLayer::new("settings", "modal", 1000, "Settings"),
    ModalBreadcrumbLayer::new("account", "drawer", 1002, "Account details"),
    ModalBreadcrumbLayer::new("rename", "modal", 1004, "Rename workspace"),
];
rsx! {
    div { style: "position:relative;height:120px;background:#eef2f7;border-radius:12px",
        ModalBreadcrumb { layers: layers, strip_top_px: Some(24.0) }
    }
}
```

這一對的兩半並不對稱，而理由是堆疊的來源。Vue 完全沒有 `layers` prop：它讀應用的彈出層註冊表，所以給條帶東西顯示的唯一方式是開真視窗，而文件頁不得留下那些。因此 TSX 那半渲染沒有堆疊的元件，那也*正是*它預設狀態的誠實描述——什麼都沒有。Rust 那半把堆疊當 prop 接收，是完整、自足的三層條帶。

## 折疊、觸發器與選單

堆疊比條帶寬時，**前導**圖層折到「…」觸發器後面；尾端照常渲染，而觸發器在它的選單開著時保持掛載。哪個前綴折疊在 Vue 由實測寬度決定、在 Rust 由純數學決定，但兩者答案相同：最長的可见尾端勝出，而最後一層永不被折掉——即使只當前這一層就溢出，它也保住條帶與自己的省略號。

`hidden_count` 是觸發器後面有多少前導圖層，它被夾限，好讓尾端永遠至少保留當前一層。觸發器是真正的 `<button>`，帶 `aria-haspopup="dialog"` 與跟隨選單的 `aria-expanded`；它開啟的選單列出每一層，最上層在前，全名是條帶夾限永遠搆不到的。選一列會要求宿主關閉堆在該層之上的所有東西。

```hikari tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "120px", background: "#eef2f7", borderRadius: "12px" };

export default () => (
  <div style={stage}>
    <HkModalBreadcrumb />
  </div>
);
```

```hikari rust
let layers = vec![
    ModalBreadcrumbLayer::new("settings", "modal", 1000, "Root window"),
    ModalBreadcrumbLayer::new("account", "drawer", 1002, "Mid"),
    ModalBreadcrumbLayer::new("rename", "modal", 1004, "Top"),
];
rsx! {
    div { style: "position:relative;height:120px;background:#eef2f7;border-radius:12px",
        ModalBreadcrumb {
            layers: layers,
            hidden_count: 1,
            strip_top_px: Some(24.0),
            max_width_px: Some(240.0)
        }
    }
}
```

上面那條折疊的條帶只存在於 Rust 形態；TSX 對應件是與前一對相同的空 `<HkModalBreadcrumb />`，沒有註冊表堆疊就什麼都不渲染。

## 兩種形態的差異

Vue 量實測 DOM：每個碎屑的離屏複製是條帶的尺、應用頁首給它中心線、`ResizeObserver` 在 webfont 替換移動盒子時重新決定折疊，而慢速 tick 重新推導頂部。條帶也會 teleport 進覆蓋根、把它的頂部帶發布到 `<body>` 供底板家族使用，並為它的兩個彈出層擁有 Escape。

**[D]** Rust 鏡像**沒有量測 API**：`hidden_count`、`strip_top_px` 與 `max_width_px` 由宿主提供，`None` 在回落幾何上繪製（上方一個間距加條帶 43px 高度的一半），而複製仍然渲染，所以量它的宿主得到同一把尺。把量測轉成那些值的數學匯出為純函式——`modal_breadcrumb_fold_count`、`modal_breadcrumb_content_budget`、`modal_breadcrumb_strip_top`、`modal_breadcrumb_sheet_band`。

**[D]** 沒有 teleport、沒有覆蓋根、也沒有彈出層註冊表：條帶在它被放的地方渲染、圖層清單以 `layers` prop 到達，因此選單無法像 Vue 的選單那樣丟掉自己註冊的底板——選單彈出層註冊為阻擋層的宿主，必須自己把那個 id 從 `layers` 裡拿掉。**[D]** Escape 由鏡像的 `Popover` 為它自己的面板擁有；需要條帶在更長 Escape 鏈裡的宿主自己掛。全層列是這個元件渲染的 `HkMenuPanel` / `HkMenuActionItem` DOM 鉤子（`hk-menu-list`、`hk-menu-action-item`），不是那些元件的實例。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `appRootId` | `String` | `"app"` | — |
| `headerSelector` | `String` | `".hk-glass-header"` | — |
| `headerFallbackHeight` | `Number` | `48` | — |
| `maxLabelUnits` | `Number` | `10` | — |
| `topGap` | `Number` | `12` | — |

### Rust

**屬性** — `ModalBreadcrumb`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `layers` | `Vec<ModalBreadcrumbLayer>` | `[]` | The popup stack, straight from the host's registry (Vue reads the popup manager's); only the window-like layers join — see `modal_breadcrumb_stack`. |
| `max_label_units` | `f64` | `MODAL_BREADCRUMB_DEFAULT_MAX_LABEL_UNITS (10.0)` | Longest a layer label may render, in full-width glyph units (Vue: `maxLabelUnits`, default 10). |
| `top_gap` | `f64` | `MODAL_BREADCRUMB_DEFAULT_TOP_GAP_PX (12.0)` | Least daylight between the app's top edge and the strip's (Vue: `topGap`, default 12; non-finite falls back to it). |
| `hidden_count` | `usize` | `0` | How many LEADING layers sit behind the "…" trigger (Vue's `hiddenCount` ref — controlled here; the pure `modal_breadcrumb_fold_count` computes it from measurements). |
| `menu_open` | `bool` | `false` | The all-layers menu's visibility (Vue's `menuOpen` ref). |
| `revealed_id` | `Option<String>` | `None` | The truncated label whose whole name is revealed (Vue's `revealed` ref, by crumb id); the surface renders only while the id names a TRUNCATED crumb still on the stack (Vue's watcher contract). |
| `strip_top_px` | `Option<f64>` | `None` | The strip's inline `top` (Vue's `topPx` ref). |
| `max_width_px` | `Option<f64>` | `None` | The viewport fence as local px (Vue's `maxWidthPx` ref — the sheet keeps its own `100vw` fence when `None`). |
| `menu_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect the menu popover anchors against (Vue wires the trigger's own ref; the mirrored Popover takes geometry). |
| `reveal_anchor` | `Option<PopoverAnchorRect>` | `None` | The crumb rect the reveal popover anchors against. |
| `on_open_menu` | `Option<EventHandler<()>>` | `None` | The "…" trigger was pressed (Vue's `openMenu` — which also closes any open reveal; the host owns that mutual exclusion). |
| `on_close_menu` | `Option<EventHandler<()>>` | `None` | The all-layers menu asked to close (its popover's `update:modelValue(false)` — backdrop, grabber, Escape). |
| `on_toggle_reveal` | `Option<EventHandler<String>>` | `None` | A truncated, visible crumb was pressed (Vue's `toggleReveal` — the host toggles `revealed_id`, closing the menu when it opens one). |
| `on_reveal_close` | `Option<EventHandler<()>>` | `None` | The reveal surface asked to close. |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | A layer was chosen from the all-layers menu (Vue's `selectLayer` → `manager.closeAbove(id)`): everything stacked ABOVE that layer is asked to close, top-down — the host owns the close channels. |

<!-- api:end -->

## 無障礙

- 條帶是標為「Window layers」的 `<nav>`，帶 `aria-live="polite"`：圖層加入或離開被播報為區域更新，而不是在使用者底下默默改變。請讓堆疊保持淺——深堆疊會把每次開啟變成一次重新播報的爆量。
- 標籤在 Vue 一側是 `hikari::modal.stackLabel`、在 Rust 一側是 `components.hk.modalBreadcrumb.stackLabel`——兩個 key 命名空間下的同一個英文字面量——所以只加到一份字典的翻譯，會讓兩種形態說不同語言。
- 量測複製是 `aria-hidden="true"`，所以螢幕閱讀器使用者每層只聽到一次而不是兩次：那把尺是每個碎屑自然寬度下的完整副本，沒有那個屬性它會把條帶在無障礙樹裡加倍。
- 被截斷的標籤是 `<button>`，其無障礙名稱是**完整**的圖層名，不是被裁的字串；未裁的標籤是沒有焦點停靠點的純文字。所以被裁的碎屑可用鍵盤到達，而啟動它會開啟揭露表面。
- 「…」觸發器是 `<button>`，帶 `aria-label`「All layers」、`aria-haspopup="dialog"` 與 `aria-expanded`，所以它的狀態在選單出現之前就被陳述；選單本身是 `role="menuitem"` 列組成的 `role="menu"` 清單，當前層標為已選。
- 跳離選單、揭露面或底板，在 Rust 一側是鏡像 `Popover` 的工作；在 Vue 一側條帶在任一個表面開著時監聽 Escape。

## 相關元件

- [DockBar](./dock-bar.md) —— 另一件浮在頁面邊緣之上的外觀；這一件橫跨頂端。
- `HkModal` —— 碎屑所承載名稱的視窗層。
- `HkDrawer` —— 像對話框一樣加入堆疊的側邊層。
- `HkPopover` —— 擁有選單與揭露面所用的錨定或底板形態。
