---
title: 標籤頁
icon: panel-top
component:
  layer: layer2
  group: menus-tabs
  order: 10
  vue: HkTabs
  rust: SegmentedTabs
---

# Tabs 標籤頁

`HkTabs` 是函式庫唯一的藥丸條，而有兩種模式。`variant="pill"`（預設）是標籤條：`tablist` / `tab` / `aria-selected` 語意、條下方選填的面板、滑動指示器，以及單選條裡的完整方向鍵導覽。`variant="segmented"` 是同樣的外觀當作互斥選項挑選器用——`radiogroup` / `radio` / `aria-checked`、沒有面板，加上讓條填滿自己那一列的 `block` 額外項。

- 當選項是一個內容區的平輩、而畫面上正好一個區域時用 `pill`；當選擇是表單值（篩選、單位、密度）而下方什麼都不揭露時用 `segmented`。
- Rust 形態 `SegmentedTabs` 只鏡像**分段變體**——它是渲染子集，不是藥丸條的第二個實作。差異是下面第二節的主題。
- 已棄用的 Rust `Tabs` 與本頁同名而完全是另一個元件：見 [Tabs 標籤頁（Rust 版）](./tabs-rust.md)。在窄螢幕折成一列的條是 [AdaptiveTabs](./adaptive-tabs.md)。

## 匯入

```tsx
import { HkTabs, type TabItem, type TabsEndAction, type TabsTriggerAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SegmentedTabs, SegmentedTabOption
use hikari_components::prelude::*; // SegmentedTabsProps, rsx!, VNode
```

Rust 形態是普通函式 `SegmentedTabs(SegmentedTabsProps { … })`；Vue 的 `tabs` 陣列在那裡是 `items`（`key` / `label` / `attrs` / `disabled` 的 `Vec<SegmentedTabOption>`），而 `modelValue` 是 `active_key`。在 `rsx!` 裡每個 prop 都可以省略：`active_key` 預設 `""`（不匹配任何選項），`aria_label` / `class` 預設空字串。

## 選項、選取與兩種模式

一個選項是 `{ key, label }` 加選填裝飾：`icon`（標籤前的 vnode）、`badge`（計數標記，見下）、`disabled`、`span`（僅區塊條）、`actions`（附在選項上的懸停顯現按鈕）與 `contextMenu`（右鍵／長按綁定）。

key 必須唯一，且不得是 `$indicator` 或 `$merged`。`HkTabs` 保留重複 key 的第一次出現並丟掉其餘，那讓每個索引推導的功能——指示器、鍵盤走訪、合併段——與同一份選項清單一致。

選取由 `modelValue` 控制：按壓以被按的 key 發出 `update:modelValue`，而元件永不自己改變選取，所以由宿主寫回值。重按已作用中的選項什麼都不發出（除非該選項帶 `actions`——見「附加動作」）。`variant="pill"` 渲染面板，`variant="segmented"` 永不渲染，不論 `renderPanels` 說什麼。

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import { Layers, Code2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "420px" };
const mode = ref("pill");
const picking = ref("comfortable");
const views = [
  { key: "preview", label: "Preview", icon: <Layers size={16} /> },
  { key: "source", label: "Source", icon: <Code2 size={16} /> },
];
const densities = [
  { key: "compact", label: "Compact" },
  { key: "comfortable", label: "Comfortable" },
  { key: "spacious", label: "Spacious" },
];

export default () => {
  return (
    <div style={frame}>
      <HkTabs
        tabs={views}
        modelValue={mode.value}
        onUpdate:modelValue={(value: string) => { mode.value = value; }}
      >
        {{
          preview: () => <p>The preview panel.</p>,
          source: () => <pre>The source panel.</pre>,
        }}
      </HkTabs>
      <HkTabs
        variant="segmented"
        block
        ariaLabel="Row density"
        tabs={densities}
        modelValue={picking.value}
        onUpdate:modelValue={(value: string) => { picking.value = value; }}
      />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "preview".to_string(), label: "Preview".to_string(), ..Default::default() },
                SegmentedTabOption { key: "source".to_string(), label: "Source".to_string(), ..Default::default() },
            ],
            active_key: "preview".to_string(),
        }
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "compact".to_string(), label: "Compact".to_string(), ..Default::default() },
                SegmentedTabOption { key: "comfortable".to_string(), label: "Comfortable".to_string(), ..Default::default() },
                SegmentedTabOption { key: "spacious".to_string(), label: "Spacious".to_string(), ..Default::default() },
            ],
            active_key: "comfortable".to_string(),
            aria_label: "Row density".to_string(),
        }
    }
}
```

上面兩種形態**不是**同一件事的兩個渲染。Vue 一側畫面板區（`renderPanels` 預設開），而 Rust 一側只畫條，所以第一張卡片的 Rust 預覽顯示分段條，而 TSX 預覽顯示條加它的面板。

## Rust 子集，以及它留給宿主的東西

`SegmentedTabs` 正好發出 `HkTabs` 在分段模式**於其量測趟之前**所渲染的 DOM：根 `.hk-tabs[data-variant="segmented"]`（加上 Vue 渲染所蓋的字面 `data-tauri-drag-region="false"`）、`.hk-tabs-list[role="radiogroup"]` 軌道、它的滑動指示器節點（沒有 `data-ready`，所以樣式表讓它保持透明直到有執行期量測它），以及帶 `aria-checked`、`data-active`、`data-key` 與漫遊 tabindex 的 `role="radio"` 觸發器。

它刻意**不**帶的東西：

- **沒有藥丸變體。** 沒有 `tablist` / `tabpanel` 語意、`renderPanels`、面板插槽或 `mergeKeys` / `#merged` 格的 Rust 形態。需要帶面板標籤條的 Rust 頁面自己建揭露，或用 Vue 元件。
- **沒有條層級控制項。** `disabled`（整條旗標）、`block`（`data-block` / 插槽單位分配）、`startAction` / `endAction`、`scrollable`、`scrollbar` 與逐選項 `icon` / `badge` / `span` / `actions` / `contextMenu` 都沒有對應物。停用選項以逐選項表達（`SegmentedTabOption::disabled`），鏡像確實遵守。
- **沒有鍵盤。** Vue 條擁有方向鍵、Home 與 End，因為 `role="radio"` 按鈕沒有原生行為；靜態節點不附那些行為的任何一部分。**tabindex 契約**確實被鏡像：作用中選項不帶 `tabindex`（它加入頁面的 Tab 序列），而其他每個觸發器都是 `-1`，所以這一組是一個 Tab 停靠點，其方向鍵由宿主實作。

**受控選取是被承載的。** 每個觸發器綁定了 `on_change`——即 Vue `update:modelValue` 的座位。啟用一個可導航（未停用）的選項會發布它的 `key`，而 `active_key` 歸宿主所有：寫回它即可移動選取。重按當前選取項不發布（Vue 無條件抑制重按 emit；本鏡像照做——受控寫回同值無害但無意義）。停用的選項不發布任何東西；未綁定處理器時，節點的渲染與之前逐字相同。

直通屬性是那一點的最後逃生口：`SegmentedTabOption::attrs` 把 `("name", "value")` 對逐字寫到那個觸發器上，在鏡像自己的屬性**之後**，所以宿主的 `data-pane`、`aria-controls` 或 `hx-*` 鉤子永不會被默默覆寫。

**[D]** tabindex 契約裡有一個行為差異：當 `active_key` 不匹配任何**可導覽**選項（完全不匹配，或匹配的那個停用）時，Vue 把第一個可導覽觸發器標為 Tab 停靠點，鏡像也一樣——radiogroup 永不只因為選取過期就變成鍵盤到不了。

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "320px" };
const base = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month", disabled: true },
];

export default () => (
  <div style={frame}>
    <HkTabs variant="segmented" block tabs={base} modelValue="week" ariaLabel="Range" />
    <HkTabs variant="segmented" block tabs={base} modelValue="stale-key" ariaLabel="Range, stale value" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "day".to_string(), label: "Day".to_string(), ..Default::default() },
                SegmentedTabOption { key: "week".to_string(), label: "Week".to_string(), ..Default::default() },
                SegmentedTabOption { key: "month".to_string(), label: "Month".to_string(), disabled: true, ..Default::default() },
            ],
            active_key: "week".to_string(),
            aria_label: "Range".to_string(),
        }
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "day".to_string(), label: "Day".to_string(), ..Default::default() },
                SegmentedTabOption { key: "week".to_string(), label: "Week".to_string(), ..Default::default() },
                SegmentedTabOption { key: "month".to_string(), label: "Month".to_string(), disabled: true, ..Default::default() },
            ],
            active_key: "stale-key".to_string(),
            aria_label: "Range, stale value".to_string(),
        }
    }
}
```

`block` 僅限 Vue：TSX 條填滿 320px 框架，而 Rust 條在同一個框架裡是內容尺寸。過期值的第二條在兩種形態相同——保底 Tab 停靠點是鏡像唯一一片鍵盤*狀態*，而它作為屬性寫進快照。

## 徽章、附加動作與端動作

`badge` 在觸發器標籤上掛一個 `HkCornerBadge`：`{ count, max?, placement?, variant?, offset?, label? }`。零維持可見——標籤計數是存在資訊，不是通知噪音——而 `placement` 預設 `right`（標籤旁、垂直置中）而不是角落覆蓋，因為標籤是按鈕群組成員。請給標記 `label`（「3 changes」）；沒有它時標記是 `aria-hidden` 裝飾而計數哪裡都不播報。

`actions` 在觸發器旁放按鈕：它們作為觸發器的**兄弟**渲染在 `.hk-tabs-cell` 包裝裡（按鈕不能嵌套按鈕），在懸停或 focus-within 時顯現，且永不影响選取。每個動作需要 `key` 與 `label`；按壓呼叫它的 `onSelect`。觸控上沒有懸停，所以請把它們與選項的 `contextMenu` 綁定配對——重按作用中選項會開關它的補充，那是輕觸路徑。選項合併進 `#merged` 格時它的動作被忽略。

`startAction` / `endAction` 是兩端行內側、捲動視窗區之外、懸停或輕觸時顯現的突出圖示按鈕；按壓以 `"start"` 或 `"end"` 發出 `action`。它們的預設字形是加號，標籤回落到「Add tab」。

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const tabs = [
  { key: "inbox", label: "Inbox", badge: { count: 12, max: 9, label: "12 unread" } },
  { key: "starred", label: "Starred", badge: { count: 3, label: "3 starred" } },
  { key: "archive", label: "Archive" },
];

export default () => (
  <div style={frame}>
    <HkTabs
      tabs={tabs}
      modelValue="inbox"
      ariaLabel="Mailbox"
      endAction={{ label: "New mailbox" }}
      onAction={(side: "start" | "end") => { void side; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "inbox".to_string(), label: "Inbox".to_string(), ..Default::default() },
                SegmentedTabOption { key: "starred".to_string(), label: "Starred".to_string(), ..Default::default() },
                SegmentedTabOption { key: "archive".to_string(), label: "Archive".to_string(), ..Default::default() },
            ],
            active_key: "inbox".to_string(),
            aria_label: "Mailbox".to_string(),
        }
    }
}
```

兩個具名觸發器上的徽章與端動作是僅限 Vue 的狀態（`HkCornerBadge`、`HkHoverRevealAction`）；Rust 鏡像兩者都沒有，所以同一條條在那裡渲染成三個裸標籤。

## 面板、捲動與互動表面

`pill` 在以作用中 key 為 key 的 `.hk-tabs-panels` 區渲染作用中標籤的面板：出去的面板在一個網格格內交叉淡出，而容器高度搭進來面板的自然尺寸。選項的面板是它的**以 key 命名的插槽**（`slots[tab.key]`），所以 `v-slots={{ preview: () => … }}` 才是有型別的形式。`segmented` 條完全不渲染面板，而作用中 key 被合併時整個面板區退出。

條預設包在水平捲動器裡（`scrollable`）：選項放得下時它們保持置中（或在 `block` 下填列），而寬度一旦不足條就帶頁面條的溢出行為——邊緣淡出暗示藏著的選項、滑動或滾輪可達它們，而選取變更時作用中選項被捲進視野。`scrollbar` 為想要拖曳可負擔性的宿主選用覆蓋捲動條。

鍵盤導覽屬於軌道：Arrow Right / Arrow Down 與 Arrow Left / Arrow Up 繞回地移動選取，Home 與 End 跳到第一個與最後一個可導覽選項，停用與被合併走的選項被略過，而**選取跟隨焦點**。`#merged` 格自己互動內容裡按下的鍵被放過。`ariaLabel` 命名軌道（tablist 或 radiogroup 的 `aria-label`）。

下面的範例是互動那個：它把選取放在 `ref` 裡並顯示兩個面板，所以在預覽裡切換標籤會改變指示器與面板區兩者。Rust 形態沒有它的快照——Rust 範例是宣告式的，而這條條由按壓驅動。

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import { Plus } from "lucide-vue-next";
import { ref, shallowRef, type ComponentPublicInstance } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };
const active = ref("inbox");
const tabRef = shallowRef<ComponentPublicInstance | null>(null);

const tabs = [
  {
    key: "inbox",
    label: "Inbox",
    badge: { count: 4, label: "4 unread" },
    actions: [
      {
        key: "mark",
        icon: <Plus size={14} />,
        label: "Mark as read",
        onSelect: () => { active.value = "archive"; },
      },
    ],
  },
  { key: "archive", label: "Archive" },
];

export default () => (
  <div style={frame}>
    <HkTabs
      ref={tabRef}
      tabs={tabs}
      modelValue={active.value}
      onUpdate:modelValue={(value: string) => { active.value = value; }}
      ariaLabel="Mailbox"
    >
      {{
        inbox: () => <p>Four unread messages.</p>,
        archive: () => <p>Archived this month: 128.</p>,
      }}
    </HkTabs>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `String` | — | ✓ |
| `tabs` | `Array as PropType<TabItem[]>` | — | ✓ |
| `variant` | <code>String as PropType&lt;"pill" &#124; "segmented"&gt;</code> | `"pill"` | — |
| `block` | `Boolean` | `false` | — |
| `actionLane` | <code>String as PropType&lt;"collapse" &#124; "reserve"&gt;</code> | `"collapse"` | — |
| `disabled` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `renderPanels` | `Boolean` | `true` | — |
| `scrollable` | `Boolean` | `true` | — |
| `scrollbar` | `Boolean` | `false` | — |
| `startAction` | <code>Object as PropType&lt;TabsEndAction &#124; null&gt;</code> | `null` | — |
| `endAction` | <code>Object as PropType&lt;TabsEndAction &#124; null&gt;</code> | `null` | — |
| `mergeKeys` | `Array as PropType<string[]>` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `string` |
| `action` | <code>"start" &#124; "end"</code> |

### Rust

**屬性** — `SegmentedTabs`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `items` | `Vec<SegmentedTabOption>` | `[]` | The options, in display order. |
| `active_key` | `String` | `""` | The `key` of the active option. |
| `aria_label` | `String` | `"".to_string()` | Accessible name for the radiogroup (mirrors HkTabs `ariaLabel`). |
| `on_change` | `Option<EventHandler<String>>` | `None` | Fired when the user activates a navigable (non-disabled) option (Vue: `update:modelValue`, payload = the option's `key`). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 無障礙

- 兩種模式刻意播報不同東西。`pill` 是 `tablist`，其觸發器是帶 `aria-selected` 的 `tab`，而下方面板是 `tabpanel`；`segmented` 是 `radiogroup`，其觸發器是帶 `aria-checked` 的 `radio`。兩個軌道都從 `ariaLabel` 取無障礙名稱——具名彈出層裡的無名 radiogroup 正是標籤存在要防止的，所以條單獨站著時務必傳一個。
- 軌道帶漫遊 tabindex：作用中選項是這一組唯一的 Tab 停靠點，其他是 `-1`，用方向鍵到達。選取不匹配任何可導覽選項時，第一個可導覽的接停靠點，所以這一組永不是鍵盤到不了的。停用選項是 `aria-disabled` 與 `disabled`（被 Tab 順序與方向鍵導覽跳過），而整條 `disabled` 讓每個觸發器進入那個狀態。
- 滑動指示器是裝飾：選取已由 `aria-selected` / `aria-checked` 陳述，所以沒有東西依賴看見藥丸移動。`data-ready` 淡出只防止掛載時的彈入。
- 沒有 `label` 的 `badge` 渲染 `aria-hidden`，所以計數哪裡都不播報。請傳 `label`（「4 unread」）讓計數留在無障礙名稱裡；觸發器插槽（`trigger-<key>`）完全取代圖示與徽章，所以它必須自帶無障礙名稱。
- 附加的 `actions` 是帶 `aria-label` 與原生 `title` 的真按鈕，但它們只在懸停或 focus-within 時顯現；觸控上可達的路徑是選項的 `contextMenu` 綁定或重按作用中選項。
- `SegmentedTabs` 附同樣的角色、名稱與 tabindex 契約，但沒有行為：焦點只隨頁面的 Tab 鍵移動，而它在 `role="radio"` 語意裡宣傳的方向鍵由宿主實作。

## 相關元件

- [Tabs 標籤頁（Rust 版）](./tabs-rust.md) —— 已棄用的 Rust `Tabs` / `TabPane`：同名、不同元件、沒有 Vue 對應件。
- [AdaptiveTabs](./adaptive-tabs.md) —— 把溢出選項折成一列選單而不是捲動它們的標籤列。
- [PillToggleGroup](./pill-toggle-group.md) —— 同樣的藥丸外觀，用於多選切換而不是單一選取。
- [MenuPanel](./menu-panel.md) —— 選單清單容器，當條的選項開啟選單而不是面板時。
