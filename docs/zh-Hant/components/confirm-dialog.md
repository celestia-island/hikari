---
title: 確認對話框
icon: circle-question-mark
component:
  layer: layer2
  group: dialogs
  order: 30
  vue: HkConfirmDialog
  rust: ConfirmDialog
---

# ConfirmDialog 確認對話框

`HkConfirmDialog` 是短確認：一句訊息、一個主要動詞與一個關閉動詞，在緊湊的 24rem 框架裡，而不是半空的對話框。它是 [HkModal](./modal.md) 之上的薄組合——框架、變暗背景、焦點陷阱、Escape 與遮罩路徑都屬於對話框——而它自己的契約是關於一個*決定*意味著什麼：外觀走哪條路徑，以及呼叫方得到哪兩個 emit。

- 當答案是二選一、句子很短時用它：「Delete these 3 rules?」——一個動詞與一個關閉。
- 當表面有表單、好幾個欄位，或使用者必須先讀完才能動的內容體時，用 [Modal](./modal.md)；帶核取方塊或打字確認的較長決定，對話框也是正確的宿主。
- 要從不渲染元件的呼叫點以命令式升起確認時，用 [MessageBox](./message-box.md)，那是承載同一對按鈕的命令式手足。

## 匯入

```tsx
import { HkConfirmDialog } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ConfirmDialog, ConfirmVariant
use hikari_components::prelude::*; // ConfirmDialogProps, rsx!, VNode, EventHandler, MouseEvent
```

Rust 形態是普通函式 `ConfirmDialog(ConfirmDialogProps { … })`。在 `rsx!` 裡每個 prop 都可以省略，而關閉時什麼都不渲染。注意開啟旗標在 Vue 一側的名字：這個元件用 `open` / `update:open`，**不是** `modelValue`。

## 一個決定、兩顆按鈕，與一條關閉路徑

這一對住在對話框的頁腳帶裡：**主動作在前**，關閉在後——與家族其他成員共用的訊息框順序。這一列是純視覺列，所以它在 `dir="rtl"` 下鏡像，不需要任何重排邏輯。訊息在上方、在內容體裡，對著 4rem 的下限垂直置中，好讓一行確認不會看起來侷促。

`confirmVariant` 選確認墨色：`danger`（預設——確認通常是關於某件不能復原的事）或 `primary`。關閉按鈕永遠是 `secondary`。兩個標籤在 prop 為空時都回落到本地化的 `hikari::confirmDialog.confirm`（「Confirm」）與 `hikari::confirmDialog.cancel`（「Cancel」），所以頁面永遠不會出貨一顆未翻譯的空按鈕。

`loading` 鎖住這個決定：✕ 消失（對話框以 `closable: false` 渲染）、關閉按鈕 `disabled`、確認按鈕顯示它的忙碌狀態。那正是呼叫方在等確認背後動作時想要的形狀——沒有任何東西能被回答兩次。

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    title="Delete rules"
    message="Three rules will stop running immediately. This cannot be undone."
    confirmLabel="Delete"
    cancelLabel="Keep"
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```

```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        title: "Delete rules".to_string(),
        message: "Three rules will stop running immediately. This cannot be undone.".to_string(),
        confirm_label: "Delete".to_string(),
        cancel_label: "Keep".to_string(),
    }
}
```

兩張卡片畫出同一個 24rem 框架，連同它的標題列與頁腳那一對。在快照裡兩顆按鈕都不做事；Vue 一側請接上三個 emit，Rust 一側接上兩個 `on_*` 處理器。

## 外觀做什麼——以及為什麼它絕不是空操作

`open` 在兩種形態裡都是**呼叫方擁有**，所以關閉只是請求：元件告訴呼叫方關閉，並持續渲染直到呼叫方把旗標寫回去。要緊的是關閉走的是*哪一條*通道。

**[D]** Vue 與 Rust 對視窗外觀的意義看法不同，而 Vue 的行為才是產品需要的：

- **Vue** —— `onModalUpdate` 檢視對話框的請求。`true` 轉發為 `update:open`；`false` 走 `onCancel()`，它發出 `cancel`**與** `update:open(false)`。所以 ✕、遮罩按壓與 Escape 全都是**取消**：等待答案的呼叫方會結案，視窗會降下來。這是刻意的——較早的行為把關閉只轉發為 `update:open`，讓對話框留在畫面上、呼叫方的 promise 一直待定到卸載（2026-09-11 事故）。
- **Rust** —— 外觀的關閉被**在內部路由到對話框的 `on_close`，而鏡像把它接到與 `on_cancel` 相同的處理器**。所以 `on_cancel` 會觸發，而 `on_open_change` 拿不到 `false`。`ConfirmDialogProps` 不暴露自己的 `on_close`；只監聽 `on_open_change` 的宿主，會看到一個看起來像空操作的 ✕，直到它也處理 `on_cancel`。

`loading` 在兩側都被誠實地鏡像：對話框上的 `closable: false`、停用的關閉按鈕、忙碌的確認按鈕。在 Vue 裡那個狀態下 ✕ 不見了，所以外觀路徑被完全關上。

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    title="Archive project"
    message="The project is removed from every dashboard. History is kept."
    confirmVariant="primary"
    confirmLabel="Archive"
    cancelLabel="Not now"
    loading
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```

```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        title: "Archive project".to_string(),
        message: "The project is removed from every dashboard. History is kept.".to_string(),
        confirm_variant: ConfirmVariant::Primary,
        confirm_label: "Archive".to_string(),
        cancel_label: "Not now".to_string(),
        loading: true,
    }
}
```

忙碌的那一幀：標題列裡沒有 ✕（對話框以不可關閉渲染），關閉按鈕變暗、確認按鈕轉圈。兩張卡片是同一個狀態，而兩者都不改變它——`loading` 是 prop，不是元件自己結束的東西。

## 比看起來窄：哪些沒有轉發

包裝渲染的是對話框表面的一個固定子集，而那個子集就是全部契約：`title`、`closable` 與寬度預設 `24rem`，加上訊息與那一對。HkModal 上其他東西都搆不到——而兩個實作也開始對那一對該放哪裡*意見不一*：

- **[D] 那一對渲染在哪裡。** Vue 把確認那一對放在 HkModal 的 `footer` 插槽（2026-11-05 的移動，也就是 [MessageBox](./message-box.md) 所用的同一個插槽），所以按鈕坐在有框線的頁腳帶裡。Rust 鏡像把訊息*與* `hk-confirm-dialog-actions` 列都當成 `Modal` 的內容體子節點傳進去，所以那一對渲染在**內容體裡面**，在框架底部內距之上，且沒有分隔條。類別完全相同（`hk-confirm-dialog`、`hk-confirm-dialog-message`、`hk-confirm-dialog-actions`、`hk-confirm-dialog-btn`），共用的樣式表也照樣為這一列定尺寸；不同的是那條帶。
- **按鈕渲染器。** Vue 用 `HButton`（`size="md"`）；Rust 鏡像用 crate 自己的 `Button`，尺寸 `ButtonSize::Md`。兩者發出同樣的類別契約（`.hk-btn` + `.hk-btn-<variant>` + `.hk-btn-md`），所以這一列看起來一樣；請把它當成同一顆按鈕，而不是第二個特性。
- 兩種形態都不暴露 `width`、`padding`、`surfaceTitle` 或對話框的任何執行期 props：那些決定是關閉的。若確認需要其中一個，它就不再是確認了——請用 [HkModal](./modal.md) 建它。
- `title` 是選填的，而省略它是有代價的。對話框的頁首帶在有標題、有頁首插槽**或** `closable` 時渲染，所以在這裡頁首永遠存在——沒有標題的確認會渲染一條只有**空 `h2`** 與 ✕ 的橫條，而它的無障礙名稱也是空的。凡是螢幕閱讀器會遇到的，都請傳標題。

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    message="Discard the unsaved draft?"
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```

```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        message: "Discard the unsaved draft?".to_string(),
    }
}
```

只有訊息、預設標籤對的確認：「Confirm」與「Cancel」在兩側都來自 i18n bundle，所以同一個圍欄在任何頁面上都渲染出已本地化的按鈕。這個圍欄的 Rust 渲染標記是框架上的 `aria-label=""`、頁首裡空的 `<h2 class="hk-modal-title"></h2>`，以及內容體裡的這一對——這正是為什麼這個形狀在出貨之前需要 `title`。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `open` | `Boolean` | — | ✓ |
| `title` | `String` | `""` | — |
| `message` | `String` | `""` | — |
| `confirmLabel` | `String` | `""` | — |
| `confirmVariant` | <code>String as () =&gt; "primary" &#124; "danger"</code> | `"danger"` | — |
| `cancelLabel` | `String` | `""` | — |
| `loading` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `confirm` | — |
| `cancel` | — |
| `update:open` | `boolean` |

### Rust

**屬性** — `ConfirmDialog`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `open`, required). |
| `title` | `String` | `""` | — |
| `message` | `String` | `""` | — |
| `confirm_label` | `String` | `""` | Confirm button label; falls back to the localized default. |
| `confirm_variant` | `ConfirmVariant` | `ConfirmVariant::Danger` | Confirm ink: danger (default) or primary. |
| `cancel_label` | `String` | `""` | Cancel button label; falls back to the localized default. |
| `loading` | `bool` | `false` | Busy state: disables the cancel path and the ✕. |
| `on_confirm` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user confirms (before the close request). |
| `on_cancel` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user cancels — including ✕ / overlay / Esc dismissals, so callers can settle their pending decision. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the desired open state after either path. |

<!-- api:end -->

## 無障礙

- 表面是對話框的：`role="dialog"`、`aria-modal="true"`、被鎖住的 Tab 循環，以及關閉時把焦點回復給開啟者。確認框架寬 `24rem`；在觸控寬度下兩顆按鈕長到 44px 的最小目標，並各自依自己的文案定寬——長的確認文案仍保有內距，不會被擠到貼邊。
- 無障礙**名稱**來自對話框的 `aria-label`，也就是 `title`。沒有標題的確認是無名對話框，而訊息文字是*內容*，不是名稱——務必傳 `title`。
- 主要動詞在 DOM 中排在最前，與訊息框家族一致。`confirmVariant="danger"` 是元件自己攜帶的唯一訊號——而且只有顏色；措辭（「Delete」而不是「OK」）是呼叫方的事，那才是螢幕閱讀器實際說的。
- 預設標籤經由 `hikari::confirmDialog.confirm` / `hikari::confirmDialog.cancel` 本地化，所以沒有傳標籤的確認仍以頁面的語言被播報；自訂標籤會無聲地取代那個回落，所以請在你這一側翻譯它。
- **[D]** Rust 框架無條件寫 `aria-label`，所以沒有標題的確認渲染出 `aria-label=""`，而不是像 Vue 那樣省略該屬性。兩種方式下對話框都是無名的——差別只在於屬性存不存在。
- `loading` 期間，關閉按鈕是 `disabled`，而 ✕ 完全不渲染——所以對話框在呼叫方清掉旗標之前是真正的死路。請確保等待中的工作一定會結案這個狀態（失敗時也要 `loading: false`，或關閉對話框），否則使用者會卡在一個再也關不掉的 Escape 鍵上。
- **[D]** Rust 外觀在鍵盤或遮罩關閉時到達 `on_cancel`，卻從不呼叫 `on_open_change(false)`，所以把 `on_open_change` 當成唯一關閉通道的宿主看不到它關閉。關閉請處理 `on_cancel`；同時需要翻開啟旗標的宿主無法從這個元件得到——若旗標必須是權威的，請用 `Modal` 自己建對話框。

## 相關元件

- [Modal](./modal.md) —— 這個元件所建於其上的框架，也是較長決定的宿主。
- [MessageBox](./message-box.md) —— 承載同樣頁腳那一對的命令式手足。
- [AdaptiveDialog](./adaptive-dialog.md) —— 會自適應外殼的對話框，當流程在手機上不同時。
- [Drawer](./drawer.md) —— 停靠在邊緣的表面，而不是置中的中斷。
- [ProgressDialog](./progress-dialog.md) —— 不可關閉的忙碌視窗，當答案是「等」而不是「選」時。
