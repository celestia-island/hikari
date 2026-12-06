---
title: 媒體可視化
icon: audio-waveform
component:
  layer: layer3
  group: media-viewer
  order: 623
  vue: HkMediaVisualizer
  rust: MediaVisualizer
  parent: media-player
---

# MediaVisualizer 媒體可視化

- 給它一個媒體元素的 ref，它自己接線：WebAudio 來源是惰性建立的，每個元素一次，而繪製迴圈搭 hikari 的共用幀匯流排，而不是私有的 `requestAnimationFrame`。
- 播放器是預期的宿主；宿主擁有 `<audio>` 元素、只想要視覺而不要播放控制時單獨掛載它——[MediaControlBar](./media-control-bar.md) 是那種情況的獨立外觀。
- 靜態波形圖不是這個元件：這一個是活的分析器，而沒有東西在播放時它沒什麼可說。

## 匯入

```tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaVisualizer, media_visualizer_bin_count
use hikari_components::prelude::*; // MediaVisualizerProps, rsx!, VNode
```

Vue 要求一個 prop，`mediaRef`——是 `Ref<HTMLMediaElement | null>`，不是元素。Rust 形態是普通函式 `MediaVisualizer(MediaVisualizerProps { … })`，它唯一的資料 prop 是 `levels: Vec<u8>`，每個頻率 bin 一個位元組。

## 畫布與分析器

在 Vue 裡元件渲染單一 `<canvas class="hk-media-visualizer">`。在元素的 `play` 事件上，它建立（或重用）一個 `AudioContext`、一個 `fftSize = 128` 的 `AnalyserNode`，以及由給定元素建立的 `MediaElementAudioSourceNode`，喚醒被暫停的 context，把後備儲存尺寸設為 `clientWidth * 2`，並以 `fillRect` 繪製：每個 bin 一根柱，高 `v * h * 0.85`，色相從 `200` 掃到 `280`，柱之間一個裝置像素的間隙。在 `pause` 與 `ended` 時它停止迴圈；卸載時它斷開來源與分析器並關閉 context。

那條鏈裡的任何失敗——沒有 `AudioContext`、context 拒絕喚醒、分析器建立拋出——都被吞掉，而元件就什麼都不畫。視覺永不被允許弄壞播放。

```hikari tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref, type Ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "420px" };
const media: Ref<HTMLAudioElement | null> = ref(null);

export default () => (
  <div style={wrap}>
    <HkMediaVisualizer mediaRef={media} />
    <audio ref={media} src="https://example.com/recording.mp3" controls />
  </div>
);
```

```hikari rust
let levels: Vec<u8> = (0..16).map(|i| (i * 16) as u8).collect();
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaVisualizer { levels }
        p { style: "margin:0;font-size:13px", "16 bins" }
    }
}
```

`[D]` Rust 鏡像無法重現畫布：宿主堆疊裡沒有 `AudioContext`、沒有分析器、沒有 2D context，而那裡的元件無法擁有幀訂閱。所以分析器與迴圈留在宿主一側，而鏡像把**位元組幀**當成受控 prop 接收——正是 `getByteFrequencyData` 會交給繪製迴圈的東西。每個 bin 變成一個絕對定位的 `div[data-el="bar"]`，帶 `fillRect` 所用的同樣幾何，在一個行內得到 `position: relative; overflow: hidden` 的盒子裡，好讓樣式表的圓角仍裁切這些柱。

## 幀、bin 與停止狀態

`levels` 是 `frequencyBinCount` 個位元組——預設 `fftSize` 128 時是 64，由 `media_visualizer_bin_count(128)` 回傳、由 `MEDIA_VISUALIZER_FFT_SIZE` 命名。255 是盒高 85% 的滿高柱；0 是基線上的平柱；色相只取決於 bin 的索引，所以每一幀的掃掠形狀都相同。

空的 `levels` 是停止狀態：盒子渲染成沒有柱，那正是 Vue 裡被清空的畫布所顯示的。

```hikari rust
let frame: Vec<u8> = vec![0, 64, 128, 200, 255, 255, 200, 128, 64, 0];
let bins = media_visualizer_bin_count(MEDIA_VISUALIZER_FFT_SIZE);
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaVisualizer { levels: frame }
        MediaVisualizer { levels: Vec::new() }
        p { style: "margin:0;font-size:13px", {format!("frequencyBinCount for fftSize 128: {bins}")} }
    }
}
```

第一個盒子是形狀像真實頻譜的幀——上升、平頂、下降——而第二個是它旁邊的停止狀態。兩者都不執行任何東西；那些數字就是整個輸入。

## 尺寸與幀迴圈

Vue 擁有畫布自己的幾何：它在每次啟動時量 `clientWidth` 並為後備儲存加倍，那讓柱在高 DPI 螢幕上保持銳利。它也共用動畫匯流排的生命週期：匯流排閒置時，這個繪製迴圈跟著離開，所以暫停或滾走的播放器不花任何代價。Rust 盒子沒有後備儲存也沒有迴圈——`fft_size` 只以公開常數與 bin 計數輔助項存活。

```hikari tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref, type Ref } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };
const first: Ref<HTMLAudioElement | null> = ref(null);
const second: Ref<HTMLAudioElement | null> = ref(null);

export default () => (
  <div style={column}>
    <div style={{ display: "grid", gap: "8px" }}>
      <HkMediaVisualizer mediaRef={first} />
      <audio ref={first} src="https://example.com/short.mp3" controls />
    </div>
    <div style={{ display: "grid", gap: "8px" }}>
      <HkMediaVisualizer mediaRef={second} />
      <audio ref={second} src="https://example.com/full.mp3" controls />
    </div>
  </div>
);
```

```hikari rust
let playing = vec![12, 40, 96, 160, 220, 255, 210, 150, 90, 44, 20, 8];
let quiet = vec![4, 6, 5, 9, 7, 5, 6, 4];
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        div { style: "display:grid;gap:8px",
            MediaVisualizer { levels: playing }
        }
        div { style: "display:grid;gap:8px",
            MediaVisualizer { levels: quiet }
        }
    }
}
```

兩個視覺化，在 Vue 各自綁到自己的元素、在 Rust 各自餵入自己的幀：來源節點是**每個元素**建一次，所以頁面永不把一個元素的音訊重新掛到第二個分析器。吵鬧的一幀疊在安靜的一幀上是宿主自己的取樣，而鏡像是幀的純函式——取樣率與值一樣歸宿主。**快照限制。** Rust 圍欄畫一帧的靜止幀；它背後沒有動畫、沒有分析器，而快照裡沒有任何東西執行處理器——那是契約，不是缺功能。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `mediaRef` | <code>Object as PropType&lt;Ref&lt;HTMLMediaElement &#124; null&gt;&gt;</code> | — | ✓ |

### Rust

**屬性** — `MediaVisualizer`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `levels` | `Vec<u8>` | `[]` | One byte per frequency bin, `0..=255` (Vue: the analyser's `getByteFrequencyData` frame). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root box. |

<!-- api:end -->

## 無障礙

- 視覺在兩種形態都是裝飾：Vue 的 `<canvas>` 沒有文字替代、沒有角色、沒有 `aria-label`，而鏡像的柱盒是空子節點的純 `div`。頻譜的相關一切都不被播報，因為它不改變使用者能做什麼。
- 它不帶互動部分：沒有焦點、沒有 Tab 停靠點、沒有指標目標。看不見柱的使用者失去的是樣式，不是資訊——已播時間與播放狀態住在 [MediaControlBar](./media-control-bar.md)。
- 柱以 `calc(… - 1px)` 間隙而不是只靠視覺空隙間隔，所以圖表在強制色彩設定與高縮放（色相掃掠被壓平為每個 bin 一色）下仍可讀。
- 減少動態偏好只由繪製內容尊重：沒有東西播放時盒子是空的；取樣靜止幀的宿主應該避免以幀率重新渲染它，因為持續重繪的裝飾圖表對動態敏感使用者是噪音。

## 相關元件

- [MediaPlayer](./media-player.md) —— 為音訊播放把這個視覺綁到它自己的媒體元素的外殼。
