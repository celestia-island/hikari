---
title: 影片播放器
icon: video
component:
  layer: layer3
  group: media-viewer
  order: 170
  vue: HkVideoPlayer
  rust: VideoPlayer
---

# VideoPlayer 影片播放器

Vue 側的 `HkVideoPlayer` 與 Rust 側的 `VideoPlayer` 是 crate 邊界兩側的同一個元件：一個帶框、帶陰影的卡片包住原生 HTML5 影片元素，影片全寬放在黑底板上，下方掛著瀏覽器自己的控制項。關於播放的一切都不是函式庫的。兩側的 prop 表面是同樣的八個欄位（`src`、`poster`、`autoplay`、`controls`、`loop_`、`muted`、`class`、`style`）。

- 檔案自己的檔頭說的與本頁相同：它扁平且最小地包住原生元素，而自訂控制項屬於宿主或第三方播放器。若頁面需要帶章節標記的拖曳條、子母畫面切換或品質階梯，那是圍繞裸影片元素的宿主工作。
- 內建載入與錯誤狀態的靜態圖像是 [ImagePreview](./image-preview.md)；在頁面上全螢幕開啟的靜態圖像是 [ImageLightbox](./image-lightbox.md)。兩者都不播媒體。
- 同一對舊版音訊那一半是 [AudioPlayer 音訊播放器（舊件）](./audio-player.md)。

## 匯入

```tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // VideoPlayer
use hikari_components::prelude::*; // VideoPlayerProps, rsx!, VNode
```

`VideoPlayer` 是普通函式 `VideoPlayer(VideoPlayerProps { … })`；在 `rsx!` 裡元素形式是 `VideoPlayer { … }`。`#[define_props]` 為每個欄位都提供了預設值——`src` 預設空字串，與下方 API 表所印一致——所以元素形式裡任何欄位都可以省略；只是沒有 `src` 就沒有可播的媒體，宿主總會顯式傳入它。

Rust 形態是普通函式 `VideoPlayer(VideoPlayerProps { … })`；`#[define_props]` 讓每個欄位都有預設值（`src` 預設空字串），元素形式裡欄位都可省略——宿主總會顯式傳入 `src`。Vue 形態用 Vue 的拼寫接收同樣的欄位：`poster` 在兩側都是普通字串（Rust 的欄位是 `String` 而非 Option——預設的空字串照樣寫出屬性，大多數瀏覽器把它讀作「無海報」），而 `loop_` 在兩側都保留尾部底線——`loop` 在 Rust 是關鍵字，Vue 攜帶同樣的拼寫，讓兩個 prop 名保持同一個。

## 框架與影片

根是單一 `div.hk-video-player`，影片是它唯一的子節點。樣式表給根容器背景、1px 框線、8px 圓角、`overflow: hidden`（所以影片的角被裁到框架）與柔和陰影；影片是 `width: 100%`、`display: block` 並畫在 `#000` 上，那就是為什麼帶黑邊的片段讀成一條深色帶裡有一條底片。沒有長寬比 prop：元素取檔案自己的比例，所以同一欄裡 16:9 與 4:3 的片段產生不同高度。

```hikari tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "480px" };

export default () => (
  <div style={frame}>
    <HkVideoPlayer
      src="https://example.com/video/product-tour.mp4"
      poster="https://example.com/video/product-tour.jpg"
    />
  </div>
);
```

```hikari rust
rsx! {
    VideoPlayer {
        src: "https://example.com/video/product-tour.mp4".to_string(),
        poster: "https://example.com/video/product-tour.jpg".to_string(),
    }
}
```

## 播放旗標

四個旗標原樣落在原生屬性上：`autoplay`（`false`）、`controls`（`true`）、`muted`（`false`）與 `loop_`（`false`——尾端底線把 Rust 關鍵字隔在識別字外；它餵的屬性是 `loop`）。`controls: false` 時表面顯示海報或第一帧，別的沒有：元件不畫自己的播放可負擔性，所以沒有海報且控制項關閉的檔案看起來像靜態圖像。

`muted` 在這裡比在音訊更要緊：瀏覽器只在靜音（或使用者已授予播放）時才接納 `autoplay` 影片，所以實務上的自動播放對是 `autoplay` 配 `muted`，而使用者經由原生控制項取消靜音。

```hikari tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "520px" };

export default () => (
  <div style={column}>
    <HkVideoPlayer
      src="https://example.com/video/ambient-loop.mp4"
      autoplay
      muted
      loop_
    />
    <HkVideoPlayer
      src="https://example.com/video/poster-only.mp4"
      poster="https://example.com/video/poster-only.jpg"
      controls={false}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:520px",
        VideoPlayer {
            src: "https://example.com/video/ambient-loop.mp4".to_string(),
            autoplay: true,
            muted: true,
            loop_: true,
        }
        VideoPlayer {
            src: "https://example.com/video/poster-only.mp4".to_string(),
            poster: "https://example.com/video/poster-only.jpg".to_string(),
            controls: false,
        }
    }
}
```

## 容器逃生口，以及樣式表的範圍

`class` 接在 `hk-video-player` 之後，而 `style` 寫到容器上，所以宿主能封頂寬度、經由包裝給框架固定長寬比，或加自己的邊距而不必分叉樣式表。樣式表也帶兩條僅限 WebKit 的規則為原生控制面板（`::-webkit-media-controls-panel`）與兩個時間讀數重新上色，使用 `--hi-color-bg-elevated` 與 `--hi-color-text-primary`——在 Firefox 以及這些偽元素被揭露之前的 Safari 上，控制項維持瀏覽器自己的顏色而重新上色單純無作用。

```hikari tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "flex-start", flexWrap: "wrap" as const };

export default () => (
  <div style={row}>
    <HkVideoPlayer src="https://example.com/video/clip-a.mp4" class="host-video" style="max-width:240px" />
    <HkVideoPlayer src="https://example.com/video/clip-b.mp4" style="max-width:240px;border-radius:16px" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap",
        VideoPlayer {
            src: "https://example.com/video/clip-a.mp4".to_string(),
            class: "host-video".to_string(),
            style: "max-width:240px".to_string(),
        }
        VideoPlayer {
            src: "https://example.com/video/clip-b.mp4".to_string(),
            style: "max-width:240px;border-radius:16px".to_string(),
        }
    }
}
```

## 要知道的原始碼缺陷

- **「不支援影片」的註記不是文字。** 渲染在影片元素裡帶 `// Your browser does not support the video tag.` 註解，那什麼都不渲染：讀者在古老瀏覽器上會看到的回落文案是原始碼註解，不是標記。若那個回落要緊，由宿主寫它。
- **`title` 不是 prop，也沒有無障礙名稱。** 元件完全不暴露標籤通道，所以影片的無障礙名稱來自宿主包裝上的 `aria-label`——元素本身被瀏覽器播報為無名「video」。
- **`poster` 是 `String`，不是 `Option<String>`。** 預設空字串時屬性仍被寫出（`poster=""`），多數瀏覽器視為「沒有海報」，但讀渲染標記的宿主看到的是空屬性而不是它的缺席。 兩側的行為一致——如果這行兜底文案重要，由宿主來寫。 Vue 半側出於同樣的原因把該欄位鏡像成普通字串。

這些是缺陷，不是功能；不要把它們帶進替代品。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `poster` | `String` | `""` | — |
| `autoplay` | `Boolean` | `false` | — |
| `controls` | `Boolean` | `true` | — |
| `loop_` | `Boolean` | `false` | — |
| `muted` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

### Rust

**屬性** — `VideoPlayer`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `src` | `String` | `""` | — |
| `poster` | `String` | `String::default()` | — |
| `autoplay` | `bool` | `false` | — |
| `controls` | `bool` | `true` | — |
| `loop_` | `bool` | `false` | — |
| `muted` | `bool` | `false` | — |
| `class` | `String` | `String::default()` | — |
| `style` | `String` | `String::default()` | — |

<!-- api:end -->

## 無障礙

- 播放是瀏覽器的：`controls` 給出可用鍵盤操作、被播報、本地化的控制項，而元件不加標籤、不加字幕軌、也不加逐字稿。字幕必須作為 `<track>` 子節點撰寫，而這個元件不取子節點。
- `controls: false` 時影片不可聚焦，也沒有從鍵盤開始播放的方式；那個組合只適合裝飾性的 `autoplay` + `muted` 迴圈。
- `autoplay` + `muted` 迴圈滿足「沒有意外音訊」的期待；帶聲音的 `autoplay` 被瀏覽器阻擋，而在不被阻擋的地方違反它。迴圈動畫也是持續移動的動態——請在宿主層級尊重使用者的減少動態偏好，因為元件沒有那個開關。
- 框架是沒有角色的純 div，所以它不加地標；片段畫廊因此沒有分組，除非宿主提供。

## 相關元件

- [音訊播放器](./audio-player.md) —— 同一對舊版媒體組合的音訊半件，以同樣的方式構建。