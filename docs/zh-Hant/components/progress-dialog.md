---
title: ProgressDialog 進度對話框
icon: loader-circle
component:
  layer: layer2
  group: dialogs
  order: 50
  vue: HkProgressDialog
  rust: ProgressDialog
---

# ProgressDialog 進度對話框

`HkProgressDialog` 是**單例**任務視窗：一個全域表面，由服務呼叫而不是 prop 開啟，顯示標題、確定進度條或不確定轉圈，以及可捲動的日誌尾巴。它渲染在 [HkModal](./modal.md) 之上，帶 `closable: false`——一個使用者無法按 Escape 中途關掉的任務。

- 當長時間操作同時以文字與百分比回報進度時用它：一次匯入、一次建置、一次遷移、一次批次上傳。
- 一個應用裡正好**只有一個**。那就是重點：呼叫方不渲染元件，它呼叫 `showProgressDialog({ title })` 並得到一個手柄，往裡面推入行與值。兩個並行任務會搶同一個表面，所以請排隊，或給第二個自己的內容體。
- 小型的行內指示，請用條本身——[ProgressBar](./progress-bar.md)——或 [Spinner](./spinner.md)。使用者*可以*關掉的對話框，請用 [Modal](./modal.md)。

## 匯入

```tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog, useProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";
```

```rust
use hikari_components::*;          // ProgressDialog, use_progress_dialog, show_progress_dialog,
                                   // ProgressDialogHandle, ProgressDialogState, MAX_LOG_LINES
use hikari_components::prelude::*; // rsx!, VNode
```

兩個實作的匯出方式不同，而這是照本頁寫程式碼之前最該知道的一件事：

- **Vue** 從套件 barrel 匯出表面元件（`HkProgressDialog`），但服務——`showProgressDialog`、`useProgressDialog` 與 `ProgressDialogHandle` 型別——**沒有**從 `@celestia-island/hikari` 再匯出；它只經由套件的 `./composables/*` 子路徑到達，如上方匯入所示。
- **Rust** 從 crate 根匯出元件（`ProgressDialog`）與整個服務（`show_progress_dialog`、`use_progress_dialog`、`ProgressDialogHandle`、`ProgressDialogState`、`MAX_LOG_LINES`），所以慣用的 glob 全都抓得到。

Rust 的 `ProgressDialog` 是這個家族「每個 prop 都可以省略」規則的例外：**它完全不取 props。** 它渲染的一切都來自單例 store，那就是為什麼 Rust 圍欄無法靠傳參數畫出開啟的視窗——下面的範例必須先開 store。

## 一個 store，三個動詞

`showProgressDialog({ title })`（Rust：`show_progress_dialog(title)`）建立或**重設** store——設標題、清日誌、`value` 回到 `null`、`max` 回到 `100`、`open` 為真——並回傳手柄。手柄在兩側都正好三個動詞：

- `log(line)` 附加一行。超過 200 行時頭部被修剪（Vue 的 `MAX_LOG_LINES`、Rust 的公開 `MAX_LOG_LINES`），所以多話的任務不會讓 DOM 無界生長。
- `setProgress(done, total?)` 設值，有給總量時也設分母。缺少總量保留先前的 `max`——兩側同一規則。
- `close()` 把 `open` 翻成 false。

**每次 `showProgressDialog` 呼叫都會重設整個 store**，不只是它的標題：日誌被清空，進度回到不確定。所以想保留先前行的兩階段任務，必須重用第一個手柄而不是再開一個。每個應用一個 store，所以任務中途開它的第二個呼叫方會默默接管第一個的視窗。

`value` 為 `null` 期間內容體顯示置中轉圈；`setProgress` 一跑過它就顯示帶百分比標籤的小進度條。指示下方的日誌坐在 `.s-progress-dialog-log` 這個等寬窗格裡，而只有至少有一行時才渲染。

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

// The service is a module singleton: opening it here paints the surface on
// this very card, which keeps the preview self-contained.
const handle = showProgressDialog({ title: "Importing records" });
handle.log("Reading people.csv");
handle.log("12 columns detected");
handle.setProgress(42, 120);

export default () => <HkProgressDialog />;
```

```hikari rust
// The store is a thread-local singleton: `show_progress_dialog` resets it and
// returns the handle the fence below reads its state from.
let handle = show_progress_dialog("Importing records");
handle.log("Reading people.csv");
handle.log("12 columns detected");
handle.set_progress(42.0, Some(120.0));
rsx! {
    ProgressDialog {}
}
```

兩張卡片顯示同一個視窗：標題、帶標籤的 42/120 條，以及兩行日誌。沒有 prop 可傳——表面讀單例，所以狀態必須先種進去。

## 日誌、捲動與兩種形態

日誌窗格**不是**自己的捲動區。它在對話框內容體捲動器裡無上限生長，那是視窗唯一的捲動條（2026-09-08 的稽核移除了窗格原本攜帶的巢狀軌道）。Vue 接著在每行到達時把那個視窗捲到底，好讓最新一行保持可見。那個尾隨 watcher 需要 DOM 量測，而 Rust 鏡像把它留掉：日誌就只是生長，捲動是宿主的事。

`close()` 是視窗消失的唯一方式，因為對話框以 `closable: false` 渲染，而元件的 `update:modelValue` 處理器是刻意的空操作。那有一個呼叫方必須預先規劃的後果：**✕ 永不渲染，Escape 與遮罩按壓都不關閉視窗。** 若任務可能卡住，請給使用者另一條出路——周圍頁面的取消按鈕、一個呼叫 `close()` 的看門狗。

**[D]** `use_progress_dialog()`（Rust）／`useProgressDialog()`（Vue）都回傳原始 store 而不是副本——在 Rust 是 `Signal<ProgressDialogState>`；每次呼叫回傳同一個手柄的複製，所以讀它的兩個元件看到同樣的狀態。在 Vue 裡 store 是 `reactive` 物件，所以讀 `state.logs` 的元件會隨行到達而重新渲染；在 Rust 裡讀取是 `ProgressDialog` 渲染時取的快照，而宿主在 signal 變更時重新渲染。

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog, useProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

const handle = showProgressDialog({ title: "Rebuilding index" });
handle.log("Scanning 1 of 4 shards");

// Reading the store directly is the escape hatch for a page that wants to
// render its own status line beside the window.
const state = useProgressDialog();

export default () => (
  <div>
    <HkProgressDialog />
    <p>{`Open: ${String(state.open)} — ${state.logs.length} line(s) buffered`}</p>
  </div>
);
```

```hikari rust
let handle = show_progress_dialog("Rebuilding index");
handle.log("Scanning 1 of 4 shards");
// No `set_progress` call: `value` stays `None`, so the surface draws the
// indeterminate spinner instead of the bar.
let state = use_progress_dialog();
let buffered = state.read().logs.len();
rsx! {
    div { style: "display:grid;gap:8px",
        ProgressDialog {}
        p { {format!("{buffered} line(s) buffered")} }
    }
}
```

不確定分支：沒有 `setProgress` 呼叫時視窗顯示轉圈與日誌，那是無法回報百分比的任務所用的正確形狀。

## 哪些僅限 Vue，以及鏡像留下什麼

- **標題、寬度、可關性。** 兩種形態釘住同樣的外觀：`closable: false` 與 `30rem` 寬度。兩者都不可設定，所以標題很長的任務會被截斷而不是把視窗撐寬。
- **尾隨。** Vue 在每次附加時把視窗捲到最新一行；Rust 鏡像沒有量測趟，所以它的日誌就只是生長，由宿主捲動。
- **執行期註冊。** Vue 的服務在首次使用時把自己回報進執行期註冊表（`readHkRuntime("progressDialog")`），所以活的對話框樹可被檢視；Rust store 沒有對應物。
- **沒有 `afterLeave`、沒有 back guard。** 表面在兩側都不暴露離開事件。Vue 的對話框會為返回手勢推一筆歷史記錄，但 guard 閘控在 `closable` 上，而那在這裡是 `false`，所以視窗永不消費返回按壓；Rust 框架兩者都沒有。

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

const handle = showProgressDialog({ title: "Exporting archive" });
handle.setProgress(0, 3);
handle.log("Packing documents");
handle.log("Packing images");

export default () => <HkProgressDialog />;
```

```hikari rust
let handle = show_progress_dialog("Exporting archive");
handle.set_progress(0.0, Some(3.0));
handle.log("Packing documents");
handle.log("Packing images");
rsx! {
    ProgressDialog {}
}
```

只有步數的任務：`setProgress(0, 3)` 事先固定分母，所以之後每次沒有總量的 `setProgress(n)` 呼叫都讓條保持三段，只移動填充。

<!-- api:start -->
## API

### Vue

### Rust

**屬性** — `ProgressDialog`

<!-- api:end -->

上面兩張表刻意是空的：兩種形態在這裡都讀作無 prop，
而生成區塊只印標題就說了這一點。**`ProgressDialog` 完全不宣告 props** —— 連空結構都沒有 ——
Vue 表面也不宣告。它們整個契約就是單例服務與它的手柄，
記載於「一個 store，三個動詞」；結尾的 `setProgress` / `close` 行為是這兩個元件僅有的 API。
- 視窗是對話框的 `role="dialog"` 帶 `aria-modal="true"`，而且它**有名字**：store 的標題到達框架的 `aria-label` 以及可見標題，所以渲染出的標記帶 `aria-label="<title>"`（已對建置出的快照驗證）。那個標題是唯一的名稱——需要更多 context 的任務屬於日誌行。

## 無障礙

- 這裡沒有任何東西是即時區域。`log()` 與 `setProgress()` 都不向輔助技術宣告任何東西，所以盲使用者只能靠導覽進對話框來得知進度。需要口述進度的頁面，應該把手柄狀態鏡像進自己的 `aria-live="polite"` 狀態行——store 正是為此可讀。
- **沒有關閉可負擔性**：沒有 ✕、沒有 Escape、沒有遮罩按壓。那對必須完成的任務是對的，但那意味著呼叫方擁有逃生口。務必把進度視窗配上取消路徑（周圍頁面的按鈕、呼叫 `close()` 的逾時），否則卡住的任務會留給使用者一個離不開的視窗。
- 日誌窗格是等寬且樸素的：每個條目是沒有角色、沒有自己樣式的裸 `<li>`，所以說「failed」或「skipped」的行在對話框裡被讀成普通文字。必須被*告知*而不是只能找到的任何東西，應該經由下方的狀態行，而不是經由尾巴裡的顏色或位置。
- Rust 表面不取 props 並在 store 關閉時什麼都不渲染，所以在應用根上掛載一次、只經由 `show_progress_dialog` 驅動它的宿主，與 Vue 契約完全相符。
- [Modal](./modal.md) —— 這個視窗所坐的框架，也是使用者必須能關掉時的選擇。

## 相關元件

- [ProgressBar](./progress-bar.md) —— 這個視窗裡的軌道，以及所有更小事物的行內指示。
- [Spinner](./spinner.md) —— 任務在第一次量測之前所顯示的不確定狀態。
- [ConfirmDialog](./confirm-dialog.md) —— 通常*啟動*這種任務的決定。
- [Toast](./toast.md) —— 使用者人在別處時完成的任務所用的短命通知。
- [Spinner](./spinner.md) —— 任務在第一次量測之前所顯示的不確定狀態。
