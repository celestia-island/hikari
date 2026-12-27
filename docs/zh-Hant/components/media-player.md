---
title: 媒體播放器
icon: play
component:
  layer: layer3
  group: media-viewer
  order: 620
  vue: HkMediaPlayer
  rust: MediaPlayer
---

# MediaPlayer 媒體播放器

- 播放控制是 [MediaControlBar](./media-control-bar.md)——播放、拖曳、時間、靜音、速度與（僅影片）全螢幕；
- 它下方的軌道，在拖曳槽與音量槽都是 [MediaSlider](./media-slider.md)；
- 音訊視覺是 [MediaVisualizer](./media-visualizer.md)，在 `type="audio"` 時掛在元素上方，影片則不掛任何東西。

- 頁面必須播放媒體，而你想要家族的播放控制而不是瀏覽器自己的控制項時，用它。
- 若表面是「顯示一首曲目」而不是「播放某個東西」，那是普通卡片而不是這個元件；若表面是圖片，那是 [HkImageViewer](./image-viewer.md) 的事。
- 播放器刻意很小：所有可互動的東西都在列與滑桿裡，所以換掉一塊不必重寫外殼。

## 匯入

```tsx
import { HkMediaPlayer, MEDIA_RATES } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaPlayer, MediaPlayerKind, media_player_progress_pct
use hikari_components::prelude::*; // MediaPlayerProps, rsx!, VNode
```

Vue 要求 `src` 與 `type`；`poster` 是選填的。`type` 是 `"video" | "audio"`，而 `MEDIA_RATES` 是速度按鈕所循環的匯出 `[0.5, 1, 1.25, 1.5, 2]` 預設清單。Rust 形態是普通函式 `MediaPlayer(MediaPlayerProps { … })`，那裡 `type` 是 `kind: MediaPlayerKind::{Audio, Video}`。

## 兩種外殼與元素

`type` 決定外殼。`"video"` 渲染帶 `poster` 的 `<video>`（點它切換播放）並在列裡顯示全螢幕動詞；`"audio"` 在裸 `<audio>` 上渲染視覺化並隱藏全螢幕按鈕，因為全螢幕是影片的動詞。根帶 `hk-media-player` 加上 `--audio` / `--video` 修飾類，而元素處於全螢幕時帶 `is-fullscreen`。

外殼訂閱元素自己的 `timeupdate`、`durationchange`、`loadedmetadata`、`volumechange`、`play`、`pause` 與 `ended` 事件，並在卸載時全部解除，所以響應狀態（`playing`、`current`、`duration`、`buffered`、`volume`、`muted`）永遠是元素的真相而不是猜測。

```hikari tsx
import { HkMediaPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "480px" };

export default () => (
  <div style={column}>
    <HkMediaPlayer type="video" src="https://example.com/clip.mp4" poster="https://example.com/clip.png" />
    <HkMediaPlayer type="audio" src="https://example.com/recording.mp3" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:480px",
        MediaPlayer {
            kind: MediaPlayerKind::Video,
            src: "https://example.com/clip.mp4".to_string(),
            poster: Some("https://example.com/clip.png".to_string()),
            playing: false,
            current: 0.0,
            duration: 128.0,
            buffered: 96.0,
        }
        MediaPlayer {
            kind: MediaPlayerKind::Audio,
            src: "https://example.com/recording.mp3".to_string(),
            playing: true,
            current: 42.0,
            duration: 180.0,
            buffered: 150.0,
            volume: 0.6,
            rate_index: 2,
        }
    }
}
```

`[D]` Rust 只渲染外殼——宿主堆疊沒有媒體元素，所以那裡什麼都建不出、也驅動不了。宿主擁有元素與播放並把狀態餵進來；`src` 與 `poster` 是為那個宿主元素攜帶的，**不會被渲染**。`kind: Video` 時宿主經由 `stage` 插槽掛自己的播放器表面，它落在 Vue 的 `<video>` 所佔的同一個 `div.hk-media-player-video` 座位上。全螢幕同樣歸宿主：`is_fullscreen` 是 prop，而 `on_toggle_fullscreen` 請宿主執行它。

## 播放狀態與推導數字

列從不接收原始狀態；它接收外殼算出的兩個推導百分比：`progress = current / duration * 100` 與 `bufferedPct = buffered / duration * 100`，時長為零或未知時兩者都是零。Rust 鏡像把那些 computed 匯出為 `media_player_progress_pct` 與 `media_player_buffered_pct`——有一處刻意差異：它們夾限進 `0..=100`，因為受控 `current` 可能在宿主尚未重讀的時長之後到達，而元素自己的 `timeupdate` 不可能。

`volume` 在寫入時夾限進 `0..1`，而零音量**就是**靜音：`setVolume` 把 `muted` 釘成 `val === 0`。`rate` 來自 `MEDIA_RATES`，而 `rateIdx` 從 1 開始，所以初始速率是 `1x`；速度按鈕以清單長度為模循環它。

```hikari tsx
import { HkMediaPlayer, MEDIA_RATES } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "480px" };

export default () => (
  <div style={column}>
    <HkMediaPlayer type="audio" src="https://example.com/recording.mp3" />
    <p style={{ margin: 0, fontSize: "13px" }}>Speed presets: {MEDIA_RATES.join(", ")}</p>
  </div>
);
```

```hikari rust
let playable = MEDIA_PLAYER_RATES[2];
rsx! {
    div { style: "display:grid;gap:24px;width:480px",
        MediaPlayer {
            kind: MediaPlayerKind::Audio,
            src: "https://example.com/recording.mp3".to_string(),
            playing: true,
            current: 90.0,
            duration: 180.0,
            buffered: 120.0,
            volume: 0.0,
            muted: true,
            rate_index: 2,
        }
        p { style: "margin:0;font-size:13px", "Rate at index 2: ", {playable.to_string()} }
    }
}
```

上面的音訊卡片是半播、靜音、1.25 倍的曲目——真實的 `volumechange` + `timeupdate` 一對會交給它的狀態。`MEDIA_PLAYER_RATES` 是同一份預設清單的 Rust 拼法。

## 把意圖接回去

外殼就地執行自己的意圖：它播放與暫停元素、以寫 `currentTime` 拖曳、把音量與速率套到元素，並在根上切換全螢幕。列的六個事件直接接到那些本機處理器，而播放器自己宣告沒有 emit——需要對播放反應的宿主，觀察它能經由自己的 ref 到達的元素，而不是這個元件。

```hikari tsx
import { HkMediaPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "480px" };
const src = ref("https://example.com/recording.mp3");

export default () => (
  <div style={wrap}>
    <HkMediaPlayer type="audio" src={src.value} />
    <div style={{ display: "flex", gap: "8px" }}>
      <button type="button" onClick={() => { src.value = "https://example.com/recording-2.mp3"; }}>
        Load another track
      </button>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MediaPlayer {
            kind: MediaPlayerKind::Audio,
            src: "https://example.com/recording.mp3".to_string(),
            playing: false,
            current: 0.0,
            duration: 0.0,
            on_toggle_play: Some(event_handler(move |_unit: ()| {})),
            on_seek: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        }
    }
}
```

Rust 那一對展示受控契約：Vue 就地執行的每個意圖在這裡都是回呼（`on_toggle_play`、`on_seek`、`on_set_volume`、`on_toggle_mute`、`on_cycle_rate`、`on_toggle_fullscreen`），由宿主做事。低於 `duration` 的受控 `current` 配上已填的 `buffered`，正是讓拖曳列同時顯示已播填充與緩衝車道的東西；快照永不執行交給它的任何處理器。

**快照限制。** Rust 圍欄渲染一帧：播放控制顯示 props 所帶的數字（`0:42 / 3:00`），`duration` 為零時拖曳列停用，而它背後沒有媒體元素存在。那是預期的契約——鏡像是其 props 的純函式——不是壞掉的預覽。

## 暴露的時鐘、定位與取幀

實例暴露了段落 / 幀標註所依託的能力：

- `currentTime` 與 `duration`——即時時鐘，單位秒；
- `seekTo(time)`——絕對定位，夾在時長之內；
- `captureFrame()`——僅影片：把當前幀按元素固有尺寸畫到 canvas，回傳 PNG blob（幀標註所畫的「原圖」）；音訊無可畫之物，回傳 `null`；跨來源影片未帶 CORS 會污染 canvas，promise 以瀏覽器的 SecurityError **拒絕**——請捕捉。
- `media` 與 `playing`——原始媒體元素（用於家族未封裝的部分）與即時播放狀態。

```hikari tsx
import { HkMediaPlayer } from "@celestia-island/hikari";
import { ref } from "vue";

/** What a frame annotation needs from the player. */
type SegmentSurface = {
  seekTo(t: number): void;
  captureFrame(): Promise<Blob | null>;
};

export default () => {
  const player = ref<SegmentSurface | null>(null);
  const frame = ref<Blob | null>(null);
  const annotateThisFrame = async () => {
    frame.value = await player.value?.captureFrame() ?? null;
  };
  return (
    <div>
      <HkMediaPlayer ref={player} src="/clip.mp4" type="video" />
      <button type="button" onClick={annotateThisFrame}>
        {frame.value ? "Frame grabbed" : "Grab this frame"}
      </button>
    </div>
  );
};
```

幀標註因此不需要原始 `<video>`：播放器交出畫面，段落區間則騎在 [MediaSlider](./media-slider.md) 的區間形態上。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `type` | `String as PropType<MediaKind>` | — | ✓ |
| `poster` | `String` | `undefined` | — |

### Rust

**屬性** — `MediaPlayer`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `kind` | `MediaPlayerKind` | `MediaPlayerKind::Audio` | Which shell to render (Vue: `type`, required there). |
| `src` | `String` | `""` | Media source, carried for the host's media element (not rendered). |
| `poster` | `Option<String>` | `None` | Poster image, carried for the host's media element (not rendered). |
| `playing` | `bool` | `false` | Whether playback is running (Vue: internal `playing`). |
| `current` | `f64` | `0.0` | Elapsed seconds (Vue: internal `current`). |
| `duration` | `f64` | `0.0` | Total seconds (Vue: internal `duration`). |
| `buffered` | `f64` | `0.0` | Buffered seconds (Vue: internal `buffered`). |
| `volume` | `f64` | `1.0` | Volume in `0..1` (Vue initialises it from the element, `1` before load). |
| `muted` | `bool` | `false` | — |
| `rate_index` | `usize` | `1` | Index into `MEDIA_PLAYER_RATES` (Vue: internal `rateIdx`, starts at 1 so the initial rate is `1x`). |
| `is_fullscreen` | `bool` | `false` | — |
| `spectrum` | `Vec<u8>` | `[]` | Frequency-bin frame for the audio visualizer (Vue: the analyser's `getByteFrequencyData` bytes; empty = not playing). |
| `stage` | `Option<Element>` | `None` | Host media surface for the video shell (see the file header deltas). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `on_toggle_play` | `Option<EventHandler<()>>` | `None` | Vue: `togglePlay` — the host starts/stops its element. |
| `on_seek` | `Option<EventHandler<f64>>` | `None` | Vue: `seekToRatio` — `0..1` across the duration. |
| `on_set_volume` | `Option<EventHandler<f64>>` | `None` | Vue: `setVolume` — `0..1`. |
| `on_toggle_mute` | `Option<EventHandler<()>>` | `None` | Vue: `toggleMute`. |
| `on_cycle_rate` | `Option<EventHandler<()>>` | `None` | Vue: `cycleRate` — the host advances `rate_index`. |
| `on_toggle_fullscreen` | `Option<EventHandler<()>>` | `None` | Vue: `toggleFullscreen`. |

<!-- api:end -->

## 無障礙

- 每個播放控制都是原生 `<button>`：播放／暫停與靜音按鈕帶隨狀態變化的本地化 `aria-label`（「Play」/「Pause」、「Mute」/「Unmute」），而字形是裝飾——標籤就是全部名稱。
- 兩條軌道都是 `role="slider"`，帶 `aria-valuemin="0"`、`aria-valuemax="100"`、由比例設定的 `aria-valuenow` 與 `aria-label`（「Seek」、「Volume」）。它們以 `tabindex="-1"` 渲染，所以**不在** Tab 順序裡：拖曳是指標或觸控手勢，而鍵盤使用者不能用方向鍵拖曳。需要鍵盤拖曳的宿主用自己的控制項驅動元素。
- 時長為零或列 `disabled` 時拖曳軌停用自己，所以未載入的串流不能被拖曳；靜音按鈕反映的是原生元素自己的音量與靜音狀態。
- 已播時間讀數是純文字（「0:42 / 3:00」），不是即時區域：螢幕閱讀器不會每秒被灌一次，而滑桿的 `aria-valuenow` 是位置的程式化來源。
- 音訊視覺化是沒有文字替代、沒有角色的 `canvas`；它不帶使用者需要的資訊，所以它不在無障礙樹裡是正確的。
- 全螢幕按鈕只為 `type="video"` 存在——音訊播放器沒有全螢幕動詞可播報。

## 相關元件

- [MediaControlBar](./media-control-bar.md) —— 這個外殼在它的兩種外殼底部所渲染的播放控制。
