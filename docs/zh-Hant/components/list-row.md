---
title: 列表行
icon: list-ordered
component:
  layer: layer2
  group: tables-lists
  order: 40
  vue: HkListRow
  rust: ListRow
---

# ListRow 列表行

`HkListRow` 是卡片清單的一個條目：選填的語氣上色圖示晶片、主欄（標題、副標題與自由格式的預設插槽），以及釘在行尾、給徽章、開關或按鈕的尾端欄。這一列預設是 `role="listitem"`，只有你要它時才成為控制項——`clickable` 加上整列下鑽（游標、懸停底色、焦點環、Tab 停靠點、Enter 與 Space）。這套解剖——帶框線的表面、同一內縮的列以細線相隔、從不用裸 `ul` / `ol`——是主控台家族的「卡片列」標準，而在它變成元件之前已被複製貼上到十個畫面。

- 堆疊這些列、擁有清單表面、細線分隔與空狀態的帶是 [CardList](./card-list.md)。本頁只涵蓋列本身。
- 當每個條目是一筆由上往下讀的記錄時用列：一台伺服器、一個主題、一個已存查詢。當資料是表格式的——每筆記錄有好幾個可比的欄——清單就該改成表格。
- 列附兩種列層級控制項：`trailing` 插槽（永遠可見，是記錄自己內容的一部分）與 `actions` 車道（具名圖示按鈕，參與後才顯現）。`trailing` 插槽是列保留靜止控制項的地方；`actions` 是列的選項選單所在。
- 只有一個的 `actions` 陣列，與 [RowActions](./row-actions.md) 是同一個「列動作」想法，後者是函式庫其餘部分所用的獨立觸發器加彈出層元件。兩者是標記不同的不同元件；該用哪一個是最後一節的主題。

## 匯入

```tsx
import { HkListRow, type HkListRowAction, type HkListRowActionsMode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ListRow, card_list_icon_tone, StatTone
use hikari_components::prelude::*; // ListRowProps, rsx!, VNode, MdiIcon, EventHandler, MouseEvent
```

Rust 形態是普通函式 `ListRow(ListRowProps { … })`；在 `rsx!` 裡元素形式是 `ListRow { … }`，每個 prop 都可以省略。元件沒有自己的樣式表：它的規則住在卡片清單的樣式表裡，而 Rust 註冊表已在 `card-list` 下帶著它。

## 解剖：圖示、主欄與尾端

這一列是最多五格組成的 flex 行。`icon`（Vue：任何圖示元件）渲染在標準 `HkIconChip` 裡，而 `iconTone` 從統計卡調色板選它的色調——預設 `primary`，另有 `success`、`warning`、`error`、`info` 與 `muted`。主欄接著：`title` 與 `subtitle` 各得一列並都省略號截斷而不是撐寬這一列，而預設插槽在它們下方作為列的自由格式內容體渲染。尾端格是 `trailing` 插槽，推到行尾，只在插槽帶東西時渲染。

略過 `icon` 會整個丟掉晶片格，所以主欄從列自己的內縮開始。Vue 把 `icon` 定型為元件並以晶片自己的字形尺寸掛載；Rust 鏡像取具型別的 `MdiIcon` 並渲染同樣的晶片，所以兩種形態產生相同盒子、不同字形接線。

```hikari tsx
import { HkCardList, HkListRow } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        icon={Server}
        iconTone="primary"
        title="api-prod-01"
        subtitle="198.51.100.11 · Running"
      />
      <HkListRow
        icon={Server}
        iconTone="error"
        title="api-prod-02"
        subtitle="198.51.100.12 · Unreachable"
      />
      <HkListRow title="No chip on this row" subtitle="The main column starts at the row's inset." />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Primary,
                title: Some("api-prod-01".to_string()),
                subtitle: Some("198.51.100.11 · Running".to_string()),
            }
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Error,
                title: Some("api-prod-02".to_string()),
                subtitle: Some("198.51.100.12 · Unreachable".to_string()),
            }
            ListRow {
                title: Some("No chip on this row".to_string()),
                subtitle: Some("The main column starts at the row's inset.".to_string()),
            }
        }
    }
}
```

一列的自由格式內容體是預設插槽（Vue 是 `slots.default`，Rust 是 `children`），在主欄裡副標題之後渲染。那是放進度條、標籤列、段落的地方——任何仍屬於記錄身分而不是它的尾端控制項的東西，這就是為什麼插槽在主欄裡面而不是旁邊。

## 下鑽，以及止於邊緣的點擊

`clickable` 把整列變成按壓目標。它設定指標游標與懸停底色、給列 `tabindex="0"`，並讓 Enter 與 Space 以原始事件發出 `click`——與指標按壓所發出的是同一個事件。沒有 `clickable` 時列是無作用的：沒有 Tab 停靠點、沒有處理器、没有游標變化。

這帶來兩道防護。`trailing` 欄與 `actions` 車道內的按壓止於它們的包裝，所以在尾端格切換的開關或動作車道的刪除按鈕，永遠不會同時選取這一列——2026-11-13 的現場回報，就是一個逐列刪除也順便開啟了該列。鍵盤會在聚焦按鈕上合成一次普通冒泡的 `click`，所以防護放在容器上就涵蓋兩條路徑。

**[D]** 這道防護也是兩種形態鍵盤走法不同的原因。Vue 在列的 keydown 處理器裡檢查 `e.target !== e.currentTarget`，放過從可聚焦子節點冒泡上來的按鍵；Rust 鏡像沒有事件目標，所以它的 keydown 處理器讀鍵就動作——冒泡防護是以 Vue 的額外檢查拼出來的，不是鏡像。

```hikari tsx
import { HkBadge, HkCardList, HkListRow, HkSwitch } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const archived = ref(false);
const opened = ref("nothing yet");

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-01"
        subtitle="Press the row to drill through."
        v-slots={{ trailing: () => <HkBadge variant="success">Running</HkBadge> }}
        onClick={() => { opened.value = "api-prod-01"; }}
      />
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-02"
        subtitle="The switch here owns its press."
        v-slots={{
          trailing: () => <HkSwitch modelValue={archived.value} onUpdate:modelValue={(v: boolean) => { archived.value = v; }} />,
        }}
        onClick={() => { opened.value = "api-prod-02"; }}
      />
    </HkCardList>
    <p>Last opened: {opened.value} · archived: {String(archived.value)}</p>
  </div>
);
```

```hikari rust
let switches = EventHandler::new(|_value: bool| {});

rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                clickable: true,
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Primary,
                title: Some("api-prod-01".to_string()),
                subtitle: Some("Press the row to drill through.".to_string()),
                trailing: Some(rsx! {
                    Badge { variant: BadgeVariant::Success, "Running" }
                }),
            }
            ListRow {
                clickable: true,
                icon: Some(MdiIcon::CubeOutline),
                title: Some("api-prod-02".to_string()),
                subtitle: Some("The switch here owns its press.".to_string()),
                trailing: Some(rsx! {
                    Switch { checked: false, on_change: Some(switches.clone()) }
                }),
            }
        }
    }
}
```

Rust 的 `ListRow` 把 `click` emit 當 `onclick` 取；鏡像複製它兩次，一次進指標處理器、一次進 keydown 處理器，所以兩個呼叫點共用一個處理器值，兩支都不可能活得比它久。下面的 Vue 形態是互動的那個：第一列按壓時更新計數，而第二列的開關切換而不影響它，那是親眼所見的停止傳播契約。

## 動作車道：覆蓋、常駐與觸控選單

`actions` 是列的選項控制陣列：`{ name, icon?, danger?, disabled?, onSelect }`。`name` 是必填的，因為它是按鈕唯一的身分——指標裝置上提示的文字，觸控上選單列的標籤，而觸控從不觸發提示。

`actionsMode` 選版面。`overlay`（預設）把陣列停在流之外：它不花這一列的寬度、保持隱藏，並在參與期間暫時覆蓋尾端內容——指標裝置上懸停或鍵盤聚焦，觸控上輕觸。`persistent` 給陣列最後一欄並保持它可見。`role="toolbar"` 與 `actionsLabel` 為前一種版面命名車道。

這條車道還有第二張面孔，由裝置而不是 prop 選出。觸控優先視窗區上，列渲染一顆 `⋯` 觸發器而不是逐動作按鈕；那個觸發器帶 `aria-haspopup="menu"` 與 `aria-expanded`，開啟一個選單列是動作名稱的彈出選單，而只有被選動作的 `onSelect` 會執行。`actionsMenuLabel` 命名那個觸發器與選單標題，回落到 `actionsLabel`。

這條車道僅限 Vue。Rust 的 `ListRow` 沒有 `actions`、沒有 `actionsMode`、也沒有觸控觸發器——Rust 列的控制項就是宿主放進 `trailing` 的那些。

```hikari tsx
import { HkCardList, HkListRow, type HkListRowAction } from "@celestia-island/hikari";
import { KeyRound, Server, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const log = ref<string[]>([]);

const record = (name: string): HkListRowAction[] => [
  { name: "Rotate key", icon: KeyRound, onSelect: () => { log.value = [`${name}: rotate`, ...log.value]; } },
  { name: "Delete", icon: Trash2, danger: true, onSelect: () => { log.value = [`${name}: delete`, ...log.value]; } },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-01"
        subtitle="Overlay lane — hover or focus the row."
        actions={record("api-prod-01")}
        actionsLabel="Record actions"
        actionsMenuLabel="Record actions"
      />
      <HkListRow
        icon={Server}
        title="api-prod-02"
        subtitle="Persistent lane — the array owns the last column."
        actions={record("api-prod-02")}
        actionsMode="persistent"
        actionsLabel="Record actions"
      />
    </HkCardList>
    <p>Log: {log.value.length ? log.value.join(" · ") : "nothing selected yet"}</p>
  </div>
);
```

沒有任何事件承載車道按壓，所以這一列仍恰好一個 emit——`click`——而車道從不產生它：每個動作自己的 `onSelect` 就是回報，與 [Tabs](./tabs.md) 所附 `actions` 的逐動作回呼完全相同。

## 行內的列動作，以及它旁邊的 RowActions

現在有兩個元件提供「一列上的 `⋯`」，而它們不可互換：

- **車道**（這個元件的 `actions`）是清單列的屬性。指標裝置上它是一條具名圖示按鈕的工具列，觸控上是一顆選單觸發器，它住在列自己的最後一欄，並由 `HkListRowAction` 陣列餵入。
- **`HkRowActions`** 是獨立的 ghost 圖示按鈕，帶選填的 `HkMenu` 彈出層、`open` / `select` emit、`size` 階與本地化預設標籤。它是表格與任何其他非卡片清單容器的通用列控制可負擔性。見 [RowActions](./row-actions.md)。

想要樸素 `⋯` 加選單可負擔性的卡片清單，可以把 `HkRowActions` 放進 `trailing` 而不用車道；表格列用 `HkRowActions`，完全沒有車道。
<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `iconTone` | `String as PropType<StatTone>` | `"primary"` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `value` | `String` | `undefined` | — |
| `chevron` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `clickable` | `Boolean` | `false` | — |
| `actions` | `Array as PropType<HkListRowAction[]>` | `undefined` | — |
| `actionsMode` | `String as PropType<HkListRowActionsMode>` | `"overlay"` | — |
| `actionsLabel` | `String` | `undefined` | — |
| `actionsMenuLabel` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `click` | <code>MouseEvent &#124; KeyboardEvent</code> |

### Rust

**屬性** — `ListRow`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `icon` | `Option<MdiIcon>` | `None` | The leading glyph (Vue: an icon component through `HkIconChip`). |
| `icon_tone` | `StatTone` | `StatTone::Muted` | — |
| `title` | `Option<String>` | `None` | — |
| `subtitle` | `Option<String>` | `None` | — |
| `value` | `Option<String>` | `None` | Right-aligned state text before the trailing slot ("On", "Auto"). |
| `chevron` | `bool` | `false` | Decorative navigation chevron after the trailing slot (aria-hidden). |
| `disabled` | `bool` | `false` | Whole-row disabled: aria-disabled, no tab stop, no click. |
| `clickable` | `bool` | `false` | Whole-row click (drill-through). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `trailing` | `Option<Element>` | `None` | The trailing slot: badges, switches, actions. |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 值、chevron 與停用列

`value` 在主欄與尾端插槽之間加入一欄靠右對齊的狀態文字——「開啟」「自動」或一個計數——並以省略截斷樣式呈現，讓長值不會把尾端控制項擠出整列。`chevron` 在尾端插槽之後附加裝飾性的 `ChevronRight`（aria-hidden）：它標示可深入列，而不增加文字標籤。

`disabled` 把整列標為不可互動：渲染 `aria-disabled="true"`，移除 Tab 停靠點與可點擊的懸停契約，可點擊的列在指標按壓與 Enter 或 Space 上不再發出 `click`。尾端內容保留自己的 stopPropagation 防護，因此宿主未停用的開關或按鈕仍擁有自己的按壓。

Rust 鏡像帶有同樣三個欄位（`value: Option<String>`、`chevron: bool`、`disabled: bool`），並渲染相同的 `hk-list-row-value`、`hk-list-row-chevron` 與 `hk-list-row-disabled` 標記；停用的列會移除 tabindex、點擊與 keydown 處理器。

## 無障礙

- 列是 `role="listitem"`；`CardList` 在它周圍提供 `role="list"`，兩者互相配套——清單外的清單項目不會被播報成任何特定的東西。
- `clickable` 才是讓列可達的東西：它加上 `tabindex="0"` 與 Enter / Space 處理器，所以列是一個 Tab 停靠點，行為像按鈕而不宣稱那個角色。已會導覽的容器（包在連結裡的方磚）裡的 `clickable` 列，會在一個停靠點上放兩個啟動。
- 圖示晶片是 `aria-hidden`，所以純圖示列完全沒有無障礙文字。請給這樣的列標題或副標題，或讓它的預設插槽承載晶片所代表的文字。
- **[D]** 晶片的預設色調不同：Vue 的 `iconTone` 預設 `primary`，而 Rust 的 `icon_tone` 欄位沒有自己的 `#[default]`，因此回落到 `StatTone` 的預設 `muted`。應該以 primary 晶片起頭的 Rust 列必須明確傳 `icon_tone: StatTone::Primary`；略過它會渲染灰晶片，而 Vue 列顯示上色晶片。
- 每個動作上的 `name` 是按鈕的無障礙名稱（`aria-label`），不是裝飾：沒有 `name` 的動作會渲染無名按鈕。`actionsLabel` 命名工具列，所以車道到達時是「Record actions, toolbar」，而不是一串散落的按鈕。
- 觸控上車道收合成一顆觸發器，帶 `aria-haspopup="menu"` 與 `aria-expanded`，所以開啟狀態被播報；選單自己的列帶同樣的名稱，而指標車道以提示顯示它們。
- 點擊防護是語意的，不是外觀的：沒有它，列層級刪除也會順便下鑽，而鍵盤使用者會從一次 Enter 得到兩個動作。

## 相關元件

- [CardList](./card-list.md) —— 堆疊列、畫細線並渲染空狀態的表面。
- [RowActions](./row-actions.md) —— 獨立的 `⋯` 觸發器與它的選單，用於不是卡片清單條目的列。
- [Badge](./badge.md) —— 尾端格常見的內容。
- [Switch](./switch.md) —— 證明點擊防護的尾端控制項：它切換而不開啟這一列。
- [IconChip](./icon-chip.md) —— 前導圖示所經由渲染的晶片，帶它的色調調色板。
