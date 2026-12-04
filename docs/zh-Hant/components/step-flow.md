---
title: StepFlow 步驟流程
icon: flag
component:
  layer: layer2
  group: navigation
  order: 80
  vue: HkStepFlow
  rust: StepFlow
---

# StepFlow 步驟流程

`HkStepFlow` 是多步驟表單或精靈內容體的容器：選填的步驟頁首綁在當前步驟上，位於一個帶方向感知滑動的舞台上方，替換一個步驟的內容。頁首就是 `HkTimeline` 步進器本身，所以「我在哪」那行與「回去那裡」的可負擔性來自應用其餘部分所用的同一個元件，而不是第二個略有不同的。

- 只要頁首——唯讀進度列或沒有內容體的可選步進器——請用 [HkTimeline](./timeline.md)。
- 完全沒有步驟模型、只交換兩塊內容的是 `HkCrossfade`；這個元件是同時推導、分階段並動畫頁首與交換的那一個。
- 剛好有步驟的設定對話框組合這個元件而不是重新實作交換；流程住在樣式表裡時，設定表面是該看的地方。

## 匯入

```tsx
import { HkStepFlow, type StepFlowSlotProps } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StepFlow, StepFlowProps, StepFlowSwap, TimelineStep, TimelineCollapse
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `StepFlow(StepFlowProps { … })`。每個 prop 在 Rust 都有預設值，所以 `rsx!` 裡沒有東西必填——`steps` 與 `current_key` 只在 Vue 一側必填（這裡是 `[]` 與 `""`）；`collapse` 預設 `auto`，而各內容體的編舞由宿主驅動（見最後一節）。

## 頁首與舞台

`steps` 是依序的流程（`key`、`label`，選填 `disabled`），而 `current_key` 命名在台上的步驟。頁首從那一對推導每個步驟的狀態，與 `HkTimeline` 完全一樣：當前之前的步驟是已完成，當前那個是作用中並帶 `aria-current="step"`，其餘是待處理。`timeline_clickable` 讓已完成的步驟可選並經由 `update:modelValue` 回報選取——那就是使用者走回先前步驟的方式。

`hide_timeline` 丟掉頁首只留舞台，用於步驟在別處命名的流程。`collapse` 原樣轉發給頁首；注意頁首只在 `collapse` 是 `always` 時才取它緊湊的三格視窗形式，因為 `auto` 需要一次流程不做的量測。

`direction` 驅動滑動：向前移動讓新內容體從前導側滑入，向後移動從尾端側滑入。在 TSX 裡元件從自己的索引歷史推導它；在 Rust 鏡像裡它是你交進來的 prop——`step_flow_direction_from_keys` 是要呼叫的推導。

```hikari tsx
import { HkStepFlow } from "@celestia-island/hikari";
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "account", label: "Account" },
  { key: "profile", label: "Profile" },
  { key: "review", label: "Review" },
];

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "520px" };

export default () => (
  <div style={column}>
    <HkTimeline steps={steps} currentKey="profile" clickable />
    <HkStepFlow steps={steps} modelValue="profile" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "account".to_string(), label: "Account".to_string(), ..Default::default() },
    TimelineStep { key: "profile".to_string(), label: "Profile".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
];
rsx! {
    StepFlow {
        steps: steps,
        current_key: "profile".to_string(),
        timeline_clickable: true,
        div { style: "display:grid;gap:8px;max-width:320px",
            span { "Name the workspace and pick its region." }
        }
    }
}
```

TSX 那半把流程放在它所託管的裸 [HkTimeline](./timeline.md) 旁邊——同樣三個步驟、同樣的當前 key，所以流程所渲染的頁首看得出來就是應用其餘部分所用的步進器。Rust 那半是流程在第二步，設了 `timeline_clickable` 好讓已完成的頁首步驟取它的按鈕契約；TSX 旁邊的裸 `HkTimeline` 就是流程所畫的同一個頁首。

## 交換：先滑動，再形變

步驟變更以兩個連續視窗播放。在**滑動**視窗裡舊內容體滑出而新內容體滑入，兩者一起帶走頁首，而宿主樣式表的高度被要求保持凍結；在**形變**視窗裡舊節點被回收，樣式表被交予它的新高度，好讓折疊（若有）單獨掃過。兩個視窗刻意分開：單一並行動畫讓手機 GPU 落後，並顯示為整區閃爍。

舞台的 `data-direction` 是 `forward` 或 `back`，而內容體類別為過渡分階段（滑動期間進來內容體上的 `hk-stepflow-enter-from`、離開那個上的 `hk-stepflow-leave-to`）。減少動態與沒有樣式表的宿主都瞬間安定，沒有滑動也沒有會活得比較久的計時器。

**[D]** Rust 鏡像就是那套編舞的純狀態機，不保留 Vue 的任何計時器、量測或 refs。它把整個交換當一個值接收：`swap`（`Some(StepFlowSwap::slide(leaving_key))` 開滑動視窗，`settle()` 移到形變視窗，`None` 是閒置）而它從 `leaving_children` 渲染離開的內容體。決定它的輔助項都匯出——`step_flow_begin_swap`、`step_flow_direction_from_keys`、`step_flow_bodies`、`step_flow_body_classes`——而 `step_flow_is_complete` / `step_flow_completed_count` 為宿主畫的任何完成可負擔性回答「流程完成了嗎」。**[D]** `data-body-id` 是 Vue 的單調掛載計數器，但鏡像沒有掛載身分，所以它改為攜帶內容體的階段序數（離開的內容體是 `0`，當前那個是 `1`）。**[D]** 帶量測高度差的 `hk-stepflow-swap` 自訂事件沒有 Rust 對應物：量測與樣式表都歸宿主。

```hikari tsx
import { HkStepFlow } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "account", label: "Account" },
  { key: "profile", label: "Profile" },
  { key: "review", label: "Review" },
];

const rule: CSSProperties = { maxWidth: "520px" };

export default () => (
  <div style={rule}>
    <HkStepFlow steps={steps} modelValue="review" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "account".to_string(), label: "Account".to_string(), ..Default::default() },
    TimelineStep { key: "profile".to_string(), label: "Profile".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
];
rsx! {
    StepFlow {
        steps: steps,
        current_key: "review".to_string(),
        direction: StepFlowDirection::Back,
        swap: Some(StepFlowSwap::slide("profile")),
        leaving_children: Some(rsx! {
            div { style: "padding:12px;background:#eef2f7;border-radius:8px", "Profile" }
        }),
        div { style: "padding:12px;background:#eef2f7;border-radius:8px", "Review" }
    }
}
```

Rust 那半是滑動中途，因此舞台上顯示兩個內容體——離開那個在前，以 `hk-stepflow-leave-to` 分階段。TSX 那半沒有等價的 prop：Vue 自己掛載與退役它的兩個內容體，連同關閉視窗的量測與計時器，所以它的舞台只在靜止時被觀察到。那也是為什麼本頁沒有交換的互動示範：每個值得展示的狀態都是過渡中途帧，而那些正是 Rust props 所控制的。

## 黏性頁首與宿主的分擔

`sticky_header` 把頁首釘在捲動宿主頂端，搭捲動釘住契約：頁首取 `hk-scroll-pin`、`data-side="top"` 與 `bleed`（預設）或 `offset` 的 `data-strategy`。最近的捲動宿主宣告 `data-pad-cover` 時 Vue 自己挑 `offset`；**[D]** Rust 鏡像把那個選擇當受控的 `sticky_strategy` prop 接收。

**[D]** 捲動釘住的樣式表本身在這一波沒有鏡像，所以 Rust 頁首發出標記但除非宿主出貨那一層，釘住否則貼齊。**[D]** 焦點處理也留在宿主：Vue 在第一個動畫帧之前模糊離開內容體裡聚焦的欄位（聚焦的 input 讓 Android 的自動填入面板在整個滑動中頻閃），同時刻意把焦點留在驅動變更的時間線步驟上，而那需要 `document.activeElement` 加一趟活 DOM 走訪，鏡像不做的。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<TimelineStep[]>` | — | ✓ |
| `modelValue` | `String` | — | ✓ |
| `hideTimeline` | `Boolean` | `false` | — |
| `timelineClickable` | `Boolean` | `false` | — |
| `stickyHeader` | `Boolean` | `false` | — |
| `collapse` | `String as PropType<TimelineCollapse>` | `"auto"` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**屬性** — `StepFlow`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `steps` | `Vec<TimelineStep>` | `[]` | The flow's steps, in order (Vue: required `steps`). |
| `current_key` | `String` | `""` | The step currently on stage (Vue: required `modelValue`). |
| `hide_timeline` | `bool` | `false` | Vue: `hideTimeline` — render the bodies without the header. |
| `timeline_clickable` | `bool` | `false` | Vue: `timelineClickable` — completed header steps become selectable. |
| `sticky_header` | `bool` | `false` | Vue: `stickyHeader` — pin the header to the scroll host's top. |
| `collapse` | `TimelineCollapse` | `TimelineCollapse::Auto` | Vue: `collapse`, forwarded to the header timeline (default `auto`). |
| `sticky_strategy` | `StepFlowPinStrategy` | `StepFlowPinStrategy::Bleed` | Vue's `pinStrategy` ref, as a controlled prop (see the file header). |
| `direction` | `StepFlowDirection` | `StepFlowDirection::Forward` | Direction of the last navigation (Vue: its own `direction` ref; derive it with `step_flow_direction_from_keys`). |
| `swap` | `Option<StepFlowSwap>` | `None` | The swap in flight (Vue: `swap` + `swapPhase`); `None` is `idle`. |
| `leaving_children` | `Option<Element>` | `None` | Body content for the step sliding out — Vue's keyed slot of the leaving step. |
| `children` | `Element` | `(empty)` | Body content for the current step — Vue's keyed slot of `modelValue`. |
| `on_change` | `Option<EventHandler<String>>` | `None` | Fired when the header timeline selects a completed step (Vue: `emit ("update:modelValue", key)`). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## 無障礙

- 頁首是真 `HkTimeline`：作用中步驟帶 `aria-current="step"`，而設了 `timeline_clickable` 時每個啟用步驟都是 `role="button"` 配 `tabindex="0"`，回應 Enter 與 Space 以及點擊。尚未完成的步驟留在 Tab 順序之外，所以鍵盤路徑只走使用者可以回去的步驟。
- 步驟內容體是沒有自己地標的純 `<div>`。因為內容體在變更時重新掛載，若流程對輔助技術要緊請自己播報變更——頁首的 `aria-current` 會移動，但沒有東西自動播報「四步中的第二步」。
- 除非 Enter 被界定到內容體，否則不要讓流程是按 Enter 送出的表單：時間線步驟是按鈕，而在其中按到游離的 Enter 會導覽而不是送出。
- 交換把焦點從內容體帶走：Vue 在第一個動畫帧之前模糊離開內容體裡聚焦的欄位，所以在步驟裡打字的鍵盤使用者導覽時失去那個欄位。請把確認放在內容體自己的按鈕裡而不是依賴欄位裡的 Enter，並在流程繼續時刻意移動焦點（到新步驟的第一個欄位）。減少動態下投影片被移除而交換瞬間安定，所以那個模糊是過渡僅剩的東西。
- 內容體被重新掛載的步驟是新子樹；若你程式化地把焦點送回它，請在交換安定之後而不是滑動期間做。

## 相關元件

- [HkTimeline](./timeline.md) —— 這個元件所託管的頁首，也是沒有內容體可交換時的正確選擇。
- `HkCrossfade` —— 兩個視圖沒有步驟模型地交換時所用的就地溶解。
- [ScrollPin](./scroll-pin.md) —— `sticky_header` 所搭的空白契約。
- [SectionCard](./section-card.md) —— 步驟流程通常所坐於其上的具名面板。
