---
title: SelectPanel 下拉表面
icon: panel-bottom-open
component:
  layer: layer2
  group: popovers
  order: 160
  vue: HkSelectPanel
  rust: SelectPanel
---

# SelectPanel 下拉表面

`HkSelectPanel` 是選取所開啟的下拉**表面**，與選取的觸發器分離：給它錨點與列內容，它的行為就與 `HkSelect` 會開的面板完全一樣——桌機在觸發器一側的彈出層、手機上的底部底板、遮幕、抓取條、標題，以及列。

- 當你想要下拉的*外觀與行為*而不當 `<select>` 時用它：錨在圖示按鈕上的篩選彈出層、核取方塊清單彈出層、帶自訂列標記的選擇器。已擁有觸發器的欄位形狀控制項請用 [PopupSelect](./popup-select.md)；動詞選單請用 [ContextMenuProvider](./context-menu-provider.md)，它借用這份畫布；沒有選項模型的自由面板內容請用 [Popover](./popover.md)。
- 它是這條鏈的**結構**端：[PopupSelect](./popup-select.md) 是把觸發器放在類選取清單前面的元件，而在 Vue 一側那個組合的是 `HkPopover`，不是這個面板。它們共有的是即插式 DOM 文法（`hk-select-popout*`、`hk-select-sheet*`、`.hk-select-option`）與幾何輔助項——那就是為什麼 context menu、選取彈出層與面板彈出層對它們的錨點都落得一樣。
- 兩條內容帶，而它們要緊：預設插槽**捲動**，釘住的頁首不捲。請把即時篩選搜尋欄位放進 `pinnedHeader`，它就留著不動，而目錄在它底下捲動。

## 匯入

```tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor, SelectPanelPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SelectPanel, SelectPanelBranch, SelectPanelPlacement,
                                   // select_panel_branch, select_panel_popout_style, select_panel_cap_style,
                                   // select_panel_rows, select_panel_commit_row, select_panel_key_action,
                                   // select_panel_outside_click_closes, SelectOption, SelectAnchorRect,
                                   // select_popout_style, step_highlight
use hikari_components::prelude::*; // SelectPanelProps, rsx!, VNode, Element, EventHandler
```

Rust 形態是 `SelectPanel(SelectPanelProps { … })`。兩個 prop 名與 Vue 不同：錨點是**矩形**（`SelectAnchorRect`，與 `PopoverAnchorRect` 同形狀），而 Vue 的 `pinnedHeader`*插槽*是 `pinned_header: Option<Element>`。列是有型別的模型（`Vec<SelectOption>`）而不是任意標記。

## 定位、寬度對等與上限

`placement` 是 `bottom-start`（兩側預設）、`bottom-center`、`bottom-end`、`top-start`、`top-center`、`top-end`。`offset` 是到錨點的間隙（兩側 4px），而 `matchAnchorWidth` 把彈出層的最小寬度綁到觸發器，那是每個下拉都需要的選取對等。

`maxHeight` 只封頂**桌機彈出層**，別的沒有：它以 `--hk-select-panel-max-height` 發布在 `.hk-select-popout` 上，而手機底板刻意忽略它（底板貼合內容直到家族 80% 視窗區上限）。畸形的值不被淨化——它在計算值時刻變成無效並解析為 `max-height: none`，即無上限。

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "300px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Mailbox</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      placement="bottom-start"
      title="Mailbox"
      maxHeight="min(18rem, 45dvh)"
      onUpdate:open={(next: boolean) => { open.value = next; }}
    >
      <div class="hk-select-option">Inbox</div>
      <div class="hk-select-option">Archive</div>
    </HkSelectPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:300px;padding-top:8px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "inbox".to_string(), label: "Inbox".to_string(), disabled: false },
                SelectOption { value: "archive".to_string(), label: "Archive".to_string(), disabled: false },
            ],
            model_value: "inbox".to_string(),
            highlighted_index: 0,
            title: "Mailbox".to_string(),
            max_height: Some("min(18rem, 45dvh)".to_string()),
            anchor: Some(SelectAnchorRect { x: 0.0, y: 8.0, width: 180.0, height: 32.0 }),
            active_branch: Some(SelectPanelBranch::Popout),
        }
    }
}
```

兩張卡片都展示觸發器下方的開啟彈出層：`div.hk-select-popout-host[data-side="bottom"][data-align="start"]` 包著 `div.hk-select-popout[aria-label="Mailbox"]`，上限在內面板上。Vue 的列是插槽渲染的任何東西；Rust 的列從 `options` 生成，帶四個 `data-*` 標記。TSX 卡片是可用的面板——按觸發器、點列的區域、按 Escape 或點外面；Rust 卡片畫出給定的框架，`active_branch` 釘在 `Popout`，所以伺服器渲染（它回報桌機寬度）永不漂進底板分支。

> **快照展示不了什麼（Rust）。** 彈出層以從 `SelectAnchorRect` 推導的行內 `position: fixed` 幾何渲染，而鏡像不 teleport 它；所以它畫在宿主所寫的任何盒子裡。那就是為什麼本頁每個範例都傳明確的 `anchor` 並把面板留在受限包裝裡。`data-hk-outside` 盾屬性在靜態渲染裡是**缺席**的——`outside_click::arm` 在瀏覽器外回報「no page to listen on」——而它的缺席不是行為缺口。

## 兩種形態因子，以及釘住的帶

`sheetOnMobile`（兩側預設 `true`）在 768px 以下把面板停靠成底部底板：遮幕（點擊關閉）、`role="dialog"` + `aria-modal="true"` 面板、抓取條、帶 ✕ 的標題列，然後是清單。斷點以上是錨定彈出層。Vue 在開啟邊緣決定一次，並記住出生時的形態因子（`activeBranch`），所以飛行中跨越視窗區會以出生時的形狀關閉；Rust 鏡像把它當受控的 `active_branch` prop 接收，或每次渲染從活視窗區重新決定。

`pinned_header` / `pinnedHeader` 插槽是結構決定而不是樣式決定：有它時彈出層長出 `is-pinned-header` 修飾類、`.hk-select-popout-pinned` 頭，以及 `.hk-select-popout-body-host` → `.hk-select-popout-body` 捲動區（底板在標題列與內容體之間得到 `.hk-select-sheet-pinned`）。沒有它時彈出層逐位元保留插槽之前的 DOM，並作為一個盒子捲動。

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "320px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Channel</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      title="Channel"
      maxHeight="min(16rem, 45dvh)"
      onUpdate:open={(next: boolean) => { open.value = next; }}
      v-slots={{
        pinnedHeader: () => h("input", { "aria-label": "Filter channels", placeholder: "Filter" }),
      }}
    >
      <div class="hk-select-option">General</div>
      <div class="hk-select-option">Random</div>
    </HkSelectPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:320px;padding-top:8px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "general".to_string(), label: "General".to_string(), disabled: false },
                SelectOption { value: "random".to_string(), label: "Random".to_string(), disabled: false },
            ],
            highlighted_index: -1,
            title: "Channel".to_string(),
            max_height: Some("min(16rem, 45dvh)".to_string()),
            anchor: Some(SelectAnchorRect { x: 0.0, y: 8.0, width: 180.0, height: 32.0 }),
            active_branch: Some(SelectPanelBranch::Popout),
            pinned_header: Some(rsx! {
                input { "aria-label": "Filter channels", placeholder: "Filter" }
            }),
        }
    }
}
```

兩張卡片都帶那條帶：TSX 卡片經由 `pinnedHeader` 插槽（插槽的*存在*才是 `hasPinnedHeader()` 每次渲染所讀的），Rust 卡片經由 `pinned_header: Some(...)`。得到的直欄相同——釘住的頭、內容體宿主、內容體、列——而列是同樣的 `.hk-select-option` 標記。`max_height` 仍落在面板上，因為有釘住頁首時，面板就是界定內容體的封閉 flex 直欄。

> **Rust 缺口——沒有過渡、沒有尺寸形變、沒有覆蓋捲動條。** crate 不附進入／離開過渡（`hk-select-popout-*` / `hk-select-sheet-*` 是 Vue 的 `<Transition>` 名稱）、沒有表面狀態機、沒有 back guard、沒有 `scrollIntoView`、也沒有覆蓋捲動條。它渲染同樣的盒子，把原生條留給樣式表，而樣式表在內容體上像在面板上那樣藏起它。釘住的帶改變的是捲動條*會*去哪，不是有沒有捲動條。

## 鍵、外部點擊，與狀態的分割

Vue 把 `open` 的寫入器留在父層，把 `highlightedIndex` / `activeBranch` 留在本機 refs；面板從它的表面轉發 `keydown`，好讓有選項模型的擁有者（例如 `HkSelect`）跑自己的方向鍵／Enter 導覽。Rust 鏡像什麼都不存：`open`、`highlighted_index` 與 `active_branch` 全是 props，帶 `on_open_change` / `on_highlight_change` / `on_value_change` 寫入器，而鍵的文法是純 `select_panel_key_action(key)`：方向鍵繞回地步進游標，Enter 提交高亮列（除非停用），Escape 關閉**並正好消費一次那個鍵**，好讓託管面板的對話框不在同一次按壓關閉。

外部點擊是 crate 的全頁盾，只在彈出層分支上（底板經由它的遮幕關閉）。它需要在 `anchor_selector` 裡放觸發器的選擇器——否則按觸發器會在它自己的切換執行之前先關掉面板。`select_panel_outside_click_closes(open, sheet_branch, in_anchor, in_panel_host)` 是宿主可以自己問的匯出判斷式。

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "300px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Channel</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      title="Channel"
      placement="top-start"
      sheetOnMobile={false}
      onUpdate:open={(next: boolean) => { open.value = next; }}
    >
      <div class="hk-select-option">General</div>
      <div class="hk-select-option">Random</div>
    </HkSelectPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:300px;padding-top:120px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "general".to_string(), label: "General".to_string(), disabled: false },
                SelectOption { value: "random".to_string(), label: "Random".to_string(), disabled: false },
            ],
            highlighted_index: 1,
            title: "Channel".to_string(),
            placement: SelectPanelPlacement::TopStart,
            anchor: Some(SelectAnchorRect { x: 0.0, y: 120.0, width: 180.0, height: 32.0 }),
            anchor_selector: Some("#channel-trigger".to_string()),
            active_branch: Some(SelectPanelBranch::Popout),
            sheet_on_mobile: false,
        }
    }
}
```

向上定位就是重點：頁面底部的控制項在觸發器**上方**開面板，而兩張卡片都以 `top-start` 這麼說（Rust 幾何寫 `bottom` 而不是 `top`，所以不需要面板高度）。Rust 卡片加上 `anchor_selector`，因為矩形無法回答「按壓落在觸發器上嗎？」——而 `sheet_on_mobile: false` 在 Rust 一側把彈出層釘住，那是 TSX 卡片在預覽裡永不出桌機斷點而免費得到的。

`[D]` **沒有自動翻轉、沒有夾限。** 兩個功能都需要*實測*的面板盒（`offsetWidth` / `offsetHeight`、彈出層視窗區、內縮夾限），而 crate 沒有 ref 加量測的配對。Rust 鏡像原樣用所放置的側／對齊——正是 Vue 的 `autoFlip: false` 路徑——所以 `data-side` / `data-align` 帶**所放置**的方向，而 Vue 寫的是**已解析**的方向。

`[D]` **沒有斷點自動關閉。** 視窗區跨過 768px 時 Vue 關閉開著的面板。Rust 分支每次渲染重新決定（或由 `active_branch` 釘住）；宿主在 resize 時經由匯出的 `select_panel_branch(sheet_on_mobile, viewport_width)` 重新求值。

> **原始碼缺陷（Rust）。** `SelectPanelProps::open` 記載為「Vue: `open`, required — CONTROLLED (the parent owns the flag)」，但它**沒有 `#[default]`**——上面生成的 API 表在 Default 欄顯示 `false`，只因為工具回落到型別自己的預設。所以 Rust 呼叫點確實必須寫 `open:`，而 `..Default::default()` 會默默給出 `open: false`。什麼都不會壞；風險是宿主用 `..Default::default()` 建 props 並默默什麼都不渲染，因為關閉的面板依設計產生空 vnode（「a closed panel mounts no surface」）。請明確傳 `open: true`（或宿主的真實旗標）。

> **原始碼缺陷（Rust）。** 底板分支的 ✕ 字形繪在 `IconButtonSize::glyph_px`（size 32 時 20px）而不是 Vue 的字面 16，這是 `IconButton` 鏡像為每個呼叫方記載的列級分歧。那是外觀問題，但它意味著底板關閉按鈕在 Rust 一側比 Vue 一側明顯更大。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `open` | `Boolean` | — | ✓ |
| `anchorRef` | <code>Object as PropType&lt;PanelAnchor &#124; null&gt;</code> | `null` | — |
| `title` | `String` | `""` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `offset` | `Number` | `4` | — |
| `matchAnchorWidth` | `Boolean` | `true` | — |
| `maxHeight` | `String` | `undefined` | — |
| `sheetOnMobile` | `Boolean` | `true` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:open` | `boolean` |
| `keydown` | `KeyboardEvent` |

### Rust

**屬性** — `SelectPanel`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Vue: `open`, required — CONTROLLED (the parent owns the flag). |
| `options` | `Vec<SelectOption>` | `[]` | The rows the surface carries. |
| `model_value` | `String` | `""` | The row that reads as selected (`data-checked`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight; `-1` means "none" (Vue: the local `highlightedIndex` ref). |
| `title` | `String` | `""` | Sheet heading and the popout's `aria-label` (Vue: `title`, published as <code>title &#124;&#124; undefined</code>). |
| `placement` | `SelectPanelPlacement` | `SelectPanelPlacement::BottomStart` | Desktop-popout placement (Vue default `"bottom-start"`). |
| `offset` | `f64` | `4.0` | Gap between the trigger and the popout, in px (Vue default 4). |
| `match_anchor_width` | `bool` | `true` | Tie the popout's minimum width to the trigger (Vue default true). |
| `max_height` | `Option<String>` | `None` | Cap for the DESKTOP POPOUT, as any CSS length (Vue: `maxHeight`). |
| `pinned_header` | `Option<Element>` | `None` | Vue's `pinnedHeader` SLOT: chrome that must stay reachable while the content scrolls — a live-filter search field above a long catalog, first of all. |
| `sheet_on_mobile` | `bool` | `true` | Dock as a bottom sheet on phone-width viewports (Vue default true). |
| `active_branch` | `Option<SelectPanelBranch>` | `None` | The form factor the surface opened in (Vue's local `activeBranch` ref, promoted like the other refs). |
| `anchor` | `Option<SelectAnchorRect>` | `None` | The trigger rect to anchor against (`feedback::popover:: anchor_rect_from_element_id` measures one by id). |
| `anchor_selector` | `Option<String>` | `None` | A CSS selector for the trigger the host anchors against (Vue: `anchorRef`). |
| `class` | `String` | `""` | Extra class on the surface root (the popout host / the sheet panel). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen row's value. |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index. |

<!-- api:end -->

## 無障礙

- 用 `title` 為表面命名：它成為彈出層的 `aria-label`，而在底板上它既是標題也是無障礙名稱。沒有標題的面板是無名層。
- 底板分支是真對話框：`role="dialog"`、`aria-modal="true"`、`tabindex="-1"`、抓取條，以及由本地化「Close」標示的 ✕。彈出層分支沒有自己的 `role`——列預期攜帶語意。Vue 把 `keydown` 轉發給擁有者，好讓它的選項模型提供 `aria-selected` / listbox 角色；Rust 鏡像渲染 `div.hk-select-option` 標記，把角色留給宿主自己的包裝。
- Escape 關閉一層並消費那個鍵（`select_panel_key_action` → `CloseAndConsume`），所以託管面板的對話框保有自己的 Escape。方向鍵繞回；Enter 只提交可提交的列；其他每個鍵都被轉發。
- 面板必須持有焦點，它的鍵才會到達，而 Vue 的底板在開啟時聚焦自己。Rust 鏡像不會——由宿主移入焦點並在關閉時還原。
- 列以**只在存在**的屬性標記狀態：`data-highlighted`、`data-checked`、`data-disabled` 要嘛存在（`="true"`）要嘛缺席，永不 `="false"`，因為序列化的 `"false"` 仍會配上 `[data-*]` 選擇器。請把它們當布林讀，不是字串。
- 把搜尋欄位放進 `pinnedHeader`，不是放進捲動內容：否則第一次滑動就把篩選（及其焦點環）捲出底板。
- `[D]` Vue 在手機底板上跑重複標題過濾器（`.hk-sheet-dup-title` 藏起以重複面板標題開場的內容）。Rust 鏡像只渲染列，永不掃描；那個類別仍是給自己搭標記的宿主的鉤子。

## 相關元件

- [PopupSelect](./popup-select.md) —— 與這個面板並列建置的觸發器加清單控制項。
- [Popover](./popover.md) —— 通用錨定表面，當內容沒有選項模型時。
- [ContextMenuProvider](./context-menu-provider.md) —— 這份畫布上由指標錨定的選單。
- [Select](./select.md) —— 這個表面所抽取自的標準欄位。
