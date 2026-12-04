---
title: RangeRibbon 区段缎带
icon: waves
component:
  layer: layer3
  order: 320
  vue: HkRangeRibbon
---

# RangeRibbon 区段缎带

`HkRangeRibbon` 是一条序列缎带瀑布图，由宿主提供的一条序列投影出上下两层。上层（`data-layer="minimap"`）是一条紧凑的色带，把每条泳道的区段裁剪到**值域**之后画出来，从不跟随窗口，所以你正在看的位置始终找得到；刷选面、窗口框、两侧的外遮罩、两个边缘手柄与重置按钮都归它。下层（`data-layer="detail"`）是更高的泳道列表，聚焦在选中的窗口上，轨道也归一化到那个窗口。

- 当一条长序列有你想指出来的结构——一次回放的帧、一份排期的时隙、一笔预算的消耗轨迹——而读者必须从中挑出一个子区间又不想丢掉全貌时，用它。
- 缎带**没有自己的内容词汇**：`lanes` 是你的行结构，`segments` 是它的组成部分，`domain` 是它们被度量的那个轴（默认 `[0, 1]`，也就是熟悉的 0%…100%）。
- `minimal` 模式是只有双向手柄的裸区间条，没有泳道行、也没有详情层，用于表单取值而不是图表。单纯的进度量是 `HkProgressBar`；时间序列图是 [TrendChart](./trend-chart.md)。

## 导入

```tsx
import {
  HkRangeRibbon,
  type RibbonLane,
  type RibbonSegment,
  type RibbonTone,
} from "@celestia-island/hikari";
```

`HkRangeRibbon` **没有 Rust 对应物**：crate 不带 `RangeRibbon`，所以 Rust 页面只有承载 Vue 岛才能拿到这条条。也正因为这样，下面三节都是 TSX 围栏。

## 泳道、区段与值域轴

一条泳道是 `{ key, label }`，一个区段是 `{ id, lane, start, end, label }`，外加可选的 `tone`（`success` / `secondary` / `warning` / `error` / `muted`）、`status`（`pending` / `error`）、一个自由形式的 `kind`（作为 `data-kind` 透传出去，供样式挂钩使用），以及一张在悬停或聚焦时显示的 `tip` 卡片（`{ title, lines? }`）。

`start` 与 `end` 是**调用方值域轴上的绝对坐标**，绝不是放大后视图的比例。窗口 `[0.35, 0.67]` 会把详情层从 0 画到 100%，无论值域落在哪里；在默认轴上，这些坐标就是熟悉的 35%…67%。值域之外的内容被裁掉，值域之内内容没填满的空间保持空白——10% 的前导就只是空白前导。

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

`window` 在你传入时是受控的、整个省略（`undefined`）时是非受控的，而 `window === null` 是受控的全景视图。因为发出的值总是值域坐标，你可以原样拿它去筛自己的行列表——宿主一侧不需要重新标定。

## 刷选、键盘与重置

在色带上拖拽可以刷出一个新窗口，拖任一边缘手柄可以调整它的大小，重置则可以用重置按钮、双击色带、在缎带内任意位置按 Escape，或在区间面（色带、手柄或重置按钮）持有焦点时按 Home。色带本身是一个可聚焦的 `role="slider"`：方向键滑动窗口，Shift 加方向键调整大小，步长是轴跨度的 5%。每个手柄都是自己的 slider，只推动它那一边。

`minWindow` 是窗口宽度以值域单位计的下限（默认 `0.02`），上限夹到轴跨度。`windowEnabled={false}` 是总开关：缎带变成静态的全值域视图，传入的窗口被忽略，所有窗口相关的可供性——手柄、遮罩、重置——全部消失。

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

一个区段是 `role="button"` 加 `tabindex={0}`，在点击、回车或空格时发出 `select`，所以读者需要的两条通道——挑一个区间、挑一个区段——都在。`selectedId` 归宿主所有：把 id 传回去，那个区段就画成选中态。

## 轴、`headroom` 与 minimal 模式

`domain` 是度量一切的轴。它会被清洗：两个跨度为正的有限数，颠倒的一对会被排序，其他任何东西（不是数组、成员非有限、宽度为零）都回落到单位轴。200% 的预算（`[0, 2]`）、居中的轴（`[-0.5, 1.5]`）或者放大到关注的窗口（`[0.2, 0.8]`），都是这样表达的。

`headroom` 是尾部轴情形的**已废弃**简写：正值表示轴为 `[0, 1 + headroom]`，所以「110%」的读法是 `headroom={0.1}`，而一个合法的 `domain` 会胜过它。它与旧 prop 源代码兼容，却刻意**不**行为兼容：没有专门的尾部夹取，整条缎带都把 `[0, 1 + headroom]` 当作它的坐标系，于是旧的保留尾部变成了可选的轴，重置状态落在轴末端——而不是内容的 100%。新代码应当传 `domain`。

`minimal` 会去掉缩略图的泳道行与整个详情层，只把裸条留在总览容器里。该模式下 `segments` 与 `selectedId` 被忽略——没有可选择的区段 DOM——而两个抓手只为非空窗口上色，所以受控的「全选」读法应当在默认值域上给 `window={[0, 1]}`。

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

**Props**

| Name | Type | Default | Required |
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

**Emits**

| Event | Payload |
| --- | --- |
| `select` | `string` |
| `windowChange` | <code>WindowRange &#124; null</code> |

<!-- api:end -->

## 无障碍

- 色带是 `role="slider"`，带 `aria-orientation="horizontal"`、`aria-valuemin` / `aria-valuemax` / `aria-valuenow`，以及一个点明两端窗口的 `aria-valuetext`（"35% – 67%"），由 `aria-label`（"Observation range"）命名，并由一个承载拖拽说明的提示元素描述。`windowEnabled={false}` 时它变成 `aria-disabled="true"`，tabindex 降到 `-1`。
- 两个边缘手柄各自是自己的 `role="slider"`，分别命名为 "Window start" 与 "Window end"，各带自己的 min / max / now，所以这一对不可能被悄悄推过头。
- 区段是 `role="button"` 并取得焦点：回车与空格发出 `select`，悬停或聚焦一个区段会以 `role="tooltip"` 浮出它的提示卡片。提示是装饰——区段自己的 label 才是可访问名。
- 当缎带没有窗口、也没有进行中的拖拽时，Escape 会交还给宿主，所以缎带上方的对话框仍然能在第一次 Escape 时关闭。只有区间面本身持有焦点时 Home 才会重置，这保住了已聚焦区段原生的 Home 行为。
- 标签栏由 JS 测量并发布为根节点的 CSS 变量，所以两层都从同一个内联 x 开始；对标签做覆盖样式的宿主，只要不把标签藏起来，就能保住这个对齐。

## 相关组件

- [TrendChart](./trend-chart.md)——同样的窗口思路，只是画成图表，用于读者需要的是取值的形状而不是序列的结构的时候。
