---
title: 標誌（Rust 版）
icon: gem
component:
  layer: layer1
  group: typography
  order: 30
  rust: Logo
---

# Logo 標誌（Rust 版）

`Logo` 是一個Rust crate 原生元件（鏡像之前的原件）：Rust crate 最早的標誌，一個帶固定高度、最大寬度與 `object-fit: contain` 的單純 `<img class="hk-logo">`。它把圖片 URL 當成唯一必填 prop，並在它周圍放一個 `contain` 盒，好讓寬的字標與方形圖示都能放進同一個槽。它讓既有 Rust 頁面繼續建得起來；新程式碼應該偏好 Vue 標記的鏡像 `theme::logo::Logo`，記載於 [Logo](./logo.md)。

- 兩者儘管同名，**不是**彼此的鏡像。這個元件擁有 crate 根的 `Logo` 名字並渲染一個 `<img>`；有儀器化的標誌是 `theme::logo::Logo`，它在錨點或 div 裡渲染圖片*或*佔位面容，帶具名尺寸、點擊事件與佔位字形。兩個模組裡同一個名字意味著兩個不同元件——而且，對這個 crate 來說不尋常，*舊的*那個才是拿到短名字的。
- 遷移已經渲染這種形狀的 Rust 頁面時用它，而當該頁需要頁首／啟動屏標記時換到 `theme::logo::Logo`：具名尺寸、首字或字形面容，以及 `href` 連結。
- Vue 面裡的標誌是 [HkLogo](./logo.md)——這個元件沒有自己的 Vue 形態。

## 匯入

```rust
use hikari_components::*;          // the crate root: `Logo` here is THIS component
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
```

Rust 形態是普通函式 `Logo(LogoProps { … })`。那個匯入區塊有兩件事是承重的，而兩者都是靠編譯圍欄確立的：

- `use hikari_components::*;` 已經把這個 `Logo` 帶進來。但圍欄也會 glob 匯入 prelude，而*主題*鏡像的 `LogoProps` 經由 prelude 的主題再匯出到達，所以單純的 `Logo { … }` 區塊會報 `` error[E0659]: `LogoProps` is ambiguous ``。明確的 `LogoProps as LegacyLogoProps` 匯入才解決它。
- rsx 巨集從元件的標籤拼法組出 props 名字（`LegacyLogo` → `LegacyLogoProps`），不會沿著別名回到原本，所以範例把兩個名字**一起**別名，並寫 `LegacyLogo { … }`。

## 高度與最大寬度

`height` 是盒高，以像素計（預設 40），`max_width` 是它的上限（預設 160）；圖片設為 `width: auto` 配 `object-fit: contain`，所以寬的字標被寬度封頂、高的標記被高度封頂。兩者都是數字，不是 CSS 長度——需要 2rem 盒子的宿主要 `32`。

兩個欄位都無條件寫進行內樣式，所以略過它們的區塊得到 40×0 的盒子（`max-width: 0`），什麼都不畫，而不是自然尺寸的圖片。下面的樣本裡每個區塊都指名它需要的兩個值。

```hikari rust
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        LegacyLogo { src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 32,
            max_width: 32
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 40
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 48,
            max_width: 120
        }
    }
}
```

樣本用行內 `data:` 圖片，所以頁面不需要外部資產，那也是為什麼圍欄是自描述的：同一個 URL 字面量在每個區塊都出現。

## Alt 文字與宿主類別

`alt` 原樣寫到圖片上。它的 `#[props(default = "Logo")]` 從不到達呼叫點：`#[component]` 巨集把 `String` 參數改寫成 `Option<String>` 欄位，所以省略 `alt` 會渲染 `alt=""`，而標記什麼都不播報——空 alt 的圖片是裝飾。標記有意義時，請明確傳名稱。`class` 接在元件自己的類別之後，那是暫時邊距或宿主鉤子的逃生口；樣式是行內的，所以宿主無法用自己的類別為盒子重新上色。

```hikari rust
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        LegacyLogo { src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
            height: 40
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
            class: "host-logo".to_string(),
            height: 40,
            max_width: 120
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `Logo`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `alt` | `String` | `"Logo".to_string()` | — |
| `height` | `u32` | `40` | — |
| `max_width` | `u32` | `160` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

**兩個 `Logo` 名字之間的差異。** 這張表是 crate 根元件，也就是頁面的 `component.rust: Logo` 解析到的那一個。主題鏡像有不同欄位集——`src: Option<String>`、`alt`、`size: LogoSize`、`href`、`onclick`——列在 [Logo](./logo.md)。

## 備註

- `height` 與 `max_width` 是 `u32` 像素，不是 `Option`，所以沒有辦法說「自然尺寸」：最小的有用值是配合該 context 列高的任何值。傳 `0` 是合法的，會把盒子塌掉。
- `src` 是必填的，且不做 scheme 檢查——不同於主題鏡像，後者讓它的 `href` 走函式庫的允許清單。來自伺服器負載的 `src` 值由宿主演證。
- 盒子是行內樣式（`height`、`max-width`、`width:auto`、`object-fit:contain`），所以想要不同貼合模式的宿主樣式表，必須覆寫行內樣式而不是規則。
- Vue 標記 [HkLogo](./logo.md) 是新表面偏好的拼法：具名尺寸而不是像素、圖片缺席時的佔位面容、帶允許清單的 `href` 連結，以及 `click` 事件。
- 主題鏡像可經由 [`theme::logo::Logo`](./logo.md) 到達；標記必須看起來像 Vue 函式庫時，它是該選的元件。

## 無障礙

- 標記是單一 `<img>`，名稱是 `alt`。宣告的預設 `"Logo"` 活不過元件巨集（見上方 `alt` 的備註），所以省略的 `alt` 渲染空的，標記便掉出無障礙樹。當標誌是唯一命名使用者正在看的東西時，請傳產品名稱。
- URL 載入失敗的圖片以盒子尺寸顯示瀏覽器的破圖可負擔性；這裡沒有任何東西提供回落面容，那是主題鏡像存在的原因之一。
- 元素不可聚焦，也不帶圖片自身以外的角色，那對裝飾性品牌標記是對的，但意味著可點擊的標誌必須由宿主包進真連結或按鈕。

## 相關元件

- [Logo](./logo.md) —— Vue 標記的鏡像；新頁面偏好的標誌，可經由 `theme::logo::Logo` 到達。
- [HkIcon](./icon.md) —— 以名稱取單一字形，用於不是品牌的標記。
- [HkAvatar](./avatar.md) —— 確實帶佔位面容的圖片槽。
