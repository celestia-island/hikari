---
title: ContextMenuProvider 右鍵選單宿主
icon: square-dashed-mouse-pointer
component:
  layer: layer2
  group: popovers
  order: 130
  vue: HkContextMenuProvider
  rust: ContextMenuProvider
---

# ContextMenuProvider 右鍵選單宿主

`HkContextMenuProvider` 是應用右鍵選單的掛載一次宿主。把應用包在它裡面，每個沒有人認領的右鍵（或長按）都會變成指標位置的選單；這個提供者渲染應用子樹，加上**恰好一個**選單表面，別的沒有。

- 在靠近應用根的地方用它一次。逐列選單不是它的事：應該有自己的選單的元素在本地綁定（Vue 的 `useContextMenuTrigger()`），而提供者仍是這些請求全都落到的單一表面。
- 它是**宿主，不是選單**：列、層級、串接子選單與行動端底部底板屬於它所承載的選單。在 Vue 一側那個選單是 `HkMenu`（彈出變體）；在 Rust 一側選單文法落在宿主的內容插槽裡，因為 `HkMenu` 沒有 Rust 鏡像。提供者自己的貢獻是三件事——狀態、指標幾何，與兩條關閉路徑。
- 與 [Popover](./popover.md)（掛在觸發器上的面板）及 [SelectPanel](./select-panel.md)（下拉欄位的下拉層）相比：這個表面**沒有自己的觸發器**——它在指標所在的地方開啟，所以它外面的*一切*都是「外面」。

## 匯入

```tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ContextMenuProvider, ContextMenuViewport, ContextMenuPlacement,
                                   // context_menu_placement, context_menu_position_style,
                                   // context_menu_surface_shown, CONTEXT_MENU_HOST_CLASS,
                                   // CONTEXT_MENU_PANEL_CLASS, CONTEXT_MENU_OFFSET_PX
use hikari_components::prelude::*; // ContextMenuProviderProps, rsx!, VNode, Element, EventHandler
```

Rust 形態是 `ContextMenuProvider(ContextMenuProviderProps { … })`；應用子樹是 `children: Element`（預設插槽），選單是 `menu: Option<Element>`。在 `rsx!` 裡，應用子樹可以直接寫成元件的子節點。關閉時——或開啟但沒有 `menu`——提供者渲染應用子樹，別的沒有。

## 象限決定它往哪裡長

選單**背離指標最近的邊**開啟：左上象限 `bottom-start`、右上 `bottom-end`、左下 `top-start`、右下 `top-end`。兩半切的是*彈出視窗區*——視窗減去宿主保留的應用外觀帶（Vue 裡的 `popupViewportRect()`）——所以在桌機外殼的保留條上方開啟的選單，是長進可用空間而不是長到它底下。完全沒有視窗區時（Vue 裡沒有 DOM；Rust 沒有 `viewport` prop），答案是 `bottom-start`。

面板幾何是共用的下拉面板幾何，套用在**指標處的零尺寸錨點**上（Vue 是 `pointAnchor`，Rust 是 `width: 0, height: 0` 的矩形），搭配 Vue 的 `HkMenu` 預設錨點偏移 6px。這就是為什麼右鍵選單正好坐在家族其他每個彈出層會坐的地方，而不是一個特製座標。

```hikari tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px", border: "1px solid #e4e4e7", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkContextMenuProvider>
      <div>Right-click anywhere in this card.</div>
    </HkContextMenuProvider>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:220px;border:1px solid #e4e4e7;border-radius:8px",
        ContextMenuProvider {
            open: true,
            x: 120.0,
            y: 96.0,
            viewport: Some(ContextMenuViewport { x: 0.0, y: 0.0, width: 720.0, height: 420.0 }),
            title: "Row actions".to_string(),
            menu: Some(rsx! {
                div { class: "hk-menu-level", "role": "menu",
                    button { class: "hk-menu-row", "type": "button",
                        Icon {
                            icon: MdiIcon::ContentCopy,
                            size: 14,
                        }
                        span { "Copy" }
                    }
                    button { class: "hk-menu-row", "type": "button",
                        Icon {
                            icon: MdiIcon::Pencil,
                            size: 14,
                        }
                        span { "Rename" }
                    }
                }
            }),
            on_close: Some(event_handler(move |()| {})),
            main { "Right-click anywhere in this card." }
        }
    }
}
```

兩張卡片**不是**同一張圖，那是誠實的比較。TSX 卡片是真東西：Vue 一側的提供者在請求到達之前不渲染任何表面，所以它的靜態狀態是裸應用子樹——右鍵點卡片，選單就在指標處出現。Rust 卡片沒有請求通道（沒有 `provide`/`inject`，沒有 `useContextMenu`），所以它的狀態*就是* props：`open` + `x`/`y` + `viewport` + `menu` 靜態畫出開啟的表面，這裡是位在 (120, 96) 指標下方 6px 的 `bottom-start` 選單——`left:120px;top:102px`——列由宿主自己寫（經由 crate 的 `Icon` 放一個字形，然後一個標籤）。

> **快照備註。** Rust 表面是 `div.hk-select-popout-host[data-side][data-align]`（HkSelectPanel 的畫布，由 `Select` 鏡像編譯——這個元件不擁有樣式表）包著 `div.hk-select-popout[aria-label]`，再包宿主的 `menu`。Vue 經由 `HkMenu` + `HkSelectPanel` 渲染同樣的文法。Rust 一側沒有任何東西被 teleport，所以表面就畫在它被寫的地方。

## 受控請求，與兩條關閉路徑

Vue 把 `open`、`request` 與 `menuEpoch` 放在 refs 裡，並經由 `provide(CONTEXT_MENU_KEY)` 暴露 `open(request)` / `close()`。每次開啟都加一 epoch，這會**重新掛載** `HkMenu` 實例——取代的選單從乾淨的串接層級、乾淨的 back-guard 開始，沒有被懸停的子選單，也不必和一個「先關再開」的切換在排程器裡賽跑。

Rust 鏡像既沒有逐實例的元件狀態，也沒有 provide/inject 通道，所以它完全**受控**：宿主擁有 `open`，觸發器提供 `x`/`y`（加上選填的 `viewport`）、`title` 與 `menu` 內容，並經由 `on_close` 聽到關閉請求。什麼都不儲存。兩條關閉通道是面板上的 Escape 與表面外的點擊；兩者呼叫同一個寫入器，每次開啟恰好一次。

```hikari tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "200px", border: "1px solid #e4e4e7", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkContextMenuProvider defaults>
      <div>Right-click: the built-in clipboard menu claims editable targets.</div>
    </HkContextMenuProvider>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px;border:1px solid #e4e4e7;border-radius:8px",
        ContextMenuProvider {
            open: true,
            x: 400.0,
            y: 320.0,
            viewport: Some(ContextMenuViewport { x: 0.0, y: 0.0, width: 720.0, height: 420.0 }),
            title: "Cell actions".to_string(),
            menu: Some(rsx! {
                div { class: "hk-menu-level", "role": "menu",
                    button { class: "hk-menu-row", "type": "button", "Copy cell" }
                }
            }),
            on_close: Some(event_handler(move |()| {})),
            main { "Right-click a cell." }
        }
    }
}
```

同一個 720×420 視窗區的下半部是另外兩個象限。Rust 卡片在 (400, 320) 的指標落在垂直中點之下，所以選單**往上**長——`data-side="top" data-align="start"`——那是第一個範例展示不了的事。TSX 卡片走另一條路：`defaults` 安裝全應用層的制度（一個視窗層級 `contextmenu` 監聽器，讓位給元素層級綁定、查詢已註冊的貢獻者——內建的剪貼板選單認領可編輯目標——並在其他所有地方抑制平台選單）。

> **Rust 缺口——沒有預設制度。** Rust 一側沒有 `defaults` prop，也沒有 `registerContextMenuDefault(...)` 的對應：鏡像只渲染宿主交給它的東西，從不在視窗上監聽。想要「右鍵永遠是我們的」Rust 應用，要自己接 `contextmenu` 監聽器並把請求傳進去。

`[D]` **沒有 epoch，沒有實例狀態。** Vue 的 `menuEpoch` 重新掛載是為了讓新選單從乾淨開始；Rust 鏡像完全不渲染選單實例狀態（層級／列是宿主的內容），所以沒有東西要重設——也沒有東西*會*在兩次開啟之間重設宿主的串接選單。實作串接的 Rust 宿主必須在重新開啟時自己清掉它們。

`[D]` 一個**沒有內容**的開啟請求在 Rust 裡什麼都不畫（`context_menu_surface_shown(open, has_menu)` 是那個閘門，已匯出給想問的宿主）。Vue 關閉的 `HkMenu` 也不掛載表面，但 Vue 用空 `items` 陣列的*開啟*請求仍會畫一個空層級的盒子。若兩側對退化請求必須看起來一樣，請宿主在往下傳之前過濾請求。

> **原始碼缺陷（Rust）。** `title` 成為面板的 `aria-label`（`aria-label={title}`，空時丟掉），但面板**不帶 `role="menu"`**——那個角色與裡面的列是宿主的 `menu` 元素。忘記那個角色的 Rust 宿主角出貨一個無標籤、裡面是可按鈕的彈出層；Vue 一側從 `HkMenu` 得到角色。上面範例裡的 `role="menu"` 那行不是可有可無的裝飾。

> **原始碼缺陷（Vue）。** `close(announce)` 記載為「每次開啟恰好一次」觸發 `onClose`，而 `justSelected` 的一次性旗標存在的目的，是阻止選取尾隨的 `update:open(false)` 再觸發它一次。那個旗標是**整個提供者共用的一個布林**，而 `onSelect` 在設它的同時也把 `request` 設為 null；選取處理器在這期間開的選單繼承了這個過期旗標，它自己的關閉便被吞掉，而且完全沒有鉤子。Rust 鏡像只有唯一一個關閉寫入器（Escape 與外部點擊都呼叫 `on_close`），所以它重現不了那次重複或那次遺漏——這就是為什麼從 `onSelect` 或 `onClose` 開選單的 Vue 應用不該把這個鉤子當成可靠的「未選取而關閉」訊號。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `defaults` | `Boolean` | `false` | — |

### Rust

**屬性** — `ContextMenuProvider`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled menu state (Vue: the provider's own `open` ref). |
| `x` | `f64` | `0.0` | Pointer client X of the request (Vue: `request.x`). |
| `y` | `f64` | `0.0` | Pointer client Y of the request (Vue: `request.y`). |
| `viewport` | `Option<ContextMenuViewport>` | `None` | The popup viewport the quadrant halves split (Vue: `popupViewportRect()`); `None` resolves to `bottom-start` like Vue does without a DOM. |
| `title` | `String` | `""` | Accessible name of the menu surface (Vue: `request.title`; empty drops the attribute). |
| `on_close` | `Option<EventHandler<()>>` | `None` | Close request (Escape, a click outside the menu, or the host's own dismissal paths). |
| `menu` | `Option<Element>` | `None` | The menu content — the level/rows (`div.hk-menu-level[role=menu]` …) the host supplies, since `HkMenu` is not mirrored in this wave. |
| `children` | `Element` | `(empty)` | The app subtree the provider wraps (Vue: the default slot). |

<!-- api:end -->

## 無障礙

- 表面由 `title`（`aria-label`）命名，而**選單角色是宿主的**：把 `role="menu"` 放在層級上、`role="menuitem"` 放在列上。Rust 一側沒有任何東西從提供者把那個角色往下傳；Vue 一側它來自 `HkMenu`。
- Escape **從面板**關閉選單，所以面板必須持有焦點，鍵才到得了它。Vue 的 `HkSelectPanel` 開啟時聚焦；Rust 鏡像不這麼做——宿主必須在選單開啟時把焦點移進去，並還給開啟它的元素。
- 兩側都在外部 `click` 時關閉（Vue 的 `HkMenu` 安裝捕獲階段的 `document` `click` 監聽器；Rust 的盾在頁面的 click 上監聽）。所以在選單內按下、在外面放開的按壓，兩側都**不會**關掉它。
- 右鍵不是每個使用者都用得到。右鍵選單提供的任何東西，也必須從可見的可負擔性（某列尾端的選單按鈕、工具列）到達得了。右鍵選單是加速器，永遠不是唯一路徑。
- 鍵盤使用者經由 Shift+F10 / 選單鍵到達右鍵選單，那會在聚焦元素上觸發 `contextmenu`——Vue 的預設制度（`defaults`）已經路由它；Rust 宿主必須自己處理這個鍵。
- `[D]` Vue 的 `HkMenu` 在 768px 以下開一個滿寬、帶 back guard 的底部底板。Rust 提供者**沒有底板**：彈出層在任何寬度都渲染。想要底板文法的宿主自己掛一個。
- `[D]` Rust 鏡像沒有自動翻轉、沒有串接、也沒有鍵盤列導覽——那些是 `HkSelectPanel` / `HkMenu` 的執行期契約（量測盒子、逐層面板、文件監聽器）。象限在兩側都是*偏好*：在 Vue 裡，若所選一側放不下，面板之後仍會翻轉；在 Rust 裡沒有任何東西會。

## 相關元件

- [Popover](./popover.md) —— 掛在觸發器上的內容所用的錨定表面。
- [SelectPanel](./select-panel.md) —— 這個表面所借的下拉畫布（`hk-select-popout*`），以及它在指標處釘住的面板幾何。
- [PopupSelect](./popup-select.md) —— 欄位形狀的選擇器，當「選單」挑的是一個值而不是執行一個動詞時。
- [FloatingLayer](./floating-layer.md) —— 必須活得比視窗久的外觀；本頁沒有任何東西浮在對話框之上。
