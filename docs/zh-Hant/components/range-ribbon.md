---
title: 區段緞帶
icon: waves
component:
  layer: layer3
  group: canvas-visualization
  order: 320
  vue: HkRangeRibbon
---

# RangeRibbon 區段緞帶

`HkRangeRibbon` 是從一個宿主提供的序列投射出的雙層序列緞帶瀑布。上層（`data-layer="minimap"`）是緊湊條帶，把每條泳道的分段裁剪到**域**上畫出，永不跟隨視窗，所以你看的那一點永遠可定位；它擁有筆刷表面、視窗框、兩側外遮幕、兩個邊緣手柄與重設按鈕。下層（`data-layer="detail"`）是較高的泳道清單，聚焦在選取的視窗上，軌道歸一到那個視窗。

- 當長序列有你需要指出的結構時用它——一次重播的幀、一份排程的時槽、一次預算的回撤——而讀者必須從中挑一個子區段而又不失去整體。
- 緞帶**沒有內容詞彙**：`lanes` 是你的列結構，`segments` 是它的部分，`domain` 是它們所量測的軸（預設 `[0, 1]`，即熟悉的 0%…100%）。
- `minimal` 模式是沒有泳道列也沒有細節層的裸雙手柄範圍條，用於表單值而不是圖表。單純的進度量是 `HkProgressBar`；時序圖是 [TrendChart](./trend-chart.md)。

## 匯入

```tsx
import {
  HkRangeRibbon,
  type RibbonLane,
  type RibbonSegment,
  type RibbonTone,
} from "@celestia-island/hikari";
```

`HkRangeRibbon`**沒有 Rust 對應物**：crate 不附 `RangeRibbon`，所以 Rust 頁面只能藉託管 Vue 島得到這條條。下面三節因此全是 TSX 圍欄。

## 泳道、分段與域軸

一條泳道是 `{ key, label }`，一個分段是 `{ id, lane, start, end, label }`，加上選填的 `tone`（`success` / `secondary` / `warning` / `error` / `muted`）、`status`（`pending` / `error`）、以 `data-kind` 轉發供樣式鉤子用的自由格式 `kind`，以及懸停或聚焦時顯示的 `tip` 卡（`{ title, lines? }`）。

`start` 與 `end` 是**呼叫方域軸上的絕對座標**，永不是縮放後視圖的分數。`[0.35, 0.67]` 的視窗讓細節從 0 開始、在 100% 結束，不論域怎麼放；用預設軸時那些座標就是熟悉的 35%…67%。域之外的內容被裁掉，而域之內內容沒填滿的空間保持空白——10% 的前導就是單純的空白前導。

```hikari tsx
import { HkRangeRibbon, type RibbonLane, type RibbonSegment } from "@celestia-island/hikari";
import { ref } from "vue";

const lanes: RibbonLane[] = [
  { key: "edge-eu", label: "edge-eu" },
  { key: "edge-us", label: "edge-us" },
  { key: "edge-apac", label: "edge-apac" },
];

const segments: RibbonSegment[] = [
  { id: "eu-1", lane: "edge-eu", start: 0, end: 0.22, label: "deploy", tone: "success" },
  { id: "eu-2", lane: "edge-eu", start: 0.22, end: 0.35, label: "drain", tone: "warning" },
  { id: "eu-3", lane: "edge-eu", start: 0.35, end: 0.72, label: "steady", tone: "success" },
  { id: "us-1", lane: "edge-us", start: 0.05, end: 0.28, label: "deploy", tone: "success" },
  { id: "us-2", lane: "edge-us", start: 0.4, end: 0.48, label: "incident", tone: "error", status: "error" },
  { id: "us-3", lane: "edge-us", start: 0.48, end: 0.9, label: "steady", tone: "success" },
  { id: "apac-1", lane: "edge-apac", start: 0.12, end: 0.6, label: "ramp", tone: "secondary" },
  { id: "apac-2", lane: "edge-apac", start: 0.6, end: 1, label: "steady", tone: "success" },
];

const window = ref<number[] | null>([0.3, 0.55]);

export default () => (
  <div style={{ width: "720px" }}>
    <HkRangeRibbon
      lanes={lanes}
      segments={segments}
      window={window.value}
      onWindowChange={(next: [number, number] | null) => { window.value = next; }}
    />
  </div>
);
```

`window` 在你傳時受控、完全省略（`undefined`）時不受控，而 `window === null` 是受控的完整視圖。因為發出的值永遠在域座標裡，你可以原樣用它篩自己的列清單——宿主一側不用重新縮放。

## 筆刷、鍵盤與重設

在條帶上拖曳以筆刷新視窗、拖任一邊緣手柄調整大小，並用重設按鈕、條帶上雙擊、緞帶內任何地方的 Escape，或範圍表面（條帶、手柄或重設按鈕）持有焦點時的 Home 重設。條帶自己是可聚焦的 `role="slider"`：方向鍵滑動視窗，Shift 加方向鍵調整大小，每步軸跨度的 5%。每個手柄是自己的 slider，只挪自己的邊。

`minWindow` 是以域單位計的視窗寬度地板（預設 `0.02`），封頂於軸跨度。`windowEnabled={false}` 是終止開關：緞帶變成靜態的全域視圖，提供的視窗被忽略，而每個視窗可負擔性——手柄、遮幕、重設——都消失。

```hikari tsx
import { HkRangeRibbon, type RibbonLane, type RibbonSegment } from "@celestia-island/hikari";
import { ref } from "vue";

const lanes: RibbonLane[] = [
  { key: "cpu", label: "cpu" },
  { key: "io", label: "io" },
];

const tones = ["success", "warning", "error", "secondary"] as const;
const segments: RibbonSegment[] = lanes.flatMap((lane, laneIndex) =>
  Array.from({ length: 14 }, (_, i) => ({
    id: `${lane.key}-${i}`,
    lane: lane.key,
    start: i / 14,
    end: (i + 1) / 14,
    label: `${lane.label} ${i + 1}`,
    tone: tones[(i + laneIndex) % tones.length],
    tip: { title: `${lane.label} slot ${i + 1}`, lines: [`${Math.round((i / 14) * 100)}% – ${Math.round(((i + 1) / 14) * 100)}%`] },
  })),
);

const window = ref<number[] | null>(null);
const selected = ref<string | null>(null);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "640px" }}>
    <HkRangeRibbon
      lanes={lanes}
      segments={segments}
      window={window.value}
      selectedId={selected.value}
      minWindow={0.08}
      onWindowChange={(next: [number, number] | null) => { window.value = next; }}
      onSelect={(id: string) => { selected.value = id; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      {window.value ? `window ${window.value[0].toFixed(2)} – ${window.value[1].toFixed(2)}` : "no window (full view)"}
      {selected.value ? ` · selected ${selected.value}` : ""}
    </p>
  </div>
);
```

一個分段是帶 `tabindex={0}` 的 `role="button"`，在點擊與 Enter 或 Space 時發出 `select`，所以讀者需要的兩條通道——挑一段範圍、挑一個分段——都存在。`selectedId` 歸宿主：把 id 傳回去，那個分段就畫成已選。

## 軸、`headroom` 與最小模式

`domain` 是所有東西所量測的軸。它會被淨化：兩個有限數且跨度為正、顛倒的對會排序，其他任何東西（不是陣列、非有限成員、零寬）回落到單位軸。200% 預算（`[0, 2]`）、置中軸（`[-0.5, 1.5]`）或縮放到關注區（`[0.2, 0.8]`）就是這樣表達的。

`headroom` 是尾端軸情形的**已棄用**簡寫：正值表示軸是 `[0, 1 + headroom]`，所以「110%」讀法就是 `headroom={0.1}`，而有效的 `domain` 勝過它。它原始碼相容於舊 prop，但刻意**不**行為相容：沒有特殊的尾端夾限，整條緞帶把 `[0, 1 + headroom]` 讀作它的座標系，所以原本保留的尾端變成可選軸，而重設狀態是軸端——不是內容 100%。新程式碼請傳 `domain`。

`minimal` 壓下 minimap 泳道列與整個細節層，同時在總覽容器裡保留裸條。該模式下 `segments` 與 `selectedId` 被忽略——沒有分段 DOM 可選——而握把只在視窗非 null 時繪出，所以受控的「全選」讀法要用預設域上的 `window={[0, 1]}`。

```hikari tsx
import { HkRangeRibbon } from "@celestia-island/hikari";
import { ref } from "vue";

const low = ref(0);
const high = ref(1);

export default () => (
  <div style={{ display: "grid", gap: "16px", width: "420px" }}>
    <HkRangeRibbon
      minimal
      lanes={[]}
      segments={[]}
      domain={[0, 1]}
      window={[low.value, high.value]}
      onWindowChange={(next: [number, number] | null) => {
        if (!next) { low.value = 0; high.value = 1; return; }
        low.value = next[0];
        high.value = next[1];
      }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      budget window {Math.round(low.value * 100)}% – {Math.round(high.value * 100)}%
    </p>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `lanes` | `Array as PropType<RibbonLane[]>` | — | ✓ |
| `segments` | `Array as PropType<RibbonSegment[]>` | — | ✓ |
| `selectedId` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `window` | <code>Array as PropType&lt;number[] &#124; null&gt;</code> | `undefined` | — |
| `windowEnabled` | `Boolean` | `true` | — |
| `minWindow` | `Number` | `MIN_WINDOW_FALLBACK` | — |
| `domain` | <code>Array as PropType&lt;number[] &#124; null&gt;</code> | `undefined` | — |
| `headroom` | `Number` | `0` | — |
| `minimal` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `select` | `string` |
| `windowChange` | <code>WindowRange &#124; null</code> |

<!-- api:end -->

## 無障礙

- 條帶是 `role="slider"`，帶 `aria-orientation="horizontal"`、`aria-valuemin` / `aria-valuemax` / `aria-valuenow` 與命名兩端的 `aria-valuetext`（「35% – 67%」），由 `aria-label`（「Observation range」）命名，並由一個帶拖曳指示的提示元素描述。`windowEnabled={false}` 時它變成 `aria-disabled="true"` 而 tabindex 降到 `-1`。
- 兩個邊緣手柄各是自己的 `role="slider"`，名為「Window start」與「Window end」，各有自己的 min / max / now，所以這一對無法被默默互推過去。
- 分段是 `role="button"` 並取焦點：Enter 與 Space 發出 `select`，而懸停或聚焦分段會把它的提示卡浮成 `role="tooltip"`。提示是裝飾——分段自己的標籤才是無障礙名稱。
- 緞帶沒有視窗也沒有進行中的拖曳時，Escape 交還給宿主，所以緞帶上方的對話框仍能在第一次 Escape 關閉。Home 只在範圍表面自己持有焦點時重設，那讓聚焦分段的原生 Home 行為保持完整。
- 標籤欄由 JS 量測並發布為根 CSS 變數，所以兩層從同一個行內 x 開始；對標籤設定樣式的宿主，只要不隱藏它們就保得住對齊。

## 相關元件

- [TrendChart](./trend-chart.md) —— 同一個視窗想法作為圖表，當讀者需要值的形狀而不是序列的結構時。
