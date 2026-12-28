---
title: 輕提示
icon: bell
component:
  layer: layer2
  group: popovers
  order: 180
  vue: HkToast
  rust: Toast
  rust_parts: [ToastItemView]
---

# Toast 輕提示

`HkToast` 渲染瞬時角落堆疊：固定 top-end 直欄裡每個**型別**一張卡，每張卡顯示一則訊息（最近一則已完成交換進來的）、一個逐型別字形、選填的「N msgs」計數器、選填的行內動作按鈕、選填的複製按鈕與關閉 ✕。它是 store `useToast()` / `use_toast()` 的渲染器；store 決定堆疊什麼，卡片只畫它。

- 當頁面需要說點什麼並繼續工作時用它——「Saved」、「Upload failed」。請經由 store 推（`toast.success("…")`），永不手工掛載卡片：store 擁有逐型別槽、時長、訊息上限與計時器。
- 流程繼續前必須被**回答**的提示是 [BlockingToast](./blocking-toast.md)——它永不自動消失。
- 住在外觀列裡、緊鄰某個條件的狀態晶片（進行中的載入、上游中斷）是 [PersistentToast](./persistent-toast.md)；一排那些帶溢出的則是 [PersistentToastGroup](./persistent-toast-group.md)。

## 匯入

```tsx
import { HToast, useToast } from "@celestia-island/hikari";
import type { ToastAction, ToastItem, ToastMessage, ToastType } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Toast, ToastItemView, use_toast, ToastStore, ToastType,
                                   // ToastSlot, ToastMessage, ToastAction, ToastOptions,
                                   // toast_count_label, toast_auto_dismiss_ms
use hikari_components::prelude::*; // ToastProps, ToastItemViewProps, rsx!, VNode, Callback, Signal
```

Vue 元件匯出為 **`HToast`**；`HkToast`（與 `HkToastItem`）不在根 barrel，所以 `import { HkToast } from "@celestia-island/hikari"` 解析不了——請用 `HToast`。它的 props 是 `teleport`，預設 `true`。Rust 形態是 `Toast(ToastProps { … })`。

## 每型別一個槽，以及訊息如何落進去

推送以**型別**聚合：`error`、`success`、`warning`、`info`、`loading`——每種至多一個槽，依首次推入順序。同型別的每次再推都附加到那個槽的訊息清單，最多 `MAX_TOASTS_PER_SLOT`（5）；超過就丟掉**最舊的訊息**。連續推同樣的文字是**重複**：它取代前一條目而不是附加，重用它的 id，並重啟消失時鐘。卡片在 `count > 1` 時顯示成「N msgs」計數器，而內容體仍一次顯示一則訊息——最新的那則，在它的交換視窗關閉之後（見下）。

```hikari tsx
import { ref, onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

const toast = useToast();
const mounted = ref(false);

onMounted(() => {
  mounted.value = true;
  toast.success("Config saved");
  toast.show("Export queued", { type: "info" });
  toast.error("Upload failed");
});

export default () => (
  <div>
    <HToast />
    <p>{`Slots: ${toast.toasts.length}`}</p>
  </div>
);
```

```hikari rust
fn ignore_copy(_text: String) {}

rsx! {
    div {
        Toast { on_copy: Some(Callback::new(ignore_copy)) }
    }
}
```

TSX 卡片在掛載時種下三個槽——綠色成功、藍色資訊與紅色錯誤——各有自己的字形與自己的時鐘。Rust 卡片是**靜止帧**：什麼都沒推，所以堆疊是空直欄。那一側的 store API 是 `use_toast()`，一個可複製的 `ToastStore` 手柄，帶 `success`、`error`、`show`、`push`、`loading`、`remove` 與 `slots`。

## 動作按鈕、複製按鈕與關閉 ✕

行內動作（`action.label` + `action.onClick`，今天刪除後是「Undo」）**歸最近那次推送所有**：每次推送設定或清除它，所以純訊息會把按鈕從共用槽移除。動作是單次，而卡片**先**被關閉、處理器**後**跑——會拋出的處理器無法把已關閉的輕提示留在畫面上。`copyable` 是單調升級（明確 `true` 為整個槽打開且永不關閉），而預設只有 `error` / `warning` 是 `true`；複製負載是每則堆疊訊息以空行連接。✕ 永遠移除槽。

Rust 宿主自己提供剪貼板水槽：`Toast { on_copy }` 是接收那個連接文字的 `Callback<String>`，因為 crate 不暴露剪貼板操作。`ToastItemView` 裡同樣的接縫是 `on_copy`。

```hikari rust
rsx! {
    div {
        ToastItemView {
            slot: ToastSlot {
                id: 1,
                toast_type: ToastType::Error,
                messages: vec![
                    ToastMessage { id: 1, text: "Upload failed: 503 from storage".to_string() },
                    ToastMessage { id: 2, text: "Upload failed: 504 from storage".to_string() },
                ],
                duration: Some(30000),
                copyable: true,
                action: Some(ToastAction {
                    label: "Retry".to_string(),
                    on_click: None,
                }),
            },
            displayed: Some(ToastMessage {
                id: 2,
                text: "Upload failed: 504 from storage".to_string(),
            }),
        }
    }
}
```

```hikari tsx
import { onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

export default () => {
  const toast = useToast();
  onMounted(() => {
    toast.show("Upload failed: 503 from storage", {
      type: "error",
      copyable: true,
      action: { label: "Retry", onClick: () => {} },
    });
    toast.show("Upload failed: 504 from storage", { type: "error", copyable: true });
  });
  return <HToast />;
};
```

一個槽、兩則訊息、最新那則顯示、計數器讀「2 msgs」。卡片帶行內動作、複製按鈕與 ✕——一列三個控制項。Vue 卡片是活的：✕ 從 toast store（文件頁共享的模組級單例）移除該則，複製按鈕寫入剪貼簿，Retry 執行一個空回呼。Rust 卡片是靜止帧——它的控制項不會動作。

## 計時、輪替與 Rust 差異

每個型別有預設時長：`error` / `warning` 30 秒、`success` / `info` 3 秒、`loading` 永不（`0`）；逐呼叫的 `duration` 覆寫它，而 `0` 表示「等 ✕」。時鐘在每次推入該槽時**重啟**。堆疊好幾則訊息時，內容體 out-in 交換到最新那則（約 150 ms 視窗）——你在快照裡看到的卡片是那個輪替的單一帧，永不是動畫。

> **Rust 差異，於原始碼中宣告。** store 是每個 `Toast` 宿主共用的 thread-local，所以兩個已掛載宿主渲染同樣的堆疊；樣式表的 `hk-toast-enter/leave/move` 過渡類別與離開幾何釘住沒有重現（被移除的槽在下次渲染就消失）；容器就地渲染——`position: fixed` 做那個工作——並失去覆蓋根的層疊圍籬；`error` 用 `MdiIcon::Alert` 而 `success` 用 `MdiIcon::Check`，這些名字畫的是 lucide 的 `circle-alert` 與 `check`，而不是 Vue 所用的 `XCircle` / `CheckCircle` 這對雙胞胎。

> **數字字面量。** 範例以沒有數字分隔符的寫法拼時長（`Some(30000)`），與型別預設的讀法相符（`error` / `warning` 30 秒、`success` / `info` 3 秒）。那是風格，不是限制——像 `Some(30_000)` 這樣分組的字面量是普通 Rust，建得起來。

> **Rust 缺口。** `Toast` / `ToastItemView` 在 Rust 不取 icon prop：`ToastItemViewProps` 是 `slot`、`displayed`、`on_remove`、`on_copy`。在 `rsx!` 區塊裡傳 `icon: …` 以 `error[E0560]: struct 'hikari_components::ToastItemViewProps' has no field named 'icon'` 失敗。渲染 `Toast` 本身確實建得起來——它掛載 thread-local store 的容器並印出 store 已持有的任何東西（`Toast {}` 渲染空的 `div.hk-toast-container`），那是一個還沒推任何東西的宿主的誠實快照。

```hikari tsx
import { ref, onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

const toast = useToast();
const mounted = ref(false);

onMounted(() => {
  mounted.value = true;
  toast.show("Preparing export", { type: "info", action: { label: "Undo", onClick: () => toast.show("Export cancelled") } });
});

export default () => (
  <div>
    <HToast teleport={false} />
    <p>{`Slots: ${toast.toasts.length}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div {
        ToastItemView {
            slot: ToastSlot {
                id: 2,
                toast_type: ToastType::Warning,
                messages: vec![ToastMessage {
                    id: 3,
                    text: "Disk is 91% full".to_string(),
                }],
                duration: Some(30000),
                copyable: true,
                action: None,
            },
            displayed: Some(ToastMessage {
                id: 3,
                text: "Disk is 91% full".to_string(),
            }),
        }
    }
}
```

TSX 卡片以 `teleport: false` 掛載堆疊，那是擁有自己層疊 context 的宿主外殼所用的面容——teleport 出去的帶會被外殼自己的背景蓋過。Rust 卡片是單一訊息形狀：一則警告、複製按鈕、沒有計數器、沒有動作。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `teleport` | `Boolean` | `true` | — |

### Rust

**屬性** — `Toast`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `on_copy` | `Option<Callback<String>>` | `None` | Copy sink for the per-item copy button: receives the slot's messages joined by a blank line (Vue: the item's own `useClipboard()`). |
| `class` | `String` | `""` | — |


**屬性** — `ToastItemView`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `slot` | `ToastSlot` | `Default::default()` | The aggregated slot (Vue: the item's `toast` prop). |
| `displayed` | `Option<ToastMessage>` | `None` | The message the rotation gate displays (Vue: `displayedMessage`); `None` renders empty text. |
| `on_remove` | `Option<Callback<u64>>` | `None` | Fired with the slot id when the ✕ or the inline action dismisses it (Vue: the `remove` emit). |
| `on_copy` | `Option<Callback<String>>` | `None` | Fired with the joined text when the copy button is clicked. |

<!-- api:end -->

## 無障礙

- 每張卡是自己的即時區域：`error` 是 `role="alert"` + `aria-live="assertive"`，其他每個型別是 `role="status"` + `aria-live="polite"`。所以錯誤打斷螢幕閱讀器，其餘排在它正在說的東西之後。
- 計數器（「2 msgs」）是即時區域裡的純文字，所以它與旁邊那則訊息一起被播報——不是作為另一次更新。
- 複製與關閉控制是真按鈕，無障礙名稱來自 i18n 字串 `hikari::toast.copy` / `hikari::toast.close`（以及懸停提示的 `title`）；行內動作的可見標籤**就是**它的名稱——Vue 刻意不加 `title`，所以提示永不重複按鈕。
- 訊息 span 帶 `title` = 完整文字，那是被夾限到三行的訊息的唯一懸停可負擔性。
- 堆疊是固定直欄，沒有地標角色，除了逐卡按鈕之外沒有東西可聚焦；輕提示永不取焦點，所以鍵盤使用者只能藉由 Tab 進角落到達它的按鈕。

## 相關元件

- [BlockingToast](./blocking-toast.md) —— 等待回答的輕提示形狀提示。
- [PersistentToast](./persistent-toast.md) —— 條件成立期間留著的外觀列晶片。
- [PersistentToastGroup](./persistent-toast-group.md) —— 一排那些晶片，帶「+N」溢出。
- [IconButton](./icon-button.md) —— 卡片所搭的複製／關閉座位。
