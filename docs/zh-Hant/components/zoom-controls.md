---
title: 縮放控制（舊件）
icon: maximize-2
component:
  layer: layer3
  group: media-viewer
  order: 190
  rust: ZoomControls
---

# ZoomControls 縮放控制（舊件）

`ZoomControls` 是 Rust crate 較舊的縮放簇：縮小按鈕、選填的百分比讀數、放大按鈕與重設按鈕，排在一條行內列上。與當前的 [ZoomToolbar](./zoom-toolbar.md) 不同，它**自己**持有縮放級別，在由 `zoom` prop 種下的 signal 裡。

本頁記載一個**舊版遷移表面**。`ZoomControls` 在元件頁存在之前落腳在 Rust crate 裡，而它**沒有 Vue 雙胞胎**——`packages/vue/src` 不附 `HkZoomControls`，所以 Vue barrel 裡沒有東西匯出它。記載這個元件是為了讓 Rust 宿主繼續用它，也讓替代品看起來是刻意的；新表面應該用 [ZoomToolbar](./zoom-toolbar.md)，那是標準 Vue 元件的一對一鏡像，並使用當前的 token 家族與類別名。

- 兩者**不是**同一元件換皮。`ZoomToolbar` 無狀態：每個意圖都是事件而宿主擁有攝影機。`ZoomControls` 有狀態：它改動自己的 `use_signal`、自己夾限結果、並經由 `on_zoom_change` 回報新級別。掛載 `ZoomControls` 與也擁有攝影機的檢視器，你會得到兩個相爭的真相來源。
- token 家族也不同。這個元件的樣式表用 `--hi-*`（`--hi-color-bg-elevated`、`--hi-text-secondary`、`--hi-surface`）寫，而工具列鏡像 Vue 樣式表的 `--color-*` / `--space-*` 家族。只為一個家族上主題的宿主，會讓其中一個沒有樣式。
- 自帶攝影機的平移縮放表面是 [ImagePreview](./image-preview.md) 或 [NodeCanvas](./node-canvas.md)。

## 匯入

```rust
use hikari_components::*;          // ZoomControls
use hikari_components::prelude::*; // ZoomControlsProps, rsx!, VNode
```

`ZoomControls` 是普通函式 `ZoomControls(ZoomControlsProps { … })`；在 `rsx!` 裡元素形式是 `ZoomControls { … }`，而每個 prop 都可以省略。

## 級別、步進與夾限

`zoom` 是**整數百分比**（`100` 是靜止級別，也是預設）。`step`（`25`）在放大時加上、縮小時減去，而結果被夾限：放大取 `min(max_zoom)`，縮小取 `saturating_sub(step)` 後 `max(min_zoom)`，所以兩個方向都對下溢安全。`min_zoom` 預設 `25`、`max_zoom` 預設 `400`。

按鈕的停用狀態由**當前 signal 值**推導，不是由 prop：`can_zoom_in` 是 `zoom.get() < max_zoom` 而 `can_zoom_out` 是 `zoom.get() > min_zoom`。重設按鈕永不停用——它永遠渲染，而按它不論帶都寫 `100`，所以把 `min_zoom` 設在 `100` 以上的宿主，得到一個落在它自己地板之下的重設。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {}
        ZoomControls { zoom: 400, max_zoom: 400 }
        ZoomControls { zoom: 25, min_zoom: 25 }
    }
}
```

第一簇在 100% 而兩個步進按鈕都活著。第二簇釘在 `max_zoom` 天花板，所以它的放大按鈕渲染成停用。第三簇在地板並停用縮小。停用狀態既是 `disabled` 屬性也是 `hk-zoom-controls-button-disabled` 類別。

## 讀數與滑桿旗標

`show_percentage`（`true`）渲染 `div.hk-zoom-controls-percentage`，以裸整數加 `%` 顯示當前值。它是表格數字、置中，並給 50px 最小寬度，好讓數字改變時簇不抖動。

`show_slider`**有宣告但不渲染**。樣式表帶 `.hk-zoom-controls-slider` 規則而 `ZoomControlsProps` 暴露旗標，但渲染函式完全不發出滑桿元素，所以設成 `true` 在 DOM 裡什麼都不改。請把它當死重：想要滑桿的宿主在簇旁自己畫一個。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls { zoom: 150, show_percentage: false }
        ZoomControls { zoom: 150 }
        ZoomControls { zoom: 175, step: 25, min_zoom: 50, max_zoom: 200 }
    }
}
```

## 回報變更與 `class`

`on_zoom_change` 是 `Option<EventHandler<u32>>`，在 signal 寫入**之後**以夾限後的新值觸發。三個處理器都呼叫它，那才讓宿主能把級別鏡像進自己的模型。元件仍保有自己的副本——prop 是種子，不是受控值——所以寫回 `zoom` 的宿主應該預期內部 signal 會勝出，直到元件重新掛載。

`class` 在 `hk-zoom-controls` 之後接在容器的類別清單上。沒有 `style` prop。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {
            zoom: 100,
            class: "host-zoom-cluster".to_string(),
            step: 10,
            min_zoom: 50,
            max_zoom: 150,
        }
    }
}
```

## 原始碼備註：遷移不得繼承什麼

- **沒有寫回路徑的種子 prop。** `zoom` 種下 `use_signal` 一次；prop 改變時沒有東西重新同步它。擁有攝影機的宿主無法讓這個元件跟隨它——那是替代品被寫成無狀態的結構原因。
- **重設忽略帶。** `handle_reset` 無條件寫 `100`，即使 `min_zoom > 100` 或 `max_zoom < 100`，所以重設可能落在兩個步進按鈕所強制的範圍之外。
- **`show_slider` 什麼都不做**，如上面所述。

這些都不是新程式碼該繞過的缺陷；它們是偏好 [ZoomToolbar](./zoom-toolbar.md) 的理由。

<!-- api:start -->
## API

### Rust

**屬性** — `ZoomControls`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `zoom` | `u32` | `100` | — |
| `min_zoom` | `u32` | `25` | — |
| `max_zoom` | `u32` | `400` | — |
| `step` | `u32` | `25` | — |
| `show_percentage` | `bool` | `true` | — |
| `show_slider` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `on_zoom_change` | `Option<EventHandler<u32>>` | `None` | — |

<!-- api:end -->

## 無障礙

- 三顆按鈕是原生按鈕元素。縮小與放大按鈕**沒有無障礙名稱**——它們只含圖示，而重設按鈕上唯一的文字是它的 `title="Reset to 100%"`，那是瀏覽器當回落名稱用的。螢幕閱讀器使用者聽到「button, button, Reset to 100%」，所以請在簇的包裝上放 `aria-label`，或自己用帶標籤的控制項包住每顆按鈕。
- 圖示是 18px 的 `Icon { icon: MdiIcon::Minus | MagnifyPlus | Magnify }`。它們沒有標 `aria-hidden`，所以螢幕閱讀器可能停在那個行內 SVG 上；圖示集不附自己的標題文字。
- 讀數默默改變。沒有 `role="status"` 也沒有即時區域，所以按兩次放大的鍵盤使用者什麼都聽不到——新級別只是可見。
- `disabled` 是原生的，所以限值把按鈕移出 Tab 順序而不是就地變灰。

## 相關元件

- [ZoomToolbar](./zoom-toolbar.md) —— 標準 Vue 簇的無狀態鏡像；新表面上這個元件的替代品。
