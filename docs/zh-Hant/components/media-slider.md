---
title: 媒體滑塊
icon: audio-lines
component:
  layer: layer3
  group: media-viewer
  order: 622
  vue: HkMediaSlider
  rust: MediaSlider
  parent: media-player
---

# MediaSlider 媒體滑塊

- 當值是時間中的位置或一個音量級，而視覺文法該與播放器一致時，直接用它：伺服器端串流游標上的拖曳條、固定比例的預覽、唯讀填充。
- 需要通用數值滑桿、表單標籤與鍵盤方向鍵時，函式庫有自己的滑桿；這條軌道是為媒體調的——沒有標籤列、沒有刻度，而軌道幾何是圍著 12px 滑塊建的。
- 組合它的列是 [MediaControlBar](./media-control-bar.md)；坐在音訊播放器上方的視覺化是 [MediaVisualizer](./media-visualizer.md)。

## 匯入

```tsx
import { HkMediaSlider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaSlider, MediaSliderSize
use hikari_components::prelude::*; // MediaSliderProps, rsx!, VNode
```

Vue 要求 `ratio`；`ratioEnd`、`buffered`、`disabled`、`ariaLabel` 與 `size` 是選填的。Rust 形態是普通函式 `MediaSlider(MediaSliderProps { … })`，那裡 `size` 是 `MediaSliderSize::{Md, Sm}`（md 是預設），而 `ratio` 預設 `0.0`，因為每個 Rust prop 都必須能在無參數下建構。

## 軌道與兩種填充

可繪製軌道在兩端各內縮滑塊半徑——6px，因為每個尺寸的滑塊都是 12px——經由行內 `--hk-media-slider-rail-inset` 變數。那就是為什麼停在 0 或 1 的滑塊**坐在**軌道端帽上而不是掛在外面；填充與已緩衝條也都是兩端帶圓頭、與軌道端帽對齊的膠囊。

填充與緩衝車道畫成 `calc(F% - Npx)`，滑塊畫成 `calc(F% ± Npx)`——`inset + (100% - 2·inset)·f` 的線性展開，讓幾何精確而不必讀版面。

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };

export default () => (
  <div style={column}>
    <HkMediaSlider ratio={0.42} buffered={0.6} ariaLabel="Seek" />
    <HkMediaSlider ratio={0.42} ariaLabel="Seek" />
    <HkMediaSlider ratio={1} ariaLabel="Seek" />
    <HkMediaSlider ratio={0} ariaLabel="Seek" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        MediaSlider { ratio: 0.42, buffered: 0.6, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.42, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 1.0, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.0, aria_label: Some("Seek".to_string()) }
    }
}
```

上面四條軌道是兩端與一個內部點：有緩衝且已播、只有已播、停在末端、停在起點。渲染時什麼都不夾限——Vue 原樣畫 `ratio * 100`%，把夾限留給指標路徑與擁有它的播放器——所以 `0..1` 之外的比例必須由呼叫方修正，不是這個元件。

## 尺寸、停用與無障礙值

`size` 是 `"md"`（拖曳列的高度）或 `"sm"`（音量階梯的）；它以 `data-size` 落在根上，其餘交給樣式表。`disabled` 加上 `is-disabled` 並讓每個指標處理器無作用。`ariaLabel` 命名軌道——列傳「Seek」或「Volume」——而值永遠以百分比揭露：`aria-valuenow` 是 `aria-valuemin="0"` 與 `aria-valuemax="100"` 之間的 `Math.round(ratio * 100)`。

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };

export default () => (
  <div style={column}>
    <HkMediaSlider ratio={0.35} size="md" ariaLabel="Seek" />
    <HkMediaSlider ratio={0.35} size="sm" ariaLabel="Volume" />
    <HkMediaSlider ratio={0.35} disabled ariaLabel="Seek" />
    <HkMediaSlider ratio={0.5} ariaLabel="Stream position" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        MediaSlider { ratio: 0.35, size: MediaSliderSize::Md, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.35, size: MediaSliderSize::Sm, aria_label: Some("Volume".to_string()) }
        MediaSlider { ratio: 0.35, disabled: true, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.5, instance_key: "stream-position".to_string(), aria_label: Some("Stream position".to_string()) }
    }
}
```

`[D]` Rust 軌道加了 Vue 沒有的 prop：`instance_key` 把拖曳註冊進模組層級集合，所以同一頁的兩個滑桿永不共用拖曳——滑過音量條的拖曳拖曳不得發出音量比例。Vue 不需要它，因為每個實例在閉包裡保有自己的旗標。

## 拖曳，以及指標能去哪裡

Vue 在按壓時捕獲指標，並在 `window` 上追蹤 `pointermove` / `pointerup` / `pointercancel`，所以離開軌道的拖曳在放開之前持續發出。鏡像在根上綁**滑鼠**家族（`mousedown` / `mousemove` / `mouseup`），因為那裡的元件無法擁有視窗監聽器；後果是陳述出來的而不是藏起來：離開軌道的拖曳在指標回來之前停止發出、軌道外的釋放從按鈕狀態復原（`buttons == 0` 結束拖曳），而觸控螢幕不產生 `mousemove` 序列，所以**觸控拖曳不可用**——輕觸仍可拖曳。

得到的比例從量測到的軌道計算，不是從元素寬度的比例：Vue 是 `ratioFrom(clientX)`，Rust 是 `media_slider_ratio_from_pointer`，兩者都夾限進 `0..1`，而對過窄無法量測的軌道兩者都不回答，而不是發明一個位置。

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "420px" };
const position = ref(0.25);

export default () => (
  <div style={wrap}>
    <HkMediaSlider
      ratio={position.value}
      buffered={0.8}
      ariaLabel="Stream position"
      onUpdate:ratio={(ratio: number) => { position.value = ratio; }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{Math.round(position.value * 100)}%</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaSlider {
            instance_key: "stream-position".to_string(),
            ratio: 0.25,
            buffered: 0.8,
            aria_label: Some("Stream position".to_string()),
            on_update_ratio: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        }
        p { style: "margin:0;font-size:13px", "25%" }
    }
}
```

`update:ratio` 在按壓本身觸發，然後在拖曳期間持續觸發，所以宿主可以即時拖曳。`ratio` 在兩種形態都是受控的：滑桿從不移動自己的填充，它回報比例而由宿主寫回——那也是為什麼上面 Rust 那一對的 `on_update_ratio` 就是整個互動契約。

**快照限制。** Rust 圍欄畫出交給它的比例的靜止幀，什麼都不執行；上面那一對的 `on_update_ratio` 閉包永不被呼叫，而快照無法展示進行中的拖曳。

## 區間形態：跨一段的兩個把手

傳入 `ratioEnd` 後軌道變為區間：淺色選取帶取代填充，`ratio` 與 `ratioEnd` 處各出現一個可聚焦的把手（「起點」「終點」）。拖動任一把手不會越過另一個：起點釘在終點，終點釘在起點。按在軌道上會抓住較近的一端。方向鍵以 5% 步進聚焦端（按 Shift 為 1%）。不傳 `ratioEnd`，上面的單把手契約原樣不變。

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import { ref } from "vue";

export default () => {
  const from = ref(0.2);
  const to = ref(0.8);
  return (
    <div style={{ width: 320 }}>
      <HkMediaSlider
        ratio={from.value}
        ratioEnd={to.value}
        ariaLabel="Segment"
        onUpdate:ratio={(v) => (from.value = v)}
        onUpdate:ratioEnd={(v) => (to.value = v)}
      />
    </div>
  );
};
```

這是媒體段落（帶備註的 `from–to` 區間）所依託的形態；播放器暴露了兩個端點讀取所對的時鐘——見 [MediaPlayer](./media-player.md)。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `ratio` | `Number` | — | ✓ |
| `ratioEnd` | `Number` | `undefined` | — |
| `buffered` | `Number` | `0` | — |
| `disabled` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `size` | <code>String as () =&gt; "md" &#124; "sm"</code> | `"md"` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:ratio` | `number` |
| `update:ratioEnd` | `number` |

### Rust

**屬性** — `MediaSlider`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `instance_key` | `String` | `""` | Registry slot for the drag flag — one entry per slider instance (see the module header's state contract). |
| `ratio` | `f64` | `0.0` | Controlled position across the track, `0..1` (required upstream; `0.0` here because Rust props need a `Default`). |
| `buffered` | `f64` | `0.0` | Secondary (buffered) fill behind the played fill, `0..1`; the bar is only rendered above zero, exactly like Vue. |
| `ratio_end` | `Option<f64>` | `None` | The end of a selected range; `Some` turns the track into the range form (two thumbs and a selection band instead of the fill), exactly like Vue's `ratioEnd`. |
| `disabled` | `bool` | `false` | — |
| `aria_label` | `Option<String>` | `None` | `aria-label` (Vue: `ariaLabel`); omitted when `None`. |
| `size` | `MediaSliderSize` | `MediaSliderSize::Md` | — |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`: the control bar's `.hk-media-controls-seek` / `.hk-media-controls-vol` hooks ride here. |
| `on_update_ratio` | `Option<EventHandler<f64>>` | `None` | Emitted continuously while dragging (Vue: `update:ratio`). |
| `on_update_ratio_end` | `Option<EventHandler<f64>>` | `None` | Emitted while the END thumb of a range moves (Vue: `update:ratioEnd`). |

<!-- api:end -->

## 無障礙

- 單把手軌道的根是 `role="slider"`，帶 `aria-valuemin="0"`、`aria-valuemax="100"` 與由比例推導的 `aria-valuenow`，有傳 `ariaLabel` 時由它命名，否則無名——務必傳標籤。區間形態下根是 `role="group"`，取值在兩個把手上。
- 單把手軌道的 `tabindex` 是 `-1`：它是指標表面，**不是** Tab 停靠點，也沒有方向鍵步進。區間形態下兩個把手**是** Tab 停靠點（`tabindex="0"`、`role="slider"`）並回應方向鍵——`disabled` 時兩者都不再是。鍵盤使用者其餘時候經由擁有它的列的按鈕，或經由宿主自己的控制項達到同樣的意圖。
- `disabled` 以 `is-disabled` 類別加上無作用處理器表達；`div` 沒有原生停用狀態，而元件不設 `aria-disabled`，所以螢幕閱讀器聽到軌道是啟用的——停用軌道的宿主也該在旁邊說明原因。
- 緩衝車道是裝飾：它不帶文字、不帶角色、不帶無障礙名稱，所以螢幕閱讀器只聽到已播位置——那是使用者控制的位置。
- 單把手軌道上滑塊是樣式表畫出的裝飾——無 role、無名、無值（這些都在軌道上）；使用者聽到的值是 `aria-valuenow` 百分比，不是像素幾何。區間形態下兩個把手都是有名字有取值的真實 `role="slider"` 控制項。

## 相關元件

- [MediaControlBar](./media-control-bar.md) —— 把這條軌道掛載兩次（作為拖曳列與音量階梯）的播放控制。
