---
title: 畫布（舊件）
icon: brush
component:
  layer: layer3
  group: canvas-visualization
  order: 240
  rust: Canvas
---

# Canvas 畫布（舊件）

`Canvas` 是 Rust crate 最薄的包裝：一個帶 `width` 與 `height` 屬性、選填 class 與 style 的單一 canvas 元素。它什麼都不畫、不擁有 context、也不跑迴圈——它就是宿主可以在上面呼叫 `getContext("2d")` 的一個盒子。

本頁記載的是一個**舊版遷移表面**。`Canvas` 在元件頁存在之前就落腳在 Rust crate 裡，而且**沒有 Vue 對應件**——`packages/vue/src` 沒有 `HkCanvas`，所以 Vue barrel 裡沒有任何東西匯出它。記載它是為了讓 Rust 宿主能繼續使用；需要內容之上帶攝影機的新表面應該去找 [NodeCanvas](./node-canvas.md)，它的 `canvas.hk-node-canvas-canvas` 層是同一個想法，只是攝影機、邊層與覆蓋層都已經接好。

- 檔名承諾的比它交付的多：`basic/canvas.rs` 的標題是「Canvas component with requestAnimationFrame integration」，而 props 與渲染都沒有在任何地方提到 `requestAnimationFrame`。沒有幀回呼、沒有模式開關、沒有尺寸觀察器——就只有那個元素。
- 檔案*確實*定義卻從未使用的，是一個 `CanvasMode` 列舉（`Once` / `Loop`，預設 `Once`）。沒有 prop 帶它，也沒有程式路徑讀它，所以它是一個對渲染樹毫無影響的匯出型別。
- 若目標是一個渲染器能量測、宿主能乾淨丟棄的滿版掛載，那是 [BlankCanvas](./blank-canvas.md)；若是內容之上的攝影機，那是 [NodeCanvas](./node-canvas.md)。

## 匯入

```rust
use hikari_components::*;          // Canvas
use hikari_components::prelude::*; // rsx!, VNode
```

`Canvas` 在 crate 的元件中不尋常：它**行內**宣告參數，而不是經由 props 結構，所以沒有 `CanvasProps` 可匯入，而 `#[props(default)]` 標記才是給 `class` 與 `style` 空字串預設值的東西。在 `rsx!` 裡它與其他元素一樣被呼叫——`Canvas { width: 320, height: 180 }`——`width` 與 `height` 必填，`class` / `style` 選填。

## 元素與它兩個必填尺寸

`width` 與 `height` 是 `u32`，被寫成 canvas 的 `width` / `height` **屬性**——以裝置像素計的繪製緩衝尺寸，不是 CSS 盒。沒有給 CSS 尺寸的 prop，所以在 640px 寬容器裡、以 320×180 屬性渲染的 canvas，會以它的屬性尺寸顯示（樣式表只設定 `display: block`、一點點圓角與透明背景）。想讓兩個尺寸不同的宿主，請把它們寫進 `style`，並把屬性設成它實際會繪製的緩衝解析度。

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start",
        Canvas {
            width: Some(160),
            height: Some(100),
            style: "background:#101418;border:1px solid #30363d".to_string(),
        }
        Canvas {
            width: Some(240),
            height: Some(140),
            style: "background:#161b22;border:1px solid #30363d".to_string(),
        }
    }
}
```

## `class`、`style` 與類別合併規則

`class` 不是單純接上去：若為空，元素得到字面的 `hk-canvas`；若不為空，兩者以空格連接（`hk-canvas host-canvas`）。這對 CSS 順序有關係——你的類別永遠在函式庫的**之後**，所以同特異度下你的規則勝出，不需要任何 `!important`。

`style` 非空時原樣寫到元素上，空時省略，宿主就是這樣加上背景、邊框或明確的 CSS 尺寸。樣式表自己的規則只貢獻 `display: block`、`border-radius: var(--radius-sm, 4px)` 與 `background-color: transparent`。

```hikari rust
rsx! {
    Canvas {
        width: Some(200),
        height: Some(120),
        class: "host-canvas".to_string(),
        style: "width:100%;max-width:320px;background:#0d1117;border-radius:12px".to_string(),
    }
}
```

## 在有尺寸的容器裡，以及列印時

元素只從 `style` 取得它的盒子，所以宿主最常想要的兩件事——填滿卡片的 canvas，與固定繪製表面的 canvas——是兩種不同的 style。第一種設 `width:100%` 與一個 `height`（繪製緩衝不跟隨 CSS 盒，所以緩衝維持屬性尺寸，由瀏覽器縮放）；第二種兩個都設，讓屬性作為緩衝解析度。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        Canvas {
            width: Some(320),
            height: Some(160),
            style: "width:100%;background:#0d1117;border:1px solid #30363d;border-radius:8px".to_string(),
        }
        Canvas {
            width: Some(64),
            height: Some(64),
            class: "host-swatch".to_string(),
            style: "background:#1f6feb".to_string(),
        }
    }
}
```

第一個 canvas 會延伸到容器，而它的緩衝維持 320×160，所以在 320×160 繪製的宿主得到的是略微模糊的放大，而不是清晰重繪。第二個是單純的 64×64 色塊。兩種情況都不會在元件內觸發任何程式碼：沒有尺寸監聽器，所以尺寸變更時重新渲染是宿主的事。

## 為什麼它還在，以及該用什麼取代

- **沒有 context，沒有生命週期。** 元件從不呼叫 `getContext`、從不處理 `devicePixelRatio`、也從不對尺寸變更作反應。往裡面繪製的宿主擁有這一切——包括在元素的 CSS 尺寸變更時清空緩衝，因為繪製緩衝不跟隨 CSS 盒。
- **沒有無障礙可負擔性。** 裸 canvas 被播報成沒有名稱、沒有替代內容的圖片；沒有 `aria-label` prop，也沒有子節點可以放替代文字。
- **`CanvasMode` 是死的。** `Once` / `Loop` 的區別暗示一個這個元件沒有的幀迴圈；不要建在它上面。

超出「一個空的 canvas 元素」之外的任何東西，請偏好 [NodeCanvas](./node-canvas.md)（攝影機、邊、覆蓋層、小地圖與已記載的 LOD 模型，而 canvas 層已經定位好）或 [BlankCanvas](./blank-canvas.md)（帶就緒閘門的量測掛載，所以渲染器永遠不會對著 0 × 0 的盒子初始化）。

<!-- api:start -->
## API

### Rust

**屬性** — `Canvas`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `width` | `u32` | — | — |
| `height` | `u32` | — | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 無障礙

- 元素是裸 canvas：沒有角色、沒有無障礙名稱、沒有替代內容，所以螢幕閱讀器使用者被告知那裡有一個 canvas，別的沒有。元件不提供加名稱的方式——宿主必須包住它並為包裝命名。
- 裡面沒有任何東西可聚焦，也沒有鍵盤路徑，因為根本沒有互動模型。
- 畫進緩衝的任何資訊性圖形對輔助技術都是不可見的：文字替代是宿主的責任，放在包裝裡面或旁邊。
- 位圖 canvas 依賴解析度：屬性定義固有尺寸，所以在高 DPI 顯示器上，把容器拉伸會產生模糊的圖片，除非宿主自己以裝置像素尺寸渲染緩衝。

## 相關元件

- [NodeCanvas](./node-canvas.md) —— 帶 canvas 層、內容之上帶攝影機的表面，適合超出一個空元素之外的任何東西。
