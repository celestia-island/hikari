---
title: Timeline 時間線
icon: milestone
component:
  layer: layer2
  group: navigation
  order: 90
  vue: HkTimeline
  rust: Timeline
---

# Timeline 時間線

`HkTimeline` 是設計系統的步進器：以行的方式（或直欄）排列的步驟，每個相對單一當前 key 是已完成、作用中或待處理，以連接線串接，而已完成步驟可選填可選取。它的指示器同時是位置標記——已經在你身後的步驟顯示勾選，否則顯示步驟號。

- 它是**步驟**步進器，不是事件流：它顯示在固定序列中的進度。Rust 鏡像的模組註記在記錄退役的 `TimelineItem` 事件流外殼被這個步進器表面取代時就這麼說，而畫出帶日期事件清單的較舊聚合頁正是這個元件*不是*的形狀。
- `HkTimeline` 也是 `HkStepFlow` 所託管的頁首，所以驅動交換內容體的步進器屬於 [StepFlow](./step-flow.md)，而不是在這裡手工組裝。crate 另外的 `Stepper` 是不同的步驟條——自己的 `hk-step*` 類別家族、純 `current` / `total` 對、沒有逐步驟名稱——而它不是這個元件的第二個名字。
- 頁首放在頁面內容之上；區域捲動時要保持可見的內容，釘住契約是 [ScrollPin](./scroll-pin.md)。

## 匯入

```tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
```

```rust
use hikari_components::*;          // Timeline, TimelineProps, TimelineStep, TimelineOrientation
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `Timeline(TimelineProps { … })`。在 `rsx!` 裡每個 prop 都可以省略；`current_key` 於是預設空字串，那不匹配任何步驟並讓每個步驟待處理——Vue 在 `currentKey` 什麼都沒命名時有同樣的形狀。

上面 TSX 匯入的那兩行值得一記，因為它們不對稱。`HkTimeline` 從套件根再匯出，但步驟型別不是：barrel 只匯出元件的 `default` 綁定，所以 `TimelineStep`（與 `TimelineCollapse`）來自元件自己的模組路徑 `@celestia-island/hikari/components/HkTimeline`，而套件的 `./components/*` 子路徑匯出涵蓋它。根層級的 `import type { TimelineStep } from "@celestia-island/hikari"` 會讓 `vue-tsc` 失敗，錯誤是 `TS2305: Module '"@celestia-island/hikari"' has no exported member 'TimelineStep'.`。

## 從當前 key 推導狀態

每個狀態都只從 `current_key` 推導：它之前的步驟是 `completed` 並在指示器畫勾選，在它那裡的 `active` 並帶 `aria-current="step"`，之後的 `pending` 並畫 1 起算索引。只有最後一步標 `data-last`，其他每步之後都帶連接線。

`orientation` 把同一個步進器變成直欄——`horizontal`（預設）或 `vertical`——連接線跟著軸走。

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "draft", label: "Draft" },
  { key: "review", label: "Review" },
  { key: "publish", label: "Publish" },
];

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "560px" };

export default () => (
  <div style={column}>
    <HkTimeline steps={steps} currentKey="review" />
    <HkTimeline steps={steps} currentKey="review" orientation="vertical" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "draft".to_string(), label: "Draft".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "publish".to_string(), label: "Publish".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:24px;max-width:560px",
        Timeline { steps: steps.clone(), current_key: "review".to_string() }
        Timeline {
            steps: steps,
            current_key: "review".to_string(),
            orientation: TimelineOrientation::Vertical
        }
    }
}
```

## 可點擊步驟

`clickable` 時，已完成且未停用的步驟變成可作用：它取 `data-clickable`、`role="button"` 與 `tabindex="0"`，並在被點擊或在其上按 Enter / Space 時回報自己的 key。其他什麼都不聽——作用中步驟與待處理步驟完全不帶處理器，所以步進器只能往回移動到使用者已經做完的工作。非可點擊步進器裡沒有步驟可作用，所以它完全不加 Tab 停靠點。

`disabled` 是不隱藏步驟卻把它擋在那條路徑之外的東西：下面的樣本有一個還不能造訪的 `Archive` 步驟，所以它在流程裡可讀並維持不可點。Rust 那一半是同一個步進器，鍵盤面向的屬性就位，因為快照永不觸發處理器。

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";

const steps: TimelineStep[] = [
  { key: "draft", label: "Draft" },
  { key: "review", label: "Review" },
  { key: "publish", label: "Publish" },
  { key: "archive", label: "Archive", disabled: true },
];

export default () => <HkTimeline steps={steps} currentKey="publish" clickable />;
```

```hikari rust
let steps = vec![
    TimelineStep { key: "draft".to_string(), label: "Draft".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "publish".to_string(), label: "Publish".to_string(), ..Default::default() },
    TimelineStep {
        key: "archive".to_string(),
        label: "Archive".to_string(),
        disabled: true,
        ..Default::default()
    },
];
rsx! {
    Timeline { steps: steps, current_key: "publish".to_string(), clickable: true }
}
```

## 緊湊視窗，以及兩種形態的差異

`collapse` 決定列放不進宿主時步進器做什麼：`always` 渲染緊湊視窗形式（前、當前、下一步驟作為三個固定格，仍藏著步驟的那一側淡化掉連結覆蓋）、`never` 永遠渲染完整列，而 `auto` 先量測。視窗只在步驟比它顯示得下的多時才有意義——三步的時間線就是它自己的視窗，不論 `collapse` 說什麼都留在完整模式。

**[D]** `auto` 是兩種形態唯一無法共用的欄。Vue 以 `ResizeObserver` 下的離屏 `max-content` 複製量列的自然寬度，再次展開前有 16px 滯後。Rust 鏡像什麼都不量：`collapsed` 是宿主回報的**受控 prop**，所以 `auto` 只在宿主這麼說之後才啟用視窗。**[D]** `nav_dir`（緊湊視窗掃過的方向）同樣是 prop 而不是索引歷史；`None` 讓 `data-dir` 缺席，所以首繪什麼都不動畫——正是 Vue 的契約。**[D]** `TimelineStep::icon` 在兩個型別上都存在但兩個渲染器都不渲染它；它只為型別對等而攜帶。

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "one", label: "Start" },
  { key: "two", label: "Build" },
  { key: "three", label: "Review" },
  { key: "four", label: "Ship" },
  { key: "five", label: "Done" },
];
const narrow: CSSProperties = { width: "260px" };

export default () => (
  <div style={narrow}>
    <HkTimeline steps={steps} currentKey="three" collapse="always" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "one".to_string(), label: "Start".to_string(), ..Default::default() },
    TimelineStep { key: "two".to_string(), label: "Build".to_string(), ..Default::default() },
    TimelineStep { key: "three".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "four".to_string(), label: "Ship".to_string(), ..Default::default() },
    TimelineStep { key: "five".to_string(), label: "Done".to_string(), ..Default::default() },
];
rsx! {
    div { style: "width:260px",
        Timeline {
            steps: steps,
            current_key: "three".to_string(),
            collapse: TimelineCollapse::Always,
            nav_dir: Some(TimelineNavDir::Forward)
        }
    }
}
```

`collapse="always"` 是視窗的可移植形式：它不需要量測，所以兩個樣本在宿主不必回報 `collapsed` 之下相符。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<TimelineStep[]>` | — | ✓ |
| `currentKey` | `String` | — | ✓ |
| `orientation` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `clickable` | `Boolean` | `false` | — |
| `collapse` | `String as PropType<TimelineCollapse>` | `"auto"` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `select` | `string` |

### Rust

**屬性** — `Timeline`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `steps` | `Vec<TimelineStep>` | `[]` | The steps, in flow order (required upstream; empty renders no steps). |
| `current_key` | `String` | `""` | Key of the current step (required upstream; `""` matches nothing). |
| `orientation` | `TimelineOrientation` | `TimelineOrientation::Horizontal` | — |
| `clickable` | `bool` | `false` | Completed steps become selectable (`data-clickable`, `role="button"`). |
| `collapse` | `TimelineCollapse` | `TimelineCollapse::Auto` | — |
| `collapsed` | `bool` | `false` | Host-reported overflow: Vue computes this from a `ResizeObserver` + offscreen `max-content` probes; the mirror takes it as a controlled prop (see the file header's state contract). |
| `nav_dir` | `Option<TimelineNavDir>` | `None` | Direction of the last step change (Vue derives it from its own index history); `None` keeps `data-dir` absent, so nothing animates. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fired with the step key when a completed, enabled step is activated (Vue: `select`). |

<!-- api:end -->

## 無障礙

- 作用中步驟帶 `aria-current="step"`，那是讓螢幕閱讀器使用者不必讀每個標籤就能在流程裡定位的東西。
- 指示器是 `aria-hidden="true"` 而裡面的數字或勾選是裝飾；步驟的無障礙名稱是它的標籤文字，所以請按它們是什麼命名步驟，不是按位置。
- 可點擊步進器裡已完成步驟取 `role="button"`、`tabindex="0"` 與 Enter / Space 處理；不能選取的步驟不在 Tab 順序裡，所以純資訊性步進器完全不加鍵盤停靠點。
- `disabled` 步驟留在清單裡且保持可讀：它是無作用，不是隱藏，所以流程的形狀活過一道閘。
- 緊湊視窗裡連結覆蓋是 `aria-hidden="true"`；三個格仍帶同樣的狀態與同樣的 `aria-current` 標記，所以縮減視圖不失去語意——只有不在畫面上的步驟被省略。

## 相關元件

- [HkStepFlow](./step-flow.md) —— 步進器作為步驟之間交換之內容體的頁首。
- [Stepper](./stepper.md) —— crate 另一個步驟條：`current` / `total` 對上的編號盒，沒有逐步驟名稱或選取。
- `HkCrossfade` —— 沒有步驟模型的視圖交換所用的就地溶解。
- [ScrollPin](./scroll-pin.md) —— 把頁首釘在捲動區域上。
- [SectionCard](./section-card.md) —— 設定頁上步進器通常所坐於其上的具名面板。
