---
title: 視窗控制
icon: app-window-mac
component:
  layer: layer3
  group: window-desktop
  order: 450
  vue: HkWindowControls
  rust: WindowControls
---

# WindowControls 視窗控制

`HkWindowControls` 是已擁有自己視窗外觀的宿主所用的最小化／最大化／關閉簇。它在一個 `.hk-window-controls` div 裡渲染三顆無框圖示按鈕、要求外殼執行動作，並重讀外殼的最大化狀態，好讓中間字形跟隨真視窗而不是本機猜測。

模式是**刻意明確的**：`variant` 是沒有預設值的必填 prop，而且是正好兩個值之一。`standard` 是三顆按鈕在頁首外觀尺寸級的 ghost 按鈕，用於內容高度的頁首——宿主保留標準的右緣內縮。`flush` 是填滿宿主高度的貼邊方塊，用於真的細字幕，其關閉按鈕應該碰到框架。省略 variant 就什麼都不渲染。

- 帶標題、副標題與這些按鈕在一條帶裡的**字幕列**是 [TitleBar](./title-bar.md)；兩者是手足，互不掛載。
- 這個簇假定桌面外殼。`resolveWindowApi()` 找 Tauri 的 `__TAURI__` 視窗 API 或它的 `__TAURI_INTERNALS__` IPC 表面；沒有外殼、在 Apple 平台、或 variant 無效時元件渲染 `null`。
- Rust 形態 `WindowControls` 把那三個閘門中的兩個保留為 prop 並明確陳述差異——見「差異」。

## 匯入

```tsx
import { HkWindowControls, isApplePlatform, type WindowControlsVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // WindowControls, WindowControlsVariant, WindowControlAction, WindowControlWiring
use hikari_components::prelude::*; // WindowControlsProps, rsx!, VNode
```

`HkWindowControls` 是它模組的預設匯出，也從 barrel 匯出，連同 `isApplePlatform`（渲染所閘控的 Apple 測試）與 `WindowControlsVariant` 型別別名。Rust 形態是普通函式 `WindowControls(WindowControlsProps { … })`，而 `WindowControlsVariant` / `WindowControlAction` / `WindowControlWiring` 是 crate 根名字，**不在** prelude——請從 `hikari_components::*` 匯入。

## 兩種模式

`standard` 渲染三顆帶 16px Lucide 字形的 `button.hk-window-controls__btn`（還原字形較小，14px）、舒適間隙，以及關閉按鈕懸停時小的圓角紅色淡染。`flush` 加上 `hk-window-controls--flush` 修飾類、丟掉圓角、把每顆按鈕拉到宿主高度並把字形縮到 14 / 12 / 14px。只有 `flush` 會產生修飾類別——沒有 `--standard`。同一套退出紅色淡染也是宿主自帶標題列可用的標準修飾類：在 `HkIconButton` 上與共用的 `hk-window-close` 並列寫 `hk-window-close--exit`，即從本簇與標題列關閉鈕共讀的同一對 `--hk-window-close-exit-*` 令牌取出紅底與白色字形。

根帶 `data-tauri-drag-region="false"`，那正是讓簇自己的點擊不被周圍字幕列吞成視窗拖曳的東西。

```hikari tsx
import { HkWindowControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };

export default () => (
  <div style={frame}>
    <span>Rendered only inside a desktop shell.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        WindowControls { variant: Some(WindowControlsVariant::Standard) }
        WindowControls { variant: Some(WindowControlsVariant::Flush), maximized: true }
        WindowControls { variant: None }
    }
}
```

這是本頁唯一沒有可見 Rust 雙胞胎的卡片，而理由是事實而不是疏漏：**Vue 元件無法在瀏覽器分頁裡渲染。** 它的渲染閘門是 `isApplePlatform()` → `resolveWindowApi()` → variant 檢查，而在普通頁面裡 `resolveWindowApi()` 什麼都不回傳，所以 TSX 範例會掛載 `null`。Rust 鏡像沒有這種探測——它渲染宿主所描述的東西——所以它的卡片展示全部三種情形：standard、最大化的 flush 簇，以及明確的 `variant: None`，那什麼都不畫（框架裡空的第三個槽）。

那個不對稱是本頁最重要的一件事：**Vue 元件是外殼整合，Rust 元件是外殼狀態的渲染。** 在瀏覽器裡預覽頁面的宿主從 Vue 得到沒有控制項，而從 Rust 得到完整簇。

## 最大化狀態與接線

`maximized` 是兩個實作採取相反路線的地方。Vue 擁有它：本機 `ref` 由 `watchMaximizedState(win, …)` 餵入——那是共享執行期輔助項，讀外殼一次、每次 resize 事件重讀，並只在外殼永不發布事件時回落到有界輪詢。那個 watcher 是唯一的讀取路徑，而 `toggleMaximize` 在呼叫後重讀 `isMaximized()`，所以即使外殼發出過期 resize，字形也永不說謊。鏡像把 `maximized` 當 prop 接收並經由 `on_minimize` / `on_toggle_maximize` / `on_close` 回報三個意圖，因為 tairitsu 沒有視窗 API，也沒有 signal 狀態。

```hikari tsx
import { HkWindowControls } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkWindowControls variant="flush" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        WindowControls {
            variant: Some(WindowControlsVariant::Standard),
            on_minimize: Some(event_handler(|_event: MouseEvent| {})),
            on_toggle_maximize: Some(event_handler(|_event: MouseEvent| {})),
        }
        WindowControls {
            variant: Some(WindowControlsVariant::Standard),
            on_close: Some(event_handler(|_event: MouseEvent| {})),
        }
    }
}
```

把兩個 Rust 簇當成停用推導規則的可視化來讀（藉渲染它們驗證過：捕捉到的標記在第一簇正好關閉按鈕上、第二簇的最小化加最大化上，帶 `disabled=""`）。**[D]** 鏡像停用回呼是 `None` 的按鈕——第一簇有活的最小化與活的最大化，以及一個**`disabled` 的關閉**；第二簇有活的關閉與停用的最小化加最大化。那是鏡像唯一一個行為添加，它存在是因為 Vue 自己的原始碼說被拒的外殼呼叫「must never look like a working button」：沒有接線的字形保住形狀但不得讀成活的。Vue 反之永遠宣告三個活的處理器並在 `ignore(pending)` 裡吞掉拒絕——被拒的外殼呼叫讓按鈕保持啟用與它本來有的字形。

完全接好線的簇在兩者之間逐位元相同：三個回呼都在時鏡像完全不發出 `disabled` 屬性，而字形尺寸、`aria-label` 與類別對是同樣的 Lucide 標記。

上面的 TSX 卡片是最短的誠實形式——一個 flush 簇，在它會渲染進去的某個外殼裡。

## 差異

- **[D] 停用推導**（上面）是唯一行為差異。
- **[D] 標籤從 i18n 讀。** Vue 硬寫英文字面量 `Minimize` / `Maximize` / `Restore` / `Close`；鏡像以同樣英文作回落解析 `components.hk.windowControls.{minimize,maximize,restore,close}`，所以英文 DOM 相同，而帶那四個 key 的 bundle 會本地化這個簇。
- **[D] `class`** 由鏡像接在最後；Vue 自己合併穿透類別。
- 三個宿主事實——Apple 平台、無效 variant、沒有外殼——在鏡像裡收合成一個 prop：`variant: Option<WindowControlsVariant>`，其中 `None` 回傳空節點。macOS 上（作業系統擁有紅綠燈）與任何無外殼預覽裡請傳 `None`。
- 鏡像暴露宿主可能想鏡像的純決定函式：`window_controls_button_disabled`、`window_controls_label`、`window_controls_buttons` 與 `window_controls_root_classes`。Vue 一側把同樣的知識留在渲染函式裡，除了 `isApplePlatform()`，那是匯出的。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `variant` | `String as PropType<WindowControlsVariant>` | — | ✓ |

### Rust

**屬性** — `WindowControls`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `variant` | `Option<WindowControlsVariant>` | `None` | REQUIRED — no default. |
| `maximized` | `bool` | `false` | Controlled maximized state (Vue: the local ref fed by `isMaximized` / `onResized`). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `on_minimize` | `Option<EventHandler<MouseEvent>>` | `None` | Minimize intent (Vue: `win.minimize()`). |
| `on_toggle_maximize` | `Option<EventHandler<MouseEvent>>` | `None` | Maximize/restore intent (Vue: `win.toggleMaximize()` + an `isMaximized` re-read, which the host performs to keep `maximized` truthful). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Close intent (Vue: `win.close()`). |

<!-- api:end -->

## 無障礙

- 每個控制項是帶 `aria-label` 的 `<button type="button">`——「Minimize」、「Maximize」/「Restore」、「Close」——而裡面的字形是 `aria-hidden="true"`，所以名稱就是標籤，也只有標籤。有語言 bundle 的執行期裡，鏡像的名稱是那個 bundle 的翻譯，不是英文。
- 中間按鈕的名稱隨受控狀態改變：最大化視窗播報「Restore」而不是「Maximize」。兩個實作都把那個釘在同一個 prop 上，所以忘記翻 `maximized` 的宿主也讓標籤錯——標籤是 prop 所說的誠實回報。
- 一個 `disabled` 控制項（鏡像的推導狀態）被 Tab 順序跳過並被播報為不可用的 `button`；它保住名稱，所以螢幕閱讀器使用者聽到關閉存在但不可用，而不是什麼都找不到。
- 沒有字形暴露：這個簇對無障礙樹貢獻三個名稱，別的沒有。根上沒有群組角色也沒有 `aria-label`，所以三顆按鈕不被作為一組播報——是周圍字幕列的 context 讓它們讀成視窗外觀。
- 焦點順序依渲染順序由左至右（最小化、最大化／還原、關閉），那讓關閉在最後——作業系統慣例。元件不加漫遊 tabindex，也不加鍵盤陷阱。
- 根帶 `data-tauri-drag-region="false"`，所以按鈕上的任何按壓都是按壓，永不是視窗拖曳；那對觸控與點在框架最邊緣的使用者要緊。

## 相關元件

- [TitleBar](./title-bar.md) —— 自己畫三顆按鈕與標題的字幕列，當宿主還沒有字幕列時。
