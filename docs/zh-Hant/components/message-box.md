---
title: MessageBox 消息框
icon: message-square-warning
component:
  layer: layer2
  group: dialogs
  order: 60
  vue: HkMessageBox
  rust: MessageBox
---

# MessageBox 消息框

`HkMessageBox` 是 Windows 風格的消息框：一個小的 26rem 模態，顯示通知、問是／否問題，或收集**一個**值。Vue 一側它不是元件——它是帶三個命令方法的服務物件，每一個掛載自己短命的宿主並回傳使用者決定的 promise。

- 從沒有自己渲染樹可承載對話框的程式碼用它：點擊處理器、鍵盤快捷鍵處理器、表格列回呼裡的刪除確認。呼叫點 await 那個 promise 並據它行動。
- 這個盒子刻意最小化——最多一個輸入，沒有任意內容的插槽。一旦你需要兩個欄位、一個核取方塊或一個清單，請建一個裡面有表單的真 [Modal](./modal.md) 並把它當元件掛載。
- Rust 一側是相反的形狀：`MessageBox` 是普通 `#[component]`，在 `open` 時渲染同一個盒子，並經由 `on_resolve` 回報——元件鏡像，不是服務。下面最後一節就是那個差異。
- 對頁面*確實*會渲染的決定，[ConfirmDialog](./confirm-dialog.md) 是同樣按鈕順序的宣告式對應件。

## 匯入

```tsx
import { HkMessageBox, type HkMessageBoxOptions, type HkMessageBoxPrompt } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MessageBox, MessageBoxKind, MessageBoxTone, MessageBoxOutcome,
                                   // MessageBoxPromptSpec
use hikari_components::prelude::*; // MessageBoxProps, rsx!, VNode, EventHandler
```

`HkMessageBox` 是物件字面量，不是元件：`HkMessageBox.alert(options)` / `HkMessageBox.confirm(options)` / `HkMessageBox.prompt(options)`——它身上別的沒有。Rust 形態是普通函式 `MessageBox(MessageBoxProps { … })`；在 `rsx!` 裡除了 `message` 每個 prop 都可以省略，而開啟狀態住在元件自己的註冊表裡而不是 prop 裡。

## 三個命令、三種 promise 型別

`alert` 在被關閉時解析 `void`。`confirm` 在確認動詞上解析 `true`，在取消、Escape 或背景按壓上解析 `false`。`prompt` 在確認時解析欄位的字串，在任何關閉上解析 `null`。每一種情形裡關閉通道都只結案 promise 一次——取消與確認賽跑不會解析兩次，因為每次呼叫都在一次性旗標後面解析它的 promise。

盒子在 macrotask（`setTimeout(…, 0)`）上開啟，永不在呼叫方點擊派送內同步開啟：在派送中途掛載的盒子會看到同一次點擊到達它剛註冊的文件層級監聽器並立刻關閉自己。宿主在離開過渡結束時回收，或最遲 360ms，而永不回答的盒子有五分鐘安全網——丟失的 `afterLeave`（路由變更清掉 DOM）不得洩漏一個應用。

`tone` 同時做兩件事：它選圖示墨色與確認按鈕的聲音（`danger` → 危險，其他 → 主色）。取消按鈕對 `alert` 隱藏——依定義警告沒有取消——而任何設了 `hideCancel` 的盒子也隱藏。

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
    <button type="button" onClick={() => { void HkMessageBox.alert({ message: "The report was queued." }); }}>
      Alert
    </button>
    <button type="button" onClick={() => { void HkMessageBox.confirm({
      title: "Delete rule",
      message: "The rule stops running immediately.",
      tone: "danger",
      confirmText: "Delete",
      cancelText: "Keep",
    }); }}>
      Confirm
    </button>
    <button type="button" onClick={() => { void HkMessageBox.prompt({
      title: "Rename space",
      message: "Names are shown in every list and export.",
      prompt: { label: "Name", placeholder: "Workspace name", value: "" },
    }); }}>
      Prompt
    </button>
  </div>
);
```

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Confirm,
        tone: MessageBoxTone::Danger,
        title: Some("Delete rule".to_string()),
        message: "The rule stops running immediately.".to_string(),
        confirm_text: Some("Delete".to_string()),
        cancel_text: Some("Keep".to_string()),
        request_id: Some("delete-rule-1".to_string()),
    }
}
```

TSX 卡片就是整個 API：三顆按鈕，各自觸發一個命令。按一顆，盒子就出現在頁面上。Rust 卡片是確認形狀——帶語氣、兩個動詞與請求身分的元件——因為快照從不執行命令；`alert` 與 `prompt` 變體各自在本頁下方有自己的 Rust 卡片。

注意兩個動詞的順序：確認按鈕在前，取消在後——與 [ConfirmDialog](./confirm-dialog.md) 共用的桌機「確定在左／取消在右」慣例。那個順序不是依 RTL 翻轉的；這一列以行內方向排版。

## 提示欄位，以及什麼驗證它

`prompt` 最多一個欄位，由 `HkMessageBoxPrompt` 描述：初始 `value`、`label`、`placeholder`、`"text" | "password" | "number"` 的 `type`、附件用的 `prefix` / `suffix` 渲染函式（一個國碼晶片、一個單位），以及確認時的 `validate(value)` 鉤子。在 Rust 一側同樣的形狀是 `MessageBoxPromptSpec`（`value` / `label` / `placeholder` / `input_type` / `prefix` / `suffix` / `validate`）；它的附件是 `Option<Element>` 插槽而不是渲染函式，所以宿主傳 `Some(rsx! { … })`。`validate` 回傳錯誤字串以**阻擋**確認；字串顯示在欄位下方，盒子保持開啟。新的按鍵會清掉失敗的驗證，所以使用者永不被過期訊息困住。Enter 確認（Vue 以 `isComposing` 防護，所以 IME 候選清單不是送出）。

空值預設不是驗證失敗：`validate` 是唯一規則，所以沒有驗證器的盒子接受空字串。值必填時，寫 `validate: (value) => (value.trim() ? undefined : "Enter a name")`。

**[D]** Rust 鏡像在 `HkInput` 鏡像落地之前渲染 crate 的 `Input`，而它的標籤與驗證列用 `.hk-message-box-prompt-label` / `.hk-message-box-prompt-error`——Vue 樣式表不為這兩個類別設樣式，所以它們在欄位之後畫成普通列，而 Vue 把錯誤放在輸入自己的錯誤插槽裡。Enter 在兩側都確認。驗證器本身是 `Rc<dyn Fn(String) -> Option<String>>`（`MessageBoxPromptSpec::validate`）；下面的卡片把它留成 `None`，因為快照無法在欄位裡打字來展示失敗情形。

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";

export default () => (
  <button type="button" onClick={() => { void HkMessageBox.prompt({
    title: "New API key",
    message: "Give the key a recognisable name.",
    tone: "info",
    confirmText: "Create",
    prompt: {
      label: "Key name",
      placeholder: "ci-runner",
      type: "text",
      validate: (value: string) => (value.trim().length >= 3 ? undefined : "Use at least 3 characters"),
    },
  }); }}>
    Create a key
  </button>
);
```

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Prompt,
        title: Some("New API key".to_string()),
        message: "Give the key a recognisable name.".to_string(),
        confirm_text: Some("Create".to_string()),
        request_id: Some("new-key-1".to_string()),
        prompt: Some(MessageBoxPromptSpec {
            value: "ci-runner".to_string(),
            label: Some("Key name".to_string()),
            placeholder: Some("ci-runner".to_string()),
            ..Default::default()
        }),
    }
}
```

TSX 卡片真的跑驗證器——按「Create a key」、打一個字元、按 Enter，看錯誤阻擋確認直到下一個按鍵。Rust 卡片宣告同樣的提示，預填 `ci-runner`；快照沒有鍵盤，所以它只畫欄位與動詞，別的沒有。

## Rust 鏡像：元件，不是服務

這是比較兩側之前要弄對的一件事。Vue 的 `HkMessageBox`*是*服務：`HkMessageBox.confirm({…})` 建出應用、promise 與拆卸，而呼叫方唯一持有的就是 promise。Rust 沒有 promise，所以 `MessageBox` 是元件，其類 `open` 的生命週期烤進一個小模組註冊表：

- 盒子只在它的註冊表條目開著時渲染。條目以 `instance_key` 為 key（預設 `"message-box"`；同一頁的兩個盒子必須傳不同的 key）並蓋上 `request_id`。**重新顯示已結案盒子的宿主必須傳新的 `request_id`**——註冊表保留已結案旗標，而同一個請求在結案之後會什麼都不渲染。Vue 不需要這個，因為每個 `show()` 都掛載新宿主。
- 結果以 `MessageBoxOutcome` 到達 `on_resolve`：`AlertDismissed`、`Confirmed`、`Cancelled`、`PromptValue(String)` 或 `PromptCancelled`。那是 promise 負載攤平成列舉，而一次性閘門住在註冊表裡，所以在同一個 tick 賽跑的確認與關閉仍只解析一次。
- 回復路徑不是呼叫點的 `.then()`，而是宿主擁有的旗標：宿主保留「哪個盒子開著」——`Signal<String>` 的請求 id，或 `Signal<Option<Request>>`——並從 `on_resolve` 把它寫回 `false`/`None`。那是與函式庫其他每個對話框相同的呼叫方擁有契約。
- `hide_cancel` 鏡像 Vue 的 `hideCancel`，而 `kind` 決定存在哪些動詞：`Alert` 沒有取消，`Confirm` 與 `Prompt` 顯示一個，除非設了 `hide_cancel`。
- 提示欄位的錯誤路徑在鏡像裡是活的，crate 的 `Input` 上的 Enter 確認邊緣也是。那個輸入在這個版本沒有密碼變體（它回落到普通的 `type="password"` 欄位，而不是 Vue 的畫布圓點表面），所以 `"password"` 提示會被遮罩但不是點陣式。錯誤路徑本身：`MessageBoxPromptSpec::validate` 是 `Rc<dyn Fn(String) -> Option<String>>`，在確認結案之前執行，任何回傳字串存進註冊表並畫在欄位下方；按鍵會清掉它。Enter 在兩側都確認，但 Vue 也會略過組合中途到達的鍵（`isComposing`），而這個堆疊的 `KeyboardEvent` 不帶那種旗標（`Input` 自己的 Enter 防護也收到同樣備註），所以確認 IME 候選清單的 Enter 也會送出盒子。

`on_resolve` 每個請求只觸發一次：Vue 在結案時解析它的 promise，而鏡像在同一個點呼叫處理器，每個 `request_id` 一次。同一個 id 的第二次結案是空操作。

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Alert,
        tone: MessageBoxTone::Success,
        title: Some("Invitation sent".to_string()),
        message: "Ana will receive the invite in a moment.".to_string(),
        confirm_text: Some("OK".to_string()),
        request_id: Some("invite-sent".to_string()),
    }
}
```

警告盒：一個動詞、沒有取消、成功語氣的勾選字形。畫面上別的都沒有——警告沒有東西要決定，那就是為什麼它的取消按鈕不存在，而不是用 CSS 藏起來。

## 互動

`HkMessageBox` 從處理器呼叫並 await；沒有渲染期狀態要管理。下面的範例是真實呼叫點：一個先問、之後才做事的破壞性動作——而在第二次呼叫裡，一個在驗證器抱怨時重問的提示。這張卡片的 Rust 一側是上面的宣告式形狀；快照沒有處理器可執行。

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const log = ref("Nothing asked yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

async function removeAll() {
  const ok = await HkMessageBox.confirm({
    title: "Delete every draft",
    message: "Four drafts will be removed. This cannot be undone.",
    tone: "danger",
    confirmText: "Delete all",
    cancelText: "Keep them",
  });
  log.value = ok ? "Deleted four drafts." : "Kept the drafts.";
}

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { void removeAll(); }}>Delete all drafts</button>
    <span>{log.value}</span>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `message` | `String` | — | ✓ |
| `tone` | `String as PropType<NonNullable<HkMessageBoxOptions["tone"]>>` | `"info"` | — |
| `confirmText` | `String` | `undefined` | — |
| `cancelText` | `String` | `undefined` | — |
| `hideCancel` | `Boolean` | `false` | — |
| `prompt` | `Object as PropType<HkMessageBoxPrompt>` | `undefined` | — |
| `resolve` | `Function as PropType<Resolve>` | — | ✓ |
| `kind` | <code>String as PropType&lt;"alert" &#124; "confirm" &#124; "prompt"&gt;</code> | — | ✓ |
| `onSettled` | `Function as PropType<() => void>` | — | ✓ |

### Rust

**屬性** — `MessageBox`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `message` | `String` | `""` | Body text. |
| `tone` | `MessageBoxTone` | `MessageBoxTone::Info` | — |
| `confirm_text` | `Option<String>` | `None` | — |
| `cancel_text` | `Option<String>` | `None` | — |
| `hide_cancel` | `bool` | `false` | Hide the cancel button (pure notice; vue default false). |
| `prompt` | `Option<MessageBoxPromptSpec>` | `None` | Present for prompt boxes (exactly one field). |
| `kind` | `MessageBoxKind` | `MessageBoxKind::Alert` | — |
| `instance_key` | `String` | `"message-box".to_string()` | Registry key for the box's transient state (two boxes on one page must pass different keys; the default suits the usual singleton). |
| `request_id` | `Option<String>` | `None` | Request identity: when it changes, the box resets (open + field value + error). |
| `on_resolve` | `Option<EventHandler<MessageBoxOutcome>>` | `None` | Fires once when the box settles. |

<!-- api:end -->

## 無障礙

- 盒子是 `role="dialog"` 配 `aria-modal="true"`，由標題命名（`title`，否則為本地化的逐種類回落：「Notice」、「Please confirm」、「Input」）。Escape、背景與 ✕ 都算取消，而盒子在關閉之後永不半開著。
- 訊息是純文字——它永不被當成 HTML 詮釋——而它是盒子唯一接受的內容體內容。`tone="danger"` 時文字區塊帶 `role="alert"`，所以螢幕閱讀器在緊急訊息出現時播報它。
- 語氣字形是 `aria-hidden`：急迫性在文字裡、在確認按鈕的聲音裡，不在螢幕閱讀器叫不出名字的顏色裡。
- 焦點落在框架內第一個控制項（確認按鈕），並在關閉時回到開啟者——那是 [Modal](./modal.md) 的陷阱。在 Rust 一側沒有陷阱；宿主放置並還原焦點。
- 提示的錯誤經由輸入自己的錯誤插槽播報，而欄位保留它的標籤；盒子的確認按鈕保持可聚焦，所以鍵盤使用者不必移動就能重試。
- `confirmText` / `cancelText` 是呼叫方提供的字串，所以必須精確描述的動作（「Delete 3 rules」，不是「OK」）能說出來。請讓它們是動詞，不是名詞。

## 相關元件

- [ConfirmDialog](./confirm-dialog.md) —— 同一個二選一決定作為元件，用於已經渲染自己對話框的頁面。
- [Modal](./modal.md) —— 盒子背後的框架，也是表單長過一個欄位之後正確的宿主。
- [ProgressDialog](./progress-dialog.md) —— 長時間的對應件，用於活得比單一回答更久的工作。
- [Toast](./toast.md) —— 非阻斷通知，用於使用者不必確認的任何東西。
