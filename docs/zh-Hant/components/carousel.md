---
title: 輪播（舊版）
icon: gallery-horizontal
component:
  layer: layer3
  group: canvas-visualization
  order: 250
  rust: Carousel
---

# Carousel 輪播（舊版）

`Carousel` 是 Rust crate 的圖片／內容滑動器：一條水平滾動、由你傳入的子節點組成的軌道，一對箭頭按鈕，圓點或一條線的指示器，以及選填的自動播放計時器與暫停開關。它是這個 crate 唯一的幻燈片元件。

本頁記載的是一個**舊版遷移表面**。`Carousel` 在元件頁存在之前就落腳在 Rust crate 裡，而且**沒有 Vue 對應件**——`packages/vue/src` 沒有 `HkCarousel`，所以 Vue barrel 裡沒有任何東西匯出它。記載這個元件，是為了讓 Rust 宿主能繼續使用它，也為了讓替代品有一個明確的契約可以遷移；請把它的形狀當成已凍結，而不是新幻燈片的既定樣式。

- 投影片模型是「軌道的子節點，一個子節點一張投影片」：`total` 是片段裡子節點的數量，而一個不是元素的子節點（文字節點、巢狀片段）會把計數弄壞。這讓它不適合當資料驅動畫廊的基礎——手上有圖片陣列的宿主，最好自己渲染這條條帶。
- 必須撐過緩慢或壞掉載入的單一靜態圖片是 [ImagePreview](./image-preview.md)；在頁面上全螢幕開啟的單一靜態圖片是 [ImageLightbox](./image-lightbox.md)。在泳道裡排開的卡片條是 [Kanban](./kanban.md)。
- 同一個舊版媒體家族的音訊與視訊兩半是 [AudioPlayer (legacy)](./audio-player.md) 與 [VideoPlayer (legacy)](./video-player.md)。

## 匯入

```rust
use hikari_components::*;          // Carousel, CarouselIndicatorPosition, CarouselIndicatorType
use hikari_components::prelude::*; // CarouselProps, rsx!, VNode
```

`Carousel` 是普通函式 `Carousel(CarouselProps { … })`；在 `rsx!` 裡元素形式是 `Carousel { … }`。它的子節點就是投影片——預設插槽——所以你傳的子節點數量*就是*投影片數量。

## 投影片與軌道

根是 `div.hk-carousel`（relative、`overflow: hidden`、小圓角、容器背景）；在它裡面，`div.hk-carousel-track` 是一個 flex 列，行內樣式為 `-100% × currentIndex` 的 `translateX`。因此軌道的每個子節點都有一張投影片寬——**前提是子節點自己填滿軌道**——元件不對投影片設定寬度，那正是把天真的 `<div>` 清單從一排卡片變成一堆滿寬區塊的陷阱。請給每個子節點明確寬度或 `flex: 0 0 100%`。

```hikari rust
rsx! {
    div { style: "max-width:360px",
        Carousel {
            autoplay: 0,
            show_pause: false,
            div { style: "height:140px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Slide one" }
            div { style: "height:140px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Slide two" }
            div { style: "height:140px;background:#0d1117;color:#c9d1d9;display:grid;place-items:center", "Slide three" }
        }
    }
}
```

`autoplay: 0` 時計時器永不上膛，所以暫停按鈕也不會渲染（`show_pause && autoplay > 0 && total > 1`）。

## 箭頭、指示器與暫停開關

`show_arrows`（預設 `true`）渲染兩顆絕對定位的圓形按鈕 `‹` 與 `›`，寬 40px，從兩側各內縮 16px 並垂直置中。投影片至多一張時兩顆都是 `disabled`。`indicator_type` 選 `Dots`（置中的 8px 圓點列，離底部 16px）、`Line`（4px 滿寬條）或 `Hidden`；`indicator_position` 提名 `Bottom` / `Top` / `Left` / `Right`，但實際上只有底部與頂部到達樣式表——左與右會把指示器收合成隱藏，因為指示器類別就是圓點列或底部線，而位置開關對垂直情況沒有 CSS。

圓點是真的 button 元素，帶 `aria-label="Slide {n}"`，投影片至多一張時 `disabled`，而作用中的那個得到 `hk-carousel-dot-active`。每個圓點的按壓直接寫入索引。

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:360px",
        Carousel {
            autoplay: 0,
            show_pause: false,
            indicator_type: CarouselIndicatorType::Dots,
            div { style: "height:120px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Dots" }
            div { style: "height:120px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
        Carousel {
            autoplay: 0,
            show_pause: false,
            show_arrows: false,
            indicator_type: CarouselIndicatorType::Line,
            div { style: "height:120px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Line, no arrows" }
            div { style: "height:120px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
    }
}
```

## 自動播放、`infinite` 與 `initial_paused`

`autoplay` 是**毫秒間隔**（預設 `5000`；`0` 停用它）。計時器是經由 `use_effect` 重新上膛的一次性 `set_timeout`：每次 tick 在 `autoplay` 毫秒後觸發，而效果只在間隔、暫停旗標或投影片數量變更時重跑——索引變更時它**不會**重跑，所以計時器只上膛一次，它推進的是那一刻索引所在的投影片。

`infinite` 決定結尾發生什麼：有 `infinite` 時下一個索引繞回，沒有時移動停在最後一張投影片——但計時器仍持續重新上膛，所以自動播放、非無限的輪播抵達終點之後，會永遠佔著時鐘。非循環的畫廊請設 `autoplay: 0`。

`initial_paused` 種下暫停旗標；暫停按鈕（只在 `show_pause && autoplay > 0 && total > 1` 時顯示）切換它，並在播放與暫停字形之間交換，`aria-label` 為「Play」/「Pause」。

```hikari rust
rsx! {
    div { style: "max-width:360px",
        Carousel {
            autoplay: 4000,
            infinite: true,
            initial_paused: true,
            indicator_type: CarouselIndicatorType::Line,
            div { style: "height:130px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Paused at start" }
            div { style: "height:130px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
    }
}
```

快照顯示暫停狀態：暫停按鈕帶播放字形與「Play」標籤。快照從不執行計時器，所以不論間隔怎麼說，它停在第幾張就是第一張。

## 原始碼備註：遷移時不能繼承的事

- **投影片沒有寬度。** 軌道是你子節點的 flex 列，而元件沒有給它們任何一個投影片寬度；沒有填滿軌道的子節點會與 `translateX` 的數學脫節。這是「自己建畫廊而不是包一個」最大的理由。
- **`indicator_position` 部分無作用。** `Top` 與 `Bottom` 都對映到同一組圓點列類別，而 `Left` / `Right` 把指示器收合成 `hk-carousel-indicators-hidden`，因為樣式表沒有垂直指示器規則。
- **這裡沒有 `show_slider` 那類額外項**——但等價的缺口存在：輪播上沒有 `class` 或 `style` prop，所以宿主沒有祖先選擇器就無法為根設定尺寸或主題。
- **計時器不管終點都會重新上膛。** 沒有 `infinite` 時，索引在最後一張停止前進，而逾時仍持續被排入。

<!-- api:start -->
## API

### Rust

**屬性** — `Carousel`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `autoplay` | `u64` | `5000` | — |
| `show_arrows` | `bool` | `true` | — |
| `indicator_position` | `CarouselIndicatorPosition` | `CarouselIndicatorPosition::Bottom` | — |
| `indicator_type` | `CarouselIndicatorType` | `CarouselIndicatorType::Dots` | — |
| `show_pause` | `bool` | `true` | — |
| `infinite` | `bool` | `false` | — |
| `initial_paused` | `bool` | `false` | — |

<!-- api:end -->

## 無障礙

- 箭頭只帶字形（`‹` / `›`），沒有 `aria-label`，所以螢幕閱讀器會把它們播報成兩次「button」。圓點倒是有名稱（「Slide 1」、「Slide 2」），這就是圓點列成為較好用控制項的原因。
- 沒有 `role="region"`、沒有 `aria-roledescription="carousel"`、沒有即時區域：換投影片什麼都不播報，而沒在看著這條條帶的使用者不會知道它移動了。
- 自動播放是動態與內容變更的來源，既不尊重 reduced-motion 偏好，也不在懸停或聚焦時自動暫停。在宿主接上自己的暫停之前，傳 `initial_paused: true`（或 `autoplay: 0`）是唯一安全的預設。
- 每一張投影片就是你渲染的東西：若是圖片，請給它真正的 alt 文字；輪播不會加。
- 投影片內容不論是否在畫面上都在 DOM 裡（軌道是被平移的，不是被過濾的），所以螢幕閱讀器會讀每一張投影片，Tab 順序也會走過全部。

## 相關元件

- [ImagePreview](./image-preview.md) —— 帶載入、錯誤與重試狀態的單圖方塊，用於一張圖片而不是一條條帶。
