---
title: Image 圖片
icon: image-upscale
component:
  layer: layer1
  group: typography
  order: 100
  rust: Image
---

# Image 圖片

`Image` 是僅限 Rust 的圖片原子：一個由 `fit` 與寬高一對長大的 `<img>`，包在相對定位的盒子裡，該盒在圖片自己的載入事件落下之前攜帶載入佔位。它是純圖片，不是檢視器：沒有縮放、沒有燈箱、沒有攝影機。

本頁記載的是一個**舊版遷移表面**。`Image` 是那些在元件頁存在之前就落腳在 Rust crate 裡的元件之一，而設計系統沒有它的 Vue 對應件——`packages/vue/src` 沒有 `HkImage`，所以 Vue barrel 裡沒有任何東西匯出它，其他頁所描述的共用樣式表鏡像在這裡也沒有對應。記載這個元件，是為了讓 Rust 宿主能繼續使用它，也為了讓最終的替代品有一個明確的契約可以遷移；請把它的形狀當成已凍結，而不是新圖片的既定樣式。

- 最接近的替代品是原生 `<img>` 元素：`img { src: "…", alt: "…", style: "width:120px;height:80px;object-fit:cover" }` 就是這個元件在給定尺寸之後所畫的全部。
- 佔位是元素給不了的那一樣東西：閃爍盒與圖示區塊是這個元件自己的，只要圖片還沒回報載入就會掛載——而因為快照從不觸發 `load`，那正是伺服器渲染的 `Image` 在瀏覽器 hydrate 它之前看起來的樣子。
- 需要燈箱、失敗重試或說明的圖片是另一件事，而這個原子一樣都不附。

## 匯入

```rust
use hikari_components::*;          // Image, ImageFit, ImagePlaceholder
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

`Image` 是普通函式 `Image(ImageProps { … })`；在 `rsx!` 裡元素形式是 `Image { … }`。**`src` 與 `alt` 都是必填的**：兩者都沒有預設值，而 `alt` 上方的 `#[props(default = …)]` 在這個核心裡是無作用的，所以生成的 props 結構把它們存成 `Option<String>`，而元件各自 unwrap。請傳 `src: Some("…".to_string())` 與 `alt: "…".to_string()`——正是這兩種形狀——否則首次渲染會以「`src` is required but was not provided」panic。裸字串字面量（`src: "x"`）是編譯錯誤，不是執行期預設。

## 貼合與尺寸

`fit` 預設 `Cover`，直接寫進 `object-fit`，所以列舉的五個變體就是五個 CSS 關鍵字（`contain`、`cover`、`fill`、`none`、`scale-down`）；`width`、`height` 與 `max_width` 是變成行內樣式的像素數字，而盒子鏡像 `width`/`height`，好讓佔位蓋住與圖片相同的區域。`responsive` 以 `width: 100%` 與 `height: auto` 覆寫它們。

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:flex-start",
        Image {
            src: Some("https://example.com/photos/harbour.png".to_string()),
            alt: "A harbour at dusk".to_string(),
            width: Some(120),
            height: Some(80),
        }
        Image {
            src: Some("https://example.com/photos/ridge.png".to_string()),
            alt: "A ridge line".to_string(),
            width: Some(120),
            height: Some(80),
            fit: ImageFit::Contain,
        }
    }
}
```

## 載入佔位

`placeholder` 選在圖片未載入時畫在它上面的東西：`Skeleton`（預設，閃爍盒）、`Icon`（帶 48px 圖片字形的表面區塊）或 `None`。`show_loading` 閘控兩個會被畫出的——`show_loading: false` 時完全沒有佔位，不論 `placeholder` 怎麼說。佔位在載入*錯誤*之後仍保持掛載，所以壞掉的 URL 顯示閃爍而不是破圖字形。

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:flex-start",
        Image {
            src: Some("https://example.com/photos/skeleton.png".to_string()),
            alt: "Shimmer placeholder".to_string(),
            width: Some(120),
            height: Some(80),
        }
        Image {
            src: Some("https://example.com/photos/icon.png".to_string()),
            alt: "Icon placeholder".to_string(),
            width: Some(120),
            height: Some(80),
            placeholder: ImagePlaceholder::Icon,
        }
        Image {
            src: Some("https://example.com/photos/plain.png".to_string()),
            alt: "No placeholder".to_string(),
            width: Some(120),
            height: Some(80),
            placeholder: ImagePlaceholder::None,
        }
    }
}
```

## 響應式與逃生口

`responsive` 在盒子與圖片上都設 `width: 100%; height: auto`，那是讓圖片填滿它那一欄的方式；`max_width` 仍套用，所以兩者合起來是一張有上限的流動圖片。`class` 接在 `hk-image` 之後，沒有其他作用——盒子的類別是固定的。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Image {
            src: Some("https://example.com/photos/wide.png".to_string()),
            alt: "A wide picture".to_string(),
            max_width: Some(320),
            responsive: true,
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `Image`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `alt` | `String` | `"Image".to_string()` | — |
| `fit` | `ImageFit` | `ImageFit::Cover` | — |
| `width` | `Option<u32>` | `None` | — |
| `height` | `Option<u32>` | `None` | — |
| `max_width` | `Option<u32>` | `None` | — |
| `responsive` | `bool` | `false` | — |
| `placeholder` | `ImagePlaceholder` | `ImagePlaceholder::Skeleton` | — |
| `show_loading` | `bool` | `true` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 無障礙

- `alt` 是必填的，那是契約好的那一半；它*被設成什麼*是呼叫方的決定。空 `alt` 把圖片標成裝飾，而元件沒有辦法告訴作者該屬性不承載任何意義。
- 佔位沒有從輔助技術中隱藏：圖示區塊畫出沒有標籤的字形，而閃爍是一個空盒，所以圖片載入期間讀者會把它們當成未知內容遇到。要緊的地方請傳 `show_loading: false`。
- 缺少或壞掉的來源保留佔位，而不是宣告錯誤：沒有東西告訴讀者圖片永遠不會到。
- 區塊裡沒有任何東西可互動或可聚焦，所以它不在 Tab 順序中增加停靠點；可點擊的圖片是宿主的包裝。
- 圖片以 `width` 與 `height` 所說的尺寸渲染，沒有 `loading` 屬性：很長的一頁圖片會一次全部抓取，而區塊保留它的盒子，所以它們到達時版面不會跳。

## 相關元件

- [Typography](./typography.md) —— 文字原子，用於圖片旁邊需要的說明。
- [Link](./link.md) —— 錨點原子，當圖片是宿主所包住之連結的目標時。
- [HkQuote](./quote.md) —— 引用文區塊，當圖片載不進來而宿主說明原因時。
