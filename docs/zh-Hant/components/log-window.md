---
title: 日誌視窗
icon: logs
component:
  layer: layer3
  group: window-desktop
  order: 460
  vue: HkLogWindow
  rust: LogWindow
---

# LogWindow 日誌視窗

`HkLogWindow` 是帶標籤頁的服務日誌檢視器：一個標籤條壓在各自獨立的行緩衝上、一個暫停開關、一個自動捲動開關、一個複製控制項與一個清除控制項，全在固定高度的捲動內容體裡。**行是 props**——呼叫方持續附加——而元件從不擁有緩衝：clear 發出 `clearTab(key)` 讓宿主重設該標籤，而複製讀取當前標籤串接後的行。

Vue 一側檢視器*就是*模態：它在內容體外面渲染 `HModal`，並從宿主取 `modelValue` / `title` / `width`。Rust 形態只渲染內容體，把視窗外觀留給呼叫方——內容體相同，框架不同。

- 沒有標籤頁、沒有控制項、沒有模態的單一活尾巴是 Rust 的 `InfiniteTail` / [Terminal](./terminal.md)；日誌檢視器要的是標籤頁與控制項。
- *就是*表面的終端機（xterm、鍵盤輸入、影像協定）是 [HkTerminal](./terminal.md)——這個元件是已收集行的唯讀檢視器。
- 會自我分類的彩色條目不是這個元件的事：它只分類它畫出來的東西（見下）。

## 匯入

```tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LogWindow, LogTab, LogLevel
use hikari_components::prelude::*; // LogWindowProps, rsx!, VNode
```

`HkLogWindow` 是 barrel 的具名匯出（舊別名 `HLogWindow` 與 `HLogTab` 型別也是）。Rust 形態是普通函式 `LogWindow(LogWindowProps { … })`；`LogTab` 與 `LogLevel` 是 crate 根名字，**不在** prelude，而 `LogWindowProps` 在。

## 標籤頁、作用中標籤與層級類別

`tabs` 是 `{ key, title, lines }` 的有序清單——Vue 是陣列 prop，Rust 是 `Vec<LogTab>`。作用中標籤在 Vue 是**被閉包捕捉的本機值**（`ref<string>`），並帶一個 watcher：清單不再包含它時重設到第一個標籤，清單清空時重設為無。那個 watcher 立即執行，所以第一個標籤從首次渲染就是作用中的。切換標籤會尾跳躍到新緩衝的底部，因為日誌檢視器就是為此而存在。

行嚴重度是推導的，不是提供的：`levelOf` 把行轉大寫並取第一個符合——`ERROR` → `error`、`WARN` → `warn`、`DEBUG` 或 `TRACE` → `debug`、其他 → `info`——而條目得到 `s-log-entry s-log-entry-{level}`。鏡像以同樣的順序把同一分類器移植為 `log_level_of`。

**[D] 鏡像加了一個篩選。** `levels: Option<Vec<LogLevel>>` 只保留列出的層級；`None` 或空清單保留一切（清空選擇器永不讓視窗空白）。Vue 沒有這個 prop——它分類一行卻從不隱藏它。所以在 Rust 一側，篩選後的視圖所畫的 `s-log-entry` 列比該標籤的緩衝少，而複製負載仍來自**未篩選**的緩衝（`log_copy_text(active_lines)`），那對「複製這個標籤」是誠實行為，但在你於其上建日誌篩選介面之前值得知道。

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const paused = ref(false);
const tabs = ref<HLogTab[]>([
  { key: "api", title: "api", lines: ["INFO ready", "WARN slow"] },
]);

export default () => (
  <HkLogWindow
    v-model={open.value}
    v-model:paused={paused.value}
    tabs={tabs.value}
    height="180px"
    onClearTab={(key: string) => {
      tabs.value = tabs.value.map((tab) => (tab.key === key ? { ...tab, lines: [] } : tab));
    }}
  />
);
```

```hikari rust
let tabs = vec![
    LogTab { key: "api".to_string(), title: "api".to_string(), lines: vec!["INFO ready".to_string(), "WARN slow".to_string()] },
];
rsx! {
    LogWindow { model_value: true, tabs, height: "180px".to_string() }
}
```

這張卡片唯一無法誠實展示的是 Vue 模態：預覽裡 TSX 形態渲染在 `HModal` 內，所以卡片開成一個帶標題列與寬度的完整日誌*視窗*，而 Rust 卡片是 180px 的裸 `div.s-log-viewer`。同樣的內容體，不同的框架——那是本頁第一個差異。

## 自動捲動、跟隨與暫停開關

`autoscroll` 在 Vue 是本機 `ref(true)`，在鏡像是受控 `bool`（預設 `true`）。兩者不是同一條線：Vue 的 `autoFollow` prop 是 `autoscroll && !paused`，而它的 `HScrollContainer` 實作釘住——使用者待在底部附近時視窗區跟著最新的行，暫停則解除釘住。鏡像沒有捲動引擎，所以它計算同樣的上膛規則（`log_follow_active`）並把它作為捲動區上的 `data-follow="true" | "false"` 揭露；當 `max_lines` 界定清單時，它也只畫尾端視窗，所以跟隨中的檢視器在任何捲動效果下仍顯示最新的行。

`paused` 在 Vue 一側是**可選受控**的：prop 種下本機 ref、watcher 從它重新同步，而開關以次值發出 `update:paused` 並自己寫 ref。在鏡像裡 `paused: bool` 就是狀態——開關經由 `on_pause_toggle` 回報次值，翻轉歸呼叫方。暫停時暫停控制項帶 `data-active="true"`，它的標題從「Pause」翻成「Resume」；自動捲動保留自己的 `data-active`。

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const paused = ref(true);
const tabs: HLogTab[] = [
  {
    key: "engine",
    title: "engine",
    lines: [
      "INFO boot: 12 modules",
      "DEBUG loading uuid=8c1a",
      "WARN retry 2/3 in 400ms",
      "ERROR upstream 503",
    ],
  },
];

export default () => (
  <HkLogWindow
    v-model={open.value}
    v-model:paused={paused.value}
    tabs={tabs}
    height="150px"
    title="Service logs"
    width="34rem"
  />
);
```

```hikari rust
let tabs = vec![LogTab {
    key: "engine".to_string(),
    title: "engine".to_string(),
    lines: vec![
        "INFO boot: 12 modules".to_string(),
        "DEBUG loading uuid=8c1a".to_string(),
        "WARN retry 2/3 in 400ms".to_string(),
        "ERROR upstream 503".to_string(),
    ],
}];
rsx! {
    LogWindow {
        model_value: true,
        tabs,
        paused: true,
        autoscroll: true,
        height: "150px".to_string(),
    }
}
```

這一對刻意在兩側都**暫停**，所以快照穩定而不是一條移動的尾巴：Rust 卡片顯示帶 `data-active="true"` 的暫停控制項、作用中的自動捲動控制項，以及帶 `data-follow="false"` 的區域（`follow` 是 `autoscroll && !paused`）。四種條目型別在兩者都看得見：四行產生的 `s-log-entry-info`、`-debug`、`-warn` 與 `-error`，由同一條首符合規則分類。

## 複製、清除與誠實的回饋

複製與清除在**作用中標籤沒有行時都停用**（兩種形態的按鈕上都是 `disabled=""`）。複製以 `"\n"` 串接行並交給剪貼板；清除發出作用中標籤的 key，別的什麼都不做。行數變更會重新評估兩顆按鈕，所以清空緩衝的宿主會看到它們變成停用，不需額外接線。

複製回饋正是兩種形態真正不同的地方，而它是執行期事實，不是樣式選擇：Vue 經由 `useClipboardWithToast(useToast())` 複製，所以複製控制項的提示**永不**翻成「Copied」——輕提示是唯一訊號（雙訊號複製控制項是刻意退役的）。鏡像沒有剪貼板 API，所以 `on_copy` 把串接後的文字交給宿主，面容保持不變。想要回饋的 Rust 宿主渲染家族的 `ToastComponent` 並自己顯示結果。

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const tabs = ref<HLogTab[]>([
  { key: "worker", title: "worker", lines: [] },
  { key: "cron", title: "cron", lines: ["INFO tick 12:04", "INFO tick 12:05"] },
]);

export default () => (
  <HkLogWindow v-model={open.value} tabs={tabs.value} height="140px" width="32rem" />
);
```

```hikari rust
let tabs = vec![
    LogTab { key: "worker".to_string(), title: "worker".to_string(), lines: Vec::new() },
    LogTab { key: "cron".to_string(), title: "cron".to_string(), lines: vec!["INFO tick 12:04".to_string(), "INFO tick 12:05".to_string()] },
];
rsx! {
    LogWindow { model_value: true, tabs, height: "140px".to_string(), max_lines: 200 }
}
```

第一個標籤刻意是空的。在 Rust 卡片裡作用中標籤是第一個，所以複製與清除出現為 `disabled=""`，捲動區渲染帶「No log lines yet」的 `div.s-log-empty`；在 TSX 卡片裡同樣的狀態靠按「worker」標籤到達。選第二個標籤會重新啟用兩個控制項並畫兩列 `s-log-entry-info`。

還有兩個差異值得陳述：

- **`model_value` 閘控整個元件。** `model_value` 為 false 時鏡像回傳空節點，對應「視窗不在畫面上」。Vue 裡閘門是 `HModal` 的 `modelValue`，所以在模態關閉時*內容體*仍在樹裡；鏡像的提早返回是較嚴格的讀法。
- **圖示。** Vue 用 Lucide 的 Pause / Play / ScrollText / Copy / Eraser；鏡像把它們對映到 `MdiIcon::{Pause, Play, List, ContentCopy, Close}`，因為最小集合不附 scroll-text 或 eraser 字形。所以自動捲動按鈕戴清單字形、清除按鈕戴 ✕——同樣的位置、同樣的標題、不同的圖。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `tabs` | `Array as PropType<HLogTab[]>` | — | ✓ |
| `paused` | `Boolean` | `false` | — |
| `height` | `String` | `"55vh"` | — |
| `title` | `String` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"60rem"` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `update:paused` | `boolean` |
| `clearTab` | `string` |

### Rust

**屬性** — `LogWindow`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `model_value` | `bool` | `false` | Window open state (Vue `modelValue`); closed renders nothing. |
| `tabs` | `Vec<LogTab>` | `[]` | The tabs, each an ordered list of log lines (Vue: required). |
| `active_tab` | `Option<String>` | `None` | Controlled active tab key; unknown keys fall back to the first tab. |
| `paused` | `bool` | `false` | Controlled pause state (suppresses follow while armed). |
| `autoscroll` | `bool` | `true` | Autoscroll toggle (Vue's internal `autoscroll` ref, default true). |
| `levels` | `Option<Vec<LogLevel>>` | `None` | Level allow-list; `None` (or an empty list) keeps every line. |
| `max_lines` | `usize` | `0` | Tail-window bound while following; `0` paints every line. |
| `height` | `String` | `String::from(LOG_WINDOW_DEFAULT_HEIGHT)` | Body height as a CSS length (Vue default `55vh`). |
| `on_tab_select` | `Option<EventHandler<String>>` | `None` | A tab was clicked (next active key). |
| `on_pause_toggle` | `Option<EventHandler<bool>>` | `None` | The pause control was toggled (next `paused` value). |
| `on_autoscroll_toggle` | `Option<EventHandler<bool>>` | `None` | The autoscroll control was toggled (next `autoscroll` value). |
| `on_clear` | `Option<EventHandler<String>>` | `None` | The clear control was pressed (the active tab key). |
| `on_copy` | `Option<EventHandler<String>>` | `None` | The copy control was pressed (the joined lines). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 無障礙

- 捲動區在 Vue 一側是具名 `region`：`HScrollContainer` 得到 `scrollRole="region"` 與預設為視窗標題（「Logs」）的 `scrollLabel`，所以日誌內容體能用地標導覽到達並以名稱播報。鏡像的 `div.s-log-viewer-scroll` 以 `data-follow` 承載跟隨狀態，但**沒有角色也沒有名稱**——鍵盤或螢幕閱讀器使用者在那裡遇到一個無名的溢出盒。需要對等的宿主，請把鏡像的輸出包進具名區域。
- 四個標籤觸發器是純 `<button>` 元素，可見標題是它們唯一的文字——沒有 `role="tablist"`、沒有 `role="tab"`、沒有 `aria-selected`、沒有 `aria-controls`。作用中標籤只以 `data-active="true"` 標示，而輔助技術看不到它。螢幕閱讀器使用者可以按每一個標籤，卻不會被告知哪一個是當前的；若這個區別要緊，請在周圍的標題裡寫出作用中標籤的名稱，或在宿主 CSS 驅動的標記裡加 `aria-pressed`。
- 暫停／自動捲動的文案與清除是純圖示按鈕：各帶 `title`（「Pause」/「Resume」、「Autoscroll」、「Copy」、「Clear」），而裡面的字形是渲染細節。`title` 以描述被播報，不是名稱，而且在觸控上不暴露——這四個是元件裡最弱的名稱。它們的 i18n key 在 Vue 是 `hikari::log.*`、在鏡像是 `components.hk.log_window.*`，英文回落相同。
- 停用的複製／清除狀態是真正的 `disabled` 屬性，所以兩者都被 Tab 順序跳過，並被播報為不可用而不是默默什麼都不做。
- 換標籤不把焦點移到任何地方，也不播報任何東西：新緩衝的列就直接出現。若宿主需要播報變更，即時區域的更新屬於宿主。
- 空狀態是捲動區裡的文字（「No log lines yet」），所以空標籤讀作空，而不是壞掉的小工具。

## 相關元件

- [Terminal](./terminal.md) —— 可互動的 xterm 表面，用於需要鍵盤輸入與逸出序列處理、而不是一份已收集行清單的串流。
