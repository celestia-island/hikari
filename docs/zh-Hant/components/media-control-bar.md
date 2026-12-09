---
title: 媒體控制列
icon: skip-forward
component:
  layer: layer3
  group: media-viewer
  order: 621
  vue: HkMediaControlBar
  rust: MediaControlBar
  parent: media-player
---

# MediaControlBar 媒體控制列

- 宿主已經擁有媒體元素、只想要家族外觀時掛載它；宿主不想擁有任何東西時，掛載 [MediaPlayer](./media-player.md)。
- 拖曳軌與音量軌都是 [MediaSlider](./media-slider.md)——這條列是函式庫自己組合它們的唯一地方。
- 底下沒有播放器的列仍有用：伺服器端串流游標上的拖曳條、「預設靜音」政策的預覽、唯讀進度顯示。

## 匯入

```tsx
import { HkMediaControlBar, formatMediaTime } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaControlBar, format_media_time
use hikari_components::prelude::*; // MediaControlBarProps, rsx!, VNode
```

Rust 形態是普通函式 `MediaControlBar(MediaControlBarProps { … })`，而 Vue 的輔助函式 `formatMediaTime` 匯出為 `format_media_time`——兩者都以不補零的分與永遠兩位數的秒格式化 `mm:ss`，而兩者都把非有限或負的輸入格式化成 `0:00`。

## 播放控制列

這一列是一個 flex 行：播放按鈕（依 `playing` 命名「Play」或「Pause」）、拖曳軌（比例為 `progress / 100`、次要填充為 `bufferedPct / 100`）、`current / duration` 讀數、音量群組（靜音按鈕加上 `muted ? 0 : volume` 的小軌道）、可見文字為 `{rate}x` 的速度按鈕，以及——只在 `showFullscreen` 時——全螢幕切換。每個控制項都是帶本地化 `aria-label` 的原生 `<button>`；字形是裝飾。

```hikari tsx
import { HkMediaControlBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkMediaControlBar playing current={42} duration={180} progress={23.3} bufferedPct={60} volume={0.6} rate={1.25} />
    <HkMediaControlBar playing={false} current={0} duration={0} progress={0} bufferedPct={0} volume={1} rate={1} showFullscreen />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        MediaControlBar {
            playing: true,
            current: 42.0,
            duration: 180.0,
            progress: 23.3,
            buffered_pct: 60.0,
            volume: 0.6,
            rate: 1.25,
            show_fullscreen: true,
        }
        MediaControlBar {
            playing: false,
            current: 0.0,
            duration: 0.0,
            progress: 0.0,
            buffered_pct: 0.0,
            volume: 1.0,
            rate: 1.0,
        }
    }
}
```

`[D]` 兩種形態畫出同樣的 `.hk-btn*` / `.hk-media-*` 標記，且自字形資料交換起畫的是同樣的 lucide 幾何：Vue 用 `lucide-vue-next` 節點，而鏡像用 crate 具型別的 `MdiIcon` 集（其打包本體攜帶 lucide 幾何），放在裸 `span.hk-icon` 裡、`<svg>` 帶顯式 `width`/`height`，所以按鈕順序、類別、字形形狀與尺寸全部相符。Rust 的 `format_media_time` 精確重現 `formatMediaTime`，包括 `0:00` 地板。

## 停用、靜音與拖曳地板

設了 `disabled`**或**時長 `<= 0` 時拖曳軌停用自己——未載入的串流不能拖曳，而沒有已知長度的直播永不該假裝可以。音量軌永不停用，但在 `muted` 開著時顯示零，所以靜音把可見音量釘住而不摧毀記住的音量。喇叭字形跟隨 `muted || volume === 0`。

```hikari tsx
import { HkMediaControlBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkMediaControlBar playing current={12} duration={180} progress={6.7} bufferedPct={100} volume={0.8} rate={1} disabled />
    <HkMediaControlBar playing={false} current={0} duration={180} progress={0} bufferedPct={0} volume={0} muted rate={1} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        MediaControlBar {
            playing: true,
            current: 12.0,
            duration: 180.0,
            progress: 6.7,
            buffered_pct: 100.0,
            volume: 0.8,
            disabled: true,
        }
        MediaControlBar {
            playing: false,
            current: 0.0,
            duration: 180.0,
            progress: 0.0,
            volume: 0.0,
            muted: true,
        }
    }
}
```

第二條列是 Vue 自己的「零音量即靜音」規則從另一側到來：音量歸零時播放器把 `muted` 釘住，所以 `volume: 0` 與 `muted: true` 一起旅行，而使用者看到的是被劃掉的喇叭。

## 接上意圖

每個控制項都只發出、別的什麼都不做。`togglePlay`、`seek(ratio)`、`setVolume(v)`、`toggleMute`、`cycleRate` 與 `toggleFullscreen` 是單向意圖——宿主把它們套到自己的元素，並在下一次渲染經由 props 餵回新狀態。那就是讓這條列能用在它從沒聽過的控制器上的原因。

```hikari tsx
import { HkMediaControlBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "520px" };
const playing = ref(false);
const volume = ref(1);
const rate = ref(1);
const last = ref("—");

function cycle(current: number): number {
  const presets = [0.5, 1, 1.25, 1.5, 2];
  return presets[(presets.indexOf(current) + 1) % presets.length] ?? 1;
}

export default () => (
  <div style={wrap}>
    <HkMediaControlBar
      playing={playing.value}
      current={0}
      duration={180}
      progress={0}
      bufferedPct={0}
      volume={volume.value}
      rate={rate.value}
      onTogglePlay={() => { playing.value = !playing.value; last.value = "play toggled"; }}
      onSeek={(ratio: number) => { last.value = `seek ${Math.round(ratio * 100)}%`; }}
      onSetVolume={(value: number) => { volume.value = value; last.value = "volume set"; }}
      onToggleMute={() => { volume.value = volume.value === 0 ? 1 : 0; }}
      onCycleRate={() => { rate.value = cycle(rate.value); }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{last.value}</p>
  </div>
);
```

```hikari rust
rsx! {
    MediaControlBar {
        playing: true,
        current: 42.0,
        duration: 180.0,
        progress: 23.3,
        buffered_pct: 60.0,
        rate: 1.5,
        on_toggle_play: Some(event_handler(move |_unit: ()| {})),
        on_seek: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        on_cycle_rate: Some(event_handler(move |_unit: ()| {})),
    }
}
```

每個 Rust 處理器都是自己的 `move` 閉包，以 `Some(event_handler(…))` 交出；列內部同一個 `Callback` 在儲存之前為每個監聽器複製，這就是為什麼鏡像播放器能把一個意圖同時轉發給列與它自己的元素狀態，而不被第一個消費者吃掉。

**快照限制。** Rust 圍欄從交給它的 props 渲染一帧；沒有處理器執行，所以上面的 `seek` 回呼在快照裡永不觸發。以 `duration: 0` 渲染的列顯示停用的拖曳軌，那是誠實的靜止狀態，不是預覽的缺陷。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `playing` | `Boolean` | `false` | — |
| `current` | `Number` | `0` | — |
| `duration` | `Number` | `0` | — |
| `progress` | `Number` | `0` | — |
| `bufferedPct` | `Number` | `0` | — |
| `volume` | `Number` | `1` | — |
| `muted` | `Boolean` | `false` | — |
| `rate` | `Number` | `1` | — |
| `isFullscreen` | `Boolean` | `false` | — |
| `showFullscreen` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `togglePlay` | — |
| `seek` | `number` |
| `setVolume` | `number` |
| `toggleMute` | — |
| `cycleRate` | — |
| `toggleFullscreen` | — |

### Rust

**屬性** — `MediaControlBar`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `playing` | `bool` | `false` | — |
| `current` | `f64` | `0.0` | Elapsed seconds (Vue: `current`). |
| `duration` | `f64` | `0.0` | Total seconds (Vue: `duration`); `<= 0` disables the seek track. |
| `progress` | `f64` | `0.0` | Seek position in percent of the duration (Vue: `progress`). |
| `buffered_pct` | `f64` | `0.0` | Buffered share in percent of the duration (Vue: `bufferedPct`). |
| `volume` | `f64` | `1.0` | Volume in `0..1` (Vue default 1). |
| `muted` | `bool` | `false` | — |
| `rate` | `f64` | `1.0` | Playback rate preset currently active (Vue default 1). |
| `is_fullscreen` | `bool` | `false` | — |
| `show_fullscreen` | `bool` | `false` | Render the fullscreen verb (Vue: `showFullscreen`, set by the video player only). |
| `disabled` | `bool` | `false` | — |
| `on_toggle_play` | `Option<EventHandler<()>>` | `None` | Vue: `togglePlay`. |
| `on_seek` | `Option<EventHandler<f64>>` | `None` | Vue: `seek` — the `0..1` ratio picked on the seek track. |
| `on_set_volume` | `Option<EventHandler<f64>>` | `None` | Vue: `setVolume` — the `0..1` volume picked on the volume track. |
| `on_toggle_mute` | `Option<EventHandler<()>>` | `None` | Vue: `toggleMute`. |
| `on_cycle_rate` | `Option<EventHandler<()>>` | `None` | Vue: `cycleRate`. |
| `on_toggle_fullscreen` | `Option<EventHandler<()>>` | `None` | Vue: `toggleFullscreen`. |

<!-- api:end -->

## 無障礙

- 每顆按鈕都是原生 `<button type="button">`，其無障礙名稱是本地化的 `aria-label`——「Play」/「Pause」、「Mute」/「Unmute」、「Playback speed」、「Fullscreen」/「Exit fullscreen」——而裡面的字形是 `aria-hidden`。
- 兩條軌道都是 `role="slider"`，帶 `aria-valuemin="0"`、`aria-valuemax="100"` 與由比例算出的 `aria-valuenow`，名為「Seek」與「Volume」。它們帶 `tabindex="-1"`，所以可用指標到達，但**不**能用 Tab 到達；鍵盤使用者能按按鈕卻不能拖曳。
- 速度按鈕的可見文字（`1.25x`）不是它的無障礙名稱：標籤是本地化的「Playback speed」，所以被播報的是動作而不是值。螢幕閱讀器使用者在下一次渲染從讀數得知值。
- 已播／總長文字是純 span，不是即時區域——播放期間它每秒變化，播報每一次滴答會讓這條列對螢幕閱讀器不可用。
- `disabled` 是逐控制項套用的：拖曳軌在未知時長時停用自己，所以它上方的按鈕列仍活著——未載入的串流仍有播放按鈕。
- 全螢幕按鈕只在設了 `showFullscreen` 時出現，而播放器只為影片設它；所以音訊列沒有全螢幕可負擔性去混淆鍵盤走訪。

## 相關元件

- [MediaPlayer](./media-player.md) —— 擁有元素、並在它的兩種模式下都渲染這條列的外殼。
