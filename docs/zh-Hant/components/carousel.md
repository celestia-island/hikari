---
title: 輪播
icon: gallery-horizontal
component:
  layer: layer3
  group: canvas-visualization
  order: 250
  vue: HkCarousel
  rust: Carousel
---

# Carousel

`HkCarousel`（Vue）與 `Carousel`（Rust）是跨 crate 邊界的同一個元件：一個圖片/內容滑塊——一段水平平移的軌道，裝著你傳入的 children，一對圓形箭頭按鈕，指示點或指示線，以及帶暫停開關的自動播放計時器。它是 crate 裡唯一的幻燈片元件，而且是一面舊件對齊的鏡子：存在是為了讓 Rust 頁面與 Vue 頁面能畫出同一條軌道，而不是為了讓新表面選它。

- 幻燈片模型是「軌道的 children，一個 child 一張」：張數就是你傳入的 child 數，而元件不給幻燈片設任何寬度——不填滿軌道的 child 會破壞 `translateX` 的數學。這使它成為數據驅動畫廊的錯誤底座——手裡有一組圖片的宿主最好自己渲染這條軌道。
- 一張必須扛過慢加載或加載失敗的靜態圖是 [ImagePreview](./image-preview.md)；在頁面上全屏打開的單張靜態圖是 [ImageLightbox](./image-lightbox.md)。按泳道鋪開的一條卡片帶是 [Kanban](./kanban.md)。
- 同一舊件媒體族的音頻與視頻兩半是 [AudioPlayer (legacy)](./audio-player.md) 與 [VideoPlayer (legacy)](./video-player.md)。

## 導入

```tsx
import { HkCarousel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Carousel, CarouselIndicatorPosition, CarouselIndicatorType
use hikari_components::prelude::*; // CarouselProps, rsx!, VNode
```

兩半接收同樣八字段的表面。Rust 形態是 `Carousel(CarouselProps { … })`——在 `rsx!` 裡是元素形態 `Carousel { … }`——它的 children 就是幻燈片：預設槽，你傳入的 child 數量*就是*張數。Vue 形態把同樣幾個字段拼作 `autoplay`、`showArrows`、`indicatorPosition`、`indicatorType`、`showPause`、`infinite` 與 `initialPaused`，幻燈片放預設槽裡。

**[D]** 一處刻意的鏡像分岔：Rust 半邊數的是 `VNode::Fragment` 的 children，單個非 fragment 的 child（裸元素或文本節點）會數成零張；Vue 半邊數的是預設槽的 children——每個 child 都是一張，無論節點種類。給兩半餵元素列表，它們就一致。

## 幻燈片與軌道

根是 `div.hk-carousel`（relative、`overflow: hidden`、小圓角、容器背景）；其內 `div.hk-carousel-track` 是一行 flex，內聯樣式是 `-100% × currentIndex` 的 `translateX`。於是軌道的每個 child 都是一張幻燈片寬，**前提是 child 自己填滿軌道**——元件不給幻燈片設寬度，這正是把一串樸素的 `<div>` 變成一疊全寬塊而非一排卡片的陷阱。給每個 child 顯式寬度或 `flex: 0 0 100%`。

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "140px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={frame}>
    <HkCarousel autoplay={0} showPause={false}>
      <div style={{ ...slide, background: "#1d232c" }}>Slide one</div>
      <div style={{ ...slide, background: "#161b22" }}>Slide two</div>
      <div style={{ ...slide, background: "#0d1117" }}>Slide three</div>
    </HkCarousel>
  </div>
);
```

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

設 `autoplay: 0` 後計時器永不武裝，暫停按鈕也不渲染（`show_pause && autoplay > 0 && total > 1`）。

## 箭頭、指示器與暫停開關

`show_arrows`（預設 `true`）渲染兩個絕對定位的圓形按鈕，`‹` 與 `›`，40px 見方，距兩側 16px、垂直居中。至多一張幻燈片時兩者都 `disabled`。`indicator_type` 選 `Dots`（底部上方 16px 處的一排居中 8px 按鈕）、`Line`（4px 全寬橫條——它裡面仍裝著那排點，因為條帶容器只建一次、點被鋪進其中，兩半皆然）或 `Hidden`；`indicator_position` 提名 `Bottom` / `Top` / `Left` / `Right`，但只有 bottom 與 top 真正到達樣式表——left 與 right 把條帶摺疊成 `hk-carousel-indicators-hidden`，因為指示器類就是點排或底線，位置開關沒有豎排情形的 CSS。

點是真實的 button 元素，帶 `aria-label="Slide {n}"`，至多一張幻燈片時 `disabled`，激活的一枚帶 `hk-carousel-dot-active`。每枚點的按壓直接寫索引。一處本地化分岔：Vue 半邊從目錄讀條帶文案（`hikari::carousel.slideLabel`、`hikari::carousel.play`、`hikari::carousel.pause`），名字跟隨頁面語言；Rust 半邊寫英文文字量。箭頭字形是裸的 `‹` / `›` 文本，兩半都沒有可訪問名稱。

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "120px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={column}>
    <HkCarousel autoplay={0} showPause={false}>
      <div style={{ ...slide, background: "#1d232c" }}>Dots</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
    <HkCarousel autoplay={0} showPause={false} showArrows={false} indicatorType="line">
      <div style={{ ...slide, background: "#1d232c" }}>Line, no arrows</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
  </div>
);
```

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

`autoplay` 是**毫秒區間**（預設 `5000`；`0` 會連計時器帶暫停按鈕一起禁掉）。計時器在兩半都是**一次性**的：每次武裝在 `autoplay` 毫秒後觸發、前進**一張**、然後絕不自行重新武裝——一次暫停/恢復循環會把它再武裝一次。Rust 側武裝它的 effect 只自動追蹤暫停標誌（區間與張數在那邊是被捕獲的副本）；Vue 鏡像三者都監聽，所以區間或張數變化也會讓它重新武裝——兩半之間一條成文的差異。暫停**不會**取消已武裝的觸發：Rust effect 沒有清理（timeout handle 被棄置），暫停前武裝的觸發仍會在暫停後落地、多前進一張，然後輪播歸於安靜。Vue 鏡像有意保留這個 quirk；它其餘的重新武裝點（新區間、新張數、恢復）會先丟掉殘留的計時器，所以在飛的觸發永遠至多一個。

`infinite` 決定觸發到盡頭時怎麼辦：帶 `infinite` 下一索引會迴繞，不帶則停在最後一張——但已武裝的那次觸發照常發生，反覆重新武裝也只是多幾次空操作。不循環的畫廊請設 `autoplay: 0`。箭頭按鈕在兩半都無論 `infinite` 與否、兩端都迴繞。

`initial_paused` 播種暫停標誌；暫停按鈕（只在 `show_pause && autoplay > 0 && total > 1` 時出現）切換它，並在播放與暫停字形之間交換，帶 `aria-label` "Play" / "Pause"（Vue 是上述目錄鍵，Rust 是文字量）。

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "130px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={frame}>
    <HkCarousel autoplay={4000} infinite initialPaused indicatorType="line">
      <div style={{ ...slide, background: "#1d232c" }}>Paused at start</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
  </div>
);
```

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

快照展示的是暫停態：暫停按鈕帶播放字形與 "Play" 標籤。快照從不運行計時器，所以無論區間是多少，它停在第一張上。

## 源碼註記：遷移不得繼承什麼

- **幻燈片沒有寬度。** 軌道是你 children 的一行 flex，元件不給他們任何一張指定寬度；不填滿軌道的 child 會漂離 `translateX` 的數學。這是「自建畫廊而非包一層」的頭號理由。
- **`indicator_position` 部分失效。** `Top` 與 `Bottom` 都映射到同一份點排類列表，`Left` / `Right` 把條帶摺疊成 `hk-carousel-indicators-hidden`，因為樣式表沒有豎排指示器規則。
- **每次武裝一次觸發。** 自動播放計時器每次武裝只前進一張，只能靠一次暫停開關重新武裝——它不是區間循環——而且暫停不會取消已武裝的觸發：暫停前武裝的觸發會晚一張落地。想要持續自動播放的頁面自己擁有真正的計時器並驅動索引（本鏡像的箭與點就是寫入路徑）。
- **輪播沒有 `class` 與 `style` prop**：宿主無法不經祖先選擇器就給根定尺寸或換主題。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `autoplay` | `Number` | `5000` | — |
| `showArrows` | `Boolean` | `true` | — |
| `indicatorPosition` | `String as PropType<HkCarouselIndicatorPosition>` | `"bottom"` | — |
| `indicatorType` | `String as PropType<HkCarouselIndicatorType>` | `"dots"` | — |
| `showPause` | `Boolean` | `true` | — |
| `infinite` | `Boolean` | `false` | — |
| `initialPaused` | `Boolean` | `false` | — |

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

- 箭頭只帶字形（`‹` / `›`）而沒有 `aria-label`（兩半皆然），螢幕閱讀器會把它們播報成兩聲「按鈕」。點有名字（"Slide 1"、"Slide 2"——Vue 裡本地化，Rust 裡英文文字量），這正是點排更可用的原因。
- 沒有 `role="region"`、沒有 `aria-roledescription="carousel"`、沒有 live region：切換幻燈片什麼都不播報，沒盯著軌道的用戶不會知道它動過。
- 自動播放是動效與內容變化源，不尊重 reduced-motion 偏好，也沒有懸停/聚焦自動暫停。宿主自己接暫停之前，傳 `initial_paused: true`（或 `autoplay: 0`）是唯一安全的預設——而且每次武裝一次觸發的計時器意味著持續運動本來就需要宿主驅動的循環。
- 每張幻燈片就是你渲染的東西：如果是圖片，給它真實的 alt 文本；輪播一個都不加。
- 幻燈片內容無論在不在屏上都在 DOM 裡（軌道是平移，不是過濾），螢幕閱讀器會讀每張，Tab 序會走遍所有。

## 相關元件

- [ImagePreview](./image-preview.md) — 帶加載、錯誤與重試態的單圖瓦片，用於一張圖而非一條帶。
- [ImageLightbox](./image-lightbox.md) — 在頁面上打開單張圖的全屏查看器。
