---
title: 縮放控制項
icon: maximize-2
component:
  layer: layer3
  group: media-viewer
  order: 190
  vue: HkZoomControls
  rust: ZoomControls
---

# ZoomControls

`HkZoomControls`（Vue）與 `ZoomControls`（Rust）是跨 crate 邊界的同一個元件：老一輩的縮放簇——一個縮小按鈕、一個可選的百分比讀數、一個放大按鈕和一個重置按鈕，排在一行內聯行上。不像現在的 [ZoomToolbar](./zoom-toolbar.md)，它自己**持有**縮放級別，從 `zoom` prop 播種一次。它是一面舊件對齊的鏡子：存在是為了讓 Rust 頁面與 Vue 頁面能畫出同一個簇，而不是為了讓新表面選它。

- 兩者**不是**換了層皮的同一個元件。`ZoomToolbar` 無狀態：每個意圖都是一個事件，相機歸宿主管。`ZoomControls` 有狀態：它變更自己的信號、自己鉗制結果，並通過 `on_zoom_change` / `onZoomChange` 匯報新級別。同時掛載 `ZoomControls` 和一個也持有相機的查看器，你會得到兩個互相競爭的真相源。
- 令牌族也不同。這個簇的樣式表寫的是 `--hi-*`（`--hi-color-bg-elevated`、`--hi-text-secondary`、`--hi-surface`），而工具欄鏡像 Vue 樣式表的 `--color-*` / `--space-*` 族。只主題化其中一族的宿主會讓另一個失去樣式。
- 自帶相機的平移縮放表面是 [ImagePreview](./image-preview.md) 或 [NodeCanvas](./node-canvas.md)。

## 導入

```tsx
import { HkZoomControls } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ZoomControls
use hikari_components::prelude::*; // ZoomControlsProps, rsx!, VNode
```

兩半接收同樣八字段的表面；Vue 形態拼作 `zoom`、`minZoom`、`maxZoom`、`step`、`showPercentage`、`showSlider`、`class` 與 `onZoomChange`，而且每個 prop 都有預設值，宿主可以全部省略。

## 級別、步長與鉗制

`zoom` 是**整數百分比**（`100` 是靜息級別，也是預設值）。`step`（`25`）在放大時加上、縮小時減去，結果被鉗制：放大取 `max_zoom` 上限，縮小以 `min_zoom` 託底，兩個方向都留在帶內。`min_zoom` 預設 `25`，`max_zoom` 預設 `400`。

按鈕的禁用態從**當前信號值**推導，而不是從 prop：級別低於 `max_zoom` 時放大可用，高於 `min_zoom` 時縮小可用——所以播種在自己帶外的簇仍然渲染出正確的禁用半邊。重置按鈕永不禁用——它總是渲染，按下就把 `100` 寫進去，不管帶是什麼，所以把 `min_zoom` 設到 `100` 以上的宿主會得到一個落到自己託底之下的重置。

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls />
    <HkZoomControls zoom={400} maxZoom={400} />
    <HkZoomControls zoom={25} minZoom={25} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {}
        ZoomControls { zoom: 400, max_zoom: 400 }
        ZoomControls { zoom: 25, min_zoom: 25 }
    }
}
```

第一簇停在 100%，兩個步進按鈕都可用。第二簇釘在 `max_zoom` 上限，所以它的放大按鈕渲染為禁用。第三簇在託底，禁用了縮小。禁用態既是 `disabled` 屬性也是 `hk-zoom-controls-button-disabled` 類。

## 讀數與滑杆標誌

`show_percentage`（`true`）渲染 `div.hk-zoom-controls-percentage`，內容是當前值加一個裸整數和一個 `%`。它是表格數字、居中、帶 50px 最小寬度，讓簇不隨位數變化而抖動。

`show_slider` 在兩半都是**聲明了但不渲染**。樣式錶帶著一條 `.hk-zoom-controls-slider` 規則，prop 表面暴露這個標誌，但渲染函數根本不發出滑杆元素，所以把它設成 `true` 不會改變 DOM 的任何東西。把它當死重：想要滑杆的宿主在簇旁邊自己畫一個。

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls zoom={150} showPercentage={false} />
    <HkZoomControls zoom={150} />
    <HkZoomControls zoom={175} step={25} minZoom={50} maxZoom={200} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls { zoom: 150, show_percentage: false }
        ZoomControls { zoom: 150 }
        ZoomControls { zoom: 175, step: 25, min_zoom: 50, max_zoom: 200 }
    }
}
```

## 匯報變化與 `class`

`on_zoom_change` 在 Rust 是 `Option<EventHandler<u32>>`，Vue 是 `onZoomChange`，它在內部值寫入**之後**觸發，帶著鉗制後的新值。三個處理器都會呼叫它，宿主由此把級別鏡像進自己的模型。元件仍然保留自己的副本——prop 是種子，不是受控值——所以把值回寫進 `zoom` 的宿主應當預期內部信號獲勝，直到元件重掛。

一處本地化分岔：重置按鈕的工具提示在 Vue 讀目錄鍵 `hikari::zoomControls.reset`，跟隨頁面語言；Rust 寫文字量 `title="Reset to 100%"`。`class` 追加到容器的類列表裡、排在 `hk-zoom-controls` 之後（Vue 半邊遇到空字符串會直接不追加，Rust 半邊連尾隨空格一起追加，但兩者都看不出差別）。沒有 `style` prop。

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls
      zoom={100}
      class="host-zoom-cluster"
      step={10}
      minZoom={50}
      maxZoom={150}
    />
  </div>
);
```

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

## 源碼註記：遷移不得繼承什麼

- **沒有回寫路徑的種子 prop。** `zoom` 只播種一次內部信號；prop 變化時沒有任何再同步。擁有相機的宿主無法讓這個元件跟隨它——這正是替代品寫成無狀態的結構性理由。
- **重置無視帶。** 重置處理器無條件寫 `100`，即便 `min_zoom > 100` 或 `max_zoom < 100`，所以重置可能落到兩個步進按鈕所執行的帶之外。
- **`show_slider` 什麼都不做**，如上所述。

這些都不是新程式碼裡要繞的坑；它們正是選 [ZoomToolbar](./zoom-toolbar.md) 的理由。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `zoom` | `Number` | `100` | — |
| `minZoom` | `Number` | `25` | — |
| `maxZoom` | `Number` | `400` | — |
| `step` | `Number` | `25` | — |
| `showPercentage` | `Boolean` | `true` | — |
| `showSlider` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `onZoomChange` | `Function as PropType<(zoom: number) => void>` | `undefined` | — |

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

- 三個按鈕都是原生 button 元素。縮小與放大按鈕**沒有可訪問名稱**——它們只含一個圖標，重置按鈕上唯一的文本是 `title="Reset to 100%"`（Vue 是目錄鍵，Rust 是文字量），瀏覽器拿它當後備名稱。螢幕閱讀器用戶聽到的是「按鈕、按鈕、Reset to 100%」，所以把 `aria-label` 放到簇的包裝上，或者用你自己的帶標籤控件包住每個按鈕。
- 圖標是 18px 的記號——減號、放大加號和一個放大鏡，Rust 用 crate 的 MDI 集，Vue 用 lucide。它們沒有標 `aria-hidden`，螢幕閱讀器可能停在內聯 SVG 上；圖標集自己也不加標題文本。
- 讀數靜默變化。沒有 `role="status"` 也沒有 live region，連按兩次放大的鍵盤用戶什麼也聽不到——新級別只可見。
- `disabled` 是原生的，所以到達限制會把按鈕移出 Tab 序，而不是原地變灰。

## 相關元件

- [ZoomToolbar](./zoom-toolbar.md) — 典範 Vue 簇的無狀態鏡像；新表面上取代這個元件的選擇。
